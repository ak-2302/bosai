import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { groupSheltersByPosition } from "../src/shelterGroups.js";

const data = JSON.parse(
  readFileSync(
    new URL("../src/data/tsukuba-shelters.json", import.meta.url),
    "utf8",
  ),
);

test("つくば市の指定避難所一覧を位置情報付きで収録する", () => {
  const shelters = data.shelters;
  assert.equal(shelters.length, 118);
  assert.equal(new Set(shelters.map((shelter) => shelter.id)).size, 118);
  assert.equal(
    shelters.filter((shelter) => shelter.type === "welfare").length,
    20,
  );
  assert.equal(
    shelters.filter((shelter) => shelter.positionSource === "国土地理院")
      .length,
    117,
  );
  assert.equal(
    shelters.filter(
      (shelter) => shelter.positionSource === "つくば市施設ページ",
    ).length,
    1,
  );
  for (const shelter of shelters) {
    assert.ok(shelter.name && shelter.address);
    assert.ok(shelter.position[0] > 35.9 && shelter.position[0] < 36.3);
    assert.ok(shelter.position[1] > 140 && shelter.position[1] < 140.2);
  }
  const groups = groupSheltersByPosition(shelters);
  assert.equal(groups.length, 116);
  assert.equal(groups.flat().length, shelters.length);
  assert.equal(groups.filter((group) => group.length > 1).length, 2);
});
