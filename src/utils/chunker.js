export function chunkText(text, chunkSize = 800, overlap = 150) {

    if (!text || typeof text !== 'string') return [];
    if (overlap >= chunkSize) {
        throw new Error("overlap must be smaller than chunksize");
    }

    // Strip null bytes (\u0000) that PostgreSQL UTF-8 rejects, then normalize spaces
  const cleanText = text.replace(/\u0000/g, "").replace(/\s+/g, " ").trim(); // \s+  - replace all whitespace chars, \n, \t, tabs etc with single space
    if (!cleanText) return [];

    const chunks = [];
    let start = 0;

    while (start < cleanText.length) {
        const end = start + chunkSize;
        chunks.push(cleanText.slice(start, end));
        start += chunkSize - overlap;
    }
    return chunks;
}