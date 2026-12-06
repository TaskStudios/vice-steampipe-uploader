"use strict";
// App logic: validation, games, uploads, history, data import.
// No Electron or Vice dependency: the tests use this class directly. The Steam connection
// (username, steamcmd) comes from Steam Core through `opts.steam` (see steamcore.js).

const fs = require("fs");
const path = require("path");
const os = require("os");
const { EventEmitter } = require("events");
const runner = require("./runner");
const vdf = require("./vdf");
const versioning = require("./versioning");
const steaminfo = require("./steaminfo");
const { ApiError } = require("./errors");
const { Store, newId, DEFAULT_SETTINGS, OBSOLETE_SETTINGS, LEGACY_THEMES } = require("./store");

const THEMES = ["system", "steam", "violet", "forest", "night", "sand", "light"];
const DENSITIES = ["compact", "normal", "comfy"];
const FONTS = ["system", "bahnschrift", "mono"];
const LANGUAGES = ["system", "en", "tr"];

const BRANCH = /^[A-Za-z0-9_-]{1,64}$/;
const NUMBER = /^\d{1,12}$/;
const VERSION = /^[0-9A-Za-z][0-9A-Za-z.\-+_]{0,40}$/;
const HEX = /^#[0-9a-fA-F]{6}$/;
const ENTRY_ID = /^[0-9a-f]{1,32}$/;

const str = (v) => String(v == null ? "" : v).trim();
const unquote = (v) => str(v).replace(/^"+|"+$/g, "");
const clamp = (n, lo, hi, def) => (Number.isFinite(+n) ? Math.min(hi, Math.max(lo, Math.round(+n))) : def);

// Used when no Steam Core link is given (should not happen in Vice: it is a hard dependency).
const NO_STEAM = { forUpload: async () => { throw new ApiError("SteamPipe Uploader needs Steam Core. Install it in Vice → Modules."); } };

class Core extends EventEmitter {
  // opts: { dataDir, version, steam, sources }
  //   steam:   { forUpload(): Promise<{ steamcmd, username }> }  (a SteamLink)
  //   sources: [{ kind, dir }] old data folders offered for import while there are no games
  constructor(opts) {
    super();
    this.store = new Store(opts.dataDir);
    this.version = opts.version || "0.0.0";
    this.steam = opts.steam || NO_STEAM;
    this.sources = opts.sources || Core.defaultSources(opts.dataDir);
    this.job = null;
    this._deriveLive();
  }

  // project.live = { <branch>: { entryId, buildId, at, how } }: which build is live on which
  // branch, as far as this tool knows (set at upload, or marked after a rollback in Steamworks).
  // Data from before this existed: the newest successful upload per branch.
  _deriveLive() {
    let dirty = false;
    for (const p of this.store.config.projects) {
      if (p.live) continue;
      p.live = {};
      for (const e of this.store.history) {
        if (e.projectId !== p.id || e.preview || e.status !== "success" || !e.branch || p.live[e.branch]) continue;
        p.live[e.branch] = { entryId: e.id, buildId: e.buildId || "", at: e.startedAt + (e.duration || 0), how: "upload" };
      }
      dirty = true;
    }
    if (dirty) this.store.saveConfig();
  }

  _setLive(project, entry, branch, how) {
    const at = Math.floor(Date.now() / 1000);
    project.live = project.live || {};
    project.live[branch] = { entryId: entry.id, buildId: entry.buildId || "", at, how };
    entry.liveLog = (entry.liveLog || []).concat({ branch, at, how }).slice(-20);
  }

  running() { return !!(this.job && this.job.status === "running"); }

  publicSettings() {
    return { ...this.store.settings };
  }

  state() {
    this.store.reloadIfChanged();
    return {
      version: this.version,
      settings: this.publicSettings(),
      projects: this.store.config.projects,
      history: this.store.history,
      isWindows: runner.IS_WINDOWS,
      running: this.running(),
      runningEntry: this.running() ? this.job.entryId : "",
      dataDir: this.store.dir,
    };
  }

