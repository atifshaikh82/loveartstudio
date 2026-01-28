
export type AspectRatio = "1:1" | "3:4" | "4:3" | "9:16" | "16:9";
export type ImageSize = "1K" | "2K" | "3K" | "4K";

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface Attachment {
  id: string;
  data: string; // base64 with prefix
  preview?: string; // object URL for thumbnail
  mimeType: string;
}

export interface GeneratedImage {
  id: string;
  url: string;
  prompt: string;
  timestamp: number;
  config: {
    aspectRatio: AspectRatio;
    imageSize: ImageSize;
    useGoogleSearch: boolean;
  };
  sources?: GroundingSource[];
}

export enum AppState {
  IDLE = 'IDLE',
  GENERATING = 'GENERATING',
  ERROR = 'ERROR'
}
