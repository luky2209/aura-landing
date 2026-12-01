import { useId, useRef, useState } from "react";
import { INGREDIENTS } from "../content";
import { useReducedMotion } from "../hooks/useReducedMotion";

const CHANNELS = INGREDIENTS;
const LAST = CHANNELS.length - 1;
const STEP_DEG = 360 / CHANNELS.length;
const ARC_RADIUS = 88;
const ARC_CIRCUMFERENCE = 2 * Math.PI * ARC_RADIUS;
const HAPTIC_GAP_MS = 40;
const SWIPE_SLOP = 7;

const pad = (value) => String(value).padStart(2, "0");
const clampChannel = (value) => Math.min(LAST, Math.max(0, value));

function NavArrow({ direction }) {
  const path =
    direction === "left" ? "M10 3.5 5.5 8l4.5 4.5" : "M6 3.5 10.5 8 6 12.5";

  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path
        d={path}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function FormulaDial() {
  const reducedMotion = useReducedMotion();
  const [active, setActive] = useState(0);

  const activeRef = useRef(0);
  const visorRef = useRef(null);
  const lastBuzzRef = useRef(0);
  const dragRef = useRef({
    id: null,
    startX: 0,
    startY: 0,
    committed: false,
  });

  const rawId = useId();
  const hintId = `aura-dial-hint-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  const channel = CHANNELS[active];
  const channelNumber = pad(active + 1);
  const total = pad(CHANNELS.length);
  const valueText = `Canal ${channelNumber} de ${total}: ${channel.name}, ${channel.dose}, ${channel.role}`;

  // En vivo gira el anillo; con reduced motion queda quieto y salta el marcador.
  const angle = reducedMotion ? 0 : -active * STEP_DEG;
  const markerAngle = reducedMotion ? active * STEP_DEG : 0;

  const emitHaptic = () => {
    if (reducedMotion) return;

    const now = performance.now();
    if (now - lastBuzzRef.current < HAPTIC_GAP_MS) return;
    lastBuzzRef.current = now;

    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      try {
        navigator.vibrate(6);
      } catch {
        // Vibración no disponible: el dial sigue funcionando igual.
      }
    }
  };

  const commit = (value) => {
    const next = clampChannel(value);
    if (next === activeRef.current) return;

    activeRef.current = next;
    setActive(next);
    emitHaptic();
  };

  const stopDragging = () => {
    const drag = dragRef.current;
    if (drag.id != null && visorRef.current?.hasPointerCapture?.(drag.id)) {
      try {
        visorRef.current.releasePointerCapture(drag.id);
      } catch {
        // El navegador ya liberó la captura.
      }
    }

    dragRef.current = { id: null, startX: 0, startY: 0, committed: false };
    visorRef.current?.classList.remove("is-dragging");
  };

  const onPointerDown = (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (dragRef.current.id != null) return;

    dragRef.current = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      committed: false,
    };

    try {
      visorRef.current?.setPointerCapture(event.pointerId);
    } catch {
      // Sin captura el gesto igual funciona dentro del visor.
    }

    visorRef.current?.classList.add("is-dragging");
  };

  const onPointerMove = (event) => {
    const drag = dragRef.current;
    if (drag.id !== event.pointerId || drag.committed) return;

    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    const horizontal = Math.abs(dx) > SWIPE_SLOP && Math.abs(dx) > Math.abs(dy);
    const vertical = Math.abs(dy) > SWIPE_SLOP && Math.abs(dy) > Math.abs(dx);

    // Un gesto vertical pertenece a la página: el scroll nunca se bloquea.
    if (vertical) {
      stopDragging();
      return;
    }
    if (!horizontal) return;

    dragRef.current = { ...drag, committed: true };
    commit(activeRef.current + (dx > 0 ? 1 : -1));
  };

  const onPointerUp = (event) => {
    if (dragRef.current.id === event.pointerId) stopDragging();
  };

  const onKeyDown = (event) => {
    let next = null;

    switch (event.key) {
      case "ArrowRight":
      case "ArrowUp":
        next = activeRef.current + 1;
        break;
      case "ArrowLeft":
      case "ArrowDown":
        next = activeRef.current - 1;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = LAST;
        break;
      default:
        return;
    }

    event.preventDefault();
    commit(next);
  };

  return (
    <section className="formula section" id="formula">
      <div className="shell">
        <header className="section-head formula__head">
          <p className="eyebrow">
            <span>03</span> Dosificación
          </p>
          <h2>
            Girá la fórmula. <span className="chrome-text">Sentí cada dosis.</span>
          </h2>
          <p>
            Ocho compuestos, ocho paradas magnéticas. Tocá un número, deslizá el
            visor o usá las flechas: el dial alinea la dosis y la señal cambia.
          </p>
        </header>

        <div
          className="formula__frame"
          data-motion={reducedMotion ? "static" : "live"}
        >
          <div className="formula__hud" aria-hidden="true">
            <span>LAB / F-01</span>
            <span>
              CANAL {channelNumber} / {total}
            </span>
          </div>

          <div
            className="formula__dial"
            style={{ "--angle": `${angle}deg`, "--marker-angle": `${markerAngle}deg` }}
          >
            <div className="formula__dial-stage">
              <div className="formula__grid" aria-hidden="true" />

              <div className="formula__marker-wrap" aria-hidden="true">
                <span className="formula__marker" />
              </div>

              <div className="formula__ring" aria-hidden="true">
                {CHANNELS.map((ingredient, index) => (
                  <span
                    className={`formula__node${index === active ? " is-active" : ""}`}
                    style={{ "--node-angle": `${index * STEP_DEG}deg` }}
                    key={ingredient.name}
                    onPointerDown={() => commit(index)}
                  >
                    <span className="formula__node-face">{pad(index + 1)}</span>
                  </span>
                ))}
              </div>

              <div
                className="formula__visor"
                ref={visorRef}
                role="slider"
                tabIndex={0}
                aria-label="Dial de dosificación de la fórmula"
                aria-orientation="horizontal"
                aria-valuemin={1}
                aria-valuemax={CHANNELS.length}
                aria-valuenow={active + 1}
                aria-valuetext={valueText}
                aria-describedby={hintId}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={stopDragging}
                onLostPointerCapture={stopDragging}
                onKeyDown={onKeyDown}
              >
                <svg
                  className="formula__arc"
                  viewBox="0 0 200 200"
                  aria-hidden="true"
                  focusable="false"
                >
                  <circle
                    className="formula__arc-track"
                    cx="100"
                    cy="100"
                    r={ARC_RADIUS}
                  />
                  <circle
                    className="formula__arc-fill"
                    cx="100"
                    cy="100"
                    r={ARC_RADIUS}
                    strokeDasharray={ARC_CIRCUMFERENCE.toFixed(2)}
                    strokeDashoffset={(ARC_CIRCUMFERENCE * (1 - channel.load)).toFixed(2)}
                  />
                </svg>

                <div className="formula__readout">
                  <p className="formula__channel">
                    <span className="formula__index outline-text">{channelNumber}</span>
                    <span className="formula__of">/ {total}</span>
                  </p>
                  <h3 className="formula__name">{channel.name}</h3>
                  <p className="formula__dose">{channel.dose}</p>
                  <p className="formula__role">{channel.role}</p>
                </div>
              </div>
            </div>

            <div className="formula__nav">
              <button
                type="button"
                aria-label="Ingrediente anterior"
                onClick={() => commit(active - 1)}
                disabled={active === 0}
              >
                <NavArrow direction="left" />
              </button>
              <button
                type="button"
                aria-label="Ingrediente siguiente"
                onClick={() => commit(active + 1)}
                disabled={active === LAST}
              >
                <NavArrow direction="right" />
              </button>
            </div>

            <p className="formula__hint" id={hintId}>
              Tocá un número, deslizá el visor o usá las flechas
            </p>

            <p
              className="formula__live"
              aria-live={reducedMotion ? "polite" : "off"}
              aria-atomic="true"
            >
              {valueText}
            </p>
          </div>
        </div>

        <div className="formula__actions">
          <details className="formula__details">
            <summary>Composición completa</summary>
            <ul>
              {CHANNELS.map((ingredient) => (
                <li key={ingredient.name}>
                  <span>{ingredient.name}</span>
                  <span>{ingredient.role}</span>
                  <strong>{ingredient.dose}</strong>
                </li>
              ))}
            </ul>
          </details>
        </div>
      </div>
    </section>
  );
}
