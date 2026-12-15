const M = Modifier, P = ColorProvider, { Normal, SemiBold, Bold } = FontWeight, DAY = 86400000;
const K = { ground: P("#B5EBEF", "#0A3A42"), ink: P("#06343B", "#FFFFFF"), soft: P("#39696F", "#B6C4C6"), box: P("#D6F4F6", "#082D33"), accent: P("#0A5A66", "#8EE3EB"), onAccent: P("#FFFFFF", "#0A3A42"), track: P("#97CCD0", "#345B62") };
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const fits = (room, pitch, ctx) => Math.max(1, Math.floor(room / (pitch * Math.min(ctx.fontScale, 1.2)) + (ctx.fontScale > 1 ? 0.15 : 0)));
const heroSize = (value, room, most = 34) => [48, 34, 28].find(s => s <= most && [...String(value)].reduce((w, c) => w + (/[a-z .,:]/.test(c) ? 0.52 : c > '⹿' ? 1 : 0.6), 0) * s <= room * 0.92) ?? 20;
const well = (K, m, ...kids) => Column(m.background(K.box, RoundedCornerShape(16)).padding({ horizontal: 14, vertical: 12 }), ...kids);
const tag = (K, text, width, lit = true, size = 15) => Box(M.width(width).heightIn({ min: size > 13 ? 36 : 30 }).background(lit ? K.accent : K.box, RoundedCornerShape(10)), { contentAlignment: Alignment.Center }, say(text, size, Bold, lit ? K.onAccent : K.ink));
const text = v => (typeof v === "string" ? v.trim() : "");

