import { useEffect, useRef } from "react";

// The "targeting box" from the brief: a small square drawn at the click
// point with a dropdown of remaining characters. Clicking anywhere outside
// it (or picking a character) closes it again.
export default function TargetingBox({ x, y, characters, onGuess, onClose }) {
  const boxRef = useRef(null);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (boxRef.current && !boxRef.current.contains(e.target)) {
        onClose();
      }
    }
    // capture phase + slight delay so the click that opened the box
    // doesn't immediately close it
    const id = setTimeout(() => document.addEventListener("mousedown", handleOutsideClick), 0);
    return () => {
      clearTimeout(id);
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [onClose]);

  return (
    <div ref={boxRef} className="targeting-box" style={{ left: `${x}%`, top: `${y}%` }}>
      <div className="targeting-box-square" />
      <div className="targeting-box-dropdown">
        <ul>
          {characters.map((c) => (
            <li key={c.id}>
              <button onClick={() => onGuess(c.id)}>{c.name}</button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
