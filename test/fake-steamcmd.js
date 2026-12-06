// Fake steamcmd for the tests. FAKE_MODE: ok | nologin
// Like the real steamcmd it also writes every line with a timestamp to the SPU_CONSOLE_LOG log;
// progress dots are separate lines there.
const fs = require("fs");
const path = require("path");

const args = process.argv.slice(2);
const mode = process.env.FAKE_MODE || "ok";
const clog = process.env.SPU_CONSOLE_LOG;
const delay = +(process.env.FAKE_DELAY || 0);
const stamp = () => "[" + new Date().toISOString().replace("T", " ").slice(0, 19) + "] ";
const log = (t) => { if (clog) try { fs.appendFileSync(clog, stamp() + t + "\n"); } catch { /* no log folder */ } };
const say = (t) => { process.stdout.write(t + "\n"); log(t); };
const dots = (n) => { for (let i = 0; i < n; i++) log("."); };
const sleep = (ms) => ms && Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

say("Steam Console Client (c) Valve Corporation - version 1773188060");
say("-- type 'quit' to exit --");
if (!args.includes("+login")) process.exit(0); // "+quit": only updates itself
say("Loading Steam API...OK");
say(`Logging in user '${args[args.indexOf("+login") + 1]}' to Steam Public...`);
if (mode === "nologin") {
  say("Cached credentials not found.");
  say("password: ");
  say("FAILED (Invalid Password)");
  process.exit(0); // the real steamcmd may also exit with 0 on errors
}
say("OK");
if (args.includes("+app_info_print")) {
  // App info like the real one: FAKE_BRANCHES = {"public":"111","beta":"222"}, FAKE_PRIVATE=1 adds
  // "privatebranches" "1" (password-protected branches hidden).
  const appId = args[args.indexOf("+app_info_print") + 1];
  if (process.env.FAKE_APPINFO === "none") { say(`No app info for AppID ${appId} found, requesting...`); process.exit(0); }
  const branches = JSON.parse(process.env.FAKE_BRANCHES || '{"public":"111"}');
  say(`AppID : ${appId}, change number : 1/0, last change : Sun Dec  6 02:00:00 2026`);
  say(`"${appId}"\n{\n\t"common"\n\t{\n\t\t"name"\t\t"Test Game"\n\t}\n\t"depots"\n\t{\n\t\t"1001"\n\t\t{\n\t\t\t"name"\t\t"Content"\n\t\t}`);
  say(`\t\t"branches"\n\t\t{`);
  for (const [name, id] of Object.entries(branches)) say(`\t\t\t"${name}"\n\t\t\t{\n\t\t\t\t"buildid"\t\t"${id}"\n\t\t\t\t"timeupdated"\t\t"1751078256"\n\t\t\t}`);
  say(`\t\t}`);
  if (process.env.FAKE_PRIVATE === "1") say(`\t\t"privatebranches"\t\t"1"`);
  say(`\t}\n}`);
  say("Unloading Steam API...OK");
  process.exit(0);
}
const script = args[args.indexOf("+run_app_build") + 1];
const text = fs.readFileSync(script, "utf8");
const preview = text.includes('"Preview" "1"');
say("Starting AppID 1000 build (flags 0x0).");
say("Building depot 1001...");
say("Scanning content");
for (const pct of [25, 50, 75, 100]) { dots(5); say(`.................................................. ${(pct * 62.1).toFixed(1)}MB (${pct}%)`); sleep(delay); }
const out = /"BuildOutput" "([^"]+)"/.exec(text)[1];
fs.appendFileSync(path.join(out, "depot_build_1001.log"),
  "[t]: Starting build for depot 1001, content path is x\n" +
  "[t]: Summary: 127 files added (5.64 GB), 44 files changed (406.32 MB), 20 files removed (550.97 MB)\n" +
  "[t]: Uploading 890 out of 890 missing chunks.\n");
if (!preview) {
  say("Uploading content...");
  for (const pct of [20, 40, 60, 80]) { dots(3); say(`...... ${(pct * 4.65).toFixed(1)}MB (${pct}%)`); sleep(delay); }
}
say(preview ? "Successfully finished AppID 1000 build (preview)." : "Successfully finished AppID 1000 build (BuildID 15234567).");
