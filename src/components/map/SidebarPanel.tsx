import { useVirtualizer } from "@tanstack/react-virtual";
import { X } from "lucide-react";
import {
	type Dispatch,
	memo,
	type SetStateAction,
	useRef,
	useState,
} from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { DetectionsFeature } from "@/types/detections";
import { FeatureDetailCard } from "./FeatureDetailCard";
import { priorityToRGB } from "./utils";

interface SidebarPanelProps {
	searchQuery: string;
	setSearchQuery: Dispatch<SetStateAction<string>>;
	filteredFeatures: DetectionsFeature[];
	handleZoomToFeature: (f: DetectionsFeature) => void;
	visibleSeverities: number[];
	setVisibleSeverities: Dispatch<SetStateAction<number[]>>;
	confidenceRange: [number, number];
	setConfidenceRange: Dispatch<SetStateAction<[number, number]>>;
	timeRange: [number, number] | null;
	timeFilter: [number, number] | null;
	setTimeFilter: Dispatch<SetStateAction<[number, number] | null>>;
	selectedFeature: DetectionsFeature | null;
	setSelectedFeature: Dispatch<SetStateAction<DetectionsFeature | null>>;
	resetFilters: () => void;
}

/**
 * Isolated component that reliably handles `@tanstack/react-virtual` virtualization.
 * Safely measures DOM heights upon rendering inside active Shadcn tabs.
 *
 * @param features - Fully filtered and sorted list of features
 * @param onZoom - Callback fired when a feature listing is clicked
 */
const VirtualizedDetectionList = memo(function VirtualizedDetectionList({
	features,
	onZoom,
}: {
	features: DetectionsFeature[];
	onZoom: (f: DetectionsFeature) => void;
}) {
	const listScrollRef = useRef<HTMLDivElement>(null);
	const virtualizer = useVirtualizer({
		count: features.length,
		getScrollElement: () => listScrollRef.current,
		estimateSize: () => 64, // Estimated height for optimized caching
	});

	return (
		<div
			ref={listScrollRef}
			className="h-full w-full overflow-y-auto custom-scrollbar"
		>
			<div
				style={{
					height: `${virtualizer.getTotalSize()}px`,
					width: "100%",
					position: "relative",
				}}
			>
				{virtualizer.getVirtualItems().map((virtualItem) => {
					const feat = features[virtualItem.index];
					return (
						<button
							type="button"
							key={virtualItem.key}
							onClick={() => onZoom(feat)}
							className="absolute top-0 left-0 w-full text-left hover:bg-white/10 cursor-pointer border-b border-border p-3 transition-colors"
							style={{
								height: `${virtualItem.size}px`,
								transform: `translateY(${virtualItem.start}px)`,
							}}
						>
							<div className="text-sm font-bold truncate">
								{feat.properties?.title || "Detection Box"}
							</div>
							<div className="text-xs text-muted-foreground truncate flex justify-between mt-1">
								<span>{String(feat.properties?.id).substring(0, 8)}...</span>
								<span className="flex items-center space-x-1">
									<div
										className="w-2 h-2 rounded-full shrink-0"
										style={{
											backgroundColor: `rgb(${priorityToRGB(Number(feat.properties?.priority) || 1).join(",")})`,
										}}
									/>
									<span>Lv {String(feat.properties?.priority)}</span>
								</span>
							</div>
						</button>
					);
				})}
			</div>
		</div>
	);
});

/**
 * Encapsulates the core Glassmorphism side panel navigation tools,
 * mapping active filters, and rendering interactive result lists.
 */
