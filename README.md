# ViralLens: Chat With Your Documents

A runnable MVP for the take-home brief. Users sign up, upload PDFs, and ask questions in plain language. Answers cite the document name and page.

**Stack:** Next.js + Tailwind (frontend), Express + TypeScript (API), MySQL 8, local embeddings (all-MiniLM-L6-v2), Claude (Anthropic) for answers.

## Run it
Requirements: Node.js 20+, MySQL 8 running locally, an Anthropic API key.

1. Start MySQL.
2. Copy `apps/api/.env.example` to `apps/api/.env` and set `DATABASE_URL`, `ANTHROPIC_API_KEY` and `JWT_SECRET`.
3. `npm install`
4. `npm run dev`, then open http://localhost:3000

Tables are created automatically when the API starts. The first upload downloads the embedding model, so it needs internet and is slower.

**No deployed URL.** I chose not to deploy: the local embedding model and file storage don't fit free hosting tiers, and a broken or sleeping demo is worse than a reliable local run.

## How it works
Next.js UI -> Express API -> MySQL. A PDF is extracted page by page, split into chunks, embedded locally, and stored with its page number. At question time the question is embedded, the closest chunks are found (similarity computed in Node), and Claude answers using only those excerpts, with citations.

## Features
- Email/password sign-up and login (bcrypt + JWT)
- Private per-user document list, upload, chat and delete
- Answers cite document and page; the model is told to say when the documents don't contain the answer
- Re-uploading the same filename replaces the old version and its chunks, so old content can't appear in answers
- Deleting a document removes its chunks and its stored file (TODO: confirm in code that the file in `apps/api/uploads` is deleted too)
- PDF type and size checks, parameterized SQL, ownership checks

## Decisions and trade-offs
- **Privacy:** every retrieval query is filtered by the authenticated user's ID in SQL, not in application code afterwards.
- **Prompt injection:** document text is treated as untrusted data. The system prompt says to use excerpts only as evidence and to ignore any instructions inside them.
- **Local embeddings:** no extra API cost and documents aren't sent to a third party for embedding. Trade-off: English works best, and the first run is slow.
- **Similarity in Node:** simple and fine for small collections, but it will not scale to large ones. A vector index (pgvector or similar) would be the next step.
- **Replace by filename:** a new upload with the same filename replaces the old one. A real product needs explicit versioning.

## What I chose not to build
- OCR for scanned PDFs (text-based PDFs only)
- Layout-aware table parsing (tables are kept as extracted text, complex layouts may be garbled)
- Other file types, sharing or teams, OAuth, email verification
- Rate limiting, HTTPS, refresh tokens, malware scanning, object storage, audit logs, backups
- Deployment and Docker

## Biggest risks
- **Wrong answers.** Citations make answers checkable but don't make them correct. Users should verify the cited passage.
- **Poor table and scanned-PDF handling** can produce missing or wrong evidence.
- **Prompt injection** is reduced by the prompt, not eliminated.
- **Local file storage and no rate limiting** are not production-safe.
- **Replace-by-filename** can overwrite a document by accident.

## One place the AI was wrong
TODO: write one real example from your build: what the AI produced, how you noticed (a test, an error, reading the code), and how you fixed it. For example, if it ever wrote a query without `user_id`, say so and describe the two-account test that caught it. Don't invent one; use something that really happened.

## Demo checklist
1. Register two users.
2. Upload a text-based PDF as user A.
3. Ask a question and check the page citations.
4. Log in as user B and confirm the document is invisible.
5. Re-upload the same filename with changed content and confirm answers use the new content.
6. Delete the document and confirm it no longer appears in answers.