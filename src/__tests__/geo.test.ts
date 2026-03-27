import { getBounds } from "@/lib/geo";
import type { DetectionsFeature } from "@/types/detections";

/** Build a minimal Polygon DetectionsFeature from a coordinate ring. */
function makePolygon(coords: number[][]): DetectionsFeature {
	return {
		type: "Feature",
		geometry: { type: "Polygon", coordinates: [coords] },
		properties: {
			id: "test",
			title: "",
			description: "",
			priority: 1,
			confidence: 0.5,
		},
	};
}

describe("getBounds", () => {
	it("returns correct bbox for a square polygon", () => {
		const feature = makePolygon([
			[-122.5, 37.7],
			[-122.4, 37.7],
			[-122.4, 37.8],
			[-122.5, 37.8],
			[-122.5, 37.7],
		]);
		expect(getBounds(feature)).toEqual({
			minX: -122.5,
			minY: 37.7,
			maxX: -122.4,
			maxY: 37.8,
		});
	});

	it("returns a zero-size bbox for a Point feature", () => {
		const feature: DetectionsFeature = {
			type: "Feature",
			geometry: { type: "Point", coordinates: [-122.4, 37.74] },
			properties: {
				id: "p1",
				title: "",
				description: "",
				priority: 1,
				confidence: 0.5,
			},
		};
		expect(getBounds(feature)).toEqual({
			minX: -122.4,
			minY: 37.74,
			maxX: -122.4,
			maxY: 37.74,
		});
	});

	it("returns the union bbox across all polygons in a MultiPolygon", () => {
		const feature: DetectionsFeature = {
			type: "Feature",
			geometry: {
				type: "MultiPolygon",
				coordinates: [
					[
						[
							[-10, -10],
							[10, -10],
							[10, 10],
							[-10, 10],
							[-10, -10],
						],
					],
					[
						[
							[20, 20],
							[30, 20],
							[30, 30],
							[20, 30],
							[20, 20],
						],
					],
				] as unknown as number[][][][],
			},
			properties: {
				id: "mp1",
				title: "",
				description: "",
				priority: 2,
				confidence: 0.8,
			},
		};
		const bounds = getBounds(feature);
		// Must cover both polygons, not just the first
		expect(bounds.minX).toBe(-10);
		expect(bounds.maxX).toBe(30);
		expect(bounds.minY).toBe(-10);
		expect(bounds.maxY).toBe(30);
	});

	it("returns Infinity sentinels for an unsupported geometry type", () => {
		const feature: DetectionsFeature = {
			type: "Feature",
			geometry: { type: "LineString", coordinates: [] },
			properties: {
				id: "ls1",
				title: "",
				description: "",
				priority: 1,
				confidence: 0,
			},
		};
		const bounds = getBounds(feature);
		expect(bounds.minX).toBe(Infinity);
		expect(bounds.minY).toBe(Infinity);
		expect(bounds.maxX).toBe(-Infinity);
		expect(bounds.maxY).toBe(-Infinity);
	});
});
