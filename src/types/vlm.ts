import type { ModelPreset } from "../constants/models";

export type VLMContextValue = {
  isLoaded: boolean;
  isLoading: boolean;
  loadingStep: string;
  error: string | null;
  loadModel: (model: ModelPreset) => Promise<void>;
  runInference: (
    video: HTMLVideoElement,
    instruction: string,
    onTextUpdate?: (text: string) => void,
    quickReport?: boolean,
  ) => Promise<string>;
};
