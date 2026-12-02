import type { Catalog } from "@parallel/shared";

/**
 * Sample catalog. Edit this file to plug in your own sources.
 *
 * Keep headlines, short excerpts, and links. Do not paste full articles.
 * Source type is a kind of outlet, not a political score — do not add
 * lean or spectrum fields.
 *
 * The outlets below are fictional. URLs are placeholders on example.com.
 * Two stories are included so the reader list is a list. Publish times
 * run across more than one morning. Nothing in this starter polls on a schedule.
 * The summaries below stay as written. The reader builds 說法對照 from
 * these original headlines and excerpts when the wording differs.
 */
export const sampleCatalog: Catalog = {
  sources: [
    {
      id: "hilltown-info",
      name: { zhHant: "山城市政府新聞處", en: "Hilltown Information Services" },
      type: "government",
      language: "zh-Hant",
      homepage: "https://example.com/sample/hilltown-info",
    },
    {
      id: "hilltown-radio",
      name: { zhHant: "山城公共廣播", en: "Hilltown Public Radio" },
      type: "public_broadcaster",
      language: "zh-Hant",
      homepage: "https://example.com/sample/hilltown-radio",
    },
    {
      id: "hilltown-daily",
      name: { zhHant: "山城日報", en: "Hilltown Daily" },
      type: "newspaper",
      language: "zh-Hant",
      homepage: "https://example.com/sample/hilltown-daily",
    },
    {
      id: "riverside-evening",
      name: { zhHant: "河岸晚報", en: "Riverside Evening" },
      type: "newspaper",
      language: "zh-Hant",
      homepage: "https://example.com/sample/riverside-evening",
    },
    {
      id: "peak-line",
      name: { zhHant: "峰線報", en: "Peak Line" },
      type: "newspaper",
      language: "zh-Hant",
      homepage: "https://example.com/sample/peak-line",
    },
    {
      id: "laneway-review",
      name: { zhHant: "街巷誌", en: "Laneway Review" },
      type: "independent_media",
      language: "zh-Hant",
      homepage: "https://example.com/sample/laneway-review",
    },
    {
      id: "pier-weekly",
      name: { zhHant: "碼頭週刊", en: "Pier Weekly" },
      type: "independent_media",
      language: "zh-Hant",
      homepage: "https://example.com/sample/pier-weekly",
    },
    {
      id: "bridgefront-life",
      name: { zhHant: "橋畔生活誌", en: "Bridgefront Life" },
      type: "newspaper",
      language: "zh-Hant",
      homepage: "https://example.com/sample/bridgefront-life",
    },
    {
      id: "hilltown-commercial",
      name: { zhHant: "山城商業電台", en: "Hilltown Commercial Radio" },
      type: "commercial_broadcaster",
      language: "zh-Hant",
      homepage: "https://example.com/sample/hilltown-commercial",
    },
    {
      id: "northbank-online",
      name: { zhHant: "北岸線上", en: "Northbank Online" },
      type: "digital_news_platform",
      language: "en",
      homepage: "https://example.com/sample/northbank-online",
    },
    {
      id: "hilltown-digest",
      name: { zhHant: "山城新聞彙", en: "Hilltown Digest" },
      type: "aggregator",
      language: "zh-Hant",
      homepage: "https://example.com/sample/hilltown-digest",
    },
  ],
  clusters: [
    {
      id: "sample-greystone-footbridge",
      title: {
        zhHant: "青石行人天橋封閉維修",
        en: "Greystone footbridge closes for repairs",
      },
      summary: {
        zhHant:
          "山城市政說，青石行人天橋會封閉約三週做結構維修，行人改走地面斑馬線。各來源對「有沒有事先通知商戶」「白天還是只在夜間施工」「輪椅怎麼過馬路」說法不同。下面並排的是各來源自己的標題和短摘。",
        en: "Hilltown says the Greystone footbridge will close for about three weeks of structural work, and pedestrians should use a street-level crossing. The sources do not agree on whether shops were warned, whether crews work in the daytime or only at night, or how a wheelchair gets across. Side by side below are each source's own headline and a short excerpt.",
      },
      updatedAt: "2026-04-14T16:40:00+08:00",
      items: [
        {
          sourceId: "hilltown-info",
          publishedAt: "2026-04-14T07:40:00+08:00",
          headline: {
            zhHant: "新聞稿：青石行人天橋明日起封閉約三週，請改走地面斑馬線",
            en: "Release: Greystone footbridge closes tomorrow for about three weeks; use the street crossing",
          },
          excerpt: {
            zhHant: "新聞處的稿寫「已通知區內」，並建議行人改用地面斑馬線。",
            en: "The information office's release says the district was notified and sends pedestrians to a street-level crossing.",
          },
          url: "https://example.com/sample/hilltown-info/greystone-closure",
        },
        {
          sourceId: "hilltown-radio",
          publishedAt: "2026-04-14T09:15:00+08:00",
          headline: {
            zhHant: "青石天橋封閉三週，日間 12、12A 巴士改道",
            en: "Greystone bridge shut for three weeks; daytime buses 12 and 12A divert",
          },
          excerpt: {
            zhHant: "公共廣播引述運輸處，補充了兩條日間巴士改道，步行建議與新聞稿相同。",
            en: "The public broadcaster, citing the transport office, adds two daytime bus diversions. The walking advice matches the release.",
          },
          url: "https://example.com/sample/hilltown-radio/greystone-buses",
        },
        {
          sourceId: "hilltown-daily",
          publishedAt: "2026-04-14T11:05:00+08:00",
          headline: {
            zhHant: "天橋維修今早封道，商戶說沒有人事先通知",
            en: "Bridge closed for repairs this morning; shops say nobody told them",
          },
          excerpt: {
            zhHant: "日報引述兩名店主，說圍板今早才出現，與新聞稿「已通知區內」不同。",
            en: "The daily quotes two shopkeepers who say the hoardings appeared only this morning, unlike the release's line that the district was notified.",
          },
          url: "https://example.com/sample/hilltown-daily/shops-not-told",
        },
        {
          sourceId: "riverside-evening",
          publishedAt: "2026-04-14T14:20:00+08:00",
          headline: {
            zhHant: "運輸處午間改口：白天也施工，不是只在夜裡",
            en: "Transport office midday correction: crews work in the daytime, not only at night",
          },
          excerpt: {
            zhHant: "晚報把清晨新聞稿和午間更新放在一起，施工時段前後對不上。",
            en: "The evening paper sets the morning release next to a midday update. The work hours do not match.",
          },
          url: "https://example.com/sample/riverside-evening/daytime-work",
        },
        {
          sourceId: "laneway-review",
          publishedAt: "2026-04-14T16:40:00+08:00",
          headline: {
            zhHant: "改道只寫了斑馬線，沒寫輪椅怎麼過去",
            en: "The diversion names a zebra crossing and never says how a wheelchair gets across",
          },
          excerpt: {
            zhHant: "街巷誌走到斑馬線兩端，都有路緣石；新聞稿沒有寫無障礙替代路線。",
            en: "Laneway Review walked both ends of the crossing and found curbs. The release describes no accessible alternative.",
          },
          url: "https://example.com/sample/laneway-review/wheelchair-gap",
        },
        {
          sourceId: "hilltown-commercial",
          publishedAt: "2026-04-14T08:30:00+08:00",
          headline: {
            zhHant: "交通消息：青石天橋封閉，日間改走地面",
            en: "Traffic: Greystone footbridge closed; use the street during the day",
          },
          excerpt: {
            zhHant: "商業電台的交通消息複述封閉和改道，沒有寫施工時段。",
            en: "The commercial station's traffic note repeats the closure and the diversion, and does not state the work hours.",
          },
          url: "https://example.com/sample/hilltown-commercial/greystone-traffic",
        },
        {
          sourceId: "northbank-online",
          publishedAt: "2026-04-14T15:10:00+08:00",
          headline: {
            zhHant: "改道沒有寫輪椅如何通過",
            en: "The diversion never says how a wheelchair gets across",
          },
          excerpt: {
            zhHant: "北岸線上走到斑馬線兩端，都有路緣石。",
            en: "Northbank Online walked the crossing and found curbs at both ends.",
          },
          url: "https://example.com/sample/northbank-online/wheelchair-curb",
        },
      ],
      filtered: [
        {
          sourceId: "bridgefront-life",
          reason: "advertorial",
          publishedAt: "2026-04-14T10:00:00+08:00",
          headline: {
            zhHant: "青石天橋旁新舖開幕，維修期間出示此稿可打折",
            en: "New shop beside the Greystone bridge: show this piece for a discount during the repairs",
          },
          url: "https://example.com/sample/bridgefront-life/opening-discount",
        },
      ],
    },
    {
      id: "sample-weekend-ferry",
      title: {
        zhHant: "山城渡輪周末加班",
        en: "Hilltown ferry adds weekend sailings",
      },
      summary: {
        zhHant:
          "山城市政說，周末渡輪會加班疏運北岸碼頭。日報引述商戶，說班次表昨夜才貼出。碼頭週刊指出告示只列去程。下面並排的是各來源自己的標題和短摘。",
        en: "Hilltown says weekend ferries will add sailings to clear the north pier. The daily quotes shopkeepers who say the timetable went up only last night. Pier Weekly notes that the notice lists the outbound trip only. Side by side below are each source's own headline and a short excerpt.",
      },
      updatedAt: "2026-04-16T15:05:00+08:00",
      items: [
        {
          sourceId: "hilltown-info",
          publishedAt: "2026-04-16T08:05:00+08:00",
          headline: {
            zhHant: "新聞稿：本周末渡輪加班，疏運北岸碼頭",
            en: "Release: extra ferry sailings this weekend to clear the north pier",
          },
          excerpt: {
            zhHant: "新聞處的稿寫周末兩日加開去程與回程，沒有附班次表。",
            en: "The information office's release says both days add outbound and return sailings, and attaches no timetable.",
          },
          url: "https://example.com/sample/hilltown-info/weekend-ferry",
        },
        {
          sourceId: "hilltown-daily",
          publishedAt: "2026-04-16T12:40:00+08:00",
          headline: {
            zhHant: "渡輪加班，商戶說班次表昨夜才貼出",
            en: "Extra ferry sailings; shops say the timetable went up only last night",
          },
          excerpt: {
            zhHant: "日報引述碼頭兩名商戶，說告示昨夜才出現，與新聞稿的語氣不同。",
            en: "The daily quotes two pier shopkeepers who say the notice appeared only last night, a different tone from the release.",
          },
          url: "https://example.com/sample/hilltown-daily/ferry-timetable",
        },
        {
          sourceId: "pier-weekly",
          publishedAt: "2026-04-16T15:05:00+08:00",
          headline: {
            zhHant: "加班告示只列去程，回程班次沒有寫",
            en: "The extra-sailing notice lists the outbound trip and never the return",
          },
          excerpt: {
            zhHant: "碼頭週刊對過告示和碼頭欄位，回程時間是空白。",
            en: "Pier Weekly compared the notice with the pier board. The return times are blank.",
          },
          url: "https://example.com/sample/pier-weekly/return-blank",
        },
        {
          sourceId: "hilltown-digest",
          publishedAt: "2026-04-16T13:15:00+08:00",
          headline: {
            zhHant: "彙整：周末渡輪加班，要點來自市政府新聞稿",
            en: "Digest: extra weekend ferries, points taken from the city release",
          },
          excerpt: {
            zhHant: "這則彙整只列新聞稿的要點，沒有訪問商戶。",
            en: "The digest lists points from the release and does not interview shopkeepers.",
          },
          url: "https://example.com/sample/hilltown-digest/ferry-points",
        },
      ],
      filtered: [],
    },
  ],
};
