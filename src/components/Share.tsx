import { useState } from "react";
import { Copy, Share2, Check } from "lucide-react";
import { encodePuzzle } from "../game/share";
import type { GameState } from "../game/reducer";
import { messages, useText } from "../i18n";
import { shareUrl } from "../shareUrl";

export function Share({ game }: { game: GameState }) {
  const t = useText();
  const code = encodePuzzle(game.mode, game.puzzle.initialDigits);
  const url = shareUrl(location.href, code, t === messages.ko ? "ko" : "en");
  const [status, setStatus] = useState<"copied" | "manual" | null>(null);
  async function copy() {
    try {
      await navigator.clipboard.writeText(url.href);
      setStatus("copied");
    } catch {
      setStatus("manual");
    }
  }
  async function share() {
    try {
      await navigator.share({ title: "068", url: url.href });
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError"))
        setStatus("manual");
    }
  }
  return (
    <>
      <p>
        {t.modes[game.mode][0]} · {t.cards(game.digits.length)}
      </p>
      <p>{game.mode === "sprint" ? t.shareSprint : t.shareHint}</p>
      <div className="shareLink">
        <code>{code}</code>
        <input
          aria-label={t.link}
          readOnly
          value={url.href}
          onFocus={(e) => e.target.select()}
          onClick={(e) => e.currentTarget.select()}
        />
      </div>
      <div className="row">
        <button className="primary" onClick={copy}>
          {status === "copied" ? <Check /> : <Copy />}
          {status === "copied" ? t.copied : t.copy}
        </button>
        {typeof navigator.share === "function" && (
          <button onClick={share}>
            <Share2 />
            {t.sendLink}
          </button>
        )}
      </div>
      {status === "manual" && <p role="status">{t.manual}</p>}
    </>
  );
}
