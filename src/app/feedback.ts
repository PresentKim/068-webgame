import type { Settings } from "../game/reducer";
let audio: AudioContext | undefined;
export function feedback(settings: Settings, completed = false, stars = 0) {
  if (settings.vibrationEnabled) navigator.vibrate?.(completed ? 35 : 20);
  if (!settings.soundEnabled || !window.AudioContext) return;
  audio ??= new AudioContext();
  const notes = stars
    ? [523, 659, 784].slice(0, stars)
    : completed
      ? [440, 660]
      : [392];
  notes.forEach((freq, i) => {
    const ctx = audio!;
    const start = ctx.currentTime + i * (stars ? 0.21 : 0.07);
    const tone = ctx.createOscillator(),
      gain = ctx.createGain();
    tone.frequency.value = freq;
    gain.gain.setValueAtTime(0.08, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.15);
    tone.connect(gain).connect(ctx.destination);
    tone.start(start);
    tone.stop(start + 0.16);
  });
}
