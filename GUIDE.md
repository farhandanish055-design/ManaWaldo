# Panduan Belajar: Where's Waldo (A Photo Tagging App)

Dokumen ni terangkan **setiap folder**, **setiap file**, dan **setiap line code**
dalam project Where's Waldo yang kita dah bina. Tujuannya supaya kau faham
*kenapa* setiap line tu ada, bukan sekadar copy-paste.

---

## 1. Struktur folder keseluruhan

```
wheres-waldo/
├── README.md                          ← macam mana nak install & run
├── .gitignore                         ← fail/folder yang git kena skip
│
├── server/                            ← BACKEND (Express + Prisma + PostgreSQL)
│   ├── package.json                   ← senarai dependency & script backend
│   ├── .env.example                   ← contoh environment variables
│   ├── prisma/
│   │   ├── schema.prisma              ← struktur database (models/tables)
│   │   └── seed.js                    ← data contoh untuk isi database
│   ├── public/images/                 ← tempat letak gambar puzzle sebenar
│   └── src/
│       ├── index.js                   ← entry point, start Express server
│       ├── lib/
│       │   └── prisma.js              ← satu Prisma Client untuk seluruh app
│       ├── controllers/
│       │   └── imagesController.js    ← SEMUA logik utama (otak backend)
│       └── routes/
│           ├── images.js              ← url /api/images/...
│           └── sessions.js            ← url /api/sessions/...
│
└── client/                            ← FRONTEND (React + Vite)
    ├── package.json                   ← senarai dependency & script frontend
    ├── vite.config.js                 ← config tool build (Vite)
    ├── index.html                     ← satu-satunya HTML file (SPA)
    ├── .env.example                   ← contoh environment variable frontend
    └── src/
        ├── main.jsx                   ← entry point React, "start" app
        ├── App.jsx                    ← routing (halaman mana untuk url mana)
        ├── index.css                  ← semua styling
        ├── api/
        │   └── waldoApi.js            ← semua fungsi untuk call backend
        ├── pages/
        │   ├── ImageSelect.jsx        ← halaman pilih puzzle
        │   └── Game.jsx                ← halaman main game (paling kompleks)
        └── components/
            ├── TargetingBox.jsx       ← kotak dashed + dropdown bila klik
            └── CharacterList.jsx      ← senarai checklist character kat sisi
```

**Konsep besar dulu sebelum masuk detail:**

- **`server/`** = backend. Dia yang simpan data (dalam PostgreSQL), dan dia
  yang buat semua keputusan penting (contoh: betul ke tak klik tu, berapa
  lama masa diambil). Frontend **tak boleh dipercayai** sebab user boleh
  buka devtools dan ubah apa-apa saja kat browser — jadi semua logik yang
  "sensitive" (jawapan, masa) kena jalan kat server.
- **`client/`** = frontend. Dia cuma paparkan UI dan hantar request ke
  server bila user buat sesuatu (klik gambar, pilih nama character, dsb).

Sekarang jom masuk file satu-satu.

---

## 2. `server/` — Backend

### 2.1 `server/package.json`

Fail ni bagitahu Node.js/npm: nama project ni apa, dependency apa nak
install, dan "shortcut command" (`scripts`) apa yang ada.

```json
{
  "name": "wheres-waldo-server",
```
**Line 2** — nama package. Sekadar label, tak affect logik apa-apa.

```json
  "version": "1.0.0",
```
**Line 3** — versi package (convention `MAJOR.MINOR.PATCH`). Kita start kat 1.0.0.

```json
  "description": "Backend for Where's Waldo photo tagging app (The Odin Project)",
```
**Line 4** — deskripsi, sekadar dokumentasi.

```json
  "main": "src/index.js",
```
**Line 5** — kalau ada package lain `require()` project ni, ni fail yang akan dibuka. Kita tak pakai untuk apa-apa istimewa di sini, tapi convention nak letak.

```json
  "type": "module",
```
**Line 6** — PENTING. Ni bagitahu Node.js: guna syntax `import`/`export` (ES Modules), bukan `require()`/`module.exports` (CommonJS lama). Sebab tu semua fail `.js` kita dalam `server/src/` guna `import express from "express"` bukan `const express = require("express")`.

```json
  "scripts": {
    "dev": "node --watch src/index.js",
```
**Line 8** — command `npm run dev`. `--watch` bermaksud Node akan auto-restart server tiap kali kau save fail — sesuai untuk development.

```json
    "start": "node src/index.js",
```
**Line 9** — command `npm start`. Sama macam `dev` tapi tanpa `--watch` — ni yang dipakai bila deploy ke production (server tak perlu restart automatik sebab kod tak berubah lagi).

```json
    "prisma:generate": "prisma generate",
```
**Line 10** — `npm run prisma:generate`. Bila kau ubah `schema.prisma`, command ni generate semula "Prisma Client" (kod JS yang Prisma buat automatik untuk kau query database dengan type-safe).

```json
    "prisma:migrate": "prisma migrate dev",
```
**Line 11** — `npm run prisma:migrate`. Ni yang betul-betul cipta/ubah table dalam PostgreSQL supaya match dengan `schema.prisma` kau. Setiap kali run, dia simpan satu "migration file" (sejarah perubahan struktur database).

```json
    "prisma:studio": "prisma studio",
```
**Line 12** — `npm run prisma:studio`. Buka GUI browser untuk tengok/edit data dalam database terus — sangat berguna untuk debug.

```json
    "seed": "node prisma/seed.js"
```
**Line 13** — `npm run seed`. Run fail `prisma/seed.js` untuk isi database dengan data contoh (2 puzzle image).

```json
  },
  "dependencies": {
    "@prisma/client": "^5.20.0",
```
**Line 16** — library untuk query database (auto-generated berdasarkan schema kita). Dipakai dalam `src/lib/prisma.js`.

```json
    "cors": "^2.8.5",
```
**Line 17** — "Cross-Origin Resource Sharing". Browser by default block request dari satu "origin" (contoh `localhost:5173`) ke origin lain (`localhost:3000`) atas sebab keselamatan. Package ni benarkan frontend kita call backend kita walaupun port lain.

```json
    "dotenv": "^16.4.5",
```
**Line 18** — baca fail `.env` dan letak isi dia dalam `process.env` supaya kod kita boleh baca (contoh `process.env.DATABASE_URL`).

```json
    "express": "^4.21.0"
```
**Line 19** — framework web server kita. Handle routing, request, response.

```json
  },
  "devDependencies": {
    "prisma": "^5.20.0"
  }
}
```
**Line 21-23** — `prisma` CLI (command-line tool). Beza dengan `@prisma/client` — yang ni untuk command macam `prisma migrate`, `prisma studio`. Letak dalam `devDependencies` sebab hanya perlu semasa development, bukan bila app tu betul-betul jalan di production.

---

### 2.2 `server/.env.example`

```
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/wheres_waldo?schema=public"
```
**Line 1** — connection string untuk PostgreSQL. Format: `postgresql://<username>:<password>@<host>:<port>/<nama_database>?schema=public`. Prisma baca variable ni (rujuk `schema.prisma` — `url = env("DATABASE_URL")`) untuk tahu database mana nak sambung.

```
PORT=3000
```
**Line 2** — port Express server akan listen. Boleh tukar kalau 3000 dah dipakai app lain.

```
CLIENT_ORIGIN="http://localhost:5173"
```
**Line 3** — url frontend. Dipakai dalam `cors()` config di `index.js` supaya hanya frontend kita saja dibenarkan call API ni.

> **Kenapa `.env.example` bukan `.env`?** `.env` sebenar (dengan password betul)
> tak patut masuk git — ada dalam `.gitignore`. `.env.example` cuma **template**
> untuk orang lain (atau kau di komputer baru) tahu variable apa perlu diisi.

---

## 3. `server/prisma/schema.prisma` — struktur database

Ni fail paling penting untuk faham data model app ni. Setiap `model` = satu table dalam PostgreSQL.

