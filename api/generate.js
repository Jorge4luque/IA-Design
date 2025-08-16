import { GoogleGenAI } from "@google/genai";

if (!process.env.API_KEY) {
  throw new Error("La variable de entorno API_KEY no está configurada.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

function dataToGenerativePart(mimeType, data) {
  return {
    inlineData: {
      mimeType,
      data,
    },
  };
}

export default async function handler(request, response) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', ['POST']);
    return response.status(405).json({ error: 'Método no permitido' });
  }

  try {
    const { roomImage, furnitureImages } = request.body;

    if (!roomImage || !furnitureImages || furnitureImages.length === 0) {
      return response.status(400).json({ error: 'Faltan la imagen de la habitación o las imágenes de los muebles.' });
    }

    const roomPart = dataToGenerativePart(roomImage.mimeType, roomImage.base64);
    const furnitureParts = furnitureImages.map(img => dataToGenerativePart(img.mimeType, img.base64));

    const promptParts = [
      {
        text: `You are a master photorealistic artist and interior designer.
Your task is to create a single, highly detailed prompt for an image generation AI.
You will be given one image of a room (the first image) and one or more images of furniture (the subsequent images).
Your goal is to write a cohesive prompt that describes the room with the new furniture placed inside it naturally and aesthetically.
First, analyze the room image. Describe its style, wall color, flooring, lighting (source, temperature, softness), and any prominent architectural features.
Next, analyze each furniture image. For each item, describe its exact design, material, texture, and color.
Combine all of this information into a single, cohesive, and detailed paragraph. This paragraph will be the final prompt for the image generation model. Describe the room first, then describe how each piece of new furniture is placed within it. Suggest a natural and aesthetically pleasing layout.
The final output MUST be a single paragraph. It must be ONLY the final text prompt for the image generation model. Do not include any other text, titles, or markdown formatting. The prompt must be in English.
Example: "A photorealistic, wide-angle shot of a minimalist living room with light oak wood floors, off-white walls, and a large window letting in soft, diffused afternoon light. In the center of the room is a plush, navy blue velvet sofa with clean lines. To the right, near the window, sits a sleek, walnut-wood armchair with cream-colored cushions."`
      },
      roomPart,
      ...furnitureParts
    ];

    const promptGenerationResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: { parts: promptParts },
    });

    const imageGenerationPrompt = promptGenerationResponse.text;

    if (!imageGenerationPrompt || imageGenerationPrompt.trim() === '') {
      return response.status(500).json({ error: "La IA no pudo generar un prompt combinado a partir de las imágenes." });
    }

    const imageResponse = await ai.models.generateImages({
      model: 'imagen-3.0-generate-002',
      prompt: imageGenerationPrompt,
      config: {
        numberOfImages: 1,
        outputMimeType: 'image/jpeg',
        aspectRatio: '16:9',
      },
    });

    const generatedImage = imageResponse.generatedImages?.[0];
    if (!generatedImage || !generatedImage.image?.imageBytes) {
      console.error("Respuesta de la API de generación de imágenes inválida:", imageResponse);
      return response.status(500).json({ error: "La IA no devolvió una imagen válida." });
    }

    return response.status(200).json({ imageBase64: generatedImage.image.imageBytes });

  } catch (error) {
    console.error("Error durante el proceso de generación:", error);
    let errorMessage = "Ocurrió un error desconocido.";
    if (error instanceof Error) {
        errorMessage = error.message;
        if (errorMessage.includes("SAFETY")) {
             return response.status(400).json({ error: "La generación de la imagen fue bloqueada por políticas de seguridad. Prueba con imágenes diferentes."});
        }
    }
    return response.status(500).json({ error: `Error al generar el diseño: ${errorMessage}` });
  }
}
