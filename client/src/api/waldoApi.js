const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

async function request(path, options) {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

export const getImages = () => request("/api/images");

export const getImage = (id) => request(`/api/images/${id}`);

// Called the instant the photo loads - server stamps startedAt and hands
// back a sessionId that tracks this anonymous playthrough.
export const startSession = (imageId) =>
  request(`/api/images/${imageId}/start`, { method: "POST" });

export const checkCharacter = (sessionId, characterId, xPercent, yPercent) =>
  request(`/api/sessions/${sessionId}/check`, {
    method: "POST",
    body: JSON.stringify({ characterId, xPercent, yPercent }),
  });

export const getLeaderboard = (imageId) => request(`/api/images/${imageId}/leaderboard`);

// name only - the server reads the real elapsed time off the finished session
export const postLeaderboard = (sessionId, name) =>
  request(`/api/sessions/${sessionId}/leaderboard`, {
    method: "POST",
    body: JSON.stringify({ name }),
  });
