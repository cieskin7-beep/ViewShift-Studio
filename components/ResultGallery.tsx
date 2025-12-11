import React, { useState, useMemo } from 'react';
import { Download, RefreshCw, AlertCircle, CheckCircle2, Circle, CheckSquare, FolderDown, Loader2, Trash2 } from 'lucide-react';
import { GeneratedImage } from '../types';
import JSZip from 'jszip';

interface ResultGalleryProps {
  images: GeneratedImage[];
  onDelete: (ids: string[]) => void;
}

export const ResultGallery: React.FC<ResultGalleryProps> = ({ images, onDelete }) => {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isZipping, setIsZipping] = useState(false);

  // Filter only successfully generated images
  const completedImages = useMemo(() => 
    images.filter(img => img.imageUrl && !img.isLoading && !img.error),
  [images]);

  if (images.length === 0) return null;

  const handleDownload = (dataUrl: string, id: string) => {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `viewshift-${id}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const toggleSelection = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedIds(newSet);
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === completedImages.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(completedImages.map(img => img.id)));
    }
  };

  const handleDeleteSelected = () => {
    if (window.confirm(`Are you sure you want to delete ${selectedIds.size} images?`)) {
        onDelete(Array.from(selectedIds));
        setSelectedIds(new Set());
    }
  };

  const downloadZip = async (targetImages: GeneratedImage[], zipName: string) => {
    if (targetImages.length === 0) return;
    
    setIsZipping(true);
    try {
      const zip = new JSZip();
      
      targetImages.forEach((img, index) => {
        if (img.imageUrl) {
          // Clean base64 string
          const base64Data = img.imageUrl.replace(/^data:image\/(png|jpeg|jpg);base64,/, "");
          const extension = img.imageUrl.includes('image/jpeg') ? 'jpg' : 'png';
          
          // Create a friendly filename
          const cleanPrompt = img.promptUsed.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 30);
          const filename = `${img.category}_${cleanPrompt}_${index + 1}.${extension}`;
          
          zip.file(filename, base64Data, { base64: true });
        }
      });

      const content = await zip.generateAsync({ type: "blob" });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(content);
      link.download = zipName;
      link.click();
      
      // Cleanup object URL
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);

    } catch (error) {
      console.error("Failed to zip images", error);
      alert("Failed to create zip file.");
    } finally {
      setIsZipping(false);
    }
  };

  const handleDownloadSelected = () => {
    const selectedImages = completedImages.filter(img => selectedIds.has(img.id));
    downloadZip(selectedImages, 'viewshift_selected.zip');
  };

  const handleDownloadAll = () => {
    downloadZip(completedImages, 'viewshift_all.zip');
  };

  const allSelected = completedImages.length > 0 && selectedIds.size === completedImages.length;

  return (
    <div className="mt-12 pb-20">
      {/* Toolbar */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6 gap-4 sticky top-[200px] z-30 bg-[#0f172a]/95 backdrop-blur py-4 border-b border-slate-800/50 -mx-4 px-4 md:mx-0 md:px-0 md:rounded-xl md:border-none md:bg-transparent md:sticky-none">
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <span className="w-1 h-8 bg-blue-500 rounded-full"></span>
          Generated Results 
          <span className="text-sm font-normal text-slate-500 ml-2">({images.length})</span>
        </h2>

        <div className="flex items-center gap-3 w-full md:w-auto flex-wrap">
          {completedImages.length > 0 && (
            <>
              <button 
                onClick={toggleSelectAll}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors text-sm font-medium"
              >
                {allSelected ? <CheckCircle2 size={16} className="text-blue-400"/> : <Circle size={16} />}
                {allSelected ? 'Deselect All' : 'Select All'}
              </button>

              {selectedIds.size > 0 && (
                <>
                    <button
                    onClick={handleDownloadSelected}
                    disabled={isZipping}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white transition-colors text-sm font-medium shadow-lg shadow-indigo-500/20"
                    >
                    {isZipping ? <Loader2 size={16} className="animate-spin"/> : <Download size={16} />}
                    Download Selected ({selectedIds.size})
                    </button>

                    <button
                    onClick={handleDeleteSelected}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition-colors text-sm font-medium"
                    >
                    <Trash2 size={16} />
                    Delete Selected ({selectedIds.size})
                    </button>
                </>
              )}

              <button
                onClick={handleDownloadAll}
                disabled={isZipping}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 transition-colors text-sm font-medium ml-auto md:ml-0"
              >
                {isZipping ? <Loader2 size={16} className="animate-spin"/> : <FolderDown size={16} />}
                Download All
              </button>
            </>
          )}
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {images.map((img) => {
          const isSelected = selectedIds.has(img.id);
          const isComplete = img.imageUrl && !img.isLoading && !img.error;

          return (
            <div 
              key={img.id} 
              className={`
                relative bg-slate-800 rounded-xl overflow-hidden border shadow-lg flex flex-col h-full animate-in fade-in duration-500 slide-in-from-bottom-4 transition-all
                ${isSelected ? 'border-blue-500 ring-1 ring-blue-500/50' : 'border-slate-700'}
              `}
            >
              {/* Image Area */}
              <div 
                className="relative aspect-square bg-slate-900 flex items-center justify-center group cursor-pointer"
                onClick={() => isComplete && toggleSelection(img.id)}
              >
                {img.isLoading ? (
                  <div className="flex flex-col items-center justify-center gap-3 p-4 text-center">
                    <RefreshCw className="w-8 h-8 text-blue-400 animate-spin" />
                    <p className="text-slate-400 text-sm animate-pulse">Dreaming up new pixels...</p>
                  </div>
                ) : img.error ? (
                  <div className="flex flex-col items-center justify-center gap-2 p-4 text-center text-red-400">
                    <AlertCircle className="w-8 h-8" />
                    <p className="text-sm">{img.error}</p>
                    <button 
                        onClick={(e) => { e.stopPropagation(); onDelete([img.id]); }}
                        className="mt-2 text-xs bg-red-500/10 text-red-400 px-3 py-1 rounded-full hover:bg-red-500/20"
                    >
                        Dismiss
                    </button>
                  </div>
                ) : img.imageUrl ? (
                  <>
                    <img src={img.imageUrl} alt="Generated" className="w-full h-full object-cover" />
                    
                    {/* Selection Overlay */}
                    <div className={`absolute inset-0 transition-colors ${isSelected ? 'bg-blue-500/10' : 'group-hover:bg-black/20'}`} />

                    {/* Checkbox Indicator */}
                    <div className="absolute top-3 left-3 z-10">
                        <div className={`
                            w-6 h-6 rounded-full flex items-center justify-center transition-all duration-200 backdrop-blur-sm
                            ${isSelected ? 'bg-blue-500 text-white scale-110 shadow-lg shadow-blue-500/30' : 'bg-black/40 text-white/50 hover:bg-black/60 hover:text-white'}
                        `}>
                            {isSelected ? <CheckCircle2 size={16} /> : <Circle size={16} />}
                        </div>
                    </div>

                    {/* Hover Actions - Added z-20 to ensure clickable above overlay */}
                    <div className="absolute inset-0 flex flex-col justify-end p-4 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-20">
                      <div className="flex justify-end pointer-events-auto items-center gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            // Immediate delete without confirmation for single items for better UX
                            onDelete([img.id]);
                          }}
                          className="bg-white/90 backdrop-blur text-red-500 p-2 rounded-lg hover:bg-white hover:text-red-600 transition-colors shadow-lg transform hover:scale-105"
                          title="Delete Image"
                        >
                          <Trash2 size={20} />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            img.imageUrl && handleDownload(img.imageUrl, img.id);
                          }}
                          className="bg-white/90 backdrop-blur text-slate-900 p-2 rounded-lg hover:bg-white transition-colors shadow-lg transform hover:scale-105"
                          title="Download Single Image"
                        >
                          <Download size={20} />
                        </button>
                      </div>
                    </div>
                  </>
                ) : null}
              </div>

              {/* Meta Area */}
              <div className="p-4 bg-slate-800 border-t border-slate-700 flex-1 flex flex-col justify-between">
                 <div onClick={() => isComplete && toggleSelection(img.id)} className="cursor-pointer">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-blue-400 bg-blue-400/10 px-2 py-1 rounded">
                          {img.category}
                      </span>
                      <span className="text-xs text-slate-500">
                          {new Date(img.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="text-sm text-slate-300 line-clamp-2" title={img.promptUsed}>
                      {img.promptUsed}
                    </p>
                 </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};