type Bucket = { attempts: number; lockedUntil: number };

const buckets = new Map<string, Bucket>();
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

function getBucket(ip: string): Bucket {
  const now = Date.now();
  const existing = buckets.get(ip);
  if (existing) return existing;
  const bucket: Bucket = { attempts: 0, lockedUntil: 0 };
  buckets.set(ip, bucket);
  return bucket;
}

export function checkRateLimit(ip: string): { allowed: boolean; retryAfter: number } {
  const bucket = getBucket(ip);
  const now = Date.now();
  const locked = bucket.lockedUntil > now;
  return {
    allowed: !locked,
    retryAfter: locked ? Math.max(0, bucket.lockedUntil - now) : 0,
  };
}

export function recordAttempt(ip: string, success: boolean) {
  const bucket = getBucket(ip);
  const now = Date.now();

  if (success) {
    bucket.attempts = 0;
    bucket.lockedUntil = 0;
    return;
  }

  bucket.attempts += 1;
  if (bucket.attempts >= MAX_ATTEMPTS) {
    bucket.lockedUntil = now + LOCKOUT_MS;
  }
}
