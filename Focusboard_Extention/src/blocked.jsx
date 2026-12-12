import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BlockedPage } from "./pages/BlockedPage";
import "./styles/index.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BlockedPage />
  </StrictMode>
);
