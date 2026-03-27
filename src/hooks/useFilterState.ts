import {
	type Dispatch,
	type SetStateAction,
	useCallback,
	useEffect,
	useMemo,
	useState,
} from "react";
import { applyDetectionFilters } from "@/lib/filters";
import type { DetectionsFeature } from "@/types/detections";

/** All filter state values and setters returned by useFilterState. */
export interface FilterState {
	/** Raw value bound to the search input. */
	searchQuery: string;
	setSearchQuery: Dispatch<SetStateAction<string>>;
	/** Priority levels visible on the map (1-5). */
	visibleSeverities: number[];
	setVisibleSeverities: Dispatch<SetStateAction<number[]>>;
	/** Confidence percentage range [min, max] where 0-100. */
	confidenceRange: [number, number];
	setConfidenceRange: Dispatch<SetStateAction<[number, number]>>;
	/** Full timestamp range derived from the loaded dataset, or null before load. */
	timeRange: [number, number] | null;
	/** Active time filter window, or null before load. */
	timeFilter: [number, number] | null;
	setTimeFilter: Dispatch<SetStateAction<[number, number] | null>>;
	/** Features that pass all active filters, sorted by ID. */
	filteredFeatures: DetectionsFeature[];
	/** Resets all filters to their default values. */
	resetFilters: () => void;
}

/**
 * Manages all sidebar filter state and derives the filteredFeatures list.
 * Encapsulates the debounce effect, time range auto-calculation, timestamp
 * pre-caching, and the filter/sort pipeline via applyDetectionFilters.
 *
 * @param features - The raw feature array returned by useMapWorker
 * @returns All filter state values, their setters, and the derived filteredFeatures
 */
export function useFilterState(features: DetectionsFeature[]): FilterState {
	const [searchQuery, setSearchQuery] = useState("");
	const [debouncedSearch, setDebouncedSearch] = useState("");
	const [visibleSeverities, setVisibleSeverities] = useState<number[]>([
		1, 2, 3, 4, 5,
	]);
	const [confidenceRange, setConfidenceRange] = useState<[number, number]>([
		0, 100,
	]);
	const [timeRange, setTimeRange] = useState<[number, number] | null>(null);
	const [timeFilter, setTimeFilter] = useState<[number, number] | null>(null);

	// Debounce search query to avoid filtering on every keystroke
	useEffect(() => {
		const timer = setTimeout(() => setDebouncedSearch(searchQuery), 200);
		return () => clearTimeout(timer);
	}, [searchQuery]);

	// Calculate timestamp bounds once when features first load
	useEffect(() => {
		if (features.length > 0 && !timeRange) {
			const times: number[] = [];
			for (const f of features) {
				const t = new Date(String(f.properties?.timestamp)).getTime();
				if (!Number.isNaN(t)) times.push(t);
			}
			if (times.length > 0) {
				let minM = times[0];
				let maxM = times[0];
				for (const t of times) {
					if (t < minM) minM = t;
					if (t > maxM) maxM = t;
				}
				setTimeRange([minM, maxM]);
				if (!timeFilter) setTimeFilter([minM, maxM]);
			}
		}
	}, [features, timeRange, timeFilter]);

	// Pre-parse timestamps once per features update to avoid Date allocations in the filter loop
	const featureTimestamps = useMemo(() => {
		const map = new Map<string | number, number>();
		for (const f of features) {
			if (f.properties?.timestamp && f.properties?.id != null) {
				const t = new Date(String(f.properties.timestamp)).getTime();
				if (!Number.isNaN(t)) map.set(f.properties.id, t);
			}
		}
		return map;
	}, [features]);

	/** Resets all filters to defaults. Immediately clears debouncedSearch to skip the 200ms delay. */
	const resetFilters = useCallback(() => {
		setSearchQuery("");
		setDebouncedSearch("");
		setVisibleSeverities([1, 2, 3, 4, 5]);
		setConfidenceRange([0, 100]);
		if (timeRange) setTimeFilter(timeRange);
	}, [timeRange]);

	const filteredFeatures = useMemo(
		() =>
			applyDetectionFilters(features, {
				visibleSeverities,
				confidenceRange,
				timeFilter,
				debouncedSearch,
				featureTimestamps,
			}),
		[
			features,
			visibleSeverities,
			confidenceRange,
			timeFilter,
			debouncedSearch,
			featureTimestamps,
		],
	);

	return {
		searchQuery,
		setSearchQuery,
		visibleSeverities,
		setVisibleSeverities,
		confidenceRange,
		setConfidenceRange,
		timeRange,
		timeFilter,
		setTimeFilter,
		filteredFeatures,
		resetFilters,
	};
}
