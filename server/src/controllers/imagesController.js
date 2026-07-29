import { prisma } from "../lib/prisma.js";

// GET /api/images
// List all images (for the "choose your image" screen). No character
// coordinates are ever sent here - just enough to render a thumbnail grid.
export async function listImages(req, res) {
  const images = await prisma.image.findMany({
    select: {
      id: true,
      title: true,
      src: true,
      width: true,
      height: true,
      _count: { select: { characters: true } },
    },
    orderBy: { id: "asc" },
  });

  res.json(
    images.map((img) => ({
      id: img.id,
      title: img.title,
      src: img.src,
      width: img.width,
      height: img.height,
      characterCount: img._count.characters,
    }))
  );
}

// GET /api/images/:id
// Puzzle metadata + character NAMES only (no coordinates - those stay
// server-side until a character is actually found).
export async function getImage(req, res) {
  const id = Number(req.params.id);
  const image = await prisma.image.findUnique({
    where: { id },
    include: { characters: { select: { id: true, name: true } } },
  });

  if (!image) return res.status(404).json({ error: "Image not found" });

  res.json({
    id: image.id,
    title: image.title,
    src: image.src,
    width: image.width,
    height: image.height,
    characters: image.characters, // [{ id, name }]
  });
}

// POST /api/images/:id/start
// Called the moment the photo loads. Creates a GameSession row so the
// server - not the browser - is the source of truth for elapsed time.
// This is also how we track an otherwise-anonymous player through the
// rest of the round: everything after this uses the returned sessionId.
export async function startSession(req, res) {
  const imageId = Number(req.params.id);
  const image = await prisma.image.findUnique({ where: { id: imageId } });
  if (!image) return res.status(404).json({ error: "Image not found" });

  const session = await prisma.gameSession.create({
    data: { imageId },
  });

  res.status(201).json({ sessionId: session.id, startedAt: session.startedAt });
}

// POST /api/sessions/:sessionId/check
// body: { characterId, xPercent, yPercent }
// Validates the click against the character's real (hidden) position and,
// if correct, records the find against this session.
export async function checkCharacter(req, res) {
  const { sessionId } = req.params;
  const { characterId, xPercent, yPercent } = req.body;

  if (
    typeof characterId !== "number" ||
    typeof xPercent !== "number" ||
    typeof yPercent !== "number"
  ) {
    return res.status(400).json({ error: "characterId, xPercent and yPercent (numbers) are required" });
  }

  const session = await prisma.gameSession.findUnique({ where: { id: sessionId } });
  if (!session) return res.status(404).json({ error: "Session not found" });
  if (session.finishedAt) return res.status(400).json({ error: "This round is already finished" });

  const character = await prisma.character.findFirst({
    where: { id: characterId, imageId: session.imageId },
  });
  if (!character) return res.status(404).json({ error: "Character not found on this image" });

  const dx = xPercent - character.xPercent;
  const dy = yPercent - character.yPercent;
  const distance = Math.sqrt(dx * dx + dy * dy);
  const found = distance <= character.tolerance;

  let sessionFinished = false;
  let elapsedMs = null;

  if (found) {
    // idempotent: ignore if this character was already found in this session
    await prisma.foundCharacter.upsert({
      where: { sessionId_characterId: { sessionId, characterId } },
      update: {},
      create: { sessionId, characterId },
    });

    const totalCharacters = await prisma.character.count({ where: { imageId: session.imageId } });
    const foundCount = await prisma.foundCharacter.count({ where: { sessionId } });

    if (foundCount >= totalCharacters) {
      const updated = await prisma.gameSession.update({
        where: { id: sessionId },
        data: { finishedAt: new Date() },
      });
      sessionFinished = true;
      elapsedMs = updated.finishedAt.getTime() - updated.startedAt.getTime();
    }
  }

  res.json({
    found,
    characterId: character.id,
    name: character.name,
    // reveal the real spot only once found, so the UI can drop a marker
    // exactly on target
    ...(found ? { xPercent: character.xPercent, yPercent: character.yPercent } : {}),
    sessionFinished,
    elapsedMs, // only set once every character has been found
  });
}

// GET /api/sessions/:sessionId
// Lets the client poll elapsed time / found progress if it ever needs to
// resync (e.g. after a refresh), always computed server-side.
export async function getSession(req, res) {
  const { sessionId } = req.params;
  const session = await prisma.gameSession.findUnique({
    where: { id: sessionId },
    include: { found: { select: { characterId: true } } },
  });
  if (!session) return res.status(404).json({ error: "Session not found" });

  const now = session.finishedAt ?? new Date();
  res.json({
    sessionId: session.id,
    startedAt: session.startedAt,
    finishedAt: session.finishedAt,
    elapsedMs: now.getTime() - session.startedAt.getTime(),
    foundCharacterIds: session.found.map((f) => f.characterId),
  });
}

// GET /api/images/:id/leaderboard
export async function getLeaderboard(req, res) {
  const imageId = Number(req.params.id);
  const entries = await prisma.leaderboardEntry.findMany({
    where: { imageId },
    orderBy: { timeMs: "asc" },
    take: 10,
    select: { id: true, name: true, timeMs: true, createdAt: true },
  });
  res.json(entries);
}

// POST /api/sessions/:sessionId/leaderboard
// body: { name }
// timeMs is NEVER taken from the client - it's read back off the
// already-finished GameSession, so scores can't be spoofed.
export async function postLeaderboard(req, res) {
  const { sessionId } = req.params;
  const { name } = req.body;

  if (typeof name !== "string" || !name.trim()) {
    return res.status(400).json({ error: "name (string) is required" });
  }

  const session = await prisma.gameSession.findUnique({ where: { id: sessionId } });
  if (!session) return res.status(404).json({ error: "Session not found" });
  if (!session.finishedAt) return res.status(400).json({ error: "Round isn't finished yet" });

  const timeMs = session.finishedAt.getTime() - session.startedAt.getTime();

  try {
    const entry = await prisma.leaderboardEntry.create({
      data: {
        name: name.trim().slice(0, 20),
        timeMs,
        imageId: session.imageId,
        sessionId: session.id,
      },
    });
    res.status(201).json(entry);
  } catch (e) {
    // unique constraint on sessionId - this session already submitted a score
    if (e.code === "P2002") {
      return res.status(409).json({ error: "A score was already submitted for this round" });
    }
    throw e;
  }
}
