import Marquee from "./Marquee";
import { MARQUEE_WORDS } from "../content";
import { mediaSrc, mediaSrcSet } from "../lib/media";

export default function Manifesto() {
  return (
    <section className="manifesto" id="manifiesto">
      <Marquee words={MARQUEE_WORDS} className="marquee--rule" />

      <div className="shell manifesto__body">
        <div className="manifesto__copy">
          <p className="eyebrow">
            <span>01</span> El manifiesto
          </p>

          <h2 className="manifesto__title">
            <span className="chrome-text">No es una bebida.</span>
            <span className="outline-text">Es una frecuencia.</span>
          </h2>

          <p className="manifesto__lead">
            AURA nace para el momento exacto en que el día pide una versión más
            nítida de vos. Sin azúcar, sin relleno, sin ese bajón que te apaga
            antes de tiempo.
          </p>

          <dl className="manifesto__specs">
            <div>
              <dt>Formato</dt>
              <dd>250 ml</dd>
            </div>
            <div>
              <dt>Perfil</dt>
              <dd>Cítrico frío</dd>
            </div>
            <div>
              <dt>Intensidad</dt>
              <dd>Alta</dd>
            </div>
            <div>
              <dt>Origen</dt>
              <dd>Bs.As.</dd>
            </div>
          </dl>
        </div>

        <figure className="manifesto__figure">
          <span className="manifesto__fig-tag">Fig. 01 / Frecuencia</span>
          <img
            src={mediaSrc("fruit-burst", 960)}
            srcSet={mediaSrcSet("fruit-burst", [640, 960, 1440])}
            sizes="(min-width: 768px) 46vw, 100vw"
            alt="Explosión de frutas cítricas alrededor de una lata de AURA"
            width="1536"
            height="2752"
            loading="lazy"
            decoding="async"
          />
          <figcaption>
            <span>Chrome Citrus</span>
            <span>Edición limitada</span>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
