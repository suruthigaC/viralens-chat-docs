import mysql from "mysql2/promise";
import { env } from "./env.js";

export let db: mysql.Pool;

// Creates the database and tables if they are missing.
export async function initDb() {
  const url = new URL(env.databaseUrl);
  const database = decodeURIComponent(url.pathname.slice(1)) || "virallens";
  const config = {
    host: url.hostname, port: Number(url.port || 3306),
    user: decodeURIComponent(url.username), password: decodeURIComponent(url.password)
  };
  const setup = await mysql.createConnection(config);
  await setup.query("CREATE DATABASE IF NOT EXISTS ?? CHARACTER SET utf8mb4", [database]);
  await setup.end();
  db = mysql.createPool({ ...config, database, charset: "utf8mb4" });
  await db.query(`CREATE TABLE IF NOT EXISTS \`User\` (
    id VARCHAR(191) PRIMARY KEY, email VARCHAR(191) NOT NULL UNIQUE, passwordHash VARCHAR(191) NOT NULL,
    createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3))`);
  await db.query(`CREATE TABLE IF NOT EXISTS \`Document\` (
    id VARCHAR(191) PRIMARY KEY, userId VARCHAR(191) NOT NULL, filename VARCHAR(191) NOT NULL,
    mimeType VARCHAR(191) NOT NULL, size INT NOT NULL,
    createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), updatedAt DATETIME(3) NOT NULL,
    UNIQUE KEY (userId, filename),
    FOREIGN KEY (userId) REFERENCES \`User\`(id) ON DELETE CASCADE)`);
  await db.query(`CREATE TABLE IF NOT EXISTS \`Chunk\` (
    id VARCHAR(191) PRIMARY KEY, documentId VARCHAR(191) NOT NULL, page INT NOT NULL,
    content TEXT NOT NULL, embedding JSON NOT NULL,
    createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    FOREIGN KEY (documentId) REFERENCES \`Document\`(id) ON DELETE CASCADE)`);
}
