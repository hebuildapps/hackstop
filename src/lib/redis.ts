import { Redis } from '@upstash/redis';

const redis = new Redis({
  url: import.meta.env.UPSTASH_REDIS_REST_URL!,
  token: import.meta.env.UPSTASH_REDIS_REST_TOKEN!,
});

export const checkRateLimit = async (identifier: string, limit = 10, window = 60) => {
  const key = `rate_limit:${identifier}`;
  const count = await redis.incr(key);
  
  if (count === 1) {
    await redis.expire(key, window);
  }
  
  return count <= limit;
};

export const cacheChallenge = async (challengeId: string, data: any, ttl = 300) => {
  const key = `challenge:${challengeId}`;
  await redis.set(key, JSON.stringify(data), { ex: ttl });
};

export const getCachedChallenge = async (challengeId: string) => {
  const key = `challenge:${challengeId}`;
  const data = await redis.get(key);
  return data ? JSON.parse(data as string) : null;
};

export default redis;
