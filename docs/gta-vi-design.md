# GTA VI-inspired world — design and implementation brief

This fork adds a separate `GTA_VI` world. Existing worlds, especially `VICE_COAST`, remain unchanged.

## Reference direction

Overworld is the visual moodboard for the complete experience, not only the map palette: pause map, driving minimap, labels, typography, controls, panels, icons, route treatment and Android Auto surfaces should read as one coherent system. Use the user's supplied minimap references and gameplay video as additional visual evidence; do not ask for more uploads.

Create original artwork and UI assets. Reproduce the visual language, not Rockstar logos, proprietary artwork, or trademarked map assets.

## Cartography

### Day / pause map
- Muted cool-grey land and pale lilac-grey streets.
- Blue-steel building extrusions with restrained soft shadow.
- Cyan water, deepening offshore where the available style data supports it.
- Dark green parks and woodland.
- Preserve real OSM geometry, labels, GPS position and route data.
- Keep road hierarchy legible; use a subdued khaki/grey treatment for major roads.

### Driving minimap
- Close, strongly tilted navigation camera, with heading-following behavior.
- Real 3D building extrusions, not a 2D map merely rotated or skewed.
- Keep overpasses visually distinct where the vector source exposes bridge/brunnel metadata.
- Pink route with casing and a forward fade/gradient where the renderer can support it.
- Keep the vehicle/player marker central and legible; minimap framing must not compromise turn visibility.

### Night
- Deep teal terrain, indigo water, slate buildings and subdued road surfaces.
- Preserve route and navigation contrast; avoid simply applying a generic dark overlay.

## Interface system

- Typography: Inter for functional text and Barlow Condensed for condensed headings/readouts. Use redistributable font files already present in the repository where possible; do not add commercial fonts.
- Surfaces: brushed-silver / cool graphite panels with restrained violet accents.
- Controls: circular primary map controls, consistent with the Overworld reference; clear touch targets and accessible labels remain mandatory.
- Search, nearby, saved, settings, route preview and map controls must share the same visual grammar.
- Navigation cards and turn indicators use the same silver/graphite/violet/pink tokens, including Android Auto where supported.
- Controls should be transient over the map where the existing interaction model allows it.

## Engineering boundaries

- Implement as a new world and new day/night style assets; do not mutate `vice_coast.json` or existing world styles.
- Keep the existing MapLibre vector source and real geographic data. No fabricated city geometry or simulated navigation values.
- Use existing building extrusion and bridge metadata support; verify actual source-layer/property names before relying on them.
- Audit every exhaustive `World` mapping (palette, map art, typography, atlas dispatch, search/inspiration, resources and tests) before adding the enum value.
- Add regression coverage for world registration, style resolution, camera tilt and HUD palette.
- Build and run the repository's existing tests/lint before calling a milestone complete.

## Android Auto release constraint

A locally sideloaded APK may work on the phone but is not, by itself, proof that Android Auto will expose the app on a real head unit. Verify the project's current trusted-distribution requirements before promising in-car availability. The implementation and local/DHU testing should remain useful without any paid service or account; do not introduce paid APIs, subscriptions or developer fees.

## Delivery sequence

1. Add the isolated world model, day/night cartography and visual tokens.
2. Add the phone pause-map and driving HUD composition.
3. Wire Android Auto cards and controls to the same world tokens.
4. Add tests, build verification and a free distribution feasibility check.

## Implementation status — first milestone

- Registered `GTA_VI` as a separate world with a Miami preview location, Leonida wording, route color, HUD palette, condensed title type and sans-serif reading type.
- Added separate MapLibre day/night styles with a dedicated motorway treatment and a 3D building extrusion layer using OpenMapTiles `render_height` / `render_min_height` attributes.
- Added the original world emblem and a simple original Leonida skyline illustration.
- Wired the world into the map-key vocabulary, spoken guidance, world picker artwork and search aliases.
- Added the new style to the repository's style-count validation (39 day styles).

Original runtime artwork pass:
- GTA VI no longer loads the copied Vice Coast map-material, destination-marker, or POI-atlas PNGs. Those six placeholder files have been removed from the GTA VI asset paths.
- The GTA VI map material is now generated locally as a subtle cool-silver daytime / deep-teal nighttime grain tile; no downloaded or proprietary texture is used.
- The player marker is an original silver directional wedge with violet detailing. Destination markers use a separate plum/pink ring treatment with day/night contrast.
- POI icons are drawn as original silver/graphite circular glyphs with violet accents. GTA VI bypasses the shared POI atlas, so the Vice Coast icon sheet cannot leak into this world.
- The original skyline artwork is now used by both the world picker preview and the first-run artwork gallery; the GTA VI picker no longer points at the Vice Coast preview raster.

These graphics are authored in the app's Android Canvas renderer, keeping them crisp at device density and avoiding extra binary asset dependencies. Visual validation on an Android device is still required.

Validation completed so far: both style JSON files parse; day/night layer structure matches; layer IDs are unique; all layer source references resolve; the 3D extrusion and motorway layers are present. GTA VI material, POI, player and destination artwork is now generated by the app at runtime rather than loaded from copied PNG placeholders. GitHub Actions has not produced a workflow run for this fork branch, so Android compilation and the full test suite are not yet verified.


## Implementation status — driving camera pass

