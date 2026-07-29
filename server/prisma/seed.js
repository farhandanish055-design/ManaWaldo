
import { PrismaClient } from "@prisma/client";
 
const prisma = new PrismaClient();
 
// NOTE: xPercent/yPercent are % positions of the character's center on the
// image (0-100). Update these to match wherever your characters actually
// are in the images you put in server/public/images.
async function main() {
  await prisma.leaderboardEntry.deleteMany();
  await prisma.character.deleteMany();
  await prisma.image.deleteMany();
 
  await prisma.image.create({
    data: {
      title: "Beach Day",
      src: "/images/beach.jpg",
      width: 1600,
      height: 1000,
      characters: {
        create: [
          { name: "Waldo", xPercent: 24.0, yPercent: 63.0, tolerance: 3 },
          { name: "Wenda", xPercent: 66.0, yPercent: 40.0, tolerance: 3 },
          { name: "Odlaw", xPercent: 47.0, yPercent: 82.0, tolerance: 3 },
        ],
      },
    },
  });
 
  await prisma.image.create({
    data: {
      title: "City Square",
      src: "/images/city.jpg",
      width: 1600,
      height: 1000,
      characters: {
        create: [
          { name: "Waldo", xPercent: 14.0, yPercent: 58.0, tolerance: 3 },
          { name: "Wenda", xPercent: 80.0, yPercent: 24.0, tolerance: 3 },
        ],
      },
    },
  });
 
  console.log("Seed complete.");
}
 
main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
