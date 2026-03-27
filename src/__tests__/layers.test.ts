import { createDetectionLayers } from "@/components/map/layers";
import type { DetectionsFeature } from "@/types/detections";

// Mock @deck.gl/layers to avoid WebGL context requirements in jsdom
vi.mock("@deck.gl/layers", () => ({
	GeoJsonLayer: class GeoJsonLayer {
		id: string;
		props: Record<string, unknown>;
		constructor(props: Record<string, unknown>) {
			this.id = props.id as string;
			this.props = props;
		}
	},
	TextLayer: class TextLayer {
		id: string;
		props: Record<string, unknown>;
		constructor(props: Record<string, unknown>) {
			this.id = props.id as string;
			this.props = props;
		}
	},
}));

const mockFeatures: DetectionsFeature[] = [
	{
		type: "Feature",
		geometry: { type: "Point", coordinates: [-122.4, 37.74] },
		properties: {
			id: "x1",
			title: "Alpha",
			description: "",
			priority: 5,
			confidence: 0.9,
		},
	},
	{
		type: "Feature",
		geometry: {
			type: "Polygon",
			coordinates: [
				[
					[-122.5, 37.7],
					[-122.4, 37.7],
					[-122.4, 37.8],
					[-122.5, 37.8],
					[-122.5, 37.7],
				],
			],
		},
		properties: {
			id: "x2",
			title: "Beta",
			description: "",
			priority: 2,
			confidence: 0.4,
		},
	},
];

describe("createDetectionLayers", () => {
	it("returns an array of exactly 2 layers", () => {
		const layers = createDetectionLayers(mockFeatures, vi.fn(), 12);
		expect(layers).toHaveLength(2);
	});

	it("first layer has id 'detections-layer'", () => {
		const [geoJsonLayer] = createDetectionLayers(mockFeatures, vi.fn(), 12);
		expect(geoJsonLayer.id).toBe("detections-layer");
	});

	it("second layer has id 'detections-text-layer'", () => {
		const [, textLayer] = createDetectionLayers(mockFeatures, vi.fn(), 12);
		expect(textLayer.id).toBe("detections-text-layer");
	});

	it("GeoJsonLayer data prop references the input features array", () => {
		const [geoJsonLayer] = createDetectionLayers(mockFeatures, vi.fn(), 12);
		expect(geoJsonLayer.props.data).toBe(mockFeatures);
	});

	it("TextLayer updateTriggers contains the zoomLevel", () => {
		const [, textLayer12] = createDetectionLayers(mockFeatures, vi.fn(), 12);
		const [, textLayer16] = createDetectionLayers(mockFeatures, vi.fn(), 16);

		const triggers12 = textLayer12.props.updateTriggers as {
			getText: number[];
		};
		const triggers16 = textLayer16.props.updateTriggers as {
			getText: number[];
		};

		expect(triggers12.getText).toContain(12);
		expect(triggers16.getText).toContain(16);
	});

	it("GeoJsonLayer is pickable", () => {
		const [geoJsonLayer] = createDetectionLayers(mockFeatures, vi.fn(), 12);
		expect(geoJsonLayer.props.pickable).toBe(true);
	});

	it("wires the click handler to GeoJsonLayer", () => {
		const handler = vi.fn();
		const [geoJsonLayer] = createDetectionLayers(mockFeatures, handler, 12);
		expect(geoJsonLayer.props.onClick).toBe(handler);
	});
});