  // ---- settings -----------------------------------------------------------
  // Partial update: only the fields that are sent change.
  saveSettings(body = {}) {
    const s = { ...this.store.settings };
    if ("theme" in body) {
      const t = LEGACY_THEMES[body.theme] || body.theme;
      s.theme = THEMES.includes(t) ? t : DEFAULT_SETTINGS.theme;
    }
    if ("accent" in body) {
      const a = str(body.accent);
      if (a && !HEX.test(a)) throw new ApiError("The accent color must look like #rrggbb.");
      s.accent = a.toLowerCase();
    }
    if ("fontScale" in body) s.fontScale = clamp(body.fontScale, 80, 140, 100);
    if ("radius" in body) s.radius = clamp(body.radius, 0, 18, 10);
    if ("density" in body) s.density = DENSITIES.includes(body.density) ? body.density : "normal";
    if ("font" in body) s.font = FONTS.includes(body.font) ? body.font : "system";
    if ("language" in body) s.language = LANGUAGES.includes(body.language) ? body.language : "system";
    for (const k of ["notifications", "soundOnDone"]) {
      if (k in body) s[k] = !!body[k];
    }
    this.store.config.settings = s;
    this.store.saveConfig();
    this.emit("settings", this.publicSettings());
    return this.state();
  }

  // ---- games --------------------------------------------------------------
  saveProject(body = {}) {
    const name = str(body.name);
    const appId = str(body.appId);
    if (!name) throw new ApiError("Give the game a name.");
    if (!NUMBER.test(appId)) throw new ApiError("The App ID must contain digits only.");
    const depots = [];
    for (const raw of body.depots || []) {
      const id = str(raw.id);
      const p = unquote(raw.path);
      if (!id && !p) continue;
      if (!NUMBER.test(id)) throw new ApiError("A Depot ID must contain digits only.");
      if (!p) throw new ApiError(`Choose the build folder for depot ${id}.`);
      const exclude = (raw.exclude || []).map(str).filter(Boolean);
      depots.push({ id, path: p, exclude });
    }
    if (!depots.length) throw new ApiError("Add at least one depot.");
    if (new Set(depots.map((d) => d.id)).size !== depots.length) throw new ApiError("The same Depot ID is entered twice.");
    const branches = [];
    for (const raw of body.branches || []) {
      const b = str(raw);
      if (!b) continue;
      if (b.toLowerCase() === "default") throw new ApiError("steamcmd can't set the \"default\" branch live; do that in the Steamworks dashboard.");
      if (!BRANCH.test(b)) throw new ApiError("Branch names may only contain letters, digits, - and _: " + b);
      if (!branches.includes(b)) branches.push(b);
    }
    const color = str(body.color);
    let project = this.store.project(str(body.id));
    if (!project) {
      project = { id: newId(), lastVersion: "", live: {} };
      this.store.config.projects.push(project);
    }
    Object.assign(project, { name, appId, depots, branches, repoPath: unquote(body.repoPath), color: HEX.test(color) ? color : "" });
    this.store.saveConfig();
    return { state: this.state(), id: project.id };
  }

  deleteProject(body = {}) {
    this.store.config.projects = this.store.config.projects.filter((p) => p.id !== body.id);
    this.store.saveConfig();
    return this.state();
  }

  reorderProjects(body = {}) {
    const order = (body.ids || []).map(String);
    const list = this.store.config.projects;
    list.sort((a, b) => {
      const ia = order.indexOf(a.id), ib = order.indexOf(b.id);
      return (ia < 0 ? 1e9 : ia) - (ib < 0 ? 1e9 : ib);
    });
    this.store.saveConfig();
    return this.state();
  }

  deleteEntry(body = {}) {
    const e = this.store.entry(str(body.id));
    if (e && e.status !== "running") {
      this.store.history.splice(this.store.history.indexOf(e), 1);
      this.store.saveHistory();
    }
    return this.state();
  }

  // ---- version details --------------------------------------------------------
  // Notes can be edited later. They are kept here only: the build description on Steam stays
  // what it was at upload.
  updateNotes(body = {}) {
    const e = this.store.entry(str(body.id));
    if (!e) throw new ApiError("Entry not found.");
    const notes = String(body.notes == null ? "" : body.notes).replace(/\r\n/g, "\n").trim();
    if (notes.length > 4000) throw new ApiError("Notes can be at most 4000 characters.");
    if (notes !== (e.notes || "")) {
      e.notes = notes;
      e.notesEditedAt = Math.floor(Date.now() / 1000);
      this.store.saveHistory();
    }
    return this.state();
  }

