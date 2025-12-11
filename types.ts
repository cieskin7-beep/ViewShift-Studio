export enum TabType {
  VIEWS = 'VIEWS',
  ANGLES = 'ANGLES',
  EXPRESSIONS = 'EXPRESSIONS',
  POSES = 'POSES',
  ASPECT_RATIOS = 'ASPECT_RATIOS'
}

export interface GenerationOption {
  id: string;
  label: string;
  promptSuffix: string; // The specific instruction added to the prompt
  icon?: string;
}

export interface GeneratedImage {
  id: string;
  originalImage: string; // Base64
  promptUsed: string;
  category: TabType;
  imageUrl: string | null; // Result Base64 or URL
  isLoading: boolean;
  error?: string;
  timestamp: number;
}

export interface TabConfig {
  id: TabType;
  label: string;
  description: string;
  options: GenerationOption[];
}