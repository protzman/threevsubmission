# Design Document

> **Basemap note:** The app defaults to the free Carto Dark Matter style (`basemaps.cartocdn.com`). No API key is required, but it is rate-limited and not suitable for production. Replace `BASE_MAP_STYLE` in `src/components/MapViewer.tsx` with a MapTiler or Mapbox URL before deploying.

---

## Coordinate Systems

Detections are stored as GeoJSON polygons in WGS84 (standard latitude/longitude). The map and overlay both use Web Mercator projection, which is the standard for web tile maps. Web Mercator maps longitude linearly to X and latitude logarithmically to Y, flattening the globe into a square.

Both MapLibre GL and Deck.gl speak Web Mercator natively. The `GeoJsonLayer` reprojects WGS84 coordinates to screen pixels automatically using the current viewport matrix. Because both libraries share the same WebGL context via Deck.gl's `MapboxOverlay` adapter, they always use the same camera, so detections and the tile layer can never drift out of alignment.

---

## Zoom Logic

Web map zoom levels are logarithmic: each integer step doubles the scale (`scale = 2^z`). Zoom 0 shows the whole world, zoom 10 shows a city, zoom 15 shows a few city blocks, zoom 20 shows individual buildings.

The app clamps zoom to `minZoom: 2` and `maxZoom: 20`, which corresponds to roughly the 10%-800% scale range in the requirements.

**Box and label scaling** use `sizeUnits: "meters"` so features grow and shrink naturally with zoom like real objects. Pixel clamps keep them usable at extremes:

- Box stroke: `lineWidthMinPixels: 1`, `lineWidthMaxPixels: 2`
- Label text: `sizeMinPixels: 0`, `sizeMaxPixels: 14`

**Label culling** uses `Math.floor(viewState.zoom)` to step at whole zoom boundaries:

- Zoom <= 14: show priority 4-5 only
- Zoom <= 15: show priority 3-5 only
- Zoom 16+: show all labels

Returning `""` from `getText` suppresses a label without submitting any geometry to the GPU.

---

## Performance

**Web Worker:** The detections JSON (several MB at 25k features) is fetched, parsed, and indexed entirely off the main thread. The UI stays at 60fps during load.

**R-tree spatial index (RBush):** All features are bulk-loaded into an R-tree in the worker at startup. On every `onMoveEnd`, the viewport bounding box is sent to the worker, which runs a single `spatialIndex.search()` call. The R-tree skips branches that don't overlap the query rectangle, so viewport queries are fast regardless of total feature count. Only visible features are ever sent to Deck.gl.

**Memoized layers:** The `layers` array is wrapped in `useMemo([filteredFeatures, handleLayerClick, zoomLevel])`. Without this, `onMove` at 60fps would create two new Deck.gl layer instances per frame even when nothing changed.

**Debounced search:** The text search filter waits 200ms after the last keystroke before re-filtering, avoiding a full pass over all features on every keypress.

**Pre-cached timestamps:** A `featureTimestamps` Map is built once per features update. The time filter does an O(1) map lookup instead of calling `new Date()` inside the filter loop.

**Virtualized list:** `@tanstack/react-virtual` keeps ~15 DOM nodes in the sidebar list at all times regardless of how many features are loaded.

---

## Scaling to 100,000+ Detections

The current approach loads everything as a single static JSON file. At 100k+ features this breaks down: parse time, memory, and `postMessage` clone cost all grow linearly.

**Server-side tiling (MVT):** Move detections into PostGIS and serve them as Mapbox Vector Tiles. The client requests only the tiles for the current viewport and zoom level. The server handles the spatial query (`ST_Intersects`). The client never holds more than the current viewport in memory.

**Clustering at low zoom:** Below zoom ~12, individual boxes are sub-pixel. Replace them with a `HexagonLayer` or `ScreenGridLayer` showing aggregate counts per grid cell. Switch to individual boxes only when zoomed in close enough for them to be meaningful.

**Binary encoding:** Replace JSON with FlatGeobuf -- same data at 60-70% smaller size, zero-copy parse, and supports random-access reads by bounding box without loading the entire file.

**Request cancellation:** Each viewport fetch is tied to an `AbortController`. When the user pans away before a request finishes, it is cancelled immediately rather than returning stale data.