  // What a rollback to this build needs. Steam only lets a publisher Web API key (or the
  // Steamworks dashboard) set an older build live, so the UI sends the user to the builds page.
  rollbackInfo(body = {}) {
    const e = this.store.entry(str(body.id));
    if (!e) throw new ApiError("Entry not found.");
    const project = this.store.project(e.projectId);
    if (e.status !== "success" || e.preview || !e.buildId) throw new ApiError("Only an uploaded build with a BuildID can be set live again.");
    const appId = (project && project.appId) || e.appId;
    return {
      buildId: e.buildId,
      appId,
      url: `https://partner.steamgames.com/apps/builds/${encodeURIComponent(appId)}`,
      branches: ["default", ...((project && project.branches) || [])],
    };
  }

  // Records that the user set this build live on a branch (in Steamworks), so the "live" badge
  // stays right. Steam is not contacted.
  markLive(body = {}) {
    const e = this.store.entry(str(body.id));
    if (!e) throw new ApiError("Entry not found.");
    if (e.status !== "success" || e.preview || !e.buildId) throw new ApiError("Only an uploaded build with a BuildID can be live.");
    const branch = str(body.branch);
    if (!BRANCH.test(branch)) throw new ApiError("Choose a branch.");
    const project = this.store.project(e.projectId);
    if (!project) throw new ApiError("Game not found.");
    this._setLive(project, e, branch, "manual");
    this.store.saveHistory();
    this.store.saveConfig();
    return this.state();
  }

  // ---- what is live on Steam ------------------------------------------------------
  // project.steamLive = { fetchedAt, source: "webapi"|"steamcmd", branches: { name: { buildId,
  // timeUpdated } }, privateHidden, error }. Read from Steam itself, so a build set live in
  // Steamworks (or by someone else) shows up. "public" is Steam's name for the default branch.
  // With a publisher Web API key in Steam Core every branch is read; without one, steamcmd only
  // sees branches that have no password (privateHidden: the others were left out).
  syncLive(body = {}) {
    const p = this.store.project(str(body.projectId));
    if (!p) return Promise.reject(new ApiError("Game not found."));
    if (this.running()) return Promise.reject(new ApiError("Steam can be checked again when the upload has finished."));
    this._syncFor = this._syncFor || {};
    if (this._syncFor[p.id]) return this._syncFor[p.id]; // already checking this game
    // One steamcmd at a time: queue behind a check of another game.
    const run = (this._syncing || Promise.resolve()).then(() => this._syncLive(p));
    const mine = run.finally(() => {
      if (this._syncing === mine) this._syncing = null;
      delete this._syncFor[p.id];
    });
    this._syncing = mine;
    this._syncFor[p.id] = mine;
    return mine;
  }

  async _syncLive(p) {
    const prev = p.steamLive || null;
    let result;
    try {
      const betas = typeof this.steam.betas === "function" ? await this.steam.betas(p.appId) : null;
      if (betas) {
        const branches = {};
        for (const b of betas) if (b.name && b.buildId) branches[b.name] = { buildId: String(b.buildId), timeUpdated: +b.timeUpdated || 0 };
        result = { source: "webapi", branches, privateHidden: false };
      } else {
        const { steamcmd, username } = await this.steam.forUpload();
        const r = await steaminfo.viaSteamcmd(steamcmd, username, p.appId);
        result = { source: "steamcmd", branches: r.branches, privateHidden: r.privateHidden };
      }
      result.fetchedAt = Math.floor(Date.now() / 1000);
      result.error = "";
    } catch (err) {
      // Keep what we knew, with the error, so the badges don't vanish on a network hiccup.
      result = { ...(prev || { source: "", branches: {}, privateHidden: false }), error: err.message || String(err), errorAt: Math.floor(Date.now() / 1000), needsLogin: !!err.needsLogin };
    }
    const cur = this.store.project(p.id); // the game may have been deleted meanwhile
    if (cur) {
      cur.steamLive = result;
      this.store.saveConfig();
      this.emit("steamLive", { projectId: p.id, steamLive: result });
    }
    return result;
  }

