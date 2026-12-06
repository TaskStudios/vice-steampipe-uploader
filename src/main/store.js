"use strict";
// Simple JSON store for settings, games and the version history, in the module's data folder.

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const DEFAULT_SETTINGS = {
  // look
  theme: "steam",          // a built-in theme or "system"
  accent: "",              // empty: the theme's own color
  fontScale: 100,          // percent
  density: "normal",       // compact | normal | comfy
  font: "system",          // system | bahnschrift | mono
  language: "system",      // system (follows Windows) | en | tr
  radius: 10,              // corner radius (px)
  // notifications
  notifications: true,
  soundOnDone: false,
};

// Settings that no longer mean anything here (dropped when read): leftovers of the standalone
// app, and the Steam settings that Steam Core owns now.
const OBSOLETE_SETTINGS = [
  "closeToTray", "startWithWindows", "startMinimized", "globalShortcut", "autoUpdate", "updateToken",
  "username", "steamcmdPath", "sdkHint",
];

// Theme ids used before the English rename.
const LEGACY_THEMES = { buhar: "steam", mor: "violet", orman: "forest", gece: "night", kum: "sand", acik: "light" };

const newId = () => crypto.randomBytes(5).toString("hex");

class Store {
  constructor(dir) {
    this.dir = path.resolve(dir);
    for (const sub of ["", "logs", "scripts", "output"]) fs.mkdirSync(path.join(this.dir, sub), { recursive: true });
    this._loadConfig();
    this.history = this._read("history.json", []);
    // Mark entries left "running" when the app stopped mid-upload.
    let dirty = false;
    for (const e of this.history) if (e.status === "running") { e.status = "interrupted"; dirty = true; }
    if (dirty) this.saveHistory();
  }

  _loadConfig() {
    this.config = this._read("config.json", { settings: {}, projects: [] });
    this._configStamp = this._stamp("config.json");
    this.config.settings = { ...DEFAULT_SETTINGS, ...(this.config.settings || {}) };
    for (const k of OBSOLETE_SETTINGS) delete this.config.settings[k];
    const s = this.config.settings;
    if (LEGACY_THEMES[s.theme]) s.theme = LEGACY_THEMES[s.theme];
    this.config.projects = this.config.projects || [];
  }

  _stamp(name) {
    try { const st = fs.statSync(this.path(name)); return `${st.mtimeMs}:${st.size}`; } catch { return ""; }
  }

  /**
   * Re-reads config.json when something else changed it since we last read or wrote it (a
   * person or an agent editing the file while Vice runs). Returns true when it was reloaded.
   */
  reloadIfChanged() {
    const now = this._stamp("config.json");
    if (!now || now === this._configStamp) return false;
    // Only take a complete, valid file: a half-written one is skipped and tried again later.
    let raw;
    try { raw = JSON.parse(fs.readFileSync(this.path("config.json"), "utf8")); } catch { return false; }
    if (!raw || typeof raw !== "object" || !Array.isArray(raw.projects)) return false;
    this._loadConfig();
    return true;
  }

  path(...parts) { return path.join(this.dir, ...parts); }

  _read(name, fallback) {
    try { return JSON.parse(fs.readFileSync(this.path(name), "utf8")); }
    catch { return JSON.parse(JSON.stringify(fallback)); }
  }

  _write(name, data) {
    const tmp = this.path(name + ".tmp");
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), "utf8");
    fs.renameSync(tmp, this.path(name));
  }

  get settings() { return this.config.settings; }
  saveConfig() { this._write("config.json", this.config); this._configStamp = this._stamp("config.json"); }
  saveHistory() { this._write("history.json", this.history); }
  project(id) { return this.config.projects.find((p) => p.id === id) || null; }
  entry(id) { return this.history.find((e) => e.id === id) || null; }
}

module.exports = { Store, newId, DEFAULT_SETTINGS, OBSOLETE_SETTINGS, LEGACY_THEMES };
