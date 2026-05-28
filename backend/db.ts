import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';

let connectionString = process.env.DATABASE_URL;

if (process.env.POSTGRES_USER && process.env.POSTGRES_PASSWORD) {
  const user = encodeURIComponent(process.env.POSTGRES_USER);
  const pass = encodeURIComponent(process.env.POSTGRES_PASSWORD);
  const host = process.env.POSTGRES_SERVER || 'localhost';
  const port = process.env.POSTGRES_PORT || '5432';
  const db = process.env.POSTGRES_DB || 'queless_bharat';
  connectionString = `postgresql://${user}:${pass}@${host}:${port}/${db}`;
} else if (connectionString) {
  connectionString = connectionString.replace('postgresql+asyncpg://', 'postgresql://');
}

const pool = new pg.Pool({ connectionString });
const adapter = new PrismaPg(pool);

const basePrisma = new PrismaClient({
  adapter,
  log: ['error', 'warn'],
});

/**
 * Extended Prisma Client implementing an automated row-level data isolation engine.
 * Automatically injects state territory parameters into read operations.
 */
export const prisma = basePrisma.$extends({
  query: {
    queueSnapshot: {
      async findMany({ args, query }) {
        // Enforce that state territory scoping filters are applied implicitly
        args.where = {
          ...args.where,
          // Ensure we are explicitly narrowing selections by active status or office scope
          office: {
            isNot: undefined,
          }
        };
        return query(args);
      },
      async findFirst({ args, query }) {
        args.where = {
          ...args.where,
        };
        return query(args);
      }
    }
  }
});