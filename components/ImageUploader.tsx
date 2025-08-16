import React, { useRef, useCallback } from 'react';
import { ImageFile } from '../types';
import { UploadIcon } from './icons';

interface ImageUploaderProps {
  onFilesSelect: (images: ImageFile[]) => void;
  multiple: boolean;
  label: string;
  id: string;
}

const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.split(',')[1]); // remove the "data:image/jpeg;base64," part
    };
    reader.onerror = (error) => reject(error);
  });
};

export const ImageUploader: React.FC<ImageUploaderProps> = ({ onFilesSelect, multiple, label, id }) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    const imageFilePromises = Array.from(files).map(async (file: File) => {
      const base64 = await fileToBase64(file);
      return {
        id: `${file.name}-${file.lastModified}`,
        file,
        previewUrl: URL.createObjectURL(file),
        base64,
      };
    });

    const imageFiles = await Promise.all(imageFilePromises);
    onFilesSelect(imageFiles);
    
    // Reset input value to allow re-uploading the same file
    if (inputRef.current) {
        inputRef.current.value = "";
    }
  }, [onFilesSelect]);

  return (
    <div className="w-full">
      <label htmlFor={id} className="block text-sm font-medium text-gray-300 mb-2">
        {label}
      </label>
      <div 
        className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-600 border-dashed rounded-md cursor-pointer hover:border-indigo-500 transition-colors"
        onClick={() => inputRef.current?.click()}
      >
        <div className="space-y-1 text-center">
          <UploadIcon className="mx-auto h-12 w-12 text-gray-500" />
          <div className="flex text-sm text-gray-400">
            <p className="pl-1">Haz clic para subir {multiple ? 'archivos' : 'un archivo'}</p>
          </div>
          <p className="text-xs text-gray-500">PNG, JPG, GIF hasta 10MB</p>
          <input
            id={id}
            name={id}
            type="file"
            className="sr-only"
            ref={inputRef}
            multiple={multiple}
            accept="image/png, image/jpeg, image/gif"
            onChange={handleFileChange}
          />
        </div>
      </div>
    </div>
  );
};
