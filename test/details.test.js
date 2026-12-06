"use strict";
// Version details: editing notes, the live record per branch, rollback info.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { Core, ApiError } = require("../src/main/core");
const { setup, finished } = require("./helpers");

async function uploadOk(core, pid, body) {
  const done = finished(core);
  await core.upload({ projectId: pid, ...body });
  return done;
}

test("notes can be edited later and are saved", async () => {
  const { core, pid } = setup();
  const e = await uploadOk(core, pid, { version: "1.0.0", notes: "first", branch: "beta" });
  const s = core.updateNotes({ id: e.id, notes: "  first\r\nsecond line  " });
  const saved = s.history.find((x) => x.id === e.id);
  assert.equal(saved.notes, "first\nsecond line");
  assert.ok(saved.notesEditedAt > 0);
  // survives a restart
  const again = new Core({ dataDir: core.store.dir, version: "test", steam: core.steam, sources: [] });
  assert.equal(again.store.entry(e.id).notes, "first\nsecond line");
  // unchanged notes do not touch the edit time
  const t = saved.notesEditedAt;
  core.updateNotes({ id: e.id, notes: "first\nsecond line" });
  assert.equal(core.store.entry(e.id).notesEditedAt, t);
  assert.throws(() => core.updateNotes({ id: "nope", notes: "x" }), ApiError);
  assert.throws(() => core.updateNotes({ id: e.id, notes: "x".repeat(4001) }), ApiError);
  // a preview entry can get notes too
  const pv = await uploadOk(core, pid, { version: "1.0.1", preview: true });
  assert.equal(core.updateNotes({ id: pv.id, notes: "checked" }).history.find((x) => x.id === pv.id).notes, "checked");
});

test("an upload with a branch records what is live", async () => {
  const { core, pid } = setup();
  const a = await uploadOk(core, pid, { version: "1.0.0", branch: "beta" });
  let p = core.store.project(pid);
  assert.equal(p.live.beta.entryId, a.id);
  assert.equal(p.live.beta.buildId, "15234567");
  assert.equal(p.live.beta.how, "upload");
  assert.deepEqual(core.store.entry(a.id).liveLog.map((l) => [l.branch, l.how]), [["beta", "upload"]]);
  // upload only, without a branch: the live build stays
  const b = await uploadOk(core, pid, { version: "1.0.1" });
  p = core.store.project(pid);
  assert.equal(p.live.beta.entryId, a.id);
  assert.equal(core.store.entry(b.id).liveLog, undefined);
  // a failed upload changes nothing
  process.env.FAKE_MODE = "nologin";
  const c = await uploadOk(core, pid, { version: "1.0.2", branch: "beta" });
  assert.equal(c.status, "failed");
  assert.equal(core.store.project(pid).live.beta.entryId, a.id);
});

test("rollback: info for Steamworks, then marking it live", async () => {
  const { core, pid } = setup();
  const old = await uploadOk(core, pid, { version: "1.0.0", branch: "beta" });
  const cur = await uploadOk(core, pid, { version: "1.1.0", branch: "beta" });
  assert.equal(core.store.project(pid).live.beta.entryId, cur.id);

  const info = core.rollbackInfo({ id: old.id });
  assert.equal(info.buildId, "15234567");
  assert.equal(info.appId, "1000");
  assert.equal(info.url, "https://partner.steamgames.com/apps/builds/1000");
  assert.deepEqual(info.branches, ["default", "beta"]);

  const s = core.markLive({ id: old.id, branch: "beta" });
  const p = s.projects.find((x) => x.id === pid);
  assert.equal(p.live.beta.entryId, old.id);
  assert.equal(p.live.beta.how, "manual");
  assert.deepEqual(core.store.entry(old.id).liveLog.map((l) => [l.branch, l.how]), [["beta", "upload"], ["beta", "manual"]]);
  // the default branch can be recorded too (it was set live in Steamworks)
  core.markLive({ id: old.id, branch: "default" });
  assert.equal(core.store.project(pid).live.default.entryId, old.id);
  // kept after a restart
  const again = new Core({ dataDir: core.store.dir, version: "test", steam: core.steam, sources: [] });
  assert.equal(again.store.project(pid).live.beta.entryId, old.id);
  assert.throws(() => core.markLive({ id: old.id, branch: "bad branch!" }), ApiError);
  assert.throws(() => core.markLive({ id: old.id, branch: "" }), ApiError);
});

test("rollback is refused for builds without a BuildID", async () => {
  const { core, pid } = setup();
  const pv = await uploadOk(core, pid, { version: "1.0.0", preview: true });
  assert.throws(() => core.rollbackInfo({ id: pv.id }), ApiError);
  assert.throws(() => core.markLive({ id: pv.id, branch: "beta" }), ApiError);
  process.env.FAKE_MODE = "nologin";
  const failed = await uploadOk(core, pid, { version: "1.0.1", branch: "beta" });
  assert.throws(() => core.rollbackInfo({ id: failed.id }), ApiError);
  assert.throws(() => core.rollbackInfo({ id: "missing" }), ApiError);
});

test("older data gets its live record from the history", () => {
  const { core, pid } = setup();
  const dir = core.store.dir;
  const cfg = JSON.parse(fs.readFileSync(path.join(dir, "config.json"), "utf8"));
  delete cfg.projects[0].live;
  fs.writeFileSync(path.join(dir, "config.json"), JSON.stringify(cfg));
  // newest first, as the history is kept
  fs.writeFileSync(path.join(dir, "history.json"), JSON.stringify([
    { id: "e4", projectId: pid, version: "1.3", status: "failed", branch: "beta", startedAt: 40 },
    { id: "e3", projectId: pid, version: "1.2", status: "success", branch: "", buildId: "3", startedAt: 30 },
    { id: "e2", projectId: pid, version: "1.1", status: "success", branch: "beta", buildId: "2", startedAt: 20, duration: 5 },
    { id: "e1", projectId: pid, version: "1.0", status: "success", branch: "develop", buildId: "1", startedAt: 10 },
    { id: "e0", projectId: pid, version: "0.9", status: "success", branch: "beta", buildId: "0", startedAt: 5 },
  ]));
  const c = new Core({ dataDir: dir, version: "test", steam: core.steam, sources: [] });
  const live = c.store.project(pid).live;
  assert.deepEqual(Object.keys(live).sort(), ["beta", "develop"]);
  assert.equal(live.beta.entryId, "e2");
  assert.equal(live.beta.at, 25);
  assert.equal(live.develop.entryId, "e1");
  // written once: a later restart keeps it as it is
  const saved = JSON.parse(fs.readFileSync(path.join(dir, "config.json"), "utf8"));
  assert.equal(saved.projects[0].live.beta.entryId, "e2");
});
