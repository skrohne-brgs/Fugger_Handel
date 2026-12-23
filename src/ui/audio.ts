// Die gemeinsame Tonausgabe (WebAudio) für Musik und Geräusche.
// Alles läuft über Verstärker im AudioContext: Auf dem iPad lässt sich die Lautstärke eines <audio>-Elements nicht regeln.

let ctx: AudioContext | undefined;

/** Vor der ersten Berührung darf der Browser noch nichts abspielen */
export function mayPlay(): boolean {
  return navigator.userActivation?.hasBeenActive !== false;
}

/** Die Ausgabe, sobald sie erlaubt ist. Nach einem Anruf oder App-Wechsel weckt sie der nächste Aufruf wieder auf. */
export function audioContext(): AudioContext | undefined {
  if (!mayPlay()) return undefined;
  try {
    ctx ??= new AudioContext();
    if (ctx.state !== "running" && !document.hidden) ctx.resume().catch(() => undefined);
    return ctx;
  } catch {
    return undefined;
  }
}

const loading = new Map<string, Promise<AudioBuffer>>();

/** Lädt eine Tondatei und entpackt sie; mehrere Anfragen teilen sich einen Ladevorgang. */
export function loadSound(a: AudioContext, url: string): Promise<AudioBuffer> {
  let p = loading.get(url);
  if (!p) {
    p = fetch(url)
      .then((r) => r.arrayBuffer())
      .then((data) => a.decodeAudioData(data))
      .finally(() => loading.delete(url));
    loading.set(url, p);
  }
  return p;
}

if (typeof document !== "undefined") {
  // Im Hintergrund schweigt das Spiel
  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend().catch(() => undefined);
    else ctx.resume().catch(() => undefined);
  });
}
