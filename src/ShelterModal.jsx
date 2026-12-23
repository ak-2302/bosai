import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

function ShelterModal({ shelters, sourceUrl, onClose, returnFocusTo }) {
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const backButtonRef = useRef(null);
  const choicesRef = useRef(null);
  const [shelter, setShelter] = useState(
    shelters.length === 1 ? shelters[0] : null,
  );

  useEffect(() => {
    if (shelter && shelters.length > 1) backButtonRef.current?.focus();
    if (!shelter && shelters.length > 1) choicesRef.current?.focus();
  }, [shelter, shelters.length]);

  useEffect(() => {
    closeButtonRef.current?.focus();
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = [
        ...dialogRef.current.querySelectorAll("button, a[href]"),
      ];
      const first = focusable[0];
      const last = focusable.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      returnFocusTo?.focus();
    };
  }, [onClose, returnFocusTo]);

  return createPortal(
    <div
      className="shelter_modal_backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="shelter_modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="shelter_modal_title"
        ref={dialogRef}
      >
        <div className="shelter_modal_header">
          <div>
            <p className="shelter_modal_type">
              {shelter?.type === "welfare" ? "福祉避難所" : "指定避難所"}
            </p>
            <h2 id="shelter_modal_title">
              {shelter?.name ?? `同じ位置の指定避難所（${shelters.length}件）`}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="避難所情報を閉じる"
            ref={closeButtonRef}
          >
            ×
          </button>
        </div>
        <div className="shelter_modal_content">
          {shelter ? (
            <>
              {shelters.length > 1 && (
                <button
                  className="shelter_modal_back_button"
                  type="button"
                  onClick={() => setShelter(null)}
                  ref={backButtonRef}
                >
                  ← 施設一覧に戻る
                </button>
              )}
              <dl>
                <div>
                  <dt>所在地</dt>
                  <dd>{shelter.address}</dd>
                </div>
                {shelter.note && (
                  <div>
                    <dt>つくば市の備考</dt>
                    <dd>{shelter.note}</dd>
                  </div>
                )}
              </dl>
              {shelter.type === "welfare" && (
                <p className="shelter_modal_warning">
                  福祉避難所には、原則として自宅から直接避難できません。市の案内を確認してください。
                </p>
              )}
            </>
          ) : (
            <div className="shelter_modal_choices">
              {shelters.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setShelter(item)}
                  ref={index === 0 ? choicesRef : undefined}
                >
                  {item.name}
                </button>
              ))}
            </div>
          )}
          <p className="shelter_modal_notice">
            指定避難所は滞在するための施設で、指定緊急避難場所とは異なります。開設状況や災害ごとの利用可否は、つくば市の最新情報で確認してください。
          </p>
          <a href={sourceUrl} target="_blank" rel="noopener noreferrer">
            つくば市の指定避難所一覧を見る <span aria-hidden="true">↗</span>
          </a>
          <p className="shelter_modal_source">
            出典：つくば市
            指定避難所一覧（2026年4月時点）。位置は国土地理院の公開データ等を使用。
          </p>
        </div>
      </section>
    </div>,
    document.body,
  );
}

export default ShelterModal;
