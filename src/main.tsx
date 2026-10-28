import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { VLMProvider } from "./context/VLMContext.tsx";
import { EmbeddingProvider } from "./context/EmbeddingContext.tsx";
import { FaceDistanceProvider } from "./context/FaceDistanceContext.tsx";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <FaceDistanceProvider>
      <VLMProvider>
        <EmbeddingProvider>
          <App />
        </EmbeddingProvider>
      </VLMProvider>
    </FaceDistanceProvider>
  </React.StrictMode>,
);
