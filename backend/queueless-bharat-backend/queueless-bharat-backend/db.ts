import { PrismaClient } from '@prisma/client';

const basePrisma = new PrismaClient({
    log: ['error', 'warn'],
});

export const prisma = basePrisma.$extends({
    query: {
        queueSnapshot: {
            async findMany({ args, query }: { args: any, query: any }) {
                args.where = {
                    ...args.where,
                };
                return query(args);
            },
            async findFirst({ args, query }: { args: any, query: any }) {
                args.where = {
                    ...args.where,
                };
                return query(args);
            }
        }
    }
});
