// Die wiederkehrenden Personen der Kampagne. Über dreißig Jahre altern sie.
import { dateOf } from "../calendar";
import type { PersonId } from "./types";

interface PersonCard {
  name: string;
  role: string;
  /** ab diesem Jahr gilt das gealterte Porträt und die neue Rolle */
  later?: { year: number; role: string };
}

export const PERSONS: Record<PersonId, PersonCard> = {
  bertram: { name: "Oheim Bertram", role: "Kaufmann zu Lübeck, verstorben" },
  alheyd: { name: "Alheyd Rode", role: "Schreiberin des Hauses", later: { year: 1384, role: "Schreiberin des Hauses" } },
  tymme: { name: "Tymme Quast", role: "Schiffer der „Sünte Marie“", later: { year: 1392, role: "alter Schiffer des Hauses" } },
  stenvort: { name: "Hermen Stenvort", role: "Kaufmann zu Lübeck", later: { year: 1392, role: "Kaufmann zu Lübeck" } },
  grevenrade: { name: "Lambert Grevenrade", role: "Kornhändler zu Danzig", later: { year: 1392, role: "Ältermann der Danziger Kornhändler" } },
  geseke: { name: "Geseke Wulf", role: "Seilerin bei St. Jakobi", later: { year: 1384, role: "Seilerin bei St. Jakobi" } },
  arnd: { name: "Arnd Kröpelin", role: "Stadtschreiber zu Stralsund" },
  morkerke: { name: "Wobbeke Morkerke", role: "Heringshändlerin zu Hamburg" },
  ratsherr: { name: "Marquard Ellerbrok", role: "Ratsherr zu Lübeck" },
  klaus: { name: "Klaus Wulf", role: "Geselle der Knochenhauer" },
  paternoster: { name: "Hinrik Paternostermaker", role: "Kaufmannssohn ohne Kaufmannschaft" },
  magister: { name: "Magister Wenzel", role: "Schreiber der kaiserlichen Kanzlei" },
  kapitaen: { name: "Iven Rotermund", role: "Hauptmann der Vitalienbrüder" },
  taleke: { name: "Taleke Wulf", role: "Schreiberin des Hauses" },
};

export function personAt(id: PersonId, day: number): { name: string; role: string; portrait: string } {
  const p = PERSONS[id];
  const old = p.later && dateOf(day).year >= p.later.year;
  return { name: p.name, role: old ? p.later!.role : p.role, portrait: old ? `${id}-alt` : id };
}
