import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { ToastProvider } from "./context/ToastContext";
import { SimulationProvider } from "./context/SimulationContext";
import "./assets/styles/global.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <ToastProvider>
        <SimulationProvider>
          <App />
        </SimulationProvider>
      </ToastProvider>
    </BrowserRouter>
  </React.StrictMode>
);