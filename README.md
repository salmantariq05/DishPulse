# DISHPULSE — Restaurant Dish Intelligence Prototype

DISHPULSE separates live 2-hour kitchen pass execution from 7-day momentum and 90-day historical baselines, paired with an interactive 3D Dish Anatomy WebGL stage.

## Features Implemented
- **Overview (`#overview`)**: Editorial hero matching the Stitch `DISHPULSE___Landing___3D_Hero.html` design, quick restaurant & branch search, sample transparency metrics (`Live 2h`, `Recent 7d`, `Hist 90d`), interactive procedural Three.js 3D Wood-Fired Artisan Pizza stage (orbit drag, 360° spin toggle, zoom, staged disassembly slider, cutaway wedge, stretching mozzarella strands, clickable layer raycasting), and featured high-signal plates.
- **Dish Explorer (`#explorer`)**: Searchable and filterable catalog across restaurants (`Ember & Rye`, `Osteria Brava`, `Kurogane`), branches (`SoHo`, `West Loop`, `Midtown East`, `Tribeca`), categories, and minimum Live 2h score, with loading/empty/error states.
- **Live Branch Pulse (`#pulse`)**: Clearly separated Live 2h, Recent 7d, and Historical 90d branch performance bars plus recent pass signal feed.
- **Dish Detail & 3D Anatomy (`#detail/<id>`)**: Interactive 3D dish anatomy (Pizza, Wagyu Smash Burger, Bone Marrow Ramen) with WebGL/2D layered fallback, branch-by-branch comparison table, and a validated **Structured Food Experience** check-in form that persists submissions locally and updates the Live 2h window.
- **Compare Dishes (`#compare`)**: Side-by-side comparison of up to 3 dishes across Live 2h, 7d, 90d, pass time, and top-performing culinary layer.

## Demo Data Disclosure
All seeded dishes, branch counts, and historical baselines are explicitly labeled **`DEMO DATA`**. User-submitted structured food experiences persist locally in `localStorage` under `dishpulse.submitted_experiences.v1`.

## Local Development
```bash
npm install
npm run dev
```
The app runs on `http://localhost:3000`.

## Supabase Integration Readiness
No Supabase credentials or client-side keys are bundled in this prototype. To connect a live Supabase backend later:
1. Run `supabase/schema.sql` in your Supabase SQL editor.
2. Add `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to your server environment (never prefix with `VITE_`).
3. Implement server-side `/api/dishes`, `/api/branches`, `/api/pulse`, and `/api/experiences` endpoints and switch `dishRepository` in `src/services/dishRepository.ts` from `DemoLocalDishRepository` to `ServerApiDishRepository`.
