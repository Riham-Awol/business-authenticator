import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { AuthProvider, MetaProvider, UIProvider } from "./state";
import App from "./App";
import "./styles.css";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <MetaProvider>
          <UIProvider>
            <App />
          </UIProvider>
        </MetaProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
