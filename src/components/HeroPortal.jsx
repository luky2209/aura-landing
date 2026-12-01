import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Marquee from "./Marquee";
import { MARQUEE_WORDS, PRODUCT } from "../content";
import { mediaSrc, mediaSrcSet } from "../lib/media";

gsap.registerPlugin(ScrollTrigger);

export default function HeroPortal() {
  const rootRef = useRef(null);
  const wordRef = useRef(null);
  const metaRef = useRef(null);
  const introRef = useRef(null);
  const exitRef = useRef(null);
  const ringRef = useRef(null);
  const bgRef = useRef(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    const mm = gsap.matchMedia();

    mm.add(
      {
        isMobile: "(max-width: 767px)",
        isDesktop: "(min-width: 768px)",
        reduce: "(prefers-reduced-motion: reduce)",
      },
      (context) => {
        const { isMobile, reduce } = context.conditions;
        if (reduce) return;

        const zoom = isMobile ? 7.4 : 11;
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: root,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.9,
            invalidateOnRefresh: true,
          },
        });

        tl.to(metaRef.current, { opacity: 0, duration: 0.18 }, 0)
          .to(introRef.current, { opacity: 0, duration: 0.18 }, 0)
          .to(wordRef.current, { scale: zoom, yPercent: -3, duration: 1 }, 0)
          .to(bgRef.current, { scale: 1.18, duration: 1 }, 0)
          .to(
            exitRef.current,
            { clipPath: "circle(160% at 51% 50%)", duration: 0.92 },
            0.06,
          )
          .fromTo(
            ringRef.current,
            { scale: 0.05, opacity: 0.9 },
            { scale: 26, opacity: 0, duration: 0.7 },
            0.12,
          )
          .to(wordRef.current, { opacity: 0, duration: 0.16 }, 0.78);

        return () => tl.kill();
      },
    );

    return () => mm.revert();
  }, []);

  return (
    <section className="portal" ref={rootRef} aria-label="AURA, energía que se ve">
      <div className="portal__sticky">
        <div className="portal__bg" ref={bgRef} aria-hidden="true">
          <img
            className="portal__bg-blur"
            src={mediaSrc("fruit-burst", 960)}
            srcSet={mediaSrcSet("fruit-burst", [640, 960, 1440])}
            sizes="100vw"
            alt=""
            loading="eager"
            decoding="async"
            draggable="false"
          />
          <img
            className="portal__bg-sharp"
            src={mediaSrc("fruit-burst", 960)}
            srcSet={mediaSrcSet("fruit-burst", [640, 960, 1440])}
            sizes="100vw"
            alt=""
            fetchPriority="high"
            decoding="async"
            draggable="false"
          />
        </div>
        <div className="portal__veil" aria-hidden="true" />

        <div className="portal__content">
          <div className="portal__meta" ref={metaRef}>
            <header className="portal__top">
              <span className="brand-mark">
                AURA<sup>®</sup>
              </span>
              <span className="portal__top-meta">Bebida energética / 250 ml</span>
            </header>

            <footer className="portal__bottom">
              <span>Edición 001</span>
              <span className="portal__scroll">
                <i aria-hidden="true" />
                Deslizá para entrar
              </span>
              <span>Bs.As. 2026</span>
            </footer>
          </div>

          <div className="portal__center">
            <div className="portal__intro" ref={introRef}>
              <span className="portal__kicker">Cromo líquido · Neón · Foco</span>
            </div>

            <h1 className="portal__word-wrap">
              <span
                className="portal__word"
                ref={wordRef}
                data-text="AURA"
              >
                AURA
              </span>
            </h1>

            <p className="portal__tagline">
              {PRODUCT.claim} <span>{PRODUCT.variant}</span>
            </p>
          </div>
        </div>

        <div className="portal__exit" ref={exitRef} aria-hidden="true">
          <div className="portal__exit-top">
            <span>01 / Manifiesto</span>
            <span className="portal__exit-brand">AURA®</span>
          </div>

          <div className="portal__exit-center">
            <span className="portal__exit-kicker">Después del cromo</span>
            <h2 className="portal__exit-title">
              <span className="chrome-text">Energía</span>
              <span className="outline-text">que se ve.</span>
            </h2>
            <p>
              No es una bebida más. Es el interruptor entre piloto automático y
              presencia total.
            </p>
          </div>

          <div className="portal__exit-bottom">
            <Marquee words={MARQUEE_WORDS} />
            <span className="portal__exit-hint">Seguí scrolleando ↓</span>
          </div>
        </div>

        <span className="portal__ring" ref={ringRef} aria-hidden="true" />
      </div>
    </section>
  );
}