```prisma
generator client {
  provider = "prisma-client-js"
}
```
**Line 1-3** — bagitahu Prisma: generate JS client (kod untuk query DB dari Node.js).

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```
**Line 5-8** — bagitahu Prisma database jenis apa (`postgresql`) dan connection string dia diambil dari environment variable `DATABASE_URL`.

```prisma
model Image {
  id        Int      @id @default(autoincrement())
```
**Line 10-11** — table `Image` (satu row = satu puzzle photo). `id` jenis integer, `@id` = primary key, `@default(autoincrement())` = auto naik 1, 2, 3... setiap kali row baru.

```prisma
  title     String
```
**Line 12** — nama puzzle, contoh "Beach Day".

```prisma
  src       String
```
**Line 13** — path/url gambar tu, contoh `/images/beach.jpg`.

```prisma
  width     Int
  height    Int
```
**Line 14-15** — dimensi asal gambar dalam pixel. Dipakai kalau nak kira sebarang logik berkaitan saiz sebenar gambar (contoh kalau nak papar resolusi).

```prisma
  createdAt DateTime @default(now())
```
**Line 16** — timestamp bila row ni dicipta, auto isi dengan waktu sekarang.

```prisma
  characters  Character[]
  sessions    GameSession[]
  leaderboard LeaderboardEntry[]
}
```
**Line 18-20** — ni bukan column sebenar dalam table, tapi **relation**: satu `Image` boleh ada banyak `Character`, banyak `GameSession`, banyak `LeaderboardEntry`. Prisma guna ni untuk buat `include`/`select` query nested (contoh: "bagi aku Image sekali dengan semua Character dia").

```prisma
model Character {
  id       Int   @id @default(autoincrement())
  name     String
```
**Line 26-28** — table `Character`: satu row = satu character (contoh "Waldo") dalam satu Image.

```prisma
  xPercent Float
  yPercent Float
```
**Line 32-33** — kedudukan sebenar character tu, disimpan sebagai **peratus** (0-100) dari lebar/tinggi gambar, BUKAN pixel mentah. Sebab: kalau simpan pixel, posisi jadi salah bila gambar dipaparkan pada saiz skrin lain (phone vs desktop). Peratus kekal betul pada apa jua saiz.

```prisma
  tolerance Float @default(3)
```
**Line 35** — berapa "longgar" klik dibenarkan (dalam unit peratus lebar gambar). Default 3% — kalau klik user dalam radius 3% dari titik sebenar character, kira sebagai jumpa.

```prisma
  image   Image @relation(fields: [imageId], references: [id], onDelete: Cascade)
  imageId Int
}
```
**Line 37-38** — `imageId` = foreign key (column sebenar dalam table, integer, rujuk `Image.id`). `@relation(...)` bagitahu Prisma macam mana nak join. `onDelete: Cascade` = kalau Image tu dipadam, semua Character yang belong kat dia auto padam sekali (elak "orphan" data).

```prisma
  foundIn FoundCharacter[]
}
```
(bahagian akhir model Character) — relation ke `FoundCharacter`: senarai semua rekod "character ni dah dijumpai dalam session mana".

```prisma
model GameSession {
  id         String    @id @default(cuid())
```
**Baris ni** — table `GameSession`. Guna `String` + `cuid()` (bukan integer auto-increment) sebab id ni akan dihantar balik ke browser dan dipakai sebagai "kad pengenalan sementara" untuk anonymous player — `cuid()` generate ID unik yang susah nak teka/clash (contoh `clh3k2j...`), lebih selamat berbanding guna nombor 1,2,3 yang mudah diteka orang lain.

```prisma
  image      Image     @relation(fields: [imageId], references: [id], onDelete: Cascade)
  imageId    Int
```
— session ni belong kat puzzle Image mana.

```prisma
  startedAt  DateTime  @default(now())
```
— **PALING PENTING** untuk anti-cheat. Waktu session dicipta (= waktu puzzle load), disimpan oleh SERVER, bukan client.

```prisma
  finishedAt DateTime?
```
— tanda `?` = optional/nullable. Mula-mula `null` (belum selesai). Diisi oleh server bila semua character dah dijumpai. `finishedAt - startedAt` = masa sebenar yang diambil, dikira 100% oleh server.

```prisma
  found           FoundCharacter[]
  leaderboardEntry LeaderboardEntry?
}
```
— relation: senarai character yang dah dijumpai dalam session ni, dan (kalau ada) satu leaderboard entry yang dikaitkan dengan session ni.

```prisma
model FoundCharacter {
  id          Int         @id @default(autoincrement())
  session     GameSession @relation(fields: [sessionId], references: [id], onDelete: Cascade)
  sessionId   String
  character   Character   @relation(fields: [characterId], references: [id], onDelete: Cascade)
  characterId Int
  foundAt     DateTime    @default(now())

  @@unique([sessionId, characterId])
}
```
— table "join" ni rekod: "dalam session X, character Y dah dijumpai pada waktu Z". `@@unique([sessionId, characterId])` = tak boleh ada dua row dengan kombinasi sessionId+characterId yang sama — ni yang buat operation "upsert" dalam controller jadi selamat (kalau user cuba klik character yang SAMA dua kali, tak akan duplicate).

```prisma
model LeaderboardEntry {
  id        Int      @id @default(autoincrement())
  name      String
```
— table leaderboard: nama player.

```prisma
  timeMs    Int
```
— masa dalam milisaat. **Bukan diambil dari client** — server yang isi nilai ni (rujuk controller `postLeaderboard`).

```prisma
  createdAt DateTime @default(now())

  image   Image @relation(fields: [imageId], references: [id], onDelete: Cascade)
  imageId Int

  session   GameSession @relation(fields: [sessionId], references: [id], onDelete: Cascade)
  sessionId String      @unique
}
```
— `sessionId String @unique` = SATU session hanya boleh submit SATU leaderboard entry. Ni elak orang spam submit score berkali-kali untuk session yang sama.

---

## 4. `server/prisma/seed.js` — isi data contoh

```js
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
```
**Line 1-3** — import dan cipta satu Prisma Client baru khas untuk script seed ni sahaja (berasingan dari `src/lib/prisma.js` sebab ni fail berdiri sendiri, dijalankan dengan `node prisma/seed.js`, bukan sebahagian dari app Express).

```js
async function main() {
  await prisma.leaderboardEntry.deleteMany();
  await prisma.character.deleteMany();
  await prisma.image.deleteMany();
```
**Line 8-10** — padam semua data lama dulu (dalam turutan yang betul supaya tak kena foreign-key error) sebelum masuk data baru. `deleteMany()` tanpa `where` = padam semua row dalam table tu.

```js
  await prisma.image.create({
    data: {
      title: "Beach Day",
      src: "/images/beach.jpg",
      width: 1600,
      height: 1000,
      characters: {
        create: [
          { name: "Waldo", xPercent: 22.5, yPercent: 61.2, tolerance: 3 },
          { name: "Wenda", xPercent: 68.0, yPercent: 34.7, tolerance: 3 },
          { name: "Odlaw", xPercent: 45.3, yPercent: 80.1, tolerance: 3 },
        ],
      },
    },
  });
```
**Line 13-27** — cipta satu `Image` baru, dan sekaligus cipta 3 `Character` yang belong kepadanya (nested write — Prisma automatik isi `imageId` untuk setiap character). Nilai `xPercent`/`yPercent` ni **kau kena tukar** ikut posisi sebenar character dalam gambar puzzle kau.

```js
  console.log("Seed complete.");
}
```
**Line 39-41** — mesej confirm bila siap.

```js
main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
```
**Line 43-48** — jalankan `main()`. Kalau error, print dan exit dengan kod 1 (bagitahu OS/terminal yang script ni gagal). `.finally()` — apa-apa jua hasil (berjaya/gagal), tutup connection database supaya script tak "tergantung" selamanya.

---

## 5. `server/src/lib/prisma.js` — satu Prisma Client untuk seluruh app

```js
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis;
```
**Line 1-3** — `globalThis` ialah objek global Node.js (macam `window` dalam browser). Kita simpan Prisma Client kat sini supaya boleh "reuse".

```js
export const prisma = globalForPrisma.prisma ?? new PrismaClient();
```
**Line 5** — `??` = "nullish coalescing": kalau `globalForPrisma.prisma` dah wujud, guna yang tu; kalau tidak (`undefined`/`null`), cipta baru. Ni elak masalah "too many database connections" semasa development, di mana `--watch` restart kod tapi boleh cipta banyak PrismaClient instance kalau tak jaga-jaga.

```js
if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
```
**Line 7-9** — hanya simpan dalam `globalThis` semasa development (bukan production, sebab di production hanya ada satu proses yang start sekali sahaja, jadi tak perlu caching macam ni).

> **Kenapa penting file ni wujud berasingan?** Supaya SEMUA fail lain (controllers, routes) import `prisma` yang SAMA (`import { prisma } from "../lib/prisma.js"`), bukan cipta client baru setiap kali — client Prisma "mahal" untuk dicipta (dia buka connection pool ke database).

---

## 6. `server/src/controllers/imagesController.js` — OTAK backend

Ni fail paling penting sebab semua "keputusan" app dibuat kat sini. Setiap
fungsi kat sini dipanggil oleh satu route (lihat bahagian 7 & 8).

```js
import { prisma } from "../lib/prisma.js";
```
**Line 1** — import Prisma Client yang kita setup tadi.

### `listImages` — untuk halaman pilih puzzle

```js
export async function listImages(req, res) {
```
**Line 5** — `export` supaya boleh di-import fail lain. `async` sebab kita akan `await` query database (query DB sentiasa "asynchronous" — ambil sedikit masa, tak block seluruh program). `req` = request masuk (dari browser), `res` = objek untuk kita hantar balik jawapan.

```js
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
```
**Line 6-15** — ambil SEMUA row dari table `Image`. `select` bagitahu Prisma column mana saja nak return (kita **sengaja tak** select apa-apa berkaitan character punya koordinat — sebab endpoint ni untuk skrin pilih puzzle sahaja, tak perlu bocor lokasi character). `_count` = trick Prisma untuk dapat berapa banyak character setiap image ada, tanpa perlu tarik semua row Character sekali. `orderBy: { id: "asc" }` = susun ikut id menaik (puzzle lama dulu).

```js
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
```
**Line 17-26** — `res.json(...)` hantar balik response dalam format JSON. `.map()` tukar setiap object `img` (yang ada `_count.characters`, agak "berserabut") jadi bentuk lebih kemas (`characterCount` je, bukan nested `_count`).

### `getImage` — detail satu puzzle (bila mula main)

```js
export async function getImage(req, res) {
  const id = Number(req.params.id);
```
**Line 32-33** — `req.params.id` datang dari url, contoh `/api/images/1` → `req.params.id = "1"` (jenis **string**). `Number(...)` tukar jadi integer 1 supaya boleh dibandingkan dengan column `id` (jenis Int) dalam database.

```js
  const image = await prisma.image.findUnique({
    where: { id },
    include: { characters: { select: { id: true, name: true } } },
  });
```
**Line 34-37** — `findUnique` cari SATU row je (guna primary key). `include` = "ambil sekali relation `characters`", tapi dengan `select: { id: true, name: true }` — **koordinat `xPercent`/`yPercent` SENGAJA tak diambil**. Ni core dari anti-cheat design: client tak boleh dapat lokasi sebenar character sebelum betul-betul jumpa.

```js
  if (!image) return res.status(404).json({ error: "Image not found" });
```
**Line 39** — kalau tiada row match (`image` = `null`), hantar HTTP status 404 ("Not Found") dengan mesej error, dan `return` supaya kod bawah tak jalan lagi.

```js
  res.json({
    id: image.id,
    title: image.title,
    src: image.src,
    width: image.width,
    height: image.height,
    characters: image.characters, // [{ id, name }]
  });
}
```
**Line 41-48** — hantar balik detail puzzle + senarai nama character (tanpa koordinat).

### `startSession` — mula "jam randik" bila puzzle load

```js
export async function startSession(req, res) {
  const imageId = Number(req.params.id);
  const image = await prisma.image.findUnique({ where: { id: imageId } });
  if (!image) return res.status(404).json({ error: "Image not found" });
```
**Line 57-60** — sama macam tadi: tukar id ke Number, cari image tu, kalau tak jumpa hantar 404.

```js
  const session = await prisma.gameSession.create({
    data: { imageId },
  });
```
**Line 62-64** — cipta row baru dalam table `GameSession`. Prisma automatik isi `id` (cuid), `startedAt` (waktu sekarang), sebab kita set `@default(...)` untuk kedua-duanya dalam schema — kita cuma perlu bagi `imageId`.

```js
  res.status(201).json({ sessionId: session.id, startedAt: session.startedAt });
}
```
**Line 66-67** — `res.status(201)` = "Created" (convention HTTP untuk "berjaya cipta sesuatu baru"). Hantar balik `sessionId` (client akan simpan ni dalam React state, dan hantar balik pada setiap request selepas ni) dan `startedAt` (untuk paparan timer di UI).

### `checkCharacter` — logik paling penting: sahkan klik user

```js
export async function checkCharacter(req, res) {
  const { sessionId } = req.params;
  const { characterId, xPercent, yPercent } = req.body;
```
**Line 78-79** — `sessionId` datang dari url (`/api/sessions/:sessionId/check`). `characterId`, `xPercent`, `yPercent` datang dari **body** request (JSON yang client hantar) — ni maklumat "character mana yang user pilih" dan "di mana dia klik".

```js
  if (
    typeof characterId !== "number" ||
    typeof xPercent !== "number" ||
    typeof yPercent !== "number"
  ) {
    return res.status(400).json({ error: "characterId, xPercent and yPercent (numbers) are required" });
  }
```
**Line 81-87** — validation: pastikan client hantar jenis data yang betul. `res.status(400)` = "Bad Request" (salah client punya request). Ni elak crash kalau ada data corrupt/tak lengkap.

```js
  const session = await prisma.gameSession.findUnique({ where: { id: sessionId } });
  if (!session) return res.status(404).json({ error: "Session not found" });
  if (session.finishedAt) return res.status(400).json({ error: "This round is already finished" });
```
**Line 89-91** — cari session tu. Kalau tak jumpa → 404. Kalau session **dah pun finished** (`finishedAt` bukan null) → tolak, elak user hantar check lagi selepas round tamat (contoh nak "top up" score palsu).

```js
  const character = await prisma.character.findFirst({
    where: { id: characterId, imageId: session.imageId },
  });
  if (!character) return res.status(404).json({ error: "Character not found on this image" });
```
**Line 93-96** — cari character tu, **DAN** pastikan dia belong kat image yang sama dengan session ni (`imageId: session.imageId`) — elak seseorang hantar `characterId` dari puzzle lain untuk cuba "teka" secara curang.

```js
  const dx = xPercent - character.xPercent;
  const dy = yPercent - character.yPercent;
  const distance = Math.sqrt(dx * dx + dy * dy);
  const found = distance <= character.tolerance;
```
**Line 98-101** — di sinilah **jawapan sebenar** disemak. `character.xPercent`/`yPercent` (lokasi sebenar, tersembunyi dari client) ditolak dengan `xPercent`/`yPercent` yang user klik, hasilkan `dx`/`dy` (jarak pada paksi x dan y). `Math.sqrt(dx*dx + dy*dy)` — ni formula **Pythagoras** (jarak lurus antara dua titik). Kalau jarak tu ≤ `tolerance` (default 3%), kira jumpa.

```js
  let sessionFinished = false;
  let elapsedMs = null;
```
**Line 103-104** — nilai default, akan diubah kalau relevant di bawah.

```js
  if (found) {
    await prisma.foundCharacter.upsert({
      where: { sessionId_characterId: { sessionId, characterId } },
      update: {},
      create: { sessionId, characterId },
    });
```
**Line 106-111** — kalau jumpa, rekod dalam table `FoundCharacter`. `upsert` = "update or insert" — kalau row dengan kombinasi `sessionId`+`characterId` ni dah wujud (user klik character yang sama dua kali), `update: {}` (buat tak-de-apa, elak duplicate/error); kalau belum wujud, `create` row baru. `where: { sessionId_characterId: {...} }` — nama field gabungan ni datang dari `@@unique([sessionId, characterId])` dalam schema tadi.

```js
    const totalCharacters = await prisma.character.count({ where: { imageId: session.imageId } });
    const foundCount = await prisma.foundCharacter.count({ where: { sessionId } });
```
**Line 113-114** — kira: berapa banyak character total dalam puzzle ni, berapa banyak yang dah dijumpai dalam session ni setakat ni.

```js
    if (foundCount >= totalCharacters) {
      const updated = await prisma.gameSession.update({
        where: { id: sessionId },
        data: { finishedAt: new Date() },
      });
      sessionFinished = true;
      elapsedMs = updated.finishedAt.getTime() - updated.startedAt.getTime();
    }
  }
```
**Line 116-123** — kalau semua character dah dijumpai, **server sendiri** stamp `finishedAt = new Date()` (waktu sekarang). `elapsedMs` dikira dari `finishedAt.getTime() - startedAt.getTime()` (kedua-duanya timestamp dari **database**, bukan dari client) — inilah sebab client TAK BOLEH menipu masa dia.

```js
  res.json({
    found,
    characterId: character.id,
    name: character.name,
    ...(found ? { xPercent: character.xPercent, yPercent: character.yPercent } : {}),
    sessionFinished,
    elapsedMs,
  });
}
```
**Line 126-133** — hantar balik keputusan. `...(found ? {...} : {})` ialah "spread conditional" — kalau `found` true, sebarkan (spread) `{ xPercent, yPercent }` ke dalam object response (bagi client tahu lokasi sebenar untuk letak marker); kalau `false`, spread object kosong `{}` (tiada apa ditambah — koordinat sebenar KEKAL rahsia bila jawapan salah).

### `getSession` — untuk resync (optional, kalau page refresh)

```js
export async function getSession(req, res) {
  const { sessionId } = req.params;
  const session = await prisma.gameSession.findUnique({
    where: { id: sessionId },
    include: { found: { select: { characterId: true } } },
  });
  if (!session) return res.status(404).json({ error: "Session not found" });
```
**Line 139-144** — cari session, sekali dengan senarai character yang dah dijumpai (`found` — nama relation dalam schema `GameSession.found`).

```js
  const now = session.finishedAt ?? new Date();
  res.json({
    sessionId: session.id,
    startedAt: session.startedAt,
    finishedAt: session.finishedAt,
    elapsedMs: now.getTime() - session.startedAt.getTime(),
    foundCharacterIds: session.found.map((f) => f.characterId),
  });
}
```
**Line 146-153** — `now` = kalau session dah finished, guna `finishedAt` (masa dibekukan); kalau belum, guna waktu sekarang (`new Date()`) supaya `elapsedMs` sentiasa "live". `session.found.map(...)` tukar senarai `FoundCharacter` object jadi senarai id saja (lebih ringkas untuk frontend).

### `getLeaderboard`

```js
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
```
**Line 158-166** — ambil `LeaderboardEntry` untuk puzzle tu, `orderBy timeMs asc` (masa paling PANTAS/kecil dulu — sebab lagi laju lagi bagus), `take: 10` (had 10 sahaja, top 10).

### `postLeaderboard` — simpan score (masa dari server, bukan client)

```js
export async function postLeaderboard(req, res) {
  const { sessionId } = req.params;
  const { name } = req.body;

  if (typeof name !== "string" || !name.trim()) {
    return res.status(400).json({ error: "name (string) is required" });
  }
```
**Line 175-181** — ambil `sessionId` dari url, `name` dari body. Validate: mesti string dan **tak kosong** selepas `.trim()` (buang whitespace kiri-kanan).

```js
  const session = await prisma.gameSession.findUnique({ where: { id: sessionId } });
  if (!session) return res.status(404).json({ error: "Session not found" });
  if (!session.finishedAt) return res.status(400).json({ error: "Round isn't finished yet" });
```
**Line 183-185** — cari session. Kalau tak jumpa → 404. Kalau session **belum finished** (`finishedAt` masih null) → tolak submit — elak orang submit score untuk round yang belum selesai.

```js
  const timeMs = session.finishedAt.getTime() - session.startedAt.getTime();
```
**Line 187** — **ni yang paling penting dalam seluruh fail ni**: `timeMs` dikira SEMULA di sini dari data session (bukan diambil dari `req.body`). Client cuma hantar `name`, TAK PERNAH hantar masa. Jadi tak kira macam mana client cuba tipu, angka yang masuk leaderboard sentiasa jujur.

```js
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
```
**Line 189-198** — cipta row leaderboard baru. `.slice(0, 20)` had nama kepada 20 huruf (elak spam nama sangat panjang). `try/catch` sebab...

```js
    if (e.code === "P2002") {
      return res.status(409).json({ error: "A score was already submitted for this round" });
    }
    throw e;
  }
}
```
**Line 199-202** — ...`sessionId` ada `@unique` dalam schema. Kalau user cuba submit DUA KALI untuk session yang sama, Prisma throw error dengan code `P2002` ("unique constraint violation"). Kita tangkap error tu secara khusus dan hantar mesej mesra (409 = "Conflict") — bukan crash server. Kalau errornya jenis lain (bukan P2002), `throw e` semula supaya error handler global di `index.js` yang uruskan.

---

## 7. `server/src/routes/images.js`

Fail "route" cuma **hubungkan url dengan fungsi controller**. Tiada logik bisnes di sini.

```js
import { Router } from "express";
import { listImages, getImage, startSession, getLeaderboard } from "../controllers/imagesController.js";

