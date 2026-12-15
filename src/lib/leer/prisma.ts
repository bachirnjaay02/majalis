import { PrismaClient } from "@/generated/leer";

const globalForLeerPrisma = globalThis as unknown as {
  leerPrisma: PrismaClient | undefined;
};

export const leerPrisma =
  globalForLeerPrisma.leerPrisma ??
  new PrismaClient({
    datasourceUrl: process.env.LEER_DATABASE_URL,
  });

if (process.env.NODE_ENV !== "production") {
  globalForLeerPrisma.leerPrisma = leerPrisma;
}
