import MapViewer from "./components/MapViewer";
import "./index.css";

function App() {
	return (
		<div className="w-full h-screen bg-background text-foreground m-0 p-0 overflow-hidden">
			<MapViewer />
		</div>
	);
}

export default App;
