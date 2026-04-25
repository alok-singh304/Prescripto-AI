"use strict";

const OLLAMA_HOST = (process.env.OLLAMA_HOST || "http://localhost").replace(/\/$/, "");
const OLLAMA_PORT = process.env.OLLAMA_PORT || "11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "gemma4:31b-cloud";
const OLLAMA_URL = `${OLLAMA_HOST}:${OLLAMA_PORT}/api/generate`;

/**
 * Generates an answer to a user query based on the prescription context.
 */
async function answerQuery(prescriptionData, userQuery) {
  if (!userQuery || userQuery.trim().length === 0) {
    throw new Error("Query cannot be empty");
  }

  const contextStr = JSON.stringify(prescriptionData, null, 2);

  const prompt = `You are a helpful and knowledgeable medical AI assistant.
Your task is to answer the patient's question based strictly on the provided prescription context.
Use simple, clear medical language that a non-doctor can understand.
Always include a brief disclaimer that you are an AI and they should consult their doctor for confirmation.

--- PRESCRIPTION CONTEXT ---
${contextStr}

--- PATIENT QUESTION ---
${userQuery}

--- INSTRUCTIONS ---
- Answer directly and concisely.
- Do not make up medical facts outside of general knowledge related to these specific medicines/conditions.
- End your response with: "*Disclaimer: I am an AI assistant. Please consult your doctor for medical confirmation.*"
`;

  let response;
  try {
    const { default: fetch } = await import("node-fetch");

    response = await fetch(OLLAMA_URL, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        ...(process.env.OLLAMA_API_KEY ? { "Authorization": `Bearer ${process.env.OLLAMA_API_KEY}` } : {})
      },
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        prompt,
        stream: false,
        options: {
          temperature: 0.3, // Slightly higher for conversational tone
          top_p: 0.9,
          num_predict: 512,
        },
      }),
      signal: AbortSignal.timeout(60_000), // 60s timeout for chat
    });
  } catch (err) {
    throw new Error(`Chat API Error: ${err.message}`);
  }

  if (!response.ok) {
    throw new Error(`LLM API returned HTTP ${response.status}`);
  }

  const data = await response.json();
  return (data.response || "").trim();
}

module.exports = { answerQuery };
