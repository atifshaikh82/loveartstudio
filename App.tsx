
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { PromptInput } from './components/PromptInput';
import { ImageGallery } from './components/ImageGallery';
import { GeneratedImage, AspectRatio, ImageSize, AppState, Attachment } from './types';
import { generateImages } from './services/geminiService';

declare global {
  interface Window {
    aistudio?: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}

const App: React.FC = () => {
  const [hasApiKey, setHasApiKey] = useState<boolean>(false);
  const [isCheckingKey, setIsCheckingKey] = useState<boolean>(true);
  
  // App Logic State
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("3:4");
  const [imageSize, setImageSize] = useState<ImageSize>("1K");
  const [useGoogleSearch, setUseGoogleSearch] = useState(false);
  const [numVariations, setNumVariations] = useState(1);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [images, setImages] = useState<GeneratedImage[]>([]);
  const [status, setStatus] = useState<AppState>(AppState.IDLE);
  const [error, setError] = useState<string | null>(null);
  const [elapsedTime, setElapsedTime] = useState<number>(0);

  useEffect(() => {
    const checkKey = async () => {
      // 1. Check process.env (injected)
      if (process.env.API_KEY) {
        setHasApiKey(true);
      } 
      // 2. Check AI Studio selection
      else if (window.aistudio) {
        try {
          const has = await window.aistudio.hasSelectedApiKey();
          setHasApiKey(has);
        } catch (e) {
          console.error("Error checking API key:", e);
        }
      }
      setIsCheckingKey(false);
    };
    checkKey();
  }, []);

  const handleSelectKey = async () => {
    if (window.aistudio) {
      await window.aistudio.openSelectKey();
      // Assume success as per guidelines to avoid race condition
      setHasApiKey(true);
    }
  };

  const handleGenerate = async (overridePrompt?: string, overrideAttachments?: Attachment[]) => {
    const currentPrompt = overridePrompt ?? prompt;
    const currentAttachments = overrideAttachments ?? attachments;

    if (!currentPrompt.trim() && currentAttachments.length === 0) return;

    // Ensure we have the latest key state before generating if possible, 
    // but generateImages pulls process.env.API_KEY which is injected.
    
    setStatus(AppState.GENERATING);
    setError(null);
    setElapsedTime(0);
    
    const startTime = Date.now();
    const timerInterval = setInterval(() => {
      setElapsedTime((Date.now() - startTime) / 1000);
    }, 100);

    try {
      const results = await generateImages({
        prompt: currentPrompt,
        aspectRatio,
        imageSize,
        useGoogleSearch,
        numVariations,
        attachments: currentAttachments
      });

      if (results && results.length > 0) {
        const newImages: GeneratedImage[] = results.map((res, index) => ({
          id: `${Date.now()}-${index}`,
          url: res.imageUrl,
          prompt: currentPrompt || 'Image manipulation',
          timestamp: Date.now(),
          config: { aspectRatio, imageSize, useGoogleSearch },
          sources: res.sources
        }));
        setImages(prev => [...newImages, ...prev]);
        setStatus(AppState.IDLE);
      } else {
        throw new Error("Generation completed but returned no image data. Please try a different prompt.");
      }
    } catch (err: any) {
      console.error(err);
      const msg = err.message || "";
      if (msg.includes("API Key missing") || msg.includes("Requested entity was not found")) {
        setHasApiKey(false);
        setError("API Key session expired or invalid. Please re-select your key.");
      } else if (msg.includes("429") || msg.toLowerCase().includes("quota exceeded")) {
        setError("QUOTA EXCEEDED: Your current API key has run out of free-tier credits. Please switch to an API key from a Paid GCP project to continue 2K/4K generation.");
      } else if (msg.includes("503") || msg.includes("overloaded")) {
        setError(`SERVER OVERLOAD: The high-performance ${imageSize} model is at capacity. Retrying usually works in 5-10 seconds.`);
      } else {
        setError(msg || "Generation failed. The server might be busy or the request was blocked.");
      }
      setStatus(AppState.ERROR);
    } finally {
      clearInterval(timerInterval);
    }
  };

  const handleRemix = (base64Image: string, newPrompt: string) => {
    const remixAttachment: Attachment = {
      id: `remix-${Date.now()}`,
      data: base64Image,
      mimeType: 'image/png'
    };
    handleGenerate(newPrompt, [remixAttachment]);
  };

  const handleDeleteImage = (id: string) => {
    setImages(prev => prev.filter(img => img.id !== id));
  };

  const handleSwitchKey = async () => {
    if (window.aistudio) {
      await window.aistudio.openSelectKey();
      setHasApiKey(true);
    } else {
      window.location.reload();
    }
  };

  if (isCheckingKey) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-white">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 bg-black rounded-full animate-bounce flex items-center justify-center text-white font-bold">L</div>
        </div>
      </div>
    );
  }

  if (!hasApiKey) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 p-6">
        <div className="max-w-md w-full text-center space-y-6">
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 bg-black rounded-full flex items-center justify-center text-white text-3xl font-bold shadow-xl">L</div>
          </div>
          <h1 className="text-3xl font-black text-gray-900">High-Fidelity Studio</h1>
          <p className="text-gray-600">To generate 2K, 3K, and 4K masterworks, connect your paid Google Cloud API key.</p>
          
          <div className="flex flex-col gap-3">
            <button 
              onClick={handleSelectKey}
              className="w-full bg-black text-white px-8 py-4 rounded-2xl font-bold hover:bg-gray-800 transition-colors shadow-2xl active:scale-95"
            >
              Connect Google Cloud API Key
            </button>
          </div>
          
          <div className="pt-6 border-t border-gray-200">
             <p className="text-[10px] text-gray-400 uppercase tracking-widest font-bold mb-2">
              Privacy Note
            </p>
            <p className="text-xs text-gray-500">
              Your API key is sent directly to Google. It is never saved to our servers.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen text-gray-900 selection:bg-orange-100 selection:text-orange-900">
      <Sidebar />
      
      <main className="flex-1 flex flex-col relative">
        <Header />
        
        <div className="flex-1 flex flex-col items-center pt-24 px-4 pb-12 overflow-y-auto">
          <div className="text-center mb-8 max-w-2xl">
            <h1 className="text-5xl md:text-7xl font-black tracking-tight mb-2">
              Design with <span className="inline-flex items-center justify-center bg-black text-white rounded-full w-12 h-12 md:w-16 md:h-16 mr-2">L</span> Lovart
            </h1>
            <p className="text-gray-400 text-lg font-medium">Ultra-high resolution design at your fingertips</p>
          </div>

          <PromptInput 
            prompt={prompt}
            setPrompt={setPrompt}
            aspectRatio={aspectRatio}
            setAspectRatio={setAspectRatio}
            imageSize={imageSize}
            setImageSize={setImageSize}
            useGoogleSearch={useGoogleSearch}
            setUseGoogleSearch={setUseGoogleSearch}
            numVariations={numVariations}
            setNumVariations={setNumVariations}
            attachments={attachments}
            setAttachments={setAttachments}
            onGenerate={() => handleGenerate()}
            isGenerating={status === AppState.GENERATING}
            elapsedTime={elapsedTime}
          />

          {error && (
            <div className="mt-6 p-6 max-w-2xl w-full bg-red-50 text-red-700 rounded-[2rem] border border-red-100 flex flex-col gap-4 shadow-xl animate-in fade-in slide-in-from-top-2 duration-300">
              <div className="flex items-center gap-3">
                <div className="bg-red-600 p-1.5 rounded-full">
                   <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                </div>
                <span className="font-black text-[10px] uppercase tracking-widest text-red-600">
                  {error.includes("QUOTA") ? "Billing / Quota Error" : "High-Res Interrupt"}
                </span>
              </div>
              <p className="text-sm font-bold leading-relaxed">{error}</p>
              
              <div className="flex items-center gap-3 mt-1">
                {error.includes("QUOTA") ? (
                  <button 
                    onClick={handleSwitchKey}
                    className="bg-black text-white px-8 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-gray-800 transition-all active:scale-95 flex items-center gap-2"
                  >
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" /></svg>
                    Switch API Key
                  </button>
                ) : (
                  <button 
                    onClick={() => handleGenerate()}
                    className="bg-black text-white px-8 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-gray-800 transition-all active:scale-95"
                  >
                    Force Retry
                  </button>
                )}
                <button 
                  onClick={() => setError(null)}
                  className="text-red-400 px-4 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest hover:text-red-600 transition-all"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          <div className="mt-16 w-full max-w-6xl">
            <div className="flex items-center gap-2 mb-6">
              <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
              <h2 className="uppercase tracking-widest text-[10px] font-black text-gray-400">Creation History</h2>
              <span className="bg-gray-100 text-gray-500 rounded-full px-2 py-0.5 text-[10px] font-black">{images.length}</span>
            </div>
            
            <ImageGallery images={images} isGenerating={status === AppState.GENERATING} onRemix={handleRemix} onDelete={handleDeleteImage} />
          </div>
        </div>

        <div className="fixed bottom-6 right-6 flex items-center gap-4 bg-white/90 backdrop-blur-xl border border-gray-100 shadow-2xl rounded-2xl p-2 z-[50]">
           <div className="flex items-center gap-4 px-4 py-2 border-r border-gray-100">
             <button className="text-gray-300 hover:text-gray-900 transition-colors"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M20 12H4" /></svg></button>
             <span className="text-sm font-black text-gray-400">100%</span>
             <button className="text-gray-300 hover:text-gray-900 transition-colors"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" /></svg></button>
           </div>
           <button className="flex items-center gap-2 px-4 py-2 text-xs font-black text-gray-500 hover:text-black uppercase tracking-widest transition-colors">
             Fit Screen
           </button>
        </div>
      </main>
    </div>
  );
};

export default App;
