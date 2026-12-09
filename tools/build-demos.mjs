// Fabrique une version téléchargeable de chaque démo : un seul fichier HTML,
// sans dépendance, qui s'ouvre même sans internet, en mode libre (pas de visite guidée).
//
//   node tools/build-demos.mjs
//
// Les fichiers sont écrits dans demo/telecharger/loop-<démo>.html.
// À relancer après chaque modification des démos.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DEMO = join(ROOT, "demo");
const OUT = join(DEMO, "telecharger");
const SITE = "https://erp-loop.fr";
const DEMOS = {
  btp: "Démo Loop‑BTP : chantiers, budgets, planning, matériaux et achats.",
  artisan: "Démo Loop‑Artisan : devis, factures, agenda et achats.",
  usine: "Démo Loop‑Usine : ligne de production, ordres de fabrication, matières et achats.",
};

const read = (p) => readFileSync(join(DEMO, p), "utf8");

// Un module ES devient une fonction qui renvoie ce qu'il exporte.
function wrap(name, file) {
  let src = read("js/" + file);
  const exported = [...src.matchAll(/^export (?:const|let|function|async function) (\w+)/gm)].map((m) => m[1]);
  src = src.replace(/^import \{([^}]+)\} from "\.\/(\w+)\.js";$/gm, (_, names, mod) => `const {${names}} = __m_${mod};`);
  src = src.replace(/^export (const|let|function|async function) /gm, "$1 ");
  if (/^(import|export)\b/m.test(src)) throw new Error(`${file} : import/export non géré`);
  return `const __m_${name} = (() => {\n${src}\nreturn { ${exported.join(", ")} };\n})();\n`;
}

mkdirSync(OUT, { recursive: true });
const font = readFileSync(join(DEMO, "fonts/inter-latin.woff2")).toString("base64");
const css = read("css/demo.css").replace(/url\("\.\.\/fonts\/inter-latin\.woff2"\)/g, `url(data:font/woff2;base64,${font})`);
const favicon = "data:image/svg+xml;base64," + readFileSync(join(DEMO, "favicon.svg")).toString("base64");

for (const [id, desc] of Object.entries(DEMOS)) {
  const js = [wrap("core", "core.js"), wrap("achats", "achats.js"), wrap(id, id + ".js")].join("\n");
  const name = (read(`js/${id}.js`).match(/name: "([^"]+)"/) || [])[1] || id;
  const html = `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${name} · Démo LOOP</title>
<meta name="description" content="${desc} Entreprise et données fictives.">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#050505">
<link rel="icon" href="${favicon}">
<style>${css}</style>
</head>
<body>
<div id="root"><noscript>Cette démo a besoin de JavaScript.</noscript></div>
<!-- Démo LOOP téléchargée depuis ${SITE}/demo/ : entreprise et données fictives, rien n'est envoyé. -->
<script>window.__loopFree = true; window.__loopBase = ${JSON.stringify(SITE)};</script>
<script>
"use strict";
${js.replace(/<\/script/gi, "<\\/script")}
</script>
</body>
</html>
`;
  writeFileSync(join(OUT, `loop-${id}.html`), html);
  console.log(`demo/telecharger/loop-${id}.html  ${(html.length / 1024).toFixed(0)} Ko`);
}
