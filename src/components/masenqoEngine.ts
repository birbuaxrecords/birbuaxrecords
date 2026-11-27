/**
 * Birbaux masenqo logo animation — framework-free engine.
 *
 * Story (≈3.2s):
 *  1. A single string of light drops from the tuning peg to the bridge.
 *  2. A curved masenqo bow sweeps across it; the string sings
 *     (standing-wave vibration) and diamond sound-waves ripple out.
 *  3. The resonance traces the diamond body and bridge of the real mark.
 *  4. Sound fills the body like liquid rising; the string sinks into
 *     the slot it leaves behind — the cut in the Birbaux mark.
 *  5. Landing pulse, light sheen, then a slow breathing glow.
 *
 * Transparent background. Pure SVG, driven by render(t) so the same code
 * powers the site intro and frame-exact video exports.
 */

export const MASENQO_DURATION = 3.2; // seconds until the mark is fully formed

/** Official Birbaux mark, native coordinates (578.82 × 574.22). */
export const MARK_PATH =
  "M311.69,0l259.1,259.8c10.31,13.32,10.8,31.4.81,45.04-8.07,11.03-28.4,29.6-39.08,40.75-71.94,75.13-148.48,146.03-220.79,220.83-12.23,9.97-29.5,10.21-42.58,1.73-78.43-82.67-164.23-158.86-241.83-242.25-18.89-20.3-39.15-36.45-18.89-66.1L267.53,0v138.41l-90.45,108.27c-7.75,17.78,20.74,40.37,35.09,26.6l76.75-91.5,80.62,94.1c13.04,8.37,39.85-14.86,30.27-30.27l-88.12-105.5V0Z";

// Geometry (mark space)
const CX = 289.41;
const CY = 287.11;
const STRING_X = 289.61; // centre of the slot
const STRING_TOP = -330; // tuning peg, high above the body (the neck)
const STRING_BOT = 181.8; // bridge apex
const VIEW = 1000;
export const VIEWBOX = `${CX - VIEW / 2} ${CY - VIEW / 2} ${VIEW} ${VIEW}`;

const NS = "http://www.w3.org/2000/svg";

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (t: number, start: number, dur: number) => clamp((t - start) / dur);
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const easeOut = (u: number) => 1 - Math.pow(1 - u, 3);
const easeInOut = (u: number) =>
  u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
const smooth = (a: number, b: number, t: number) => {
  const u = clamp((t - a) / (b - a));
  return u * u * (3 - 2 * u);
};

type Attrs = Record<string, string | number>;
function el<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Attrs = {},
  parent?: Element,
): SVGElementTagNameMap[K] {
  const node = document.createElementNS(NS, tag);
  for (const k in attrs) node.setAttribute(k, String(attrs[k]));
  if (parent) parent.appendChild(node);
  return node;
}

export type MasenqoOptions = {
  /** Artwork colour. Default white. */
  color?: string;
  /** Unique id prefix (needed when several instances share a page). */
  uid?: string;
};

export type MasenqoInstance = {
  render: (t: number) => void;
  destroy: () => void;
};

