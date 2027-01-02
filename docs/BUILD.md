# The Line: engineering brief

A realistic, walkable, real-time reconstruction of NEOM's The Line. Plain ES modules, three.js r180
(vendored, WebGL2), no build step, no network requests at run time. Read `js/config.js`, `js/layout.js`,
`js/core/shared.js`, `js/core/chunks.js`, `js/main.js` first: they are the contract.

**Look**: docs/ART.md comes first and wins. Background: read the research notes (not in this repository). In short: perfect order outside
(one ruler-straight mirror), a ravine inside. White GRC, warm sand concrete, pale timber soffits, a little
bronze, glass; green on every upward face; tiny people in huge voids; one warm sun, cool sky fill; haze
separates the layers. Never flat boxes with one colour, never cyberpunk neon, never cartoon.

**The physics is part of the point.** Show the design honestly, including what was wrong with it:
1. *Light.* Two 500 m blades face each other across 80 m or less. The lower grounds are in shade nearly all day and
   need artificial light even at noon (`lnArt()` in GLSL returns that level); the roof bakes.
2. *Transit.* 170 km in 20 minutes is 510 km/h on average, so about 591 km/h at cruise with 1 m/s2 and no stops
   at all. Hence parallel express and local tunnels in rock, 49 local stations (9 of them express) and big lift
   transfer halls under them.
3. *Wind.* A flat 500 m wall takes a huge side load in desert gales.
4. *The chandelier* is a 30-storey pendulum.

## Coordinates
Metres. +x inland (east, bearing 95.9), +y up, +z right-hand side when looking inland (south). y = 0 is the canyon floor.
Absolute position along the line is `X` (JS double); render x is `ctx.rx(X)` = X - ctx.originX. The origin moves in
steps of 1400 m: listen to `ctx.on('rebase')` or, simpler, set mover positions from `ctx.rx(X)` every frame.
Textures mapped by render-space position are seamless across rebases if their period divides 1400 and 140 (e.g. 1, 2, 2.5, 4, 5, 7, 10).

Section of each half (mirrored): canyon edge/railing |z|=26, boulevard 26-44, building face 44, outer glass 100
(inside plane 97.5). Decks fill y=100k-16..100k from |z|=26 to 97.5 for k=1..5 (5 is the roof). Bays are 140 m, core at x=0:
tower |x|<9, 44<|z|<62, full height, lift doors on the canyon face at |z|=44.

### Clearances (bay-local) everyone must respect
- Lift lobby: |x|<11, 36<|z|<44 on every ground: no planting, furniture or volumes. In front of the core (|x|<11) nothing
  may have |z|<44 at any height except the decks and lifts themselves.
- Boulevard headroom: nothing solid with |z|<44 from deck top to +14 m except railings, furniture, trees, guideway columns.
- Shuttle envelope (levels 1-4): |z| 28-32, y from deck+5.5 to deck+10. Trees in beds at |z| 32-35 must keep their crowns out of it (lean to the building side) or stay under 5 m.
- Above +14 m buildings may jut out over the boulevard to |z| >= 12, staying on their own side, mostly 18-40. Average gap about 45 m so sky stays visible.
- Sideways-lift lane: tube 3.4 m square centred |z|=28, y=deck-9 inside the deck zone, visible through the open truss fascia.
- Bay kinds: `std`; `harbour` (bays 3-8: ordinary except nobody but marina.js builds anything below y=84); `gate` (bays 0-2: marina.js only).

