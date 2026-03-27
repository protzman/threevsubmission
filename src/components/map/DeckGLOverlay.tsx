import { MapboxOverlay, type MapboxOverlayProps } from "@deck.gl/mapbox";
import { useControl } from "react-map-gl/maplibre";

/**
 * DeckGLOverlay
 *
 * A helper component that natively integrates DeckGL layers with maplibre-gl.
 * Provides the context and drawing surface linking the WebGL overlay instances.
 *
 * @param props - DeckGL props including an array of layers and interleaved booleans
 */
export function DeckGLOverlay(
	props: MapboxOverlayProps & { interleaved?: boolean },
) {
	const overlay = useControl<MapboxOverlay>(() => new MapboxOverlay(props));
	overlay.setProps(props);
	return null;
}
