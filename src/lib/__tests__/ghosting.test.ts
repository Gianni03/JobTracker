import { describe, expect, it } from 'vitest';
import { getGhostedCutoffDate } from '@/lib/data';
import {
  GHOSTED_THRESHOLD_OPTIONS,
  resolveGhostedThresholdDays,
} from '@/lib/ghosting';

describe('getGhostedCutoffDate', () => {
  it('returns the local date 14 days before now', () => {
    expect(getGhostedCutoffDate(new Date(2026, 10, 6, 12, 0, 0))).toBe(
      '2026-10-23',
    );
  });

  it('pads single-digit months and days', () => {
    expect(getGhostedCutoffDate(new Date(2026, 0, 5, 9, 0, 0))).toBe(
      '2025-12-22',
    );
  });

  it('honors a custom threshold in days', () => {
    expect(getGhostedCutoffDate(new Date(2026, 10, 6, 12, 0, 0), 60)).toBe(
      '2026-09-07',
    );
  });
});

describe('resolveGhostedThresholdDays', () => {
  it('keeps each offered option', () => {
    for (const days of GHOSTED_THRESHOLD_OPTIONS) {
      expect(resolveGhostedThresholdDays(days)).toBe(days);
    }
  });

  it('falls back to 14 days when the stored value is unsupported', () => {
    expect(resolveGhostedThresholdDays(undefined)).toBe(14);
    expect(resolveGhostedThresholdDays(null)).toBe(14);
    expect(resolveGhostedThresholdDays(30)).toBe(14);
    expect(resolveGhostedThresholdDays('')).toBe(14);
  });
});
