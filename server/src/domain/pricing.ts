import { getStyleById } from './catalog.js';

/**
 * Estimate spoken duration in seconds from Chinese/mixed script text.
 * Typical Chinese short-video broadcast pace is ~250 chars/minute (~4.17 chars/sec) at 1.0x.
 */
export function estimateDurationSeconds(scriptText: string, speechRate = 1.0): number {
  const cleaned = scriptText.replace(/\s+/g, '').trim();
  const safeRate = Math.min(1.5, Math.max(0.75, speechRate || 1.0));
  const charsPerSec = 4.15 * safeRate;
  const rawSeconds = Math.ceil(cleaned.length / charsPerSec);
  return Math.max(15, rawSeconds);
}

/**
 * Pre-freeze credits before rendering starts based on estimated duration.
 */
export function calculateFrozenCredits(estimatedSeconds: number, styleId: string): number {
  const style = getStyleById(styleId);
  if (!style) {
    throw new Error(`Unsupported styleId: ${styleId}`);
  }
  const computed = Math.ceil((estimatedSeconds / 60) * style.creditsPerMinute);
  return Math.max(style.minCreditsPerTask, computed);
}

/**
 * Settle credits using actual rendered duration.
 * Business invariant: "按成片真实时长结算，多退少不补"
 * - If actual cost < frozenCredits: refund the difference automatically.
 * - If actual cost > frozenCredits: cap at frozenCredits (never overcharge beyond pre-frozen quote).
 */
export function calculateActualSettlement(
  actualSeconds: number,
  styleId: string,
  frozenCredits: number,
): { actualCredits: number; refundCredits: number } {
  const style = getStyleById(styleId);
  if (!style) {
    throw new Error(`Unsupported styleId: ${styleId}`);
  }
  const safeSeconds = Math.max(1, actualSeconds);
  const rawActual = Math.max(
    style.minCreditsPerTask,
    Math.round((safeSeconds / 60) * style.creditsPerMinute),
  );
  const actualCredits = Math.min(frozenCredits, rawActual);
  const refundCredits = Math.max(0, frozenCredits - actualCredits);
  return { actualCredits, refundCredits };
}
