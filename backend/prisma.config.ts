import { defineConfig } from '@prisma/config';
import dotenv from 'dotenv';

// Explicitly load .env variables for the Prisma CLI
dotenv.config();

export default defineConfig({
  engineType: 'library',
  datasource: {
    url: process.env.DATABASE_URL?.replace('postgresql+asyncpg://', 'postgresql://'),
  },
});