import { useRef } from "react";
import { useInView } from "../hooks/useInView";

export default function Marquee({ words, className = "" }) {
  const ref = useRef(null);
  const inView = useInView(ref, { threshold: 0.05 });

  return (
    <div
      className={`marquee ${inView ? "is-running" : ""} ${className}`}
      ref={ref}
      aria-hidden="true"
    >
      <div className="marquee__track">
        {[0, 1].map((group) => (
          <div className="marquee__group" key={group}>
            {[0, 1].map((round) =>
              words.map((word, index) => (
                <span className="marquee__item" key={`${round}-${index}`}>
                  {word}
                  <i className="marquee__dot" />
                </span>
              )),
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
