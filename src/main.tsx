import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { VLMProvider } from "./context/VLMContext.tsx";
import { FaceDistanceProvider } from "./context/FaceDistanceContext.tsx";

import { createFrameRecorder } from "./utils/frameTrace";
import { FrameTracePanel } from "./components/FrameTracePanel";

const frameRecorder = new URLSearchParams(location.search).get("xray") === "1" ? createFrameRecorder() : undefined;

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <FaceDistanceProvider>
      <VLMProvider tracer={frameRecorder?.tracer}>
        <App />
        {frameRecorder && <FrameTracePanel recorder={frameRecorder} />}
      </VLMProvider>
    </FaceDistanceProvider>
  </React.StrictMode>,
);
