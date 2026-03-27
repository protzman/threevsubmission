import { Home, Minus, Plus } from "lucide-react";
import type { RefObject } from "react";
import type { MapRef } from "react-map-gl/maplibre";
import { Button } from "@/components/ui/button";

interface MapControlsProps {
	/** Current viewport zoom value displayed in the readout. */
	zoom: number;
	/** Ref to the underlying MapLibre GL map instance. */
	mapRef: RefObject<MapRef | null>;
	/** Lower zoom clamp applied to the minus button. */
	minZoom: number;
	/** Upper zoom clamp applied to the plus button. */
	maxZoom: number;
	/** [longitude, latitude] that the Home button flies back to. */
	initialCenter: [number, number];
	/** Zoom level the Home button flies back to. */
	initialZoom: number;
}

/**
 * Floating bottom-right control bar showing the live zoom level alongside
 * Minus, Home, and Plus buttons. Each zoom step uses a 400ms flyTo animation;
 * the Home button uses 1 second. All changes are clamped to minZoom/maxZoom.
 *
 * @param zoom - Current viewport zoom (display only, updated by parent state)
 * @param mapRef - Ref forwarded from the parent MapViewer for imperative control
 * @param minZoom - Minimum zoom clamp for the minus button
 * @param maxZoom - Maximum zoom clamp for the plus button
 * @param initialCenter - Home longitude/latitude
 * @param initialZoom - Home zoom level
 */
export function MapControls({
	zoom,
	mapRef,
	minZoom,
	maxZoom,
	initialCenter,
	initialZoom,
}: MapControlsProps) {
	return (
		<div className="absolute bottom-6 right-6 z-50 flex items-center bg-background/40 backdrop-blur-md border border-border p-1.5 rounded-xl shadow-lg">
			<div className="text-xs font-mono px-3 text-white font-bold">
				Zoom: {zoom.toFixed(1)}
			</div>
			<div className="w-px h-6 bg-white/20 mx-1" />
			<Button
				variant="ghost"
				size="icon"
				className="h-8 w-8 text-white hover:bg-white/20 rounded-lg"
				onClick={() => {
					if (mapRef.current) {
						const currentZoom = mapRef.current.getZoom();
						mapRef.current.flyTo({
							zoom: Math.max(currentZoom - 1, minZoom),
							duration: 400,
						});
					}
				}}
			>
				<Minus className="h-4 w-4" />
			</Button>
			<Button
				variant="ghost"
				size="icon"
				className="h-8 w-8 text-white hover:bg-white/20 rounded-lg"
				onClick={() => {
					mapRef.current?.flyTo({
						center: initialCenter,
						zoom: initialZoom,
						duration: 1000,
					});
				}}
			>
				<Home className="h-4 w-4" />
			</Button>
			<Button
				variant="ghost"
				size="icon"
				className="h-8 w-8 text-white hover:bg-white/20 rounded-lg"
				onClick={() => {
					if (mapRef.current) {
						const currentZoom = mapRef.current.getZoom();
						mapRef.current.flyTo({
							zoom: Math.min(currentZoom + 1, maxZoom),
							duration: 400,
						});
					}
				}}
			>
				<Plus className="h-4 w-4" />
			</Button>
		</div>
	);
}
