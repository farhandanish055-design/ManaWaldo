import { Routes, Route, Link } from "react-router-dom";
import ImageSelect from "./pages/ImageSelect.jsx";
import Game from "./pages/Game.jsx";

export default function App() {
  return (
    <div className="app">
      <header className="app-header">
        <Link to="/" className="logo">
          🔍 Where's Waldo
        </Link>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<ImageSelect />} />
          <Route path="/play/:imageId" element={<Game />} />
        </Routes>
      </main>
    </div>
  );
}
