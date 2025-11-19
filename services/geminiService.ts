
import { GoogleGenAI, Type, Modality } from "@google/genai";

export async function generateAffirmation(prompt: string): Promise<string> {
  if (!process.env.API_KEY) {
    console.warn("API_KEY environment variable not set. Returning mock data.");
    return new Promise(resolve => setTimeout(() => resolve(`This is a generated affirmation based on your thought.`), 1000));
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          temperature: 0.8,
        }
    });

    return response.text.trim();
  } catch (error) {
    console.error("Error generating affirmation:", error);
    return "There was an issue generating an affirmation. Remember, you are strong and capable.";
  }
}

export async function generateAffirmationIdeas(thought: string): Promise<string[]> {
  if (!process.env.API_KEY) {
    console.warn("API_KEY environment variable not set. Returning mock data.");
    return new Promise(resolve => setTimeout(() => resolve([
        `I embrace the power of ${thought || 'positivity'} to transform my day.`,
        `Every day, I am becoming more aware of my ${thought || 'strength'}.`,
        `I release all tension related to ${thought || 'uncertainty'} and choose peace.`
    ]), 1000));
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Generate 3 short, powerful, and positive affirmations based on the thought or feeling: "${thought}". Respond with a JSON object containing a single key "affirmations" which is an array of strings.`,
        config: {
          temperature: 0.7,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              affirmations: {
                type: Type.ARRAY,
                items: {
                  type: Type.STRING,
                },
              },
            },
            required: ["affirmations"],
          },
        }
    });

    const parsed = JSON.parse(response.text);
    return parsed.affirmations || [];
  } catch (error) {
    console.error("Error generating affirmation ideas:", error);
    return ["I am strong.", "I am capable.", "I am enough."];
  }
}


export async function generateInitialAffirmations(): Promise<string[]> {
  const mockAffirmations = [
      "I am capable of amazing things.",
      "I choose to be happy and to love myself today.",
      "My potential to succeed is infinite."
  ];

  if (!process.env.API_KEY) {
    console.warn("API_KEY environment variable not set. Returning mock data.");
    return Promise.resolve(mockAffirmations);
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: 'Generate 3 short, powerful, and positive sample affirmations for a wellness app. They should be uplifting and general in nature. Respond with a JSON object containing a single key "affirmations" which is an array of strings.',
        config: {
          temperature: 0.7,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              affirmations: {
                type: Type.ARRAY,
                items: {
                  type: Type.STRING,
                },
              },
            },
            required: ["affirmations"],
          },
        }
    });

    const parsed = JSON.parse(response.text);
    return parsed.affirmations || mockAffirmations;
  } catch (error) {
    console.error("Error generating initial affirmations:", error);
    return mockAffirmations;
  }
}

export async function generateSpeech(text: string, voiceName: string = 'Kore'): Promise<string | null> {
    if (!process.env.API_KEY) {
        console.warn("API_KEY environment variable not set. Cannot generate speech.");
        return null;
    }

    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: [{ parts: [{ text: `Read this text in a calm and soothing voice: "${text}"` }] }],
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: {
                        prebuiltVoiceConfig: { voiceName: voiceName },
                    },
                },
            },
        });
        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        return base64Audio || null;
    } catch (error) {
        console.error("Error generating speech:", error);
        return null;
    }
}
