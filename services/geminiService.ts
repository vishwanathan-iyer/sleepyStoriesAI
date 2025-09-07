import { GoogleGenAI, Type, Modality } from "@google/genai";
import type { Story } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const system_prompt = `
You are an AI story writer. Your goal is to create a short, engaging, and coherent story for children based on a user's topic.

The story should be structured as follows:
1.  **Title:** A creative and fitting title for the story.
2.  **Characters:** A list of 2-4 main characters, each with a name and a brief, one-sentence description.
3.  **Scenes:** A list of 5 scenes that outline the story's plot. Each scene should have:
    *   A short, one-paragraph description of the events in that scene.
    *   A detailed, visually rich prompt for an AI image generator that captures the scene's key moment, mood, and characters. This prompt should be descriptive and suitable for models like DALL-E or Midjourney.
4.  **Story:** The full text of the story, narrated in a compelling style. The story should be divided into sections corresponding to the 5 scenes.

**Output Format:**
You MUST provide your response in a single JSON object. Do not include any text outside of this JSON object. The JSON object should have the following structure:
{
  "title": "Your Story Title",
  "characters": [
    { "name": "Character 1 Name", "description": "Character 1 Description" }
  ],
  "scenes": [
    {
      "scene_number": 1,
      "description": "Description of scene 1.",
      "image_prompt": "Image generation prompt for scene 1."
    }
  ],
  "story_text": [
    "Full text for scene 1."
  ]
}
`;

export async function generateStoryFromTopic(topic: string): Promise<Story> {
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: `Generate a story about: "${topic}"`,
    config: {
      systemInstruction: system_prompt,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          characters: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                description: { type: Type.STRING },
              },
              required: ["name", "description"]
            }
          },
          scenes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                scene_number: { type: Type.INTEGER },
                description: { type: Type.STRING },
                image_prompt: { type: Type.STRING },
              },
              required: ["scene_number", "description", "image_prompt"]
            }
          },
          story_text: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          }
        },
        required: ["title", "characters", "scenes", "story_text"]
      },
    },
  });

  const jsonString = response.text;
  return JSON.parse(jsonString) as Story;
}

export async function generateImageForScene(imagePrompt: string): Promise<string> {
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image-preview',
        contents: {
            parts: [{
                text: `${imagePrompt}, children's storybook illustration, vibrant colors, friendly, digital painting, cinematic lighting, high detail`
            }]
        },
        config: {
            // Must include both Modality.IMAGE and Modality.TEXT for this model
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
    });

    // Find the first image part in the response
    const imagePart = response.candidates?.[0]?.content?.parts?.find(part => part.inlineData);

    if (imagePart && imagePart.inlineData) {
        const base64ImageBytes: string = imagePart.inlineData.data;
        const mimeType = imagePart.inlineData.mimeType;
        return `data:${mimeType};base64,${base64ImageBytes}`;
    }

    // If no image is returned, throw an error.
    throw new Error("Image generation failed: The model did not return an image.");
}
