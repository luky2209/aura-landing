import { chromium } from "playwright";
import { createRequire } from "node:module";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");

const BASE = process.env.QA_BASE ?? "http://127.0.0.1:5173";
const ROOT = dirname(fileURLToPath(import.meta.url));
const SHOTS = `${ROOT}/shots2`;
mkdirSync(SHOTS, { recursive: true });

const OLD_ASSETS = [
  "hero-liquid",
  "chrome-foil",
  "still-life",
  "flavour-citrus",
  "flavour-berry",
  "flavour-static",
];

const report = { runs: [], failures: [], notes: [] };
const fail = (run, message) => report.failures.push(`[${run}] ${message}`);
const note = (run, message) => report.notes.push(`[${run}] ${message}`);
const ok = (run, message) => report.notes.push(`[${run}] OK ${message}`);

async function waitForServer() {
  for (let i = 0; i < 80; i += 1) {
    try {
      const response = await fetch(BASE);
      if (response.ok) return;
    } catch {
      // retry
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("dev server not reachable");
}

const scrollTo = async (page, y, wait = 650) => {
  await page.evaluate((value) => window.scrollTo(0, value), y);
  await page.waitForTimeout(wait);
};

const scrollToSelector = async (page, selector, offset = 0, wait = 750) => {
  const y = await page.evaluate(
    ({ sel, off }) => {
      const node = document.querySelector(sel);
      return node ? node.getBoundingClientRect().top + window.scrollY - off : 0;
    },
    { sel: selector, off: offset },
  );
  await scrollTo(page, y, wait);
};

async function geometryAudit(page, run) {
  const data = await page.evaluate(() => {
    const interactive = [
      ...document.querySelectorAll(
        "a.btn, button, .island__link, .island__cta, .footer__links a, .closing__meta a, .flavours__nav button, .formula__visor, .formula__node",
      ),
    ]
      .filter((el) => {
        const style = getComputedStyle(el);
        return (
          style.display !== "none" &&
          style.visibility !== "hidden" &&
          el.closest("[inert]") === null
        );
      })
      .map((el) => {
        const rect = el.getBoundingClientRect();
        return {
          label: (el.getAttribute("aria-label") || el.textContent || "")
            .trim()
            .replace(/\s+/g, " ")
            .slice(0, 42),
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        };
      });

    return {
      interactive,
      innerWidth: window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      bodyScrollWidth: document.body.scrollWidth,
      h1: document.querySelectorAll("h1").length,
    };
  });

  if (data.scrollWidth > data.innerWidth + 1) {
    fail(run, `horizontal overflow: ${data.scrollWidth} > ${data.innerWidth}`);
  } else {
    ok(run, "sin scroll horizontal");
  }

  if (data.h1 === 1) ok(run, "un solo h1");
  else fail(run, `h1 count=${data.h1}`);

  const tiny = data.interactive.filter((item) => item.height < 44 && item.width > 0 && item.label);
  if (tiny.length) {
    fail(run, `tap targets < 44px: ${tiny.map((item) => `${item.label}=${item.width}x${item.height}`).join(" | ")}`);
  } else {
    ok(run, "touch targets >= 44px");
  }

  report.runs.push({ run, stage: "geometry", data });
}

async function runViewport(browser, config) {
  const { name, viewport, isMobile, hasTouch, reducedMotion } = config;
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 2,
    isMobile,
    hasTouch,
    reducedMotion,
    locale: "es-AR",
  });
  const page = await context.newPage();
  await context.addInitScript(() => {
    window.__auraBuzz = 0;
    window.__buzzReady = false;
    try {
      Object.defineProperty(navigator, "vibrate", {
        configurable: true,
        writable: true,
        value: () => {
          window.__auraBuzz += 1;
          return true;
        },
      });
      window.__buzzReady = true;
    } catch {
      // Si el navegador no deja interceptar la API, el check de háptica se omite.
    }
  });

  const consoleErrors = [];
  const pageErrors = [];
  const badResponses = [];
  const mediaResponses = [];

  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("requestfailed", (request) => {
    badResponses.push(`${request.url()} — ${request.failure()?.errorText}`);
  });
  page.on("response", (response) => {
    const url = response.url();
    if (url.includes("/media/")) mediaResponses.push({ url, status: response.status() });
    if (response.status() >= 400) badResponses.push(`${url} — HTTP ${response.status()}`);
  });

  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.addStyleTag({ content: "html{scroll-behavior:auto !important}" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(700);

  const shot = async (label) => {
    const path = `${SHOTS}/${name}-${label}.png`;
    await page.screenshot({ path });
    return path;
  };

  const run = name;
  const shots = [];
  shots.push(await shot("01-hero"));

  const hero = await page.evaluate(() => {
    const sharp = document.querySelector(".portal__bg-sharp");
    const blur = document.querySelector(".portal__bg-blur");
    return {
      title: document.title,
      lang: document.documentElement.lang,
      word: document.querySelector(".portal__word")?.getBoundingClientRect().toJSON(),
      tagline: document.querySelector(".portal__tagline")?.textContent?.trim(),
      font: getComputedStyle(document.querySelector(".portal__word")).fontFamily,
      sharp: {
        src: sharp?.currentSrc,
        loaded: !!sharp && sharp.complete && sharp.naturalWidth > 0,
        objectFit: sharp ? getComputedStyle(sharp).objectFit : null,
      },
      blurDisplay: blur ? getComputedStyle(blur).display : null,
      blurLoaded: !!blur && blur.complete && blur.naturalWidth > 0,
    };
  });

  if (hero.font.includes("Unbounded")) ok(run, `fuente display cargada (${hero.font})`);
  else fail(run, `fuente display inesperada: ${hero.font}`);
  if (hero.sharp.loaded) ok(run, `hero sharp cargada (${hero.sharp.src})`);
  else fail(run, `hero sharp no cargó (${hero.sharp.src})`);
  if (viewport.width >= 768) {
    if (hero.blurDisplay !== "none" && hero.blurLoaded) ok(run, "hero blur visible en desktop");
    else fail(run, `hero blur desktop display=${hero.blurDisplay} loaded=${hero.blurLoaded}`);
  }
  if (hero.word.left >= -0.5 && hero.word.right <= viewport.width + 0.5) {
    ok(run, `wordmark entra en viewport (${Math.round(hero.word.width)}px)`);
  } else {
    fail(run, `wordmark fuera de viewport: left=${hero.word.left.toFixed(1)} right=${hero.word.right.toFixed(1)}`);
  }

  if (reducedMotion === "reduce") {
    const reduced = await page.evaluate(() => ({
      portalHeight: Math.round(document.querySelector(".portal").getBoundingClientRect().height),
      exitDisplay: getComputedStyle(document.querySelector(".portal__exit")).display,
      marqueeAnimation: getComputedStyle(document.querySelector(".marquee__track")).animationName,
      tiltTransform: getComputedStyle(document.querySelector(".product__tilt")).transform,
    }));
    if (reduced.portalHeight === viewport.height) ok(run, "portal reducido a una pantalla");
    else fail(run, `portal reduced height ${reduced.portalHeight}`);
    if (reduced.exitDisplay === "none") ok(run, "exit layer oculto en reduced motion");
    else fail(run, `exit display ${reduced.exitDisplay}`);
    if (reduced.marqueeAnimation === "none") ok(run, "marquee detenido en reduced motion");
    else fail(run, `marquee animation ${reduced.marqueeAnimation}`);
    if (reduced.tiltTransform === "none") ok(run, "tilt desactivado en reduced motion");
    else fail(run, `tilt transform ${reduced.tiltTransform}`);
  } else {
    await scrollTo(page, viewport.height * 2.2);
    const exitState = await page.evaluate(() => ({
      clip: getComputedStyle(document.querySelector(".portal__exit")).clipPath,
      islandVisible: document.querySelector(".island").classList.contains("is-visible"),
    }));
    if (exitState.clip && exitState.clip !== "none") ok(run, `clip-path portal activo (${exitState.clip.slice(0, 42)}…)`);
    else fail(run, "clip-path portal no aplicado");
    if (exitState.islandVisible) ok(run, "island visible al scrollear");
    else fail(run, "island no apareció");

    await page.locator(".island__trigger").click();
    await page
      .waitForFunction(
        () => {
          const panel = document.querySelector(".island__panel");
          if (!panel) return false;
          const style = getComputedStyle(panel);
          return style.visibility === "visible" && Number(style.opacity) > 0.99;
        },
        { timeout: 5000 },
      )
      .catch(() => null);
    const island = await page.evaluate(() => {
      const panel = document.querySelector(".island__panel");
      return {
        open: document.querySelector(".island").classList.contains("is-open"),
        rect: panel.getBoundingClientRect().toJSON(),
        expanded: document.querySelector(".island__trigger").getAttribute("aria-expanded"),
      };
    });
    if (island.open && island.expanded === "true") ok(run, "panel island abre y anuncia aria-expanded");
    else fail(run, `panel island estado ${JSON.stringify(island)}`);
    if (island.rect.top >= 0 && island.rect.bottom <= viewport.height + 1) ok(run, "panel island entra en viewport");
    else fail(run, `panel island fuera de viewport: ${JSON.stringify(island.rect)}`);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(400);
    const closed = await page.evaluate(() => !document.querySelector(".island").classList.contains("is-open"));
    if (closed) ok(run, "island cierra con Escape");
    else fail(run, "island no cerró con Escape");
  }

  // Manifesto
  await scrollToSelector(page, "#manifiesto", 0);
  shots.push(await shot("02-manifesto"));
  const manifesto = await page.evaluate(() => {
    const img = document.querySelector(".manifesto__figure img");
    const rect = img.getBoundingClientRect();
    return {
      loaded: img.complete && img.naturalWidth > 0,
      src: img.currentSrc,
      alt: img.alt,
      box: { w: Math.round(rect.width), h: Math.round(rect.height) },
    };
  });
  if (manifesto.loaded && manifesto.src.includes("fruit-burst"))
    ok(run, `manifiesto con foto de frutas (${manifesto.box.w}x${manifesto.box.h})`);
  else fail(run, `manifiesto imagen ${JSON.stringify(manifesto)}`);
  if (manifesto.alt && manifesto.alt.length > 12) ok(run, "manifiesto con alt descriptivo");
  else fail(run, `manifiesto alt: ${manifesto.alt}`);

  // Product
  await scrollToSelector(page, "#producto", 30);
  const productBase = await page.evaluate(() => {
    const stage = document.querySelector(".product__stage").getBoundingClientRect();
    const front = document.querySelector(".product__face--front img");
    const back = document.querySelector(".product__face--back img");
    return {
      sensor: document.querySelectorAll(".sensor").length,
      flipBtnText: document.querySelector(".product__flip-btn").textContent.trim(),
      pressed: document.querySelector(".product__flip-btn").getAttribute("aria-pressed"),
      front: {
        loaded: front.complete && front.naturalWidth > 0,
        src: front.currentSrc,
        alt: front.alt,
      },
      back: {
        loaded: back.complete && back.naturalWidth > 0,
        src: back.currentSrc,
        alt: back.alt,
      },
      stage: { w: Math.round(stage.width), h: Math.round(stage.height) },
      face: document.querySelector(".product__face--front").getBoundingClientRect().toJSON(),
      price: document.querySelector(".product__price > span")?.textContent?.trim(),
    };
  });
  if (productBase.sensor === 0) ok(run, "sin botón de sensor 3D");
  else fail(run, "todavía existe .sensor");
  if (productBase.front.loaded && productBase.front.src.includes("can-front"))
    ok(run, `frente cargado (${productBase.front.src})`);
  else fail(run, `frente no cargó ${JSON.stringify(productBase.front)}`);
  if (productBase.back.loaded && productBase.back.src.includes("can-back"))
    ok(run, `dorso precargado (${productBase.back.src})`);
  else fail(run, `dorso no cargó ${JSON.stringify(productBase.back)}`);
  if (productBase.face.width >= 280 && productBase.face.height >= 370)
    ok(run, `lata visible ${Math.round(productBase.face.width)}x${Math.round(productBase.face.height)}`);
  else fail(run, `lata chica ${JSON.stringify(productBase.face)}`);
  if (productBase.flipBtnText === "Ver dorso" && productBase.pressed === "false")
    ok(run, "botón inicia en Ver dorso / aria-pressed=false");
  else fail(run, `botón inicial ${productBase.flipBtnText} ${productBase.pressed}`);
  if (productBase.front.alt && productBase.back.alt) ok(run, "frente y dorso con alt");
  else fail(run, "falta alt en frente/dorso");
  shots.push(await shot("03-product-front"));

  await page.locator(".product__flip-btn").click();
  await page.waitForTimeout(900);
  const flipped = await page.evaluate(() => {
    const flip = document.querySelector(".product__flip");
    const front = document.querySelector(".product__face--front");
    const back = document.querySelector(".product__face--back");
    return {
      classes: flip.className,
      transform: getComputedStyle(flip).transform,
      btn: document.querySelector(".product__flip-btn").textContent.trim(),
      pressed: document.querySelector(".product__flip-btn").getAttribute("aria-pressed"),
      status: document.querySelector("[role=status]").textContent.trim(),
      frontHidden: front.getAttribute("aria-hidden"),
      backHidden: back.getAttribute("aria-hidden"),
    };
  });
  const rotated = flipped.transform !== "none" && flipped.transform.includes("matrix3d");
  if (flipped.classes.includes("is-flipped") && rotated)
    ok(run, `flip rota 180° (${flipped.transform.slice(0, 30)}…)`);
  else fail(run, `flip no rotó: ${JSON.stringify(flipped)}`);
  if (flipped.btn === "Ver frente" && flipped.pressed === "true")
    ok(run, "botón cambia a Ver frente / aria-pressed=true");
  else fail(run, `botón tras flip ${flipped.btn} ${flipped.pressed}`);
  if (flipped.status.includes("dorso")) ok(run, `status anuncia dorso: ${flipped.status}`);
  else fail(run, `status inesperado: ${flipped.status}`);
  if (flipped.frontHidden === "true" && flipped.backHidden === "false")
    ok(run, "aria-hidden acompaña el cambio de cara");
  else fail(run, `aria-hidden frente=${flipped.frontHidden} dorso=${flipped.backHidden}`);
  shots.push(await shot("04-product-back"));

  // keyboard toggle back
  await page.locator(".product__flip-btn").focus();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(800);
  const backToFront = await page.evaluate(() => ({
    flipped: document.querySelector(".product__flip").classList.contains("is-flipped"),
    btn: document.querySelector(".product__flip-btn").textContent.trim(),
  }));
  if (!backToFront.flipped && backToFront.btn === "Ver dorso") ok(run, "teclado alterna el dorso");
  else fail(run, `teclado no alternó: ${JSON.stringify(backToFront)}`);

  if (reducedMotion !== "reduce") {
    const before = await page.evaluate(() => {
      const stage = document.querySelector(".product__stage").getBoundingClientRect();
      return {
        rx: document.querySelector(".product__tilt").style.getPropertyValue("--rx"),
        ry: document.querySelector(".product__tilt").style.getPropertyValue("--ry"),
        center: { x: stage.x + stage.width / 2, y: stage.y + stage.height / 2 },
      };
    });
    if (hasTouch) {
      const cdp = await context.newCDPSession(page);
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: before.center.x, y: before.center.y, radiusX: 4, radiusY: 4, force: 1 }],
      });
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: before.center.x + 46, y: before.center.y - 38, radiusX: 4, radiusY: 4, force: 1 }],
      });
      await page.waitForTimeout(450);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await cdp.detach();
    } else {
      await page.mouse.move(before.center.x - 55, before.center.y - 70);
      await page.waitForTimeout(450);
    }
    const after = await page.evaluate(() => ({
      rx: document.querySelector(".product__tilt").style.getPropertyValue("--rx"),
      ry: document.querySelector(".product__tilt").style.getPropertyValue("--ry"),
    }));
    if (after.rx !== before.rx || after.ry !== before.ry)
      ok(run, `tilt responde (${before.rx || "0deg"} → ${after.rx}, ${before.ry || "0deg"} → ${after.ry})`);
    else fail(run, "tilt no cambió");

    // Wheel over the stage must keep scrolling the page
    const stageBox = await page.evaluate(() => {
      const rect = document.querySelector(".product__stage").getBoundingClientRect();
      return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
    });
    const beforeWheel = await page.evaluate(() => window.scrollY);
    await page.mouse.move(stageBox.x, stageBox.y);
    await page.mouse.wheel(0, 420);
    await page.waitForTimeout(600);
    const afterWheel = await page.evaluate(() => window.scrollY);
    if (afterWheel > beforeWheel + 100)
      ok(run, `wheel scrollea sobre la lata (${beforeWheel} → ${afterWheel})`);
    else fail(run, `wheel bloqueado sobre la lata (${beforeWheel} → ${afterWheel})`);
  }

  // Formula dial
  const formulaFrameTop = async () => {
    await page.evaluate(() => {
      const rect = document.querySelector(".formula__frame").getBoundingClientRect();
      window.scrollTo(0, window.scrollY + rect.top - 70);
    });
    await page.waitForTimeout(500);
  };

  const formulaNodes = () =>
    page.evaluate(() =>
      [...document.querySelectorAll(".formula__node")].map((node) => {
        const rect = node.getBoundingClientRect();
        return {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
          label: node.textContent.trim(),
        };
      }),
    );

  const formulaState = () =>
    page.evaluate(() => {
      const section = document.querySelector("#formula");
      const visor = section.querySelector(".formula__visor");
      const dial = section.querySelector(".formula__dial");
      const ring = section.querySelector(".formula__ring");
      const marker = section.querySelector(".formula__marker-wrap");
      const arc = section.querySelector(".formula__arc-fill");
      const nodes = [...section.querySelectorAll(".formula__node")];
      const live = section.querySelector(".formula__live");
      const prev = section.querySelector(
        '.formula__nav button[aria-label="Ingrediente anterior"]',
      );
      const next = section.querySelector(
        '.formula__nav button[aria-label="Ingrediente siguiente"]',
      );
      const visorRect = visor.getBoundingClientRect();
      const dialStyle = getComputedStyle(dial);

      return {
        heading: section.querySelector("h2").textContent.replace(/\s+/g, " ").trim(),
        eyebrow: section.querySelector(".eyebrow").textContent.replace(/\s+/g, " ").trim(),
        legacy: section.querySelectorAll(
          ".formula__track, .formula__notch, .formula__wave, .formula__canvas, .formula__screen",
        ).length,
        nodes: nodes.length,
        nodeLabels: nodes.map((node) => node.textContent.trim()),
        activeIndex: nodes.findIndex((node) => node.classList.contains("is-active")),
        role: visor.getAttribute("role"),
        min: visor.getAttribute("aria-valuemin"),
        max: visor.getAttribute("aria-valuemax"),
        now: Number(visor.getAttribute("aria-valuenow")),
        valueText: visor.getAttribute("aria-valuetext"),
        described: Boolean(visor.getAttribute("aria-describedby")),
        name: section.querySelector(".formula__name").textContent.trim(),
        dose: section.querySelector(".formula__dose").textContent.trim(),
        roleText: section.querySelector(".formula__role").textContent.trim(),
        arcArray: Number(arc.getAttribute("stroke-dasharray")),
        arcOffset: Number(arc.getAttribute("stroke-dashoffset")),
        angle: dialStyle.getPropertyValue("--angle").trim(),
        markerAngle: dialStyle.getPropertyValue("--marker-angle").trim(),
        ringDuration: getComputedStyle(ring).transitionDuration,
        markerDuration: getComputedStyle(marker).transitionDuration,
        visorWidth: Math.round(visorRect.width),
        visorHeight: Math.round(visorRect.height),
        touchAction: getComputedStyle(visor).touchAction,
        frameHeight: Math.round(
          section.querySelector(".formula__frame").getBoundingClientRect().height,
        ),
        motion: section.querySelector(".formula__frame").dataset.motion,
        liveMode: live.getAttribute("aria-live"),
        liveText: live.textContent.trim(),
        prevDisabled: prev.disabled,
        nextDisabled: next.disabled,
        buzz: window.__auraBuzz,
        buzzReady: window.__buzzReady,
      };
    });

  let touchSession = null;
  const getTouch = async () => {
    if (!touchSession) touchSession = await context.newCDPSession(page);
    return touchSession;
  };

  const tapNode = async (point) => {
    if (hasTouch) {
      const session = await getTouch();
      await session.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: point.x, y: point.y, radiusX: 3, radiusY: 3, force: 1 }],
      });
      await page.waitForTimeout(70);
      await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    } else {
      await page.mouse.click(point.x, point.y);
    }

    await page.waitForTimeout(420);
  };

  const swipeAt = async (start, dx, dy, steps = 6) => {
    if (hasTouch) {
      const session = await getTouch();
      await session.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: start.x, y: start.y, radiusX: 3, radiusY: 3, force: 1 }],
      });

      for (let step = 1; step <= steps; step += 1) {
        await session.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [
            {
              x: start.x + (dx * step) / steps,
              y: start.y + (dy * step) / steps,
              radiusX: 3,
              radiusY: 3,
              force: 1,
            },
          ],
        });
        await page.waitForTimeout(25);
      }

      await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    } else {
      await page.mouse.move(start.x, start.y);
      await page.mouse.down();
      for (let step = 1; step <= steps; step += 1) {
        await page.mouse.move(
          start.x + (dx * step) / steps,
          start.y + (dy * step) / steps,
        );
        await page.waitForTimeout(25);
      }
      await page.mouse.up();
    }

    await page.waitForTimeout(420);
  };

  await scrollToSelector(page, "#formula", 20);
  const formulaBase = await formulaState();

  if (formulaBase.heading === "Girá la fórmula. Sentí cada dosis.")
    ok(run, `fórmula: "${formulaBase.heading}"`);
  else fail(run, `título fórmula: ${formulaBase.heading}`);
  if (formulaBase.eyebrow.includes("03") && formulaBase.eyebrow.includes("Dosificación"))
    ok(run, `eyebrow fórmula: ${formulaBase.eyebrow}`);
  else fail(run, `eyebrow fórmula: ${formulaBase.eyebrow}`);
  if (formulaBase.legacy === 0) ok(run, "sin pista, muescas ni onda viejos");
  else fail(run, `quedan ${formulaBase.legacy} restos del sintonizador viejo`);
  if (formulaBase.nodes === 8 && formulaBase.nodeLabels.join("") === "0102030405060708")
    ok(run, `8 nodos: ${formulaBase.nodeLabels.join(" ")}`);
  else fail(run, `nodos del dial: ${formulaBase.nodeLabels.join(" ")}`);
  if (
    formulaBase.role === "slider" &&
    formulaBase.min === "1" &&
    formulaBase.max === "8" &&
    formulaBase.described
  )
    ok(run, `visor con rol slider (${formulaBase.min}–${formulaBase.max})`);
  else fail(run, `semántica del visor ${JSON.stringify(formulaBase)}`);
  if (
    formulaBase.now === 1 &&
    formulaBase.name === "Taurina" &&
    formulaBase.dose === "1000 mg" &&
    formulaBase.roleText === "Impulso sostenido" &&
    formulaBase.activeIndex === 0
  )
    ok(run, "canal inicial 01 Taurina");
  else fail(run, `canal inicial ${formulaBase.now} ${formulaBase.name} ${formulaBase.dose}`);
  if (
    formulaBase.valueText?.includes("Canal 01 de 08") &&
    formulaBase.valueText.includes("Taurina") &&
    formulaBase.valueText.includes("Impulso sostenido")
  )
    ok(run, `aria-valuetext: ${formulaBase.valueText}`);
  else fail(run, `aria-valuetext: ${formulaBase.valueText}`);
  if (formulaBase.arcArray > 500 && Math.abs(formulaBase.arcOffset) < 1)
    ok(run, `arco inicial completo (${formulaBase.arcArray})`);
  else fail(run, `arco inicial ${formulaBase.arcArray} / offset ${formulaBase.arcOffset}`);
  if (formulaBase.visorWidth >= 150 && formulaBase.visorHeight >= 150)
    ok(run, `visor ${formulaBase.visorWidth}×${formulaBase.visorHeight}px`);
  else fail(run, `visor chico ${formulaBase.visorWidth}×${formulaBase.visorHeight}px`);
  if (formulaBase.touchAction === "pan-y") ok(run, "touch-action pan-y en el visor");
  else fail(run, `touch-action: ${formulaBase.touchAction}`);
  if (
    formulaBase.angle === "0deg" &&
    formulaBase.markerAngle === "0deg" &&
    formulaBase.motion === (reducedMotion === "reduce" ? "static" : "live")
  )
    ok(run, `dial en reposo, modo ${formulaBase.motion}`);
  else fail(run, `dial inicial ${formulaBase.angle} / ${formulaBase.markerAngle} / ${formulaBase.motion}`);
  if (formulaBase.frameHeight >= 480 && formulaBase.frameHeight <= 820)
    ok(run, `alto de marco ${formulaBase.frameHeight}px`);
  else fail(run, `alto de marco fuera de rango: ${formulaBase.frameHeight}px`);
  if (formulaBase.prevDisabled && !formulaBase.nextDisabled)
    ok(run, "botón anterior deshabilitado al arrancar");
  else fail(run, `botones iniciales ${formulaBase.prevDisabled} / ${formulaBase.nextDisabled}`);
  if (formulaBase.liveMode === (reducedMotion === "reduce" ? "polite" : "off"))
    ok(run, `aria-live: ${formulaBase.liveMode}`);
  else fail(run, `aria-live: ${formulaBase.liveMode}`);
  if (formulaBase.liveText === formulaBase.valueText) ok(run, "visor y live region coinciden");
  else fail(run, `live region: ${formulaBase.liveText}`);
  note(run, `transiciones dial/marcador: ${formulaBase.ringDuration} / ${formulaBase.markerDuration}`);

  await formulaFrameTop();
  const centers = await formulaNodes();
  await tapNode(centers[2]);
  const tapped = await formulaState();

  if (
    tapped.now === 3 &&
    tapped.name === "L-Teanina" &&
    tapped.dose === "200 mg" &&
    tapped.roleText === "Calma lúcida" &&
    tapped.activeIndex === 2
  )
    ok(run, "tap en nodo 03 alinea L-Teanina");
  else fail(run, `tap nodo 03: ${JSON.stringify(tapped)}`);
  if (
    reducedMotion === "reduce"
      ? tapped.angle === "0deg" && tapped.markerAngle === "90deg"
      : tapped.angle === "-90deg" && tapped.markerAngle === "0deg"
  )
    ok(run, `rotación ${tapped.angle} / marcador ${tapped.markerAngle}`);
  else fail(run, `rotación tras tap ${tapped.angle} / ${tapped.markerAngle}`);
  if (tapped.arcOffset > 100 && tapped.arcOffset < formulaBase.arcArray)
    ok(run, `arco responde a la carga (${formulaBase.arcOffset} → ${tapped.arcOffset})`);
  else fail(run, `arco no cambió: ${tapped.arcOffset}`);
  if (tapped.valueText?.includes("Canal 03 de 08: L-Teanina, 200 mg, Calma lúcida"))
    ok(run, "aria-valuetext actualizado");
  else fail(run, `aria-valuetext tras tap: ${tapped.valueText}`);
  if (tapped.liveText === tapped.valueText) ok(run, "live region actualizada");
  else fail(run, `live region tras tap: ${tapped.liveText}`);

  await scrollToSelector(page, "#formula", 20);
  shots.push(await shot("05-formula"));
  await formulaFrameTop();

  const visorPoint = await page.evaluate(() => {
    const rect = document.querySelector(".formula__visor").getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  });

  await page.evaluate(() => {
    window.__longTasks = 0;
    window.__longTaskObserver?.disconnect();
    try {
      window.__longTaskObserver = new PerformanceObserver((list) => {
        window.__longTasks += list.getEntries().length;
      });
      window.__longTaskObserver.observe({ type: "longtask" });
    } catch {
      window.__longTaskObserver = null;
    }
  });

  await swipeAt(visorPoint, 80, 0, 6);
  const swipedRight = await formulaState();
  if (swipedRight.now === 4 && swipedRight.name === "Electrolitos")
    ok(run, "swipe derecha avanza una sola parada");
  else fail(run, `swipe derecha: ${swipedRight.now} ${swipedRight.name}`);

  await swipeAt(visorPoint, -80, 0, 6);
  const swipedLeft = await formulaState();
  if (swipedLeft.now === 3 && swipedLeft.name === "L-Teanina")
    ok(run, "swipe izquierda retrocede una sola parada");
  else fail(run, `swipe izquierda: ${swipedLeft.now} ${swipedLeft.name}`);

  const longTasks = await page.evaluate(() => {
    window.__longTaskObserver?.disconnect();
    return window.__longTasks ?? 0;
  });
  note(run, `long tasks durante los swipes: ${longTasks}`);

  const beforeVertical = await page.evaluate(() => window.scrollY);
  const channelBeforeVertical = swipedLeft.now;

  if (hasTouch) {
    await swipeAt(visorPoint, 2, -120, 5);
  } else {
    await page.mouse.move(visorPoint.x, visorPoint.y);
    await page.mouse.wheel(0, 420);
  }

  await page.waitForTimeout(700);
  const afterVertical = await page.evaluate(() => window.scrollY);
  const swipeState = await formulaState();

  if (afterVertical > beforeVertical + 80)
    ok(run, `scroll vertical sobre el visor (${beforeVertical} → ${afterVertical})`);
  else fail(run, `scroll bloqueado sobre el visor (${beforeVertical} → ${afterVertical})`);
  if (swipeState.now === channelBeforeVertical)
    ok(run, "el gesto vertical no cambia de canal");
  else fail(run, `el swipe vertical cambió de ${channelBeforeVertical} a ${swipeState.now}`);

  await page.locator('.formula__nav button[aria-label="Ingrediente siguiente"]').click();
  await page.waitForTimeout(380);
  const buttonNext = await formulaState();
  await page.locator('.formula__nav button[aria-label="Ingrediente anterior"]').click();
  await page.waitForTimeout(380);
  const buttonPrev = await formulaState();

  if (buttonNext.now === 4 && buttonNext.name === "Electrolitos")
    ok(run, "botón → avanza una parada");
  else fail(run, `botón →: ${buttonNext.now} ${buttonNext.name}`);
  if (buttonPrev.now === 3 && buttonPrev.name === "L-Teanina")
    ok(run, "botón ← retrocede una parada");
  else fail(run, `botón ←: ${buttonPrev.now} ${buttonPrev.name}`);

  await page.evaluate(() =>
    document.querySelector(".formula__visor").focus({ preventScroll: true }),
  );
  await page.keyboard.press("End");
  await page.waitForTimeout(380);
  const keyEnd = await formulaState();
  await page.keyboard.press("Home");
  await page.waitForTimeout(380);
  const keyHome = await formulaState();
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(380);
  const keyRight = await formulaState();

  if (keyEnd.now === 8 && keyEnd.name === "Zinc" && keyEnd.nextDisabled)
    ok(run, "teclado: End va al 08 y deshabilita →");
  else fail(run, `teclado End: ${keyEnd.now} ${keyEnd.name} / → ${keyEnd.nextDisabled}`);
  if (keyHome.now === 1 && keyHome.name === "Taurina" && keyHome.prevDisabled)
    ok(run, "teclado: Home va al 01 y deshabilita ←");
  else fail(run, `teclado Home: ${keyHome.now} ${keyHome.name} / ← ${keyHome.prevDisabled}`);
  if (keyRight.now === 2 && keyRight.name === "Cafeína")
    ok(run, "teclado: flecha derecha avanza");
  else fail(run, `teclado ArrowRight: ${keyRight.now} ${keyRight.name}`);

  const finalBuzz = await page.evaluate(() => ({
    count: window.__auraBuzz,
    ready: window.__buzzReady,
  }));

  if (!finalBuzz.ready) {
    note(run, "háptica no medible en este navegador");
  } else if (reducedMotion === "reduce") {
    if (finalBuzz.count === 0) ok(run, "reduced motion: sin vibración");
    else fail(run, `reduced motion vibró ${finalBuzz.count} veces`);
  } else if (finalBuzz.count > 0) {
    ok(run, `háptica disparada (${finalBuzz.count} pulsos)`);
  } else {
    fail(run, "la háptica no se disparó al cambiar de canal");
  }

  // Flavours
  await scrollToSelector(page, "#sabores", 20);
  const flavourBase = await page.evaluate(() => {
    const section = document.querySelector("#sabores");
    const cards = [...section.querySelectorAll(".flavour")];
    return {
      count: cards.length,
      header: section.querySelector(".eyebrow").textContent.replace(/\s+/g, " ").trim(),
      names: cards.map((card) => card.querySelector("h3")?.textContent.trim()),
      indexes: cards.map((card) => card.querySelector(".flavour__index")?.textContent.trim()),
      countLabel: section.querySelector(".flavours__count")?.textContent.replace(/\s+/g, " ").trim(),
      imgs: cards.map((card) => {
        const img = card.querySelector("img");
        return {
          loaded: img.complete && img.naturalWidth > 0,
          src: img.currentSrc,
          alt: img.alt,
        };
      }),
      chromeCitrus: section.textContent.includes("Chrome Citrus"),
    };
  });
  if (flavourBase.count === 2) ok(run, "sección 04 tiene 2 sabores");
  else fail(run, `sabores count=${flavourBase.count}`);
  if (flavourBase.header.includes("04") && flavourBase.header.includes("Dos estados"))
    ok(run, `eyebrow: ${flavourBase.header}`);
  else fail(run, `eyebrow inesperado: ${flavourBase.header}`);
  if (flavourBase.names.join(" / ") === "Hyper Berry / Cyber Mint")
    ok(run, `sabores: ${flavourBase.names.join(" / ")}`);
  else fail(run, `nombres: ${flavourBase.names.join(" / ")}`);
  if (flavourBase.indexes.join(" / ") === "AURA 02 / AURA 03")
    ok(run, `índices de tarjeta: ${flavourBase.indexes.join(" / ")}`);
  else fail(run, `índices: ${flavourBase.indexes.join(" / ")}`);
  if (!flavourBase.chromeCitrus) ok(run, "sin referencias al tercer sabor");
  else fail(run, "sigue apareciendo Chrome Citrus en sabores");
  if (flavourBase.imgs.every((img) => img.loaded && img.src.includes("flavour-") && img.alt))
    ok(run, "fotos de sabor cargadas con alt");
  else fail(run, `imgs sabor: ${JSON.stringify(flavourBase.imgs)}`);

  if (viewport.width >= 900) {
    const layout = await page.evaluate(() => {
      const scroller = document.querySelector(".flavours__scroller");
      const style = getComputedStyle(scroller);
      const cards = [...document.querySelectorAll(".flavour")];
      const tops = cards.map((card) => Math.round(card.getBoundingClientRect().top));
      return {
        display: style.display,
        columns: style.gridTemplateColumns,
        gap: style.gap,
        footer: getComputedStyle(document.querySelector(".flavours__footer")).display,
        scrollable: scroller.scrollWidth > scroller.clientWidth + 1,
        widths: cards.map((card) => Math.round(card.getBoundingClientRect().width)),
        sameRow: tops[0] === tops[1],
        count: document.querySelectorAll(".flavour").length,
      };
    });
    if (
      layout.display === "grid" &&
      layout.count === 2 &&
      layout.columns.split(" ").length === 2 &&
      layout.footer === "none" &&
      !layout.scrollable &&
      layout.sameRow
    )
      ok(run, `sabores en grilla de 2 columnas (${layout.widths.join(" / ")}px)`);
    else fail(run, `grilla sabores incorrecta: ${JSON.stringify(layout)}`);
  } else {
    const initial = await page.evaluate(() => ({
      count: document.querySelector(".flavours__count").textContent.replace(/\s+/g, " ").trim(),
      active: [...document.querySelectorAll(".flavour")].findIndex((el) => el.classList.contains("is-active")),
    }));
    if (initial.count === "01 / 02" && initial.active === 0)
      ok(run, `carrusel inicia en 01 / 02`);
    else fail(run, `estado inicial sabores ${JSON.stringify(initial)}`);

    await page.locator('.flavours__nav button[aria-label="Sabor siguiente"]').click();
    await page.waitForTimeout(1000);
    const next = await page.evaluate(() => ({
      count: document.querySelector(".flavours__count").textContent.replace(/\s+/g, " ").trim(),
      active: [...document.querySelectorAll(".flavour")].findIndex((el) => el.classList.contains("is-active")),
      nextDisabled: document.querySelector('.flavours__nav button[aria-label="Sabor siguiente"]').disabled,
    }));
    if (next.count === "02 / 02" && next.active === 1 && next.nextDisabled)
      ok(run, "carrusel avanza a 02 / 02 y frena");
    else fail(run, `avance sabores ${JSON.stringify(next)}`);

    await page.locator('.flavours__nav button[aria-label="Sabor anterior"]').click();
    await page.waitForTimeout(1000);
    const back = await page.evaluate(() => ({
      count: document.querySelector(".flavours__count").textContent.replace(/\s+/g, " ").trim(),
      active: [...document.querySelectorAll(".flavour")].findIndex((el) => el.classList.contains("is-active")),
    }));
    if (back.count === "01 / 02" && back.active === 0) ok(run, "carrusel vuelve a 01 / 02");
    else fail(run, `retroceso sabores ${JSON.stringify(back)}`);
  }
  shots.push(await shot("06-flavours"));

  // Closing
  await scrollToSelector(page, "#contacto", 0);
  shots.push(await shot("07-closing"));
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(700);
  shots.push(await shot("08-footer"));
  const closing = await page.evaluate(() => ({
    bg: document.querySelectorAll(".closing__bg").length,
    footer: document.querySelector(".footer__brand p")?.textContent.replace(/\s+/g, " ").trim(),
    wa: [...document.querySelectorAll('a[href*="wa.me"]')].map((a) => a.getAttribute("href")),
    ig: [...document.querySelectorAll('a[href*="instagram.com"]')].map((a) => a.getAttribute("href")),
  }));
  if (closing.bg === 0) ok(run, "cierre sin foto de fondo");
  else fail(run, "quedó .closing__bg");
  if (closing.footer.includes("archivo AURA") && !closing.footer.includes("Auraliss"))
    ok(run, "crédito de fotografía actualizado");
  else fail(run, `footer: ${closing.footer}`);
  if (closing.wa.length && closing.wa.every((href) => href.includes("5491100000000")))
    ok(run, `WhatsApp correcto (${closing.wa.length} enlaces)`);
  else fail(run, `WhatsApp incorrecto: ${JSON.stringify(closing.wa)}`);
  if (closing.ig.length && closing.ig.every((href) => href.includes("aura.demo")))
    ok(run, `Instagram correcto (${closing.ig.length} enlaces)`);
  else fail(run, `Instagram incorrecto: ${JSON.stringify(closing.ig)}`);

  // All images on the page
  const images = await page.evaluate(() =>
    [...document.images].map((img) => ({
      src: img.currentSrc,
      alt: img.alt,
      loaded: img.complete && img.naturalWidth > 0,
      visible: img.getBoundingClientRect().width > 0,
    })),
  );
  const broken = images.filter((img) => !img.loaded && img.visible);
  if (broken.length === 0) ok(run, `todas las imágenes visibles cargaron (${images.length})`);
  else fail(run, `imágenes rotas: ${broken.map((img) => img.src).join(" | ")}`);

  await geometryAudit(page, run);

  // Axe
  await page.evaluate(axeSource);
  const axe = await page.evaluate(async () => {
    const result = await window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] },
    });
    return result.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      nodes: violation.nodes.length,
      details: violation.nodes.slice(0, 16).map((node) => ({
        target: node.target.join(" "),
        html: node.html.slice(0, 110),
        summary: (node.failureSummary || "")
          .split("\n")
          .filter((line) => /contrast|foreground|background/i.test(line))
          .slice(0, 2)
          .join(" "),
      })),
    }));
  });
  report.runs.push({ run, stage: "axe", violations: axe });
  if (axe.length) {
    axe.forEach((violation) =>
      note(
        run,
        `axe ${violation.id} (${violation.impact}, ${violation.nodes}): ${violation.details
          .map((detail) => detail.target)
          .join(" ; ")}`,
      ),
    );
  } else {
    ok(run, "axe sin violaciones WCAG A/AA");
  }

  const oldRequests = mediaResponses.filter((item) => OLD_ASSETS.some((name) => item.url.includes(name)));
  if (oldRequests.length === 0) ok(run, "no se piden assets viejos");
  else fail(run, `assets viejos pedidos: ${oldRequests.map((item) => item.url).join(" | ")}`);

  const failedMedia = mediaResponses.filter((item) => item.status >= 400);
  if (failedMedia.length === 0) ok(run, `${mediaResponses.length} respuestas /media/ OK`);
  else fail(run, `media con error: ${JSON.stringify(failedMedia)}`);

  if (badResponses.length) badResponses.forEach((entry) => fail(run, `request error: ${entry}`));
  else ok(run, "sin requests fallidos");

  if (consoleErrors.length) consoleErrors.forEach((message) => fail(run, `console error: ${message}`));
  else ok(run, "sin errores de consola");
  if (pageErrors.length) pageErrors.forEach((message) => fail(run, `page error: ${message}`));
  else ok(run, "sin page errors");

  report.runs.push({ run, stage: "screenshots", shots, hero, productBase, flavourBase });
  await context.close();
}

await waitForServer();
const browser = await chromium.launch({ headless: true });

try {
  await runViewport(browser, {
    name: "mobile",
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  await runViewport(browser, {
    name: "desktop",
    viewport: { width: 1440, height: 900 },
    isMobile: false,
    hasTouch: false,
  });
  await runViewport(browser, {
    name: "reduced",
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
  });
} finally {
  await browser.close();
}

writeFileSync(`${ROOT}/report2.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.failures, null, 2));
console.log(`notas: ${report.notes.length}, fallos: ${report.failures.length}`);