const router = Router();
```
**Line 1-4** — `Router()` dari Express cipta satu "mini app" yang boleh ada url-url sendiri, nanti disambungkan ke app utama.

```js
router.get("/", listImages);
```
**Line 6** — bila ada `GET` request ke url ni (yang nanti akan jadi `/api/images/` sebab di-mount kat `index.js`), panggil `listImages`.

```js
router.get("/:id", getImage);
```
**Line 7** — `:id` ialah **route parameter** — bahagian url yang boleh berubah-ubah. Contoh url `/api/images/5` → `req.params.id = "5"`.

```js
router.post("/:id/start", startSession);
router.get("/:id/leaderboard", getLeaderboard);

export default router;
```
**Line 8-11** — `POST /api/images/:id/start` untuk mula session, `GET /api/images/:id/leaderboard` untuk tengok top 10. `export default` supaya `index.js` boleh import router ni.

## 8. `server/src/routes/sessions.js`

```js
import { Router } from "express";
import { getSession, checkCharacter, postLeaderboard } from "../controllers/imagesController.js";

const router = Router();

router.get("/:sessionId", getSession);
router.post("/:sessionId/check", checkCharacter);
router.post("/:sessionId/leaderboard", postLeaderboard);

export default router;
```
Sama struktur macam `images.js`, tapi untuk url yang mula dengan `/api/sessions/...`. Kita asingkan dari `images.js` sebab secara konsep dia beroperasi atas "session" (playthrough seorang user), bukan "image" (data puzzle itu sendiri) — lebih senang dibaca dan diselenggara.

## 9. `server/src/index.js` — entry point, "start" seluruh server

```js
import "dotenv/config";
```
**Line 1** — trick: import ni SAHAJA (tanpa nama variable) automatik baca fail `.env` dan isi `process.env`. Kena jadi baris **PALING ATAS** supaya semua fail lain yang guna `process.env.XXX` dapat nilai yang betul.

```js
import express from "express";
import cors from "cors";
import path from "node:path";
import { fileURLToPath } from "node:url";
import imagesRouter from "./routes/images.js";
import sessionsRouter from "./routes/sessions.js";
```
**Line 2-7** — import semua yang diperlukan. `path` dan `fileURLToPath` ialah built-in Node.js untuk uruskan path fail/folder (perlu sebab ES Modules tak ada `__dirname` secara default macam CommonJS).

```js
const __dirname = path.dirname(fileURLToPath(import.meta.url));
```
**Line 9** — trick standard untuk dapatkan path folder fail ni sendiri berada (`__dirname`), diperlukan sebab `import.meta.url` (cara ES Modules tahu lokasi fail semasa) bentuknya `file://...`, kena "convert" dulu ke path biasa.

