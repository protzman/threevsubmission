import { useCallback, useMemo, useRef, useState } from "react";
import MapGL from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import type { MapRef } from "react-map-gl/maplibre";
import { useFilterState } from "@/hooks/useFilterState";
import { useMapWorker } from "@/hooks/useMapWorker";
import type { DetectionsFeature } from "@/types/detections";
import { DeckGLOverlay } from "./map/DeckGLOverlay";
import { ErrorModal } from "./map/ErrorModal";
import { LoadingOverlay } from "./map/LoadingOverlay";
import { createDetectionLayers } from "./map/layers";
import { MapControls } from "./map/MapControls";
import { SidebarPanel } from "./map/SidebarPanel";

// !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
// !! REPLACE THIS WITH YOUR OWN BASEMAP URL BEFORE DEPLOYING               !!
// !! This uses the public Carto "Dark Matter" style — free, no API key,    !!
// !! but rate-limited and not suitable for production use.                 !!
// !! Options: MapTiler (free tier), Mapbox (free tier), self-hosted tiles. !!
// !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
const BASE_MAP_STYLE =
	"https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";

const INITIAL_VIEW_STATE = {
	longitude: -122.4,
	latitude: 37.74,
	zoom: 11,
	pitch: 0,
	bearing: 0,
	minZoom: 2, // ~10% scale
	maxZoom: 20, // ~800% scale
};

/**
 * Root map viewer component. Orchestrates the spatial worker, filter state,
 * layer construction, and renders all map UI sub-components.
 *
 * State ownership:
 * - Viewport (viewState) and selected feature live here
 * - Worker lifecycle and feature data live in useMapWorker
 * - All filter state and filteredFeatures live in useFilterState
 */
export default function MapViewer() {
	const [viewState, setViewState] = useState(INITIAL_VIEW_STATE);
	const [selectedFeature, setSelectedFeature] =
		useState<DetectionsFeature | null>(null);
	const mapRef = useRef<MapRef>(null);

	const { features, isLoading, hasError, totalFeaturesCount, queryViewport } =
		useMapWorker();

	const {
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
	} = useFilterState(features);

	/**
	 * Reads the current map viewport bounds and posts a QUERY to the spatial
	 * worker. Used by both the initial onLoad and every subsequent onMoveEnd.
	 */
	const queryCurrentViewport = useCallback(() => {
		if (!mapRef.current) return;
		const b = mapRef.current.getBounds();
		queryViewport({
			minX: b.getWest(),
			minY: b.getSouth(),
			maxX: b.getEast(),
			maxY: b.getNorth(),
		});
	}, [queryViewport]);

	/**
	 * Selects a feature and animates the map to its location.
	 *
	 * @param feat - The detection feature to focus on
	 */
	const handleZoomToFeature = useCallback((feat: DetectionsFeature) => {
		setSelectedFeature(feat);

		let lon = 0;
		let lat = 0;
		if (feat.geometry.type === "Polygon") {
			const coords = feat.geometry.coordinates[0] as number[][];
			lon = coords[0][0];
			lat = coords[0][1];
		} else if (feat.geometry.type === "Point") {
			const coords = feat.geometry.coordinates as number[];
			lon = coords[0];
			lat = coords[1];
		}

		mapRef.current?.flyTo({ center: [lon, lat], zoom: 16, duration: 1000 });
	}, []);

	/**
	 * Deck.gl layer click handler. Selects the clicked feature or clears
	 * the selection when clicking empty space.
	 *
	 * @param info - Deck.gl pick info containing the clicked object if any
	 */
	const handleLayerClick = useCallback(
		(info: { object?: unknown }) => {
			if (info.object) {
				handleZoomToFeature(info.object as DetectionsFeature);
			} else {
				setSelectedFeature(null);
			}
		},
		[handleZoomToFeature],
	);

	// Snap to integer so layers only rebuild at zoom level boundaries, not every pan frame
	const zoomLevel = Math.floor(viewState.zoom);

	const layers = useMemo(
		() => createDetectionLayers(filteredFeatures, handleLayerClick, zoomLevel),
		[filteredFeatures, handleLayerClick, zoomLevel],
	);

	return (
		<div className="relative w-full h-screen">
			<LoadingOverlay isLoading={isLoading} />

			<MapGL
				ref={mapRef}
				{...viewState}
				onMove={(evt) =>
					setViewState((prev) => ({ ...prev, ...evt.viewState }))
				}
				onLoad={queryCurrentViewport}
				onMoveEnd={queryCurrentViewport}
				mapStyle={BASE_MAP_STYLE}
				interactiveLayerIds={["detections-layer"]}
				attributionControl={false}
			>
				<DeckGLOverlay layers={layers} />
			</MapGL>

			<ErrorModal
				visible={!isLoading && (totalFeaturesCount === 0 || hasError)}
			/>

			<MapControls
				zoom={viewState.zoom}
				mapRef={mapRef}
				minZoom={INITIAL_VIEW_STATE.minZoom}
				maxZoom={INITIAL_VIEW_STATE.maxZoom}
				initialCenter={[
					INITIAL_VIEW_STATE.longitude,
					INITIAL_VIEW_STATE.latitude,
				]}
				initialZoom={INITIAL_VIEW_STATE.zoom}
			/>

			<SidebarPanel
				searchQuery={searchQuery}
				setSearchQuery={setSearchQuery}
				filteredFeatures={filteredFeatures}
				handleZoomToFeature={handleZoomToFeature}
				visibleSeverities={visibleSeverities}
				setVisibleSeverities={setVisibleSeverities}
				confidenceRange={confidenceRange}
				setConfidenceRange={setConfidenceRange}
				timeRange={timeRange}
				timeFilter={timeFilter}
				setTimeFilter={setTimeFilter}
				selectedFeature={selectedFeature}
				setSelectedFeature={setSelectedFeature}
				resetFilters={resetFilters}
			/>
		</div>
	);
}
