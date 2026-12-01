export type Ga4DateRanges = {
  start: string;
  end: string;
  previousStart: string;
  previousEnd: string;
};

/**
 * Builds GA4 relative date ranges for `days` complete days ending yesterday.
 *
 * Relative values are resolved by GA4 against the property's reporting time
 * zone, so the window matches what the GA4 UI calls "last N complete days".
 * Computing the dates in UTC shifts the window around midnight when the
 * property time zone is not UTC.
 */
export function buildGa4DateRanges(days: number): Ga4DateRanges {
  return {
    start: `${days}daysAgo`,
    end: 'yesterday',
    previousStart: `${2 * days}daysAgo`,
    previousEnd: `${days + 1}daysAgo`,
  };
}
