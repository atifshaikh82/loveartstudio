
import React, { useState, useRef, useEffect } from 'react';
import { AspectRatio, ImageSize, Attachment } from '../types';

interface PromptInputProps {
  prompt: string;
  setPrompt: (v: string) => void;
  aspectRatio: AspectRatio;
  setAspectRatio: (v: AspectRatio) => void;
  imageSize: ImageSize;
  setImageSize: (v: ImageSize) => void;
  useGoogleSearch: boolean;
  setUseGoogleSearch: (v: boolean) => void;
  numVariations: number;
  setNumVariations: (v: number) => void;
  attachments: Attachment[];
  setAttachments: (v: Attachment[] | ((prev: Attachment[]) => Attachment[])) => void;
  onGenerate: () => void;
  isGenerating: boolean;
  elapsedTime: number;
}

export const PromptInput: React.FC<PromptInputProps> = ({
  prompt,
  setPrompt,
  aspectRatio,
  setAspectRatio,
  imageSize,
  setImageSize,
  useGoogleSearch,
  setUseGoogleSearch,
  numVariations,
  setNumVariations,
  attachments,
  setAttachments,
  onGenerate,
  isGenerating,
  elapsedTime
}) => {
  const [showSizeDropdown, setShowSizeDropdown] = useState(false);
  const [showAspectDropdown, setShowAspectDropdown] = useState(false);
  const [showVariationsDropdown, setShowVariationsDropdown] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const blob = items[i].getAsFile();
        if (blob) {
          const reader = new FileReader();
          reader.onload = (event) => {
            const base64 = event.target?.result as string;
            const preview = URL.createObjectURL(blob);
            const id = `paste-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
            
            setAttachments(prev => [...prev, {
              id,
              data: base64,
              preview,
              mimeType: blob.type
            }]);
          };
          reader.readAsDataURL(blob);
        }
      }
    }
  };

  const removeAttachment = (id: string) => {
    const att = attachments.find(a => a.id === id);
    if (att?.preview) URL.revokeObjectURL(att.preview);
    setAttachments(prev => prev.filter(a => a.id !== id));
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []) as File[];
    if (files.length === 0) return;

    for (const file of files) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        const preview = URL.createObjectURL(file);
        const id = `file-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;

        setAttachments(prev => [...prev, {
          id,
          data: base64,
          preview,
          mimeType: file.type
        }]);
      };
      reader.readAsDataURL(file);
    }
    
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Cleanup all preview URLs on unmount
  useEffect(() => {
    return () => {
      attachments.forEach(att => {
        if (att.preview) URL.revokeObjectURL(att.preview);
      });
    };
  }, []);

  return (
    <div className="w-full max-w-3xl flex flex-col items-center gap-6">
      <div className="w-full bg-white rounded-[2.5rem] shadow-2xl p-6 border border-gray-50 flex flex-col gap-4">
        <textarea
          className="w-full h-32 resize-none text-xl font-medium placeholder-gray-300 focus:outline-none bg-transparent"
          placeholder="Ask Lovart to make a high quality... (Paste images here)"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onPaste={handlePaste}
        />

        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-3 p-2 bg-gray-50 rounded-2xl border border-gray-100">
            {attachments.map((att) => (
              <div key={att.id} className="relative group w-20 h-20 rounded-xl overflow-hidden border-2 border-white shadow-sm bg-gray-200">
                <img 
                  src={att.preview || att.data} 
                  className="w-full h-full object-cover" 
                  alt="Thumbnail" 
                />
                <button 
                  onClick={() => removeAttachment(att.id)}
                  className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>
            ))}
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="w-20 h-20 rounded-xl border-2 border-dashed border-gray-200 flex items-center justify-center text-gray-300 hover:text-gray-400 hover:border-gray-300 transition-all"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
            </button>
          </div>
        )}
        
        <input 
          type="file" 
          ref={fileInputRef} 
          className="hidden" 
          accept="image/*"
          multiple
          onChange={handleFileChange}
        />

        <div className="flex items-center justify-between mt-2">
          <div className="flex items-center gap-2">
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 text-gray-400 font-bold hover:text-black transition-colors px-2 py-1"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" /></svg>
              <span className="text-sm">Attach Images</span>
            </button>
          </div>

          <div className="flex items-center gap-3">
             <div className="flex items-center gap-1 bg-gray-50 rounded-full px-4 py-2 border border-gray-100">
               <ConfigButton active={false} icon={<IdeaIcon />} />
               <ConfigButton active={false} icon={<FastIcon />} />
               <ConfigButton 
                active={useGoogleSearch} 
                onClick={() => setUseGoogleSearch(!useGoogleSearch)}
                icon={<WorldIcon />} 
               />
               <ConfigButton active={true} icon={<CubeIcon />} />
             </div>
             
             {isGenerating ? (
               <div className="bg-[#e22e26] text-white px-5 py-4 rounded-full flex items-center gap-3 shadow-lg font-mono min-w-[100px] justify-center transition-all animate-pulse">
                 <div className="w-3.5 h-3.5 bg-white rounded-sm"></div>
                 <span className="text-lg font-black tracking-tighter">{elapsedTime.toFixed(1)}s</span>
               </div>
             ) : (
               <button 
                  onClick={onGenerate}
                  disabled={isGenerating || (!prompt.trim() && attachments.length === 0)}
                  className={`p-4 rounded-2xl transition-all shadow-md ${isGenerating || (!prompt.trim() && attachments.length === 0) ? 'bg-gray-100 text-gray-300' : 'bg-gray-100 text-gray-400 hover:bg-black hover:text-white'}`}
               >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" /></svg>
               </button>
             )}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-3">
        {/* Model Selector */}
        <div className="flex items-center overflow-hidden rounded-full shadow-sm border border-gray-100">
          <div className="bg-[#f06424] text-white px-6 py-2.5 flex items-center gap-2">
            <svg className="w-4 h-4 fill-white" viewBox="0 0 24 24"><path d="M12 2L4.5 20.29l.71.71L12 18l6.79 3 .71-.71z"/></svg>
            <span className="text-sm font-black whitespace-nowrap">Nano Banana Pro</span>
          </div>
        </div>

        {/* Aspect Ratio */}
        <div className="relative">
          <button 
            onClick={() => {
              setShowAspectDropdown(!showAspectDropdown);
              setShowSizeDropdown(false);
              setShowVariationsDropdown(false);
            }}
            className="bg-white border border-gray-100 rounded-full px-6 py-2.5 shadow-sm text-sm font-black flex items-center gap-2 hover:bg-gray-50 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
            Size ({aspectRatio})
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
          </button>
          {showAspectDropdown && (
            <div className="absolute bottom-full mb-2 w-48 left-1/2 -translate-x-1/2 bg-black text-white rounded-2xl p-2 shadow-2xl z-30">
              {(["1:1", "3:4", "4:3", "9:16", "16:9"] as AspectRatio[]).map(ratio => (
                <button 
                  key={ratio}
                  onClick={() => { setAspectRatio(ratio); setShowAspectDropdown(false); }}
                  className={`w-full text-left px-4 py-2 rounded-xl hover:bg-white/10 text-sm font-bold ${aspectRatio === ratio ? 'bg-white/20' : ''}`}
                >
                  {ratio}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Variations Dropdown */}
        <div className="relative">
          <button 
            onClick={() => {
              setShowVariationsDropdown(!showVariationsDropdown);
              setShowAspectDropdown(false);
              setShowSizeDropdown(false);
            }}
            className="bg-white border border-gray-100 rounded-full px-6 py-2.5 shadow-sm text-sm font-black flex items-center gap-2 hover:bg-gray-50 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            {numVariations} {numVariations === 1 ? 'Variation' : 'Variations'}
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
          </button>
          {showVariationsDropdown && (
            <div className="absolute bottom-full mb-2 w-40 left-1/2 -translate-x-1/2 bg-black text-white rounded-2xl p-2 shadow-2xl z-30">
              {[1, 2, 3, 4].map(num => (
                <button 
                  key={num}
                  onClick={() => { setNumVariations(num); setShowVariationsDropdown(false); }}
                  className={`w-full text-left px-4 py-2 rounded-xl hover:bg-white/10 text-sm font-bold ${numVariations === num ? 'bg-white/20' : ''}`}
                >
                  {num} {num === 1 ? 'Variation' : 'Variations'}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Quality/Size */}
        <div className="relative">
          <button 
            onClick={() => {
              setShowSizeDropdown(!showSizeDropdown);
              setShowAspectDropdown(false);
              setShowVariationsDropdown(false);
            }}
            className="bg-black text-white border border-gray-900 rounded-full px-6 py-2.5 shadow-lg text-sm font-black flex items-center gap-2 hover:bg-gray-800 transition-colors"
          >
            <svg className="w-4 h-4 text-yellow-400 fill-yellow-400" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" /></svg>
            {imageSize}
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
          </button>
          {showSizeDropdown && (
            <div className="absolute bottom-full mb-2 w-32 left-1/2 -translate-x-1/2 bg-[#1e1e1e] text-white rounded-2xl p-2 shadow-2xl z-30 overflow-hidden">
              {(["1K", "2K", "3K", "4K"] as ImageSize[]).map(size => (
                <button 
                  key={size}
                  onClick={() => { setImageSize(size); setShowSizeDropdown(false); }}
                  className={`w-full text-left px-4 py-3 rounded-xl hover:bg-white/10 text-sm font-black transition-colors ${imageSize === size ? 'bg-white/20' : ''}`}
                >
                  {size}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const ConfigButton: React.FC<{ active: boolean; icon: React.ReactNode; onClick?: () => void }> = ({ active, icon, onClick }) => (
  <button 
    onClick={onClick}
    className={`p-2 rounded-xl transition-all ${active ? 'bg-indigo-50 text-indigo-600' : 'text-gray-300 hover:text-gray-600'}`}
  >
    {icon}
  </button>
);

const IdeaIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.674a1 1 0 01.992.883l.193 1.728A1 1 0 0114.53 21H9.47a1 1 0 01-.992-1.111l.193-1.728a1 1 0 01.992-.883zm1.337-14.207a1.105 1.105 0 00-.97.641 1.105 1.105 0 00.165 1.17l.334.34a1.105 1.105 0 01.122 1.45l-.484.892a1.105 1.105 0 01-1.317.507l-1.016-.324a1.105 1.105 0 00-1.13.235l-1.047 1.047a1.105 1.105 0 00-.235 1.13l.324 1.016a1.105 1.105 0 01-.507 1.317l-.892.484a1.105 1.105 0 01-1.45-.122l-.34-.334a1.105 1.105 0 00-1.17-.165 1.105 1.105 0 00-.641.97v1.48a1.105 1.105 0 00.641.97 1.105 1.105 0 001.17-.165l.34-.334a1.105 1.105 0 011.45.122l.892.484a1.105 1.105 0 01.507 1.317l-.324 1.016a1.105 1.105 0 00.235 1.13l1.047 1.047a1.105 1.105 0 001.13.235l1.016-.324a1.105 1.105 0 011.317.507l.484.892a1.105 1.105 0 01-.122 1.45l-.334.34a1.105 1.105 0 00.165-1.17 1.105 1.105 0 00-.97-.641h1.48a1.105 1.105 0 00.97-.641 1.105 1.105 0 00-.165-1.17l-.334-.34a1.105 1.105 0 01-.122-1.45l.484-.892a1.105 1.105 0 011.317-.507l1.016.324a1.105 1.105 0 001.13-.235l1.047-1.047a1.105 1.105 0 00.235-1.13l-.324-1.016a1.105 1.105 0 01.507-1.317l.892-.484a1.105 1.105 0 011.45.122l.34.334a1.105 1.105 0 001.17.165 1.105 1.105 0 00.641-.97v-1.48a1.105 1.105 0 00-.641-.97 1.105 1.105 0 00-1.17.165l-.34.334a1.105 1.105 0 01-1.45-.122l-.892-.484a1.105 1.105 0 01-.507-1.317l.324-1.016a1.105 1.105 0 00-.235-1.13l-1.047-1.047a1.105 1.105 0 00-1.13-.235l-1.016.324a1.105 1.105 0 01-1.317-.507l-.484-.892a1.105 1.105 0 01.122-1.45l.334-.34a1.105 1.105 0 00.165-1.17 1.105 1.105 0 00-.97-.641h-1.48z" /></svg>
);

const FastIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
);

const WorldIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.6 9h16.8M3.6 15h16.8" /></svg>
);

const CubeIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>
);
