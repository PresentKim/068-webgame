import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { useText } from "../i18n";

interface InstallEvent extends Event {
  prompt(): Promise<void>;
}
let pending: InstallEvent | undefined;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  pending = e as InstallEvent;
});
export function Install() {
  const t = useText();
  const [tip, show] = useState(false);
  const [installed, set] = useState(
    matchMedia("(display-mode: standalone)").matches,
  );
  useEffect(() => {
    const installed = () => set(true);
    window.addEventListener("appinstalled", installed);
    return () => window.removeEventListener("appinstalled", installed);
  }, []);
  if (installed || location.protocol === "file:") return null;
  return (
    <>
      <button
        onClick={async () => {
          if (!pending) return show(true);
          const prompt = pending;
          pending = undefined;
          try {
            await prompt.prompt();
          } catch {
            show(true);
          }
        }}
      >
        <Download />
        {t.install}
      </button>
      {tip && <p>{t.installTip}</p>}
    </>
  );
}
