/**
 * One-shot signal: the intro screen has finished.
 * SiteLoader fires it; anything (e.g. the vault music) can wait on it.
 */
const EVENT = "birbaux:intro-done";
let done = false;

export function signalIntroDone() {
  if (done || typeof window === "undefined") return;
  done = true;
  window.dispatchEvent(new Event(EVENT));
}

/** Runs cb once the intro is done (immediately if it already is). Returns an unsubscribe. */
export function onIntroDone(cb: () => void): () => void {
  if (done) {
    cb();
    return () => {};
  }
  const handler = () => cb();
  window.addEventListener(EVENT, handler, { once: true });
  return () => window.removeEventListener(EVENT, handler);
}

/**
 * The page that owns the music registers a starter. The intro calls it
 * when it finishes (and again from the visitor's tap if the browser
 * blocked autoplay). Must call audio.play() synchronously so a tap counts.
 */
type MusicStarter = () => Promise<boolean>;
let starter: MusicStarter | null = null;

export function registerMusicStarter(fn: MusicStarter): () => void {
  starter = fn;
  return () => {
    if (starter === fn) starter = null;
  };
}

export function getMusicStarter(): MusicStarter | null {
  return starter;
}
