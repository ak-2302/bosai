import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  CircleMarker,
  MapContainer,
  Marker,
  TileLayer,
  Tooltip,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import DesktopSidebar from "./DesktopSidebar";
import tsukubaShelterData from "./data/tsukuba-shelters.json";
import { getCurrentLocation } from "./geolocation";
import { DATA_SOURCE_URL, hazardLayers } from "./hazardLayers";
import ShelterModal from "./ShelterModal";
import { groupSheltersByPosition } from "./shelterGroups";
import Tutorial from "./Tutorial";

const INITIAL_CENTER = [36.2, 138.25];
const INITIAL_ZOOM = 5;
const MY_TIMELINE_URL = "https://sonpo-bosai.jp/sonpo_digital_my_timeline/";
const TSUKUBA_SHELTERS = tsukubaShelterData.shelters;
const TSUKUBA_SHELTER_GROUPS = groupSheltersByPosition(TSUKUBA_SHELTERS);
const TSUKUBA_SHELTER_BOUNDS = L.latLngBounds(
  TSUKUBA_SHELTERS.map((shelter) => shelter.position),
);

function MapZoomObserver({ onZoomChange }) {
  useMapEvents({
    zoomend(event) {
      onZoomChange(event.target.getZoom());
    },
  });
  return null;
}

function MapClickSelector({ onSelect }) {
  useMapEvents({
    click(event) {
      onSelect([event.latlng.lat, event.latlng.lng], "地図で選択した地点");
    },
  });
  return null;
}

