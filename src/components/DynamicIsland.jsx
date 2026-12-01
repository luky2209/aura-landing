import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import ArrowUpRight from "./ArrowUpRight";
import { CONTACT, NAV_ITEMS } from "../content";

export default function DynamicIsland() {
  const [visible, setVisible] = useState(
    () => typeof window !== "undefined" && window.scrollY > 90,
  );
  const [open, setOpen] = useState(false);

  const islandRef = useRef(null);
  const triggerRef = useRef(null);
  const panelRef = useRef(null);
  const closeRef = useRef(null);
  const hasOpenedRef = useRef(false);

  useEffect(() => {
    const onScroll = () => {
      const next = window.scrollY > 120;
      setVisible(next);
      if (!next) setOpen(false);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event) => {
      if (!islandRef.current?.contains(event.target)) setOpen(false);
    };

    const onKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;

    const items = panel.querySelectorAll("[data-island-item]");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    gsap.killTweensOf([panel, items]);

    if (open) {
      hasOpenedRef.current = true;
      gsap.set(panel, { visibility: "visible", pointerEvents: "auto" });

      if (reduce) {
        gsap.set([panel, items], { opacity: 1, y: 0, scale: 1 });
      } else {
        gsap.fromTo(
          panel,
          { opacity: 0, scale: 0.72, y: 26, transformOrigin: "50% 100%" },
          { opacity: 1, scale: 1, y: 0, duration: 0.62, ease: "elastic.out(1, 0.6)" },
        );
        gsap.fromTo(
          items,
          { opacity: 0, y: 12 },
          { opacity: 1, y: 0, duration: 0.38, stagger: 0.045, delay: 0.1, ease: "power3.out" },
        );
      }

      const focusTimer = window.setTimeout(() => {
        closeRef.current?.focus({ preventScroll: true });
      }, 80);
      return () => window.clearTimeout(focusTimer);
    }

    if (reduce) {
      gsap.set(panel, { visibility: "hidden", opacity: 0 });
    } else {
      gsap.to(panel, {
        opacity: 0,
        scale: 0.82,
        y: 18,
        duration: 0.2,
        ease: "power2.in",
        onComplete: () => gsap.set(panel, { visibility: "hidden" }),
      });
    }

    if (hasOpenedRef.current) {
      const focusTimer = window.setTimeout(() => {
        triggerRef.current?.focus({ preventScroll: true });
      }, 20);
      return () => window.clearTimeout(focusTimer);
    }
  }, [open]);

  return (
    <div
      className={`island ${visible ? "is-visible" : ""} ${open ? "is-open" : ""}`}
      ref={islandRef}
    >
      <div className="island__panel-wrap">
        <section
          className="island__panel"
          id="island-menu"
          ref={panelRef}
          aria-hidden={!open}
          inert={!open}
        >
          <header className="island__head">
            <span className="island__label">
              <i aria-hidden="true" /> Menú
            </span>
            <button
              className="island__close"
              type="button"
              aria-label="Cerrar menú"
              ref={closeRef}
              onClick={() => setOpen(false)}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                <path
                  d="m4 4 8 8M12 4l-8 8"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </header>

          <nav className="island__nav" aria-label="Menú principal">
            {NAV_ITEMS.map((item, index) => (
              <a
                className="island__link"
                href={item.href}
                key={item.href}
                data-island-item
                onClick={() => setOpen(false)}
              >
                <span className="island__link-index">
                  {String(index + 1).padStart(2, "0")}
                </span>
                {item.label}
                <ArrowUpRight />
              </a>
            ))}
          </nav>

          <a
            className="island__cta"
            href={CONTACT.whatsapp}
            target="_blank"
            rel="noopener"
            data-island-item
          >
            Escribir por WhatsApp
            <ArrowUpRight />
          </a>

          <p className="island__note" data-island-item>
            AURA 01 · Edición 001 · Demo
          </p>
        </section>
      </div>

      <button
        className="island__trigger"
        type="button"
        ref={triggerRef}
        aria-expanded={open}
        aria-controls="island-menu"
        onClick={() => setOpen((value) => !value)}
      >
        <span className="island__glyph" aria-hidden="true">
          A
        </span>
        <span className="island__dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="sr-only">Abrir menú de AURA</span>
      </button>
    </div>
  );
}
