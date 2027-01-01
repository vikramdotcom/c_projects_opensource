# Tiny Titan – Rise of the Underdog

A static website: plain HTML, CSS and JavaScript modules. No build step, no install, no server code.

## Run it locally

Double-clicking `index.html` will not work, because browsers block JavaScript modules on `file://`. Use a small local server.

1. Unzip the folder and open a terminal inside `tiny-titan` (the folder that holds `index.html`).
2. Run one of these:

   | You have | Command |
   |---|---|
   | Python (Windows) | `py -m http.server 8000` |
   | Python (Mac, Linux) | `python3 -m http.server 8000` |
   | Node.js | `npx serve -l 8000` |
   | VS Code | Install "Live Server", right-click `index.html`, Open with Live Server |

3. Open http://localhost:8000 (Live Server opens the page for you). Stop with Ctrl + C.

Needs a recent Chrome, Edge, Firefox or Safari with WebGL 2 and hardware acceleration on.

## Deploy it

Before you go public: `face.png` is made from the hero's photo, and anyone with the link can see and download it.

**Netlify, no command line**
1. Sign in and open https://app.netlify.com/drop
2. Drag the `tiny-titan` folder onto the page. You get a live link.

**GitHub Pages**
1. Create a repository and upload everything inside `tiny-titan`, so `index.html` sits at the top level.
2. Settings > Pages > Deploy from a branch > `main` and `/ (root)` > Save.
3. After a minute or so it is live at `https://YOUR-NAME.github.io/REPO-NAME/`

**Vercel**
1. In the folder run `npx vercel`, then `npx vercel --prod`.
2. Framework: Other. Leave the build command empty.

Any static host works. Upload the folder as it is and keep the structure.

## Where things are

| File | What it does |
|---|---|
| `index.html`, `css/style.css` | Page and interface styling |
| `js/game.js` | Main loop, camera, damage, modes, level flow |
| `js/player.js` | Movement, combos, powers, ultimate |
| `js/hero.js`, `js/head.js`, `face.png` | Hero body, head, outfits, weapons, face |
| `js/foes.js`, `js/bosses.js` | Enemies and boss fights |
| `js/levels.js`, `js/world.js` | Level layouts, props, interactive objects |
| `js/save.js` | Progress, skills, achievements, daily challenges |
| `js/ui.js`, `js/input.js`, `js/audio.js` | Screens and HUD, controls, sound |
| `js/mats.js`, `js/post.js`, `js/fx.js`, `js/geo.js`, `js/sdf.js`, `js/rig.js`, `js/phys.js` | Materials, effects, geometry, animation, physics |
| `js/lib/` | Three.js r180 (MIT licence) |

Quick tuning: enemy health and damage are in `FOES` (`foes.js`), bosses in `BOSSES` (`bosses.js`), player moves in `FIST` (`player.js`).
https://vikramdotcom.github.io/c_projects_opensource/tiny_vikram/
## Good to know

- Progress is saved in the browser, separately for each site address. Your claude.ai save does not carry over.
- Fonts come from Google Fonts. Offline, the game still runs with a fallback font.
