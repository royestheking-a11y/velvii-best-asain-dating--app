import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.tsx";
import "./index.css";
import "./styles/velvii.css";
import './components/pwa/installPrompt';

import { ErrorBoundary } from '@/components/ui/ErrorBoundary';

import { HelmetProvider } from 'react-helmet-async';



createRoot(document.getElementById("root")!).render(
  <ErrorBoundary>
      <HelmetProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </HelmetProvider>
  </ErrorBoundary>
);
