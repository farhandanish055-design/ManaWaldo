import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "node:path";
import { fileURLToPath } from "node:url";
import imagesRouter from "./routes/images.js";
import sessionsRouter from "./routes/sessions.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
app.use(express.json());

// serve the puzzle images themselves (place files in server/public/images)
app.use("/images", express.static(path.join(__dirname, "..", "public", "images")));

app.use("/api/images", imagesRouter);
app.use("/api/sessions", sessionsRouter);

app.get("/", (req, res) => {
  res.send("Where's Waldo API is running. Try GET /api/images");
});

// basic error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Something went wrong" });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server listening on http://localhost:${PORT}`));