```js
const app = express();
```
**Line 10** — cipta aplikasi Express.

```js
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
```
**Line 12** — pasang middleware CORS. `origin: ...` had SIAPA saja yang dibenarkan call API ni — hanya url yang match `CLIENT_ORIGIN` (dari `.env`), fallback ke `http://localhost:5173` kalau env var tu tak diset.

```js
app.use(express.json());
```
**Line 13** — middleware built-in Express: automatik "parse" body request yang jenis JSON, supaya kita boleh terus guna `req.body.name` dalam controller (tanpa ni, `req.body` akan `undefined`).

```js
app.use("/images", express.static(path.join(__dirname, "..", "public", "images")));
```
**Line 16** — `express.static(...)` bagi Express "serve" fail-fail dalam folder (macam web server biasa untuk fail statik). Sesiapa yang request `http://localhost:3000/images/beach.jpg` akan dapat fail dari `server/public/images/beach.jpg`. `path.join(__dirname, "..", "public", "images")` bina path penuh: naik satu folder dari `src/` (`..`), masuk `public/images/`.

```js
app.use("/api/images", imagesRouter);
app.use("/api/sessions", sessionsRouter);
```
**Line 18-19** — "mount" router-router tadi kat prefix url masing-masing. Ini sebab tadi kita cuma tulis `router.get("/", ...)` dalam `images.js` — bila digabung dengan `"/api/images"` di sini, jadi url penuh `/api/images/`.

```js
app.get("/", (req, res) => {
  res.send("Where's Waldo API is running. Try GET /api/images");
});
```
**Line 21-23** — route "root" ringkas, sekadar untuk sahkan server tengah jalan bila kau buka `http://localhost:3000` dalam browser.

```js
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Something went wrong" });
});
```
**Line 26-29** — **error handler global**. Express kenal middleware ni sebagai error handler khas sebab dia ada **4 parameter** (`err, req, res, next`). Kalau mana-mana controller `throw` error yang tak ditangkap (contoh masalah database), request akan "jatuh" ke sini automatik, log error tu di server (`console.error`), dan hantar mesej generic ke client (elak bocor detail teknikal/sensitive ke user).

```js
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server listening on http://localhost:${PORT}`));
```
**Line 32-33** — ambil port dari `.env` (fallback 3000 kalau tak diset), dan betul-betul **start** server — dari sini server mula "dengar" untuk incoming request.

---

## 10. `client/` — Frontend

### 10.1 `client/package.json`

```json
{
  "name": "wheres-waldo-client",
  "version": "1.0.0",
  "private": true,
```
**Line 1-4** — `"private": true` bagitahu npm: JANGAN sesekali `npm publish` package ni ke registry awam (ni convention untuk app, bukan library).

```json
  "type": "module",
  "scripts": {
    "dev": "vite",
```
**Line 5-7** — `npm run dev` start Vite dev server (dengan hot-reload — save fail, browser auto update tanpa refresh penuh).

```json
    "build": "vite build",
```
**Line 8** — compile semua React/JS jadi fail static (HTML/CSS/JS optimized) dalam folder `dist/`, sedia untuk deploy.

```json
    "preview": "vite preview"
  },
```
**Line 9-10** — preview hasil `build` tu secara local sebelum betul-betul deploy.

```json
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
```
**Line 12-14** — `react` = library teras (component, hooks, dsb). `react-dom` = "jambatan" antara React dan sebenar-benar DOM browser (`ReactDOM.createRoot(...)`).

```json
    "react-router-dom": "^6.26.2"
  },
```
**Line 15-16** — untuk routing (`/` vs `/play/:imageId`) tanpa perlu reload page (Single Page Application).

```json
  "devDependencies": {
    "@vitejs/plugin-react": "^4.3.1",
    "vite": "^5.4.6"
  }
}
```
**Line 17-20** — `vite` = build tool/dev server pantas. `@vitejs/plugin-react` = plugin yang bagi Vite faham JSX punya syntax.

### 10.2 `client/vite.config.js`

```js
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
});
```
`defineConfig(...)` sekadar helper untuk dapat auto-complete/type-checking. `plugins: [react()]` aktifkan sokongan JSX. `server.port: 5173` tetapkan dev server jalan kat port ni (default Vite memang 5173, kita tulis explicit sekadar jelas).

### 10.3 `client/index.html`

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Where's Waldo</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```
Ni **satu-satunya** fail HTML sepanjang app ni (sebab SPA — Single Page Application). `<div id="root"></div>` — React nanti "suntik" seluruh UI ke dalam div kosong ni. `<script type="module" src="/src/main.jsx">` — load fail JS/JSX kita, `type="module"` bagi browser faham `import`/`export` syntax terus.

### 10.4 `client/.env.example`

```
VITE_API_URL=http://localhost:3000
```
Url backend. **Kena** start dengan prefix `VITE_` — Vite hanya "expose" environment variable yang bermula `VITE_` ke kod frontend (sebarang env var lain disembunyikan atas sebab keselamatan, elak secret bocor ke browser).

