import { useCallback, useMemo, useState } from "react";
import type { DetectionsFeature } from "@/types/detections";

/** Viewport bounding box in WGS-84 degrees. */
export interface ViewportBounds {
	minX: number;
	minY: number;
	maxX: number;
	maxY: number;
}

/** State and controls returned by useMapWorker. */
export interface MapWorkerState {
	/** Features returned by the most recent spatial QUERY response. */
	features: DetectionsFeature[];
	/** True until the first QUERY_RESULT message is received. */
	isLoading: boolean;
	/** True if the worker reports an INIT_ERROR. */
	hasError: boolean;
	/** Total number of features indexed, set on INIT_SUCCESS. */
	totalFeaturesCount: number | null;
	/** Posts a QUERY to the worker for the given viewport bounds. */
	queryViewport: (bounds: ViewportBounds) => void;
}

/**
 * Initialises the spatial Web Worker, wires its INIT/QUERY message protocol,
 * and exposes reactive state derived from worker messages.
 *
 * The worker is created once via useMemo and immediately receives an INIT
 * message pointing at /detections.json. After indexing it responds with
 * INIT_SUCCESS. The first real QUERY is fired by the map's onLoad handler
 * using the actual initial viewport bounds.
 *
 * @returns Reactive state driven by worker messages and a queryViewport callback
 */
export function useMapWorker(): MapWorkerState {
	const [features, setFeatures] = useState<DetectionsFeature[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [hasError, setHasError] = useState(false);
	const [totalFeaturesCount, setTotalFeaturesCount] = useState<number | null>(
		null,
	);

	const worker = useMemo(() => {
		const w = new Worker(
			new URL("../workers/spatial.worker.ts", import.meta.url),
			{ type: "module" },
		);

		w.onmessage = (e) => {
			const { type, features: newFeatures, count, error } = e.data;
			if (type === "INIT_SUCCESS") {
				setTotalFeaturesCount(count);
			} else if (type === "QUERY_RESULT") {
				setFeatures(newFeatures);
				setIsLoading(false);
			} else if (type === "INIT_ERROR") {
				console.error("Worker failed to init:", error);
				setIsLoading(false);
				setHasError(true);
			}
		};

		w.postMessage({ type: "INIT", payload: { url: "/detections.json" } });
		return w;
	}, []);

	const queryViewport = useCallback(
		(bounds: ViewportBounds) => {
			worker.postMessage({ type: "QUERY", payload: { bounds } });
		},
		[worker],
	);

	return { features, isLoading, hasError, totalFeaturesCount, queryViewport };
}
