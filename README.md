# PokéAuction — Multi-Universe Premier Franchise Auction

A Cricket-Auction-style live franchise auction game in Indian Rupees (`₹`) with 6 playable universes, real character artwork proxy caching, customizable franchise names + random powerful emblem images, Right-To-Match (RTM) cards, Smart AI rivals, and real-time Multiplayer rooms.

## Universes Included
- **Pokémon** (92 Pokémon across 8 regions)
- **Marvel** (48 heroes, villains & cosmic beings)
- **DC** (48 Justice League & multiverse icons)
- **Ben 10** (48 Omnitrix aliens & villains)
- **Telugu TFI** (48 heroes, heroines, directors & music directors)
- **Pan India Movies** (48 blockbuster Pan-Indian films)

## Run Locally
Requires **Node.js 18+** (zero external npm dependencies).

```bash
npm start
```
Then open:
- **PC:** `http://localhost:4000`
- **Mobile (same Wi-Fi):** the LAN IP printed in terminal (e.g. `http://192.168.1.x:4000`)

## Deploy on Render (Play Online With Friends)
1. Push this repository to GitHub (`https://github.com/thenameisyash17/AUCTION`).
2. On [Render](https://render.com), click **New + -> Web Service** (or **Blueprint** using `render.yaml`) and connect `thenameisyash17/AUCTION`.
3. Settings (auto-filled by `render.yaml`):
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/healthz`
4. Share the deployed `https://<your-app>.onrender.com` URL or room invite link (`/?room=CODE`) with friends!
