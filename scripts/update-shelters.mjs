import { mkdir, writeFile } from "node:fs/promises";

const SOURCE_URL =
  "https://hinanmap.gsi.go.jp/hinanjocp/defaultFtpData/geoJSON/mergeFromCity_2.geojson";
const OUTPUT_PATH = new URL("../public/data/shelters.json", import.meta.url);
const HAZARDS = [
  "洪水",
  "内水氾濫",
  "高潮",
  "津波",
  "崖崩れ、土石流及び地滑り",
];

const response = await fetch(SOURCE_URL);
if (!response.ok) {
  throw new Error(`避難場所データの取得に失敗しました: ${response.status}`);
}

const collection = await response.json();
if (
  !Array.isArray(collection.features) ||
  collection.features.length < 100000
) {
  throw new Error(
    "避難場所データの件数が想定より少ないため、更新を中止しました",
  );
}

const records = collection.features.flatMap((feature) => {
  const [longitude, latitude] = feature.geometry?.coordinates ?? [];
  const properties = feature.properties ?? {};
  const mask = HAZARDS.reduce(
    (value, hazard, index) =>
      value | (properties[hazard] === "1" ? 1 << index : 0),
    0,
  );
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    !properties["施設・場所名"] ||
    mask === 0
  ) {
    return [];
  }
  return [
    [
      latitude,
      longitude,
      properties["施設・場所名"],
      properties["住所"] ?? "",
      mask,
    ],
  ];
});

const output = {
  source: SOURCE_URL,
  fetchedAt: new Date().toISOString(),
  hazards: HAZARDS,
  records,
};
await mkdir(new URL("../public/data/", import.meta.url), { recursive: true });
await writeFile(OUTPUT_PATH, JSON.stringify(output));
process.stdout.write(`指定緊急避難場所 ${records.length} 件を保存しました\n`);
