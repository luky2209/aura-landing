# Créditos y procedencia

## Fotografía

Las imágenes de la landing provienen de cinco fotografías originales de la lata AURA, guardadas sin modificar en `media-source/`:

- `fruit-burst.jpg` — explosión de frutas alrededor de la lata. Se usa en el hero y en el manifiesto.
- `can-front.jpg` — frente de la lata AURA 01. Se usa en la sección 02.
- `can-back.jpg` — dorso de la lata AURA 01. Se usa en la sección 02.
- `flavour-hyper-berry.jpg` — lata AURA 02 Hyper Berry. Se usa en la sección 04.
- `flavour-cyber-mint.jpg` — lata AURA 03 Cyber Mint. Se usa en la sección 04.

Los WebP de `public/media/` se generan desde esos originales con Sharp mediante `npm run media` (`scripts/build-media.mjs`): redimensionado, compresión WebP y un JPG Open Graph. El proceso es reproducible y no altera los archivos de `media-source/`.

## Tipografías

- Unbounded — Google Fonts, SIL Open Font License.
- Space Grotesk — Google Fonts, SIL Open Font License.
- JetBrains Mono — SIL Open Font License.

Distribuidas mediante Fontsource y autoalojadas en el bundle.

## Marcas

AURA es una marca ficticia creada para esta demo de diseño. La lata, la fórmula y la edición son contenido de muestra. Los canales de contacto se incluyen como parte del ejercicio.
