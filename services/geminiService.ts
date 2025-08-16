import { ImageFile } from '../types';

export const generateRoomRender = async (
  roomImage: ImageFile,
  furnitureImages: ImageFile[],
): Promise<string> => {
  try {
    console.log("Llamando al servicio de backend para generar el render...");

    const payload = {
      roomImage: {
        base64: roomImage.base64,
        mimeType: roomImage.file.type,
      },
      furnitureImages: furnitureImages.map(img => ({
        base64: img.base64,
        mimeType: img.file.type,
      })),
    };

    const response = await fetch('/api/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'No se pudo analizar la respuesta de error del backend.' }));
        throw new Error(errorData.error || `La solicitud falló con el estado ${response.status}`);
    }

    const result = await response.json();

    if (!result.imageBase64) {
        throw new Error("El backend no devolvió una imagen válida.");
    }

    return `data:image/jpeg;base64,${result.imageBase64}`;

  } catch (error) {
    console.error("Error al llamar al servicio de generación del backend:", error);
    if (error instanceof Error) {
      throw new Error(error.message);
    }
    throw new Error("Ocurrió un error desconocido al comunicarse con el backend.");
  }
};
