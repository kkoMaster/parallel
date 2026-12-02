/**
 * Fixture fields the reader needs and the catalog does not store yet.
 *
 * The catalog coverage state is seen / not_seen / unverified.
 * This file only fills sample receipt times and sample fetch times for
 * `mode: sample`, where the poller has not run. Feed mode uses the poller
 * store for fetch times. See docs/reader-api.md.
 * Do not add lean, spectrum, or article-body fields.
 */

export type ReaderDraftSource = {
  enabled: boolean;
  last_fetch_success_at: string | null;
  last_fetch_failure_at: string | null;
};

export type ReaderDraft = {
  sources: Record<string, ReaderDraftSource>;
  /** event id → source id → when this instance received the item. Sample only. */
  discovered_at: Record<string, Record<string, string>>;
};

const checked: ReaderDraftSource = {
  enabled: true,
  last_fetch_success_at: "2026-04-16T18:10:00+08:00",
  last_fetch_failure_at: null,
};

export const readerDraft: ReaderDraft = {
  sources: {
    "hilltown-info": checked,
    "hilltown-radio": checked,
    "hilltown-daily": checked,
    "riverside-evening": checked,
    "peak-line": {
      enabled: true,
      last_fetch_success_at: "2026-04-13T21:12:00+08:00",
      last_fetch_failure_at: "2026-04-16T18:06:00+08:00",
    },
    "laneway-review": checked,
    "pier-weekly": checked,
    "bridgefront-life": {
      enabled: true,
      last_fetch_success_at: "2026-04-14T10:20:00+08:00",
      last_fetch_failure_at: null,
    },
    "hilltown-commercial": checked,
    "northbank-online": checked,
    "hilltown-digest": checked,
  },
  discovered_at: {
    "sample-greystone-footbridge": {
      "hilltown-info": "2026-04-14T07:48:00+08:00",
      "hilltown-radio": "2026-04-14T09:22:00+08:00",
      "hilltown-daily": "2026-04-14T11:18:00+08:00",
      "riverside-evening": "2026-04-14T14:31:00+08:00",
      "laneway-review": "2026-04-14T16:55:00+08:00",
      "hilltown-commercial": "2026-04-14T08:36:00+08:00",
      "northbank-online": "2026-04-14T15:22:00+08:00",
    },
    "sample-weekend-ferry": {
      "hilltown-info": "2026-04-16T08:12:00+08:00",
      "hilltown-daily": "2026-04-16T12:51:00+08:00",
      "pier-weekly": "2026-04-16T15:20:00+08:00",
      "hilltown-digest": "2026-04-16T13:28:00+08:00",
    },
  },
};
