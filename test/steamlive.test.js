"use strict";
// What is live on Steam: steamcmd app info, Steam Core's apps.betas, and how the uploader keeps it.
const test = require("node:test");
const assert = require("node:assert/strict");
const steaminfo = require("../src/main/steaminfo");
const { ApiError } = require("../src/main/core");
const { FAKE, setup, finished } = require("./helpers");

const env = (vars) => {
  const old = {};
  for (const [k, v] of Object.entries(vars)) { old[k] = process.env[k]; if (v == null) delete process.env[k]; else process.env[k] = v; }
  return () => { for (const [k, v] of Object.entries(old)) { if (v == null) delete process.env[k]; else process.env[k] = v; } };
};

test("app info: branches and hidden private branches are read from steamcmd output", () => {
  const out = [
    "Steam Console Client (c) Valve Corporation - version 1794537082",
    "Logging in user 'x' to Steam Public...OK",
    "AppID : 3060170, change number : 3/0",
    '"3060170"', "{", '\t"common"', "\t{", '\t\t"name"\t\t"Chained \\"in\\" the Backrooms"', "\t}",
    '\t"depots"', "\t{", '\t\t"3060172"', "\t\t{", '\t\t\t"name"\t\t"Content"', "\t\t}",
    '\t\t"branches"', "\t\t{", '\t\t\t"public"', "\t\t\t{", '\t\t\t\t"buildid"\t\t"19034052"', '\t\t\t\t"timeupdated"\t\t"1751078256"', "\t\t\t}", "\t\t}",
    '\t\t"privatebranches"\t\t"1"', "\t}", "}",
    "Unloading Steam API...OK",
  ].join("\n");
  const info = steaminfo.parseAppInfo(out, "3060170");
  assert.equal(info.common.name, 'Chained "in" the Backrooms');
  assert.deepEqual(steaminfo.branchesFromAppInfo(info), { branches: { public: { buildId: "19034052", timeUpdated: 1751078256 } }, privateHidden: true });
  assert.equal(steaminfo.parseAppInfo(out, "999"), null);
  assert.deepEqual(steaminfo.branchesFromAppInfo(null), { branches: {}, privateHidden: false });
});

test("app info through the fake steamcmd", async () => {
  const restore = env({ FAKE_MODE: "ok", FAKE_BRANCHES: '{"public":"111","beta":"222"}', FAKE_PRIVATE: "1" });
  try {
    const r = await steaminfo.viaSteamcmd(FAKE, "user", "1000");
    assert.deepEqual(Object.keys(r.branches), ["public", "beta"]);
    assert.equal(r.branches.beta.buildId, "222");
    assert.equal(r.privateHidden, true);
    process.env.FAKE_MODE = "nologin";
    await assert.rejects(steaminfo.viaSteamcmd(FAKE, "user", "1000"), (e) => e.needsLogin === true);
    process.env.FAKE_MODE = "ok";
    process.env.FAKE_APPINFO = "none";
    await assert.rejects(steaminfo.viaSteamcmd(FAKE, "user", "1000"), /did not return the app's info/);
  } finally { restore(); delete process.env.FAKE_APPINFO; }
});

test("syncLive without a publisher key: steamcmd, private branches marked hidden", async () => {
  const { core, pid } = setup();
  const restore = env({ FAKE_BRANCHES: '{"public":"19034052"}', FAKE_PRIVATE: "1" });
  try {
    const events = [];
    core.on("steamLive", (e) => events.push(e));
    const r = await core.syncLive({ projectId: pid });
    assert.equal(r.source, "steamcmd");
    assert.deepEqual(r.branches, { public: { buildId: "19034052", timeUpdated: 1751078256 } });
    assert.equal(r.privateHidden, true);
    assert.equal(r.error, "");
    assert.ok(r.fetchedAt > 0);
    assert.deepEqual(core.store.project(pid).steamLive, r); // saved with the game
    assert.equal(events.length, 1);
    assert.equal(events[0].projectId, pid);
  } finally { restore(); }
});

test("syncLive with a publisher key: every branch from Steam Core", async () => {
  const { core, pid, steam } = setup();
  steam.cfg.hasPublisherKey = true;
  steam.betas = [
    { name: "public", buildId: "19034052", timeUpdated: 1, requiresPassword: false },
    { name: "develop", buildId: "27174796", timeUpdated: 2, requiresPassword: true },
  ];
  const r = await core.syncLive({ projectId: pid });
  assert.equal(r.source, "webapi");
  assert.equal(r.privateHidden, false);
  assert.deepEqual(r.branches.develop, { buildId: "27174796", timeUpdated: 2 });
  assert.ok(steam.calls.some((c) => c.name === "apps.betas" && c.args[0] === "1000"));
});

test("syncLive falls back to steamcmd when Steam Core is too old for apps.betas", async () => {
  const { core, pid, steam } = setup();
  steam.cfg.hasPublisherKey = true; // key set, but no apps.betas export
  const restore = env({ FAKE_BRANCHES: '{"public":"7"}', FAKE_PRIVATE: null });
  try {
    const r = await core.syncLive({ projectId: pid });
    assert.equal(r.source, "steamcmd");
    assert.equal(r.branches.public.buildId, "7");
    assert.equal(r.privateHidden, false);
  } finally { restore(); }
});

test("a failed check keeps what was known, with the error", async () => {
  const { core, pid } = setup();
  const restore = env({ FAKE_BRANCHES: '{"public":"5"}' });
  try {
    await core.syncLive({ projectId: pid });
    process.env.FAKE_MODE = "nologin";
    const r = await core.syncLive({ projectId: pid });
    assert.equal(r.branches.public.buildId, "5");
    assert.match(r.error, /login has expired/);
    assert.equal(r.needsLogin, true);
  } finally { restore(); }
});

test("syncLive: one check per game at a time, refused during an upload, upload waits for it", async () => {
  const { core, pid } = setup();
  const restore = env({ FAKE_BRANCHES: '{"public":"5"}' });
  try {
    const a = core.syncLive({ projectId: pid });
    const b = core.syncLive({ projectId: pid });
    assert.equal(a, b); // the same check, not a second steamcmd
    // An upload started now waits for the check, then runs.
    const done = finished(core);
    const up = core.upload({ projectId: pid, version: "1.0.0", branch: "beta" });
    await a;
    await up;
    await assert.rejects(core.syncLive({ projectId: pid }), ApiError); // upload running
    const e = await done;
    assert.equal(e.status, "success");
    await assert.rejects(core.syncLive({ projectId: "nope" }), ApiError);
  } finally { restore(); }
});
