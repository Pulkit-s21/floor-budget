import "server-only"
import { GoogleGenAI } from "@google/genai"

export const geminiAi = new GoogleGenAI({
  apiKey: process.env.OPENAI_APIKEY,
})
