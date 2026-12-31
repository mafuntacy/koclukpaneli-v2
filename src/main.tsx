import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Uygulama } from "@/app/Uygulama";
import { anaAdres } from "@/lib/adres";
import "./index.css";

const adres = anaAdres(window.location);
if (adres) window.location.replace(adres);
else createRoot(document.getElementById("root")!).render(<StrictMode><Uygulama /></StrictMode>);
