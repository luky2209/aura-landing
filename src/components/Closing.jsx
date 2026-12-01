import ArrowUpRight from "./ArrowUpRight";
import Marquee from "./Marquee";
import { CONTACT, MARQUEE_WORDS, PRODUCT } from "../content";

const YEAR = new Date().getFullYear();

export default function Closing() {
  return (
    <section className="closing" id="contacto">
      <div className="closing__veil" aria-hidden="true" />

      <div className="shell closing__inner">
        <p className="eyebrow">
          <span>05</span> El contacto
        </p>

        <h2 className="closing__title">
          <span className="chrome-text">Encontrá</span>
          <span className="outline-text">tu AURA.</span>
        </h2>

        <p className="closing__lead">
          Escribinos y coordinamos la tuya. Edición limitada, envíos a todo el
          país y una lata que no vas a querer esconder.
        </p>

        <div className="closing__actions">
          <a
            className="btn btn--neon btn--lg"
            href={CONTACT.whatsapp}
            target="_blank"
            rel="noopener"
          >
            Conseguir AURA
            <ArrowUpRight />
          </a>

          <a
            className="btn btn--ghost btn--lg"
            href={CONTACT.instagram}
            target="_blank"
            rel="noopener"
          >
            Ver Instagram
            <ArrowUpRight />
          </a>
        </div>

        <div className="closing__meta">
          <div>
            <span>WhatsApp</span>
            <a href={CONTACT.whatsapp} target="_blank" rel="noopener">
              {CONTACT.whatsappLabel}
            </a>
          </div>
          <div>
            <span>Instagram</span>
            <a href={CONTACT.instagram} target="_blank" rel="noopener">
              {CONTACT.instagramLabel}
            </a>
          </div>
          <div>
            <span>Edición</span>
            <strong>{PRODUCT.edition}</strong>
          </div>
        </div>
      </div>

      <Marquee words={MARQUEE_WORDS} className="marquee--footer" />

      <footer className="footer shell">
        <div className="footer__brand">
          <span className="brand-mark">
            AURA<sup>®</sup>
          </span>
          <p>
            Demo de diseño. AURA es una marca ficticia.
            <br />
            Fotografía: archivo AURA.
          </p>
        </div>

        <div className="footer__links">
          <a href="#producto">El objeto</a>
          <a href="#formula">La fórmula</a>
          <a href="#sabores">Sabores</a>
          <a href="#contacto">Contacto</a>
        </div>

        <p className="footer__legal">
          © {YEAR} AURA. Energía que se ve.
        </p>
      </footer>
    </section>
  );
}
