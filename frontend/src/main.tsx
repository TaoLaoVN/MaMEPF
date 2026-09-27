import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, HashRouter } from "react-router-dom";

import App from "./App.tsx";
import { OFFLINE } from "./lib/offline.ts";
import { ThemeProvider } from "./lib/theme.tsx";
import "./index.css";

const Router = OFFLINE ? HashRouter : BrowserRouter;

document.documentElement.classList.toggle("android-app", OFFLINE);

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ThemeProvider>
      <Router>
        <App />
      </Router>
    </ThemeProvider>
  </React.StrictMode>,
);
