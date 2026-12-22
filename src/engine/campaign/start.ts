// Beginn der Kampagne und der Wechsel ins freie Spiel.
import { deserialize, newGame, serialize } from "../game";
import { netWorth } from "../finance";
import { cue } from "../scenes";
import { log, type GameState, type Gender } from "../state";
import { freshCampaign } from "./campaign";
import { deliver, KAPITEL_1_SCHULDEN, KAPITEL_1_SILBER } from "./kapitel1";

export function newCampaign(firstName: string, familyName: string, seed = Date.now(), gender: Gender = "m"): GameState {
  const s = newGame(firstName, familyName, seed, gender);
  s.journal = [];
  s.scenes = [];
  s.player.money = KAPITEL_1_SILBER;
  s.campaign = freshCampaign(1, s.day);
  s.campaign.debts = Object.entries(KAPITEL_1_SCHULDEN).map(([id, amount]) => ({ id, amount }));
  s.stats.startWorth = netWorth(s);
  cue(s, "k1-auftakt", { name: `${firstName} ${familyName}`, haus: familyName });
  log(s, "story", `${firstName} ${familyName} tritt das Erbe des Oheims Bertram an: das Kontor in der Mengstraße, die alte Kogge „Sünte Marie“, zehn Last Salz – und seine Schulden.`);
  log(s, "chronicle", "Der Krieg mit dem Dänenkönig ist so gut wie vorüber. In Stralsund verhandeln die Ratssendboten der Städte über den Frieden.");
  deliver(s, "testament");
  deliver(s, "glaeubiger");
  return s;
}

/** Eine Kopie des Spielstands ohne Kampagne – zum Weiterspielen ohne Aufträge */
export function toFreeGame(s: GameState): GameState | undefined {
  const copy = deserialize(serialize(s));
  if (!copy) return undefined;
  delete copy.campaign;
  copy.scenes = [];
  copy.flags = copy.flags.filter((f) => f !== "sieg-gefeiert");
  return copy;
}
