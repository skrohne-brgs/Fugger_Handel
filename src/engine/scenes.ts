// Regie: Die Spiellogik meldet große Momente, die Oberfläche spielt dazu eine Filmsequenz ab.
import type { GameState } from "./state";

export type SceneId =
  | "erbe" | "stapellauf" | "hochzeit" | "geburt" | "trauer" | "erbfolge"
  | "pest" | "brand" | "sturmflut" | "sturm" | "untergang" | "seeraeuber" | "eis"
  | "gericht-frei" | "gericht-schuldig" | "wahl" | "wahl-verloren" | "hansetag" | "gelage" | "zirkel"
  | "kaiser" | "knochenhauer" | "vitalienbrueder" | "stoertebeker" | "bankrott"
  | "k1-auftakt" | "k1-seite" | "k1-gerettet" | "k1-verloren";

export interface SceneCue {
  id: SceneId;
  day: number;
  /** Namen und Orte für den Erzähltext */
  vars: Record<string, string>;
}

/**
 * Meldet eine Sequenz an. `once` spielt sie nur beim ersten Mal im Spiel –
 * damit Alltägliches nicht ermüdet.
 */
export function cue(state: GameState, id: SceneId, vars: Record<string, string> = {}, once = false): void {
  const flag = `szene-${id}`;
  if (once) {
    if (state.flags.includes(flag)) return;
    state.flags.push(flag);
  }
  state.scenes ??= [];
  // Nie mehr als drei Sequenzen auf einmal; große Schicksale verdrängen Kleineres
  if (state.scenes.length >= 3) state.scenes.shift();
  state.scenes.push({ id, day: state.day, vars });
}

/** Holt alle wartenden Sequenzen ab und legt sie ins Album der Erinnerungen. */
export function takeScenes(state: GameState): SceneCue[] {
  const cues = state.scenes ?? [];
  if (!cues.length) return [];
  state.scenes = [];
  state.album = [...(state.album ?? []), ...cues].slice(-60);
  return cues;
}