  // ---- upload -------------------------------------------------------------
  // body: { projectId, version, notes?, branch?, preview?, agent?, by?, folders?, rememberFolders? }
  //   folders: { <depotId>: path } builds to upload this time instead of the game's depot folders;
  //   rememberFolders: also save them as the game's folders.
  async upload(body = {}) {
    if (this.running()) throw new ApiError("An upload is already running.");
    this.store.reloadIfChanged(); // the config may have been edited outside this module
    const project = this.store.project(str(body.projectId));
    if (!project) throw new ApiError("Game not found.");
    const version = str(body.version).replace(/^[vV]/, "");
    if (!VERSION.test(version)) throw new ApiError("Enter a version number (for example 1.0.3).");
    const preview = !!body.preview;
    const branch = str(body.branch);
    if (branch && (!BRANCH.test(branch) || branch.toLowerCase() === "default")) throw new ApiError("Invalid branch name.");
    const notes = str(body.notes);
    const override = {};
    if (body.folders != null) {
      if (typeof body.folders !== "object" || Array.isArray(body.folders)) throw new ApiError("folders must map Depot IDs to folders.");
      for (const [id, raw] of Object.entries(body.folders)) {
        if (!project.depots.some((d) => d.id === String(id))) throw new ApiError(`This game has no depot ${id}.`);
        const fp = unquote(raw);
        if (!fp) throw new ApiError(`Choose the build folder for depot ${id}.`);
        override[String(id)] = path.resolve(fp);
      }
    }
    const depots = project.depots.map((d) => (override[d.id] ? { ...d, path: override[d.id] } : d));
    if (!preview) {
      const old = this.uploaded(project.id, version);
      if (old) throw new ApiError(`v${version} has already been uploaded (BuildID ${old.buildId || "?"}). Use a higher version number.`);
    }

    // Steam username and steamcmd come from Steam Core.
    const { steamcmd, username } = await this.steam.forUpload();
    // A Steam check may be using steamcmd; two at once in one folder get in each other's way.
    if (this._syncing) await this._syncing.catch(() => {});

    let files = 0, bytes = 0;
    for (const d of depots) {
      if (!runner.isDir(d.path)) throw new ApiError(`Folder of depot ${d.id} not found: ${d.path}`);
      const st = await runner.scanFolder(d.path);
      if (!st.files) throw new ApiError(`Folder of depot ${d.id} is empty: ${d.path}`);
      files += st.files; bytes += st.bytes;
    }
    if (this.running()) throw new ApiError("An upload is already running.");

    const commit = await runner.gitInfo(project.repoPath || depots[0].path);
    const first = notes ? notes.split(/\r?\n/)[0] : "";
    let desc = "v" + version + (first ? " - " + first : "") + (commit ? ` [${commit}]` : "");
    desc = desc.slice(0, 240);

    const entryId = newId();
    const script = this.store.path("scripts", `app_build_${project.appId}.vdf`);
    const output = this.store.path("output", project.appId);
    fs.mkdirSync(output, { recursive: true });
    fs.writeFileSync(script, vdf.appBuild(project.appId, desc, depots, output, branch, preview), "utf8");
    for (const d of depots) fs.writeFileSync(this.store.path("scripts", vdf.depotFileName(d.id)), vdf.depotBuild(d), "utf8");
    if (Object.keys(override).length && body.rememberFolders) {
      project.depots = depots.map((d) => ({ ...d }));
      this.store.saveConfig();
    }

    const entry = {
      id: entryId, projectId: project.id, projectName: project.name, appId: project.appId,
      version, notes, branch: preview ? "" : branch, preview, status: "running",
      buildId: "", commit, files, bytes, startedAt: Math.floor(Date.now() / 1000), duration: 0, hint: "", desc,
      folders: Object.fromEntries(depots.map((d) => [d.id, d.path])), // what was uploaded
    };
    const agent = str(body.agent).slice(0, 32);
    if (agent) entry.agent = agent;
    const by = str(body.by).slice(0, 64); // another Vice module that started it (e.g. "Build Pipeline")
    if (by) entry.by = by;
    this.store.history.unshift(entry);
    this.store.saveHistory();

    const job = new runner.Job({
      entryId, args: [steamcmd, "+login", username, "+run_app_build", script, "+quit"],
      cwd: path.dirname(steamcmd), logPath: this.store.path("logs", entryId + ".log"), preview, watchDir: output,
      consoleLog: process.env.SPU_CONSOLE_LOG || path.join(path.dirname(steamcmd), "logs", "console_log.txt"),
      expect: this.expectTiming(project.id, preview),
    });
    this.job = job;
    job.projectId = project.id;
    job.version = version;
    job.on("update", (snap) => this.emit("job", snap));
    job.on("done", () => this._finished(job));
    job.start();
    this.emit("started", { entryId, projectId: project.id, version, preview, agent });
    return { entryId };
  }

