import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { defaultConfig } from "./config";
import { failureDelayMs, intervalMinutes, isDaytime } from "./schedule";

const schedule = defaultConfig().poll;

describe("Hong Kong poll window", () => {
  it("uses the daytime interval from 07:00 until 23:00", () => {
    assert.equal(isDaytime(new Date("2026-04-13T23:00:00.000Z"), schedule), true);
    assert.equal(isDaytime(new Date("2026-04-14T02:00:00.000Z"), schedule), true);
    assert.equal(isDaytime(new Date("2026-04-14T14:30:00.000Z"), schedule), true);
    assert.equal(isDaytime(new Date("2026-04-14T15:00:00.000Z"), schedule), false);
    assert.equal(isDaytime(new Date("2026-04-14T18:00:00.000Z"), schedule), false);
    assert.equal(intervalMinutes(new Date("2026-04-14T02:00:00.000Z"), schedule), 12);
    assert.equal(intervalMinutes(new Date("2026-04-14T18:00:00.000Z"), schedule), 60);
  });

  it("does not retry a failure faster than the normal interval", () => {
    const now = new Date("2026-04-14T02:00:00.000Z");
    assert.equal(failureDelayMs(1, now, schedule), 12 * 60_000);
    assert.ok(failureDelayMs(8, now, schedule) >= 12 * 60_000);
  });
});
