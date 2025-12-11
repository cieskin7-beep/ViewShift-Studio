import { GoogleGenAI } from "@google/genai";

const MODEL_FLASH = 'gemini-2.5-flash-image';
const MODEL_PRO = 'gemini-3-pro-image-preview';

export interface GenerationConfig {
  view?: string;
  angle?: string;
  expression?: string;
  pose?: string;
  useHighQuality?: boolean;
  apiKey?: string;
}

/**
 * Generates a variation of an image based on a prompt using Gemini.
 * @param base64Image The source image in Base64 format.
 * @param mimeType The MIME type of the image.
 * @param config Object containing specific instructions (view, angle, expression, pose, quality, apiKey).
 * @param targetAspectRatio Optional target aspect ratio (e.g. "16:9").
 * @returns Promise resolving to the Base64 string of the generated image.
 */
export const generateImageVariation = async (
  base64Image: string,
  mimeType: string,
  config: GenerationConfig,
  targetAspectRatio: string = "1:1"
): Promise<string> => {
  try {
    // Determine API Key: prioritize config.apiKey, fallback to process.env.API_KEY
    const apiKey = config.apiKey || process.env.API_KEY;

    if (!apiKey) {
      throw new Error("API Key is missing. Please enter your API Key in Settings.");
    }

    // Initialize Gemini Client
    const ai = new GoogleGenAI({ apiKey: apiKey });

    // Clean base64 if it includes the data URI prefix
    const cleanBase64 = base64Image.split(',')[1] || base64Image;

    // Map valid API ratios. 
    let apiAspectRatio: "1:1" | "3:4" | "4:3" | "9:16" | "16:9" | undefined = undefined;

    switch (targetAspectRatio) {
      case '1:1':
        apiAspectRatio = '1:1';
        break;
      case '3:4':
      case '2:3': 
        apiAspectRatio = '3:4';
        break;
      case '4:3':
      case '3:2': 
        apiAspectRatio = '4:3';
        break;
      case '9:16':
      case '1:2':
        apiAspectRatio = '9:16';
        break;
      case '16:9':
      case '21:9': 
      case '2:1':  
        apiAspectRatio = '16:9';
        break;
      default:
        apiAspectRatio = '1:1';
    }

    // Select Model based on quality setting
    const modelName = config.useHighQuality ? MODEL_PRO : MODEL_FLASH;

    // Construct a composite prompt
    const parts = [];
    if (config.view) parts.push(`Viewpoint: ${config.view}`);
    if (config.angle) parts.push(`Camera Angle: ${config.angle}`);
    if (config.expression) parts.push(`Facial Expression: ${config.expression}`);
    if (config.pose) parts.push(`Body Pose: ${config.pose}`);

    const combinedInstructions = parts.join('\n      - ');

    const finalPrompt = `
      Analyze the style of the provided reference image first.
      Generate a variation of the subject in this image with the following specific changes:
      
      - ${combinedInstructions}
      
      CRITICAL STYLE GUIDELINES:
      1. **Style Consistency**: You MUST output the image in the EXACT same artistic style as the reference.
      2. **Color Handling**: 
         - If the reference is a SKETCH, LINE ART, or UNCOLORED drawing, the output MUST be a monochrome/black-and-white sketch. **DO NOT ADD COLOR.**
         - If the reference is colored, match the color palette and shading technique exactly.
      3. **Character Consistency**: The subject's features, clothing, and accessories must remain identical.
      4. **Composition**: ${targetAspectRatio ? `Strictly adhere to the ${targetAspectRatio} aspect ratio requested.` : ''}
    `.trim();

    const requestConfig: any = {
        imageConfig: {}
    };

    if (apiAspectRatio) {
        requestConfig.imageConfig.aspectRatio = apiAspectRatio;
    }
    
    // For Pro model, we can request higher resolution if needed, but keeping it simple for now to avoid latency
    if (config.useHighQuality) {
        // requestConfig.imageConfig.imageSize = "2K"; // Optional: Enable for higher res on Pro
    }

    const response = await ai.models.generateContent({
      model: modelName,
      contents: {
        parts: [
          {
            text: finalPrompt,
          },
          {
            inlineData: {
              mimeType: mimeType,
              data: cleanBase64,
            },
          },
        ],
      },
      config: Object.keys(requestConfig.imageConfig).length > 0 ? requestConfig : undefined
    });

    // Parse response to find the image part
    if (response.candidates && response.candidates.length > 0) {
      const parts = response.candidates[0].content.parts;
      
      for (const part of parts) {
        if (part.inlineData && part.inlineData.data) {
          return `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}`;
        }
      }
    }

    throw new Error("No image data found in the response.");

  } catch (error: any) {
    console.error("Gemini Generation Error:", error);
    // Propagate the specific error message
    throw new Error(error.message || "Unknown error occurred during generation");
  }
};