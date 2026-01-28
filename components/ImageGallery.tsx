
import React, { useState, useRef, useEffect } from 'react';
import { GeneratedImage } from '../types';

interface ImageGalleryProps {
  images: GeneratedImage[];
  isGenerating: boolean;
  onRemix?: (base64Image: string, newPrompt: string) => void;
  onDelete?: (id: string) => void;
}

export const ImageGallery: React.FC<ImageGalleryProps> = ({ images, isGenerating, onRemix, onDelete }) => {
  const [selectedImage, setSelectedImage] = useState<GeneratedImage | null>(null);
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);
  const [remixPrompt, setRemixPrompt] = useState('');
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (selectedImage) {
      setRemixPrompt(selectedImage.prompt);
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }
    }
  }, [selectedImage]);

  const performDownload = (imageUrl: string, id: string, format: 'png' | 'jpeg' | 'svg') => {
    const fileName = `lovart-${id}.${format === 'jpeg' ? 'jpg' : format}`;
    
    // Optimization: If we're downloading a PNG and the source is already a PNG data URL,
    // we download it directly. This bypasses the canvas re-encoding step entirely,
    // preserving the original 4K resolution, bit depth, and large file size (20MB+)
    // exactly as returned by the Gemini API.
    if (imageUrl.startsWith('data:image/png') && format === 'png') {
      const link = document.createElement('a');
      link.href = imageUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }

    // For other formats (like JPEG) or if the source isn't a direct match, use canvas with max quality
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        if (format === 'jpeg') {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(img, 0, 0);
        const mimeType = format === 'png' ? 'image/png' : 'image/jpeg';
        
        // Use toBlob instead of toDataURL for better memory management and precise quality control
        canvas.toBlob((blob) => {
          if (blob) {
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = fileName;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
          }
        }, mimeType, 1.0); // 1.0 quality for maximum fidelity
      }
    };
    img.src = imageUrl;
  };

  const handleRemix = () => {
    if (selectedImage && onRemix) {
      onRemix(selectedImage.url, remixPrompt);
      setSelectedImage(null);
    }
  };

  if (images.length === 0 && !isGenerating) {
    return (
      <div className="w-full h-64 rounded-[2rem] border-2 border-dashed border-gray-100 flex flex-col items-center justify-center gap-4 bg-white/30">
        <svg className="w-10 h-10 text-gray-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        <p className="text-gray-300 font-bold tracking-widest text-xs uppercase">Your gallery is empty</p>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {isGenerating && (
          <div className="aspect-square bg-gray-50 rounded-2xl overflow-hidden flex flex-col items-center justify-center border border-gray-100 shadow-sm animate-pulse p-2 text-center">
            <div className="w-8 h-8 bg-gray-200 rounded-full mb-2"></div>
            <p className="text-gray-400 text-[10px] font-bold">Generating...</p>
          </div>
        )}
        {images.map((img) => (
          <div key={img.id} className="flex flex-col gap-2">
            <div className="group relative">
              {onDelete && (
                <button 
                  onClick={(e) => { e.stopPropagation(); onDelete(img.id); }}
                  className="absolute top-2 left-2 z-10 w-6 h-6 bg-black/60 hover:bg-red-600 text-white rounded-full flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 active:scale-90 shadow-sm backdrop-blur-sm"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
              <div 
                onClick={() => setSelectedImage(img)}
                className="relative rounded-2xl overflow-hidden shadow-sm bg-white border border-gray-100 hover:shadow-md transition-all duration-300 cursor-pointer aspect-square"
              >
                <img src={img.url} alt={img.prompt} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <span className="bg-white/90 backdrop-blur text-black text-[9px] font-black px-1.5 py-0.5 rounded shadow-sm">{img.config.imageSize}</span>
                </div>
              </div>
            </div>
            <button 
              onClick={(e) => { e.stopPropagation(); performDownload(img.url, img.id, 'png'); }}
              className="w-full flex items-center justify-center gap-1.5 py-1.5 bg-gray-50 hover:bg-black hover:text-white text-gray-400 rounded-xl transition-all border border-gray-100 group"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
              <span className="text-[11px] font-black uppercase">PNG {img.config.imageSize}</span>
            </button>
          </div>
        ))}
      </div>

      {selectedImage && (
        <div 
          ref={scrollContainerRef}
          className="fixed inset-0 z-[100] flex flex-col bg-[#050505] transition-all duration-300 overflow-y-auto overflow-x-auto scroll-smooth select-none"
        >
          {/* Top Bar - Header matches studio UI */}
          <div className="h-16 w-full flex items-center justify-between px-6 bg-black/90 backdrop-blur-xl border-b border-white/5 shrink-0 sticky top-0 z-[130]">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-white text-black rounded-full flex items-center justify-center font-black text-sm">L</div>
              <div className="text-white/80 text-[13px] font-medium tracking-wide">Lovart AI Design Studio</div>
            </div>
            
            <div className="flex items-center gap-4">
               <div className="relative">
                 <button 
                  onClick={() => setShowDownloadMenu(!showDownloadMenu)}
                  className="bg-white text-black px-5 py-2 rounded-xl font-black text-[11px] flex items-center gap-3 hover:bg-gray-100 transition-all uppercase tracking-widest shadow-lg"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                  Download
                  <svg className={`w-3.5 h-3.5 transition-transform ${showDownloadMenu ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                </button>
                {showDownloadMenu && (
                  <div className="absolute top-full mt-3 right-0 w-56 bg-white rounded-2xl p-2 shadow-2xl flex flex-col gap-1 z-[140] border border-gray-100 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                    <button onClick={() => { performDownload(selectedImage.url, selectedImage.id, 'png'); setShowDownloadMenu(false); }} className="w-full text-left px-4 py-3 rounded-xl hover:bg-indigo-50 text-black text-xs font-black flex justify-between items-center transition-colors">
                      <span>4K Lossless PNG</span>
                      <svg className="w-3.5 h-3.5 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" /></svg>
                    </button>
                    <button onClick={() => { performDownload(selectedImage.url, selectedImage.id, 'jpeg'); setShowDownloadMenu(false); }} className="w-full text-left px-4 py-3 rounded-xl hover:bg-gray-50 text-black text-xs font-black flex justify-between items-center transition-colors">
                      <span>Standard JPEG</span>
                    </button>
                  </div>
                )}
               </div>

               <div className="w-px h-6 bg-white/10 mx-2" />
               <button onClick={() => setSelectedImage(null)} className="p-2 text-white/40 hover:text-white transition-colors">
                 <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
               </button>
            </div>
          </div>

          {/* Actual Studio Content Area */}
          <div className="flex-1 flex flex-col items-center bg-[#050505] p-6 pt-10 pb-48">
            
            {/* LARGE ACTUAL SIZE IMAGE VIEW */}
            <div className="w-full flex flex-col items-center mb-24 min-h-[60vh] justify-center">
              <div className="relative inline-block shadow-[0_0_200px_rgba(0,0,0,1)] rounded-3xl bg-black border border-white/5 ring-1 ring-white/10 group transition-all">
                <img 
                  src={selectedImage.url} 
                  alt="Actual Size View"
                  className={`block transition-all duration-500 cursor-zoom-out`}
                  style={{ 
                    width: 'auto',
                    height: 'auto',
                    maxWidth: 'none',
                    display: 'block'
                  }}
                  onClick={() => setSelectedImage(null)}
                />
                
                {/* Badge showing rendering mode */}
                <div className="absolute top-8 left-8 bg-black/80 backdrop-blur-xl px-5 py-2.5 rounded-full border border-white/10 text-[10px] font-black text-white/60 uppercase tracking-widest pointer-events-none shadow-2xl">
                  Actual Resolution • {selectedImage.config.imageSize}
                </div>
              </div>
            </div>

            {/* REMIX PROMPT CARD - Positioned Under the Image */}
            <div className="w-full max-w-6xl">
              <div className="bg-[#0f0f0f] border border-white/5 rounded-[3.5rem] p-12 shadow-[0_40px_100px_rgba(0,0,0,1)] ring-1 ring-white/5 relative">
                <div className="flex flex-col gap-10">
                  <div className="flex items-center gap-4 px-2">
                    <div className="w-2 h-2 rounded-full bg-[#5154ee] shadow-[0_0_15px_#5154ee]" />
                    <span className="text-white/40 text-[11px] font-black uppercase tracking-[0.4em]">Remix Prompt</span>
                  </div>
                  
                  <textarea 
                    className="w-full bg-transparent text-white text-3xl md:text-4xl font-light resize-none focus:outline-none placeholder-white/5 border-none transition-all leading-relaxed tracking-tight"
                    value={remixPrompt}
                    rows={4}
                    onChange={(e) => setRemixPrompt(e.target.value)}
                    placeholder="Evolve this design..."
                  />

                  <div className="flex items-center justify-between pt-16 border-t border-white/5">
                    <div className="text-white/20 text-sm font-medium px-2">
                      Editing original at <span className="text-white/50 font-black tracking-widest">{selectedImage.config.imageSize}</span> quality
                    </div>
                    
                    <button 
                      onClick={handleRemix}
                      className="bg-[#5154ee] hover:bg-[#6265f7] text-white px-20 py-6 rounded-[2.5rem] font-black text-xs transition-all shadow-[0_15px_30px_rgba(81,84,238,0.3)] uppercase tracking-[0.25em] active:scale-95 flex items-center justify-center min-w-[240px]"
                    >
                      Run Remix
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          {/* Studio Action Bar - Floating at bottom */}
          <div className="fixed bottom-10 left-1/2 -translate-x-1/2 flex items-center bg-black/90 backdrop-blur-3xl border border-white/10 rounded-full shadow-[0_30px_100px_rgba(0,0,0,1)] z-[120] p-2 ring-1 ring-white/10 group hover:ring-white/20 transition-all">
             <button 
                onClick={() => {
                  if (scrollContainerRef.current) {
                    scrollContainerRef.current.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
                  }
                }}
                className="text-white/40 hover:text-white transition-all text-[11px] font-black uppercase tracking-[0.2em] px-12 py-5"
             >
               Edit Details
             </button>
             <button 
              onClick={() => performDownload(selectedImage.url, selectedImage.id, 'png')}
              className="bg-white text-black px-14 py-5 rounded-full font-black text-[11px] uppercase tracking-[0.2em] flex items-center gap-3 hover:bg-gray-100 transition-all shadow-2xl active:scale-95"
             >
               <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
               Download 4K PNG
             </button>
          </div>
        </div>
      )}
    </>
  );
};
