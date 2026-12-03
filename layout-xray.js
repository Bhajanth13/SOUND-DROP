/* layout-xray.js: X-ray view of how SoundDrop's pages are built.
   Press G (when not typing in a field) to label every part of the current page with its
   type and its own number: FLEX 2, GRID 1, BTN 4, LINK 5, FIELD 3, CARD 7, NAV 1 ...
   Grids also show their column and row tracks. Click any label to see that element's
   tag, classes, layout and size in the panel. Press G again, or Esc, to close.
   A small floating button (bottom-left, on every page) does the same without a keyboard:
   tap it to turn the X-ray on; the panel's – button shrinks the panel back into it,
   and × turns the X-ray off.
   It only reads the page (getComputedStyle, getBoundingClientRect); it changes nothing. */
(() => {
  // type: [label, colour, text colour, shown at start]
  const TYPES = {
    nav:     ["NAV",     "#3ccf91", "#04160e", true],
    main:    ["MAIN",    "#3ccf91", "#04160e", true],
    section: ["SECTION", "#3ccf91", "#04160e", true],
    form:    ["FORM",    "#3ccf91", "#04160e", true],
    fieldset:["FIELDSET","#3ccf91", "#04160e", true],
    list:    ["LIST",    "#3ccf91", "#04160e", true],
    card:    ["CARD",    "#ff8a4c", "#1d0b02", true],
    heading: ["HEADING", "#e9eef8", "#0b1226", true],
    btn:     ["BTN",     "#ff5fa2", "#2a0414", true],
    link:    ["LINK",    "#33c6e8", "#031a22", true],
    field:   ["FIELD",   "#b48cff", "#140a2a", true],
    icon:    ["ICON",    "#a3e635", "#132000", true],
    grid:    ["GRID",    "#f2b64c", "#1b1405", true],
    flex:    ["FLEX",    "#6c8cff", "#050b24", true],
    text:    ["TEXT",    "#9aa4b8", "#0b1226", false]
  };
  const CARD = ".card, .sd-panel, .sd-result, .sd-mode, .sd-hero, .sd-stage, .sd-install, .sd-inbox, .fx-card, .fx-panel, .fx-phone, .alert, .list-group-item, .sd-steps > li";
  const show = Object.fromEntries(Object.entries(TYPES).map(([k, v]) => [k, v[3]]));
  let on = false, mini = false, fab = null, layer = null, panel = null, info = null, timer = null, raf = 0, placed = [], picked = null;

  const css = document.createElement("style");
  css.textContent = `
  #xr-layer{position:absolute;left:0;top:0;width:0;height:0;z-index:2147483000;pointer-events:none}
  .xr-box{position:absolute;border:1.5px dashed;border-radius:5px;box-sizing:border-box}
  .xr-box.sel{border-style:solid;border-width:3px}
  .xr-col{position:absolute;box-sizing:border-box;background:rgba(242,182,76,.13);border-left:1px solid rgba(242,182,76,.7);border-right:1px solid rgba(242,182,76,.7)}
  .xr-row{position:absolute;border-top:1px dashed rgba(242,182,76,.85)}
  .xr-tag{position:absolute;z-index:2;font:800 10.5px/1.3 ui-monospace,Consolas,monospace;padding:1px 5px;border-radius:4px;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,.3);pointer-events:auto;cursor:pointer;letter-spacing:.02em}
  .xr-tag:hover,.xr-tag.sel{outline:2px solid #fff;z-index:3}
  #xr-fab{position:fixed;left:12px;bottom:12px;z-index:2147483002;width:46px;height:46px;border-radius:50%;border:2px solid #2a3d6b;background:rgba(10,17,32,.92);color:#b3c0dc;display:grid;place-items:center;cursor:pointer;box-shadow:0 8px 22px rgba(0,0,0,.4);padding:0}
  #xr-fab svg{width:22px;height:22px}
  #xr-fab:hover,#xr-fab:focus-visible{color:#fff;border-color:#6c8cff;outline:none}
  #xr-fab.on{color:#1b1405;background:#f2b64c;border-color:#fff}
  #xr-panel{position:fixed;left:68px;bottom:12px;z-index:2147483001;background:rgba(10,17,32,.95);color:#eef2fb;border:1px solid #2a3d6b;border-radius:14px;padding:10px 12px;font:600 12.5px system-ui,sans-serif;max-width:min(760px,calc(100vw - 80px));box-shadow:0 10px 30px rgba(0,0,0,.45)}
  #xr-panel .xr-chips{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
  #xr-panel b{margin-right:4px;font-size:13.5px}
  #xr-panel button{font:inherit;color:#eef2fb;background:#16233f;border:1px solid #2a3d6b;border-radius:999px;padding:3px 9px;cursor:pointer;display:flex;gap:5px;align-items:center}
  #xr-panel button[aria-pressed="false"]{opacity:.4}
  #xr-panel i{width:10px;height:10px;border-radius:3px;display:inline-block}
  #xr-panel small{color:#b3c0dc;font-weight:500}
  #xr-panel .xr-win{margin-left:auto;display:flex;gap:4px}
  #xr-panel .xr-win button{width:28px;height:28px;padding:0;justify-content:center;font-size:16px;line-height:1}
  #xr-info{margin-top:8px;padding-top:8px;border-top:1px solid #2a3d6b;font:500 12.5px/1.45 ui-monospace,Consolas,monospace;color:#dfe7f7;white-space:pre-wrap;word-break:break-word}`;
  document.head.appendChild(css);

  const px = (v) => Math.round(parseFloat(v) || 0);

  // what kind of part an element is (one type each), or null to leave it unlabelled
  function typeOf(el, cs) {
    const t = el.tagName;
    if (t === "BUTTON" || el.matches(".btn, input[type=submit], input[type=button]")) return "btn";
    if (t === "A") return "link";
    if (t === "INPUT" || t === "TEXTAREA" || t === "SELECT" || t === "OUTPUT") return "field";
    if (/^H[1-6]$/.test(t)) return "heading";
    if (t === "NAV") return "nav";
    if (t === "MAIN") return "main";
    if (t === "SECTION") return "section";
    if (t === "FORM") return "form";
    if (t === "FIELDSET") return "fieldset";
    if (t === "OL" || t === "UL") return "list";
    if (el.matches(CARD)) return "card";
    if (t === "IMG" || t.toLowerCase() === "svg") return "icon";
    if (cs.display.includes("grid")) return "grid";
    if (cs.display.includes("flex")) return "flex";
    if (t === "P") return "text";
    return null;
  }

  // short layout note added to a label, e.g. "grid 2 col" or "flex →"
  function layoutNote(k, cs) {
    const d = cs.display;
    if (d.includes("grid")) {
      const n = cs.gridTemplateColumns.split(" ").filter((v) => parseFloat(v) > 0).length;
      return k === "grid" ? `${n} col` : `grid ${n} col`;
    }
    if (d.includes("flex")) {
      const arrow = cs.flexDirection.startsWith("column") ? "↓" : "→";
      return k === "flex" ? arrow : "flex " + arrow;
    }
    return "";
  }

  function tag(x, y, w, h, text, k, onPick) {
    const [, bg, fg] = TYPES[k];
    const t = document.createElement("div");
    t.className = "xr-tag";
    t.textContent = text;
    t.style.background = bg;
    t.style.color = fg;
    layer.appendChild(t);
    const tw = t.offsetWidth, th = t.offsetHeight;
    const maxX = document.documentElement.scrollWidth - tw - 2;
    // try: just above the box, inside top-left, inside bottom-left, inside top-right
    const spots = [[x, y - th + 1], [x + 2, y + 2], [x + 2, y + h - th - 2], [x + w - tw - 2, y + 2]]
      .map(([a, b]) => [Math.max(2, Math.min(a, maxX)), Math.max(2, b)]);
    const free = ([a, b]) => !placed.some((p) => a < p.x + p.w && a + tw > p.x && b < p.y + p.h && b + th > p.y);
    const spot = spots.find(free) || spots[1];          // every part keeps its number, even if crowded
    placed.push({ x: spot[0], y: spot[1], w: tw, h: th });
    t.style.left = spot[0] + "px";
    t.style.top = spot[1] + "px";
    t.addEventListener("click", (e) => { e.stopPropagation(); e.preventDefault(); onPick(t); });
  }

  function describe(el, name, cs, r) {
    const cls = el.getAttribute("class");
    const words = (el.innerText || el.value || el.getAttribute("aria-label") || el.getAttribute("alt") || "").trim().replace(/\s+/g, " ");
    let layout = `display: ${cs.display}`;
    if (cs.display.includes("flex")) layout += `   direction: ${cs.flexDirection}   gap: ${cs.gap}   justify: ${cs.justifyContent}   align: ${cs.alignItems}`;
    if (cs.display.includes("grid")) layout += `   columns: ${cs.gridTemplateColumns}   gap: ${cs.gap}`;
    info.textContent = [
      `${name}   <${el.tagName.toLowerCase()}${el.id ? ' id="' + el.id + '"' : ""}>`,
      cls ? `class: ${cls}` : "",
      layout,
      `size: ${Math.round(r.width)} × ${Math.round(r.height)} px`,
      words ? `text: "${words.slice(0, 90)}${words.length > 90 ? "…" : ""}"` : ""
    ].filter(Boolean).join("\n");
  }

  function draw() {
    if (!on) return;
    layer.replaceChildren();
    placed = [];
    const count = Object.fromEntries(Object.keys(TYPES).map((k) => [k, 0]));
    const sx = scrollX, sy = scrollY;
    for (const el of document.querySelectorAll("body *")) {
      if (el.closest("#xr-layer, #xr-panel, #xr-fab, script, style, template, noscript")) continue;
      if (el.parentElement && el.parentElement.closest("svg")) continue;          // the inside of an icon
      const r = el.getBoundingClientRect();
      if (r.width < 6 || r.height < 6) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || cs.opacity === "0" || (cs.clip && cs.clip !== "auto")) continue;
      const k = typeOf(el, cs);
      if (!k) continue;
      const n = ++count[k];
      if (!show[k]) continue;
      const x = r.left + sx, y = r.top + sy;
      const name = `${TYPES[k][0]} ${n}`;

      const box = document.createElement("div");
      box.className = "xr-box" + (el === picked ? " sel" : "");
      Object.assign(box.style, { left: x + "px", top: y + "px", width: r.width + "px", height: r.height + "px", borderColor: TYPES[k][1] });
      layer.appendChild(box);

      if (cs.display.includes("grid")) {                     // column and row tracks
        const cols = cs.gridTemplateColumns.split(" ").map(parseFloat).filter((v) => v > 0);
        const rows = cs.gridTemplateRows.split(" ").map(parseFloat).filter((v) => v > 0);
        const cg = px(cs.columnGap), rg = px(cs.rowGap);
        const ix = x + px(cs.paddingLeft) + px(cs.borderLeftWidth), iy = y + px(cs.paddingTop) + px(cs.borderTopWidth);
        const ih = Math.max(0, r.height - px(cs.paddingTop) - px(cs.paddingBottom));
        const iw = Math.max(0, r.width - px(cs.paddingLeft) - px(cs.paddingRight));
        let cx = ix;
        if (cols.length > 1) for (const w of cols) {
          const t = document.createElement("div"); t.className = "xr-col";
          Object.assign(t.style, { left: cx + "px", top: iy + "px", width: w + "px", height: ih + "px" });
          layer.appendChild(t); cx += w + cg;
        }
        let ry = iy;
        for (const h of rows.slice(0, -1)) {
          ry += h + rg / 2;
          const t = document.createElement("div"); t.className = "xr-row";
          Object.assign(t.style, { left: ix + "px", top: ry + "px", width: iw + "px" });
          layer.appendChild(t); ry += rg / 2;
        }
      }
      const note = layoutNote(k, cs);
      tag(x, y, r.width, r.height, note ? `${name} · ${note}` : name, k, (t) => {
        layer.querySelectorAll(".sel").forEach((s) => s.classList.remove("sel"));
        t.classList.add("sel"); box.classList.add("sel");
        picked = el;
        describe(el, name, cs, r);
      });
    }
    panel.querySelectorAll("button[data-k]").forEach((b) => { b.querySelector("small").textContent = count[b.dataset.k]; });
  }

  const schedule = () => { if (on && !raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); };

  function toggle(force) {
    on = force ?? !on;
    if (on) {
      layer = document.createElement("div"); layer.id = "xr-layer";
      panel = document.createElement("div"); panel.id = "xr-panel";
      panel.innerHTML = `<div class="xr-chips"><b>X-ray</b>` +
        Object.entries(TYPES).map(([k, [lab, bg]]) =>
          `<button data-k="${k}" aria-pressed="${show[k]}"><i style="background:${bg}"></i>${lab} <small>0</small></button>`).join("") +
        `<small>Click a label for details</small><span class="xr-win"><button data-act="min" title="Minimise: keep the labels, hide this panel" aria-label="Minimise panel">–</button><button data-act="off" title="Turn the X-ray off (G)" aria-label="Turn X-ray off">×</button></span></div><div id="xr-info">Click any label on the page to see what it is.</div>`;
      info = panel.querySelector("#xr-info");
      panel.addEventListener("click", (e) => {
        const act = e.target.closest("button[data-act]")?.dataset.act;
        if (act === "min") return minimise(true);
        if (act === "off") return toggle(false);
        const b = e.target.closest("button[data-k]");
        if (!b) return;
        show[b.dataset.k] = !show[b.dataset.k];
        b.setAttribute("aria-pressed", show[b.dataset.k]);
        draw();
      });
      mini = false;
      panel.hidden = mini;
      document.body.append(layer, panel);
      draw();
      timer = setInterval(draw, 900);         // pages, cards and messages change as the app runs
    } else {
      clearInterval(timer);
      layer?.remove(); panel?.remove();
      layer = panel = info = picked = null;
    }
    paintFab();
  }

  function minimise(m) {
    mini = m;
    if (panel) panel.hidden = mini;
    paintFab();
  }

  function paintFab() {
    if (!fab) return;
    fab.classList.toggle("on", on);
    fab.title = !on ? "X-ray: show how this page is built (G)" : mini ? "Open the X-ray panel" : "Minimise the X-ray panel";
    fab.setAttribute("aria-pressed", on);
  }

  // the floating button: always there, so the X-ray works on a touch screen too
  function addFab() {
    fab = document.createElement("button");
    fab.id = "xr-fab";
    fab.type = "button";
    fab.setAttribute("aria-label", "X-ray view of the page layout");
    fab.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3" stroke-dasharray="3.5 2.5"/><path d="M3 9.5h18M10 9.5V21"/></svg>';
    fab.addEventListener("click", () => {
      if (!on) { mini = false; toggle(true); }
      else minimise(!mini);
    });
    document.body.appendChild(fab);
    paintFab();
  }
  if (document.body) addFab(); else addEventListener("DOMContentLoaded", addFab);

  addEventListener("keydown", (e) => {
    const typing = e.target.closest?.("input, textarea, select, [contenteditable='true']");
    if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "g" || e.key === "G") toggle();
    else if (e.key === "Escape" && on) toggle(false);
  });
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", schedule);
  addEventListener("hashchange", () => setTimeout(draw, 400));
})();
