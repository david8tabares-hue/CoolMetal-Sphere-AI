// Mis Finanzas: the animated profile logo as a Home Screen widget.
// Three green bars and a white rising trend line on dark navy. A tap on "Animar" replays the growth.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o = {}) => Button({ action, args }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o })),
    quiet: (label, action, args, o = {}) => Button({ action, args }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o })),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };

const NAVY = "#0B1120", PLATE = "#111A2E", GREEN = "#22C55E", WHITE = "#F8FAFC";
const { t, second, main, root } = system({ ground: NAVY, well: PLATE, ink: WHITE, gray: "#F8FAFCB3", accent: GREEN, muted: "#F8FAFC8C" });
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };

// The logo is drawn in a 512 x 512 design space, as in the profile picture; S() maps it to the widget.
const BARS = [[160, 270, 44, 66, 0.45], [228, 226, 44, 110, 0.7], [296, 178, 44, 158, 1]];
const TREND = [[150, 262], [214, 214], [262, 236], [352, 148]];
const logo = (D, n) => {
  const k = D / 512, X = x => (256 + 1.22 * (x - 256)) * k, Y = y => (256 + 1.22 * (y - 250)) * k, L = v => 1.22 * v * k;
  const at = (x, y, w, h, node) => ZStack({ align: "topLeading", width: w, height: h, offset: { x, y } }, node);
  const bars = BARS.map(([x, y, w, h, o], i) => at(X(x), Y(y), L(w), L(h),
    RoundedRectangle({ radius: L(10), fill: { color: GREEN, opacity: o }, width: L(w), height: L(h), id: "bar" + i + "-" + n, transition: "push:bottom", animation: { curve: "bouncy", duration: 0.6 + i * 0.15, value: n } })));
  const d = TREND.map(([x, y], i) => [i ? "L" : "M", X(x) / D, Y(y) / D]);
  const dot = L(17) * 2;
  return ZStack({ align: "topLeading", width: D, height: D, accentable: true, label: "Logotipo de Mis Finanzas: barras verdes que crecen y una línea que sube" },
    Circle({ fill: PLATE, width: D, height: D }),
    Circle({ stroke: { color: GREEN, opacity: 0.4 }, lineWidth: Math.max(1.5, 3 * k), dash: [Math.max(2, 8 * k), Math.max(4, 14 * k)], lineCap: "round", width: D - 28 * k, height: D - 28 * k, offset: { x: 14 * k, y: 14 * k }, rotation: n * 30, animation: { curve: "smooth", duration: 1.2, value: n } }),
    at(X(150), Y(344) - L(3), X(362) - X(150), L(6), Capsule({ fill: "#334155", width: X(362) - X(150), height: L(6) })),
    ...bars,
    Path({ d, stroke: WHITE, lineWidth: Math.max(3, L(14)), lineCap: "round", width: D, height: D, trim: [0, 1], id: "trend-" + n, transition: "opacity", animation: { curve: "easeOut", duration: 0.9, value: n } }),
    at(X(352) - dot / 2, Y(148) - dot / 2, dot, dot, ZStack({ width: dot, height: dot, id: "dot-" + n, transition: "scale", animation: { curve: "bouncy", duration: 0.7, value: n } },
      Circle({ fill: WHITE, width: dot, height: dot }), Circle({ fill: GREEN, width: dot * 0.62, height: dot * 0.62 }))));
};

const replayButton = () => main("Animar", "replay", undefined, { icon: "play" });
const playIcon = () => Button({ action: "replay", style: "plain" }, Icon("play", { label: "Animar", font: 17, style: "fill", color: NAVY, width: 32, height: 32, background: WHITE, clip: "circle" }));
const SWATCHES = [["Verde", GREEN, "#22C55E"], ["Azul", PLATE, "#0B1120"], ["Blanco", WHITE, "#F8FAFC"]];
const palette = () => HStack({ spacing: 8, maxWidth: "infinity" }, SWATCHES.map(([name, fill, hex]) =>
  HStack({ spacing: 8, ...LEFT }, Circle({ fill, border: { color: { color: WHITE, opacity: 0.3 }, width: 1 }, width: 24, height: 24 }),
    VStack({ align: "leading", spacing: 4 }, t(name, 13, "semibold"), second(hex, 13)))));

widget = {
  layout: 2,
  initialState: { n: 0 },
  actions: {
    replay(ctx) { ctx.state.n = (ctx.state.n + 1) % 1000; },
  },
  render(ctx) {
    const f = ctx.family, n = ctx.state.n, w = ctx.width - 40, h = ctx.height - 40;
    const name = (font) => t("Mis Finanzas", font, "bold", { minScale: 0.9 });
    if (f === "small") {
      return VStack({ ...root, spacing: 6 }, HStack({ maxWidth: "infinity" }, logo(h - 38, n)),
        HStack({ spacing: 4, maxWidth: "infinity", height: 32, margin: { bottom: -4, trailing: -4 } }, t("Mis Finanzas", 15, "semibold", { minScale: 0.85, ...LEFT }), playIcon()));
    }
    if (f === "medium") {
      return HStack({ ...root, spacing: 16 }, logo(h, n),
        VStack({ align: "leading", spacing: 6, ...FULL, frameAlign: "leading" },
          name(20), second("Control financiero"), Spacer({ minLength: 0 }),
          HStack({ margin: { bottom: -4, leading: -4 } }, replayButton())));
    }
    if (f === "large") {
      return VStack({ ...root, spacing: 16 },
        HStack({ spacing: 16, maxWidth: "infinity", height: 140 }, logo(140, n),
          VStack({ align: "leading", spacing: 6, ...LEFT }, name(20), second("Control financiero", 15, { lineLimit: 2 }))),
        Spacer({ minLength: 0 }),
        palette(),
        Spacer({ minLength: 0 }),
        HStack({ maxWidth: "infinity", margin: { horizontal: -4, bottom: -4 } }, replayButton()));
    }
    if (f === "extraWide") {
      return HStack({ ...root, spacing: 32 }, logo(h, n),
        VStack({ align: "leading", spacing: 16, ...FULL, frameAlign: "leading" },
          VStack({ align: "leading", spacing: 6 }, name(34), second("Control financiero personal")),
          Spacer({ minLength: 0 }), palette(), Spacer({ minLength: 0 }),
          HStack({ margin: { bottom: -4, leading: -4 } }, replayButton())));
    }
    const D = Math.min(w, h - (16 + 34 + 4 + 18 + 16 + 30 + 16 + 40));
    return VStack({ ...root, spacing: 16 },
      HStack({ maxWidth: "infinity" }, logo(D, n)),
      VStack({ align: "center", spacing: 4, maxWidth: "infinity" }, name(28), second("Control financiero personal")),
      palette(),
      HStack({ maxWidth: "infinity", margin: { horizontal: -4, bottom: -4 } }, replayButton()));
  },
  extraWide: ctx => widget.render(ctx),
};