---

## 11. `client/src/main.jsx` — entry point React

```jsx
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import "./index.css";
```
**Line 1-5** — import React teras, `ReactDOM` untuk render ke browser, `BrowserRouter` untuk routing, komponen `App` kita, dan fail CSS (Vite automatik "inject" CSS ni ke page bila di-import macam ni).

```jsx
ReactDOM.createRoot(document.getElementById("root")).render(
```
**Line 7** — `document.getElementById("root")` cari `<div id="root">` dalam `index.html` tadi. `createRoot(...)` cipta "root" React di situ. `.render(...)` betul-betul lukis UI ke dalamnya.

```jsx
  <React.StrictMode>
```
**Line 8** — mode khas development sahaja: React sengaja render component DUA KALI untuk bantu detect "side effect" yang tak selamat (contoh state yang tak dijaga betul). Tak affect production build.

```jsx
    <BrowserRouter>
      <App />
    </BrowserRouter>
```
**Line 9-11** — bungkus `<App />` dengan `<BrowserRouter>` supaya semua component dalam `App` boleh guna hook routing (`useParams`, `<Link>`, dsb) — tanpa ni, routing tak akan berfungsi.

```jsx
  </React.StrictMode>
);
```
**Line 12-13** — tutup tag.

---

## 12. `client/src/api/waldoApi.js` — semua fungsi untuk call backend

Fail ni "wrap" `fetch()` supaya page-page lain tak perlu tulis boilerplate URL/header berulang-ulang.

```js
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
```
**Line 1** — `import.meta.env.VITE_API_URL` cara Vite bagi kita baca environment variable (dari fail `.env`) di dalam kod frontend. Fallback ke `localhost:3000` kalau tak diset.

```js
async function request(path, options) {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
```
**Line 3-7** — fungsi helper generic. `fetch(url, config)` ialah cara browser buat HTTP request. Kita gabung `API_URL` + `path` (contoh `/api/images`) jadi url penuh. `headers: {"Content-Type": "application/json"}` bagitahu server yang body request (kalau ada) berformat JSON. `...options` — spread apa-apa config tambahan yang caller bagi (contoh `method: "POST"`, `body: ...`) — ni override/tambah kat atas default kita.

```js
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed: ${res.status}`);
  }
  return res.json();
}
```
**Line 8-12** — `res.ok` = `true` kalau status HTTP 200-299 (berjaya). Kalau tak ok (contoh 404, 500), cuba baca mesej error dari body (`.catch(() => ({}))` — kalau body pun tak boleh di-parse sebagai JSON, fallback ke object kosong supaya tak crash), lepas tu `throw` satu Error supaya pemanggil fungsi ni (dalam component) boleh tangkap dengan `try/catch`. Kalau berjaya, return hasil JSON.

```js
export const getImages = () => request("/api/images");
```
**Line 14** — arrow function ringkas, "shortcut" untuk `request("/api/images")` (default method `GET`).

```js
export const getImage = (id) => request(`/api/images/${id}`);
```
**Line 16** — sama, tapi dengan `id` disisipkan dalam url (template literal).

```js
export const startSession = (imageId) =>
  request(`/api/images/${imageId}/start`, { method: "POST" });
```
**Line 19-20** — `POST` request untuk mula session. Tiada body sebab server tak perlukan apa-apa data dari client untuk ni (server sendiri tahu waktu sekarang).

```js
export const checkCharacter = (sessionId, characterId, xPercent, yPercent) =>
  request(`/api/sessions/${sessionId}/check`, {
    method: "POST",
    body: JSON.stringify({ characterId, xPercent, yPercent }),
  });
```
**Line 22-26** — `JSON.stringify(...)` tukar object JS jadi teks JSON (`fetch` tak boleh hantar object JS terus, kena string). Server nanti "un-stringify" balik guna `express.json()` middleware (ingat tak, `app.use(express.json())` dalam `index.js`?).

```js
export const getLeaderboard = (imageId) => request(`/api/images/${imageId}/leaderboard`);

export const postLeaderboard = (sessionId, name) =>
  request(`/api/sessions/${sessionId}/leaderboard`, {
    method: "POST",
    body: JSON.stringify({ name }),
  });
