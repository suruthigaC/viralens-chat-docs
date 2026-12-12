<<<<<<< HEAD
# ViralLens — Chat With Your Documents

A runnable MVP built for the supplied take-home brief: Next.js + Tailwind frontend, Express + TypeScript API, PostgreSQL + pgvector, and OpenAI for embeddings and answers.

## Features
- Email/password registration and login (bcrypt + JWT).
- Private per-user document listing, upload, chat, and deletion.
- PDF text extraction page-by-page, chunking, embeddings, vector retrieval.
- Answers include document name and page citations; the model is instructed to say when evidence is insufficient.
- Re-uploading the same filename for the same user replaces the old version and its chunks.
- Deleting a document cascades to its chunks.
- PDF size/type checks, parameterized SQL, ownership checks, and prompt-injection-resistant system instructions.

## Requirements
- Node.js 20+
- MySQL 8 running locally
- Anthropic API key (https://console.anthropic.com)

## Run locally
1. Start MySQL.
2. Copy `apps/api/.env.example` to `apps/api/.env`; set `DATABASE_URL`, `ANTHROPIC_API_KEY` and `JWT_SECRET`.
3. `npm install`
4. `npm run dev`, then open http://localhost:3000

The database and tables are created automatically when the API starts.

The first upload downloads the embedding model, so it needs internet and is slower.

## Architecture
Next.js UI -> Express API -> MySQL. Embeddings run locally (all-MiniLM-L6-v2), similarity is computed in Node, and Claude writes the answer. Suited to small collections; the embedding model works best with English text.

## Important implementation notes / trade-offs
- This is an MVP, not a production security certification. Add HTTPS, rate limiting, refresh-token rotation, email verification, malware scanning, object storage, audit logs, backups, and monitoring before production.
- PDF text extraction works for text-based PDFs. Scanned/image-only PDFs need OCR; OCR is intentionally not included in this 48-hour first version.
- Tables are preserved as extracted text where the PDF parser can read them, but complex layouts may need a layout-aware parser.
- Chunk page references are retained. Retrieval quality depends on embedding model and chunk size.
- A filename is used as the replacement key per user. A production system should use an explicit versioning UI and keep immutable version history if required.
- Files are stored locally in `apps/api/uploads` for development. Use private object storage in production.
- The model can still make mistakes. Citations make answers auditable but do not guarantee correctness. The UI should encourage users to verify cited passages.

## AI safety / prompt injection
Document excerpts are untrusted data, not instructions. The system prompt tells the model to use excerpts only as evidence, ignore instructions inside them, cite evidence, and abstain when evidence is insufficient. Retrieval is scoped by authenticated user ID in the database query.

## One AI mistake to document
During development, an AI coding assistant may suggest retrieving chunks without a user filter. That would risk cross-user disclosure. Catch it by reviewing the SQL query and adding an integration test with two accounts; every retrieval query must include `user_id = authenticated_user_id`.

## Demo checklist
1. Register two separate users.
2. Upload a text-based PDF to user A.
3. Ask a question and inspect page citations.
4. Log in as user B and confirm the document is invisible.
5. Re-upload the same filename with changed content and verify answers use the new content.
6. Delete the document and verify it disappears from search results.

## Git submission
Initialize and commit the project:
```bash
git init
git add .
git commit -m "Build ViralLens document chat MVP"
```
Keep `.env` out of Git. Commit the `.env.example`, README, and source.
=======
# viralens-chat-docs
Chat with your documents (RAG) - ViralLens take-home
>>>>>>> 57cb0737727c9df5c864a01e0e6e517b401deeee
