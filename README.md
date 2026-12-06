<p align="center"><img src="docs/icon-steam.svg" width="72" alt=""></p>

# SteamPipe Uploader

Upload builds to Steam via SteamPipe and keep a version history of every build — a
[Vice Terminal](https://github.com/OxygenButBeta/vice) module.

Pick a game, type a version, press **Upload to Steam**. SteamPipe Uploader drives Valve's own
`steamcmd` for you and records every build.

*Formerly Buhar.*

## What it does

- **Uploads builds to Steam** through `steamcmd` / SteamPipe. It writes the `app_build` and
  `depot_build` scripts itself; you never edit VDF files.
- **Per-game setup:** App ID, one or more depots (Depot ID + build folder), files to exclude (with a
  one-click Unity preset), beta branches to set live, an optional source folder and a sidebar color.
- **Version history:** every upload is saved with its version, notes, branch, BuildID, git commit,
  file count/size, duration and the full `steamcmd` log. Uploading the same version of a game twice
  is blocked.
- **Version details:** click a version to open all of its details. You can edit its notes any time
  and step through versions with ‹ › (or the arrow keys). The **live** badge shows which build is
  live on each branch.
- **Live on Steam:** the history shows which build is live on each branch, read from Steam itself.
  This includes builds set live in Steamworks or by someone else. With a **publisher Web API key**
  in Steam Core every branch is read (Steam Core 0.1.2+, `apps.betas`). Without one, `steamcmd
  +app_info_print` reads the default branch and branches without a password. Steam hides
  password-protected branches from steamcmd, so their badge shows this tool's own record, marked
  **live?**. The check runs when you open a game (at most every 5 minutes), after every upload,
  and on **Check again**.
- **Roll back:** set an older build live again. Steam only allows this in the Steamworks dashboard
  (or with a publisher Web API key, which this module does not ask for). So the dialog copies the
  BuildID and opens the game's Builds page. You set it live there, then mark it as live here.
- **Preview builds:** run a SteamPipe preview to check what would be uploaded without creating a
  build on Steam.
- **Version suggestions** from the last upload, the git commits since then and the Unity project's
  `bundleVersion`.
- **Live progress:** scan/upload phases, overall percentage and an estimated time left (learned from
  the game's previous uploads). Uploads keep running when the tab is closed; a desktop notification
  tells you when they finish.
- **AI tools** (optional): let Claude Code, Codex or Antigravity upload a build for you.
- **Looks & language:** English or Turkish (or follow Windows), several themes, accent color,
  corner radius, density, font and text size.

## Requirements

- [Vice Terminal](https://github.com/OxygenButBeta/vice) (Windows)
- **[Steam Core](https://github.com/TaskStudios/vice-steam-core)** — the shared Steam connection for
  Vice modules (Steam username, `steamcmd`, Steamworks SDK, Steam login). It is a required module:
  Vice **installs it automatically** together with SteamPipe Uploader.
- The [Steamworks SDK](https://partner.steamgames.com/downloads/list) (for `steamcmd`) and a Steam
  account with Steamworks access to the app you upload.

## Install

In Vice: **Modules → Browse → SteamPipe Uploader → Install** (Steam Core is installed with it).

Or **Modules → Add from Git URL** → `https://github.com/TaskStudios/vice-steampipe-uploader`

Permissions: `notifications` (upload finished / failed), `shell` and `filesystem` (opening folders,
picking folders, running `steamcmd`).

## Setup

1. **Configure Steam Core.** Open the **Steam Core** tab (or *Settings → Steam → Open Steam Core
   settings* here): enter your Steam username (login name, not display name) and check that
   `steamcmd` was found (Steam Core looks for it in a Steamworks SDK on your Desktop, Documents,
   Downloads, …; otherwise *Browse…*).
2. **Steam login.** Press **Steam login** (top bar). Steam Core opens a Vice terminal tab running
   `steamcmd +login <username> +quit`; type your password and Steam Guard code there. `steamcmd`
   remembers the login. Your password is never seen or stored by either module.
3. **Add your game:** App ID, Depot ID(s) and the build folder.

*Settings → General → Steam* shows what Steam Core has (username, `steamcmd`, SDK version). The
SDK and `steamcmd` updates live in Steam Core as well.

## AI tools (optional)

With the [Agent Tools](https://github.com/OxygenButBeta/vice-agent-tools) module installed, AI
coding agents (Claude Code, Codex, Antigravity) get these tools — without Agent Tools the module
works exactly the same:

| Tool | Arguments | What it does |
| --- | --- | --- |
| `steampipe-uploader_games` | — | the set-up games: name, App ID, depots with their folders, branches, last version, and what is live on Steam (when checked) |
| `steampipe-uploader_status` | — | progress of the running upload (or idle) and the last 5 uploads |
| `steampipe-uploader_suggest_version` | `game` | next version suggestion with the reason and the commits since the last upload |
| `steampipe-uploader_upload` | `game` (name or App ID), `version`, `notes?`, `preview?` (default false), `folder?` / `folders?`, `remember_folder?`, `branch?` | uploads and waits for the result |

Example prompts: *"Upload version 0.8.2 of My Game with these notes: fixed the door bug, faster
loading."* · *"Upload the build in D:\Builds\Dev_12-06b as 0.9.6 and set it live on develop."*

- `upload` opens the SteamPipe Uploader tab, so you watch the upload as usual (and can cancel it).
  It refuses while another upload runs and when that version was already uploaded. **Stop** in
  Agent Tools cancels the upload the agent started.
- `folder` uploads a build from another folder this time (`folders: { "<depotId>": "<folder>" }`
  for games with several depots); `remember_folder: true` also saves it as the game's folder. The
  folder that was uploaded is kept in the history entry.
- `branch` sets that branch live after the upload, the same as **Set live on …** in the tab. Only
  the game's own branches are accepted (no typo creates a new branch); `default` can't be set live
  by steamcmd. Without `branch` nothing is set live.
- Uploads started by an agent are marked "by AI (<agent>)" in the history.
- The agents' own permission prompts still apply. Tools are registered when SteamPipe Uploader's
  backend runs (open its tab once after installing Agent Tools).

## For other modules

Other Vice modules (for example **Build Pipeline**) can drive uploads with
`vice.modules.call("steampipe-uploader", <export>, [args])`. The caller must list
`"steampipe-uploader"` in `uses` (or `requires`) of its `vice-module.json`; others are refused with
code `NOT_ALLOWED`. The same rules as in the tab apply: one upload at a time, a version that was
already uploaded is refused, and no branch is ever set live.

| Export | Arguments | Result |
| --- | --- | --- |
| `games` | — | `[{ name, appId, depots: [{ id, path }], branches, lastVersion, repoPath }]` |
| `suggestVersion` | `{ game }` | `{ game, appId, lastVersion, suggested, reason }` |
| `upload` | `{ game, version, notes?, preview?, wait? }` | waits (default) and resolves with `{ entryId, status: "success", buildId, version, durationSec, changes, ... }`; rejects with code `UPLOAD_FAILED`, `NEEDS_LOGIN` or `UPLOAD_CANCELLED` (`err.result` has the details). `wait: false` resolves at once with `{ entryId, status: "running" }`. |
| `status` | `{ entryId? }` | `{ uploading, running, entry }` (or `recent` without `entryId`) |
| `cancel` | `{ entryId? }` | `{ cancelled }` — only the upload the calling module started |

`game` is a name or App ID. Other refusals (busy: `BUSY`, bad arguments: `BAD_ARGS`, validation:
`REFUSED`) reject with a readable message. Uploads started this way show "via <module name>" in the
history.

## Moving from Buhar

SteamPipe Uploader is the next version of **Buhar**, with a new module id, so Vice gives it a new
data folder. While it has no games yet, the start page offers to import your old data:

- from the **Buhar Vice module** (`%APPDATA%\Vice Terminal\module-data\buhar\`), and
- from the old **standalone Buhar app** (`%APPDATA%\Buhar`).

One click copies your games, version history, logs and look settings; the old data is left untouched.
Steam Core takes over Buhar's Steam username and `steamcmd` path on its first start. After
importing you can uninstall Buhar. Any other old data folder can be imported from *Settings → General
→ Data → Import from an older version*.

## Data & privacy

- Everything lives in Vice's module data folder:
  `%APPDATA%\Vice Terminal\module-data\steampipe-uploader\` (`config.json`, `history.json`, `logs\`,
  generated build scripts and output). *Settings → General → Data* opens it.
- Steam credentials stay with `steamcmd` in your Steamworks SDK folder.
- No telemetry. SteamPipe Uploader only talks to Steam through `steamcmd`.
- Uninstalling the module from Vice deletes its data folder.

## Development

1. Clone this repository and [Steam Core](https://github.com/TaskStudios/vice-steam-core).
2. In Vice: **Modules → Load local folder** for both. Vice runs them live from those folders; after
   editing use **Reload** on the module. The tab's DevTools show both UI and backend logs.
3. `npm test` runs the tests (Node's test runner with a fake `steamcmd` and a stubbed Steam Core;
   no Electron or Vice needed).

Layout: `vice-module.json` (manifest), `src/main/backend.js` (Vice glue: IPC, AI tools),
`src/main/core.js` (app logic, no Electron/Vice dependency), `src/main/steamcore.js` (calls to Steam
Core), `src/main/tools.js` (AI tools), `src/main/runner.js` (runs `steamcmd`), `src/renderer/` (tab
UI), `src/preload.js`. When releasing, bump `version` in both `vice-module.json` and `package.json`.

## Credits

Steam logo via [Simple Icons](https://simpleicons.org/) (CC0). Steam, the Steam logo, SteamPipe and
Steamworks are trademarks of Valve Corporation; SteamPipe Uploader is not affiliated with or
endorsed by Valve.
