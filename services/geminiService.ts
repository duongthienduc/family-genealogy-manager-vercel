import { GoogleGenAI } from "@google/genai";

const getClient = () => {
    if (!process.env.API_KEY) throw new Error("API Key not found");
    return new GoogleGenAI({ apiKey: process.env.API_KEY });
}

export const getHistoricalContext = async (year: number, language: 'vi' | 'en'): Promise<string> => {
  try {
    const ai = getClient();
    const langName = language === 'vi' ? 'Vietnamese' : 'English';
    const prompt = `
      Provide 3-4 bullet points of major historical events that happened globally in the year ${year}.
      Focus on events that would affect a person's life context (wars, technology, culture).
      Please write the response in ${langName}.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });

    return response.text || "Could not retrieve historical context.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Error connecting to AI service.";
  }
}
