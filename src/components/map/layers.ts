import { GeoJsonLayer, TextLayer } from "@deck.gl/layers";
import type { DetectionsFeature } from "@/types/detections";
import { priorityToRGB } from "./utils";

/**
 * Factory that constructs the two Deck.gl rendering layers used to visualise
 * detection features: a polygon outline layer (GeoJsonLayer) and a
 * priority-aware label layer (TextLayer).
 *
 * Separating construction from the React component keeps the hook dependency
 * array clean and makes the layer config independently testable.
 *
 * @param filteredFeatures - Viewport-visible features after all sidebar filters
 * @param handleLayerClick - Click handler forwarded to the GeoJsonLayer
 * @param zoomLevel - Integer-floored viewport zoom used for text visibility thresholds
 * @returns Tuple of [GeoJsonLayer, TextLayer] ready to pass to DeckGLOverlay
 */
export function createDetectionLayers(
	filteredFeatures: DetectionsFeature[],
	handleLayerClick: (info: { object?: unknown }) => void,
	zoomLevel: number,
): [GeoJsonLayer, TextLayer] {
	const geoJsonLayer = new GeoJsonLayer({
		id: "detections-layer",
		data: filteredFeatures as unknown as string,
		pickable: true,
		stroked: true,
		filled: true,
		extruded: false,
		lineWidthUnits: "meters",
		lineWidthMinPixels: 1,
		lineWidthMaxPixels: 2,
		getFillColor: (d: unknown) => {
			const feat = d as DetectionsFeature;
			const rgb = priorityToRGB(feat.properties?.priority || 1);
			return [...rgb, 0] as [number, number, number, number];
		},
		getLineColor: (d: unknown) => {
			const feat = d as DetectionsFeature;
			return priorityToRGB(feat.properties?.priority || 1);
		},
		getLineWidth: 4,
		onClick: handleLayerClick,
	});

	const textLayer = new TextLayer({
		id: "detections-text-layer",
		data: filteredFeatures as unknown as string,
		getPosition: (d: unknown) => {
			const feat = d as DetectionsFeature;
			// Box coordinates: [[ [lon-dx, lat-dy], [lon+dx, lat-dy], [lon+dx, lat+dy], ... ]]
			// Index 2 is the top-right corner used to anchor the label
			if (feat.geometry.type === "Polygon") {
				const coords = feat.geometry.coordinates[0] as number[][];
				return coords[2] as [number, number];
			}
			if (feat.geometry.type === "Point") {
				return feat.geometry.coordinates as [number, number];
			}
			return [0, 0];
		},
		getText: (d: unknown) => {
			const feat = d as DetectionsFeature;
			const priority = feat.properties?.priority || 1;
			// Progressively reveal labels as the user zooms in
			if (zoomLevel <= 14 && priority < 4) return "";
			if (zoomLevel <= 15 && priority < 3) return "";
			const title = feat.properties?.title || "";
			return title.replace("Detection #", "#");
		},
		updateTriggers: {
			getText: [zoomLevel],
		},
		getSize: 25,
		getColor: (d: unknown) => {
			const feat = d as DetectionsFeature;
			return priorityToRGB(feat.properties?.priority || 1);
		},
		fontFamily: "Geist Mono Variable, monospace",
		sizeScale: 1,
		sizeUnits: "meters",
		sizeMinPixels: 0,
		sizeMaxPixels: 14,
		getTextAnchor: "end",
		getAlignmentBaseline: "bottom",
		pixelOffset: [0, -4],
	});

	return [geoJsonLayer, textLayer];
}
