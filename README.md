# Critterspin

An original single-player tactical board battler for the browser. Move creatures across a 28-node board, spin Data Disks to duel, and reach the enemy goal. Open booster packs, craft creatures, and build your team.

Made for MIS325. All game mechanics, creature names and artwork are original (art is drawn procedurally as SVG).

## Features
- **Board and duels:** 28-node board, one move plus one attack per turn, 96-slice spin-wheel combat with type bonuses (±20).
- **Plates:** Power Boost, Dash, Double Spin, Barrier (each once per match).
- **AI opponent:** score-weighted heuristic (+1000 goal, +500 goal defence, +200 entry/surround, +50 high-odds attacks), 3 difficulties. It explains its reasoning in the match log.
- **Win-odds preview:** exact win chance shown above every attackable enemy.
- **Economy:** Coins, Gems and Materials; weighted booster packs; Material Exchange for crafting; duplicates convert to Materials.
- **Persistence:** progress saved in the browser (localStorage).

## Run locally
```
npm install
npm run dev
npm test      # engine + AI self-play checks
npm run build
```

## Deploy
Static Vite app: import the repo into Vercel (framework preset "Vite"); no environment variables needed.
