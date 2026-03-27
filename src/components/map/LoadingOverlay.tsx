/**
 * LoadingOverlay
 *
 * Renders a full-screen, backdrop-blurred spinning loading overlay element.
 * Toggled via CSS opacity transitions for smooth entry and exit.
 *
 * @param isLoading - Boolean representing whether the map data is actively loading
 */
export function LoadingOverlay({ isLoading }: { isLoading: boolean }) {
	return (
		<div
			className={`fixed inset-0 z-100 flex items-center justify-center bg-background20 backdrop-blur-sm transition-opacity duration-500 ${
				isLoading ? "opacity-100" : "opacity-0 pointer-events-none"
			}`}
		>
			<div className="flex flex-col items-center space-y-4">
				<div className="w-12 h-12 border-4 border-white border-t-transparent rounded-full animate-spin" />
				<h2 className="">Loading Detections...</h2>
			</div>
		</div>
	);
}
