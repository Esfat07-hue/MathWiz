
import { GoogleGenAI, Type } from "@google/genai";
import { MathProblem, Difficulty, Operation, Language, GameMode } from "./types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const problemSchema = {
  type: Type.OBJECT,
  properties: {
    problemText: {
      type: Type.STRING,
      description: "A fun, kid-friendly problem. Use characters like animals or robots. Should be in the requested language.",
    },
    expression: {
      type: Type.STRING,
      description: "The mathematical expression or question (e.g., '12 + 5' or 'How many sides does a hexagon have?').",
    },
    answer: {
      type: Type.NUMBER,
      description: "The correct numerical answer.",
    },
    explanation: {
      type: Type.STRING,
      description: "A simple step-by-step explanation for a child in the requested language.",
    },
    hint: {
      type: Type.STRING,
      description: "A small hint in the requested language.",
    },
  },
  required: ["problemText", "expression", "answer", "explanation", "hint"],
};

export const generateProblem = async (
  mode: GameMode,
  difficulty: Difficulty,
  level: number,
  operation: Operation,
  language: Language
): Promise<MathProblem> => {
  const prompt = `Generate a unique, creative, and fun math problem for a child.
    Game Mode: ${mode}
    Difficulty: ${difficulty}
    Level: ${level} (1-10)
    Operation: ${operation}
    Language: ${language}
    Make it engaging. If mode is Shapes, focus on geometry. If Logic, focus on word puzzles.
    Ensure all text is in ${language}.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: problemSchema,
    },
  });

  try {
    return JSON.parse(response.text);
  } catch (error) {
    console.error("Failed to parse problem:", error);
    return {
      problemText: language === 'Bangla' ? "সহজ হিসাব করো।" : "Solve this easy calculation.",
      expression: "2 + 2",
      answer: 4,
      explanation: "2 + 2 = 4",
      hint: "Count on your fingers.",
    };
  }
};

export const transcribeAudio = async (base64Audio: string): Promise<string> => {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [
      {
        inlineData: {
          mimeType: "audio/wav",
          data: base64Audio,
        },
      },
      { text: "Listen to this audio and return ONLY the number you hear. If you hear a word that represents a number (like 'five'), return the digit '5'. If you hear nothing, return 'none'." },
    ],
  });
  return response.text.replace(/[^0-9]/g, '');
};

export const getProfessorFeedback = async (
  isCorrect: boolean,
  problem: MathProblem,
  userAnswer: number | string,
  language: Language
): Promise<{ message: string; mood: 'Happy' | 'Thinking' | 'Encouraging' | 'Surprised' }> => {
  const prompt = `The Professor feedback for child math. 
    Problem: "${problem.problemText}" (${problem.expression}).
    Correct: ${problem.answer}.
    Child: ${userAnswer}.
    Status: ${isCorrect ? "Correct" : "Incorrect"}.
    Language: ${language}.
    Short reaction (max 12 words) in ${language}.`;

  const feedbackSchema = {
    type: Type.OBJECT,
    properties: {
      message: { type: Type.STRING },
      mood: { type: Type.STRING, enum: ['Happy', 'Thinking', 'Encouraging', 'Surprised'] }
    },
    required: ["message", "mood"]
  };

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: feedbackSchema,
    },
  });

  return JSON.parse(response.text);
};

export const generateVeoVideo = async (imageB64: string, prompt: string, aspectRatio: '9:16' | '16:9') => {
  const genAI = new GoogleGenAI({ apiKey: process.env.API_KEY });
  let operation = await genAI.models.generateVideos({
    model: 'veo-3.1-fast-generate-preview',
    prompt: prompt,
    image: {
      imageBytes: imageB64,
      mimeType: 'image/png',
    },
    config: {
      numberOfVideos: 1,
      resolution: '720p',
      aspectRatio: aspectRatio
    }
  });

  while (!operation.done) {
    await new Promise(resolve => setTimeout(resolve, 5000));
    operation = await genAI.operations.getVideosOperation({ operation: operation });
  }

  const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
  return `${downloadLink}&key=${process.env.API_KEY}`;
};
