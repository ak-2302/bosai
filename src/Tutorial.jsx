import React, { useEffect, useMemo, useState } from "react";
import { analyzePosition } from "./hazardAnalysis.js";
import { DATA_SOURCE_URL, hazardLayers } from "./hazardLayers.js";

const SHELTER_SOURCE_URL = "https://www.gsi.go.jp/bousaichiri/hinanbasho.html";

function formatDistance(distanceKm) {
  return `${distanceKm.toFixed(1)} km`;
}

function createTimelineMemo(place, analysis) {
  const lines = [
    "マイ・タイムライン準備メモ",
    `確認地点：${place.label}（${place.position[0].toFixed(5)}, ${place.position[1].toFixed(5)}）`,
    "災害リスクと対応する指定緊急避難場所（距離は直線距離）",
  ];
  for (const layer of hazardLayers) {
    const risk = analysis.risks[layer.id];
    const shelter = analysis.nearest?.[layer.id];
    lines.push(
      `・${layer.shortLabel}：${risk?.detail ?? "未確認"}`,
      `  避難場所：${shelter ? `${shelter.name}（約${formatDistance(shelter.distanceKm)}、${shelter.address}）` : analysis.nearest ? "30 km以内に対応データなし" : "データを取得できません"}`,
    );
  }
  lines.push(
    "出典：ハザードマップポータルサイトのPNGタイル、国土地理院の指定緊急避難場所データ",
    "着色がない地点も安全とは限りません。避難場所の指定・開設状況と安全な経路は自治体の最新情報で確認してください。",
  );
  return lines.join("\n");
}

function Tutorial({ place, onClose, onShowOnMap, timelineUrl }) {
  const [step, setStep] = useState(1);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!place) {
      setAnalysis(null);
      return;
    }
    let current = true;
    const controller = new AbortController();
    setLoading(true);
    setAnalysis(null);
    setCopied(false);
    analyzePosition(place.position, controller.signal)
      .then((result) => {
        if (current) setAnalysis(result);
      })
      .catch(() => {
        if (current) setAnalysis(null);
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
      controller.abort();
    };
  }, [place]);

  const memo = useMemo(
    () => (place && analysis ? createTimelineMemo(place, analysis) : ""),
    [place, analysis],
  );

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(memo);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <aside
      className="tutorial_panel"
      role="dialog"
      aria-labelledby="tutorial_title"
    >
      <div className="tutorial_header">
        <div>
          <p>使い方ガイド</p>
          <h2 id="tutorial_title">チュートリアル</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="チュートリアルを閉じる"
        >
          ×
        </button>
      </div>
      <div className="tutorial_steps" aria-label="進行状況">
        <span className={step === 1 ? "is_current" : ""}>
          1. 地点と避難場所
        </span>
        <span className={step === 2 ? "is_current" : ""}>2. 準備メモ</span>
      </div>
      {step === 1 ? (
        <div className="tutorial_content">
          <h3>地点ごとの災害リスクを確認</h3>
          <p>
            現在地ボタン、住所検索、または地図のタップで地点を選んでください。6種類のハザード情報と、災害ごとに対応する最寄りの指定緊急避難場所を自動で調べます。
          </p>
          {!place && (
            <p className="tutorial_empty">まず地点を選んでください。</p>
          )}
          {place && (
            <p className="tutorial_place">
              確認地点：<strong>{place.label}</strong>
            </p>
          )}
          {loading && (
            <p className="tutorial_loading" role="status">
              災害情報と避難場所を取得しています…
            </p>
          )}
          {place && !loading && !analysis && (
            <p className="tutorial_empty" role="alert">
              情報を取得できませんでした。地点を選び直して再試行してください。
            </p>
          )}
          {analysis && (
            <>
              <div className="tutorial_results">
                {hazardLayers.map((layer) => {
                  const risk = analysis.risks[layer.id];
                  const shelter = analysis.nearest?.[layer.id];
                  return (
                    <section className="tutorial_result" key={layer.id}>
                      <div className="tutorial_result_heading">
                        <h4>{layer.shortLabel}</h4>
                        <button
                          type="button"
                          onClick={() => onShowOnMap(layer.id, shelter)}
                        >
                          地図で見る
                        </button>
                      </div>
                      <p
                        className={`tutorial_risk ${risk?.kind === "shown" ? "has_risk" : ""}`}
                      >
                        {risk?.detail ?? "未確認"}
                      </p>
                      <p>
                        {shelter
                          ? `最寄りの指定緊急避難場所：${shelter.name}（直線約${formatDistance(shelter.distanceKm)}）`
                          : analysis.nearest
                            ? "30 km以内に対応する避難場所データなし"
                            : "避難場所データを取得できません"}
                      </p>
                    </section>
                  );
                })}
              </div>
              <p className="tutorial_note">
                着色がなくても安全とは限りません。避難場所への経路や開設状況は自治体の最新情報で確認してください。
              </p>
              {analysis.fetchedAt && (
                <p className="tutorial_source">
                  避難場所データ取得日：
                  {new Date(analysis.fetchedAt).toLocaleDateString("ja-JP")}
                </p>
              )}
              <p className="tutorial_source">
                出典：
                <a
                  href={DATA_SOURCE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  ハザードマップポータルサイト
                </a>
                ・
                <a
                  href={SHELTER_SOURCE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  国土地理院 指定緊急避難場所
                </a>
              </p>
              <button
                className="tutorial_next"
                type="button"
                onClick={() => setStep(2)}
              >
                準備メモを作る →
              </button>
            </>
          )}
        </div>
      ) : (
        <div className="tutorial_content">
          <h3>マイ・タイムラインの準備メモ</h3>
          <p>
            調べた災害リスクと避難場所をまとめました。コピーして、マイ・タイムラインを考える際の下書きとして使えます。
          </p>
          <textarea
            className="tutorial_memo"
            value={memo}
            readOnly
            aria-label="マイ・タイムライン準備メモ"
          />
          <div className="tutorial_actions">
            <button type="button" onClick={() => setStep(1)}>
              ← 確認に戻る
            </button>
            <button type="button" onClick={handleCopy}>
              {copied ? "コピーしました" : "メモをコピー"}
            </button>
          </div>
          <a
            className="tutorial_timeline_link"
            href={timelineUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            マイ・タイムライン作成サイトを開く ↗
          </a>
        </div>
      )}
    </aside>
  );
}

export default Tutorial;
