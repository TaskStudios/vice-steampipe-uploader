"use strict";
// What is live on Steam right now, read from Steam itself (not from our own history):
//  - steamcmd "+app_info_print <appid>": the public (default) branch and any branch without a
//    password. Steam hides password-protected branches there ("privatebranches" "1").
//  - Steam Core's "apps.betas" (publisher Web API key, ISteamApps/GetAppBetas): every branch.
// No Vice or Electron dependency: the tests use a fake steamcmd and a stubbed Steam Core.

const path = require("path");
const { spawn } = require("child_process");

// ---- steamcmd app_info_print -----------------------------------------------------
/** Tokenizes Valve's KeyValues text: quoted strings, bare words, braces. */
function tokens(text) {
  const out = [];
  const re = /"((?:\\.|[^"\\])*)"|(\{)|(\})|([^\s{}"]+)/g;
  let m;
  while ((m = re.exec(text))) {
    if (m[1] !== undefined) out.push({ s: m[1].replace(/\\(.)/g, "$1") });
    else if (m[2]) out.push("{");
    else if (m[3]) out.push("}");
    else out.push({ s: m[4] });
  }
  return out;
}

/** Parses one KeyValues block starting at tokens[i] === "{". Returns [object, nextIndex]. */
function block(tk, i) {
  const obj = {};
  i++; // skip "{"
  while (i < tk.length && tk[i] !== "}") {
    const key = tk[i];
    if (typeof key !== "object") { i++; continue; }
    const val = tk[i + 1];
    if (val === "{") { const [o, j] = block(tk, i + 1); obj[key.s] = o; i = j; }
    else if (val && typeof val === "object") { obj[key.s] = val.s; i += 2; }
    else i++;
  }
  return [obj, i + 1];
}

/** The app's KeyValues from steamcmd's output (it has other text around it), or null. */
function parseAppInfo(output, appId) {
  const tk = tokens(String(output || ""));
  for (let i = 0; i < tk.length - 1; i++) {
    if (typeof tk[i] === "object" && tk[i].s === String(appId) && tk[i + 1] === "{") return block(tk, i + 1)[0];
  }
  return null;
}

/**
 * Branches from app info: { branches: { name: { buildId, timeUpdated } }, privateHidden }.
 * privateHidden: Steam left out password-protected branches.
 */
function branchesFromAppInfo(info) {
  const depots = (info && info.depots) || {};
  const raw = depots.branches || {};
  const branches = {};
  for (const [name, b] of Object.entries(raw)) {
    if (!b || typeof b !== "object" || !b.buildid) continue;
    branches[name] = { buildId: String(b.buildid), timeUpdated: +b.timeupdated || 0 };
  }
  return { branches, privateHidden: String(depots.privatebranches || "") === "1" };
}

/** Runs steamcmd and resolves with its output. Never rejects; { ok, output, error }. */
function runSteamcmd(steamcmd, args, timeoutMs = 120000) {
  return new Promise((resolve) => {
    let cmd = steamcmd, argv = args;
    if (cmd.endsWith(".js")) { argv = [cmd, ...args]; cmd = process.execPath; } // tests
    let out = "", proc;
    try { proc = spawn(cmd, argv, { cwd: path.dirname(steamcmd), windowsHide: true, stdio: ["ignore", "pipe", "pipe"] }); }
    catch (err) { resolve({ ok: false, output: "", error: err.message }); return; }
    const timer = setTimeout(() => { try { proc.kill(); } catch { /* gone */ } }, timeoutMs);
    proc.stdout.on("data", (c) => { out += c; });
    proc.stderr.on("data", (c) => { out += c; });
    proc.on("error", (err) => { clearTimeout(timer); resolve({ ok: false, output: out, error: err.message }); });
    proc.on("close", (code) => { clearTimeout(timer); resolve({ ok: code === 0, output: out, error: code === 0 ? "" : `steamcmd exited with code ${code}.` }); });
  });
}

/** Live branches through steamcmd. Throws an Error with a message for the user. */
async function viaSteamcmd(steamcmd, username, appId) {
  const r = await runSteamcmd(steamcmd, ["+login", username, "+app_info_update", "1", "+app_info_print", String(appId), "+quit"]);
  const low = r.output.toLowerCase();
  if (/invalid password|cached credentials not found|login failure|logon denied|two-factor|steam guard/.test(low)) {
    const e = new Error("The Steam login has expired. Press Steam login, then check again.");
    e.needsLogin = true;
    throw e;
  }
  const info = parseAppInfo(r.output, appId);
  if (!info) throw new Error(r.error || "steamcmd did not return the app's info. Is the App ID right and does your Steam account have access to it?");
  return branchesFromAppInfo(info);
}

// ---- Steam Core apps.betas (publisher key) ---------------------------------------------
/**
 * Normalizes Steam Core's apps.betas result (GetAppBetas' "betas": an array or an object keyed
 * by branch name, field names in Valve's casing) to { name: { buildId, timeUpdated } }.
 */
function branchesFromBetas(betas) {
  const list = Array.isArray(betas) ? betas
    : betas && typeof betas === "object" ? Object.entries(betas).map(([name, b]) => ({ name, ...(b || {}) })) : [];
  const pick = (o, ...keys) => {
    for (const k of Object.keys(o || {})) if (keys.includes(k.toLowerCase())) return o[k];
    return undefined;
  };
  const branches = {};
  for (const b of list) {
    const name = pick(b, "name", "betaname", "branch");
    const buildId = pick(b, "buildid", "build_id");
    if (!name || !buildId) continue;
    branches[String(name)] = { buildId: String(buildId), timeUpdated: +pick(b, "timeupdated", "time_updated", "lastupdated") || 0 };
  }
  return branches;
}

module.exports = { tokens, parseAppInfo, branchesFromAppInfo, branchesFromBetas, runSteamcmd, viaSteamcmd };
