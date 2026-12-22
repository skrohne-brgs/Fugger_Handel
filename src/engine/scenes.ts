// Regie: Die Spiellogik meldet große Momente, die Oberfläche spielt dazu eine Filmsequenz ab.
import type { GameState } from "./state";

export type SceneId =
  | "erbe" | "stapellauf" | "hochzeit" | "geburt" | "trauer" | "erbfolge"
  | "pest" | "brand" | "sturmflut" | "sturm" | "untergang" | "seeraeuber" | "eis"
  | "gericht-frei" | "gericht-schuldig" | "wahl" | "wahl-verloren" | "hansetag" | "gelage" | "zirkel"
  | "kaiser" | "knochenhauer" | "vitalienbrueder" | "stoertebeker" | "bankrott"
  | "k1-auftakt" | "k1-seite" | "k1-gerettet" | "k1-verloren"
  | "k2-auftakt" | "k2-messe" | "k2-gewonnen" | "k2-verloren"
  | "k3-auftakt" | "k3-einzug" | "k3-verloren"
  | "k4-auftakt" | "k4-schwur" | "k4-nacht" | "k4-abschied" | "k4-ende" | "k4-verloren"
  | "k5-auftakt" | "k5-blockade" | "k5-schlacht" | "k5-seite" | "k5-ende" | "k5-verloren"
  | "k6-auftakt" | "k6-grasbrook" | "k6-diele" | "k6-recht" | "k6-gnade" | "k6-macht" | "k6-verloren";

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
  // Die Kampagne geht vor: Ihre Filme fallen nie weg
  const minor = state.scenes.findIndex((c) => !/^k\d-/.test(c.id));
  if (state.scenes.length >= 3 && minor >= 0) state.scenes.splice(minor, 1);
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
