import "dotenv/config";
export const env = {
  port: Number(process.env.PORT || 4000),
  databaseUrl: process.env.DATABASE_URL!,
  jwtSecret: process.env.JWT_SECRET || "development-only-change-this-secret",
  anthropicKey: process.env.ANTHROPIC_API_KEY || "",
  chatModel: process.env.CLAUDE_MODEL || "claude-sonnet-5-5",
  webOrigin: process.env.WEB_ORIGIN || "http://localhost:3000",
  uploadDir: process.env.UPLOAD_DIR || "./uploads",
  maxFileMb: Number(process.env.MAX_FILE_MB || 20)
};
if (!env.databaseUrl) throw new Error("DATABASE_URL is required (create apps/api/.env)");
