import type { DetectionsFeature } from "@/types/detections";

/** All active filter parameters consumed by applyDetectionFilters. */
export interface FilterParams {
	/** Priority levels that should be included in results (1-5). */
	visibleSeverities: number[];
	/** Confidence percentage range [min, max] where 0-100. */
	confidenceRange: [number, number];
	/** Unix ms timestamp range [start, end], or null to skip time filtering. */
	timeFilter: [number, number] | null;
	/** Debounced free-text search string matched against title and description. */
	debouncedSearch: string;
	/** Pre-parsed timestamp map keyed by feature ID for O(1) time lookups. */
	featureTimestamps: Map<string | number, number>;
}

/**
 * Filters and sorts an array of detection features according to the active
 * sidebar filter state. Pure function with no side effects — safe to call
 * in useMemo or unit tests without any React context.
 *
 * @param features - The full unfiltered feature array from the spatial worker
 * @param params - All active filter parameters
 * @returns A new array of features that pass all filters, sorted ascending
 *   by feature ID for stable list rendering
 */
export function applyDetectionFilters(
	features: DetectionsFeature[],
	params: FilterParams,
): DetectionsFeature[] {
	const result = features.filter((f) => {
		if (!params.visibleSeverities.includes(f.properties?.priority || 1))
			return false;

		const conf = (f.properties?.confidence || 0) * 100;
		if (conf < params.confidenceRange[0] || conf > params.confidenceRange[1])
			return false;

		if (params.timeFilter && f.properties?.id != null) {
			const t = params.featureTimestamps.get(f.properties.id) ?? 0;
			if (t < params.timeFilter[0] || t > params.timeFilter[1]) return false;
		}

		if (params.debouncedSearch) {
			const q = params.debouncedSearch.toLowerCase();
			const title = (f.properties?.title || "").toLowerCase();
			const desc = (f.properties?.description || "").toLowerCase();
			if (!title.includes(q) && !desc.includes(q)) return false;
		}

		return true;
	});

	// Plain string comparison is significantly faster than localeCompare for UUIDs
	return result.sort((a, b) => {
		const idA = String(a.properties?.id || "");
		const idB = String(b.properties?.id || "");
		return idA < idB ? -1 : idA > idB ? 1 : 0;
	});
}
