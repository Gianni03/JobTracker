import { describe, expect, it } from 'vitest';
import { buildGa4DateRanges } from '@/lib/analytics/ga4-date-ranges';

describe('buildGa4DateRanges', () => {
  it('uses complete days ending yesterday', () => {
    expect(buildGa4DateRanges(28)).toEqual({
      start: '28daysAgo',
      end: 'yesterday',
      previousStart: '56daysAgo',
      previousEnd: '29daysAgo',
    });
  });

  it('keeps the previous period adjacent and equal in length', () => {
    expect(buildGa4DateRanges(7)).toEqual({
      start: '7daysAgo',
      end: 'yesterday',
      previousStart: '14daysAgo',
      previousEnd: '8daysAgo',
    });
    expect(buildGa4DateRanges(90)).toEqual({
      start: '90daysAgo',
      end: 'yesterday',
      previousStart: '180daysAgo',
      previousEnd: '91daysAgo',
    });
  });
});
