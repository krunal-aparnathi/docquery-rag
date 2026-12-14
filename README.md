# DocQuery — RAG-Based AI PDF Document Assistant

DocQuery is a full-stack **Retrieval-Augmented Generation (RAG)** web application that allows users to upload PDF documents (supporting both English and multilingual Unicode scripts such as Gujarati) and ask grounded natural-language questions answered strictly from the uploaded file, complete with source chunk citations and cosine similarity scores.

---

## System Architecture & Flow Diagram

![DocQuery System Architecture & Flow Diagram](docs/flow-diagram.png)

---

## Key Features

- **Document-Scoped Retrieval:** Isolates search queries strictly to the active uploaded PDF (`WHERE file_name = $1`), preventing cross-document context leakage.
- **Multilingual Unicode Support:** Properly decodes UTF-8 filenames and sanitizes `0x00` null bytes, enabling indexing of English and regional-language PDFs (such as Gujarati documents).
- **Zero-Extension PostgreSQL Vector Storage:** Stores 768-dimensional semantic embeddings inside native PostgreSQL `JSONB` columns with a `UNIQUE (file_name, chunk_index)` constraint and `ON CONFLICT DO UPDATE` upserts.
- **Verifiable Source Citations:** Displays the top 4 matching document chunks beneath every answer along with each chunk's index and cosine similarity percentage.
- **Lightweight Markdown UI:** Renders structured bold text, bullet lists, and inline status updates in a clean single-page interface without heavy frontend dependencies.

---

## Tech Stack

- **Backend:** Node.js (ES Modules), Express.js, Multer, `pdf-parse`
- **Database:** PostgreSQL (`JSONB` vector persistence via `pg`)
- **AI Models (`@google/genai`):**
  - `gemini-embedding-001` (`768`-dimensional text embeddings)
  - `gemini-3.5-flash-lite` (grounded natural-language response generation)
- **Frontend:** HTML5, CSS3, Vanilla JavaScript (`fetch` API + custom XSS-safe Markdown parser)

---

## Project Structure

```text
docquery-rag/
├── docs/
│   └── flow-diagram.png        # System architecture & RAG workflow diagram
├── public/
│   └── index.html              # Single-page UI (PDF upload, scoped Q&A, Markdown renderer)
├── src/
│   ├── config/
│   │   └── db.js               # PostgreSQL connection pool configuration
│   ├── routes/
│   │   └── rag.routes.js       # /api/upload and /api/ask REST endpoints
│   ├── services/
│   │   └── ai.service.js       # Gemini embedding and grounded answer generation
│   └── utils/
│       ├── chunker.js          # 800-char sliding-window text chunker (150-char overlap)
│       └── similarity.js       # Mathematical cosine similarity implementation
├── .env.example                # Environment variable template
├── .gitignore
├── package.json
└── server.js                   # Express application entry point
```

---

## Local Setup & Installation

### 1. Prerequisites
- **Node.js** (v18+ or v24+)
- **PostgreSQL** (v14+)
- **Google Gemini API Key** from [Google AI Studio](https://aistudio.google.com/)

### 2. Clone the Repository & Install Dependencies
```bash
git clone [https://github.com/krunal-aparnathi/docquery-rag.git](https://github.com/krunal-aparnathi/docquery-rag.git)
cd docquery-rag
npm install
```

### 3. Configure PostgreSQL Database
Create a database named `docquery_db` and run the following schema setup in **pgAdmin 4** or `psql`:

```sql
CREATE TABLE IF NOT EXISTS document_chunks (
  id SERIAL PRIMARY KEY,
  file_name TEXT NOT NULL,
  chunk_index INTEGER NOT NULL,
  content TEXT NOT NULL,
  embedding JSONB NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT unique_file_chunk UNIQUE (file_name, chunk_index)
);
```

### 4. Set Environment Variables
Create a `.env` file in the root directory:

```env
GEMINI_API_KEY=your_google_gemini_api_key
PORT=3000
DB_USER=postgres
DB_PASSWORD=your_password
DB_HOST=localhost
DB_PORT=5432
DB_NAME=docquery_db
```

### 5. Run the Application
```bash
npm start
```
Open `http://localhost:3000` in your browser, upload a text-based PDF, and ask questions grounded in that document.

---

## API Reference

| Method | Endpoint | Payload | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | — | Verifies Express server and PostgreSQL database connectivity. |
| `POST` | `/api/upload` | `multipart/form-data` (`pdf`) | Extracts text, splits into overlapping chunks, embeds via `gemini-embedding-001`, and upserts into PostgreSQL. |
| `POST` | `/api/ask` | `application/json` (`{ question, fileName }`) | Embeds query, ranks scoped chunks via cosine similarity, and generates a grounded response via `gemini-3.5-flash-lite`. |

---

## Future Roadmap

- Add OCR support for scanned image-only PDFs.
- Add a document selector dropdown to switch between previously indexed files.