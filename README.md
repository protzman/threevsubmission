# Geospatial Detection Viewer

A high-performance React app that renders 10,000+ computer vision detection bounding boxes over a live tile-based map, with spatial filtering, viewport culling, and real-time filters.

---

## Setup

```bash
npm install
```

### Generate detection data

```bash
# Default is 10,000 detections
npm run generate

# Specify a count
npm run generate -25000
```

Fetches real San Francisco Bay Area land boundaries from OpenStreetMap and generates random detection polygons within them. Output goes to `public/detections.json`.

### Basemap

The app uses the free [Carto Dark Matter](https://carto.com/basemaps/) style by default (`basemaps.cartocdn.com`). It requires no API key but is rate-limited and not production-ready. Replace `BASE_MAP_STYLE` in `src/components/MapViewer.tsx` with a MapTiler or Mapbox style URL before deploying.

### Run

```bash
npm run dev
```

### Build

```bash
npm run build
```

---

## Tech Stack

| Layer | Library |
|---|---|
| Map base | MapLibre GL + React-Map-GL |
| Detection overlays | Deck.gl (GeoJsonLayer, TextLayer) |
| Spatial indexing | RBush (R-tree) |
| Data processing | Web Worker |
| UI components | Shadcn/UI + Tailwind v4 |
| Virtual list | @tanstack/react-virtual |
| Mock data | Faker.js + Turf.js |
| Language | TypeScript (strict) |
| Linting/formatting | Biome |

---

## Architecture

### How it works

1. On load, a Web Worker fetches `detections.json`, parses it, and loads all features into an RBush R-tree spatial index.
2. When the map finishes moving (`onMoveEnd`), the current viewport bounds are sent to the worker.
3. The worker runs a bounding box query against the R-tree and returns only features that intersect the viewport.
4. The main thread passes those features to Deck.gl's `GeoJsonLayer` and `TextLayer`, which render them over the MapLibre base map in a single WebGL draw call.
5. The sidebar filters (`filteredFeatures` memo) apply priority, confidence, time, and text search on top of the viewport results.

### Key decisions

**Web Worker + RBush:** Keeps JSON parsing and spatial queries off the main thread entirely. The R-tree makes viewport queries fast regardless of total feature count.

**Deck.gl over MapLibre:** Deck.gl handles tens of thousands of features in WebGL efficiently. MapLibre alone is not designed for this volume of dynamic overlay geometry.

**Memoized layers:** The `layers` array is wrapped in `useMemo` keyed on `[filteredFeatures, handleLayerClick, zoomLevel]`. Without this, two new layer instances would be created on every `onMove` event (60fps during panning).

**Meter-based sizing with pixel clamps:** Detection boxes and labels are sized in real-world meters so they scale naturally with zoom. `lineWidthMinPixels`/`lineWidthMaxPixels` and `sizeMinPixels`/`sizeMaxPixels` ensure they stay visible and readable across the full zoom range.

**Label culling by zoom + priority:** `getText` returns `""` to suppress labels at low zoom except for high-priority detections, keeping the map readable at any zoom level.

**Virtualized list:** The sidebar list uses `@tanstack/react-virtual` so only ~15 DOM nodes exist at a time regardless of how many features are loaded.

---

## Requirements Coverage

#### Core
- Pan and zoom centered on cursor (10%-800% clamp) -- MapLibre GL native, `minZoom: 2` / `maxZoom: 20`
- Tile-based map base layer -- MapLibre GL with MapTiler/OpenStreetMap vector tiles
- 10,000+ detection bounding boxes -- GeoJsonLayer via Deck.gl (tested at 25,000)
- Boxes and labels scale with zoom -- meter-based sizing with min/max pixel clamps
- Label visibility adapts by zoom and priority -- `getText` returns `""` based on zoom threshold + priority level
- Map and detections stay aligned -- shared WebGL context via `MapboxOverlay` adapter

#### Advanced
- Viewport-based rendering -- features outside the current map bounds are never passed to Deck.gl
- Spatial filtering (R-tree) -- RBush index in the Web Worker, queried on every `onMoveEnd`
- Interaction workflows -- click-to-select with metadata panel AND confidence/priority/time filter sliders
- Zoom level display and controls -- live zoom readout, +/- buttons, and home reset in bottom-right
- Performance optimizations -- Web Worker, memoized layers, debounced search, pre-cached timestamps, virtualized list

#### Optional Geospatial
- Tile-based map layer -- live OpenStreetMap data via MapTiler
- Lat/lng to screen space -- automatic via Deck.gl's Web Mercator projection
- Zoom level to scale explanation -- see `design.md`
- Scaling to 100,000+ detections -- see `design.md`
