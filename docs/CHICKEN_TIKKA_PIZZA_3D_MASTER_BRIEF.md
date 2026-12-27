# DishPulse — Chicken Tikka Pizza: production 3D asset brief

## Purpose
Create one premium, photorealistic Pakistani Chicken Tikka pizza asset for the DishPulse interactive product page. The web app will control the exploded/reassembled motion; the asset must be real 3D geometry, not a flat image, sprite, video, or a single baked mesh.

## Required deliverable
- `public/models/chicken-tikka-pizza.glb`
- Target compressed size: 5–12 MB; aim below 8 MB without visibly damaging the toppings.
- PBR materials with base colour, roughness and normal detail. Use realistic, food-photography lighting response.
- Model should be centered on X/Z, face upward on +Y, and fit inside roughly 4.5 × 1.5 × 4.5 world units when assembled.
- Keep every ingredient/layer independently selectable and movable.
- Use baked textures, not external file paths. Apply transforms and pack textures.
- Include a small, separate cutaway wedge only if it can be made cleanly without intersecting the other layers.

## Required scene hierarchy and exact names
The GLB must contain these seven named top-level groups. Each group must have its geometry already positioned correctly relative to the assembled pizza center, with its origin at the pizza center so the website can animate the group vertically.

1. `layer_01_crust` — baked pizza dough and raised golden crust, porous crumb, subtle oven spotting.
2. `layer_02_sauce` — tomato pizza sauce, visible only where cheese/toppings allow.
3. `layer_03_mozzarella` — melted mozzarella with irregular coverage, browned bubbles, slight stretch strands if feasible.
4. `layer_04_chicken_tikka` — distinct irregular chicken tikka pieces, grilled edges, realistic spice coating.
5. `layer_05_onion_capsicum` — thin red onion and green capsicum pieces.
6. `layer_06_green_chilli` — small green chilli slices and a restrained amount of fresh coriander.
7. `layer_07_finish` — optional seasoning/oil details; do not add olives, octopus, pepperoni, or non-Pakistani menu assumptions.

The seven groups must be separate objects/groups, not just separate material slots on one combined mesh. Keep pivots aligned so the app can separate and reassemble them without pieces drifting.

## Visual direction
- Authentic Pakistani chicken tikka pizza, viewed in a three-quarter top-down studio product shot.
- Appetizing, warm, freshly baked, realistic cheese melt, natural chicken irregularity, subtle char, believable crust crumb.
- Premium restaurant campaign photography, dark charcoal studio background, warm key light, soft fill, gentle rim light, grounded shadow.
- Real-world proportions and gravity. Ingredients sit on the pizza; no floating toppings in the assembled state.
- No labels, logos, text, plates with branding, watermarks, hands, people, cutlery, or extra dishes.
- Avoid plastic-looking cheese, identical repeated chicken cubes, perfect geometric toppings, toy/cartoon styling, low-poly surfaces, and glossy fake materials.

## Animation expectations
Do not bake the exploded animation into a video. The web app animates the seven independent groups:
- assembled state: all seven groups align into one believable pizza;
- exploded state: layers separate along Y with restrained spacing, preserving the circular footprint;
- reverse scroll: layers return to the exact assembled positions;
- the user can orbit, zoom, pause rotation, select a layer, and scrub the explosion slider.
If the model includes a cutaway wedge, it must remain attached to the correct layer and must not drift independently unless explicitly grouped.

## Validation before delivery
1. Open the GLB in Blender and inspect all sides.
2. Toggle each of the seven groups independently; confirm no ingredient layer is fused to another.
3. Test the assembled state and exploded state.
4. Confirm all textures are embedded and no external dependencies remain.
5. Check normals, scale, pivots, UVs, and missing textures.
6. Export GLB and reopen the exported file in a fresh Blender scene.
7. Deliver the GLB plus a screenshot of the hierarchy and one assembled/exploded screenshot.
8. State the source and licence of every texture/model component. Do not use unlicensed restaurant photos or other people's assets.

## Master instruction for the 3D production agent
You are the lead 3D food-visualization artist and technical artist for DishPulse. Produce the production asset described above in one controlled pass. First inspect the provided DishPulse repository and existing Three.js viewport. Do not rebuild the website or replace unrelated features. Create the Chicken Tikka pizza as a genuinely modeled, textured 3D object with seven separately named and independently movable layer groups. Use Blender for geometry cleanup, material authoring, correct origins, texture packing, optimization, and GLB export. If you use an image-to-3D generator, treat its output only as a starting mesh: inspect, split, repair, retopologize and texture it in Blender; never assume a single-image generator produced correct hidden geometry or separate ingredient layers. Do not generate multiple speculative variants or consume credits in retry loops. Make one quality-first attempt, inspect it, and only regenerate a specific failed component if necessary. Prefer local Blender tools and scripts for iteration so there is no recurring generative-credit usage. Save the final file exactly at `public/models/chicken-tikka-pizza.glb`. Then integrate it with the existing Dish3DViewport and its current controls. Add a graceful fallback to the existing procedural preview if the GLB is absent or fails to load. Match layer groups by the exact names above, map them to the seven layer labels, preserve drag orbit, touch interaction, zoom, auto-spin, layer selection, scroll-linked explosion and reverse-scroll reassembly. Keep mobile performance in mind; compress textures and geometry while preserving visual quality. Respect reduced-motion preferences. Do not claim the model is photorealistic until it has been visually inspected in the actual browser at desktop and mobile sizes. Run `npm run lint` and `npm run build`, fix all introduced errors, and report exactly what is complete, what remains, the asset licence, final GLB size, and test results. Never fabricate screenshots, tests, ratings, branch counts, or customer data.

## Definition of done
- [ ] GLB exists at the required path and loads in the app.
- [ ] Seven separate named groups are present and independently selectable.
- [ ] Explode/reassemble animation works in both directions.
- [ ] Rotation, zoom, layer selection, and slider remain functional.
- [ ] No external texture paths or missing materials.
- [ ] Desktop and mobile browser checks pass.
- [ ] `npm run lint` and `npm run build` pass.
- [ ] Asset licence and attribution are documented.
