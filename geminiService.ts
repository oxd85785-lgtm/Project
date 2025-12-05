import { GoogleGenAI, Type } from "@google/genai";

// NOTE: In a real production app, ensure API keys are not exposed directly on the client if possible, 
// or restrict them heavily. For this demo, we assume process.env.API_KEY is available.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const generateScheduleFromAI = async (
  subjectsText: string,
  hardestSubject: string,
  totalHours: string,
  startContext: string
) => {
  try {
    const prompt = `
      You are a smart study planner named "Omar".
      User wants to study the following: ${subjectsText}.
      The hardest subject is: ${hardestSubject}.
      Total study time available: ${totalHours} hours.
      User intends to start: ${startContext}.

      Please create a detailed study schedule following these rules:
      1. Divide the total time appropriately, giving more focus to the hardest subject.
      2. IMPORTANT: You MUST insert "استراحة" (Break) tasks (5-15 mins) between study blocks to organize time and prevent burnout.
      3. DESCRIPTION RULE: If the user specified details for a subject (e.g. "Physics Chapter 1"), use that as the description. If the user ONLY wrote the subject name (e.g. "Physics"), do NOT invent a chapter or topic. Just repeat the subject name or leave the description generic (e.g. "مذاكرة فيزياء").
      4. Return a JSON array of tasks.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              subject: { type: Type.STRING },
              description: { type: Type.STRING, description: "Content strictly based on user input" },
              durationMinutes: { type: Type.INTEGER, description: "Duration in minutes" }
            },
            required: ["subject", "description", "durationMinutes"]
          }
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text);
    }
    return [];
  } catch (error) {
    console.error("Gemini API Error:", error);
    return [];
  }
};

export const getMotivatingMessage = async (userName: string, achievement: string) => {
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: `Write a very short, funny, and encouraging congratulatory message for ${userName} who just finished studying ${achievement}. Mention that "Zina" (decorations) are falling for them. Write in Egyptian Arabic slang.`
        });
        return response.text;
    } catch (e) {
        return "عاش يا بطل! انت كده مية مية.";
    }
}