  /** The successful (non-preview) upload of this version, if any. */
  uploaded(projectId, version) {
    return this.store.history.find((o) => o.projectId === projectId && o.version === version && o.status === "success" && !o.preview) || null;
  }

  // Stage durations of the game's last successful upload (for the time-left estimate).
  expectTiming(projectId, preview) {
    const e = this.store.history.find((o) => o.projectId === projectId && o.status === "success" && o.timing && o.timing.scanSec != null && (preview || o.timing.uploadSec != null));
    return e ? { scanSec: e.timing.scanSec, uploadSec: e.timing.uploadSec, uploadMB: e.timing.uploadMB } : null;
  }

  _finished(job) {
    const e = this.store.entry(job.entryId);
    if (!e) return;
    Object.assign(e, {
      status: job.status, buildId: job.buildId, duration: Math.round((job.finished - job.started) / 1000),
      hint: job.status === "failed" ? job.hint : "", summary: job.summary,
      timing: job.timingSummary(),
    });
    if (job.status === "success" && !e.preview) {
      const p = this.store.project(e.projectId);
      if (p) {
        p.lastVersion = e.version;
        if (e.branch) this._setLive(p, e, e.branch, "upload");
        this.store.saveConfig();
      }
    }
    this.store.saveHistory();
    this.emit("finished", { ...e, needsLogin: !!(job.needsLogin && job.status === "failed") });
  }

  jobStatus(since = 0) {
    return this.job ? this.job.snapshot(+since || 0) : { status: "idle", lines: [], next: 0 };
  }

  cancel() {
    if (this.running()) this.job.cancel();
    return { ok: true };
  }

  // ---- helpers ------------------------------------------------------------
  async scan(projectId) {
    const p = this.store.project(projectId);
    if (!p) throw new ApiError("Game not found.");
    const depots = [];
    for (const d of p.depots) {
      if (runner.isDir(d.path)) depots.push({ id: d.id, exists: true, ...(await runner.scanFolder(d.path, 8)) });
      else depots.push({ id: d.id, exists: false, files: 0, bytes: 0 });
    }
    return { depots, commit: await runner.gitInfo(p.repoPath || p.depots[0].path) };
  }

  async suggest(projectId) {
    const p = this.store.project(projectId);
    if (!p) throw new ApiError("Game not found.");
    const last = this.store.history.find((e) => e.projectId === projectId && e.status === "success" && !e.preview) || null;
    const repo = p.repoPath || p.depots[0].path;
    const commits = last ? await runner.gitLogSince(repo, last.commit) : [];
    const r = versioning.suggest(p.lastVersion || (last ? last.version : ""), runner.unityVersion(p.repoPath), commits);
    return { ...r, commits };
  }

  log(entryId) {
    if (!ENTRY_ID.test(String(entryId))) throw new ApiError("Invalid entry.");
    try { return { text: fs.readFileSync(this.store.path("logs", entryId + ".log"), "utf8") }; }
    catch { return { text: "" }; }
  }

  // ---- importing older data -------------------------------------------------
  // Where earlier versions kept their data:
  //  - "module":     the Buhar Vice module (id "buhar"), a sibling of this module's data folder
  //                  (<Vice user data>\module-data\buhar);
  //  - "standalone": the standalone desktop app, %APPDATA%\Buhar.
  static defaultSources(dataDir) {
    return [
      { kind: "module", dir: path.join(path.dirname(path.resolve(dataDir)), "buhar") },
      { kind: "standalone", dir: Core.standaloneDir() },
    ];
  }

