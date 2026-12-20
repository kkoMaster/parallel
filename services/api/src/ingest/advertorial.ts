import { canonicalUrl } from "./url";

export type AdvertorialRule = {
  titleContains?: string;
  urlContains?: string;
};

export type AdvertorialConfig = {
  builtinMarkers: boolean;
  urls: string[];
  rules: AdvertorialRule[];
};

const TITLE_MARKERS = [
  "【廣告】",
  "【贊助】",
  "【廣編】",
  "【業配】",
  "[廣告]",
  "[贊助]",
  "[advertorial]",
  "(advertorial)",
  "[sponsored]",
];

const URL_MARKERS = [
  "/advertorial/",
  "/advertorials/",
  "/sponsored/",
  "/sponsored-content/",
  "/lifetips/",
  "/hot-place/",
];

/**
 * Hand labels and obvious markers. Not a classifier.
 * A bare word such as 廣告 does not match, so a story about advertising policy can stay.
 */
export function isAdvertorial(
  item: { title: string; url: string },
  config: AdvertorialConfig,
): boolean {
  const listed = config.urls.some((entry) => sameUrl(entry, item.url));
  if (listed) return true;
  if (config.builtinMarkers && markerHit(item)) return true;
  for (const rule of config.rules) {
    if (ruleHit(item, rule)) return true;
  }
  return false;
}

function markerHit(item: { title: string; url: string }): boolean {
  const title = item.title.toLowerCase();
  if (TITLE_MARKERS.some((marker) => title.includes(marker.toLowerCase()))) return true;
  const path = item.url.toLowerCase();
  return URL_MARKERS.some((marker) => path.includes(marker));
}

function ruleHit(item: { title: string; url: string }, rule: AdvertorialRule): boolean {
  if (!rule.titleContains && !rule.urlContains) return false;
  const titleOk = rule.titleContains
    ? item.title.toLowerCase().includes(rule.titleContains.toLowerCase())
    : true;
  const urlOk = rule.urlContains
    ? item.url.toLowerCase().includes(rule.urlContains.toLowerCase())
    : true;
  return titleOk && urlOk;
}

function sameUrl(left: string, right: string): boolean {
  try {
    return canonicalUrl(left) === canonicalUrl(right);
  } catch {
    return false;
  }
}
