"use strict";
// Translations: every message the backend can show has a Turkish version.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const i18n = require("../src/renderer/i18n");
const { MESSAGES } = require("../src/main/steamcore");

const src = (f) => fs.readFileSync(path.join(__dirname, "..", "src", "main", f), "utf8");

// Fills ${…} in a template literal with a sample value so it can be matched against the patterns.
const sample = (s) => s.replace(/\$\{[^}]+\}/g, "X1");

test("language: system follows the locale, en/tr are fixed", () => {
  assert.equal(i18n.resolve("system", "tr-TR"), "tr");
  assert.equal(i18n.resolve("system", "en-US"), "en");
  assert.equal(i18n.resolve("system", ""), "en");
  assert.equal(i18n.resolve("tr", "en-US"), "tr");
  assert.equal(i18n.resolve("en", "tr-TR"), "en");
  assert.equal(i18n.resolve("nonsense", "de-DE"), "en");
});

test("t, tn and placeholders", () => {
  i18n.setLang("tr");
  assert.equal(i18n.t("Upload failed"), "Yükleme başarısız");
  assert.equal(i18n.t("A text nobody translated {x}", { x: 1 }), "A text nobody translated 1");
  assert.equal(i18n.tn(3, "game"), "3 oyun");
  assert.equal(i18n.tn(1, "file", "1"), "1 dosya");
  assert.equal(i18n.locale(), "tr-TR");
  i18n.setLang("en");
  assert.equal(i18n.t("Upload failed"), "Upload failed");
  assert.equal(i18n.tn(1, "game"), "1 game");
  assert.equal(i18n.tn(2, "entry"), "2 history entries");
  assert.equal(i18n.tMsg("Game not found."), "Game not found.");
});

test("every backend error message has a Turkish version", () => {
  i18n.setLang("tr");
  const msgs = new Set();
  for (const f of ["core.js", "backend.js", "steaminfo.js"]) {
    const text = src(f);
    for (const m of text.matchAll(/new (?:ApiError|Error)\("((?:\\.|[^"\\])*)"/g)) msgs.add(JSON.parse(`"${m[1]}"`));
    for (const m of text.matchAll(/new (?:ApiError|Error)\(`([^`]*)`/g)) msgs.add(sample(m[1]));
  }
  // Messages concatenated with a value at the end.
  msgs.add("Branch names may only contain letters, digits, - and _: X1");
  msgs.add("No uploader data (config.json) found in X1");
  for (const m of Object.values(MESSAGES)) msgs.add(m);
  const runner = src("runner.js");
  for (const m of runner.matchAll(/\["[^"]+", "((?:\\.|[^"\\])*)", (?:true|false)\]/g)) msgs.add(JSON.parse(`"${m[1]}"`));
  msgs.add("steamcmd exited with code 8. See the log for details.");
  msgs.add("Could not start steamcmd: spawn ENOENT");
  // Agent-only or internal messages that never reach the UI.
  const internal = [/is only for Agent Tools\.$/];
  const missing = [...msgs].filter((m) => !internal.some((re) => re.test(m)) && i18n.tMsg(m) === m);
  assert.deepEqual(missing, []);
  assert.equal(i18n.tMsg("Folder of depot 1001 not found: C:\\x"), "Depot 1001 klasörü bulunamadı: C:\\x");
  assert.equal(i18n.tMsg("v0.9.5 has already been uploaded (BuildID 27174796). Use a higher version number."), "v0.9.5 zaten yüklenmiş (BuildID 27174796). Daha yüksek bir sürüm numarası kullan.");
  i18n.setLang("en");
});

test("Turkish entries keep the placeholders of their English key", () => {
  const ph = (s) => (s.match(/\{\w+\}/g) || []).sort().join(",");
  const bad = Object.entries(i18n.TR).filter(([k, v]) => ph(k) !== ph(v)).map(([k]) => k);
  assert.deepEqual(bad, []);
});
