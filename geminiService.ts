import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface TriageResult {
  severityScore: number;
  department: string;
  urgencyLevel: "Low" | "Medium" | "High" | "Critical";
  preliminaryAdvice: string;
  recommendedAction: string;
}

export async function analyzeSymptoms(symptoms: string): Promise<TriageResult> {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Analyze the following symptoms for a hospital triage system: "${symptoms}"`,
    config: {
      systemInstruction: "You are a highly experienced medical triage AI. Your goal is to assess severity and direct patients to the correct department. Be conservative and prioritize safety.",
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          severityScore: { type: Type.INTEGER, description: "1-10 scale, 10 being life-threatening" },
          department: { type: Type.STRING, description: "Recommended hospital department (e.g., Cardiology, ER, General Medicine)" },
          urgencyLevel: { type: Type.STRING, enum: ["Low", "Medium", "High", "Critical"] },
          preliminaryAdvice: { type: Type.STRING, description: "Brief immediate advice for the patient" },
          recommendedAction: { type: Type.STRING, description: "Next step (e.g., 'Proceed to ER immediately', 'Book regular appointment')" },
        },
        required: ["severityScore", "department", "urgencyLevel", "preliminaryAdvice", "recommendedAction"],
      },
    },
  });

  return JSON.parse(response.text || "{}");
}

export async function predictWaitTime(queueLength: number, availableDoctors: number): Promise<string> {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Predict wait time for ${queueLength} patients with ${availableDoctors} doctors available. Return a concise estimate like '45-60 minutes'.`,
  });
  return response.text || "Unknown";
}
