import React, { useCallback, useState } from 'react';
import { Upload, Image as ImageIcon, X } from 'lucide-react';

interface ImageUploaderProps {
  onImageSelect: (base64: string, mimeType: string) => void;
  selectedImage: string | null;
  onClear: () => void;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({ onImageSelect, selectedImage, onClear }) => {
  const [isDragging, setIsDragging] = useState(false);

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('Please upload an image file');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      onImageSelect(result, file.type);
    };
    reader.readAsDataURL(file);
  };

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  }, []);

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  if (selectedImage) {
    return (
      <div className="relative w-full max-w-md mx-auto mb-8 rounded-xl overflow-hidden shadow-2xl border border-slate-700 group">
        <img src={selectedImage} alt="Reference" className="w-full h-64 object-cover" />
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <button 
            onClick={onClear}
            className="bg-red-500/90 hover:bg-red-600 text-white px-4 py-2 rounded-full flex items-center gap-2 backdrop-blur-sm transition-all transform hover:scale-105"
          >
            <X size={18} /> Remove Image
          </button>
        </div>
        <div className="absolute top-2 left-2 bg-black/60 backdrop-blur-md text-xs font-bold text-white px-2 py-1 rounded">
          Reference Image
        </div>
      </div>
    );
  }

  return (
    <div 
      className={`
        w-full max-w-2xl mx-auto h-64 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all duration-300
        ${isDragging ? 'border-blue-500 bg-blue-500/10' : 'border-slate-600 hover:border-slate-400 hover:bg-slate-800/50'}
      `}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      onClick={() => document.getElementById('file-input')?.click()}
    >
      <input 
        type="file" 
        id="file-input" 
        className="hidden" 
        accept="image/*" 
        onChange={onInputChange} 
      />
      <div className="bg-slate-800 p-4 rounded-full mb-4 shadow-lg">
        <Upload className="w-8 h-8 text-blue-400" />
      </div>
      <h3 className="text-xl font-semibold text-slate-200 mb-2">Upload Reference Image</h3>
      <p className="text-slate-400 text-sm text-center px-4">
        Drag & drop an image here, or click to select.<br/>
        <span className="opacity-70">We'll generate variations based on this source.</span>
      </p>
    </div>
  );
};