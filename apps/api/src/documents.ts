import { Router } from "express";
import multer from "multer";
import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { db } from "./db.js";
import { env } from "./env.js";
import { requireAuth, type AuthRequest } from "./auth.js";
import { buildPageChunks } from "./rag.js";

export const documents = Router();
const uploadDir = path.resolve(process.cwd(), env.uploadDir);
await fs.mkdir(uploadDir, { recursive: true });
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, _file, cb) => cb(null, `${randomUUID()}.pdf`)
});
const upload = multer({
  storage,
  limits: { fileSize: env.maxFileMb * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, file.mimetype === "application/pdf" && file.originalname.toLowerCase().endsWith(".pdf"))
});
documents.use(requireAuth);

documents.get("/", async (req: AuthRequest, res) => {
  const [list] = await db.query(
    "SELECT id, filename, size, createdAt, updatedAt FROM `Document` WHERE userId = ? ORDER BY updatedAt DESC", [req.userId]);
  res.json(list);
});

documents.post("/upload", upload.single("file"), async (req: AuthRequest, res) => {
  const file = req.file;
  if (!file) return res.status(400).json({ error: "Please upload a PDF file (max size configured in .env)." });
  try {
    // Index first, then replace: a failed re-upload keeps the old version.
    const data = new Uint8Array(await fs.readFile(file.path));
    const pdf = await getDocument({ data }).promise;
    const chunks: Awaited<ReturnType<typeof buildPageChunks>> = [];
    for (let pageNo = 1; pageNo <= pdf.numPages; pageNo++) {
      const content = await (await pdf.getPage(pageNo)).getTextContent();
      const text = content.items.map((item: any) => "str" in item ? item.str : "").join(" ");
      chunks.push(...await buildPageChunks(pageNo, text));
    }
    if (!chunks.length) return res.status(422).json({ error: "No readable text found. Scanned PDFs are not supported." });
    const userId = req.userId!;
    const filename = Buffer.from(file.originalname, "latin1").toString("utf8").slice(-191);
    const id = randomUUID();
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();
      await connection.query("DELETE FROM `Document` WHERE userId = ? AND filename = ?", [userId, filename]);
      await connection.query(
        "INSERT INTO `Document` (id, userId, filename, mimeType, size, updatedAt) VALUES (?, ?, ?, 'application/pdf', ?, NOW(3))",
        [id, userId, filename, file.size]);
      for (const c of chunks) {
        await connection.query("INSERT INTO `Chunk` (id, documentId, page, content, embedding) VALUES (?, ?, ?, ?, ?)",
          [randomUUID(), id, c.page, c.content, JSON.stringify(c.embedding)]);
      }
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
    res.status(201).json({ id, filename, pages: pdf.numPages, message: "PDF indexed successfully." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not process this PDF. Check the server logs." });
  } finally {
    await fs.unlink(file.path).catch(() => {});
  }
});

documents.delete("/:id", async (req: AuthRequest, res) => {
  const [result] = await db.query<any>("DELETE FROM `Document` WHERE id = ? AND userId = ?", [req.params.id, req.userId]);
  if (!result.affectedRows) return res.status(404).json({ error: "Document not found" });
  res.json({ message: "Document and indexed chunks deleted." });
});
