import "dotenv/config"
import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient } from "@/generated/prisma/client"

// Read PostgreSQL connection string from environment variable
const connectionString = `${process.env.DATABASE_URL}`

// Create the pg adapter so Prisma can use the native pg driver instead of the default query engine
const adapter = new PrismaPg({ connectionString })

// Instantiate Prisma client with the pg adapter
const prisma = new PrismaClient({ adapter })

export { prisma }
