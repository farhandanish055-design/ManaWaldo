import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getImages } from "../api/waldoApi.js";

export default function ImageSelect() {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    getImages()
      .then(setImages)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="status">Loading puzzles…</p>;
  if (error) return <p className="status error">Couldn't load puzzles: {error}</p>;
  if (images.length === 0) return <p className="status">No puzzles yet — run the seed script.</p>;

  return (
    <div className="image-select">
      <h1>Choose a puzzle</h1>
      <div className="image-grid">
        {images.map((img) => (
          <Link to={`/play/${img.id}`} key={img.id} className="image-card">
            <img src={`${import.meta.env.VITE_API_URL}${img.src}`} alt={img.title} />
            <div className="image-card-info">
              <h2>{img.title}</h2>
              <p>{img.characterCount} character(s) to find</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