function SearchBox({ onSelect }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  async function handleSubmit(event) {
    event.preventDefault();
    const keyword = query.trim();
    if (!keyword) return;
    setStatus("検索中…");
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=jp&q=${encodeURIComponent(keyword)}`,
        { headers: { Accept: "application/json" } },
      );
      if (!response.ok) throw new Error();
      const [result] = await response.json();
      if (!result) {
        setStatus("該当する場所が見つかりません");
        return;
      }
      onSelect([Number(result.lat), Number(result.lon)], result.display_name);
      setStatus("");
    } catch {
      setStatus("検索に失敗しました。入力内容を確認してください");
    }
  }
  return (
    <form className="search_form" onSubmit={handleSubmit} role="search">
      <label className="sr_only" htmlFor="location_search">
        住所・施設名を検索
      </label>
      <span className="search_icon" aria-hidden="true">
        ⌕
      </span>
      <input
        id="location_search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="住所・施設名を検索"
        autoComplete="off"
      />
      <button type="submit">検索</button>
      {status && (
        <p className="search_status" role="status">
          {status}
        </p>
      )}
    </form>
  );
}

function LayerRail({ activeIds, selectedId, onSelect, onToggle }) {
  return (
    <nav className="layer_rail" aria-label="重ねる情報">
      <div className="rail_header">
        <span aria-hidden="true">▱</span>
        <h2>重ねる情報</h2>
      </div>
      <div className="layer_list">
        {hazardLayers.map((layer) => {
          const active = activeIds.includes(layer.id);
          return (
            <div
              className={`layer_row ${selectedId === layer.id ? "is_selected" : ""} ${active ? "is_active" : ""}`}
              key={layer.id}
            >
              <button
                className="layer_select"
                type="button"
                onClick={() => onSelect(layer.id)}
                aria-current={selectedId === layer.id ? "true" : undefined}
              >
                <span className="layer_symbol" aria-hidden="true">
                  {layer.icon}
                </span>
                <span>
                  <small>{layer.category}</small>
                  {layer.shortLabel}
                </span>
              </button>
              <button
                className="layer_toggle"
                type="button"
                onClick={() => onToggle(layer.id)}
                aria-pressed={active}
                aria-label={`${layer.shortLabel}を${active ? "非表示" : "表示"}にする`}
              >
                {active ? "✓" : "+"}
              </button>
            </div>
          );
        })}
      </div>
      <p className="rail_note">
        名前で詳細を確認し、右のボタンで表示を切り替えます。
      </p>
    </nav>
  );
}

function LayerInspector({
  layer,
  isVisible,
  opacity,
  onVisibleChange,
  onOpacityChange,
  onClose,
}) {
  return (
    <aside className="layer_inspector" aria-label={`${layer.title}の設定`}>
      <div className="inspector_heading">
        <div>
          <p className="eyebrow">表示中の情報</p>
          <h2>{layer.title}</h2>
        </div>
        <a
          href={DATA_SOURCE_URL}
          target="_blank"
          rel="noreferrer"
          aria-label="タイル配信情報を別タブで開く"
        >
          ↗
        </a>
        <button
          className="mobile_close_button"
          type="button"
          onClick={onClose}
          aria-label="設定を閉じる"
        >
          閉じる
        </button>
      </div>
      <p className="layer_description">{layer.description}</p>
      <div className="control_row">
        <span>地図に重ねる</span>
        <label className="switch">
          <input
            type="checkbox"
            checked={isVisible}
            onChange={(event) => onVisibleChange(event.target.checked)}
          />
          <span className="switch_ui" />
          <span className="switch_label">
            {isVisible ? "表示中" : "非表示"}
          </span>
        </label>
      </div>
      <label className="opacity_control">
        <span>
          表示の濃さ <strong>{Math.round(opacity * 100)}%</strong>
        </span>
        <input
          type="range"
          min="0.2"
          max="0.9"
          step="0.01"
          value={opacity}
          onChange={(event) => onOpacityChange(Number(event.target.value))}
          disabled={!isVisible}
        />
      </label>
      {layer.legend && (
        <section className="legend" aria-labelledby="legend_title">
          <h3 id="legend_title">
            浸水の深さ <span>（想定最大規模）</span>
          </h3>
          <ul>
            {layer.legend.map(([color, label]) => (
              <li key={label}>
                <span style={{ backgroundColor: color }} aria-hidden="true" />
                {label}
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="inspector_note">
        <strong>確認のポイント</strong>
        <p>{layer.notice}</p>
      </div>
      <p className="source_caption">出典：{layer.source}</p>
    </aside>
  );
}

function App() {
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [map, setMap] = useState(null);
  const [mapZoom, setMapZoom] = useState(INITIAL_ZOOM);
  const [selectedShelters, setSelectedShelters] = useState(null);
  const shelterMarkerRef = useRef(null);
  const [activeIds, setActiveIds] = useState(["flood"]);
  const [selectedId, setSelectedId] = useState("flood");
  const [opacities, setOpacities] = useState({
    flood: 0.62,
    "inland-water": 0.6,
    "storm-surge": 0.6,
    tsunami: 0.6,
    "debris-flow": 0.65,
    "steep-slope": 0.65,
  });
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [previewShelter, setPreviewShelter] = useState(null);
  const selectedLayer =
    hazardLayers.find((layer) => layer.id === selectedId) ?? hazardLayers[0];
  const markerIcon = useMemo(
    () =>
      L.divIcon({
        className: "location_pin_wrapper",
        html: '<span class="location_pin" aria-hidden="true"></span>',
        iconSize: [30, 42],
        iconAnchor: [15, 42],
      }),
    [],
  );
  const shelterIcons = useMemo(
    () =>
      Object.fromEntries(
        ["general", "welfare", "multiple"].map((type) => [
          type,
          L.divIcon({
            className: `shelter_pin_wrapper ${type}`,
            html: `<span class="shelter_pin" aria-hidden="true">${type === "welfare" ? "福" : type === "multiple" ? "2" : "避"}</span>`,
            iconSize: [28, 34],
            iconAnchor: [14, 32],
          }),
        ]),
      ),
    [],
  );
  const closeShelterModal = useCallback(() => setSelectedShelters(null), []);
  const toggleLayer = (id, forceVisible) =>
    setActiveIds((ids) => {
      const visible =
        typeof forceVisible === "boolean" ? forceVisible : !ids.includes(id);
      return visible
        ? [...new Set([...ids, id])]
        : ids.filter((layerId) => layerId !== id);
    });
  const handleSelectLayer = (id) => setSelectedId(id);
  const handleLocationSelect = (nextCenter, label) => {
    setSelectedPlace({ position: nextCenter, label: label.split(",")[0] });
    setPreviewShelter(null);
    map?.flyTo(nextCenter, 14, { duration: 0.7 });
    setLocationError("");
  };
  const handleCurrentLocation = async () => {
    setLocating(true);
    setLocationError("");
    try {
      const position = await getCurrentLocation(navigator.geolocation);
      setSelectedPlace({ position, label: "現在地" });
      setPreviewShelter(null);
      map?.flyTo(position, 15, { duration: 0.7 });
    } catch (error) {
      setLocationError(error.message);
    } finally {
      setLocating(false);
    }
  };
  const handleMapSelect = (position, label) => {
    setSelectedPlace({ position, label });
    setPreviewShelter(null);
  };
  const handleShowOnMap = (layerId, shelter) => {
    toggleLayer(layerId, true);
    setPreviewShelter(shelter);
    if (shelter && selectedPlace) {
      map?.fitBounds([selectedPlace.position, shelter.position], {
        padding: [70, 70],
        maxZoom: 15,
      });
    }
  };
  const handleShowTsukubaShelters = () => {
    setSettingsOpen(false);
    setTutorialOpen(false);
    map?.fitBounds(TSUKUBA_SHELTER_BOUNDS, {
      padding: [42, 42],
      maxZoom: 12,
    });
  };
  return (
    <main className="app_shell">
      <header className="top_bar">
        <div className="brand" aria-label="防災マップ">
          <span className="brand_mark" aria-hidden="true">
            ◒
          </span>
          <h1>防災マップ</h1>
        </div>
        <SearchBox onSelect={handleLocationSelect} />
        <a
          className="source_link"
          href={DATA_SOURCE_URL}
          target="_blank"
          rel="noreferrer"
        >
          データ配信について <span aria-hidden="true">↗</span>
        </a>
      </header>
      <section className="map_region" aria-label="防災情報地図">
        <MapContainer
          ref={setMap}
          center={INITIAL_CENTER}
          zoom={INITIAL_ZOOM}
          className="map_canvas"
          zoomControl={false}
        >
          <MapClickSelector onSelect={handleMapSelect} />
          <MapZoomObserver onZoomChange={setMapZoom} />
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            maxZoom={19}
          />
          {hazardLayers
            .filter((layer) => activeIds.includes(layer.id))
            .map((layer, index) => (
              <TileLayer
                key={layer.id}
                attribution={`<a href="${DATA_SOURCE_URL}">${layer.title}：国土地理院</a>`}
                url={layer.url}
                opacity={opacities[layer.id]}
                maxZoom={17}
                minZoom={2}
                zIndex={420 + index}
              />
            ))}
          {selectedPlace && (
            <>
              <Marker
                position={selectedPlace.position}
                icon={markerIcon}
                zIndexOffset={1000}
              >
                <Tooltip direction="top" offset={[0, -36]} permanent>
                  {selectedPlace.label}
                </Tooltip>
              </Marker>
              <CircleMarker
                center={selectedPlace.position}
                radius={18}
                pathOptions={{
                  color: "#1769aa",
                  weight: 1,
                  fillColor: "#1769aa",
                  fillOpacity: 0.12,
                }}
              />
            </>
          )}
          {previewShelter && (
            <CircleMarker
              center={previewShelter.position}
              radius={10}
              pathOptions={{
                color: "#005f3d",
                fillColor: "#19a66c",
                fillOpacity: 0.85,
              }}
            >
              <Tooltip direction="top" permanent>
                {previewShelter.name}（指定緊急避難場所）
              </Tooltip>
            </CircleMarker>
          )}
          {mapZoom >= 10 &&
            TSUKUBA_SHELTER_GROUPS.map((group) => (
              <Marker
                key={group[0].id}
                position={group[0].position}
                icon={
                  shelterIcons[group.length > 1 ? "multiple" : group[0].type]
                }
                title={
                  group.length > 1
                    ? `${group[0].name}ほか（指定避難所${group.length}件）`
                    : `${group[0].name}（${group[0].type === "welfare" ? "福祉避難所" : "指定避難所"}）`
                }
                eventHandlers={{
                  click(event) {
                    shelterMarkerRef.current = event.target.getElement();
                    setSelectedShelters(group);
                  },
                }}
              >
                <Tooltip direction="top">
                  {group.length > 1
                    ? `${group[0].name}ほか${group.length - 1}件`
                    : group[0].name}
                </Tooltip>
              </Marker>
            ))}
        </MapContainer>
        {tutorialOpen ? (
          <Tutorial
            place={selectedPlace}
            onClose={() => {
              setTutorialOpen(false);
              setPreviewShelter(null);
            }}
            onShowOnMap={handleShowOnMap}
            timelineUrl={MY_TIMELINE_URL}
          />
        ) : desktopSidebarOpen ? (
          <DesktopSidebar
            activeIds={activeIds}
            opacities={opacities}
            onToggle={(id) => toggleLayer(id)}
            onOpacityChange={(id, value) =>
              setOpacities((items) => ({ ...items, [id]: value }))
            }
            onClose={() => setDesktopSidebarOpen(false)}
          />
        ) : (
          <button
            className="desktop_sidebar_open"
            type="button"
            onClick={() => setDesktopSidebarOpen(true)}
          >
            <span aria-hidden="true">☰</span> 重ねる情報
          </button>
        )}
        <button
          className={`mobile_settings_button ${settingsOpen || tutorialOpen ? "is_hidden" : ""}`}
          type="button"
          onClick={() => setSettingsOpen(true)}
          aria-expanded={settingsOpen}
          aria-controls="hazard_settings"
        >
          <span aria-hidden="true">▱</span>
          重ねる情報
        </button>
        <div
          id="hazard_settings"
          className={`map_panels ${settingsOpen && !tutorialOpen ? "is_open" : ""}`}
        >
          <LayerRail
            activeIds={activeIds}
            selectedId={selectedId}
            onSelect={handleSelectLayer}
            onToggle={(id) => toggleLayer(id)}
          />
          <LayerInspector
            layer={selectedLayer}
            isVisible={activeIds.includes(selectedId)}
            opacity={opacities[selectedId]}
            onVisibleChange={(visible) => toggleLayer(selectedId, visible)}
            onOpacityChange={(value) =>
              setOpacities((items) => ({ ...items, [selectedId]: value }))
            }
            onClose={() => setSettingsOpen(false)}
          />
        </div>
        <section className="map_tools" aria-label="地図操作">
          <button type="button" onClick={() => map?.zoomIn()} aria-label="拡大">
            +
          </button>
          <button
            type="button"
            onClick={() => map?.zoomOut()}
            aria-label="縮小"
          >
            −
          </button>
          <button
            type="button"
            className="location_button"
            onClick={handleCurrentLocation}
            disabled={locating}
            aria-busy={locating}
          >
            {locating ? "取得中…" : "現在地へ移動"}
          </button>
          <button
            type="button"
            className="shelter_jump_button"
            onClick={handleShowTsukubaShelters}
          >
            つくば市の指定避難所（{TSUKUBA_SHELTERS.length}件）
          </button>
          <button
            type="button"
            className="tutorial_open_button"
            onClick={() => {
              setSettingsOpen(false);
              setTutorialOpen(true);
            }}
            aria-expanded={tutorialOpen}
            aria-controls="tutorial_title"
          >
            チュートリアル
          </button>
          <a
            className="timeline_link"
            href={MY_TIMELINE_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="マイ・タイムラインを作る（日本損害保険協会のサイトを新しいタブで開く）"
          >
            マイ・タイムラインを作る <span aria-hidden="true">↗</span>
          </a>
          {(locating || locationError) && (
            <p className="location_status" role="status">
              {locationError || "現在地を取得しています…"}
            </p>
          )}
        </section>
        <footer className="map_footer">
          <span>
            PNGタイルを利用した独自UIです。情報を選んで重ねて確認できます。
          </span>
          <span>データ出典：国土地理院・国土交通省・つくば市</span>
        </footer>
      </section>
      {selectedShelters && (
        <ShelterModal
          shelters={selectedShelters}
          sourceUrl={tsukubaShelterData.sources.cityList}
          onClose={closeShelterModal}
          returnFocusTo={shelterMarkerRef.current}
        />
      )}
    </main>
  );
}

export default App;
