# AURA — Energía que se ve

Landing de una bebida energética ficticia. Prioridad móvil (390×844), estética cromada y neón, animaciones con GSAP y una sección de producto que se puede girar sin depender de hover ni de sensores.

## Demo

- **Sitio en vivo:** https://auralandingweb.netlify.app

## Capturas

| Hero (desktop) | Producto | Fórmula |
|---|---|---|
| ![Hero](docs/capturas/hero-desktop.webp) | ![Producto](docs/capturas/producto-desktop.webp) | ![Fórmula](docs/capturas/formula-desktop.webp) |

| Sabores | Hero (mobile) |
|---|---|
| ![Sabores](docs/capturas/sabores-desktop.webp) | ![Hero mobile](docs/capturas/hero-mobile.webp) |

## Stack

- React 19 + Vite
- GSAP + ScrollTrigger
- Tailwind CSS v4 (plugin de Vite) y estilos propios en `src/styles.css`
- Sharp para el pipeline de imágenes

## Scripts

```bash
npm run dev      # servidor de desarrollo
npm run build    # build de producción en dist/
npm run preview  # sirve el build
npm run lint     # oxlint
npm run media    # regenera los WebP desde media-source/
```

## Imágenes

Los originales viven en `media-source/` (fuera de `public/`) y no se modifican. `npm run media` ejecuta `scripts/build-media.mjs` y genera en `public/media/`:

- `fruit-burst-{640,960,1440}.webp` — hero y manifiesto.
- `can-front-{480,720,1080}.webp` y `can-back-{480,720,1080}.webp` — sección 02.
- `flavour-hyper-berry-{480,720,1080}.webp` y `flavour-cyber-mint-{480,720,1080}.webp` — sección 04.
- `og-aura.jpg` — imagen Open Graph.

Las fotos de lata son verticales (9:16) con fondo casi negro. El encuadre y el difuminado de bordes se resuelven por CSS para que la lata se funda con el fondo sin recortes ni chroma key.

## Estructura

- `src/components/HeroPortal.jsx` — hero con foto en capas y transición de salida.
- `src/components/Manifesto.jsx` — manifiesto con la foto de frutas.
- `src/components/ProductTilt.jsx` — frente/dorso con botón y tilt suave con el dedo.
- `src/components/FormulaDial.jsx` — dial radial de 8 paradas con anillo cromado, arco SVG y swipe en el visor.
- `src/components/Flavors.jsx` — AURA 02 Hyper Berry y AURA 03 Cyber Mint.
- `src/components/Closing.jsx` — cierre, contacto y footer.
- `src/content.js` — producto, sabores, ingredientes (con carga relativa), navegación y contactos.
- `src/lib/media.js` — helper de `src`/`srcSet`.

## QA

El arnés de Playwright + axe vive en `qa/` (fuera de `src/` y `public/`). Ver `qa/README.md` para ejecutarlo. Las capturas quedan en `qa/shots2/` (01 hero, 02 manifiesto, 03/04 producto, 05 fórmula, 06 sabores, 07 cierre, 08 footer).

## Créditos

Ver `CREDITS.md`. AURA es una marca ficticia y los canales de contacto del sitio son datos de ejemplo, no pertenecen a ninguna persona real.

## Licencia

MIT. Ver [`LICENSE`](LICENSE).