export function mountMasenqo(
  svg: SVGSVGElement,
  { color = "#ffffff", uid = "bbx" }: MasenqoOptions = {},
): MasenqoInstance {
  svg.setAttribute("viewBox", VIEWBOX);
  svg.setAttribute("fill", "none");
  svg.style.overflow = "visible";

  const root = el("g", {}, svg);
  const defs = el("defs", {}, root);

  // Liquid fill clip (wave edge rising through the body)
  const fillClip = el("clipPath", { id: `${uid}-fill` }, defs);
  const fillWave = el("path", {}, fillClip);

  // Mark clip (for sheen)
  const markClip = el("clipPath", { id: `${uid}-mark` }, defs);
  el("path", { d: MARK_PATH }, markClip);

  // Sheen gradient
  const grad = el(
    "linearGradient",
    { id: `${uid}-sheen`, x1: 0, y1: 0, x2: 1, y2: 0 },
    defs,
  );
  el("stop", { offset: 0, "stop-color": "#fff", "stop-opacity": 0 }, grad);
  el("stop", { offset: 0.5, "stop-color": "#fff", "stop-opacity": 0.9 }, grad);
  el("stop", { offset: 1, "stop-color": "#fff", "stop-opacity": 0 }, grad);

  // Glow filter
  const glowF = el(
    "filter",
    {
      id: `${uid}-glow`,
      x: -0.6,
      y: -0.6,
      width: 2.2,
      height: 2.2,
      "color-interpolation-filters": "sRGB",
    },
    defs,
  );
  el("feGaussianBlur", { stdDeviation: 34 }, glowF);
  const softF = el(
    "filter",
    { id: `${uid}-soft`, x: -2, y: -0.2, width: 5, height: 1.4 },
    defs,
  );
  el("feGaussianBlur", { stdDeviation: 7 }, softF);

  // --- Layers --------------------------------------------------------------
  const ripples = el("g", { stroke: color, fill: "none" }, root);
  const rippleEls = Array.from({ length: 4 }, () =>
    el(
      "rect",
      {
        x: -205,
        y: -205,
        width: 410,
        height: 410,
        rx: 34,
        opacity: 0,
      },
      ripples,
    ),
  );

  const body = el("g", {}, root); // scaled on landing

  const glow = el(
    "path",
    { d: MARK_PATH, fill: color, filter: `url(#${uid}-glow)`, opacity: 0 },
    body,
  );

  const outline = el(
    "path",
    {
      d: MARK_PATH,
      stroke: color,
      "stroke-width": 4,
      "stroke-linejoin": "round",
      "stroke-linecap": "round",
      opacity: 0,
    },
    body,
  );

  el(
    "path",
    { d: MARK_PATH, fill: color, "clip-path": `url(#${uid}-fill)` },
    body,
  );

  const sheenG = el("g", { "clip-path": `url(#${uid}-mark)` }, body);
  const sheen = el(
    "rect",
    {
      x: -90,
      y: -400,
      width: 180,
      height: 1400,
      fill: `url(#${uid}-sheen)`,
      opacity: 0,
    },
    sheenG,
  );

  const stringGlow = el(
    "path",
    {
      stroke: color,
      "stroke-width": 10,
      "stroke-linecap": "round",
      filter: `url(#${uid}-soft)`,
      opacity: 0,
    },
    root,
  );
  const string = el(
    "path",
    { stroke: color, "stroke-width": 4.5, "stroke-linecap": "round" },
    root,
  );
  const peg = el("g", { fill: color, opacity: 0 }, root);
  el("circle", { cx: 0, cy: 0, r: 9 }, peg);
  el("rect", { x: -26, y: -3, width: 52, height: 6, rx: 3 }, peg);

  const bow = el("g", { opacity: 0 }, root);
  // Masenqo bow: deeply curved stick + taut horse hair
  el(
    "path",
    {
      d: "M-190 6 Q0 -92 190 6",
      stroke: color,
      "stroke-width": 7,
      "stroke-linecap": "round",
    },
    bow,
  );
  el(
    "path",
    {
      d: "M-184 4 L184 4",
      stroke: color,
      "stroke-width": 2,
      opacity: 0.75,
    },
    bow,
  );
  el("circle", { cx: -190, cy: 6, r: 6, fill: color }, bow);

  const L = outline.getTotalLength();

  // --- Frame ---------------------------------------------------------------
  function render(t: number) {
    // 1. String drop + retract into the slot
    const drop = easeOut(seg(t, 0.05, 0.55));
    const retract = easeInOut(seg(t, 2.0, 0.55));
    const yA = lerp(STRING_TOP, 0, retract);
    const yB = lerp(STRING_TOP, STRING_BOT, drop);
    const stringOpacity = 1 - smooth(2.25, 2.7, t);

    // 2. Bow sweep → vibration envelope
    const bowU = easeInOut(seg(t, 0.4, 1.15));
    const bowX = lerp(STRING_X - 560, STRING_X + 560, bowU);
    const bowY = 62;
    const bowOpacity = smooth(0.4, 0.6, t) * (1 - smooth(1.3, 1.55, t));
    bow.setAttribute(
      "transform",
      `translate(${bowX.toFixed(2)} ${bowY}) rotate(-7)`,
    );
    bow.setAttribute("opacity", bowOpacity.toFixed(3));

    const contact = smooth(0.62, 0.95, t);
    const decay = Math.exp(-Math.max(0, t - 1.2) * 2.4);
    const amp = 15 * contact * decay * (1 - smooth(1.9, 2.3, t));
    const ph = t * Math.PI * 2 * 9.5;

    // Standing wave between peg and bridge (fundamental + 2nd harmonic)
    const N = 40;
    let d = "";
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const y = lerp(yA, yB, u);
      const s = (y - STRING_TOP) / (STRING_BOT - STRING_TOP);
      const x =
        STRING_X +
        amp *
          (Math.sin(Math.PI * s) * Math.sin(ph) +
            0.35 * Math.sin(2 * Math.PI * s) * Math.sin(ph * 2 + 0.6));
      d += `${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`;
    }
    const strOn = yB - yA > 0.5 ? 1 : 0;
    string.setAttribute("d", d);
    string.setAttribute("opacity", (stringOpacity * strOn).toFixed(3));
    stringGlow.setAttribute("d", d);
    stringGlow.setAttribute(
      "opacity",
      (strOn * stringOpacity * (0.25 + 0.6 * clamp(amp / 12))).toFixed(3),
    );

    peg.setAttribute("transform", `translate(${STRING_X} ${yA})`);
    peg.setAttribute(
      "opacity",
      (smooth(0, 0.18, t) * (1 - smooth(1.95, 2.25, t))).toFixed(3),
    );

    // 3. Diamond sound-waves (+ landing pulse)
    const emits = [
      { at: 0.85, dur: 1.25, from: 0.18, to: 1.45, o: 0.45 },
      { at: 1.1, dur: 1.25, from: 0.18, to: 1.45, o: 0.35 },
      { at: 1.35, dur: 1.25, from: 0.18, to: 1.45, o: 0.25 },
      { at: 2.62, dur: 1.0, from: 1.0, to: 1.5, o: 0.55 },
    ];
    emits.forEach((e, i) => {
      const u = seg(t, e.at, e.dur);
      const r = rippleEls[i];
      if (u <= 0 || u >= 1) {
        r.setAttribute("opacity", "0");
        return;
      }
      const sc = lerp(e.from, e.to, easeOut(u));
      r.setAttribute(
        "transform",
        `translate(${CX} ${CY}) rotate(45) scale(${sc.toFixed(4)})`,
      );
      r.setAttribute("stroke-width", (2.6 / sc).toFixed(3));
      r.setAttribute("opacity", (e.o * Math.pow(1 - u, 1.6)).toFixed(3));
    });

    // 4. Outline traced from the top, both directions
    const p = easeInOut(seg(t, 1.0, 1.05));
    const a = (p * L) / 2;
    outline.setAttribute(
      "stroke-dasharray",
      `${a.toFixed(2)} ${Math.max(0, L - 2 * a).toFixed(2)} ${a.toFixed(2)} 0`,
    );
    outline.setAttribute(
      "opacity",
      (p > 0 ? 0.9 * (1 - smooth(2.35, 2.8, t)) : 0).toFixed(3),
    );

    // 5. Liquid fill rising
    const f = easeInOut(seg(t, 1.85, 0.8));
    const level = lerp(610, -50, f);
    const wAmp = 18 * (1 - f) + 1;
    const wPh = t * 8;
    let w = `M-60 700 L-60 ${level.toFixed(2)}`;
    for (let x = -60; x <= 640; x += 20) {
      const y =
        level +
        wAmp * Math.sin(x * 0.022 + wPh) +
        wAmp * 0.45 * Math.sin(x * 0.051 - wPh * 1.3);
      w += `L${x} ${y.toFixed(2)}`;
    }
    w += "L640 700Z";
    fillWave.setAttribute("d", w);

    // Landing: tiny overshoot
    const land = seg(t, 2.55, 0.5);
    const pop = 1 + 0.04 * Math.sin(Math.PI * land) * (1 - land * 0.4);
    body.setAttribute(
      "transform",
      `translate(${CX} ${CY}) scale(${pop.toFixed(4)}) translate(${-CX} ${-CY})`,
    );

    // 6. Sheen sweep
    const sh = easeInOut(seg(t, 2.6, 0.7));
    sheen.setAttribute(
      "transform",
      `translate(${lerp(-200, 800, sh).toFixed(2)} 0) rotate(24)`,
    );
    sheen.setAttribute(
      "opacity",
      (sh > 0 && sh < 1 ? 0.75 * Math.sin(Math.PI * sh) : 0).toFixed(3),
    );

    // 7. Glow: flash on landing, then breathe
    const flash = smooth(2.5, 2.7, t) * (1 - smooth(2.7, 3.3, t));
    const breathe =
      smooth(2.8, 3.4, t) * (0.09 + 0.05 * Math.sin((t - 3.2) * 2.2));
    glow.setAttribute("opacity", (0.45 * flash + breathe).toFixed(3));
  }

  render(0);

  return {
    render,
    destroy: () => root.remove(),
  };
}
