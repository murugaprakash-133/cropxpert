import { GoogleGenerativeAI } from "@google/generative-ai";
import { GEMINI_API_KEY } from "../constants/constants";

const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

// Use Gemini Pro (best for chat/text)
const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro" });
const chat = model.startChat();

export async function sendToGemini(userMessage: string): Promise<string> {
  try {
    const result = await chat.sendMessage(userMessage);
    return result.response.text();
  } catch (error) {
    console.error("Gemini error:", error);
    return "⚠️ Something went wrong.";
  }
}
