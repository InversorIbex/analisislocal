// Lista los textos tr("…") del código que faltan en cada idioma: `node scripts/i18n-revisar.cjs`.
// Los textos se escriben en español dentro de tr(); cada locales/<idioma>.json traduce "español → idioma".
// (Si un texto es igual en el idioma, puede omitirse: se mostrará tal cual.)
const ts = require("typescript");
const fs = require("fs");
const path = require("path");
const SRC = path.join(__dirname, "..", "src");
const textos = new Set();
(function recorrer(d) {
  for (const f of fs.readdirSync(d)) {
    const r = path.join(d, f);
    if (fs.statSync(r).isDirectory()) recorrer(r);
    else if (/\.tsx?$/.test(f)) {
      const sf = ts.createSourceFile(r, fs.readFileSync(r, "utf8"), ts.ScriptTarget.Latest, true, r.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
      const v = (n) => {
        if (ts.isCallExpression(n) && n.expression.getText(sf) === "tr" && n.arguments[0] && ts.isStringLiteralLike(n.arguments[0])) textos.add(n.arguments[0].text);
        ts.forEachChild(n, v);
      };
      v(sf);
    }
  }
})(SRC);
// Los países se traducen al mostrarlos: tr(simbolo.pais).
const pais = fs.readFileSync(path.join(SRC, "data", "symbols.ts"), "utf8").match(/export type Pais =([\s\S]*?);/)[1];
for (const m of pais.matchAll(/"([^"]+)"/g)) textos.add(m[1]);
// Los autores de la frase del día también se traducen al mostrarlos: tr(autor).
for (const [, autor] of JSON.parse(fs.readFileSync(path.join(SRC, "i18n", "frases", "es.json"), "utf8"))) textos.add(autor);
const carpeta = path.join(SRC, "i18n", "locales");
for (const archivo of fs.readdirSync(carpeta)) {
  const dic = JSON.parse(fs.readFileSync(path.join(carpeta, archivo), "utf8"));
  const sobran = Object.keys(dic).filter((k) => !textos.has(k));
  console.log(`${archivo}: ${Object.keys(dic).length} traducidos de ${textos.size} textos · ${sobran.length} ya no se usan`);
}
