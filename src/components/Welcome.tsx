import { ArrowRight, Play } from "lucide-react";
import { points } from "../game/evaluator";
import { useText } from "../i18n";

export function Welcome({
  start,
  resume,
  savedLabel,
}: {
  start: () => void;
  resume: () => void;
  savedLabel?: string;
}) {
  const t = useText();
  return (
    <section className="welcome" aria-labelledby="welcome-title">
      <h2 id="welcome-title">{t.welcome}</h2>
      <div className="legend">
        {[...points].map(([digit, value]) => (
          <b className={"d" + digit} key={digit}>
            {digit}
            <small>{t.points(value)}</small>
          </b>
        ))}
      </div>
      <p>{t.introMove}</p>
      <div className="example" role="img" aria-label={t.introExample}>
        <b>7</b>
        <b>5</b>
        <ArrowRight aria-hidden />
        <b>6</b>
        <b>6</b>
      </div>
      <p>{t.introSubmit}</p>
      <button className="primary" onClick={start}>
        <Play size={18} fill="currentColor" />
        {t.play}
      </button>
      {savedLabel && (
        <button className="resume" onClick={resume}>
          {savedLabel}
        </button>
      )}
    </section>
  );
}
