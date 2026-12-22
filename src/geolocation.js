const POSITION_OPTIONS = {
  enableHighAccuracy: false,
  timeout: 15000,
  maximumAge: 30000,
};

export function getCurrentLocation(geolocation) {
  return new Promise((resolve, reject) => {
    if (!geolocation) {
      reject(
        new Error(
          "現在地を取得できません。HTTPSまたはlocalhostで開いてください。",
        ),
      );
      return;
    }

    geolocation.getCurrentPosition(
      ({ coords }) => resolve([coords.latitude, coords.longitude]),
      (error) => {
        const messages = {
          1: "位置情報が許可されていません。ブラウザの権限設定を確認してください。",
          2: "現在地を取得できませんでした。端末の位置情報設定を確認してください。",
          3: "現在地の取得がタイムアウトしました。もう一度お試しください。",
        };
        reject(
          new Error(messages[error.code] ?? "現在地を取得できませんでした。"),
        );
      },
      POSITION_OPTIONS,
    );
  });
}
