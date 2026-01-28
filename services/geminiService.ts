
import { GoogleGenAI } from "@google/genai";
import { AspectRatio, ImageSize, GroundingSource, Attachment } from '../types';

export interface GenerateImageParams {
  prompt: string;
  aspectRatio: AspectRatio;
  imageSize: ImageSize;
  useGoogleSearch: boolean;
  numVariations: number;
  attachments?: Attachment[];
}

export interface GenerateImageResult {
  imageUrl: string;
  sources?: GroundingSource[];
}

const attemptGeneration = async (
  ai: any,
  params: GenerateImageParams
): Promise<GenerateImageResult | null> => {
  const { prompt, aspectRatio, imageSize, useGoogleSearch, attachments } = params;

  // Map 3K to 4K internally for highest possible quality
  const apiImageSize = imageSize === "3K" ? "4K" : imageSize;

  const parts: any[] = [];
  
  if (attachments && attachments.length > 0) {
    attachments.forEach(att => {
      const base64Data = att.data.split(',')[1];
      parts.push({
        inlineData: {
          data: base64Data,
          mimeType: att.mimeType
        }
      });
    });
  }

  // Inject a unique timestamp/ref to prevent caching and help vary results
  const refId = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const enhancedPrompt = imageSize === "3K" 
    ? `${prompt}. Ultra-high-fidelity 3000px masterwork. [id:${refId}]`
    : `${prompt} [id:${refId}]`;

  parts.push({ text: enhancedPrompt });

  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-image-preview',
    contents: { parts },
    config: {
      imageConfig: {
        aspectRatio: aspectRatio,
        imageSize: apiImageSize
      },
      tools: useGoogleSearch ? [{ googleSearch: {} }] : []
    },
  });

  let imageUrl = '';
  const sources: GroundingSource[] = [];

  if (response.candidates?.[0]?.content?.parts) {
    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        const base64EncodeString: string = part.inlineData.data;
        imageUrl = `data:${part.inlineData.mimeType || 'image/png'};base64,${base64EncodeString}`;
      }
    }
  }

  const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
  if (groundingChunks) {
    const seenUris = new Set<string>();
    for (const chunk of groundingChunks) {
      if (chunk.web && chunk.web.uri && !seenUris.has(chunk.web.uri)) {
        sources.push({
          title: chunk.web.title || chunk.web.uri,
          uri: chunk.web.uri
        });
        seenUris.add(chunk.web.uri);
      }
    }
  }

  return imageUrl ? { imageUrl, sources: sources.length > 0 ? sources : undefined } : null;
};

const singleGenerationWithRetry = async (
  ai: any,
  params: GenerateImageParams,
  maxRetries = 3,
  currentRetry = 0
): Promise<GenerateImageResult | null> => {
  try {
    return await attemptGeneration(ai, params);
  } catch (error: any) {
    const errorStr = (error.message || "").toLowerCase();
    const isOverloaded = errorStr.includes("503") || errorStr.includes("overloaded") || errorStr.includes("unavailable");
    
    if (isOverloaded && currentRetry < maxRetries) {
      // If server is busy, wait exponentially: 2s, 5s, 10s.
      // This allows the backend to clear its queue before we hammer it again.
      const waitTime = (Math.pow(2.5, currentRetry) * 2000) + (Math.random() * 1000); 
      
      console.warn(`[Lovart] Server busy at ${params.imageSize}. Cooling down ${Math.round(waitTime)}ms... (Attempt ${currentRetry + 1}/${maxRetries})`);
      
      await new Promise(resolve => setTimeout(resolve, waitTime));
      return singleGenerationWithRetry(ai, params, maxRetries, currentRetry + 1);
    }
    
    throw error;
  }
};

export const generateImages = async (
  params: GenerateImageParams
): Promise<GenerateImageResult[]> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) throw new Error("API Key missing");

  const ai = new GoogleGenAI({ apiKey });
  const results: GenerateImageResult[] = [];
  
  // SMART THROTTLING:
  // 1K is lightweight and can be generated in parallel.
  // 2K/3K/4K are heavy; parallel requests trigger 503s on almost all accounts.
  // Sequential is "speedy" because it avoids the 503 retry loops that waste minutes.
  const useSequential = params.imageSize !== "1K";

  if (useSequential) {
    for (let i = 0; i < params.numVariations; i++) {
      console.log(`[Lovart] Generating Variation ${i + 1}/${params.numVariations} (${params.imageSize})...`);
      const res = await singleGenerationWithRetry(ai, params);
      if (res) results.push(res);
    }
  } else {
    // 1K Staggered Parallel
    const variationsPromises = Array.from({ length: params.numVariations }).map((_, i) => {
      return new Promise<GenerateImageResult | null>(async (resolve) => {
        if (i > 0) await new Promise(r => setTimeout(r, i * 400));
        resolve(await singleGenerationWithRetry(ai, params));
      });
    });
    const parallelResults = await Promise.all(variationsPromises);
    parallelResults.forEach(res => { if (res) results.push(res); });
  }

  return results;
};
