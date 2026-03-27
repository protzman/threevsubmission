/**
 * GeoJSON feature representing a single spatial detection output
 * from the computer vision pipeline.
 */
export interface DetectionsFeature {
	type: "Feature";
	geometry: {
		type: "Polygon" | "MultiPolygon" | "Point" | string;
		coordinates: number[][][][] | number[][][] | number[];
	};
	properties: {
		id: string | number;
		title: string;
		description: string;
		priority: number;
		confidence: number;
		timestamp?: string;
		[key: string]: unknown;
	};
}

/**
 * Top-level GeoJSON FeatureCollection containing all detection features
 * loaded from the data source.
 */
export interface DetectionsGeoJSON {
	type: "FeatureCollection";
	features: DetectionsFeature[];
}
