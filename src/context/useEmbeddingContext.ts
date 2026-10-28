import { useContext } from "react";
import { EmbeddingContext } from "./EmbeddingContext";
import type { EmbeddingContextValue } from "../types/embedding";

export function useEmbeddingContext(): EmbeddingContextValue {
  const ctx = useContext(EmbeddingContext);
  if (!ctx) throw new Error("useEmbeddingContext must be inside EmbeddingProvider");
  return ctx;
}
