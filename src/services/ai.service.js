import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function getEmbeddings(text, taskType = "RETRIEVAL_DOCUMENT") {
    const response = await ai.models.embedContent({
        model: "gemini-embedding-001",
        contents: text,
        config: {
            outputDimensionality: 768,
            taskType,
        },
    });
    return response.embeddings[0].values;
}

export async function generateAnswer(context, question) {
    const prompt = `You are DocQuery, an academic document assistant.
    Answer the user's question strictly using ONLY the provided context below.
    If the answer is not present in the context, reply: "I could not find that information in the uploaded documents."

    Context:
    ${context}

    Question:
    ${question}`;

    const response = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents: prompt,
    });

    return response.text;
}