widget = {
  initialState: { at: 0, total: "", chg: "", up: true, sig: "", rows: [] }, refreshMinutes: 60,
  async load(ctx) {
    const d = storage.get("data", null), at = d && typeof d.at === "string" ? Date.parse(d.at) : NaN;
    ctx.state.at = isNaN(at) ? 0 : at;
    ctx.state.total = d ? text(d.total) : "";
    ctx.state.chg = d ? text(d.chg) : "";
    ctx.state.up = !(d && d.up === false);
    ctx.state.sig = d ? text(d.sig) : "";
    ctx.state.rows = (d && Array.isArray(d.rows) ? d.rows : []).filter(r => r && text(r.name)).slice(0, 8)
      .map(r => ({ name: text(r.name), pct: text(r.pct), meta: text(r.meta), hot: r.hot === true }));
  },
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.size, s = ctx.state, E = edge(ctx), fs = ctx.fontScale;
    const wide = f === "wide", high = f === "tall" || f === "large", n = s.rows.length;
    const age = Math.floor((ctx.now - s.at) / DAY), old = s.at > 0 && age >= 2;
    const label = old ? age + "일 전 기준" : "내 포트폴리오";
    const lw = wide ? 0.5 : 1, headW = W * lw - (wide ? E + 8 : 2 * E);
    const big = s.total || "준비 중", hz = s.total ? heroSize(big, headW / fs, high ? 34 : 28) : 20;
    const showChg = s.chg && (f !== "small" || H >= 190) && !(wide && H < 160);
    const head = Column(M.padding({ start: E, end: wide ? 8 : E, top: E, bottom: wide ? 0 : 12 }),
      say(label, 15, Normal, K.soft, M.padding({ bottom: 4 }), { maxLines: 2 }),
      say(big, hz, Bold, K.ink, M.fillMaxWidth(), { maxLines: 1, autoSize: TextAutoSize.StepBased({ minFontSize: 13, maxFontSize: hz }) }),
      showChg ? say(s.chg, 15, SemiBold, s.up ? K.accent : K.soft, M.padding({ top: 4 }), { maxLines: 2 }) : null);
    // measured lines: Korean letters 1 em, digits 0.6, the rest 0.55
    const wOf = t => [...t].reduce((w, c) => w + (c > "\u2E7F" ? 1.02 : /[0-9%]/.test(c) ? 0.62 : 0.56), 0);
    const lines = (t, size, room) => Math.max(1, Math.ceil(wOf(t) * size * fs / (room * 0.97)));
    const z = 13, lh = Math.round(z * 1.3), tw = Math.round((W < 220 ? 50 : 58) * Math.min(fs, 1.3));
    const cols = W >= 600 && !wide ? 2 : 1;
    const listW = (W * (wide ? 1 - lw : 1) - (wide ? E : 2 * E) - (cols - 1) * 12) / cols, tx = listW - tw - 10;
    const headH = wide ? 0 : E + (lines(label, 15, headW) * 20 + 4 + hz * 1.25 + (showChg ? 4 + lines(s.chg, 15, headW) * 20 : 0)) * fs + 12;
    const sigOn = high && s.sig && H >= (f === "tall" ? 460 : 300), sigL = sigOn ? lines(s.sig, z, W - 2 * E - 20) : 0;
    const sigH = sigOn ? (24 + sigL * lh) * fs + 12 : 0;
    const room = wide ? H - 2 * E : H - headH - sigH - 8;
    const stack = tx < 96, mw = stack ? listW : tx;
    let noMeta = false;
    const hOf = r => (noMeta ? { ...r, meta: "" } : r, r = noMeta ? { ...r, meta: "" } : r, stack ? Math.max(30, lines(r.name, z, tx) * lh) + (r.meta ? 6 + lines(r.meta, z, mw) * lh : 0) : Math.max(34, (lines(r.name, z, tx) + (r.meta ? lines(r.meta, z, tx) : 0)) * lh + 4));
    const phOf = () => Array.from({ length: Math.ceil(n / cols) }, (_, i) => 10 + Math.max(...s.rows.slice(i * cols, i * cols + cols).map(hOf)));
    let ph = phOf(); if (n && ph[0] * fs > room) { noMeta = true; ph = phOf(); }
    const sum = a => a.reduce((x, y) => x + y, 0) * fs;
    let k = 1; while (k < ph.length && sum(ph.slice(0, k + 1)) <= room) k++;
    const share = sum(ph.slice(0, k)) / fs;
    const meta = r => r.meta && !noMeta ? say(r.meta, z, Normal, r.hot ? K.ink : K.soft, M.fillMaxWidth(), { maxLines: 4 }) : null;
    const row = (i, r) => {
      const m = M.fillMaxWidth().fillParentMaxHeight(ph[Math.floor(i / cols)] / share).padding({ vertical: 5 });
      if (stack) return Column(m, { verticalArrangement: Arrangement.spacedBy(6, Alignment.CenterVertically) },
        Row({ verticalAlignment: Alignment.CenterVertically }, tag(K, r.pct, tw, r.hot, z), Spacer(M.width(10)), say(r.name, z, SemiBold, K.ink, M.weight(1), { maxLines: 3 })), meta(r));
      return Row(m, { verticalAlignment: Alignment.CenterVertically }, tag(K, r.pct, tw, r.hot, z), Spacer(M.width(10)),
        Column(M.weight(1), { verticalArrangement: Arrangement.spacedBy(4) }, say(r.name, z, SemiBold, K.ink, M.fillMaxWidth(), { maxLines: 3 }), meta(r)));
    };
    const list = m => n
      ? LazyVerticalGrid(m.padding({ start: wide ? 0 : E, end: E, bottom: wide ? E : 8 }), { columns: GridCells.Fixed(cols), horizontalArrangement: Arrangement.spacedBy(12) }, itemsIndexed(s.rows, { key: (i, r) => "r" + i }, row))
      : Box(m.padding({ start: wide ? 0 : E, end: E, bottom: E }), { contentAlignment: Alignment.CenterStart },
          say(s.at ? "보유 데이터가 없어요" : "매일 아침 갱신돼요", 15, Normal, K.soft, M, { maxLines: 2 }));
    const sig = sigOn ? well(K, M.padding({ start: E - 4, end: E - 4, bottom: 12 }).fillMaxWidth(),
      say(s.sig, z, Normal, K.ink, M.fillMaxWidth(), { maxLines: 6 })) : null;
    return Surface({ color: K.ground, contentColor: K.ink }, wide
      ? Row(M.fillMaxSize(), Column(M.weight(lw).fillMaxHeight(), head), list(M.weight(1 - lw).fillMaxHeight().padding({ top: E - 5 })))
      : Column(M.fillMaxSize(), head, sig, list(M.weight(1).fillMaxWidth())));
  },
};
