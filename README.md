# Prey vs Predators

A 2D Canvas platformer. The playable game and its published story levels are in this folder, so they travel together when the folder is uploaded to a static host.

## Play locally

Double-click **index.html** inside the game folder to play and edit your existing browser levels. The optional **Start 2D-Animal-Game** shortcut runs the local Node.js server at http://127.0.0.1:41743/; its browser saves can be separate from those in your file tab.

Controls: **A/D** move, **W** jumps, **Shift+W** charges a jump and fires on release, **Space** uses the tongue or dismounts a swing, and **P** pauses. The game includes touch buttons.

## Levels and saves

- **Story** contains the levels in **published-levels.js**. The current order is Prologue, Level 1 - Lily Pads, Level 2 - Foxes, Level 3 - Rope Swing, and Level 4 - Wall Jump. These copied layouts are the same for every visitor and are included in uploads. The old default forest is hidden from Story.
- The large green **+** tile under **Custom Levels** opens the public editor. While playing one of your saved custom levels, or testing one with the editor's **PLAY** button, pause and choose **EDIT THIS CUSTOM LEVEL** to reopen the same file or unsaved draft. Saved file edits stay in your personal copy; an unsaved draft stays a draft until you choose **SAVE FILE**. The button does not appear in Story levels. **My Files** and the **Custom Levels** tab contain only levels saved in that browser profile on that device. One visitor's custom levels are never uploaded, synced to the local disk library, or shown to another visitor. Players can export a level JSON file for their own backup. Both level tabs use compact cards and page arrows when needed.
- If older browser saves differ from bundled published levels, the game preserves them as recovered personal copies. Existing local storage and the older disk library are not deleted.
- Clearing a browser profile can remove its personal custom levels. Export any important custom level JSON before clearing browser data. Sharing and playing other people's custom levels is planned for later; this release does not provide a shared level database.

## Protected level builder

Press **Ctrl+Shift+E** to open the access code prompt. If Edge opens sidebar search instead, use **Ctrl+Alt+L**. Both work from the menus or during play. After verification, the full editor opens with **My Files** and **Levels**. The public editor has no Levels tab or published-level controls. **Ctrl+Shift+F8** and **Ctrl+Shift+N** no longer open an editor. The code is never in a public game file. Hosted publishing checks an HTTP-only signed cookie on the server.

In the developer editor, **New File** in the Levels tab publishes an empty playable level with a grass floor and end flag. After changing a published level, choose **Update Selected** to publish the current canvas. **Delete Level**, **Save Name**, and **Restore Deleted** are developer controls. My Files holds local drafts and auto-saves as you build. The public editor keeps the normal block, object, enemy, sizing, theme, import, export, undo, and redo tools. It does not have the published Levels tab.

Local access uses two files outside the uploadable game folder: Windows-encrypted **Prey-Vs-Predators-Developer-Access.dat** for the optional launcher and hashed **Prey-Vs-Predators-Owner-Access.js** for direct file opening. The plain code is in neither file. Run **Set 2D-Animal-Game Developer Code.ps1** in the parent folder to change the code later. When opening **index.html** directly, enter your code and use the full editor. The first time you publish in each browser session, choose **published-levels.js** from this game folder in the browser's file picker. This updates the bundled Story levels for the next upload. Keep **BACK UP ALL LEVELS** exports for personal browser files and drafts.

The file tab and local-server tab have separate browser storage. Open the same `index.html` file in the same browser profile when you want to continue editing a personal level you previously saved there. The green **+** tile remains the regular personal level editor.

## Deploy to Vercel

1. Put **all contents of this folder** at the root of a GitHub repository, or extract the separate **UPLOAD THIS - Prey Vs Predators.zip** package into the repository root. Include **published-levels.js** and the **api** directory. Do not upload .env files or anything from the separate parent folder, especially its owner-access files and local level library.
2. Import that repository into Vercel as a frameworkless project. The static game is served from the root; **api/admin/*.mjs** provides the developer endpoints.
3. Add server environment variables in Vercel: **PVP_DEV_CODE** (your private code), **PVP_SESSION_SECRET** (a separate random secret of at least 32 bytes), **PVP_GITHUB_TOKEN** (a fine-grained token with Contents read and write access for this repository), **PVP_GITHUB_OWNER**, **PVP_GITHUB_REPO**, and optionally **PVP_GITHUB_BRANCH** (defaults to main). Keep them scoped to the server; never prefix them with NEXT_PUBLIC_ or embed them in client files.
4. Deploy. Published story levels work immediately. Enter the developer code on your deployed game to publish changes. Publishing commits a new **published-levels.js** to the repository through GitHub's Contents API; Vercel's Git integration then deploys that commit. The currently open browser also shows the published change immediately.

If no server environment variables are configured, the static game and personal custom editor still work, while hosted developer login is unavailable. GitHub Pages can host this public-only version, but it cannot run the protected publishing endpoint. A visitor can edit a downloaded copy, but cannot publish changes to your hosted game without your server credentials.

The developer code grants publication rights. Choose a unique code, keep the GitHub token private, and rotate both if exposed. A visitor can always modify a copy of the game in their own browser, but cannot change the repository's published levels without an authenticated server session.

## Files

- **index.html**, **style.css**, **game.js**: game and editor.
- **published-levels.js**: bundled story level data; upload this file with the game.
- **level-storage.js**, **local-server.js**: local launcher and legacy disk backup support. Personal custom levels do not use its shared disk library.
- **api/admin/**: authenticated Vercel developer login and publishing functions.

The pre-change backup is in the parent folder as **Prey Vs Predators-backup-2026-11-19.zip**. The existing local level library remains there as **Prey-Vs-Predators-Level-Library.json**.
