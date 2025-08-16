import React, { useState, useCallback } from 'react';
import { ImageFile } from './types';
import { generateRoomRender } from './services/geminiService';
import { ImageUploader } from './components/ImageUploader';
import Spinner from './components/Spinner';
import { SparklesIcon, TrashIcon, ImageIcon } from './components/icons';

const App: React.FC = () => {
  const [roomImage, setRoomImage] = useState<ImageFile | null>(null);
  const [furnitureImages, setFurnitureImages] = useState<ImageFile[]>([]);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleRoomImageUpload = useCallback((images: ImageFile[]) => {
    if (images.length > 0) {
      setRoomImage(images[0]);
    }
  }, []);

  const handleFurnitureImagesUpload = useCallback((images: ImageFile[]) => {
    setFurnitureImages(prev => [...prev, ...images]);
  }, []);

  const removeFurnitureImage = (idToRemove: string) => {
    setFurnitureImages(prev => prev.filter(img => img.id !== idToRemove));
  };
  
  const handleReset = () => {
    setRoomImage(null);
    setFurnitureImages([]);
    setGeneratedImage(null);
    setError(null);
    setIsLoading(false);
  };

  const handleGenerate = async () => {
    if (!roomImage || furnitureImages.length === 0) {
      setError('Por favor, sube una imagen de la habitación y al menos un mueble.');
      return;
    }
    
    setIsLoading(true);
    setError(null);
    setGeneratedImage(null);

    try {
      const resultImage = await generateRoomRender(roomImage, furnitureImages);
      setGeneratedImage(resultImage);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Ocurrió un error desconocido.');
      }
    } finally {
      setIsLoading(false);
    }
  };
  
  const canGenerate = roomImage !== null && furnitureImages.length > 0 && !isLoading;

  return (
    <div className="bg-gray-900 text-white min-h-screen font-sans flex flex-col items-center p-4 sm:p-8">
      <header className="w-full max-w-7xl text-center mb-8">
        <h1 className="text-4xl sm:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-indigo-600">
          Diseñador de Interiores con IA
        </h1>
        <p className="mt-2 text-lg text-gray-400">
          Crea la habitación de tus sueños. Sube una foto del espacio, añade los muebles y deja que la IA haga la magia.
        </p>
      </header>

      <main className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Panel de Entradas */}
        <div className="bg-gray-800 p-6 rounded-2xl shadow-lg flex flex-col gap-6">
          <div>
            <h2 className="text-2xl font-semibold mb-4 text-gray-100">1. Sube la Habitación</h2>
            <ImageUploader onFilesSelect={handleRoomImageUpload} multiple={false} label="Imagen del Espacio" id="room-uploader" />
            {roomImage && (
              <div className="mt-4 relative">
                <img src={roomImage.previewUrl} alt="Vista previa de la habitación" className="w-full h-auto max-h-60 object-cover rounded-lg" />
                 <button onClick={() => setRoomImage(null)} className="absolute top-2 right-2 bg-red-600 p-1.5 rounded-full text-white hover:bg-red-700 transition-all" aria-label="Eliminar imagen de la habitación">
                    <TrashIcon className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          <div>
            <h2 className="text-2xl font-semibold mb-4 text-gray-100">2. Añade Muebles</h2>
            <ImageUploader onFilesSelect={handleFurnitureImagesUpload} multiple={true} label="Imágenes de Muebles" id="furniture-uploader" />
            {furnitureImages.length > 0 && (
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {furnitureImages.map((img) => (
                  <div key={img.id} className="relative group">
                    <img src={img.previewUrl} alt={img.file.name} className="w-full h-24 object-cover rounded-lg" />
                    <button 
                      onClick={() => removeFurnitureImage(img.id)} 
                      className="absolute top-1 right-1 bg-red-600 p-1.5 rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity"
                      aria-label={`Eliminar mueble ${img.file.name}`}
                    >
                       <TrashIcon className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          
          <div className="mt-auto pt-6 flex flex-col sm:flex-row gap-4">
            <button
              onClick={handleGenerate}
              disabled={!canGenerate}
              className="w-full flex items-center justify-center gap-2 px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-500 disabled:cursor-not-allowed transition-all"
            >
              <SparklesIcon className="w-5 h-5" />
              Generar Diseño
            </button>
            <button
              onClick={handleReset}
              className="w-full sm:w-auto px-6 py-3 border border-gray-600 text-base font-medium rounded-md text-gray-300 hover:bg-gray-700 hover:text-white transition-all"
            >
              Empezar de Nuevo
            </button>
          </div>
        </div>

        {/* Panel de Salida */}
        <div className="bg-gray-800 p-6 rounded-2xl shadow-lg flex flex-col items-center justify-center min-h-[400px] lg:min-h-0">
          <div className="w-full h-full flex flex-col items-center justify-center border-2 border-dashed border-gray-600 rounded-lg p-4">
            {isLoading && (
              <div className="text-center">
                <Spinner />
                <p className="mt-4 text-lg text-gray-300 animate-pulse">Generando tu diseño...</p>
                <p className="mt-2 text-sm text-gray-400">
                  La IA está analizando tus imágenes para crear la escena perfecta.
                </p>
                <p className="mt-1 text-sm text-gray-400">
                  Este proceso puede tardar hasta un minuto. ¡La magia está en camino!
                </p>
              </div>
            )}
            {error && !isLoading && (
                <div className="text-center text-red-400">
                    <h3 className="font-bold text-lg">¡Oh no! Algo salió mal.</h3>
                    <p className="mt-2">{error}</p>
                </div>
            )}
            {generatedImage && !isLoading && (
              <div className="w-full h-full">
                 <h2 className="text-2xl font-semibold mb-4 text-gray-100 text-center">¡Tu Habitación de Ensueño!</h2>
                 <img src={generatedImage} alt="Habitación generada por IA" className="w-full h-auto object-contain rounded-lg shadow-2xl" />
              </div>
            )}
            {!isLoading && !error && !generatedImage && (
              <div className="text-center text-gray-500">
                <ImageIcon className="w-16 h-16 mx-auto" />
                <p className="mt-4 text-lg">Tu habitación renderizada aparecerá aquí.</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;