```
**Line 28-33** — perhatikan `postLeaderboard` **hanya** hantar `name`, TAK hantar masa — sebab server yang kira masa (macam kita dah bincang dalam controller tadi).

---

## 13. `client/src/App.jsx` — routing: url mana bagi page mana

```jsx
import { Routes, Route, Link } from "react-router-dom";
import ImageSelect from "./pages/ImageSelect.jsx";
import Game from "./pages/Game.jsx";
```
**Line 1-3** — `Routes`/`Route` untuk definekan url ↔ component mapping. `Link` = pengganti `<a>` untuk navigate TANPA reload penuh page (ciri utama SPA).

```jsx
export default function App() {
  return (
    <div className="app">
      <header className="app-header">
        <Link to="/" className="logo">
          🔍 Where's Waldo
        </Link>
      </header>
```
**Line 5-11** — header yang muncul pada SEMUA page (sebab dia di luar `<Routes>`). `<Link to="/">` — klik logo balik ke halaman utama.

```jsx
      <main>
        <Routes>
          <Route path="/" element={<ImageSelect />} />
          <Route path="/play/:imageId" element={<Game />} />
        </Routes>
      </main>
```
**Line 12-17** — `<Routes>` macam "switch statement": tengok url semasa browser, papar SATU `<Route>` je yang match. `path="/"` → papar `<ImageSelect />`. `path="/play/:imageId"` → papar `<Game />`, dan `:imageId` bahagian boleh berubah (contoh `/play/1`, `/play/2`) — komponen `Game` nanti baca nilai ni guna hook `useParams()`.

```jsx
    </div>
  );
}
```
**Line 18-20** — tutup tag.

---

## 14. `client/src/pages/ImageSelect.jsx` — halaman pilih puzzle

```jsx
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getImages } from "../api/waldoApi.js";
```
**Line 1-3** — `useState` = simpan data yang boleh berubah dalam component (bila berubah, React auto re-render UI). `useEffect` = jalankan kod "side effect" (contoh fetch data) pada masa tertentu (contoh: sekali sahaja bila component pertama kali muncul).

```jsx
export default function ImageSelect() {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
```
**Line 5-8** — 3 "state": `images` (senarai puzzle, mula kosong `[]`), `loading` (mula `true` sebab kita baru je nak fetch), `error` (mula `null`, kalau ada masalah nanti diisi dengan mesej). Setiap `useState` return sepasang `[nilai_semasa, fungsi_untuk_ubah_nilai]`.

```jsx
  useEffect(() => {
    getImages()
      .then(setImages)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);
```
**Line 10-15** — `useEffect(fn, [])` — array kosong `[]` sebagai dependency bermaksud: jalankan `fn` ni **SEKALI SAHAJA**, bila component pertama kali muncul di skrin (setara "on mount" dalam istilah React). Panggil `getImages()` (dari `waldoApi.js`), bila berjaya (`.then`) terus `setImages(hasilnya)` — `setImages` sebenarnya fungsi yang sama struktur dengan `(data) => setImages(data)`, tapi sebab bentuk fungsi tu terima SATU parameter dan terus pass ke `setImages`, boleh ringkaskan jadi `.then(setImages)`. `.catch` tangkap error, simpan mesej dia. `.finally` — apa-apa jua keputusan, set `loading` ke `false` (dah habis loading).

```jsx
  if (loading) return <p className="status">Loading puzzles…</p>;
  if (error) return <p className="status error">Couldn't load puzzles: {error}</p>;
  if (images.length === 0) return <p className="status">No puzzles yet — run the seed script.</p>;
```
**Line 17-19** — "early return" berdasarkan state: kalau masih loading, papar teks loading je (tak papar apa-apa lagi). Kalau ada error, papar mesej error. Kalau tiada puzzle (database masih kosong), bagitahu user run seed script.

```jsx
  return (
    <div className="image-select">
      <h1>Choose a puzzle</h1>
      <div className="image-grid">
        {images.map((img) => (
          <Link to={`/play/${img.id}`} key={img.id} className="image-card">
```
**Line 21-25** — kalau sampai sini (tiada loading/error/kosong), papar grid puzzle. `.map(...)` tukar setiap object `img` jadi satu elemen JSX. `key={img.id}` **wajib** dalam React bila `.map()` — React guna `key` untuk track elemen mana yang berubah/dibuang/ditambah dengan efisien. `<Link to={`/play/${img.id}`}>` — klik card ni navigate ke `/play/1` (contohnya), yang akan papar component `Game`.

```jsx
            <img src={`${import.meta.env.VITE_API_URL}${img.src}`} alt={img.title} />
```
**Line 26** — gambar thumbnail. `img.src` dari database contoh `/images/beach.jpg`, digabung dengan `VITE_API_URL` (contoh `http://localhost:3000`) jadi url penuh — sebab gambar ni disimpan/served oleh **backend**, bukan frontend.

```jsx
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
```
**Line 27-35** — papar tajuk puzzle dan berapa character kena cari. Tutup semua tag.

---

## 15. `client/src/components/TargetingBox.jsx` — kotak dashed + dropdown

```jsx
import { useEffect, useRef } from "react";
```
**Line 1** — `useRef` — cara simpan "rujukan" terus ke satu elemen DOM (di sini, elemen `<div>` kotak targeting ni), supaya boleh check "adakah klik ni jatuh DALAM atau LUAR kotak ni".

```jsx
export default function TargetingBox({ x, y, characters, onGuess, onClose }) {
  const boxRef = useRef(null);
```
**Line 6-7** — component ni terima "props" (parameter dari parent, `Game.jsx`): `x`/`y` (kedudukan klik dalam peratus), `characters` (senarai character belum jumpa), `onGuess` (fungsi bila user pilih satu character), `onClose` (fungsi bila kotak ni patut ditutup). `boxRef` mula `null`, akan "terisi" automatik oleh React lepas render (`ref={boxRef}` di JSX bawah nanti).

```jsx
  useEffect(() => {
    function handleOutsideClick(e) {
      if (boxRef.current && !boxRef.current.contains(e.target)) {
        onClose();
      }
    }
```
**Line 9-14** — bila component ni muncul, kita nak "dengar" untuk sebarang klik di mana-mana pada page. `boxRef.current` — nilai SEBENAR elemen DOM (`ref.current`, bukan `ref` je). `.contains(e.target)` — cek adakah elemen yang diklik (`e.target`) berada DALAM kotak targeting ni. `!...contains(...)` = kalau klik tu LUAR kotak, panggil `onClose()` (bagitahu parent, "tutup kotak ni").

```jsx
    const id = setTimeout(() => document.addEventListener("mousedown", handleOutsideClick), 0);
    return () => {
      clearTimeout(id);
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [onClose]);
```
**Line 16-21** — `setTimeout(..., 0)` trick: pasang event listener SELEPAS event klik semasa (yang buka kotak ni) siap "selesai" — kalau tak, klik yang BUKA kotak tu sendiri akan terus tercetus sebagai "klik luar" dan terus tutup balik kotak dalam sepersekian saat (bug biasa untuk popover/dropdown). `return () => {...}` — fungsi "cleanup" React panggil bila component ni **dibuang** dari skrin (contoh user pilih character atau klik luar) — kita buang event listener tu supaya tak "bocor memori" (memory leak) dan tak dengar klik lagi selepas kotak dah tak wujud. `[onClose]` sebagai dependency — kalau `onClose` (function dari parent) berubah, effect ni akan jalan semula.

```jsx
  return (
    <div ref={boxRef} className="targeting-box" style={{ left: `${x}%`, top: `${y}%` }}>
```
**Line 24-25** — `ref={boxRef}` — sambungkan `boxRef` tadi ke elemen `<div>` ni secara automatik (React punya cara "dapat" rujukan DOM). `style={{ left: `${x}%`, top: `${y}%` }}` — kedudukan kotak ni pada gambar, guna peratus (padan dengan `xPercent`/`yPercent` yang kita hantar ke server tadi).

```jsx
      <div className="targeting-box-square" />
```
**Line 26** — elemen kosong sekadar untuk lukis kotak dashed (styling penuh dalam `index.css`).

```jsx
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
```
**Line 27-36** — senarai character (yang BELUM dijumpai lagi, sebab `Game.jsx` yang pass `remainingCharacters`) sebagai butang. Bila diklik, panggil `onGuess(c.id)` — bagitahu parent "user rasa ni character `c`". `onClick={() => onGuess(c.id)}` — kena bungkus dalam arrow function (bukan `onClick={onGuess(c.id)}`) sebab kalau tidak, `onGuess(c.id)` akan terus dipanggil semasa render (bukan bila diklik).

---

## 16. `client/src/components/CharacterList.jsx` — checklist di sisi

```jsx
export default function CharacterList({ characters, foundIds }) {
  return (
    <ul className="character-list">
      {characters.map((c) => {
        const isFound = foundIds.includes(c.id);
```
**Line 1-5** — terima `characters` (semua nama character puzzle ni) dan `foundIds` (array id yang dah jumpa). `foundIds.includes(c.id)` — cek adakah id character ni ADA dalam senarai yang dah jumpa.

```jsx
        return (
          <li key={c.id} className={isFound ? "found" : ""}>
            {isFound ? "✅" : "🔎"} {c.name}
          </li>
        );
      })}
    </ul>
  );
}
```
**Line 6-13** — papar setiap nama character dengan emoji berbeza (✅ kalau dah jumpa, 🔎 kalau belum), dan `className={isFound ? "found" : ""}` — bagi CSS class `"found"` (yang buat teks jadi strikethrough kelabu, lihat `index.css`) hanya kalau dah jumpa.

---

## 17. `client/src/pages/Game.jsx` — halaman utama game (paling kompleks)

```jsx
import { useEffect, useRef, useState, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
```
**Line 1-2** — `useCallback` = hook untuk "cache" satu fungsi supaya dia tak dicipta semula setiap kali component re-render (optimization). `useParams()` = hook dari react-router untuk baca route parameter dari url (contoh `:imageId` yang kita definekan dalam `App.jsx`).

```jsx
import {
  getImage,
  startSession,
  checkCharacter,
  getLeaderboard,
  postLeaderboard,
} from "../api/waldoApi.js";
import CharacterList from "../components/CharacterList.jsx";
import TargetingBox from "../components/TargetingBox.jsx";
```
**Line 3-11** — import semua fungsi API dan komponen anak yang diperlukan.

```jsx
export default function Game() {
  const { imageId } = useParams();
```
**Line 13-14** — `useParams()` return object semua route param. `{ imageId }` = destructuring, ambil terus nilai `imageId` (dari url contoh `/play/1` → `imageId = "1"`).

```jsx
  const imgRef = useRef(null);
```
**Line 15** — rujukan ke elemen `<img>` gambar puzzle — perlu untuk dapatkan saiz/kedudukan sebenar gambar tu bila user klik (`getBoundingClientRect()` nanti).

```jsx
  const [image, setImage] = useState(null);
  const [sessionId, setSessionId] = useState(null);
  const [serverStartedAt, setServerStartedAt] = useState(null);
```
**Line 17-19** — 3 state permulaan: `image` (data puzzle dari server, mula `null` sebab belum load), `sessionId` (id session dari server, mula `null`), `serverStartedAt` (timestamp waktu session mula, dalam bentuk angka milisaat supaya senang dikira).

```jsx
  const [foundIds, setFoundIds] = useState([]);
  const [foundMarkers, setFoundMarkers] = useState([]); // [{characterId, name, xPercent, yPercent}]
  const [targetBox, setTargetBox] = useState(null); // {xPercent, yPercent}
  const [wrongFlash, setWrongFlash] = useState(null);
```
**Line 21-24** — `foundIds`: senarai id character yang dah jumpa (untuk CharacterList tahu mana nak tandakan ✅). `foundMarkers`: senarai penuh maklumat marker hijau kat gambar (perlu name+koordinat sekali untuk lukis). `targetBox`: kedudukan kotak targeting SEMASA (kalau `null` = tak ada kotak dipapar). `wrongFlash`: kedudukan marker merah sementara bila salah teka.

```jsx
  const [displayMs, setDisplayMs] = useState(0); // for the live ticking display only
  const [finalElapsedMs, setFinalElapsedMs] = useState(null); // authoritative, from server
  const [finished, setFinished] = useState(false);
```
**Line 26-28** — `displayMs`: nombor yang "berdenyut" (ticking) untuk paparan timer semasa main — sekadar kosmetik. `finalElapsedMs`: masa SEBENAR yang server bagi bila round tamat — ni yang betul-betul disimpan/dipapar sebagai score akhir. `finished`: `true` bila semua character dah jumpa.

```jsx
  const [nameInput, setNameInput] = useState("");
  const [leaderboard, setLeaderboard] = useState([]);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState(null);
```
**Line 30-33** — `nameInput`: teks yang ditaip user dalam form nama. `leaderboard`: senarai top 10 score. `submitted`: `true` selepas score berjaya dihantar (untuk tukar form → papar leaderboard). `error`: mesej error kalau ada apa-apa gagal.

```jsx
  useEffect(() => {
    let cancelled = false;
```
**Line 36-37** — `cancelled` flag: elak "race condition" — kalau user tinggalkan page ni (contoh navigate balik) SEBELUM fetch selesai, kita nak stop terus `setImage(...)` dipanggil pada component yang dah "mati" (React akan warning/error kalau cuba update state component yang dah unmount).

```jsx
    getImage(imageId)
      .then((data) => {
        if (cancelled) return;
        setImage(data);
        return startSession(imageId);
      })
```
**Line 38-43** — mula-mula ambil detail puzzle (`getImage`). Bila dapat, kalau belum `cancelled`, simpan dalam state, DAN terus `return startSession(imageId)` — ni "chain" satu lagi async call selepas yang pertama siap (bukan run serentak — kita nak pastikan `image` data dah wujud dulu sebelum start "jam").

```jsx
      .then((session) => {
        if (cancelled || !session) return;
        setSessionId(session.sessionId);
        setServerStartedAt(new Date(session.startedAt).getTime());
      })
```
**Line 44-48** — `.then` kedua ni terima hasil `startSession(...)` (sebab kita `return` dia tadi — ini "chaining" Promise). Simpan `sessionId`, dan tukar `session.startedAt` (yang datang dari server sebagai string ISO date) jadi objek `Date`, lepas tu `.getTime()` jadi nombor milisaat (senang untuk kira `Date.now() - serverStartedAt` nanti).

```jsx
      .catch((e) => setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [imageId]);
```
**Line 49-53** — kalau mana-mana bahagian chain di atas gagal (network error, 404, dsb), tangkap dan simpan mesej error. `return () => { cancelled = true; }` — fungsi cleanup: bila component ni unmount (contoh user tukar puzzle), set `cancelled = true` supaya sebarang `.then()` yang masih "in-flight" tak update state lagi. `[imageId]` — effect ni run semula setiap kali `imageId` berubah (contoh user main puzzle lain).

```jsx
  useEffect(() => {
    if (!serverStartedAt || finished) return;
    const interval = setInterval(() => setDisplayMs(Date.now() - serverStartedAt), 200);
    return () => clearInterval(interval);
  }, [serverStartedAt, finished]);
```
**Line 58-62** — effect KEDUA, berasingan tujuan: timer visual. Kalau `serverStartedAt` belum ada (session belum start) ATAU `finished` (round dah tamat), tak buat apa-apa. Kalau tidak, `setInterval(...)` update `displayMs` setiap 200 milisaat (5 kali sesaat — cukup smooth untuk mata tapi tak terlalu banyak re-render). Cleanup `clearInterval(interval)` — WAJIB, kalau tak, interval ni akan terus jalan walaupun component dah tak dipapar (memory leak + bug).

```jsx
  useEffect(() => {
    if (finished) {
      getLeaderboard(imageId).then(setLeaderboard).catch(() => {});
    }
  }, [finished, imageId]);
```
**Line 64-68** — effect KETIGA: bila `finished` bertukar jadi `true`, fetch leaderboard terkini (untuk dipaparkan dalam modal kemenangan). `.catch(() => {})` — kalau gagal, sekadar diamkan (tak critical, leaderboard boleh kosong je kalau gagal load).

```jsx
  const remainingCharacters = image
    ? image.characters.filter((c) => !foundIds.includes(c.id))
    : [];
```
**Line 70-72** — BUKAN state (tiada `useState`), ni "derived value" — dikira semula setiap kali component render, berdasarkan `image` dan `foundIds` yang sedia ada. Kalau `image` dah load, filter character yang **BELUM** ada dalam `foundIds`; kalau `image` masih `null`, guna array kosong.

```jsx
  const handleImageClick = useCallback(
    (e) => {
      if (finished || remainingCharacters.length === 0) return;
```
**Line 76-78** — fungsi dipanggil bila user klik gambar. Kalau round dah `finished` atau semua character dah jumpa (`remainingCharacters.length === 0`), buat tak-de-apa (elak buka kotak targeting bila takde apa nak dicari lagi).

```jsx
      const rect = imgRef.current.getBoundingClientRect();
```
**Line 79** — `getBoundingClientRect()` — method browser bawaan, bagi kita kedudukan & saiz SEBENAR elemen `<img>` tu pada skrin SEMASA (bergantung skrin device, zoom, scroll, dsb). Return object `{ left, top, width, height, ... }`.

```jsx
      const xPercent = ((e.clientX - rect.left) / rect.width) * 100;
      const yPercent = ((e.clientY - rect.top) / rect.height) * 100;
```
**Line 82-83** — **NI JAWAPAN kepada keperluan "normalize koordinat"** dalam brief TOP. `e.clientX`/`e.clientY` = kedudukan klik relatif ke seluruh viewport browser. `e.clientX - rect.left` = kedudukan klik relatif ke SISI KIRI gambar (dalam pixel). Bahagi dengan `rect.width` (lebar gambar SEMASA di skrin) → dapat nisbah 0 hingga 1. Darab 100 → jadi peratus 0-100. Formula ni sama tak kira gambar dipapar besar (desktop) atau kecil (phone) — hasil peratus akan SAMA untuk titik yang sama pada gambar.

```jsx
      setTargetBox({ xPercent, yPercent });
    },
    [finished, remainingCharacters.length]
  );
```
**Line 84-87** — simpan kedudukan ni dalam state `targetBox` — ni yang trigger `TargetingBox` component dipaparkan (rujuk JSX di bawah, `{targetBox && <TargetingBox .../>}`). `useCallback(fn, [deps])` — "cache" fungsi ni, hanya cipta versi BARU kalau `finished` atau `remainingCharacters.length` berubah (optimization, elak `<img onClick={...}>` dapat fungsi baru setiap render yang boleh buang cache React dalaman).

```jsx
  const handleGuess = async (characterId) => {
    if (!targetBox || !sessionId) return;
    const { xPercent, yPercent } = targetBox;
    setTargetBox(null);
```
**Line 89-92** — dipanggil bila user pilih satu nama character dari dropdown. Kalau tiada `targetBox` atau `sessionId` (situasi tak sepatutnya berlaku, tapi jaga-jaga), berhenti. Ambil koordinat dari `targetBox`, lepas tu **terus tutup kotak** (`setTargetBox(null)`) — supaya UI terus responsive walaupun request ke server masih "in-flight".

```jsx
    try {
      const result = await checkCharacter(sessionId, characterId, xPercent, yPercent);
```
**Line 94-95** — hantar request ke server: "sessionId ni, characterId ni, klik kat sini — betul ke?" `await` — tunggu jawapan server sebelum sambung ke line bawah.

```jsx
      if (result.found) {
        setFoundIds((ids) => [...ids, result.characterId]);
```
**Line 96-97** — kalau betul, tambah `characterId` tu ke dalam senarai `foundIds`. `(ids) => [...ids, result.characterId]` — bentuk "functional update": guna nilai LAMA `ids`, `...ids` sebarkan (spread) semua elemen sedia ada, tambah satu baru kat hujung. Cara ni **lebih selamat** berbanding `setFoundIds([...foundIds, ...])` terus, sebab elak masalah "stale closure" kalau ada banyak update state berturut-turut pantas.

```jsx
        setFoundMarkers((markers) => [
          ...markers,
          { characterId: result.characterId, name: result.name, xPercent: result.xPercent, yPercent: result.yPercent },
        ]);
```
**Line 98-101** — sama konsep, tambah marker baru (dengan koordinat SEBENAR yang server bagi balik — ingat, server hanya bagi `xPercent`/`yPercent` sebenar bila `found: true`) ke senarai `foundMarkers`.

```jsx
        if (result.sessionFinished) {
          setFinalElapsedMs(result.elapsedMs);
          setFinished(true);
        }
```
**Line 102-105** — kalau server bagitahu round ni dah `sessionFinished` (semua character dah jumpa), simpan masa akhir (`elapsedMs`, dari server) dan tukar `finished` jadi `true` — ni trigger modal kemenangan muncul.

```jsx
      } else {
        setWrongFlash({ xPercent, yPercent });
        setTimeout(() => setWrongFlash(null), 600);
      }
```
**Line 106-109** — kalau SALAH, papar marker merah sekejap kat tempat klik (`setWrongFlash(...)`), lepas tu selepas 600 milisaat (0.6 saat), padam balik (`setWrongFlash(null)`) — ni bagi kesan "flash" visual sebagai feedback salah.

```jsx
    } catch (e) {
      setError(e.message);
    }
  };
```
**Line 110-113** — kalau request ke server itu sendiri gagal (contoh network down), tangkap dan papar error.

```jsx
  const handleSubmitScore = async (e) => {
    e.preventDefault();
```
**Line 115-116** — dipanggil bila form nama di-submit. `e.preventDefault()` — WAJIB untuk `<form onSubmit>` dalam React, elak browser buat "default behaviour" dia (reload seluruh page bila form submit — tingkah laku HTML asal yang kita TAK nak dalam SPA).

```jsx
    if (!nameInput.trim() || !sessionId) return;
    try {
      await postLeaderboard(sessionId, nameInput.trim());
      setSubmitted(true);
      getLeaderboard(imageId).then(setLeaderboard).catch(() => {});
    } catch (e) {
      setError(e.message);
    }
  };
```
**Line 117-125** — kalau nama kosong (`.trim()` buang whitespace, kalau hasil kosong = falsy), berhenti. Hantar nama ke server (ingat: masa TAK dihantar, server yang kira). Bila berjaya, `setSubmitted(true)` (untuk tukar UI dari form ke senarai leaderboard) dan fetch semula leaderboard terkini (supaya score kita sendiri terus muncul dalam senarai).

```jsx
  if (error) return <p className="status error">{error}</p>;
  if (!image || !sessionId) return <p className="status">Loading…</p>;
```
**Line 127-128** — early return macam biasa: kalau ada error, papar je mesej error. Kalau `image` atau `sessionId` belum sedia (masih tunggu fetch), papar "Loading…".

```jsx
  const secondsToShow = ((finished ? finalElapsedMs : displayMs) / 1000).toFixed(1);
```
**Line 130** — nilai untuk dipaparkan pada timer: kalau `finished`, guna `finalElapsedMs` (angka BEKU dari server); kalau masih main, guna `displayMs` (angka yang "berdenyut" tiap 200ms). Bahagi 1000 (tukar milisaat → saat), `.toFixed(1)` bulatkan ke 1 titik perpuluhan (contoh "12.3").

```jsx
  return (
    <div className="game">
      <div className="game-topbar">
        <Link to="/">← Choose another puzzle</Link>
        <h1>{image.title}</h1>
        <span className="timer">⏱ {secondsToShow}s</span>
      </div>
```
**Line 132-138** — bar atas: link balik ke pilih puzzle, tajuk puzzle semasa, dan paparan timer.

```jsx
      <div className="game-body">
        <CharacterList characters={image.characters} foundIds={foundIds} />
```
**Line 140-141** — papar komponen `CharacterList` (checklist di sisi), pass senarai character penuh dan senarai id yang dah jumpa.

```jsx
        <div className="image-wrapper">
          <img
            ref={imgRef}
            src={`${import.meta.env.VITE_API_URL}${image.src}`}
            alt={image.title}
            onClick={handleImageClick}
            className="puzzle-image"
          />
```
**Line 143-150** — gambar puzzle sebenar. `ref={imgRef}` — sambungkan `imgRef` (yang kita cipta di atas) ke elemen ni, supaya `handleImageClick` boleh guna `imgRef.current.getBoundingClientRect()`. `onClick={handleImageClick}` — bila diklik, panggil fungsi tadi.

```jsx
          {foundMarkers.map((m) => (
            <div
              key={m.characterId}
              className="marker found-marker"
              style={{ left: `${m.xPercent}%`, top: `${m.yPercent}%` }}
              title={m.name}
            />
          ))}
```
**Line 152-159** — untuk SETIAP marker yang dah jumpa, lukis satu `<div>` bulatan hijau (styling dari CSS) di kedudukan tepat tu. `title={m.name}` — bagi tooltip bila hover mouse (native HTML `title` attribute).

```jsx
          {wrongFlash && (
            <div
              className="marker wrong-marker"
              style={{ left: `${wrongFlash.xPercent}%`, top: `${wrongFlash.yPercent}%` }}
            />
          )}
```
**Line 161-166** — `{wrongFlash && (...)}` — pattern "conditional rendering" dalam JSX: kalau `wrongFlash` bernilai `null` (falsy), JSX tak papar apa-apa. Kalau ada nilai (object), papar `<div>` marker merah tu.

```jsx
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
```
**Line 168-178** — sama konsep, kalau `targetBox` ada nilai, papar komponen `TargetingBox`, pass semua props yang dia perlukan (kedudukan, senarai character, dan DUA fungsi callback: `onGuess` untuk bila dipilih, `onClose` untuk bila ditutup dari luar).

```jsx
      {finished && (
        <div className="win-modal-backdrop">
          <div className="win-modal">
            <h2>🎉 You found everyone!</h2>
            <p>Time: {secondsToShow}s</p>
```
**Line 180-184** — kalau `finished`, papar modal kemenangan (overlay gelap + kad putih di tengah), papar masa akhir.

```jsx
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
```
**Line 186-198** — ternary `{cond ? A : B}`: kalau BELUM `submitted`, papar form nama. `value={nameInput}` + `onChange={(e) => setNameInput(e.target.value)}` — ni yang dipanggil "controlled input" dalam React: nilai input SENTIASA dikawal oleh state `nameInput`, setiap kali user taip, `onChange` update state, React re-render input dengan nilai terkini.

```jsx
              <ol className="leaderboard">
                {leaderboard.map((entry) => (
                  <li key={entry.id}>
                    {entry.name} — {(entry.timeMs / 1000).toFixed(1)}s
                  </li>
                ))}
              </ol>
            )}
```
**Line 199-206** — kalau `submitted` dah `true`, papar senarai leaderboard sebaliknya. `<ol>` = ordered list (ada nombor 1, 2, 3 automatik).

```jsx
            <Link to="/">Play another puzzle</Link>
          </div>
        </div>
      )}
    </div>
  );
}
```
**Line 208-214** — link untuk balik ke halaman pilih puzzle, dan tutup semua tag.

---

## 18. `client/src/index.css` — semua styling

Fail ni murni CSS (bukan logik), jadi tak perlu line-by-line. Struktur dia:

- **Reset & base** (`* { box-sizing: border-box }`, `body { ... }`) — asas typography/warna latar.
- **`.app-header`, `.logo`** — bar atas merah dengan logo.
- **`.image-grid`, `.image-card`** — grid untuk halaman pilih puzzle (`ImageSelect.jsx`).
- **`.game-topbar`, `.game-body`, `.character-list`** — layout halaman `Game.jsx`.
- **`.image-wrapper`, `.puzzle-image`, `.marker`, `.found-marker`, `.wrong-marker`** — `position: relative` pada wrapper + `position: absolute` pada marker ialah trick CSS supaya marker boleh diletak TEPAT pada mana-mana titik `left/top` dalam peratus, relatif kepada gambar (bukan relatif kepada seluruh page).
- **`.targeting-box*`** — styling kotak dashed + dropdown dari `TargetingBox.jsx`.
- **`.win-modal-backdrop`, `.win-modal`** — modal kemenangan (overlay penuh skrin + kad di tengah).

Kalau kau nak, aku boleh buat sesi berasingan terangkan CSS positioning (`relative`/`absolute`) tu secara lebih details — tapi tu bukan bahagian "logik app", jadi tak masuk detail line-by-line di sini.

---

---

## 19. Setup PostgreSQL kat Ubuntu (step-by-step)

### 19.1 Install PostgreSQL

```bash
sudo apt update
sudo apt install postgresql postgresql-contrib -y
```
`postgresql` = engine database sebenar + command `psql`. `postgresql-contrib` = extension tambahan yang berguna (tak wajib tapi disyorkan).

### 19.2 Pastikan service PostgreSQL jalan

```bash
sudo systemctl status postgresql
```
Kalau tak "active (running)", start dia:

```bash
sudo systemctl start postgresql
sudo systemctl enable postgresql   # auto-start bila boot
```

### 19.3 Masuk sebagai user `postgres` (superuser default)

```bash
sudo -i -u postgres
psql
```
Bila install, PostgreSQL cipta satu OS user + DB role bernama `postgres` (superuser). `sudo -i -u postgres` "menjadi" user tu buat sementara, `psql` buka shell interaktif untuk PostgreSQL.

### 19.4 Cipta role (user) + database untuk project ni

Dalam shell `psql` (prompt akan jadi `postgres=#`):

```sql
CREATE USER waldo_user WITH PASSWORD 'letak_password_kau_sendiri';
CREATE DATABASE wheres_waldo OWNER waldo_user;
GRANT ALL PRIVILEGES ON DATABASE wheres_waldo TO waldo_user;
```
- `CREATE USER ... WITH PASSWORD ...` — cipta akaun database berasingan untuk app ni (**jangan** guna user `postgres` terus untuk app — bahaya kalau bocor, dia superuser).
- `CREATE DATABASE ... OWNER waldo_user` — cipta database `wheres_waldo`, dan `waldo_user` jadi pemilik dia.
- `GRANT ALL PRIVILEGES ...` — pastikan `waldo_user` ada akses penuh baca/tulis ke database ni.

Keluar dari `psql`:

```sql
\q
```

Keluar dari user `postgres`, balik ke user biasa kau:

```bash
exit
```

### 19.5 Test connection

```bash
psql -h localhost -U waldo_user -d wheres_waldo
```
`-h localhost` — sambung guna TCP (bukan "socket" tempatan default) — ni penting supaya cara sambungan SAMA macam apa yang Prisma akan guna nanti. Kalau berjaya, dia akan minta password, lepas tu masuk ke prompt `wheres_waldo=>`. Kalau berjaya sampai sini, config kau dah betul. `\q` untuk keluar.

> **Kalau kena error "Peer authentication failed" atau "password authentication failed":**
> PostgreSQL kat Ubuntu kadang default guna `peer` authentication untuk local socket
> (bukan password). Edit fail `pg_hba.conf`:
> ```bash
> sudo find / -name "pg_hba.conf" 2>/dev/null
> sudo nano /etc/postgresql/<versi>/main/pg_hba.conf
> ```
> Cari baris macam ni:
> ```
> local   all             all                                     peer
> ```
> Tukar `peer` jadi `md5` (atau `scram-sha-256` untuk versi PostgreSQL lebih baru):
> ```
> local   all             all                                     md5
> ```
> Simpan, lepas tu restart:
> ```bash
> sudo systemctl restart postgresql
> ```

### 19.6 Isi `DATABASE_URL` dalam `server/.env`

```
DATABASE_URL="postgresql://waldo_user:letak_password_kau_sendiri@localhost:5432/wheres_waldo?schema=public"
```
Padankan `waldo_user` dan password dengan apa yang kau cipta tadi. `5432` ialah port default PostgreSQL (biasanya tak berubah kalau install standard).

### 19.7 Jalankan migration Prisma (cipta table sebenar dalam database)

```bash
cd server
npm install
npx prisma migrate dev --name init
```
Command ni baca `prisma/schema.prisma`, bandingkan dengan struktur database SEMASA (kosong buat kali pertama), dan generate + jalankan SQL untuk cipta semua table (`Image`, `Character`, `GameSession`, `FoundCharacter`, `LeaderboardEntry`). `--name init` sekadar label untuk migration pertama ni (Prisma simpan sejarah dalam folder `prisma/migrations/`).

### 19.8 Isi data contoh

```bash
npm run seed
```

### 19.9 Sahkan guna Prisma Studio (optional tapi sangat membantu)

```bash
npx prisma studio
```
Ni buka GUI dalam browser (`http://localhost:5555`) — kau boleh tengok terus table `Image`, `Character`, dsb, dan pastikan data seed tu betul-betul masuk.

---
