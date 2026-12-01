# QA de la landing AURA

Arnés de verificación con Playwright + axe. Vive en `qa/`, dentro del proyecto pero fuera del bundle: `src/` y `public/` no lo incluyen.

## Ejecutar

Desde esta carpeta, con el dev server de la landing levantado en `http://127.0.0.1:5173`:

```powershell
$env:PLAYWRIGHT_BROWSERS_PATH = "D:\PaginasWeb\ProyectoLandingFuturista\qa\browsers"
node qa2.mjs
```

- `qa2.mjs` recorre móvil (390×844), escritorio (1440×900) y `prefers-reduced-motion`, y deja capturas en `shots2/` y el reporte en `report2.json`.
- `contrast.mjs` mide el contraste real del texto del hero contra la foto y escribe `contrast-mobile.json` / `contrast-desktop.json`.

Los navegadores de Playwright se guardan en `browsers/` (disco D), no en el perfil de Windows.
