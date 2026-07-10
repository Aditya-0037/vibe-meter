import { redis } from '@devvit/web/server';
import type { SeedQuestion } from '../shared/types';
import { SEED_QUESTIONS } from './questions';

/**
 * Redis-backed fallback question queue. Built on top of SEED_QUESTIONS: shuffles the
 * pool into an index order plus a cursor, so hourly rotation always has a question to
 * serve without repeats until the whole pool is exhausted, at which point it reshuffles.
 */
const QUEUE_ORDER_KEY = 'queue:fallback:order';
const QUEUE_CURSOR_KEY = 'queue:fallback:cursor';

function shuffledIndices(length: number): number[] {
  const arr = Array.from({ length }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
  return arr;
}

async function reshuffleQueue(): Promise<number[]> {
  const order = shuffledIndices(SEED_QUESTIONS.length);
  await redis.set(QUEUE_ORDER_KEY, JSON.stringify(order));
  await redis.set(QUEUE_CURSOR_KEY, '0');
  return order;
}

export async function popNextFallbackQuestion(): Promise<SeedQuestion> {
  const orderRaw = await redis.get(QUEUE_ORDER_KEY);
  const cursorRaw = await redis.get(QUEUE_CURSOR_KEY);
  let order: number[] = orderRaw ? (JSON.parse(orderRaw) as number[]) : [];
  let cursor = cursorRaw ? parseInt(cursorRaw, 10) : 0;

  if (order.length === 0 || cursor >= order.length) {
    order = await reshuffleQueue();
    cursor = 0;
  }

  const idx = order[cursor] ?? 0;
  await redis.set(QUEUE_CURSOR_KEY, String(cursor + 1));
  return SEED_QUESTIONS[idx] ?? SEED_QUESTIONS[0]!;
}