- Added an explicit GTA VI cartography profile: close-in zoom, silver player-marker treatment and a 52° tilted overview when the 3D toggle is enabled.
- GTA VI driving navigation now requests a 60° pitch, the maximum supported by the current MapLibre Native Android API. Other worlds retain the existing 55° driving pitch.
- The navigation pitch clamp now permits the GTA VI-specific value without changing the default pitch used by other worlds.
- Added regression assertions for the GTA VI overview and driving angles, including the MapLibre 60° ceiling.

This is a camera-policy pass, not yet the complete Overworld driving minimap. Building/bridge rendering, route fade, and the final world-specific marker/POI textures still need visual validation on-device. The repository test suite and Android build have not yet been run in this environment.


## GPS route styling pass

- GTA VI now uses a dedicated plum casing around the pink route, with separate day/night casing tones for contrast against the silver/cyan map.
- During GTA VI navigation only, the GPS route and its casing receive a small width boost at every zoom level. The boost is applied both when the style is created and when navigation/world state changes, so switching worlds or entering/exiting guidance cannot leave stale widths behind.
- Existing route geometry, snapping, alternatives and bridge/building layer ordering remain unchanged. GTA VI guidance now uses two dedicated solid-line gradient layers backed by `line-progress`: a plum casing and a pink core both fade from transparent beneath the player marker into their full colors ahead. The route GeoJSON source enables `lineMetrics`; day/night gradients use separate tones. Separate layers avoid MapLibre's incompatibility between `line-gradient` and `line-dasharray`, while the existing dashed/solid route layers remain available to every other world. Runtime visual validation is still required.

## Building depth and bridge deck pass

- Both GTA VI day/night styles now draw a restrained, offset building-footprint shadow beneath the building fills. The shadow is derived from the same OpenMapTiles building polygons and only appears at close zoom, so it does not fabricate geometry or obscure the street network.
- Building extrusion colour now varies with `render_height`: shorter blocks stay lighter, while taller structures move toward a deeper steel/slate tone. Existing `render_height` and `render_min_height` values still determine the actual 3D geometry; vertical wall shading remains enabled.
- Bridge-tagged transportation features now receive a separate dark outer deck edge and a lighter inner deck surface, drawn after ordinary road layers and motorway shoulders. The bridge filter continues to use the verified `transportation` source layer and `brunnel=bridge` metadata, so non-bridge roads are unaffected.
- Day and night variants use the same layer order and filters, with independent palette values. The native MapLibre Android dependency is `org.maplibre.gl:android-sdk-opengl:13.7.1`; extrusion height/base and vertical-gradient properties are supported by the MapLibre Native Android style API. No unsupported ambient-occlusion property was added.
- These are vector-style improvements, not a claim of physically accurate cast shadows or a full 3D bridge model. The shadow is a subtle translated footprint, and the deck is a layered line treatment. Rendering still needs on-device visual verification; Android compilation and tests remain unverified.

## GTA VI driving minimap camera pass

- GTA VI now has its own speed-to-zoom curve: the camera starts at zoom 18.7 while stopped and eases back to 17.3 at 30 m/s, instead of sharing the generic 18.5-to-16.2 curve. This keeps the close road/building context larger at speed without freezing the camera at one zoom.
- Other worlds keep the existing generic curve unchanged. Heading-follow, smoothed position frames, maneuver-aware framing, turn yaw, and the 60° GTA VI pitch are preserved.
- GTA VI uses a slightly higher maneuver zoom floor (15.0 vs 14.5) so the camera does not pull quite as far back for distant turns. The existing turn geometry can still request a wider view when required.
- Added a policy regression test for stopped and fast GTA VI driving poses and their unchanged 60° pitch. Runtime appearance and motion still require an Android device; no build or test run is claimed.


## GTA VI cornering anticipation pass

- The GTA VI follow camera now eases its look-ahead yaw with a smoothstep curve. The camera begins and ends the anticipation with zero blend slope, reducing the impression of a sudden steering snap as the maneuver enters or leaves the framing window.
- GTA VI caps this anticipatory yaw at 65° and spreads the blend over 1.35 zoom levels. The generic worlds retain their existing linear blend, 90° cap and one-level range.
- This only changes the camera's preview orientation toward the next actionable route maneuver; it does not alter GPS heading, route geometry, turn instructions, vehicle position or the camera's 60° pitch.
- Added a policy test that checks the eased GTA VI response and confirms the generic linear response remains 45° for the same sample.
- The change is source-level only until Android runtime testing confirms that the camera feels natural through real intersections and closely spaced turns. No build or test execution is claimed.


## GTA VI road-ahead framing

- The GTA VI navigation camera now uses 50% top padding (vehicle anchor at approximately 75% of the map viewport) instead of the shared 46% (approximately 73%). This keeps the vehicle lower and allocates a little more of the visible map to the road ahead.
- The same world-specific padding fraction is passed into turn-distance projection, so maneuver zoom calculations use the actual vehicle anchor rather than the generic world's geometry.
- All navigation camera padding call sites pass the active world; other worlds retain the existing 46% framing.
- The GTA VI-specific eased turn-yaw profile is explicitly selected by navigationCameraPose; other worlds continue using the original 90-degree linear profile.
- Added a test for the world-specific framing fraction. Android visual validation remains outstanding.
