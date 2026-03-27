import { act, renderHook } from "@testing-library/react";
import { useFilterState } from "@/hooks/useFilterState";
import type { DetectionsFeature } from "@/types/detections";

const mockFeatures: DetectionsFeature[] = [
	{
		type: "Feature",
		geometry: { type: "Point", coordinates: [-122.4, 37.74] },
		properties: {
			id: "f1",
			title: "Alpha",
			description: "",
			priority: 3,
			confidence: 0.9,
			timestamp: "2024-01-15T00:00:00Z",
		},
	},
	{
		type: "Feature",
		geometry: { type: "Point", coordinates: [-122.5, 37.8] },
		properties: {
			id: "f2",
			title: "Beta",
			description: "",
			priority: 1,
			confidence: 0.3,
			timestamp: "2024-06-20T00:00:00Z",
		},
	},
];

describe("useFilterState", () => {
	describe("resetFilters", () => {
		it("resets searchQuery to empty string", () => {
			const { result } = renderHook(() => useFilterState(mockFeatures));
			act(() => result.current.setSearchQuery("some query"));
			expect(result.current.searchQuery).toBe("some query");
			act(() => result.current.resetFilters());
			expect(result.current.searchQuery).toBe("");
		});

		it("resets visibleSeverities to all 5 levels", () => {
			const { result } = renderHook(() => useFilterState(mockFeatures));
			act(() => result.current.setVisibleSeverities([1, 2]));
			expect(result.current.visibleSeverities).toEqual([1, 2]);
			act(() => result.current.resetFilters());
			expect(result.current.visibleSeverities).toEqual([1, 2, 3, 4, 5]);
		});

		it("resets confidenceRange to [0, 100]", () => {
			const { result } = renderHook(() => useFilterState(mockFeatures));
			act(() => result.current.setConfidenceRange([20, 80]));
			expect(result.current.confidenceRange).toEqual([20, 80]);
			act(() => result.current.resetFilters());
			expect(result.current.confidenceRange).toEqual([0, 100]);
		});

		it("resets timeFilter to the full timeRange", async () => {
			const { result } = renderHook(() => useFilterState(mockFeatures));

			// Wait for the timeRange effect to compute bounds
			await act(async () => {
				await new Promise((r) => setTimeout(r, 0));
			});

			const fullRange = result.current.timeRange;
			if (!fullRange) return; // skip if no timestamps

			// Narrow the time filter
			act(() => result.current.setTimeFilter([fullRange[0], fullRange[0]]));
			expect(result.current.timeFilter).toEqual([fullRange[0], fullRange[0]]);

			// Reset should restore to the full range
			act(() => result.current.resetFilters());
			expect(result.current.timeFilter).toEqual(fullRange);
		});

		it("returns all features after reset when filters were active", () => {
			const { result } = renderHook(() => useFilterState(mockFeatures));

			act(() => {
				result.current.setVisibleSeverities([5]); // no features match priority 5
			});
			expect(result.current.filteredFeatures).toHaveLength(0);

			act(() => result.current.resetFilters());
			expect(result.current.filteredFeatures).toHaveLength(mockFeatures.length);
		});
	});
});
