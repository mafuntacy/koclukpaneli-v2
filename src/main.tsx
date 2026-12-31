import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Uygulama } from "@/app/Uygulama";
import "./index.css";

createRoot(document.getElementById("root")!).render(<StrictMode><Uygulama /></StrictMode>);
