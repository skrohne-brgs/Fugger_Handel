// Die wiederkehrenden Personen der Kampagne.
import type { PersonId } from "./types";

export const PERSONS: Record<PersonId, { name: string; role: string }> = {
  bertram: { name: "Oheim Bertram", role: "Kaufmann zu Lübeck, verstorben" },
  alheyd: { name: "Alheyd Rode", role: "Schreiberin des Hauses" },
  tymme: { name: "Tymme Quast", role: "Schiffer der „Sünte Marie“" },
  stenvort: { name: "Hermen Stenvort", role: "Kaufmann zu Lübeck" },
  grevenrade: { name: "Lambert Grevenrade", role: "Kornhändler zu Danzig" },
  geseke: { name: "Geseke Wulf", role: "Seilerin bei St. Jakobi" },
  arnd: { name: "Arnd Kröpelin", role: "Stadtschreiber zu Stralsund" },
};
