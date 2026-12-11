import express from "express";
import "express-async-errors";
import { randomUUID } from "node:crypto";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { db, initDb } from "./db.js";
import { env } from "./env.js";
import { requireAuth, type AuthRequest } from "./auth.js";
import { documents } from "./documents.js";
import { answerQuestion } from "./rag.js";

const app = express();
app.use(cors({ origin: [env.webOrigin, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/] }));
app.use(express.json({ limit: "1mb" }));
app.get("/health", (_req, res) => res.json({ ok: true }));

const credentials = z.object({ email: z.string().email().max(254), password: z.string().min(8).max(100) });
app.post("/auth/register", async (req, res) => {
  const parsed = credentials.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Enter a valid email and password (8+ characters)." });
  try {
    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const user = { id: randomUUID(), email: parsed.data.email.toLowerCase() };
    await db.query("INSERT INTO `User` (id, email, passwordHash) VALUES (?, ?, ?)", [user.id, user.email, passwordHash]);
    const token = jwt.sign({ sub: user.id }, env.jwtSecret, { expiresIn: "7d" });
    res.status(201).json({ token, user });
  } catch (error: any) {
    if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ error: "An account with this email already exists." });
    throw error;
  }
});
app.post("/auth/login", async (req, res) => {
  const parsed = credentials.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid email or password." });
  const [users] = await db.query<any[]>("SELECT * FROM `User` WHERE email = ?", [parsed.data.email.toLowerCase()]);
  const user = users[0];
  if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash)))
    return res.status(401).json({ error: "Invalid email or password." });
  const token = jwt.sign({ sub: user.id }, env.jwtSecret, { expiresIn: "7d" });
  res.json({ token, user: { id: user.id, email: user.email } });
});
app.use("/documents", documents);
app.post("/chat", requireAuth, async (req: AuthRequest, res) => {
  const parsed = z.object({ question: z.string().min(2).max(2000), documentIds: z.array(z.string()).max(100).optional() }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Enter a question (2–2000 characters)." });
  try {
    const result = await answerQuestion(req.userId!, parsed.data.question, parsed.data.documentIds);
    res.json(result);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Chat failed. Check the API key and server logs." });
  }
});
app.use((error: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(error);
  const tooBig = error.code === "LIMIT_FILE_SIZE";
  res.status(tooBig ? 413 : 500).json({ error: tooBig ? "File is too large." : "Server error. Check the API terminal." });
});

try {
  await initDb();
  app.listen(env.port, () => console.log(`MySQL connected. ViralLens API listening on http://localhost:${env.port}`));
} catch (error) {
  console.error("Could not connect to MySQL. Check DATABASE_URL in apps/api/.env", error);
  process.exit(1);
}
