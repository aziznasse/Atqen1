import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  console.warn("ي سبي في api key.");
}

export const ai = new GoogleGenAI({ apiKey: apiKey || "AIzaSyABE7PEcd3OA9mO2td2uGiLT7nEB3J4E0A" });

export const getGeminiResponse = async (prompt: string, systemInstruction?: string) => {
  if (!apiKey) throw new Error("Gemini API key is required");

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      systemInstruction: systemInstruction,
    },
  });

  return response.text;
};
