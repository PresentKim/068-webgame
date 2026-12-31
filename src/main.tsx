import { createRoot } from "react-dom/client";
import "@fontsource-variable/manrope";
import "./styles/game.css";
import "./styles/play.css";
import App from "./app/App";
if (
  import.meta.env.PROD &&
  location.protocol !== "file:" &&
  "serviceWorker" in navigator
) {
  navigator.serviceWorker
    .register("./sw.js")
    .catch(() => console.warn("Offline cache unavailable"));
}
createRoot(document.getElementById("root")!).render(<App />);
