// Días configurables tras los cuales una postulación en "Aplicado" pasa a "Ghosted"
export const GHOSTED_THRESHOLD_OPTIONS = [7, 14, 28, 35, 60] as const;

export type GhostedThresholdDays =
  (typeof GHOSTED_THRESHOLD_OPTIONS)[number];

export const DEFAULT_GHOSTED_THRESHOLD_DAYS: GhostedThresholdDays = 14;

export function isGhostedThresholdDays(
  value: unknown,
): value is GhostedThresholdDays {
  return (
    typeof value === 'number' &&
    (GHOSTED_THRESHOLD_OPTIONS as readonly number[]).includes(value)
  );
}

export function resolveGhostedThresholdDays(
  value: unknown,
): GhostedThresholdDays {
  if (isGhostedThresholdDays(value)) {
    return value;
  }

  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (isGhostedThresholdDays(parsed)) {
      return parsed;
    }
  }

  return DEFAULT_GHOSTED_THRESHOLD_DAYS;
}

export function getGhostedCutoffDate(
  now = new Date(),
  thresholdDays: number = DEFAULT_GHOSTED_THRESHOLD_DAYS,
): string {
  const cutoff = new Date(now);
  cutoff.setDate(cutoff.getDate() - thresholdDays);

  const year = cutoff.getFullYear();
  const month = String(cutoff.getMonth() + 1).padStart(2, '0');
  const day = String(cutoff.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}
