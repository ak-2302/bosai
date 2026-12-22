import assert from "node:assert/strict";
import test from "node:test";
import { getCurrentLocation } from "../src/geolocation.js";

test("取得した緯度経度を返し、PCでも取得しやすい設定を使う", async () => {
  let options;
  const geolocation = {
    getCurrentPosition(onSuccess, _onError, providedOptions) {
      options = providedOptions;
      onSuccess({ coords: { latitude: 35.68, longitude: 139.76 } });
    },
  };

  assert.deepEqual(await getCurrentLocation(geolocation), [35.68, 139.76]);
  assert.deepEqual(options, {
    enableHighAccuracy: false,
    timeout: 15000,
    maximumAge: 30000,
  });
});

test("権限拒否とタイムアウトを案内する", async () => {
  for (const [code, message] of [
    [1, "許可されていません"],
    [3, "タイムアウト"],
  ]) {
    const geolocation = {
      getCurrentPosition(_onSuccess, onError) {
        onError({ code });
      },
    };
    await assert.rejects(getCurrentLocation(geolocation), (error) =>
      error.message.includes(message),
    );
  }
});

test("位置情報APIを利用できない場合に案内する", async () => {
  await assert.rejects(getCurrentLocation(undefined), /HTTPSまたはlocalhost/);
});
