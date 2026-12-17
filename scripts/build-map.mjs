// Erzeugt die Küstenlinien der Karte (Nord- und Ostsee) als SVG-Pfad.
// Quelle: Natural Earth (gemeinfrei) über das npm-Paket world-atlas.
// Ausgabe: src/ui/mapData.ts – wird eingecheckt, damit das Spiel ohne diese Pakete baut.
import { readFileSync, writeFileSync } from "node:fs";
import { feature } from "topojson-client";
import { geoConicConformal, geoPath, geoGraticule } from "d3-geo";

const WIDTH = 1200;
const HEIGHT = 820;

// Ausschnitt: London bis Nowgorod, Brügge bis Bergen/Stockholm
const bounds = {
  type: "Feature",
  geometry: {
    type: "MultiPoint",
    coordinates: [
      [-1.6, 50.6],
      [32.2, 50.6],
      [-1.6, 61.6],
      [32.2, 61.6],
    ],
  },
};

export const projection = geoConicConformal()
  .parallels([52, 60])
  .rotate([-15, 0])
  .fitExtent(
    [
      [10, 10],
      [WIDTH - 10, HEIGHT - 10],
    ],
    bounds,
  )
  .clipExtent([
    [-20, -20],
    [WIDTH + 20, HEIGHT + 20],
  ]);

const topo = JSON.parse(readFileSync("node_modules/world-atlas/land-50m.json", "utf8"));
const land = feature(topo, topo.objects.land);

const path = geoPath(projection).digits(1);
const landPath = path(land);
const gratPath = path(geoGraticule().step([5, 2.5]).extent([[-10, 48], [40, 66]])());

const p = projection;
const params = {
  scale: p.scale(),
  translate: p.translate(),
  rotate: p.rotate(),
  parallels: [52, 60],
};

const out = `// AUTOMATISCH ERZEUGT von scripts/build-map.mjs – nicht von Hand bearbeiten.
// Küstenlinien: Natural Earth (public domain), via world-atlas.
export const MAP_WIDTH = ${WIDTH};
export const MAP_HEIGHT = ${HEIGHT};
export const PROJECTION = ${JSON.stringify(params)} as const;
export const LAND_PATH = ${JSON.stringify(landPath)};
export const GRATICULE_PATH = ${JSON.stringify(gratPath)};
`;
writeFileSync("src/ui/mapData.ts", out);
console.log(`mapData.ts geschrieben (${(out.length / 1024).toFixed(0)} KB)`);