export const SidebarPanel = memo(function SidebarPanel({
	searchQuery,
	setSearchQuery,
	filteredFeatures,
	handleZoomToFeature,
	visibleSeverities,
	setVisibleSeverities,
	confidenceRange,
	setConfidenceRange,
	timeRange,
	timeFilter,
	setTimeFilter,
	selectedFeature,
	setSelectedFeature,
	resetFilters,
}: SidebarPanelProps) {
	const [activeTab, setActiveTab] = useState("filters");

	const isFiltersActive =
		searchQuery !== "" ||
		visibleSeverities.length !== 5 ||
		confidenceRange[0] !== 0 ||
		confidenceRange[1] !== 100 ||
		(timeFilter !== null &&
			timeRange !== null &&
			(timeFilter[0] !== timeRange[0] || timeFilter[1] !== timeRange[1]));

	return (
		<div className="absolute top-4 left-4 z-50 w-80 h-[calc(100vh-2rem)] flex flex-col bg-background/40 backdrop-blur-md border border-border">
			<div className="p-4 flex-none border-b border-border">
				<div className="flex justify-between items-center mb-4">
					<h2 className="text-xl font-bold">Detections</h2>
				</div>
				<div className="relative">
					<Input
						placeholder="Search detections..."
						value={searchQuery}
						onChange={(e) => setSearchQuery(e.target.value)}
						className="pr-8"
					/>
					{searchQuery && (
						<Button
							type="button"
							variant="ghost"
							size="icon"
							onClick={() => setSearchQuery("")}
							className="absolute right-1 top-1/2 -translate-y-1/2 h-6 w-6"
						>
							<X className="w-4 h-4" />
						</Button>
					)}
				</div>
			</div>

			<Tabs
				value={activeTab}
				onValueChange={setActiveTab}
				className="flex-1 flex flex-col overflow-hidden min-h-0"
			>
				<div className="px-4 py-3 flex-none border-b border-border">
					<TabsList className="grid w-full grid-cols-2 bg-foreground/10">
						<TabsTrigger value="filters">Filters</TabsTrigger>
						<TabsTrigger value="list">
							List ({filteredFeatures.length})
						</TabsTrigger>
					</TabsList>
				</div>

				<TabsContent
					value="filters"
					className="flex-1 overflow-y-auto p-4 m-0 data-[state=inactive]:hidden"
				>
					<div className="space-y-3">
						<div className="flex justify-between items-center">
							<h3 className="text-sm font-semibold">Priority Filters</h3>
							<div className="flex items-center space-x-2">
								<Checkbox
									id="priority-all"
									checked={visibleSeverities.length === 5}
									onCheckedChange={(c) => {
										setVisibleSeverities(c ? [1, 2, 3, 4, 5] : []);
									}}
								/>
								<label
									htmlFor="priority-all"
									className="text-xs cursor-pointer text-muted-foreground font-semibold uppercase"
								>
									Toggle All
								</label>
							</div>
						</div>
						{[1, 2, 3, 4, 5].map((level) => (
							<div key={level} className="flex items-center space-x-2">
								<Checkbox
									id={`priority-${level}`}
									checked={visibleSeverities.includes(level)}
									onCheckedChange={(checked) => {
										if (checked) {
											setVisibleSeverities((prev) => [...prev, level]);
										} else {
											setVisibleSeverities((prev) =>
												prev.filter((l) => l !== level),
											);
										}
									}}
								/>
								<label
									htmlFor={`priority-${level}`}
									className="text-sm cursor-pointer flex items-center space-x-2"
								>
									<div
										className="w-3 h-3 rounded-full shrink-0"
										style={{
											backgroundColor: `rgb(${priorityToRGB(level).join(",")})`,
										}}
									/>
									<span>Level {level}</span>
								</label>
							</div>
						))}
					</div>

					<div className="space-y-3 mt-6">
						<h3 className="text-sm font-semibold mb-2">Confidence Filter</h3>
						<div className="px-2">
							<Slider
								value={confidenceRange}
								min={0}
								max={100}
								step={1}
								onValueChange={(val) =>
									setConfidenceRange(val as [number, number])
								}
								className="my-4"
							/>
						</div>
						<div className="flex justify-between text-xs text-muted-foreground">
							<span>{confidenceRange[0]}%</span>
							<span>{confidenceRange[1]}%</span>
						</div>
					</div>

					{timeRange && timeFilter && (
						<div className="space-y-3 mt-6 border-t border-border pt-4">
							<h3 className="text-sm font-semibold mb-2">Time/Date Filter</h3>
							<div className="px-2">
								<Slider
									value={timeFilter}
									min={timeRange[0]}
									max={timeRange[1]}
									step={86400000} // 1 day in ms
									onValueChange={(val) =>
										setTimeFilter(val as [number, number])
									}
									className="my-4"
								/>
							</div>
							<div className="flex justify-between text-xs text-muted-foreground">
								<span>{new Date(timeFilter[0]).toLocaleDateString()}</span>
								<span>{new Date(timeFilter[1]).toLocaleDateString()}</span>
							</div>
						</div>
					)}

					<div className="mt-6 pt-4 border-t border-border">
						<Button
							variant="outline"
							size="sm"
							className="w-full"
							disabled={!isFiltersActive}
							onClick={resetFilters}
						>
							Reset All Filters
						</Button>
					</div>
				</TabsContent>

				<TabsContent
					value="list"
					className="flex-1 overflow-hidden p-0 m-0 data-[state=inactive]:hidden"
				>
					{activeTab === "list" && (
						<VirtualizedDetectionList
							features={filteredFeatures}
							onZoom={handleZoomToFeature}
						/>
					)}
				</TabsContent>
			</Tabs>

			{selectedFeature && (
				<FeatureDetailCard
					feature={selectedFeature}
					onClose={() => setSelectedFeature(null)}
				/>
			)}
		</div>
	);
});
