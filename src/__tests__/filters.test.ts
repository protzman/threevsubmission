import { applyDetectionFilters } from "@/lib/filters";
import type { DetectionsFeature } from "@/types/detections";

/** Build a minimal DetectionsFeature with controlled property values. */
function makeFeature(
	id: string,
	priority: number,
	confidence: number,
	timestampMs: number,
	title: string,
): DetectionsFeature {
	return {
		type: "Feature",
		geometry: { type: "Point", coordinates: [0, 0] },
		properties: {
			id,
			title,
			description: `Description for ${title}`,
			priority,
			confidence,
			timestamp: new Date(timestampMs).toISOString(),
		},
	};
}

const t1 = new Date("2024-01-01").getTime();
const t2 = new Date("2024-06-01").getTime();
const t3 = new Date("2024-12-01").getTime();

const features: DetectionsFeature[] = [
	makeFeature("a", 5, 0.9, t1, "Critical threat Alpha"),
	makeFeature("b", 3, 0.5, t2, "Warning detection Beta"),
	makeFeature("c", 1, 0.2, t3, "Low risk Gamma"),
];

const allTimestamps = new Map<string | number, number>([
	["a", t1],
	["b", t2],
	["c", t3],
]);

/** Default params that pass everything through. */
const passAll = {
	visibleSeverities: [1, 2, 3, 4, 5],
	confidenceRange: [0, 100] as [number, number],
	timeFilter: null,
	debouncedSearch: "",
	featureTimestamps: allTimestamps,
};

describe("applyDetectionFilters", () => {
	describe("priority filter", () => {
		it("returns only features matching visibleSeverities", () => {
			const result = applyDetectionFilters(features, {
				...passAll,
				visibleSeverities: [5],
			});
			expect(result).toHaveLength(1);
			expect(result[0].properties.id).toBe("a");
		});

		it("returns empty array when visibleSeverities is empty", () => {
			const result = applyDetectionFilters(features, {
				...passAll,
				visibleSeverities: [],
			});
			expect(result).toHaveLength(0);
		});

		it("returns all features when all severities are visible", () => {
			const result = applyDetectionFilters(features, passAll);
			expect(result).toHaveLength(3);
		});
	});

	describe("confidence filter", () => {
		it("excludes features below minimum confidence", () => {
			const result = applyDetectionFilters(features, {
				...passAll,
				confidenceRange: [60, 100],
			});
			// 0.9*100=90 passes; 0.5*100=50 and 0.2*100=20 fail
			expect(result).toHaveLength(1);
			expect(result[0].properties.id).toBe("a");
		});

		it("excludes features above maximum confidence", () => {
			const result = applyDetectionFilters(features, {
				...passAll,
				confidenceRange: [0, 45],
			});
			// only 0.2*100=20 passes
			expect(result).toHaveLength(1);
			expect(result[0].properties.id).toBe("c");
		});

		it("returns features within the confidence range inclusive", () => {
			const result = applyDetectionFilters(features, {
				...passAll,
				confidenceRange: [50, 90],
			});
			// 0.5*100=50 and 0.9*100=90 both pass
			expect(result).toHaveLength(2);
		});
	});

	describe("time filter", () => {
		it("excludes features outside the time window", () => {
			const result = applyDetectionFilters(features, {
				...passAll,
				timeFilter: [t1, t2],
			});
			expect(result).toHaveLength(2);
			const ids = result.map((f) => f.properties.id);
			expect(ids).not.toContain("c");
		});

		it("passes all features when timeFilter is null", () => {
			const result = applyDetectionFilters(features, {
				...passAll,
				timeFilter: null,
			});
			expect(result).toHaveLength(3);
		});

		it("returns only exact boundary matches at t1 and t1", () => {
			const result = applyDetectionFilters(features, {
				...passAll,
				timeFilter: [t1, t1],
			});
			expect(result).toHaveLength(1);
			expect(result[0].properties.id).toBe("a");
		});
	});

	describe("search filter", () => {
		it("matches case-insensitively against title", () => {
			const result = applyDetectionFilters(features, {
				...passAll,
				debouncedSearch: "alpha",
			});
			expect(result).toHaveLength(1);
			expect(result[0].properties.id).toBe("a");
		});

		it("matches against description", () => {
			const result = applyDetectionFilters(features, {
				...passAll,
				debouncedSearch: "Description for Warning",
			});
			expect(result).toHaveLength(1);
			expect(result[0].properties.id).toBe("b");
		});

		it("returns all features when search string is empty", () => {
			const result = applyDetectionFilters(features, {
				...passAll,
				debouncedSearch: "",
			});
			expect(result).toHaveLength(3);
		});

		it("returns empty array when no features match the search", () => {
			const result = applyDetectionFilters(features, {
				...passAll,
				debouncedSearch: "zzznomatch",
			});
			expect(result).toHaveLength(0);
		});
	});

	describe("sorting", () => {
		it("returns features sorted ascending by string ID", () => {
			const result = applyDetectionFilters(features, passAll);
			const ids = result.map((f) => String(f.properties.id));
			expect(ids).toEqual([...ids].sort());
		});
	});

	describe("combined filters", () => {
		it("applies all filter axes simultaneously", () => {
			const result = applyDetectionFilters(features, {
				visibleSeverities: [3, 4, 5],
				confidenceRange: [40, 100],
				timeFilter: [t1, t2],
				debouncedSearch: "detection",
				featureTimestamps: allTimestamps,
			});
			// Only "b": priority 3, confidence 50%, t2 in [t1,t2], title includes "detection"
			expect(result).toHaveLength(1);
			expect(result[0].properties.id).toBe("b");
		});
	});
});
