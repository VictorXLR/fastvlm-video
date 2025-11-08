import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { VLMProvider } from "./context/VLMContext.tsx";
import { SAMProvider } from "./context/SAMContext.tsx";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <VLMProvider>
      <SAMProvider>
        <App />
      </SAMProvider>
    </VLMProvider>
  </React.StrictMode>,
);
