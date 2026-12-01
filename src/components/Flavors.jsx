import { useRef, useState } from "react";
import { FLAVORS } from "../content";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { mediaSrc, mediaSrcSet } from "../lib/media";

const FLAVOUR_WIDTHS = [480, 720, 1080];

export default function Flavors() {
  const scrollerRef = useRef(null);
  const [active, setActive] = useState(0);
  const reducedMotion = useReducedMotion();

  const onScroll = () => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const cards = Array.from(scroller.children);
    const center = scroller.scrollLeft + scroller.clientWidth / 2;
    let closest = 0;
    let distance = Infinity;

    cards.forEach((card, index) => {
      const cardCenter = card.offsetLeft + card.offsetWidth / 2;
      const nextDistance = Math.abs(cardCenter - center);
      if (nextDistance < distance) {
        distance = nextDistance;
        closest = index;
      }
    });

    setActive(closest);
  };

  const step = (direction) => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const card = scroller.children[0];
    if (!card) return;

    const gap = parseFloat(getComputedStyle(scroller).columnGap) || 0;
    const amount = card.getBoundingClientRect().width + gap;

    scroller.scrollBy({
      left: direction * amount,
      behavior: reducedMotion ? "auto" : "smooth",
    });
  };

  return (
    <section className="flavours section" id="sabores">
      <div className="shell">
        <header className="section-head flavours__head">
          <p className="eyebrow">
            <span>04</span> Dos estados
          </p>
          <h2>
            Elegí tu <span className="chrome-text">frecuencia.</span>
          </h2>
          <p>
            Dos perfiles. La misma descarga limpia. Deslizá para encontrar el
            que te queda.
          </p>
        </header>
      </div>

      <div
        className="flavours__scroller"
        ref={scrollerRef}
        onScroll={onScroll}
        aria-label="Sabores de AURA"
        tabIndex={0}
      >
        {FLAVORS.map((flavour, index) => (
          <article
            className={`flavour ${active === index ? "is-active" : ""}`}
            key={flavour.code}
            style={{ "--accent": flavour.accent }}
          >
            <div className="flavour__media">
              <img
                src={mediaSrc(flavour.image, 720)}
                srcSet={mediaSrcSet(flavour.image, FLAVOUR_WIDTHS)}
                sizes="(min-width: 900px) 34vw, (min-width: 768px) 42vw, 82vw"
                alt={flavour.alt}
                width="1536"
                height="2752"
                loading="lazy"
                decoding="async"
              />
              <span className="flavour__code">{flavour.code}</span>
              <span className="flavour__watermark" aria-hidden="true">
                AURA
              </span>
            </div>

            <div className="flavour__body">
              <span className="flavour__index">AURA {flavour.code}</span>
              <h3>{flavour.name}</h3>
              <p>{flavour.notes}</p>
              <span className="flavour__profile">{flavour.profile}</span>
            </div>
          </article>
        ))}
      </div>

      <div className="shell">
        <div className="flavours__footer">
          <span className="flavours__count">
            {String(active + 1).padStart(2, "0")} /{" "}
            {String(FLAVORS.length).padStart(2, "0")}
          </span>

          <div className="flavours__bar" aria-hidden="true">
            <span
              style={{ transform: `scaleX(${(active + 1) / FLAVORS.length})` }}
            />
          </div>

          <div className="flavours__nav">
            <button
              type="button"
              aria-label="Sabor anterior"
              onClick={() => step(-1)}
              disabled={active === 0}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                <path
                  d="M10 3.5 5.5 8l4.5 4.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            <button
              type="button"
              aria-label="Sabor siguiente"
              onClick={() => step(1)}
              disabled={active === FLAVORS.length - 1}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                <path
                  d="M6 3.5 10.5 8 6 12.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
