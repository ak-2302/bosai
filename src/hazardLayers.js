export const DATA_SOURCE_URL =
  "https://disaportal.gsi.go.jp/hazardmap/copyright/opendata.html";
const floodLegend = [
  ["#f7f5a9", "0.5m未満"],
  ["#ffd8c0", "0.5〜3.0m未満"],
  ["#ffb7b7", "3.0〜5.0m未満"],
  ["#ff9191", "5.0〜10.0m未満"],
  ["#f285c9", "10.0〜20.0m未満"],
  ["#dc7adc", "20.0m以上"],
];

export const hazardLayers = [
  {
    id: "flood",
    shortLabel: "洪水",
    title: "洪水浸水想定区域",
    category: "水害",
    icon: "≋",
    url: "https://disaportaldata.gsi.go.jp/raster/01_flood_l2_shinsuishin_data/{z}/{x}/{y}.png",
    source: "国土交通省各地方整備局等・都道府県",
    description: "河川が氾濫した場合に想定される、浸水の範囲と深さです。",
    notice:
      "想定し得る最大規模の降雨による浸水想定です。実際の避難では自治体の避難情報を優先してください。",
    legend: floodLegend,
  },
  {
    id: "inland-water",
    shortLabel: "内水",
    title: "内水（雨水出水）浸水想定区域",
    category: "水害",
    icon: "⌇",
    url: "https://disaportaldata.gsi.go.jp/raster/02_naisui_data/{z}/{x}/{y}.png",
    source: "市町村（流域下水道・一部事務組合を含む）",
    description:
      "大雨で下水道・水路などから水があふれることを想定した区域です。",
    notice:
      "公開許諾のある自治体データのみが配信されます。河川氾濫・高潮は想定に含まれません。",
  },
  {
    id: "storm-surge",
    shortLabel: "高潮",
    title: "高潮浸水想定区域",
    category: "沿岸災害",
    icon: "⌒",
    url: "https://disaportaldata.gsi.go.jp/raster/03_hightide_l2_shinsuishin_data/{z}/{x}/{y}.png",
    source: "都道府県",
    description: "高潮による浸水が想定される区域です。",
    notice: "沿岸部以外では、地図上に情報が表示されない場合があります。",
    legend: floodLegend,
  },
  {
    id: "tsunami",
    shortLabel: "津波",
    title: "津波浸水想定",
    category: "沿岸災害",
    icon: "⌁",
    url: "https://disaportaldata.gsi.go.jp/raster/04_tsunami_newlegend_data/{z}/{x}/{y}.png",
    source: "都道府県",
    description: "津波により浸水が想定される区域です。",
    notice: "沿岸部以外では、地図上に情報が表示されない場合があります。",
    legend: floodLegend,
  },
  {
    id: "debris-flow",
    shortLabel: "土石流",
    title: "土砂災害警戒区域（土石流）",
    category: "土砂災害",
    icon: "◢",
    url: "https://disaportaldata.gsi.go.jp/raster/05_dosekiryukeikaikuiki/{z}/{x}/{y}.png",
    source: "国土数値情報（国土交通省）をもとに国土地理院が加工",
    description: "土石流による被害のおそれがある土砂災害警戒区域です。",
    notice:
      "区域の詳細や指定状況は、必ず各都道府県の公表情報も確認してください。",
  },
  {
    id: "steep-slope",
    shortLabel: "急傾斜地",
    title: "土砂災害警戒区域（急傾斜地の崩壊）",
    category: "土砂災害",
    icon: "╱",
    url: "https://disaportaldata.gsi.go.jp/raster/05_kyukeishakeikaikuiki/{z}/{x}/{y}.png",
    source: "国土数値情報（国土交通省）をもとに国土地理院が加工",
    description: "がけ崩れによる被害のおそれがある土砂災害警戒区域です。",
    notice:
      "区域の詳細や指定状況は、必ず各都道府県の公表情報も確認してください。",
  },
];