## Ownership (edit only your files; read anything)
| Module | File(s) |
|---|---|
| light | core/shared.js, sky.js, pipeline.js, shadows.js, materials.js |
| buildings | world/buildings.js |
| public | world/public.js |
| commercial stretches | world/strip-plan.js (where: Anwar Parade, bays 20-22 level 3, and about one bay in six elsewhere), strip-ads.js (all pictures and signs, invented, drawn on two sheets; their shaders), strip-art.js (sculptures), strip.js (hangs it all up; people with telephones, through `people.guests` and the poses `selfie` and `film` in people-rig.js) |
| walk-in shops | world/shop-rooms.js (one fit-out per trade, `FIT`; the sign decides the trade, `TRADES` in strip-plan.js), shop-open.js (takes the painted window and the solid block behind it away), strip.js `parts` (a bay's shops are built in five pieces, one piece a slice) |
| Stadium | world/stadium.js (one building over bays 15-17, drawn by itself), stadium-plan.js (idea, numbers, floors and walls), stadium-build.js (shapes), stadium-materials.js; core/cut.js takes away the ordinary city above 411 m there, layout.js `STADIUM`, `cutOf`, `gapOf` say where; lifts, people, bots and plants ask `cutOf` |
| Named shops | world/brand-plan.js (fifteen brands, which shops they take), brand-build.js (fronts), brands.js; pictures in assets/brands/logos.webp, 640 x 480 each, four to a row; works-firms.js lists who moves in behind hoardings. All can be walked into: brand-rooms.js (one room per brand, on top of shop-rooms.js), brand-things.js (what stands in the window). brand-arabic.js: their names in Arabic. Rule: every sign in the city carries Arabic as well as English |
| Works | world/works-plan.js (which units change hands, one stage a week by the real calendar; `?week=n` shows another), works-build.js, works-art.js, works.js |
| People in shops | world/folk.js (who walks where inside a room) |
| Maxland | world/maxland.js (gate, vault, golden drone, the Climb and its clock; the host is invented) in the passage at bay 22 north, level 3 |
| pictures and keepsakes at home | world/home-art.js. Rule: what expresses somebody's taste (pictures, ornaments, street art, shop displays) is never repeated within one view |
| interiors | world/interior-kit.js (writer, finishes, reflections, sliding doors), world/travere-room.js and travere-goods.js (what stands in Travère), world/travere-birds.js (the flock: one draw call, placed by the clock), world/interior-travere.js (draws it, door, lift, opening hours), world/travere-people.js (staff and shoppers: where they stand, sit and walk; numbers follow demand.js). After changing the room run `node tools/bake-room.mjs`; `--check` tells whether the stored light still fits. The apartment over Lantern Row (floor 221): world/home-room.js and home-goods.js (plan, furniture), world/interior-home.js (balcony, landing, doors, seats), systems/lifts-stops.js (lift stops between decks); its light is baked with `node tools/bake-room.mjs home` |
| greenery | world/greenery.js |
| exterior | world/exterior.js |
| heroes | world/hero-garden.js, hero-park.js, hero-falls.js (one engineer each; see HEROES in layout.js) |
| marina | world/marina.js |
| lifts, shuttles | systems/lifts.js, systems/shuttles.js |
| rail | systems/rail.js (stations, trains, riding, seats); rail-flow.js moves the people at the doors within about 25 m of the visitor, timed from each track's clock; rail-people.js draws everyone who stands or sits still |
| people | systems/people.js (who goes where), people-rig.js (the figures, made ready for instancing) |
| more faces | Twelve passers-by whose head is another figure's (tools/crowd-mix.mjs; `under` presses the hair flat beneath a cloth). BODY in systems/wardrobe-data.js names the figure whose body, and so whose cloth, each has; its outfits in FITS are its own. They stand before the trades in CAST, which must stay last. |
| nomads | World/nomad-plan.js picks forty quarters, three bays of one side of one boulevard, where cafe tables are many and a coffee house or shuttle stop is near; wear-mix.js has their share of the street, there and elsewhere. world/public-tables.js finds the cafe chairs by letting the furniture draw into a kit that takes notes; the `table` spawner in systems/people.js seats people on them, everywhere. Laptops: systems/people-laptops.js, lid, stickers and screen from a number per chair; those who type hold CLIP.type. |
| people at work | TRADES in systems/wardrobe-data.js: doctor, chef, police, guard, builder. Eleven figures joined from parts of Rocketbox by tools/crowd-mix.mjs (body, head, hat or headscarf of different figures, recoloured; the police in tan with a black beret, after those of the Kingdom, with a shield of our own). Share 0 in people-rig.js keeps them out of the passers-by, lifts and trains; `stand(..., wears)` in people.js asks for one. Doctors: pharmacies, Shifa, and the halls of Health and Ambulance (street-shops.js, UNIFORM in folk.js). Chefs: bakeries, Khubz & Crumb, Tabuk Table. Guards: bank doors, every other luxury door. Police: the middle doors of The Seat. Builders: `crew` in works-build.js, 6:00 to 21:30 |
| people one can talk to | world/host-plan.js (who, where), host-talk.js (what they say), host.js (loading, greeting, conversation), host-figure.js (bodies), host-pose.js (movement), host-face.js (expressions, mouth), host-voice.js (speech); ui/talk.js (the panel). Figures: tools/makehuman. See below |
| clothes and bags | systems/wardrobe-data.js (every outfit of every figure, by class: quiet, loud, office, street, staff, house), wardrobe.js (the shader that dresses a figure: recolours each garment, lays patterns on it in real metres, sets graphics on chest or back, badges, aprons, hi-vis bands), wear-mix.js (which classes one meets on which street), people-bags.js (five kinds of bag, hung from the hand or back of whoever is within 36 m). Artwork: assets/people/cloth.webp, 36 tiles, the client's own labels; assets/people/regions.png says which part of each figure's flat pattern is top, bottom or shoes. Anything that draws the crowd's figures sets the instanced attribute `iFit` to an outfit's id (`chars[c].tints`, `chars[c].wear[class]`). Neighbours never wear the same print: `alike` in people.js. Eighteen figures (CAST in people-rig.js); the kind of street picks the class first, then a figure that owns clothes of that class. A new figure: tools/crowd-figure.mjs, tools/crowd-regions.py, a row in CAST and a wardrobe in FITS; the sprite sheet needs 48 cells each (SPRITE.rows) |
| ui | ui/*, css/*, index.html, places.js |
| climate, audio | systems/climate.js, systems/audio.js |
| architect (main session) | config.js, layout.js, main.js, modules.js, core/chunks.js, core/player.js, core/assets.js, tools/ |
You may add extra files beside yours, prefixed with your module name (`world/buildings-facade.js`). If you need a contract
change, work round it and say so in your final report; a small, clearly safe bug fix in an architect file is fine if you report it exactly.
Do not commit, stash, reset or switch git branches: several engineers share this working tree.

## Module interface
`export async function create(ctx)` returns any of:
- `buildVariant(v, lod, kind)` / `buildBay(i, lod)` → Part (see chunks.js). Geometry is cached per variant and shared by all bays with that variant, so per-bay differences must come from the shader (hash of world position + uOriginX) or `buildBay`.
- `update(dt, ctx)`, `interactables(player)` → `[{X,y,z,r,label,act()}]` (press E), and anything others should call.
- ctx: scene, camera, renderer, U (shared uniforms), q (quality: name, density 0..1), player, chunks, env (hour, night, elevation), sky, ui, systems, on/emit, rx(), nearest(), setHour().
- Title: js/ui/title-map.js draws the building and the coast round it in a worker (`load(0..1)`, `size()`, `stop()`); the outline is js/ui/title-map-data.js, made by tools/title-map.mjs. The route's west end is fitted to the shape of the bay, good to a few kilometres.
- Riding: `player.mount({name, step(dt,p), pose(), walk, eject()})`, `player.dismount(X,y,z)`; `ctx.ui.choose({title, options:[{label,sub,value,disabled}]})` → Promise(value|null); `ctx.ui.trip({title, detail, progress, actions:[{label,act}]} | null)`; `ctx.ui.toast(text)`.
- `chunks.extraGround.push((X,z,ymax)=>height|null)` and `extraSolid.push((X,y,z,r,h)=>bool)` for floors and walls that are not part of a bay.
- climate exposes `ctx.climate = { wind, gust, dust, readout() }` (may be missing: use `?.`).

## Rendering rules
- Use `M` from materials.js, or built-in lit materials customised through `patch()`; `shaderMaterial()` for fully custom shaders (call `lnHaze` yourself, output linear HDR radiance; there is no tone mapping in materials). Radiance scale: sunlit white is about 3, blue sky about .5-1, lamps 2-10.
- Never add lights to the scene (three DirectionalLights are the sun's cascades; fake lamps with emissive surfaces and `lnArt`). Never set `scene.background/environment`.
- Anything ShaderMaterial and shadow casting needs a customDepthMaterial or `cast:false`.
- Budgets for the whole scene at high quality: under about 3.5 M triangles and 900 draw calls. Merge static geometry per material; instance repeats; give each lod real savings (lod 2 around 10%, lod 3 under 300 triangles per module per bay). `buildVariant` should take under 40 ms at lod 0 on a laptop, since it runs during play.
- No per-frame allocation in hot paths, no console noise, no `Math.random` for geometry (use rng.js).
- Keep GLSL ES 3.00 valid for real GPUs too (no reliance on SwiftShader leniency); reversed depth is on when available.
- Write readable code: short header comment, names, no minifying. No model or tool names in comments.

## Checking your work
`node tools/shot.mjs out.png "cam=2100,302,34,-10,0&t=15.6&q=high&only=public" 960x540` (see the file header; pass a JSON of
several views to render them 3 at a time). `only=`/`skip=` isolate modules, so another engineer's half-finished file cannot
block you. `at=<place id>` starts on foot at a named place. `eval=` runs JS in the page (`LINE` is ctx). Write images
to a scratch folder outside the repository, LOOK at them with Read (combine with `python3 tools/sheet.py`), and
iterate until you would show it to an architect. Check from eye level first: what a person standing there would see. Check
day, dusk (t=17.8) and night (t=21), several bays, and frame edges. The machine has 4 cores shared by several people:
render only what you need, at 960x540 or less. Each command must finish within about a minute.

## Performance pass: height-aware detail
A bay is 500 m tall but a visitor sees fine detail on one or two levels. Split lod 0-1 geometry by level and give fine parts
`{ y0, y1, reach }` (see chunks.js): e.g. furniture, plants under 3 m, balcony rails, interior frames `reach: 60-110`;
tree crowns `reach: 200` with a cheap stand-in outside it. When a mesh hides, something simple must remain if it would be seen from another level.
Targets for the WHOLE scene at 1280x720, shadow passes included (`renderer.info.render.triangles`, printed by shot.mjs):
high 3.5 M triangles and 900 calls; medium 2.0 M and 600; low 0.8 M and 350, measured at places boulevard, floor, roof and quay.
Shares at high, all passes: buildings 1.0 M, public 0.6 M, greenery 1.0 M, marina 0.5 M (only near it), people 0.3 M, lifts and shuttles 0.2 M, exterior 0.2 M.
Shadow casters: only what matters. Small items cast no shadow beyond the first cascade's reach.

## THE TARGET MACHINE: a fanless laptop with a 10-core integrated GPU and 16 GB of shared memory
This replaces any "mid-range laptop" wording above. Screen 2880x1864 at 60 Hz. It runs MEDIUM by default (main.js detects it), about
1800x1165 drawn, with dynamic resolution (js/core/pace.js) down to 60 percent. Aim: 16 ms per frame at medium when cool, never above 22 ms
after ten minutes, because a fanless machine slows down. So MEDIUM is the tier that has to look good: judge fidelity at q=medium, and treat high as a photo mode.
Budgets for the WHOLE scene, all passes: medium 2.0 M triangles and 600 calls; page memory under about 2.5 GB, textures under 600 MB.
Spend on lighting, colour and silhouette before geometry. Avoid heavy per-pixel ray marching over large areas, stacked transparent foliage and extra full-screen passes.
Real timings come from `#speed-test` (js/bench.js), run on that machine. Until then no one may claim a frame rate.

## Stretches with a character of their own

`THEMES` in `js/layout.js` gives a stretch of bays its own block of variant numbers, so the massing, bridges, galleries, beds, lifts and
shuttle stops there are new designs without any further code; `themeOf(v)` and `themeAt(i)` tell a builder where it is. High Crags (bays 608
to 807, variants 12 to 23) is the first, Dune Plateau (bays 915 to 1129, variants 24 to 35) the second. What else makes it different, as the pattern for the next one:

- massing characters and material shares in `world/buildings-layout.js`, finishes by bay number in `buildings-material.js` and `public-materials.js`
- planting in `world/greenery.js`, the mix of named shops in `world/brand-plan.js`
- its own objects in `world/crags.js`, with where they stand in `crags-plan.js` (pure data, which the other builders read to keep clear)
- Ordinary shops one can enter (grocer, bakery, coffee, books, pharmacy, lobby): `world/street-looks.js` chooses layout and colours per shop front and holds the GLSL of the painted window, `street-rooms.js` furnishes the real room, `street-shops.js` builds it within 48 m and removes it beyond 64 m. Change a layout in both the GLSL and the room, or the shop will seem to change as one walks up. Another trade: add it to `TRADES`, `ORDER`, `PAINT`, the GLSL and the rooms. Layout and colours travel in the byte of the room's depth, which is always 11 m.
- Names on ordinary shops: `world/names.js` lists the forty (sign they suit, colours, room), `street-looks.js` `nameShops()` hands them out (none twice on a level of a bay), `name-signs.js` hangs the pictures, `street-rooms.js` `MARKS` adds what is theirs inside. Names with sign -1 wait for a room of their trade. The ten finance firms (sign -2) bring trade `bank` or `office`, the width of front they need (`size`) and how common they are (`per`); they take fronts of shops that are only painted.
- Dune Plateau: `world/dunes.js` (carved walls, sails, wind towers, pierced screens, gates) and `dunes-plan.js`. Its carved walls are `outcropsOf()` entries
  with `wave: true`, so everything that keeps clear of granite keeps clear of them; its cells carry `soft: true`, which gives them broad shallow relief
- bays outside a theme must come out exactly as before: the order of designs there is not touched

Between km 10 and 79 four regions follow one another: `frames` (bays 72 to 189, variants 78 to 89), `tide` (190 to 307, 90 to 101), `folds` (308 to
457, 102 to 113) and `glass` (458 to 565, 114 to 125). On the map they are The Long Frames, The Tidewater, Red Foothills and the first part of the Wadi Ranges.

- `beat` in `THEMES`: the first 3 designs of each are loud and stand at every shuttle stop, the next 5 normal, the last 4 calm. None returns within four bays. The first bay of every
  region is loud, so that one sees the change.
- `characterOf(v, side, half)` in `buildings-layout.js` gives the massing character. A loud design always keeps the character of its region, the
  others with chance .84 (.62 in the rest of the city). In `folds` the north wall is metal and the south wall fluted in nearly every design; two change sides at the lift core and one is turned round.
- `LANDMARKS` in `layout.js` lists seven places inside these regions with designs of their own (variants 126 to 143). They are ordinary bays of
  their region until somebody builds them; then set `clear: true`, and strips, works, nomads, shops and the open-air
  schools keep off their levels (`landmarkTakes`).
- `regionOf(v)` counts a landmark as its region: use it for finishes, planting, shops and clothes. `themeOf(v)` gives the landmark itself.

The look of the four regions:

- `lnRegion(X)` in `core/shared.js` gives the region (1 to 4, 0 elsewhere) to any shader; `lnRegionAir(X)` the tint of the haze and the strength of the floor mist, and exactly 1 outside.
- `world/region-looks.js` holds one table of six finishes per region and the patterns (board marks, tide band, rust by bay, folded plates, flutes, panes, winter gardens). `buildings-material.js` only branches into it.
- `public-materials.js`: `TONES` for paving, decks, inlay and gravel, `pbKit` for railings, kerbs and girders. `materials.js` (bronze, timber) and `systems/lifts-kit.js` (guideway, shafts) tint the same way.
- `greenery.js`: `WAYS` has the leaf tint and the share of white shrubs, `TURN` the autumn colours by place, `strips()` the ivy on the fluted walls of `folds`.
- `frames`: `trays()` lays rows 7, 10.5 or 14 m high with one or two drawers a half, and `drawer()` builds each with one lip and a dark slot behind. Do not cut the lips up with small relief: `FLAT` in `buildings-relief.js` keeps it off.
- `folds`: `skinOf()` is one folded skin over a whole half, hung in front of plain cells (`plain: true`) set back at `SKIN_BACK`. Its ridge runs on from bay to bay. Whatever is fixed to a wall must leave plain cells alone, as `wallsOf()` does, or it hangs behind the metal.
- `glass`: `winterGarden()` puts a floor edge at every 14 m of world height and the shader stands its trees on the same heights. Change both or neither. Green copper belongs to `tide`, not here.
- `tide`: the stream is 1.3 m wider at each side, its banks flatter, with sand, sedge and wet stones; fewer trees, more reeds.
- `systems/lifts-fronts.js` gives the lift shafts a front per region: hoops, pillars, prows, black glass.
- `world/region-gates.js` has the named beams where each region begins, and at km 10 seven hollow beams right across the canyon.
- Night: warm strips in the slots of `frames`, lit pillar feet in `tide`, long low lines in the folds, lit trees behind the glass. Rooms are dimmer than in the ordinary city, so that these carry.
- Planting at the railings comes from `greenery.js` here, not from the hanging cards of `public-edges.js` (`leafy`). Red maples stay few: at the heads of some garden bridges, now and then on the floor. The crimson belongs to `frames`.
- Paving and boards on level 4 are darker than elsewhere and mirror less, because the sun through the open roof bleaches them.
- Large screens are rare in `frames` on purpose (about .6 a bay against 1.1 in the ordinary city): most of it is homes, and `mediaOf()` keeps screens off homes away from the stations.
- In code passed to `surface()` the name `rg` is taken (roughness): call the region `way` there, or the shader does not compile.

Rock counts are kept down on purpose: at medium quality an outcrop is a 1.5 m grid near the visitor. `tools/public-walk.mjs --with=buildings,crags` covers the new designs.

## The Seat: the government quarter (bays 566 to 581, level 2)

`js/world/seat-plan.js` holds one row per house: name in two languages, colours, the rows of openings, the crown, what stands at
the foot, and the rooms behind its two doors. `js/world/seat.js` builds the fronts. The rooms are layouts 3 to 8 of the trade
`office` in `street-rooms.js` (service hall, majlis, chamber, operations, prayer hall, court). `THEMES` in `js/layout.js` gives each
of these bays a design of its own (`each: true`), 36 to 51; the square is the two plaza bridges of designs 43 and 44 meeting.
Sourced from how Saudi cities are run: a governor under the emirate and the Interior Ministry, a council with ten residents, a
municipality on its own track, courts and the Friday mosque beside the ruler's seat, and authorities set up for single cities or
zones. Invented: the split of offices between houses, the zone authority's remit here, the operations centre and the reserve. No
state emblem or real person appears; the golden line on green is made up.

## People one can talk to
Yousef, a protocol officer (invented), stands before the east half of the Governor's House: bay 573 north, level 2, x 46.75,
z -39.7; view `seat-officer`. A second person is data only: an entry in `HOSTS` (js/world/host-plan.js: place, files, where he
looks, where he points, `eye` height in metres, `sex` of the voice, `guard` strips where nobody strolls), a table in js/world/host-talk.js (its head explains the fields) and two figure files with the
bones and the face shapes of `assets/people/Yousef.glb` and `Yousef_far.glb`; of the meshes only `host_head` and `host_body` must be there. No file may serve two entries: its scene is taken apart.
- Distances: loaded and drawn within 120 m (released beyond 170), near figure fetched at 45, shown from 7 (back at 7.8), eyes
  and head follow within about 6, greeting at 4.4, talk offered at 2.9, ended at 4.8.
- Cost: 1 draw call far, 3 and a shadow near, 4 during the .4 s in which the two change places (one dither pattern, each pixel
  belongs to one of them). Nothing beyond 120 m. The far mesh casts the shadow of the near one.
  One more call within 40 m: the dark patch under his feet (`shadeUnder` in host.js).
- A file that does not arrive is asked for again after 3, 6, 12 ... 40 seconds while the visitor is near.
- The words run on a clock of their own; the mouth follows the text. Speech uses `speechSynthesis` only with voices that are on the machine
  (`localService`), is off until the switch in the panel is set (`settings.voice`) and follows the volume; without such a voice there is no switch.
- Remembered in `localStorage` as `line-host-<id>`: has been met, is known by name, the answer to his question, when the last talk ended
  (within 20 minutes he says `still`, after that what belongs to the answer).
- The crowd: `people.posts` lets walkers pass a standing person on the open side (wider during a talk), `keepOut` keeps new ones away.
- Keys during a talk: 1 to 9, arrows and Enter or E, Esc; V for the voice; gamepad: D-pad, A, B, X for the voice. Tab reaches every button. One person talks at a time. Any sheet, photo mode or journey ends it.
- The lines must stay true to the city: if the houses or rooms of The Seat change, read host-talk.js again.

## Midway Park: the central park (bays 582 to 607, level 4)

`js/world/midway-plan.js` is the whole shape in numbers: the height of the ground, water, paths, paving, and every plant. One
function, `spot(s, z)`, feeds the drawn ground, the floor under the visitor and the planting, so they cannot disagree.
`js/world/midway.js` draws ground, water and buildings; `greenery.js` draws the plants with its own distances and pictures.
`cutFor` in `js/layout.js` takes the city away above 384 m in these bays, and keeps the shuttle, the lift doors and the trees.
The ground between |z| 24 and 46 stays level at 400 m, because the crowd, the shuttle and the lifts stand on it. `lnPark` in
`js/core/shared.js` tells the light there is nothing but glass walls around. After Central Park (mall, terrace, lake, bowed bridge,
great lawn, wild woods) and Ueno Park (cherry walk, lotus pond with a pavilion); nothing is a copy, and the name is invented.
