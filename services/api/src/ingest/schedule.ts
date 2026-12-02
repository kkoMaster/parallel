export type PollSchedule = {
  daytimeIntervalMinutes: number;
  nightIntervalMinutes: number;
  dayStartHour: number;
  dayEndHour: number;
  timezone: string;
  backoffInitialMs: number;
  backoffMaxMs: number;
};

export function zonedHour(date: Date, timeZone: string): number {
  const hour = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "numeric",
    hourCycle: "h23",
  })
    .formatToParts(date)
    .find((part) => part.type === "hour")?.value;
  const value = Number(hour);
  if (!Number.isInteger(value)) {
    throw new Error(`Could not read the hour in ${timeZone}`);
  }
  return value === 24 ? 0 : value;
}

/** True from dayStartHour inclusive until dayEndHour exclusive. */
export function isDaytime(date: Date, schedule: PollSchedule): boolean {
  const hour = zonedHour(date, schedule.timezone);
  return hour >= schedule.dayStartHour && hour < schedule.dayEndHour;
}

export function intervalMinutes(date: Date, schedule: PollSchedule): number {
  return isDaytime(date, schedule)
    ? schedule.daytimeIntervalMinutes
    : schedule.nightIntervalMinutes;
}

export function successDelayMs(now: Date, schedule: PollSchedule): number {
  return intervalMinutes(now, schedule) * 60_000;
}

/**
 * Wait at least a normal interval, and longer after repeated failures.
 * A single error does not retry in a tight loop.
 */
export function failureDelayMs(
  consecutiveFailures: number,
  now: Date,
  schedule: PollSchedule,
  retryAfterSeconds?: number,
): number {
  const interval = successDelayMs(now, schedule);
  const shift = Math.min(Math.max(consecutiveFailures, 1) - 1, 6);
  const backoff = Math.min(schedule.backoffMaxMs, schedule.backoffInitialMs * 2 ** shift);
  const retry =
    retryAfterSeconds === undefined
      ? 0
      : Math.min(schedule.backoffMaxMs, Math.max(0, retryAfterSeconds) * 1000);
  return Math.max(interval, backoff, retry);
}
