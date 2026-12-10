import { Queue, Worker } from 'bullmq';
import IORedis from 'ioredis';

const connection = new IORedis(
  process.env.REDIS_URL || 'redis://localhost:6379',
  { maxRetriesPerRequest: null }
);

export const syncQueue = new Queue('mls-sync-queue', {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: 50,
    removeOnFail: false,
  },
});

export const syncWorker = new Worker(
  'mls-sync-queue',
  async (job) => {
    const url = process.env.RESO_API_BASE_URL;

    if (!url) {
      throw new Error('RESO_API_BASE_URL is not configured');
    }

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`RESO API failed: HTTP ${response.status}`);
    }

    return { status: 'success', jobId: job.id };
  },
  { connection }
);

syncWorker.on('failed', (job, error) => {
  console.error(`MLS sync attempt failed for job ${job?.id}:`, error.message);
});

syncWorker.on('completed', (job) => {
  console.log(`MLS sync job ${job.id} completed`);
});