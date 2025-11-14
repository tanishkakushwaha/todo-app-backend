import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const connectDB = async (): Promise<void> => {
  try {
    await prisma.$connect();
    console.log('Database connected successfully');
  } catch (error: any) {
    console.error('Database connection error:', error.message);
    await logError(error, 'Database connection failed');
    process.exit(1);
  }
};

export const logError = async (
  error: any,
  message: string,
  userId?: string,
  route?: string,
  method?: string
): Promise<void> => {
  try {
    await prisma.log.create({
      data: {
        level: 'error',
        message,
        error: error.message || String(error),
        stack: error.stack,
        timestamp: new Date(),
        userId: userId || undefined,
        route,
        method,
      },
    });
  } catch (logError: any) {
    console.error('Failed to log error to database:', logError.message);
  }
};

export default prisma;
