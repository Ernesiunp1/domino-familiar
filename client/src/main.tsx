import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { GoogleOAuthProvider } from "@react-oauth/google";
import App from "./App";
import "./index.css";

const rawGoogleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID ?? "").trim();
const googleClientId =
  rawGoogleClientId && !rawGoogleClientId.startsWith("PEGA_AQUI")
    ? rawGoogleClientId
    : "";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {googleClientId ? (
      <GoogleOAuthProvider clientId={googleClientId}>
        <App googleConfigured={true} />
      </GoogleOAuthProvider>
    ) : (
      <App googleConfigured={false} />
    )}
  </StrictMode>
);
