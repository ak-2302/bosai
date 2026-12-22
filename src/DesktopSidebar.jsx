import React from "react";
import { DATA_SOURCE_URL, hazardLayers } from "./hazardLayers";

function DesktopSidebar({
  activeIds,
  opacities,
  onToggle,
  onOpacityChange,
  onClose,
}) {
  return (
    <aside
      className="desktop_sidebar"
      id="desktop_sidebar"
      aria-label="重ねる情報"
    >
      <div className="desktop_sidebar_header">
        <h2>重ねる情報</h2>
        <button type="button" onClick={onClose} aria-label="サイドバーを閉じる">
          ×
        </button>
      </div>
      <div className="desktop_sidebar_content">
        <div className="desktop_layer_list">
          {hazardLayers.map((layer) => {
            const visible = activeIds.includes(layer.id);
            return (
              <section className="desktop_layer_item" key={layer.id}>
                <button
                  className={`desktop_layer_button ${visible ? "is_active" : ""}`}
                  type="button"
                  onClick={() => onToggle(layer.id)}
                  aria-pressed={visible}
                  aria-label={`${layer.shortLabel}を${visible ? "非表示" : "表示"}にする`}
                >
                  <span className="desktop_layer_name">{layer.shortLabel}</span>
                  <span className="desktop_layer_state" aria-hidden="true">
                    {visible ? "表示中" : "非表示"}
                  </span>
                </button>
                <label className="desktop_opacity_control">
                  <span>表示の濃さ</span>
                  <input
                    type="range"
                    min="0.2"
                    max="0.9"
                    step="0.01"
                    value={opacities[layer.id]}
                    onChange={(event) =>
                      onOpacityChange(layer.id, Number(event.target.value))
                    }
                    aria-label={`${layer.shortLabel}の表示の濃さ`}
                  />
                  <strong>{Math.round(opacities[layer.id] * 100)}%</strong>
                </label>
              </section>
            );
          })}
        </div>
        <section
          className="desktop_legend"
          aria-labelledby="desktop_legend_title"
        >
          <h3 id="desktop_legend_title">洪水の浸水深</h3>
          <ul>
            {hazardLayers[0].legend.map(([color, label]) => (
              <li key={label}>
                <span style={{ backgroundColor: color }} aria-hidden="true" />
                {label}
              </li>
            ))}
          </ul>
        </section>
        <a
          className="desktop_data_link"
          href={DATA_SOURCE_URL}
          target="_blank"
          rel="noreferrer"
        >
          データ配信について ↗
        </a>
      </div>
    </aside>
  );
}

export default DesktopSidebar;
