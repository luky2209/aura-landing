import { useEffect, useRef, useState } from "react";
import ArrowUpRight from "./ArrowUpRight";
import { CONTACT, PRODUCT } from "../content";
import { mediaSrc, mediaSrcSet } from "../lib/media";
import { useReducedMotion } from "../hooks/useReducedMotion";

const MAX_RX = 7;
const MAX_RY = 10;
const CAN_WIDTHS = [480, 720, 1080];

export default function ProductTilt() {
  const reducedMotion = useReducedMotion();
  const stageRef = useRef(null);
  const tiltRef = useRef(null);
  const [face, setFace] = useState("front");
  const flipped = face === "back";

  useEffect(() => {
    if (reducedMotion) return;

    const stage = stageRef.current;
    const tilt = tiltRef.current;
    if (!stage || !tilt) return;

    const motion = { rx: 0, ry: 0, tx: 0, ty: 0 };
    const state = { visible: false, touching: false, raf: 0 };

    const apply = () => {
      tilt.style.setProperty("--rx", `${motion.rx.toFixed(2)}deg`);
      tilt.style.setProperty("--ry", `${motion.ry.toFixed(2)}deg`);
    };

    const tick = () => {
      state.raf = 0;
      if (!state.visible || document.hidden) return;

      let delta = 0;
      ["rx", "ry"].forEach((key) => {
        const target = key === "rx" ? motion.tx : motion.ty;
        const next = motion[key] + (target - motion[key]) * 0.14;
        delta = Math.max(delta, Math.abs(next - motion[key]));
        motion[key] = next;
      });

      apply();

      if (delta > 0.015 || state.touching) {
        state.raf = requestAnimationFrame(tick);
      }
    };

    const start = () => {
      if (!state.raf && state.visible && !document.hidden) {
        state.raf = requestAnimationFrame(tick);
      }
    };

    const setTargets = (rx, ry) => {
      motion.tx = rx;
      motion.ty = ry;
      start();
    };

    const reset = () => {
      state.touching = false;
      setTargets(0, 0);
    };

    const onPointerDown = (event) => {
      if (event.pointerType !== "mouse") state.touching = true;
    };

    const onPointerMove = (event) => {
      if (event.pointerType !== "mouse" && !state.touching) return;

      const rect = stage.getBoundingClientRect();
      const x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
      const y = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));

      setTargets(-(y - 0.5) * 2 * MAX_RX, (x - 0.5) * 2 * MAX_RY);
    };

    const onVisibility = () => {
      if (!document.hidden) start();
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        state.visible = entry.isIntersecting;
        if (state.visible) start();
      },
      { threshold: 0.2 },
    );

    observer.observe(stage);
    apply();

    stage.addEventListener("pointerdown", onPointerDown);
    stage.addEventListener("pointermove", onPointerMove);
    stage.addEventListener("pointerleave", reset);
    window.addEventListener("pointerup", reset);
    window.addEventListener("pointercancel", reset);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelAnimationFrame(state.raf);
      observer.disconnect();
      stage.removeEventListener("pointerdown", onPointerDown);
      stage.removeEventListener("pointermove", onPointerMove);
      stage.removeEventListener("pointerleave", reset);
      window.removeEventListener("pointerup", reset);
      window.removeEventListener("pointercancel", reset);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [reducedMotion]);

  return (
    <section className="product section" id="producto">
      <div className="shell">
        <header className="section-head product__head">
          <p className="eyebrow">
            <span>02</span> El objeto
          </p>
          <h2>
            Giralo. Sentilo. <span className="chrome-text">Despertá.</span>
          </h2>
          <p>
            Una superficie de cromo líquido que reacciona a tu mano. Inclinala y
            el reflejo cambia con vos.
          </p>
        </header>

        <div className="product__layout">
          <div className="product__visual">
            <div className="product__stage" ref={stageRef}>
              <div className="product__halo" aria-hidden="true" />

              <div className="product__tilt" ref={tiltRef}>
                <div className={`product__flip${flipped ? " is-flipped" : ""}`}>
                  <div
                    className="product__face product__face--front"
                    aria-hidden={flipped}
                  >
                    <img
                      src={mediaSrc(PRODUCT.images.front, 720)}
                      srcSet={mediaSrcSet(PRODUCT.images.front, CAN_WIDTHS)}
                      sizes="(min-width: 768px) 40vw, 85vw"
                      alt={PRODUCT.images.frontAlt}
                      width="1536"
                      height="2752"
                      loading="lazy"
                      decoding="async"
                      draggable="false"
                    />
                  </div>

                  <div
                    className="product__face product__face--back"
                    aria-hidden={!flipped}
                  >
                    <img
                      src={mediaSrc(PRODUCT.images.back, 720)}
                      srcSet={mediaSrcSet(PRODUCT.images.back, CAN_WIDTHS)}
                      sizes="(min-width: 768px) 40vw, 85vw"
                      alt={PRODUCT.images.backAlt}
                      width="1536"
                      height="2752"
                      loading="lazy"
                      decoding="async"
                      draggable="false"
                    />
                  </div>
                </div>
              </div>
            </div>

            <button
              className="product__flip-btn"
              type="button"
              aria-pressed={flipped}
              onClick={() => setFace((current) => (current === "front" ? "back" : "front"))}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                <path
                  d="M3.2 8a4.8 4.8 0 1 0 1.5-3.5M3.2 2.9v2.5h2.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              {flipped ? "Ver frente" : "Ver dorso"}
            </button>

            <span className="sr-only" role="status">
              {flipped
                ? "Mostrando el dorso de la lata."
                : "Mostrando el frente de la lata."}
            </span>

            <p className="product__hint">
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path
                  d="M9 11.5V6.2a1.7 1.7 0 0 1 3.4 0v4.6m0-1.4a1.7 1.7 0 0 1 3.4 0v1.8m0-1.1a1.7 1.7 0 0 1 3.4 0V15a6 6 0 0 1-6 6h-.8a5 5 0 0 1-4.3-2.5L5.4 14a1.7 1.7 0 0 1 2.6-2.1L9 13"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Mové el dedo sobre la lata
            </p>
          </div>

          <div className="product__info">
            <div className="product__title-row">
              <h3>{PRODUCT.code}</h3>
              <span>Ed. 001</span>
            </div>

            <p className="product__variant">{PRODUCT.variant}</p>
            <p className="product__desc">{PRODUCT.description}</p>

            <ul className="product__stats">
              {PRODUCT.stats.map((stat) => (
                <li key={stat.label}>
                  <strong>
                    {stat.value}
                    <small>{stat.unit}</small>
                  </strong>
                  <span>{stat.label}</span>
                </li>
              ))}
            </ul>

            <div className="product__price">
              <span>{PRODUCT.price}</span>
              <small>{PRODUCT.volume} · Envíos a todo el país</small>
            </div>

            <div className="product__actions">
              <a
                className="btn btn--neon"
                href={CONTACT.whatsapp}
                target="_blank"
                rel="noopener"
              >
                Conseguir AURA
                <ArrowUpRight />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
