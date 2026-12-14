import express from "express";
import multer from "multer";
import fs from "fs";
import { PDFParse } from "pdf-parse";
import pool from "../config/db.js";
import { chunkText } from "../utils/chunker.js";
import { cosineSimilarity } from "../utils/similarity.js";
import { getEmbeddings, generateAnswer } from "../services/ai.service.js";

const router = express.Router();
const upload = multer({ dest: "uploads/" });

router.post("/upload", upload.single("pdf"), async (req, res, next) => {
  if (!req.file) {
    return res.status(400).json({ error: "Please upload a PDF file." });
  }

  // Decode Multer's default latin1 filename into proper UTF-8 (preserves Gujarati/Unicode names)
  const fileName = Buffer.from(req.file.originalname, "latin1").toString("utf8");

  let parser;
  try {
    const buffer = fs.readFileSync(req.file.path);
    parser = new PDFParse({ data: buffer });
    const pdfData = await parser.getText();

    const chunks = chunkText(pdfData.text);
    if (chunks.length === 0) {
      return res.status(400).json({ error: "No readable text found in PDF." });
    }

    await pool.query("DELETE FROM document_chunks WHERE file_name = $1", [
      fileName,
    ]);

    for (let i = 0; i < chunks.length; i++) {
      const vector = await getEmbeddings(chunks[i], "RETRIEVAL_DOCUMENT");
      await pool.query(
        `INSERT INTO document_chunks (file_name, chunk_index, content, embedding)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (file_name, chunk_index)
        DO UPDATE SET content = EXCLUDED.content, embedding = EXCLUDED.embedding`,
        [fileName, i, chunks[i], JSON.stringify(vector)]
      );
    }

    res.json({
      message: "PDF indexed successfully",
      fileName,
      totalChunks: chunks.length,
    });
  } catch (err) {
    next(err);
  } finally {
    if (parser) await parser.destroy();
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
  }
});

router.post("/ask", async (req, res, next) => {
  try {
    const { question, fileName } = req.body;
    if (!question || !question.trim()) {
      return res.status(400).json({ error: "Question is required." });
    }
    if (!fileName) {
      return res.status(400).json({ error: "Please upload a PDF document first." });
    }

    const queryVector = await getEmbeddings(question, "RETRIEVAL_QUERY");

    const { rows } = await pool.query(
      "SELECT id, file_name, chunk_index, content, embedding FROM document_chunks WHERE file_name = $1",
      [fileName]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: `No indexed chunks found for "${fileName}".` });
    }

    const topChunks = rows
      .map((row) => ({
        fileName: row.file_name,
        chunkIndex: row.chunk_index,
        content: row.content,
        score: cosineSimilarity(queryVector, row.embedding),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);

    const context = topChunks
      .map((c, idx) => `[Source ${idx + 1} - ${c.fileName}]: ${c.content}`)
      .join("\n\n");

    const answer = await generateAnswer(context, question);

    res.json({
      answer,
      sources: topChunks.map((c) => ({
        fileName: c.fileName,
        chunkIndex: c.chunkIndex,
        similarity: Number(c.score.toFixed(3)),
      })),
    });
  } catch (err) {
    next(err);
  }
});

export default router;