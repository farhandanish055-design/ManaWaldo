import { useEffect, useRef, useState, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import {
  getImage,
  startSession,
  checkCharacter,
  getLeaderboard,
  postLeaderboard,
} from "../api/waldoApi.js";
import CharacterList from "../components/CharacterList.jsx";
import TargetingBox from "../components/TargetingBox.jsx";

export default function Game() {
  const { imageId } = useParams();
  const imgRef = useRef(null);

  const [image, setImage] = useState(null);
  const [sessionId, setSessionId] = useState(null);
  const [serverStartedAt, setServerStartedAt] = useState(null);

  const [foundIds, setFoundIds] = useState([]);
  const [foundMarkers, setFoundMarkers] = useState([]); // [{characterId, name, xPercent, yPercent}]
  const [targetBox, setTargetBox] = useState(null); // {xPercent, yPercent}
  const [wrongFlash, setWrongFlash] = useState(null);

  const [displayMs, setDisplayMs] = useState(0); // for the live ticking display only
  const [finalElapsedMs, setFinalElapsedMs] = useState(null); // authoritative, from server
  const [finished, setFinished] = useState(false);

  const [nameInput, setNameInput] = useState("");
  const [leaderboard, setLeaderboard] = useState([]);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState(null);

  // Load puzzle + immediately open a server-side timed session for it.
  useEffect(() => {
    let cancelled = false;
    getImage(imageId)
      .then((data) => {
        if (cancelled) return;
        setImage(data);
        return startSession(imageId);
      })
      .then((session) => {
        if (cancelled || !session) return;
        setSessionId(session.sessionId);
        setServerStartedAt(new Date(session.startedAt).getTime());
      })
      .catch((e) => setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [imageId]);

  // Live timer display - purely cosmetic, ticks off the server's startedAt
  // timestamp. The score that actually gets saved always comes from the
  // server's own finishedAt - startedAt calculation (see handleGuess).
  useEffect(() => {
    if (!serverStartedAt || finished) return;
    const interval = setInterval(() => setDisplayMs(Date.now() - serverStartedAt), 200);
    return () => clearInterval(interval);
  }, [serverStartedAt, finished]);

  useEffect(() => {
    if (finished) {
      getLeaderboard(imageId).then(setLeaderboard).catch(() => {});
    }
  }, [finished, imageId]);

  const remainingCharacters = image
    ? image.characters.filter((c) => !foundIds.includes(c.id))
    : [];

  // Step 2 of the brief: clicking the photo opens the targeting box +
  // dropdown; clicking elsewhere (outside the box) closes it again.
  const handleImageClick = useCallback(
    (e) => {
      if (finished || remainingCharacters.length === 0) return;
      const rect = imgRef.current.getBoundingClientRect();
      // percentages, not raw pixels - this is what normalizes clicks
      // across different screen/window sizes
      const xPercent = ((e.clientX - rect.left) / rect.width) * 100;
      const yPercent = ((e.clientY - rect.top) / rect.height) * 100;
      setTargetBox({ xPercent, yPercent });
    },
    [finished, remainingCharacters.length]
  );

  const handleGuess = async (characterId) => {
    if (!targetBox || !sessionId) return;
    const { xPercent, yPercent } = targetBox;
    setTargetBox(null);

    try {
      const result = await checkCharacter(sessionId, characterId, xPercent, yPercent);
      if (result.found) {
        setFoundIds((ids) => [...ids, result.characterId]);
        setFoundMarkers((markers) => [
          ...markers,
          { characterId: result.characterId, name: result.name, xPercent: result.xPercent, yPercent: result.yPercent },
        ]);
        if (result.sessionFinished) {
          setFinalElapsedMs(result.elapsedMs);
          setFinished(true);
        }
      } else {
        setWrongFlash({ xPercent, yPercent });
        setTimeout(() => setWrongFlash(null), 600);
      }
    } catch (e) {
      setError(e.message);
    }
  };

  const handleSubmitScore = async (e) => {
    e.preventDefault();
    if (!nameInput.trim() || !sessionId) return;
    try {
      await postLeaderboard(sessionId, nameInput.trim());
      setSubmitted(true);
      getLeaderboard(imageId).then(setLeaderboard).catch(() => {});
    } catch (e) {
      setError(e.message);
    }
  };

  if (error) return <p className="status error">{error}</p>;
  if (!image || !sessionId) return <p className="status">Loading…</p>;

  const secondsToShow = ((finished ? finalElapsedMs : displayMs) / 1000).toFixed(1);

  return (
    <div className="game">
      <div className="game-topbar">
        <Link to="/">← Choose another puzzle</Link>
        <h1>{image.title}</h1>
        <span className="timer">⏱ {secondsToShow}s</span>
      </div>

      <div className="game-body">
        <CharacterList characters={image.characters} foundIds={foundIds} />

        <div className="image-wrapper">
          <img
            ref={imgRef}
            src={`${import.meta.env.VITE_API_URL}${image.src}`}
            alt={image.title}
            onClick={handleImageClick}
            className="puzzle-image"
          />

          {foundMarkers.map((m) => (
            <div
              key={m.characterId}
              className="marker found-marker"
              style={{ left: `${m.xPercent}%`, top: `${m.yPercent}%` }}
              title={m.name}
            />
          ))}

          {wrongFlash && (
            <div
              className="marker wrong-marker"
              style={{ left: `${wrongFlash.xPercent}%`, top: `${wrongFlash.yPercent}%` }}
            />
          )}

          {targetBox && (
            <TargetingBox
              x={targetBox.xPercent}
              y={targetBox.yPercent}
              characters={remainingCharacters}
              onGuess={handleGuess}
              onClose={() => setTargetBox(null)}
            />
          )}
        </div>
      </div>

      {finished && (
        <div className="win-modal-backdrop">
          <div className="win-modal">
            <h2>🎉 You found everyone!</h2>
            <p>Time: {secondsToShow}s</p>

            {!submitted ? (
              <form onSubmit={handleSubmitScore}>
                <label htmlFor="name">Save your name to the leaderboard:</label>
                <input
                  id="name"
                  value={nameInput}
                  maxLength={20}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Your name"
                />
                <button type="submit">Save score</button>
              </form>
            ) : (
              <ol className="leaderboard">
                {leaderboard.map((entry) => (
                  <li key={entry.id}>
                    {entry.name} — {(entry.timeMs / 1000).toFixed(1)}s
                  </li>
                ))}
              </ol>
            )}

            <Link to="/">Play another puzzle</Link>
          </div>
        </div>
      )}
    </div>
  );
}