  // Tests can point SPU_STANDALONE_DIR somewhere else.
  static standaloneDir() {
    if (process.env.SPU_STANDALONE_DIR) return path.resolve(process.env.SPU_STANDALONE_DIR);
    const appData = process.env.APPDATA || path.join(os.homedir(), "AppData", "Roaming");
    return path.join(appData, "Buhar");
  }

  // What an old data folder holds: { found, projects, history, dir }.
  inspectData(dir) {
    const none = { found: false, projects: 0, history: 0, dir };
    if (!dir || path.resolve(dir) === this.store.dir) return none;
    const cfg = readJson(path.join(dir, "config.json"));
    if (!cfg || !Array.isArray(cfg.projects)) return none;
    const hist = readJson(path.join(dir, "history.json"));
    const projects = cfg.projects.filter((p) => p && p.id).length;
    const history = Array.isArray(hist) ? hist.filter((e) => e && e.id).length : 0;
    return { found: projects > 0 || history > 0, projects, history, dir };
  }

  // Old data that can be imported: [{ kind, dir, projects, history }]. Offered only while
  // there are no games here yet.
  migrationSources() {
    if (this.store.config.projects.length) return [];
    const out = [];
    const seen = new Set();
    for (const { kind, dir } of this.sources) {
      const key = process.platform === "win32" ? path.resolve(dir).toLowerCase() : path.resolve(dir);
      if (seen.has(key)) continue;
      seen.add(key);
      const d = this.inspectData(dir);
      if (d.found) out.push({ kind, ...d });
    }
    return out;
  }

  importSource(kind) {
    const src = this.sources.find((s) => s.kind === kind);
    if (!src) throw new ApiError("Unknown import source.");
    return this.importData(src.dir);
  }

  // Copies the games, history (with logs) and look settings of an old data folder into this one.
  // Existing games and entries are never overwritten; settings changed here are kept.
  importData(dir) {
    dir = unquote(dir);
    if (this.running()) throw new ApiError("Can't import while an upload is running.");
    if (!dir) throw new ApiError("Choose a folder.");
    if (path.resolve(dir) === this.store.dir) throw new ApiError("This is SteamPipe Uploader's own data folder.");
    const cfg = readJson(path.join(dir, "config.json"));
    if (!cfg || !Array.isArray(cfg.projects)) throw new ApiError("No uploader data (config.json) found in " + dir);
    const hist = readJson(path.join(dir, "history.json"));

    const cur = this.store.config;
    const s = { ...cur.settings };
    const old = cfg.settings || {};
    const untouched = (k) => s[k] == null || s[k] === "" || s[k] === DEFAULT_SETTINGS[k];
    for (const k of Object.keys(old)) {
      if (OBSOLETE_SETTINGS.includes(k) || !(k in DEFAULT_SETTINGS)) continue;
      if (old[k] == null || old[k] === "") continue;
      if (untouched(k)) s[k] = old[k];
    }

    let projects = 0, entries = 0;
    const list = [...cur.projects];
    for (const p of cfg.projects) {
      if (!p || !p.id || list.some((x) => x.id === p.id)) continue;
      list.push(p);
      projects++;
    }
    const history = [...this.store.history];
    const known = new Set(history.map((e) => e.id));
    for (const e of Array.isArray(hist) ? hist : []) {
      if (!e || !e.id || known.has(e.id)) continue;
      if (e.status === "running") e.status = "interrupted";
      history.push(e);
      entries++;
      if (ENTRY_ID.test(String(e.id))) try { fs.copyFileSync(path.join(dir, "logs", e.id + ".log"), this.store.path("logs", e.id + ".log"), fs.constants.COPYFILE_EXCL); } catch { /* no log */ }
    }
    history.sort((a, b) => (b.startedAt || 0) - (a.startedAt || 0));

    this.store.config = { ...cur, settings: s, projects: list };
    this.store.history = history;
    this.store.saveConfig();
    this.store.saveHistory();
    // Re-read the store: obsolete settings are dropped, old theme ids renamed, missing ones filled.
    this.store = new Store(this.store.dir);
    this.store.saveConfig();
    this._deriveLive();
    this.emit("settings", this.publicSettings());
    return { projects, entries, state: this.state() };
  }
}

function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return null; }
}

module.exports = { Core, ApiError, THEMES };
