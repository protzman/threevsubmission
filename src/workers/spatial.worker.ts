import RBush from "rbush";
import { getBounds } from "@/lib/geo";
import type { DetectionsFeature, DetectionsGeoJSON } from "@/types/detections";

/** Internal R-tree item pairing a feature with its pre-computed bounding box. */
interface RBushItem {
	minX: number;
	minY: number;
	maxX: number;
	maxY: number;
	feature: DetectionsFeature;
}

let spatialIndex = new RBush<RBushItem>();
let isReady = false;

/**
 * Web Worker message handler for the two-phase spatial data protocol.
 *
 * - INIT: fetches and parses detections.json, builds the RBush index, replies INIT_SUCCESS or INIT_ERROR.
 * - QUERY: searches the index with a viewport bounding box, replies QUERY_RESULT with matching features.
 *
 * @param e - MessageEvent carrying { type, payload } from the main thread
 */
self.onmessage = async (e: MessageEvent) => {
	const { type, payload } = e.data;

	if (type === "INIT") {
		try {
			const { url } = payload;
			const response = await fetch(url);
			const geojson = (await response.json()) as DetectionsGeoJSON;

			const items: RBushItem[] = geojson.features.map((f) => ({
				...getBounds(f),
				feature: f,
			}));

			spatialIndex = new RBush<RBushItem>();
			spatialIndex.load(items);
			isReady = true;

			self.postMessage({ type: "INIT_SUCCESS", count: items.length });
		} catch (error: unknown) {
			console.error("Worker INIT error:", error);
			self.postMessage({ type: "INIT_ERROR", error: (error as Error).message });
		}
	}

	if (type === "QUERY") {
		if (!isReady) {
			self.postMessage({ type: "QUERY_RESULT", features: [] });
			return;
		}

		const { minX, minY, maxX, maxY } = payload.bounds;
		const results = spatialIndex.search({ minX, minY, maxX, maxY });

		self.postMessage({
			type: "QUERY_RESULT",
			features: results.map((r) => r.feature),
		});
	}
};
