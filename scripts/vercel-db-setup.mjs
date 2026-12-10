import { execSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";

const dbUrl = process.env.DATABASE_URL || "";
const isPostgres =
  dbUrl.startsWith("postgres://") ||
  dbUrl.startsWith("postgresql://") ||
  dbUrl.startsWith("prisma+postgres://");

if (!isPostgres) {
  console.log(
    "ℹ️ DATABASE_URL n'est pas une base PostgreSQL (ou n'est pas définie au build). Sync DB ignorée."
  );
  process.exit(0);
}

console.log("🔄 Synchronisation du schéma Prisma avec PostgreSQL...");
execSync("npx prisma db push --skip-generate", { stdio: "inherit" });

const prisma = new PrismaClient();

try {
  const categoryCount = await prisma.category.count();
  if (categoryCount === 0) {
    console.log("🌱 Base vide détectée : exécution du seed initial...");
    execSync("node prisma/seed.js", { stdio: "inherit" });
  } else {
    console.log(`✅ Base déjà initialisée (${categoryCount} catégories).`);
  }
} finally {
  await prisma.$disconnect();
}
