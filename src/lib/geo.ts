import type { DetectionsFeature } from "@/types/detections";

/**
 * Calculates the axis-aligned bounding box for a GeoJSON DetectionsFeature.
 * Supports Polygon, MultiPolygon, and Point geometry types. Returns
 * Infinity sentinels for unrecognised geometry types.
 *
 * @param feature - The detection feature whose bounds should be computed
 * @returns An object with minX, minY, maxX, maxY in WGS-84 degrees
 */
export function getBounds(feature: DetectionsFeature): {
	minX: number;
	minY: number;
	maxX: number;
	maxY: number;
} {
	let minX = Infinity,
		minY = Infinity,
		maxX = -Infinity,
		maxY = -Infinity;

	const geomType = feature.geometry?.type;

	if (geomType === "Polygon") {
		for (const [x, y] of (feature.geometry.coordinates as number[][][])[0]) {
			if (x < minX) minX = x;
			if (y < minY) minY = y;
			if (x > maxX) maxX = x;
			if (y > maxY) maxY = y;
		}
	} else if (geomType === "MultiPolygon") {
		for (const polygon of feature.geometry.coordinates as number[][][][]) {
			for (const [x, y] of polygon[0]) {
				if (x < minX) minX = x;
				if (y < minY) minY = y;
				if (x > maxX) maxX = x;
				if (y > maxY) maxY = y;
			}
		}
	} else if (geomType === "Point") {
		const [x, y] = feature.geometry.coordinates as number[];
		minX = maxX = x;
		minY = maxY = y;
	}

	return { minX, minY, maxX, maxY };
}
