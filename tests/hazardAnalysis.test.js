import assert from "node:assert/strict";
import test from "node:test";
import {
  classifyRiskPixel,
  findNearestShelters,
  tileAtPosition,
} from "../src/hazardAnalysis.js";
import { hazardLayers } from "../src/hazardLayers.js";

test("地点をPNGタイルと画素位置に変換する", () => {
  assert.deepEqual(tileAtPosition([35.6812, 139.7671], 10), {
    zoom: 10,
    x: 909,
    y: 403,
    pixelX: 143,
    pixelY: 58,
  });
});

test("洪水の着色から浸水深の区分を返し、透明画素を安全と断定しない", () => {
  const flood = hazardLayers[0];
  assert.deepEqual(classifyRiskPixel(flood, [255, 216, 192, 255]), {
    kind: "shown",
    detail: "浸水深 0.5〜3.0m未満",
  });
  assert.equal(classifyRiskPixel(flood, [0, 0, 0, 0]).kind, "not-shown");
});

test("災害種別に対応する最寄りの指定緊急避難場所を選ぶ", () => {
  const records = [
    [35.68, 139.76, "洪水のみ", "住所A", 1],
    [35.681, 139.761, "洪水・高潮", "住所B", 5],
    [35.682, 139.762, "土砂", "住所C", 16],
  ];
  const nearest = findNearestShelters([35.681, 139.76], records);
  assert.equal(nearest.flood.name, "洪水・高潮");
  assert.equal(nearest["storm-surge"].name, "洪水・高潮");
  assert.equal(nearest["debris-flow"].name, "土砂");
  assert.equal(nearest["steep-slope"].name, "土砂");
  assert.equal(nearest.tsunami, null);
  assert.equal(findNearestShelters([0, 0], records).flood, null);
});
