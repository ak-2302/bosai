import { hazardLayers } from "./hazardLayers.js";

const RASTER_ZOOM = 14;
const MIN_RASTER_ZOOM = 10;
const EARTH_RADIUS_KM = 6371;
const MAX_SHELTER_DISTANCE_KM = 30;
const SHELTER_FLAGS = {
  flood: 1,
  "inland-water": 2,
  "storm-surge": 4,
  tsunami: 8,
  "debris-flow": 16,
  "steep-slope": 16,
};

let shelterDataPromise;

export function tileAtPosition([latitude, longitude], zoom = RASTER_ZOOM) {
  const latitudeRadians =
    (Math.max(-85, Math.min(85, latitude)) * Math.PI) / 180;
  const scale = 2 ** zoom;
  const x = ((longitude + 180) / 360) * scale;
  const y = ((1 - Math.asinh(Math.tan(latitudeRadians)) / Math.PI) / 2) * scale;
  return {
    zoom,
    x: Math.floor(x),
    y: Math.floor(y),
    pixelX: Math.min(255, Math.floor((x % 1) * 256)),
    pixelY: Math.min(255, Math.floor((y % 1) * 256)),
  };
}

export function classifyRiskPixel(layer, [red, green, blue, alpha]) {
  if (alpha < 20) {
    return {
      kind: "not-shown",
      detail: "この地点に着色なし（未整備の可能性あり）",
    };
  }
  if (layer.id === "flood") {
    const match = layer.legend.find(([color]) => {
      const channels = color.match(/\w\w/g).map((value) => parseInt(value, 16));
      return channels.every(
        (channel, index) => Math.abs(channel - [red, green, blue][index]) <= 5,
      );
    });
    if (match) {
      return { kind: "shown", detail: `浸水深 ${match[1]}` };
    }
  }
  return { kind: "shown", detail: "想定区域の着色あり（詳細は地図で確認）" };
}

export async function fetchRiskAtPosition(layer, position, signal) {
  try {
    for (let zoom = RASTER_ZOOM; zoom >= MIN_RASTER_ZOOM; zoom -= 1) {
      const { x, y, pixelX, pixelY } = tileAtPosition(position, zoom);
      const url = layer.url
        .replace("{z}", zoom)
        .replace("{x}", x)
        .replace("{y}", y);
      const response = await fetch(url, { signal });
      if (response.status === 404) continue;
      if (!response.ok) {
        return { kind: "unavailable", detail: "データを取得できません" };
      }
      const blob = await response.blob();
      let image;
      let imageUrl;
      try {
        if (typeof createImageBitmap === "function") {
          image = await createImageBitmap(blob);
        } else {
          imageUrl = URL.createObjectURL(blob);
          image = new Image();
          image.src = imageUrl;
          await image.decode();
        }
        const canvas = document.createElement("canvas");
        canvas.width = image.width;
        canvas.height = image.height;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        context.drawImage(image, 0, 0);
        return classifyRiskPixel(
          layer,
          context.getImageData(pixelX, pixelY, 1, 1).data,
        );
      } finally {
        image?.close?.();
        if (imageUrl) URL.revokeObjectURL(imageUrl);
      }
    }
    return { kind: "unavailable", detail: "この地域のタイルは未公開" };
  } catch {
    return { kind: "unavailable", detail: "データを取得できません" };
  }
}

export function distanceKm([latitude1, longitude1], [latitude2, longitude2]) {
  const toRadians = Math.PI / 180;
  const deltaLatitude = (latitude2 - latitude1) * toRadians;
  const deltaLongitude = (longitude2 - longitude1) * toRadians;
  const value =
    Math.sin(deltaLatitude / 2) ** 2 +
    Math.cos(latitude1 * toRadians) *
      Math.cos(latitude2 * toRadians) *
      Math.sin(deltaLongitude / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(value));
}

export function findNearestShelters(position, records) {
  const nearest = Object.fromEntries(
    hazardLayers.map((layer) => [layer.id, null]),
  );
  for (const [latitude, longitude, name, address, mask] of records) {
    const distance = distanceKm(position, [latitude, longitude]);
    if (distance > MAX_SHELTER_DISTANCE_KM) continue;
    for (const layer of hazardLayers) {
      if (
        mask & SHELTER_FLAGS[layer.id] &&
        (!nearest[layer.id] || distance < nearest[layer.id].distanceKm)
      ) {
        nearest[layer.id] = {
          name,
          address,
          position: [latitude, longitude],
          distanceKm: distance,
        };
      }
    }
  }
  return nearest;
}

async function loadShelters() {
  if (!shelterDataPromise) {
    shelterDataPromise = fetch(`${import.meta.env.BASE_URL}data/shelters.json`)
      .then((response) => {
        if (!response.ok) throw new Error("避難場所データを取得できません");
        return response.json();
      })
      .catch((error) => {
        shelterDataPromise = null;
        throw error;
      });
  }
  return shelterDataPromise;
}

export async function analyzePosition(position, signal) {
  const [risks, shelterResult] = await Promise.all([
    Promise.all(
      hazardLayers.map(async (layer) => ({
        id: layer.id,
        ...(await fetchRiskAtPosition(layer, position, signal)),
      })),
    ),
    loadShelters()
      .then((data) => ({
        nearest: findNearestShelters(position, data.records),
        fetchedAt: data.fetchedAt,
      }))
      .catch(() => ({ nearest: null, fetchedAt: null })),
  ]);
  return {
    risks: Object.fromEntries(risks.map(({ id, ...risk }) => [id, risk])),
    ...shelterResult,
  };
}
