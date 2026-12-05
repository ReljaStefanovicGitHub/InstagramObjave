/* Studio objave – full editor */
const DEF = {
  name:"IGOR VIDA", sub:"Personalni treninzi u Bačkoj Topoli", handle:"@10vidai",
  title:"Treniraj kao profesionalac",
  cred:"Diplomirani fudbalski trener sa UEFA licencom\nIskustvo u Superligi Srbije",
  items:"Razvoj tehničkih elemenata\nRazvoj motoričkih sposobnosti\nPrevencija od povreda",
  btn:"ZAKAŽI TRENING",
  when:"Termini od sredine decembra  •  Zimski period (Decembar – Februar)",
  f1:"Bačka Topola", f2:"Za decu i mlade sportiste", f3:"Tehnika, snaga, prevencija",
  acc:"#1f6fe5", bg:"#050a16", bgLight:"#0c1a36", txt:"#ffffff", btnTxt:"#ffffff", nameColor:"#ffffff",
  bgMode:"radial", gradX:50, gradY:40, vignette:.3,
  nameSize:44, subSize:21, handleSize:21, tsize:80, credSize:22, itemSize:23, btnSize:34, whenSize:20, footSize:18,
  nameTrack:2, titleTrack:0, titleLh:1, credLh:1.55, itemLh:1.8, titleWeight:700,
  titleFont:"Oswald", titleUpper:1, mainAlign:"center", titleShadow:1, bodyShadow:1,
  topY:64, topPad:70, mainX:540, mainW:560, tpos:290, ctaBot:170, footBot:58,
  showBar:1, showItems:1, showFoot:1, showWhen:1, showName:1, showSub:1, showHandle:1, showTitle:1, showCred:1,
  showLeft:1, showRight:1, showShade:1, showIcons:1, showLogo:0,
  parts:null,
  barW:60, barH:4, barGap:26, boxPadY:22, boxPadX:34, boxRad:8, boxBg:.72, boxBorder:.12,
  btnPadY:22, btnPadX:56, btnRad:6, btnBorderW:0,
  footLine:.22, footOp:.85, shadeTop:.85, shadeBot:.95,
  wrapW:540, fadeL:30, fadeLEnd:88, fadeR:30, fadeREnd:88,
  lx:-330, ly:0, lh:1350, lGray:.15, lCon:1.05, lBright:1, lOp:1, lFlip:0, lFocusX:50,
  rx:-520, ry:-40, rh:1700, rGray:.15, rCon:1.05, rBright:1, rOp:1, rFlip:0, rFocusX:50,
  bulletChar:"–", logoX:80, logoY:80, logoW:120, logoOp:1,
  exportScale:1, exportJpgQ:.92, snapOn:1, previewZoom:0, whenGap:10,
  elements:[]
};

const EL_LABELS = { text:"Tekst", line:"Linija", rect:"Pravougaonik", square:"Kvadrat", circle:"Krug" };

const STORE = "igorPostStudio";
const IMG_L = "igorImgL", IMG_R = "igorImgR", IMG_LOGO = "igorImgLogo";
const PRESETS = "igorPresets";
const PROJECTS = "igorProjects";
const PROJ_ACTIVE = "igorProjectActive";

const SHOW_KEYS = {
  "wrap-l":"showLeft", "wrap-r":"showRight", shade:"showShade", "logo-img":"showLogo"
};

const PICK_SECTION = {
  "wrap-l":"sec-images", "wrap-r":"sec-images", shade:"sec-bg", "logo-img":"sec-logo"
};
(window.PART_LAYERS || []).forEach(p => { PICK_SECTION[p.id] = p.section; });

let S, imgL, imgR, imgLogo, hist, selected = "document", selectedElIdx = -1;
hist = { stack:[], idx:-1, lock:false };
let viewPanX = 0, viewPanY = 0, viewPanOn = false, vPanSx, vPanSy, vPanOx, vPanOy;
let transformMode = "move";
let interactionActive = false;
let dragQueued = false;
let dragAcc = { dx:0, dy:0 };
let overlayRaf = 0;

const POST_CX = 540;
const POST_CY = 675;
const SNAP_GUIDE_PX = 10;
const SNAP_GUIDE_HINT = 28;

const TF_DEF = { rot:0, sx:1, sy:1, skewX:0, skewY:0 };
const DIST_DEF = { tl:{ dx:0, dy:0 }, tr:{ dx:0, dy:0 }, br:{ dx:0, dy:0 }, bl:{ dx:0, dy:0 } };

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>]/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;" }[c]));
const clamp = (v,a,b) => Math.max(a, Math.min(b, v));

function hexA(h,a){ const n=parseInt(h.slice(1),16); return `rgba(${n>>16},${n>>8&255},${n&255},${a})`; }
function mix(h,t){ const n=parseInt(h.slice(1),16); return `rgb(${[n>>16,n>>8&255,n&255].map(v=>Math.round(v+(255-v)*t)).join(",")})`; }

function normalizeElements(o){
  if(!o.elements){
    o.elements = (o.extras || []).map(e => ({ kind:"text", visible:1, ...e }));
    delete o.extras;
  }
  if(!Array.isArray(o.elements)) o.elements = [];
  o.elements.forEach(e => {
    if(!e.kind) e.kind = "text";
    if(e.visible == null) e.visible = 1;
  });
  ensureParts(o);
  if(S.parts) Object.values(S.parts).forEach(ensureTf);
  o.elements.forEach(ensureTf);
  ensureLogoTf(o);
  migratePartIndependence(o);
  return o;
}

function migratePartIndependence(st){
  if(!st.parts) return;
  if(st.parts?.btn && st.parts?.when){
    const estH = (st.btnPadY || 22) * 2 + Math.round((st.btnSize || 34) * 1.12);
    const visualGap = st.parts.when.y - st.parts.btn.y - estH;
    if(st.whenGap == null || st.whenGap > 60 || st.whenGap < 0){
      st.whenGap = visualGap >= 4 && visualGap <= 48 ? Math.round(visualGap) : 10;
    }
  } else if(st.whenGap == null) st.whenGap = 10;
  ["title","cred","items"].forEach(k => {
    const p = st.parts[k];
    if(!p) return;
    if(p.align == null) p.align = st.mainAlign || "center";
    if(p.w == null) p.w = st.mainW ?? 560;
    if(k === "title" && p.y == null) p.y = (st.tpos ?? 290) + (st.barGap || 26) + (st.barH || 4) + 14;
    if(k === "cred" && p.y == null) p.y = (st.tpos ?? 290) + 130;
    if(k === "items" && p.y == null) p.y = (st.tpos ?? 290) + 210;
    if(p.x == null) p.x = st.mainX ?? 540;
  });
  const bar = st.parts.bar;
  if(bar){
    if(bar.y == null) bar.y = st.tpos ?? 290;
    if(bar.x == null) bar.x = st.mainX ?? 540;
    if(bar.w == null) bar.w = st.mainW ?? 560;
    if(bar.align == null) bar.align = st.mainAlign || "center";
  }
}

function ensureTf(o){
  if(!o || typeof o !== "object") return;
  if(!o.tf) o.tf = { ...TF_DEF };
  else o.tf = { ...TF_DEF, ...o.tf };
  if(!o.distort) o.distort = JSON.parse(JSON.stringify(DIST_DEF));
}

function ensureLogoTf(st = S){
  if(!st.logoTf) st.logoTf = { ...TF_DEF };
  else st.logoTf = { ...TF_DEF, ...st.logoTf };
  if(!st.logoDistort) st.logoDistort = JSON.parse(JSON.stringify(DIST_DEF));
}

function userTransformCss(tf, distort){
  const t = tf || TF_DEF;
  const d = distort || DIST_DEF;
  const rx = clamp((d.bl.dy - d.tl.dy) * 0.12, -40, 40);
  const ry = clamp((d.tr.dx - d.tl.dx) * 0.12, -40, 40);
  const skX = t.skewX + (d.tr.dx - d.tl.dx + d.br.dx - d.bl.dx) * 0.1;
  const skY = t.skewY + (d.bl.dy - d.tl.dy + d.br.dy - d.tr.dy) * 0.1;
  return `perspective(1200px) rotateX(${rx}deg) rotateY(${ry}deg) rotate(${t.rot}deg) scale(${t.sx},${t.sy}) skew(${skX}deg,${skY}deg)`;
}

function isTfIdentity(tf, distort){
  const t = { ...TF_DEF, ...(tf || {}) };
  const d = distort || DIST_DEF;
  const cornersFlat = ["tl","tr","br","bl"].every(k => !d[k]?.dx && !d[k]?.dy);
  return Math.abs(t.rot) < 0.01 && Math.abs(t.sx - 1) < 0.01 && Math.abs(t.sy - 1) < 0.01
    && Math.abs(t.skewX) < 0.01 && Math.abs(t.skewY) < 0.01 && cornersFlat;
}

/** Bez perspective na ravnim delovima — html2canvas inače „utači“ tekst ispod providne kutije. */
function partTransformCss(tf, distort){
  return isTfIdentity(tf, distort) ? "" : userTransformCss(tf, distort);
}

function isTransformableLayer(id){
  return id?.startsWith("part-") || id?.startsWith("el-") || id === "logo-img" || id === "logo-layer";
}

function getTransformTarget(){
  if(selected.startsWith("el-")){
    const i = +selected.split("-")[1];
    const ex = S.elements[i];
    if(!ex || !ex.visible) return null;
    ensureTf(ex);
    return { kind:"el", idx:i, tf:ex.tf, distort:ex.distort, dom:document.querySelector(`[data-pick="${selected}"]`) };
  }
  const pk = partKeyFromId(selected);
  if(pk && S.parts?.[pk]?.v){
    const p = S.parts[pk];
    ensureTf(p);
    return { kind:"part", key:pk, tf:p.tf, distort:p.distort, dom:$(selected) };
  }
  if(selected === "logo-img" || selected === "logo-layer"){
    ensureLogoTf();
    const dom = $("logo-img");
    if(!dom || dom.classList.contains("hidden")) return null;
    return { kind:"logo", tf:S.logoTf, distort:S.logoDistort, dom };
  }
  return null;
}

function applyElStyleParts(dom, el){
  const tf = elTransformStyle(el);
  tf.split(";").forEach(chunk => {
    const i = chunk.indexOf(":");
    if(i < 1) return;
    const prop = chunk.slice(0, i).trim();
    const val = chunk.slice(i + 1).trim();
    if(prop) dom.style[prop] = val;
  });
}

function patchElDom(i){
  const ex = S.elements[i];
  const dom = document.querySelector(`[data-pick="el-${i}"]`);
  if(!dom || !ex) return;
  if(ex.kind === "circle"){
    const d = ex.r * 2;
    dom.style.left = (ex.x - ex.r) + "px";
    dom.style.top = (ex.y - ex.r) + "px";
    dom.style.width = d + "px";
    dom.style.height = d + "px";
  } else {
    dom.style.left = ex.x + "px";
    dom.style.top = ex.y + "px";
  }
  if(ex.kind === "text" || ex.kind === "rect") dom.style.width = ex.w + "px";
  if(ex.kind === "rect") dom.style.height = ex.h + "px";
  if(ex.kind === "square"){
    dom.style.width = ex.size + "px";
    dom.style.height = ex.size + "px";
  }
  if(ex.kind === "line"){
    dom.style.width = ex.len + "px";
    dom.style.height = (ex.thickness || 4) + "px";
  }
  applyElStyleParts(dom, ex);
}

function patchPartDom(pk){
  applyPartPos(`part-${pk}`, S.parts[pk]);
}

function moveSelectionBy(tgt, dx, dy){
  if(!tgt) return;
  if(tgt.kind === "el"){
    dragElementBy(tgt.idx, dx, dy);
  } else if(tgt.kind === "part"){
    dragPart(tgt.key, dx, dy);
  } else if(tgt.kind === "logo"){
    dragLogoBy(dx, dy);
  }
  queueOverlayUpdate();
}

function dragElementBy(i, dx, dy){
  const ex = S.elements[i];
  if(!ex) return;
  ex.x = clamp(ex.x + dx, -240, 1200);
  ex.y = clamp(ex.y + dy, -240, 1500);
  patchElDom(i);
  const dom = document.querySelector(`[data-pick="el-${i}"]`);
  magneticCenterNudge(dom, (fx, fy) => {
    ex.x = clamp(ex.x + fx, -240, 1200);
    ex.y = clamp(ex.y + fy, -240, 1500);
    patchElDom(i);
  });
}

function dragLogoBy(dx, dy){
  S.logoX = clamp(S.logoX + dx, -40, 980);
  S.logoY = clamp(S.logoY + dy, -40, 1280);
  const logo = $("logo-img");
  if(logo){
    logo.style.left = S.logoX + "px";
    logo.style.top = S.logoY + "px";
  }
  magneticCenterNudge(logo, (fx, fy) => {
    S.logoX = clamp(S.logoX + fx, -40, 980);
    S.logoY = clamp(S.logoY + fy, -40, 1280);
    logo.style.left = S.logoX + "px";
    logo.style.top = S.logoY + "px";
  });
}

function syncPartLayoutFromBox(pk){
  const p = S.parts?.[pk];
  if(!p) return;
  if(pk === "bar"){
    S.tpos = p.y ?? S.tpos;
    S.mainX = p.x ?? S.mainX;
    if(p.w != null) S.mainW = p.w;
  }
  if(pk === "name"){ S.topY = p.y; S.topPad = p.x; }
  if(pk === "sub" || pk === "handle") syncLayoutFromPartPos(pk);
}

function syncLayoutFromPartPos(pk){
  if(pk === "sub") S.topPad = S.parts.sub?.x ?? S.topPad;
  if(pk === "handle") S.topPad = 1080 - (S.parts.handle?.x ?? 1080 - S.topPad);
}

function frameResizeMoveMode(tgt, handle, b0, pt){
  if(!tgt || !b0) return;
  const cx = b0.x + b0.w / 2;
  const cy = b0.y + b0.h / 2;
  const right = b0.x + b0.w;
  const bottom = b0.y + b0.h;
  let x = b0.x, y = b0.y, w = b0.w, h = b0.h;

  if(handle === "e" || handle === "ne" || handle === "se") w = clamp(pt.x - b0.x, 24, 1080);
  if(handle === "w" || handle === "nw" || handle === "sw"){ w = clamp(right - pt.x, 24, 1080); x = right - w; }
  if(handle === "s" || handle === "se" || handle === "sw") h = clamp(pt.y - b0.y, 16, 1350);
  if(handle === "n" || handle === "ne" || handle === "nw"){ h = clamp(bottom - pt.y, 16, 1350); y = bottom - h; }

  if(tgt.kind === "el"){
    const ex = S.elements[tgt.idx];
    if(!ex) return;
    if(ex.kind === "text"){
      if(handle === "e" || handle === "w"){
        ex.x = snap(x);
        ex.w = snap(w);
      } else if(handle === "n" || handle === "s"){
        const ratio = clamp(h / Math.max(b0.h, 1), 0.35, 3);
        ex.size = snap(clamp(Math.round((ex.size || 32) * ratio), 10, 160));
      }
    } else if(ex.kind === "rect"){
      ex.x = snap(x); ex.y = snap(y); ex.w = snap(w); ex.h = snap(h);
    } else if(ex.kind === "square"){
      const side = snap(clamp(Math.max(w, h), 20, 900));
      if(handle === "w" || handle === "nw" || handle === "sw") ex.x = snap(right - side);
      else ex.x = snap(b0.x);
      if(handle === "n" || handle === "nw" || handle === "ne") ex.y = snap(bottom - side);
      else if(handle === "s" || handle === "sw" || handle === "se") ex.y = snap(b0.y);
      else ex.y = snap(b0.y);
      ex.size = side;
    } else if(ex.kind === "line"){
      const len = snap(clamp(w, 20, 1080));
      if(handle === "w" || handle === "nw" || handle === "sw") ex.x = snap(right - len);
      ex.len = len;
    } else if(ex.kind === "circle"){
      const nr = snap(clamp(Math.max(w, h) / 2, 8, 450));
      ex.r = nr;
      ex.x = snap(cx);
      ex.y = snap(cy);
    }
    patchElDom(tgt.idx);
  } else if(tgt.kind === "part"){
    const p = S.parts[tgt.key];
    if(!p) return;
    if(p.anchor === "center"){
      if(handle === "e" || handle === "w") w = clamp(handle === "e" ? 2 * (pt.x - cx) : 2 * (cx - pt.x), 80, 1000);
      p.w = snap(w);
      p.x = snap(cx);
    } else if(p.anchor === "right"){
      p.w = snap(w);
      p.x = snap(x + w);
    } else {
      p.x = snap(x);
      p.w = snap(w);
    }
    if(handle === "n" || handle === "s" || handle.includes("n") || handle.includes("s")){
      p.y = snap(y);
    }
    patchPartDom(tgt.key);
    syncPartLayoutFromBox(tgt.key);
  } else if(tgt.kind === "logo"){
    S.logoX = snap(x);
    S.logoY = snap(y);
    S.logoW = snap(clamp(w, 32, 600));
    const logo = $("logo-img");
    if(logo){
      logo.style.left = S.logoX + "px";
      logo.style.top = S.logoY + "px";
      logo.style.width = S.logoW + "px";
    }
  }
  queueOverlayUpdate();
}

function patchTargetTf(tgt){
  if(!tgt) return;
  if(tgt.kind === "el") patchElDom(tgt.idx);
  else if(tgt.kind === "part") patchPartDom(tgt.key);
  else if(tgt.kind === "logo"){
    const logo = $("logo-img");
    if(logo) logo.style.transform = userTransformCss(S.logoTf, S.logoDistort);
  }
}

function ensureParts(S){
  if(S.parts && S.parts.name) return;
  const pad = S.topPad ?? 70, ty = S.topY ?? 64, cx = S.mainX ?? 540, mw = S.mainW ?? 560, tp = S.tpos ?? 290;
  const cta = S.ctaBot ?? 170, fb = S.footBot ?? 58, ns = S.nameSize ?? 44;
  const barAlign = S.mainAlign || "center";
  S.parts = {
    name:{ x:pad, y:ty, v:S.showName ?? 1 },
    sub:{ x:pad, y:ty + ns + 10, v:S.showSub ?? 1 },
    handle:{ x:1080 - pad, y:ty + 8, v:S.showHandle ?? 1, anchor:"right" },
    bar:{ x:cx, y:tp, w:mw, v:S.showBar ?? 1, align:barAlign },
    title:{ x:cx, y:tp + (S.barGap||26) + (S.barH||4) + 14, w:mw, v:S.showTitle ?? 1, align:"center" },
    cred:{ x:cx, y:tp + 130, w:mw, v:S.showCred ?? 1, align:"center" },
    items:{ x:cx, y:tp + 210, w:mw, v:S.showItems ?? 1, align:"center" },
    btn:{ x:540, y:1350 - cta - 72, v:1, anchor:"center" },
    when:{ x:540, y:1350 - cta - 28, v:S.showWhen ?? 1, anchor:"center" },
    foot1:{ x:pad, y:1350 - fb - 8, v:S.showFoot ?? 1 },
    foot2:{ x:380, y:1350 - fb - 8, v:S.showFoot ?? 1 },
    foot3:{ x:700, y:1350 - fb - 8, v:S.showFoot ?? 1 }
  };
}

function partKeyFromId(id){ return id?.startsWith("part-") ? id.slice(5) : null; }

function applyPartPos(domId, p){
  const el = $(domId);
  if(!el || !p){ return; }
  if(!p.v){ el.classList.add("hidden"); return; }
  el.classList.remove("hidden");
  el.style.top = p.y + "px";
  el.style.width = p.w ? p.w + "px" : "auto";
  el.style.textAlign = p.align || "left";
  ensureTf(p);
  const ut = partTransformCss(p.tf, p.distort);
  if(p.anchor === "right"){
    el.classList.remove("part-anchor-center");
    el.style.left = "auto";
    el.style.right = Math.max(0, 1080 - p.x) + "px";
    el.style.transform = ut;
  } else if(p.anchor === "center"){
    el.classList.add("part-anchor-center");
    el.style.left = p.x + "px";
    el.style.right = "auto";
    el.style.width = p.w ? p.w + "px" : "max-content";
    el.style.maxWidth = p.w ? "none" : "calc(100% - 40px)";
    el.style.transform = `translateX(-50%) ${ut}`;
  } else {
    el.classList.remove("part-anchor-center");
    el.style.left = p.x + "px";
    el.style.right = "auto";
    el.style.transform = ut;
  }
  el.style.transformOrigin = "50% 50%";
  el.style.opacity = "1";
}

function btnPartHeight(){
  const dom = $("part-btn");
  if(dom && dom.offsetHeight > 4) return dom.offsetHeight;
  return (S.btnPadY || 22) * 2 + Math.round((S.btnSize || 34) * 1.12);
}

/** Tekst ispod dugmeta — razmak od DONJE ivice dugmeta, ne od vrha. */
function layoutWhenUnderBtn(){
  const b = S.parts?.btn;
  const w = S.parts?.when;
  if(!b || !w || !w.v) return;
  const gap = S.whenGap ?? 10;
  w.y = Math.round(b.y + btnPartHeight() + gap);
  w.x = b.x;
  applyPartPos("part-when", w);
}

function readWhenGapFromY(){
  const b = S.parts?.btn;
  const w = S.parts?.when;
  if(!b || !w) return;
  S.whenGap = Math.max(0, Math.min(120, Math.round(w.y - b.y - btnPartHeight())));
  const bWhen = document.querySelector(`[data-v="whenGap"]`);
  if(bWhen) bWhen.textContent = S.whenGap;
  const inp = document.querySelector(`[data-k="whenGap"]`);
  if(inp) inp.value = S.whenGap;
}

function transformForExport(inlineTransform){
  if(!inlineTransform) return "";
  const keepCenter = /translateX\(-50%\)/.test(inlineTransform);
  if(!/perspective|skew|rotateX|rotateY/i.test(inlineTransform)) return inlineTransform;
  return keepCenter ? "translateX(-50%)" : "none";
}

function syncShowFromParts(){
  if(!S.parts) return;
  S.showBar = S.parts.bar?.v ?? 1;
  S.showItems = S.parts.items?.v ?? 1;
  S.showWhen = S.parts.when?.v ?? 1;
  S.showName = S.parts.name?.v ?? 1;
  S.showSub = S.parts.sub?.v ?? 1;
  S.showHandle = S.parts.handle?.v ?? 1;
  S.showTitle = S.parts.title?.v ?? 1;
  S.showCred = S.parts.cred?.v ?? 1;
  S.showFoot = (S.parts.foot1?.v || S.parts.foot2?.v || S.parts.foot3?.v) ? 1 : 0;
}

function syncLayoutToParts(k){
  if(!S.parts) return;
  const p = S.parts;
  if(k === "topY"){ p.name.y = S.topY; p.sub.y = S.topY + S.nameSize + 10; p.handle.y = S.topY + 8; }
  if(k === "topPad"){ p.name.x = S.topPad; p.sub.x = S.topPad; p.handle.x = 1080 - S.topPad; p.foot1.x = S.topPad; }
  if(k === "mainX" && p.bar) p.bar.x = S.mainX;
  if(k === "mainW" && p.bar) p.bar.w = S.mainW;
  if(k === "tpos" && p.bar) p.bar.y = S.tpos;
  if(k === "mainAlign" && p.bar) p.bar.align = S.mainAlign;
  if(k === "ctaBot") p.btn.y = 1350 - S.ctaBot - 72;
  if(k === "footBot"){ ["foot1","foot2","foot3"].forEach(x => { if(p[x]) p[x].y = 1350 - S.footBot - 8; }); }
}

function deleteSelected(){
  if(selected.startsWith("el-")){
    S.elements.splice(selectedElIdx, 1);
    selectedElIdx = -1;
    selected = "document";
  } else {
    const pk = partKeyFromId(selected);
    if(pk && S.parts?.[pk]){ S.parts[pk].v = 0; syncShowFromParts(); }
    else if(SHOW_KEYS[selected]) S[SHOW_KEYS[selected]] = 0;
    selected = "document";
    selectedElIdx = -1;
  }
  syncAll();
  render();
  scheduleSave();
}

function loadState(){
  try{
    const raw = localStorage.getItem(STORE) || localStorage.getItem("igorPostPro") || localStorage.getItem("igorPost");
    const o = normalizeElements(raw ? JSON.parse(raw) : {});
    return { ...DEF, ...o };
  }catch{ return { ...DEF, elements:[] }; }
}

function initImages(){
  imgL = localStorage.getItem(IMG_L) || (typeof DEF_L !== "undefined" ? DEF_L : "");
  imgR = localStorage.getItem(IMG_R) || (typeof DEF_R !== "undefined" ? DEF_R : "");
  imgLogo = localStorage.getItem(IMG_LOGO) || "";
}

function snap(v){
  if(interactionActive || !S.snapOn) return v;
  return Math.round(v / 10) * 10;
}

function snapFinalize(v){
  if(!S.snapOn) return v;
  return Math.round(v / 10) * 10;
}

function setSnapGuideLines(showV, showH, hintV, hintH){
  const g = $("snapGuides");
  if(!g || !$("guidesToggle")?.checked) return;
  g.classList.add("on");
  g.classList.toggle("show-v", !!showV);
  g.classList.toggle("show-h", !!showH);
  g.classList.toggle("hint-v", !!hintV);
  g.classList.toggle("hint-h", !!hintH);
}

function domCenterInPost(dom){
  if(!dom) return null;
  const m = measureDomBox(dom);
  if(!m) return null;
  return { cx:m.x + m.w / 2, cy:m.y + m.h / 2 };
}

/** Vodiči = stvarni centar elementa na platnu vs centar objave (540×675). */
function syncGuidesFromDom(dom){
  const g = $("snapGuides");
  if(!g || !$("guidesToggle")?.checked){
    g?.classList.remove("center-match");
    return;
  }
  if(!dom){
    g.classList.remove("center-match");
    return;
  }
  const c = domCenterInPost(dom);
  if(!c){
    g.classList.remove("center-match");
    return;
  }
  const dcx = Math.abs(c.cx - POST_CX);
  const dcy = Math.abs(c.cy - POST_CY);
  const showV = dcx <= SNAP_GUIDE_PX;
  const showH = dcy <= SNAP_GUIDE_PX;
  const hintV = !showV && dcx <= SNAP_GUIDE_HINT;
  const hintH = !showH && dcy <= SNAP_GUIDE_HINT;
  setSnapGuideLines(showV, showH, hintV, hintH);
  g.classList.toggle("center-match", showV && showH);
}

function magneticCenterNudge(dom, applyFix){
  if(!dom || !$("guidesToggle")?.checked) return;
  const c = domCenterInPost(dom);
  if(!c) return;
  let fixX = 0;
  let fixY = 0;
  if(Math.abs(c.cx - POST_CX) <= SNAP_GUIDE_PX) fixX = POST_CX - c.cx;
  if(Math.abs(c.cy - POST_CY) <= SNAP_GUIDE_PX) fixY = POST_CY - c.cy;
  if(fixX || fixY) applyFix(fixX, fixY);
  syncGuidesFromDom(dom);
}

function clearSnapGuides(){
  const g = $("snapGuides");
  if(!g) return;
  g.classList.remove("on", "show-v", "show-h", "hint-v", "hint-h", "interact", "center-match");
}

function queueOverlayUpdate(){
  if(overlayRaf) return;
  overlayRaf = requestAnimationFrame(() => {
    overlayRaf = 0;
    updateTransformOverlay(true);
  });
}

function beginInteraction(){
  interactionActive = true;
  const g = $("snapGuides");
  if(g && $("guidesToggle")?.checked){
    g.classList.add("on", "interact");
  }
}

function endInteraction(){
  interactionActive = false;
  dragAcc.dx = dragAcc.dy = 0;
  dragQueued = false;
  clearSnapGuides();
}

function snapshot(){ return JSON.stringify({ S: JSON.parse(JSON.stringify(S)), imgL, imgR, imgLogo }); }

function pushHist(){
  if(hist.lock) return;
  const s = snapshot();
  if(hist.idx >= 0 && hist.stack[hist.idx] === s) return;
  hist.stack = hist.stack.slice(0, hist.idx + 1);
  hist.stack.push(s);
  if(hist.stack.length > 80) hist.stack.shift();
  hist.idx = hist.stack.length - 1;
  $("btnUndo").disabled = hist.idx <= 0;
  $("btnRedo").disabled = hist.idx >= hist.stack.length - 1;
}

function restoreHist(i){
  const o = JSON.parse(hist.stack[i]);
  hist.lock = true;
  S = normalizeElements({ ...DEF, ...o.S });
  imgL = o.imgL; imgR = o.imgR; imgLogo = o.imgLogo || "";
  syncAll(); render(); hist.lock = false;
}

function undo(){ if(hist.idx > 0){ hist.idx--; restoreHist(hist.idx); } }
function redo(){ if(hist.idx < hist.stack.length - 1){ hist.idx++; restoreHist(hist.idx); } }

let saveT;
function scheduleSave(){
  $("saveDot").className = "save-dot pending";
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    localStorage.setItem(STORE, JSON.stringify(S));
    saveCurrentProject();
    pushHist();
    $("saveDot").className = "save-dot saved";
  }, 300);
}

function postBg(){
  if(S.bgMode === "solid") return S.bg;
  if(S.bgMode === "linear") return `linear-gradient(180deg, ${mix(S.bgLight,.05)} 0%, ${S.bg} 70%)`;
  return `radial-gradient(ellipse at ${S.gradX}% ${S.gradY}%, ${mix(S.bg,.08)} 0%, ${S.bg} 70%)`;
}

function render(){
  ["name","sub","handle","title","cred","btn","when","f1","f2","f3"].forEach(k => { const el=$(`o-${k}`); if(el) el.textContent = S[k]; });
  const bullet = S.bulletChar || "–";
  $("o-items").innerHTML = S.items.split("\n").filter(x=>x.trim()).map(x=>`<div><span>${esc(bullet)} </span>${esc(x)}</div>`).join("");

  const post = $("post");
  post.style.setProperty("--acc", S.acc);
  post.style.setProperty("--acc2", mix(S.acc, .25));
  post.style.setProperty("--bg", S.bg);
  post.style.setProperty("--txt", S.txt);
  post.style.setProperty("--btnTxt", S.btnTxt);
  post.style.setProperty("--mainAlign", S.mainAlign);
  post.style.setProperty("--titleFf", S.titleFont === "Inter" ? "Inter" : "Oswald");
  post.style.setProperty("--titleCase", S.titleUpper ? "uppercase" : "none");
  post.style.setProperty("--titleLh", S.titleLh);
  post.style.setProperty("--titleShadow", S.titleShadow ? "0 4px 30px rgba(0,0,0,.6)" : "none");
  post.style.setProperty("--bodyShadow", S.bodyShadow ? "0 2px 12px rgba(0,0,0,.8)" : "none");
  post.style.setProperty("--boxRad", S.boxRad + "px");
  post.style.setProperty("--boxBorder", S.boxBorder);
  post.style.setProperty("--footLine", S.footLine);
  post.style.setProperty("--fadeL", S.fadeL);
  post.style.setProperty("--fadeLEnd", S.fadeLEnd);
  post.style.setProperty("--fadeR", S.fadeR);
  post.style.setProperty("--fadeREnd", S.fadeREnd);
  post.style.setProperty("--bgA", hexA(S.bg, S.shadeTop));
  post.style.setProperty("--bgB", hexA(S.bg, S.shadeBot));
  post.style.setProperty("--vig", S.vignette);
  post.style.background = postBg();
  post.style.setProperty("--postBg", postBg());

  $("o-name").style.cssText = `font-size:${S.nameSize}px;font-weight:800;letter-spacing:${S.nameTrack}px;color:${S.nameColor || S.txt}`;
  $("o-sub").style.cssText = `font-size:${S.subSize}px;opacity:.9;color:${S.txt}`;
  $("o-handle").style.cssText = `font-size:${S.handleSize}px;opacity:.8;color:${S.txt}`;

  ensureParts(S);
  syncShowFromParts();
  (window.PART_LAYERS || []).forEach(pl => applyPartPos(pl.id, S.parts[pl.key]));
  layoutWhenUnderBtn();

  const bar = $("o-bar");
  bar.style.width = S.barW + "px";
  bar.style.height = S.barH + "px";
  bar.style.margin = S.parts.bar?.align === "center" ? "0 auto" : S.parts.bar?.align === "right" ? "0 0 0 auto" : "0";

  const h1 = $("o-title");
  h1.style.fontSize = S.tsize + "px";
  h1.style.letterSpacing = S.titleTrack + "px";
  h1.style.fontWeight = S.titleWeight;

  $("o-cred").style.fontSize = S.credSize + "px";
  $("o-cred").style.lineHeight = S.credLh;

  const itemsEl = $("o-items");
  itemsEl.style.fontSize = S.itemSize + "px";
  itemsEl.style.lineHeight = S.itemLh;
  const itemTxt = "#ffffff";
  itemsEl.style.color = itemTxt;
  itemsEl.style.opacity = "1";
  itemsEl.style.fontWeight = "500";
  itemsEl.style.isolation = "isolate";
  itemsEl.style.position = "relative";
  itemsEl.style.zIndex = "1";
  itemsEl.style.mixBlendMode = "normal";
  itemsEl.style.webkitFontSmoothing = "antialiased";
  itemsEl.style.textShadow = S.bodyShadow ? "0 1px 3px rgba(0,0,0,.85)" : "none";
  const boxA = Math.min(1, Math.max(S.boxBg ?? 0.72, 0.82));
  itemsEl.style.background = `rgba(8,14,28,${boxA})`;
  itemsEl.style.backgroundClip = "padding-box";
  itemsEl.style.padding = `${S.boxPadY}px ${S.boxPadX}px`;
  itemsEl.style.borderRadius = S.boxRad + "px";
  itemsEl.style.border = `1px solid rgba(255,255,255,${Math.max(S.boxBorder ?? 0.12, 0.18)})`;
  itemsEl.querySelectorAll("div").forEach(row => {
    row.style.color = itemTxt;
    row.style.opacity = "1";
  });
  itemsEl.querySelectorAll("div span").forEach(sp => {
    sp.style.color = S.acc;
    sp.style.opacity = "1";
  });

  const btn = $("o-btn");
  btn.style.fontSize = S.btnSize + "px";
  btn.style.padding = `${S.btnPadY}px ${S.btnPadX}px`;
  btn.style.borderRadius = S.btnRad + "px";
  btn.style.border = S.btnBorderW ? `${S.btnBorderW}px solid ${mix(S.acc,.5)}` : "none";
  btn.style.color = S.btnTxt;
  btn.style.background = S.acc;
  btn.style.opacity = "1";

  const whenEl = $("o-when");
  whenEl.style.fontSize = S.whenSize + "px";
  whenEl.style.color = S.txt;
  whenEl.style.opacity = "1";
  whenEl.style.marginTop = "0";
  whenEl.style.textAlign = "center";
  document.querySelectorAll(".foot-part").forEach(el => { el.style.fontSize = S.footSize + "px"; el.style.opacity = S.footOp; });
  document.querySelectorAll(".foot-part svg").forEach(s => {
    s.style.width = s.style.height = Math.max(16, S.footSize + 2) + "px";
    s.style.display = S.showIcons ? "" : "none";
  });

  $("wrap-l").classList.toggle("hidden", !S.showLeft);
  $("wrap-r").classList.toggle("hidden", !S.showRight);
  $("wrap-l").style.width = $("wrap-r").style.width = S.wrapW + "px";
  $("shade").classList.toggle("hidden", !S.showShade);
  $("vignette").classList.toggle("hidden", S.vignette <= 0);

  const il = $("il"), ir = $("ir");
  il.src = imgL; ir.src = imgR;
  const lFlip = S.lFlip ? "scaleX(-1)" : "";
  const rFlip = S.rFlip ? "scaleX(-1)" : "";
  il.style.cssText = `height:${S.lh}px;top:${S.ly}px;left:${S.lx}px;opacity:${S.lOp};transform:${lFlip};transform-origin:center;filter:grayscale(${S.lGray}) contrast(${S.lCon}) brightness(${S.lBright});object-position:${S.lFocusX}% 30%`;
  ir.style.cssText = `height:${S.rh}px;top:${S.ry}px;right:${S.rx}px;opacity:${S.rOp};transform:${rFlip};transform-origin:center;filter:grayscale(${S.rGray}) contrast(${S.rCon}) brightness(${S.rBright});object-position:${S.rFocusX}% 30%`;

  const logo = $("logo-img");
  logo.classList.toggle("hidden", !S.showLogo || !imgLogo);
  if(imgLogo){
    ensureLogoTf();
    logo.src = imgLogo;
    logo.style.left = S.logoX + "px";
    logo.style.top = S.logoY + "px";
    logo.style.width = S.logoW + "px";
    logo.style.opacity = S.logoOp;
    logo.style.transform = userTransformCss(S.logoTf, S.logoDistort);
    logo.style.transformOrigin = "50% 50%";
  }

  renderElements();
  renderLayerList();
  renderElementEditor();
  renderTransformPanel();
  highlightSelection();
  fitPreview();
  $("zoomLbl").textContent = Math.round(getZoom() * 100) + "%";
}

function elLabel(el, i){
  if(el.kind === "text") return (el.text || "").slice(0, 24) || `Tekst ${i+1}`;
  return EL_LABELS[el.kind] || `Element ${i+1}`;
}

function elTransformStyle(el){
  ensureTf(el);
  const ut = userTransformCss(el.tf, el.distort);
  if(el.kind === "line") return `transform:rotate(${el.rot}deg) ${ut};transform-origin:0 50%`;
  return `transform:${ut};transform-origin:50% 50%`;
}

function renderElements(){
  const host = $("custom-host");
  host.innerHTML = S.elements.map((el, i) => {
    if(!el.visible) return "";
    const pick = `el-${i}`;
    const op = el.op ?? 1;
    const tf = elTransformStyle(el);
    if(el.kind === "text"){
      const ff = el.font === "Oswald" ? "Oswald" : "Inter";
      return `<div class="custom-layer layer-hit" data-pick="${pick}" style="left:${el.x}px;top:${el.y}px;width:${el.w}px;text-align:${el.align};font-size:${el.size}px;color:${el.color||S.txt};opacity:${op};font-family:${ff},sans-serif;font-weight:${el.weight||600};text-transform:${el.upper?"uppercase":"none"};text-shadow:${el.shadow?"0 2px 14px rgba(0,0,0,.85)":"none"};${tf}">${esc(el.text||"")}</div>`;
    }
    if(el.kind === "line"){
      return `<div class="shape-layer shape-line layer-hit" data-pick="${pick}" style="left:${el.x}px;top:${el.y}px;width:${el.len}px;height:${el.thickness}px;background:${el.color};opacity:${op};${tf}"></div>`;
    }
    if(el.kind === "rect"){
      const bg = (el.fillOp ?? 0) > 0 ? hexA(el.fill, el.fillOp) : "transparent";
      return `<div class="shape-layer layer-hit" data-pick="${pick}" style="left:${el.x}px;top:${el.y}px;width:${el.w}px;height:${el.h}px;background:${bg};border:${el.strokeW}px solid ${el.stroke};border-radius:${el.radius}px;opacity:${op};${tf}"></div>`;
    }
    if(el.kind === "square"){
      const bg = (el.fillOp ?? 0) > 0 ? hexA(el.fill, el.fillOp) : "transparent";
      return `<div class="shape-layer layer-hit" data-pick="${pick}" style="left:${el.x}px;top:${el.y}px;width:${el.size}px;height:${el.size}px;background:${bg};border:${el.strokeW}px solid ${el.stroke};border-radius:${el.radius}px;opacity:${op};${tf}"></div>`;
    }
    if(el.kind === "circle"){
      const d = el.r * 2;
      const bg = (el.fillOp ?? 0) > 0 ? hexA(el.fill, el.fillOp) : "transparent";
      return `<div class="shape-layer layer-hit" data-pick="${pick}" style="left:${el.x - el.r}px;top:${el.y - el.r}px;width:${d}px;height:${d}px;border-radius:50%;background:${bg};border:${el.strokeW}px solid ${el.stroke};opacity:${op};${tf}"></div>`;
    }
    return "";
  }).join("");
  bindPickers();
}

function renderLayerList(){
  const list = $("layerList");
  const items = [...LAYER_TREE];
  (window.PART_LAYERS || []).forEach(pl => items.push({ id:pl.id, label:pl.label, section:pl.section, partKey:pl.key }));
  S.elements.forEach((el, i) => items.push({ id:`el-${i}`, label: elLabel(el, i), section:"sec-extras", elIdx:i }));
  list.innerHTML = items.map(it => {
    const sk = SHOW_KEYS[it.id];
    let vis = 1;
    if(it.partKey) vis = S.parts?.[it.partKey]?.v ?? 1;
    else if(it.elIdx != null) vis = S.elements[it.elIdx]?.visible ?? 1;
    else if(sk) vis = S[sk];
    const on = selected === it.id ? " on" : "";
    const eye = sk ? `data-vis="${sk}"` : it.partKey ? `data-part-vis="${it.partKey}"` : (it.elIdx != null ? `data-el-vis="${it.elIdx}"` : "");
    return `<button type="button" class="layer-item${on}" data-layer="${it.id}"><span>${esc(it.label)}</span>${eye ? `<span class="eye" ${eye}>${vis?'👁':'—'}</span>` : ""}</button>`;
  }).join("");
  list.querySelectorAll(".layer-item").forEach(b => b.onclick = e => {
    if(e.target.closest(".eye")) return;
    selectLayer(b.dataset.layer);
  });
  list.querySelectorAll(".eye").forEach(e => e.onclick = ev => {
    ev.stopPropagation();
    if(e.target.dataset.vis != null){
      S[e.target.dataset.vis] = S[e.target.dataset.vis] ? 0 : 1;
    } else if(e.target.dataset.partVis != null){
      const k = e.target.dataset.partVis;
      if(S.parts[k]) S.parts[k].v = S.parts[k].v ? 0 : 1;
      syncShowFromParts();
    } else if(e.target.dataset.elVis != null){
      const ix = +e.target.dataset.elVis;
      if(S.elements[ix]) S.elements[ix].visible = S.elements[ix].visible ? 0 : 1;
    }
    syncAll(); render(); scheduleSave();
  });
}

function selectLayer(id){
  selected = id;
  if(id.startsWith("el-")) selectedElIdx = +id.split("-")[1];
  else selectedElIdx = -1;
  const sec = PICK_SECTION[id] || (id.startsWith("el-") || isTransformableLayer(id) ? "sec-extras" : null);
  if(sec){
    const el = $(sec);
    if(el){ el.open = true; el.scrollIntoView({ behavior:"smooth", block:"nearest" }); }
  }
  const custom = id.startsWith("el-") && S.elements[selectedElIdx] ? elLabel(S.elements[selectedElIdx], selectedElIdx) : null;
  const partLbl = (window.PART_LAYERS || []).find(x => x.id === id)?.label;
  $("selHint").textContent = "Sloj: " + (custom || partLbl || LAYER_TREE.find(x=>x.id===id)?.label || id) + " · Del briše";
  renderLayerList();
  highlightSelection();
  renderElementEditor();
  renderTransformPanel();
}

function highlightSelection(){
  document.querySelectorAll(".layer-hit").forEach(el => {
    el.classList.toggle("outline-mode", $("editMode").checked);
    const pick = el.dataset.pick;
    el.classList.toggle("is-selected", pick === selected || selected === el.id);
  });
  updateTransformOverlay();
}

function measureDomBox(dom){
  if(!dom) return null;
  const post = $("post");
  const z = getZoom();
  const pr = post.getBoundingClientRect();
  const r = dom.getBoundingClientRect();
  return { x:(r.left - pr.left) / z, y:(r.top - pr.top) / z, w:r.width / z, h:r.height / z, cx:(r.left + r.right) / 2, cy:(r.top + r.bottom) / 2 };
}

function updateTransformOverlay(quick){
  const box = $("xfm-box");
  const t = getTransformTarget();
  const editOn = $("editMode").checked && isTransformableLayer(selected);
  if(!box || !t?.dom || !editOn){
    box?.classList.add("hidden");
    box?.setAttribute("aria-hidden", "true");
    return;
  }
  let m;
  if(quick && t.dom){
    const dom = t.dom;
    const z = getZoom();
    m = {
      x: dom.offsetLeft,
      y: dom.offsetTop,
      w: dom.offsetWidth,
      h: dom.offsetHeight
    };
    if(z !== 1 && !interactionActive) m = measureDomBox(dom);
  } else m = measureDomBox(t.dom);
  if(!m || m.w < 2){ box.classList.add("hidden"); return; }
  const isTextBox = (t.kind === "el" && S.elements[t.idx]?.kind === "text")
    || (t.kind === "part" && ["name","sub","title","cred","items","when","handle"].includes(t.key));
  box.classList.remove("hidden", "mode-move", "mode-free", "mode-distort", "text-box");
  if(transformMode === "distort") box.classList.add("mode-distort");
  else if(transformMode === "free") box.classList.add("mode-free");
  else box.classList.add("mode-move");
  if(isTextBox && transformMode === "move") box.classList.add("text-box");
  box.setAttribute("aria-hidden", "false");
  box.style.left = m.x + "px";
  box.style.top = m.y + "px";
  box.style.width = Math.max(8, m.w) + "px";
  box.style.height = Math.max(8, m.h) + "px";
  box.dataset.cx = String(m.x + m.w / 2);
  box.dataset.cy = String(m.y + m.h / 2);
}

function renderTransformPanel(){
  const panel = $("transformPanel");
  if(!panel) return;
  const ok = isTransformableLayer(selected);
  panel.classList.toggle("hidden", !ok);
  if(!ok) return;
  const t = getTransformTarget();
  if(!t?.tf) return;
  $("transformMode").value = transformMode;
  ["tfRot","tfSx","tfSy"].forEach(id => {
    const k = id === "tfRot" ? "rot" : id === "tfSx" ? "sx" : "sy";
    const inp = $(id);
    const lbl = $(id + "Lbl");
    if(inp){ inp.value = t.tf[k]; }
    if(lbl) lbl.textContent = k === "rot" ? Math.round(t.tf[k]) : (+t.tf[k]).toFixed(2).replace(/\.00$/, "");
  });
}

function setupValueEditors(){
  const onClick = e => {
    const b = e.target.closest("b[data-v], b.val-edit[data-for], b[data-tf-k]");
    if(!b || b.querySelector(".val-inp")) return;
    e.preventDefault();
    e.stopPropagation();
    let range = null;
    let step = 1;
    let min = -99999, max = 99999;
    const forId = b.dataset.for;
    const tfK = b.dataset.tfK;
    if(forId) range = $(forId);
    else if(tfK){
      range = { rot:"tfRot", sx:"tfSx", sy:"tfSy" }[tfK] ? $({ rot:"tfRot", sx:"tfSx", sy:"tfSy" }[tfK]) : null;
    } else {
      const key = b.dataset.v;
      range = key ? document.querySelector(`input[data-k="${key}"]`) : null;
      if(!range && key){
        const m = key.match(/^pv(.+)$/);
        if(m){
          const guess = "ex" + m[1];
          range = $(guess);
        }
      }
    }
    const prev = b.textContent.replace(/[^\d.\-]/g, "") || b.textContent;
    if(range){
      min = range.min !== "" ? +range.min : min;
      max = range.max !== "" ? +range.max : max;
      step = range.step ? +range.step : 1;
    }
    const inp = document.createElement("input");
    inp.type = "number";
    inp.className = "val-inp";
    inp.value = prev;
    if(Number.isFinite(min)) inp.min = min;
    if(Number.isFinite(max)) inp.max = max;
    if(step) inp.step = step;
    const finish = commit => {
      if(commit){
        let v = +inp.value;
        if(!Number.isFinite(v)) v = +prev;
        v = clamp(v, min, max);
        if(range){
          range.value = v;
          range.dispatchEvent(new Event("input", { bubbles:true }));
        } else if(tfK){
          const tgt = getTransformTarget();
          if(tgt?.tf){ tgt.tf[tfK] = v; syncTransformSliders(); render(); scheduleSave(); }
        }
        b.textContent = step < 1 ? (+v).toFixed(2).replace(/\.?0+$/, "") : String(Math.round(v));
      } else {
        b.textContent = prev;
      }
      inp.remove();
    };
    b.textContent = "";
    b.appendChild(inp);
    inp.focus();
    inp.select();
    inp.onblur = () => finish(true);
    inp.onkeydown = ev => {
      if(ev.key === "Enter"){ ev.preventDefault(); finish(true); inp.blur(); }
      if(ev.key === "Escape"){ ev.preventDefault(); finish(false); inp.blur(); }
    };
  };
  $("inspectorScroll").addEventListener("click", onClick);
  $("extraEditor").addEventListener("click", onClick);
  $("transformPanel")?.addEventListener("click", onClick);
}

function syncTransformSliders(){
  const t = getTransformTarget();
  if(!t?.tf) return;
  $("tfRot").value = t.tf.rot;
  $("tfSx").value = t.tf.sx;
  $("tfSy").value = t.tf.sy;
  $("tfRotLbl").textContent = Math.round(t.tf.rot);
  $("tfSxLbl").textContent = (+t.tf.sx).toFixed(2);
  $("tfSyLbl").textContent = (+t.tf.sy).toFixed(2);
}

function setupTransformUi(){
  $("transformMode").onchange = e => {
    transformMode = e.target.value;
    updateTransformOverlay();
    highlightSelection();
  };
  const applyTf = () => {
    const tgt = getTransformTarget();
    if(!tgt?.tf) return;
    tgt.tf.rot = +$("tfRot").value;
    tgt.tf.sx = +$("tfSx").value;
    tgt.tf.sy = +$("tfSy").value;
    syncTransformSliders();
    render();
    scheduleSave();
  };
  ["tfRot","tfSx","tfSy"].forEach(id => $(id).addEventListener("input", applyTf));
  $("tfReset").onclick = () => {
    const tgt = getTransformTarget();
    if(!tgt) return;
    tgt.tf = { ...TF_DEF };
    tgt.distort = JSON.parse(JSON.stringify(DIST_DEF));
    renderTransformPanel();
    render();
    scheduleSave();
  };
  setupTransformHandles();
}

function setupTransformHandles(){
  const box = $("xfm-box");
  if(!box) return;
  let drag = null;
  const postPt = e => {
    const z = getZoom();
    const pr = $("post").getBoundingClientRect();
    return { x:(e.clientX - pr.left) / z, y:(e.clientY - pr.top) / z };
  };
  const cornerKey = h => ({ nw:"tl", ne:"tr", se:"br", sw:"bl" }[h]);
  const endDrag = () => {
    if(!drag) return;
    const tgt = drag.tgt;
  const kind = tgt?.kind;
  const pk = tgt?.key;
  const idx = tgt?.idx;
    drag = null;
    box.classList.remove("dragging");
    $("post").classList.remove("edit-drag");
    if(kind === "part" && pk) finalizePartDrag(pk);
    if(kind === "el" && idx != null) finalizeElDrag(idx);
    if(kind === "logo" && S.snapOn){
      S.logoX = snapFinalize(S.logoX);
      S.logoY = snapFinalize(S.logoY);
    }
    endInteraction();
    render();
    scheduleSave();
  };
  box.addEventListener("pointerdown", e => {
    if(e.button !== 0) return;
    const h = e.target.closest(".xfm-h")?.dataset.h;
    const onFrame = e.target.closest(".xfm-frame");
    const tgt = getTransformTarget();
    const m = measureDomBox(tgt?.dom);
    if(!tgt || !m) return;
    e.stopPropagation();
    e.preventDefault();
    box.classList.add("dragging");
    $("post").classList.add("edit-drag");
    if(transformMode === "move"){
      drag = h
        ? { type:"frame", h, tgt, startBounds:{ ...m }, startPt:postPt(e) }
        : onFrame
          ? { type:"move", tgt, sx:e.clientX, sy:e.clientY, z:getZoom() }
          : null;
    } else if(h){
      drag = {
        type:"tf", h, tgt, startPt:postPt(e), startBounds:{ ...m },
        tf0:{ ...tgt.tf },
        d0:JSON.parse(JSON.stringify(tgt.distort)),
        cx:m.x + m.w / 2, cy:m.y + m.h / 2
      };
    }
    if(!drag) return;
    beginInteraction();
    box.setPointerCapture(e.pointerId);
  });
  box.addEventListener("pointermove", e => {
    if(!drag) return;
    e.preventDefault();
    const pt = postPt(e);
    if(drag.type === "move"){
      const dx = (e.clientX - drag.sx) / drag.z;
      const dy = (e.clientY - drag.sy) / drag.z;
      drag.sx = e.clientX;
      drag.sy = e.clientY;
      moveSelectionBy(drag.tgt, dx, dy);
      return;
    }
    if(drag.type === "frame"){
      frameResizeMoveMode(drag.tgt, drag.h, drag.startBounds, pt);
      return;
    }
    const { h, tgt, tf0, d0, cx, cy } = drag;
    if(transformMode === "distort"){
      const ck = cornerKey(h);
      if(ck){
        const sign = { tl:[-1,-1], tr:[1,-1], br:[1,1], bl:[-1,1] }[ck];
        tgt.distort[ck].dx = d0[ck].dx + (pt.x - drag.startPt.x) * sign[0] * 0.6;
        tgt.distort[ck].dy = d0[ck].dy + (pt.y - drag.startPt.y) * sign[1] * 0.6;
      }
    } else if(h === "rot"){
      const a0 = Math.atan2(drag.startPt.y - cy, drag.startPt.x - cx);
      const a1 = Math.atan2(pt.y - cy, pt.x - cx);
      tgt.tf.rot = tf0.rot + (a1 - a0) * 180 / Math.PI;
    } else if(h === "nw" || h === "se" || h === "ne" || h === "sw"){
      const dx = pt.x - cx, dy = pt.y - cy;
      const dx0 = drag.startPt.x - cx, dy0 = drag.startPt.y - cy;
      const sx = Math.max(0.15, Math.abs(dx) / Math.max(8, Math.abs(dx0)));
      const sy = Math.max(0.15, Math.abs(dy) / Math.max(8, Math.abs(dy0)));
      tgt.tf.sx = clamp(tf0.sx * sx, 0.15, 4);
      tgt.tf.sy = clamp(tf0.sy * sy, 0.15, 4);
    } else if(h === "e" || h === "w"){
      const scale = Math.max(0.15, Math.abs(pt.x - cx) / Math.max(8, Math.abs(drag.startPt.x - cx)));
      tgt.tf.sx = clamp(tf0.sx * scale, 0.15, 4);
    } else if(h === "n" || h === "s"){
      const scale = Math.max(0.15, Math.abs(pt.y - cy) / Math.max(8, Math.abs(drag.startPt.y - cy)));
      tgt.tf.sy = clamp(tf0.sy * scale, 0.15, 4);
    }
    syncTransformSliders();
    patchTargetTf(tgt);
    queueOverlayUpdate();
  });
  box.addEventListener("pointerup", endDrag);
  box.addEventListener("pointercancel", endDrag);
}

function bindElEditor(ex, fields){
  const apply = () => {
    fields.forEach(f => {
      const node = $(f.id);
      if(!node || !f.key) return;
      let v = f.num ? +node.value : node.value;
      ex[f.key] = v;
      if(f.lbl){ const b = $(f.lbl); if(b) b.textContent = v; }
    });
    render(); scheduleSave();
  };
  fields.forEach(f => { if(f.id && $(f.id)) $(f.id).addEventListener("input", apply); });
}

function renderElementEditor(){
  const box = $("extraEditor");
  const pk = partKeyFromId(selected);
  if(selectedElIdx < 0 && pk && S.parts?.[pk]){
    renderPartEditor();
    return;
  }
  if(selectedElIdx < 0 || !S.elements[selectedElIdx]){
    if(!pk) box.innerHTML = `<p class="hint">Levo dodaj tekst, liniju, oblik — ili klikni sloj naslova / ispod naslova na platnu.</p>`;
    return;
  }
  const ex = S.elements[selectedElIdx];
  const title = `${EL_LABELS[ex.kind] || "Element"} #${selectedElIdx + 1}`;
  const op = ex.op ?? 1;
  const posBlock = `
    <div class="field"><label class="row"><span>X</span><b class="val-edit" id="pvX" data-for="exX" title="Klikni za unos">${ex.x}</b></label><input type="range" id="exX" min="-50" max="1080" value="${ex.x}"></div>
    <div class="field"><label class="row"><span>Y</span><b class="val-edit" id="pvY" data-for="exY" title="Klikni za unos">${ex.y}</b></label><input type="range" id="exY" min="-50" max="1350" value="${ex.y}"></div>
    <div class="field"><label class="row"><span>Providnost</span><b class="val-edit" id="pvOp" data-for="exOp" title="Klikni za unos">${op}</b></label><input type="range" id="exOp" min="0" max="1" step="0.02" value="${op}"></div>`;
  const strokeBlock = `
    <div class="field row"><input type="color" id="exFill" value="${ex.fill || S.acc}"><span>Ispuna</span></div>
    <div class="field"><label class="row"><span>Ispuna alpha</span><b class="val-edit" id="pvFillOp" data-for="exFillOp" title="Klikni za unos">${ex.fillOp ?? 0}</b></label><input type="range" id="exFillOp" min="0" max="1" step="0.02" value="${ex.fillOp ?? 0}"></div>
    <div class="field row"><input type="color" id="exStroke" value="${ex.stroke || S.acc}"><span>Ivica</span></div>
    <div class="field"><label class="row"><span>Ivica px</span><b class="val-edit" id="pvSw" data-for="exSw" title="Klikni za unos">${ex.strokeW ?? 0}</b></label><input type="range" id="exSw" min="0" max="20" value="${ex.strokeW ?? 0}"></div>`;
  let inner = "";
  let fields = [
    { id:"exX", key:"x", num:1, lbl:"pvX" }, { id:"exY", key:"y", num:1, lbl:"pvY" },
    { id:"exOp", key:"op", num:1, lbl:"pvOp" }
  ];
  if(ex.kind === "text"){
    inner = `
      <div class="field"><label>Tekst</label><textarea id="exText" rows="2">${esc(ex.text || "")}</textarea></div>
      ${posBlock}
      <div class="field"><label class="row"><span>Širina</span><b class="val-edit" id="pvW" data-for="exW" title="Klikni za unos">${ex.w}</b></label><input type="range" id="exW" min="80" max="1000" value="${ex.w}"></div>
      <div class="field"><label class="row"><span>Font</span><b class="val-edit" id="pvSize" data-for="exSize" title="Klikni za unos">${ex.size}</b></label><input type="range" id="exSize" min="12" max="96" value="${ex.size}"></div>
      <div class="field row"><input type="color" id="exColor" value="${ex.color || S.txt}"><span>Boja</span></div>`;
    fields = [
      { id:"exText", key:"text" }, ...fields,
      { id:"exW", key:"w", num:1, lbl:"pvW" }, { id:"exSize", key:"size", num:1, lbl:"pvSize" },
      { id:"exColor", key:"color" }
    ];
  } else if(ex.kind === "line"){
    inner = `${posBlock}
      <div class="field"><label class="row"><span>Dužina</span><b class="val-edit" id="pvLen" data-for="exLen" title="Klikni za unos">${ex.len}</b></label><input type="range" id="exLen" min="20" max="1000" value="${ex.len}"></div>
      <div class="field"><label class="row"><span>Debljina</span><b class="val-edit" id="pvTh" data-for="exTh" title="Klikni za unos">${ex.thickness}</b></label><input type="range" id="exTh" min="1" max="40" value="${ex.thickness}"></div>
      <div class="field"><label class="row"><span>Ugao °</span><b class="val-edit" id="pvRot" data-for="exRot" title="Klikni za unos">${ex.rot}</b></label><input type="range" id="exRot" min="-180" max="180" value="${ex.rot}"></div>
      <div class="field row"><input type="color" id="exColor" value="${ex.color}"><span>Boja</span></div>`;
    fields = fields.concat(
      { id:"exLen", key:"len", num:1, lbl:"pvLen" }, { id:"exTh", key:"thickness", num:1, lbl:"pvTh" },
      { id:"exRot", key:"rot", num:1, lbl:"pvRot" }, { id:"exColor", key:"color" }
    );
  } else if(ex.kind === "rect"){
    inner = `${posBlock}
      <div class="field"><label class="row"><span>Širina</span><b class="val-edit" id="pvW" data-for="exW" title="Klikni za unos">${ex.w}</b></label><input type="range" id="exW" min="20" max="1000" value="${ex.w}"></div>
      <div class="field"><label class="row"><span>Visina</span><b class="val-edit" id="pvH" data-for="exH" title="Klikni za unos">${ex.h}</b></label><input type="range" id="exH" min="20" max="1000" value="${ex.h}"></div>
      <div class="field"><label class="row"><span>Zaobljenje</span><b class="val-edit" id="pvRad" data-for="exRad" title="Klikni za unos">${ex.radius}</b></label><input type="range" id="exRad" min="0" max="80" value="${ex.radius}"></div>
      ${strokeBlock}`;
    fields = fields.concat(
      { id:"exW", key:"w", num:1, lbl:"pvW" }, { id:"exH", key:"h", num:1, lbl:"pvH" },
      { id:"exRad", key:"radius", num:1, lbl:"pvRad" }, { id:"exFill", key:"fill" },
      { id:"exFillOp", key:"fillOp", num:1, lbl:"pvFillOp" }, { id:"exStroke", key:"stroke" },
      { id:"exSw", key:"strokeW", num:1, lbl:"pvSw" }
    );
  } else if(ex.kind === "square"){
    inner = `${posBlock}
      <div class="field"><label class="row"><span>Stranica</span><b class="val-edit" id="pvSz" data-for="exSz" title="Klikni za unos">${ex.size}</b></label><input type="range" id="exSz" min="20" max="800" value="${ex.size}"></div>
      <div class="field"><label class="row"><span>Zaobljenje</span><b class="val-edit" id="pvRad" data-for="exRad" title="Klikni za unos">${ex.radius}</b></label><input type="range" id="exRad" min="0" max="80" value="${ex.radius}"></div>
      ${strokeBlock}`;
    fields = fields.concat(
      { id:"exSz", key:"size", num:1, lbl:"pvSz" }, { id:"exRad", key:"radius", num:1, lbl:"pvRad" },
      { id:"exFill", key:"fill" }, { id:"exFillOp", key:"fillOp", num:1, lbl:"pvFillOp" },
      { id:"exStroke", key:"stroke" }, { id:"exSw", key:"strokeW", num:1, lbl:"pvSw" }
    );
  } else if(ex.kind === "circle"){
    inner = `
      <div class="field"><label class="row"><span>Centar X</span><b class="val-edit" id="pvX" data-for="exX" title="Klikni za unos">${ex.x}</b></label><input type="range" id="exX" min="0" max="1080" value="${ex.x}"></div>
      <div class="field"><label class="row"><span>Centar Y</span><b class="val-edit" id="pvY" data-for="exY" title="Klikni za unos">${ex.y}</b></label><input type="range" id="exY" min="0" max="1350" value="${ex.y}"></div>
      <div class="field"><label class="row"><span>Poluprečnik</span><b class="val-edit" id="pvR" data-for="exR" title="Klikni za unos">${ex.r}</b></label><input type="range" id="exR" min="10" max="400" value="${ex.r}"></div>
      <div class="field"><label class="row"><span>Providnost</span><b class="val-edit" id="pvOp" data-for="exOp" title="Klikni za unos">${op}</b></label><input type="range" id="exOp" min="0" max="1" step="0.02" value="${op}"></div>
      ${strokeBlock}`;
    fields = [
      { id:"exX", key:"x", num:1, lbl:"pvX" }, { id:"exY", key:"y", num:1, lbl:"pvY" },
      { id:"exR", key:"r", num:1, lbl:"pvR" }, { id:"exOp", key:"op", num:1, lbl:"pvOp" },
      { id:"exFill", key:"fill" }, { id:"exFillOp", key:"fillOp", num:1, lbl:"pvFillOp" },
      { id:"exStroke", key:"stroke" }, { id:"exSw", key:"strokeW", num:1, lbl:"pvSw" }
    ];
  } else {
    box.innerHTML = `<p class="hint">Nepoznat tip elementa.</p>`;
    return;
  }
  box.innerHTML = `<div class="extra-editor"><h4>${esc(title)}</h4>${inner}<button type="button" class="mini-btn danger" id="exDel">Obriši</button></div>`;
  bindElEditor(ex, fields);
  $("exDel").onclick = () => {
    S.elements.splice(selectedElIdx, 1);
    selectedElIdx = -1;
    selected = "document";
    render();
    scheduleSave();
  };
}

function getZoom(){
  const z = +$("zoomSlider").value;
  if(z > 0) return z / 100;
  const st = $("stage");
  return Math.min((st.clientWidth - 40) / 1080, (st.clientHeight - 40) / 1350, 1);
}

function fitPreview(){
  const z = getZoom(), sc = $("scaler");
  sc.style.transform = `translate(${viewPanX}px, ${viewPanY}px) scale(${z})`;
  sc.style.margin = `${-(1350 * (1 - z)) / 2}px ${-(1080 * (1 - z)) / 2}px`;
}

function resetViewPan(){
  viewPanX = 0;
  viewPanY = 0;
  $("zoomSlider").value = 0;
  fitPreview();
  $("zoomLbl").textContent = Math.round(getZoom() * 100) + "%";
}

function setupAltZoom(){
  const stage = $("stage");
  stage.addEventListener("wheel", e => {
    if(!e.altKey) return;
    e.preventDefault();
    const slider = $("zoomSlider");
    const z0 = getZoom();
    const factor = e.deltaY > 0 ? 0.9 : 1.1;
    const z1 = clamp(z0 * factor, 0.25, 2.5);
    const rect = stage.getBoundingClientRect();
    const mx = e.clientX - (rect.left + rect.width / 2);
    const my = e.clientY - (rect.top + rect.height / 2);
    viewPanX = mx - (z1 / z0) * (mx - viewPanX);
    viewPanY = my - (z1 / z0) * (my - viewPanY);
    slider.value = Math.round(z1 * 100);
    fitPreview();
    $("zoomLbl").textContent = Math.round(z1 * 100) + "%";
  }, { passive: false });
}

function setupViewPan(){
  const stage = $("stage");
  stage.addEventListener("contextmenu", e => e.preventDefault());
  const end = () => {
    viewPanOn = false;
    stage.classList.remove("pan-active");
  };
  stage.addEventListener("pointerdown", e => {
    if(e.button !== 2) return;
    viewPanOn = true;
    vPanSx = e.clientX;
    vPanSy = e.clientY;
    vPanOx = viewPanX;
    vPanOy = viewPanY;
    stage.classList.add("pan-active");
    stage.setPointerCapture(e.pointerId);
    e.preventDefault();
    e.stopPropagation();
  });
  stage.addEventListener("pointermove", e => {
    if(!viewPanOn) return;
    viewPanX = vPanOx + (e.clientX - vPanSx);
    viewPanY = vPanOy + (e.clientY - vPanSy);
    fitPreview();
  });
  stage.addEventListener("pointerup", e => { if(e.button === 2) end(); });
  stage.addEventListener("pointercancel", end);
}

const BIND = {
  text:["name","sub","handle","title","cred","items","btn","when","f1","f2","f3","bulletChar"],
  color:["acc","bg","bgLight","txt","btnTxt","nameColor"],
  select:["titleFont","mainAlign","bgMode"],
  check:["titleUpper","titleShadow","bodyShadow","showBar","showItems","showFoot","showWhen","showName","showSub","showHandle","showTitle","showCred","showLeft","showRight","showShade","showIcons","showLogo","lFlip","rFlip","snapOn"],
  range:["nameSize","subSize","handleSize","tsize","credSize","itemSize","btnSize","whenSize","footSize","nameTrack","titleTrack","titleLh","credLh","itemLh","titleWeight","topY","topPad","mainX","mainW","tpos","ctaBot","footBot","whenGap","barW","barH","barGap","boxPadY","boxPadX","boxRad","boxBg","boxBorder","btnPadY","btnPadX","btnRad","btnBorderW","footLine","footOp","shadeTop","shadeBot","gradX","gradY","vignette","wrapW","fadeLEnd","fadeREnd","lx","ly","lh","lGray","lCon","lBright","lOp","lFocusX","rx","ry","rh","rGray","rCon","rBright","rOp","rFocusX","logoX","logoY","logoW","logoOp","exportScale","exportJpgQ"]
};

function syncAll(){
  BIND.text.forEach(k => { const el=document.querySelector(`[data-k="${k}"]`); if(el) el.value = S[k] ?? ""; });
  BIND.range.forEach(k => { const el=document.querySelector(`[data-k="${k}"]`); if(el){ el.value = S[k]; const b=document.querySelector(`[data-v="${k}"]`); if(b) b.textContent = S[k]; }});
  BIND.color.forEach(k => { const el=document.querySelector(`[data-k="${k}"]`); if(el) el.value = S[k]; });
  BIND.select.forEach(k => { const el=document.querySelector(`[data-k="${k}"]`); if(el) el.value = S[k]; });
  BIND.check.forEach(k => { const el=document.querySelector(`[data-k="${k}"]`); if(el) el.checked = !!S[k]; });
}

function bindFields(){
  document.querySelectorAll("[data-k]").forEach(el => {
    el.addEventListener("input", () => {
      const k = el.dataset.k;
      if(el.type === "checkbox"){
        S[k] = el.checked ? 1 : 0;
        const showPart = { showTitle:"title", showCred:"cred", showName:"name", showSub:"sub", showHandle:"handle", showBar:"bar", showItems:"items", showWhen:"when" };
        if(showPart[k] && S.parts?.[showPart[k]]) S.parts[showPart[k]].v = S[k];
      } else if(el.type === "range") S[k] = +el.value;
      else S[k] = el.value;
      const b = document.querySelector(`[data-v="${k}"]`);
      if(b) b.textContent = S[k];
      if(["topY","topPad","mainX","mainW","tpos","mainAlign","ctaBot","footBot"].includes(k)) syncLayoutToParts(k);
      if(k === "whenGap" || k === "btnSize" || k === "btnPadY"){ /* layoutWhenUnderBtn u render() */ }
      render(); scheduleSave();
    });
  });
}

function syncPartLegacyFields(pk){
  const p = S.parts?.[pk];
  if(!p) return;
  if(pk === "name"){ S.topY = p.y; S.topPad = p.x; }
  if(pk === "sub"){ S.topPad = p.x; }
  if(pk === "handle"){ S.topPad = 1080 - p.x; }
  if(pk === "bar"){
    S.tpos = p.y;
    S.mainX = p.x;
    if(p.w != null) S.mainW = p.w;
  }
  if(pk === "btn") S.ctaBot = 1350 - p.y - 72;
  else if(pk === "when") readWhenGapFromY();
  if(pk.startsWith("foot")){ S.footBot = 1350 - p.y - 8; }
}

function dragPart(pk, dx, dy){
  const p = S.parts[pk];
  if(!p) return;
  if(p.anchor === "right") p.x = clamp(p.x + dx, 40, 1080);
  else p.x = clamp(p.x + dx, -40, 1080);
  p.y = clamp(p.y + dy, -40, 1380);
  syncPartLegacyFields(pk);
  patchPartDom(pk);
  if(pk === "btn") layoutWhenUnderBtn();
  if(pk === "when") readWhenGapFromY();
  const dom = document.getElementById(`part-${pk}`);
  magneticCenterNudge(dom, (fx, fy) => {
    p.x = p.anchor === "right" ? clamp(p.x + fx, 40, 1080) : clamp(p.x + fx, -40, 1080);
    p.y = clamp(p.y + fy, -40, 1380);
    syncPartLegacyFields(pk);
    patchPartDom(pk);
    if(pk === "btn") layoutWhenUnderBtn();
    if(pk === "when") readWhenGapFromY();
  });
}

function finalizePartDrag(pk){
  const p = S.parts?.[pk];
  if(!p || !S.snapOn) return;
  if(p.anchor === "right") p.x = snapFinalize(p.x);
  else p.x = snapFinalize(p.x);
  p.y = snapFinalize(p.y);
  syncPartLegacyFields(pk);
}

function finalizeElDrag(i){
  const ex = S.elements[i];
  if(!ex || !S.snapOn) return;
  ex.x = snapFinalize(ex.x);
  ex.y = snapFinalize(ex.y);
}

function renderPartEditor(){
  const box = $("extraEditor");
  const pk = partKeyFromId(selected);
  if(!pk || !S.parts?.[pk]){
    box.innerHTML = `<p class="hint">Na platnu klikni naslov, tekst ispod naslova, stavke… ili dodaj novi element levo.</p>`;
    return;
  }
  const p = S.parts[pk];
  const pl = (window.PART_LAYERS || []).find(x => x.key === pk);
  const label = pl?.label || pk;
  const hasW = !p.anchor;
  const xVal = Math.round(p.x ?? 0);
  const yVal = Math.round(p.y ?? 0);
  const wVal = Math.round(p.w ?? 560);
  const align = p.align || "center";
  const alignBlock = hasW
    ? `<div class="field"><label>Poravnanje u zoni</label><select id="partAlign"><option value="left"${align === "left" ? " selected" : ""}>Levo</option><option value="center"${align === "center" ? " selected" : ""}>Centar</option><option value="right"${align === "right" ? " selected" : ""}>Desno</option></select></div>`
    : "";
  const wBlock = hasW
    ? `<div class="field"><label class="row"><span>Širina zone</span><b class="val-edit" id="partWLbl" data-for="partW" title="Klikni za unos">${wVal}</b></label><input type="range" id="partW" min="40" max="1000" value="${wVal}"></div>`
    : "";
  box.innerHTML = `<div class="extra-editor"><h4>${esc(label)}</h4><p class="hint">Nezavisno od drugih slojeva — X, Y i širina samo za ovaj deo.</p>
    <div class="field"><label class="row"><span>X</span><b class="val-edit" id="partXLbl" data-for="partX" title="Klikni za unos">${xVal}</b></label><input type="range" id="partX" min="-80" max="1080" value="${xVal}"></div>
    <div class="field"><label class="row"><span>Y</span><b class="val-edit" id="partYLbl" data-for="partY" title="Klikni za unos">${yVal}</b></label><input type="range" id="partY" min="-80" max="1400" value="${yVal}"></div>
    ${wBlock}${alignBlock}</div>`;
  const apply = () => {
    p.x = snap(+ $("partX").value);
    p.y = snap(+ $("partY").value);
    if(hasW && $("partW")) p.w = snap(+ $("partW").value);
    if($("partAlign")) p.align = $("partAlign").value;
    if($("partXLbl")) $("partXLbl").textContent = Math.round(p.x);
    if($("partYLbl")) $("partYLbl").textContent = Math.round(p.y);
    if($("partWLbl")) $("partWLbl").textContent = Math.round(p.w ?? 0);
    syncPartLegacyFields(pk);
    patchPartDom(pk);
    updateTransformOverlay();
    render();
    scheduleSave();
  };
  ["partX", "partY", "partW"].forEach(id => { const el = $(id); if(el) el.addEventListener("input", apply); });
  const al = $("partAlign");
  if(al) al.addEventListener("change", apply);
}

const dragLogo = (dx,dy) => ({ logoX: snap(clamp(S.logoX+dx,-40,980)), logoY: snap(clamp(S.logoY+dy,-40,1280)) });
const DRAG = { "logo-img": dragLogo, "logo-layer": dragLogo };

function applyDragStep(){
  const dx = dragAcc.dx;
  const dy = dragAcc.dy;
  dragAcc.dx = dragAcc.dy = 0;
  if(!dragPick || (dx === 0 && dy === 0)) return;
  if(dragPick.startsWith("el-")){
    dragElementBy(+dragPick.split("-")[1], dx, dy);
    queueOverlayUpdate();
    return;
  }
  const pk = partKeyFromId(dragPick);
  if(pk){
    dragPart(pk, dx, dy);
    queueOverlayUpdate();
    return;
  }
  if(DRAG[dragPick]){
    dragLogoBy(dx, dy);
    queueOverlayUpdate();
  }
}

function setupDrag(){
  let dragPick = null, sx, sy, z;
  const endDrag = () => {
    if(!dragPick) return;
    if(dragPick.startsWith("el-")) finalizeElDrag(+dragPick.split("-")[1]);
    const pk = partKeyFromId(dragPick);
    if(pk) finalizePartDrag(pk);
    if(DRAG[dragPick] && S.snapOn){
      S.logoX = snapFinalize(S.logoX);
      S.logoY = snapFinalize(S.logoY);
    }
    dragPick = null;
    $("post").classList.remove("edit-drag");
    endInteraction();
    syncAll();
    render();
    scheduleSave();
  };
  $("post").addEventListener("pointerdown", e => {
    if(e.button !== 0 || viewPanOn) return;
    if(!$("editMode").checked) return;
    if(e.target.closest("#xfm-box")) return;
    const el = e.target.closest(".layer-hit, .layer");
    if(!el || el === $("post")) return;
    const id = el.dataset.pick || el.id;
    if(id?.startsWith("el-")){
      selectedElIdx = +id.split("-")[1];
      selected = id;
      renderLayerList();
      renderElementEditor();
      renderTransformPanel();
      highlightSelection();
    } else selectLayer(id);
    if(!DRAG[el.id] && !id?.startsWith("el-") && !id?.startsWith("part-")) return;
    dragPick = id;
    sx = e.clientX;
    sy = e.clientY;
    z = getZoom();
    dragAcc.dx = dragAcc.dy = 0;
    beginInteraction();
    $("post").classList.add("edit-drag");
    el.setPointerCapture?.(e.pointerId);
    e.preventDefault();
  });
  document.addEventListener("pointermove", e => {
    if(!dragPick) return;
    dragAcc.dx += (e.clientX - sx) / z;
    dragAcc.dy += (e.clientY - sy) / z;
    sx = e.clientX;
    sy = e.clientY;
    if(dragQueued) return;
    dragQueued = true;
    requestAnimationFrame(() => {
      dragQueued = false;
      applyDragStep();
    });
  });
  document.addEventListener("pointerup", endDrag);
  document.addEventListener("pointercancel", endDrag);
}

function bindPickers(){
  document.querySelectorAll("[data-pick]").forEach(el => {
    el.onclick = e => {
      if(!$("editMode").checked) return;
      e.stopPropagation();
      selectLayer(el.dataset.pick);
    };
  });
}

function setupSearch(){
  $("searchSettings").addEventListener("input", () => {
    const q = $("searchSettings").value.toLowerCase().trim();
    document.querySelectorAll(".acc").forEach(acc => {
      const tags = (acc.dataset.tags || "") + " " + acc.querySelector("summary")?.textContent;
      acc.hidden = q && !tags.toLowerCase().includes(q);
    });
  });
}

function setupThemes(){
  $("themeGrid").innerHTML = EDITOR_THEMES.map((t,i)=>`<button type="button" data-ti="${i}">${esc(t.name)}</button>`).join("");
  $("themeGrid").querySelectorAll("button").forEach(b => b.onclick = () => {
    Object.assign(S, EDITOR_THEMES[+b.dataset.ti].patch);
    syncAll(); render(); scheduleSave();
  });
}

function addElement(kind){
  const base = { visible:1, op:1, x:180, y:380 };
  let el;
  switch(kind){
    case "text":
      el = { kind:"text", ...base, w:420, size:32, text:"Novi tekst", color:S.txt, font:"Oswald", align:"center", weight:600, upper:0, shadow:1 };
      break;
    case "line":
      el = { kind:"line", ...base, x:100, y:280, len:260, rot:0, color:S.acc, thickness:4 };
      break;
    case "rect":
      el = { kind:"rect", ...base, w:300, h:90, fill:S.acc, fillOp:.35, stroke:S.acc, strokeW:2, radius:6 };
      break;
    case "square":
      el = { kind:"square", ...base, size:130, fill:S.acc, fillOp:0, stroke:"#ffffff", strokeW:2, radius:4 };
      break;
    case "circle":
      el = { kind:"circle", x:540, y:520, visible:1, op:1, r:65, fill:S.acc, fillOp:0, stroke:S.acc, strokeW:3 };
      break;
    default: return;
  }
  ensureTf(el);
  S.elements.push(el);
  selectLayer(`el-${S.elements.length - 1}`);
  render(); scheduleSave();
}

function projects(){
  return JSON.parse(localStorage.getItem(PROJECTS) || "[]");
}

function saveCurrentProject(){
  const id = localStorage.getItem(PROJ_ACTIVE);
  if(!id) return;
  const list = projects();
  const i = list.findIndex(p => p.id === id);
  const projName = $("projectSelect").selectedOptions[0]?.text || "Projekat";
  const row = { id, name: projName, updated: Date.now(), state: S };
  if(i >= 0) list[i] = row; else list.unshift(row);
  localStorage.setItem(PROJECTS, JSON.stringify(list.slice(0, 30)));
  refreshProjectSelect();
}

function refreshProjectSelect(){
  const sel = $("projectSelect");
  const list = projects();
  if(!list.length){
    const id = "p_"+Date.now();
    list.push({ id, name: S.name, state: { ...S } });
    localStorage.setItem(PROJECTS, JSON.stringify(list));
    localStorage.setItem(PROJ_ACTIVE, id);
  }
  const active = localStorage.getItem(PROJ_ACTIVE) || list[0].id;
  sel.innerHTML = list.map(p => `<option value="${p.id}"${p.id===active?" selected":""}>${esc(p.name)}</option>`).join("");
}

function loadProject(id){
  const p = projects().find(x => x.id === id);
  if(!p) return;
  S = normalizeElements({ ...DEF, ...p.state });
  localStorage.setItem(PROJ_ACTIVE, id);
  syncAll(); render(); pushHist();
}

async function exportImage(){
  $("editMode").checked = false; highlightSelection();
  await document.fonts.ready;
  await new Promise(r => setTimeout(r, 100));
  const scale = S.exportScale || 1;
  const fmt = $("exportFormat").value;
  try{
    const c = await html2canvas($("post"), {
      width:1080, height:1350, scale, backgroundColor:null,
      onclone(doc){
        const post = doc.getElementById("post");
        doc.getElementById("scaler").style.transform = "none";
        doc.getElementById("scaler").style.margin = "0";
        doc.querySelectorAll(".is-selected,.outline-mode").forEach(e => e.classList.remove("is-selected","outline-mode"));
        doc.getElementById("xfm-box")?.classList.add("hidden");
        ["gridOv","safeOv","centerGuide","snapGuides"].forEach(id => doc.getElementById(id)?.classList.remove("on","show-v","show-h","hint-v","hint-h","interact"));
        doc.querySelectorAll(".part").forEach(p => {
          p.style.transform = transformForExport(p.style.transform);
          p.style.opacity = "1";
        });
        const txt = post?.style.getPropertyValue("--txt") || "#ffffff";
        const btnTxt = post?.style.getPropertyValue("--btnTxt") || "#ffffff";
        const acc = post?.style.getPropertyValue("--acc") || "#1f6fe5";
        const btnNode = doc.getElementById("o-btn");
        if(btnNode){
          btnNode.style.opacity = "1";
          btnNode.style.color = btnTxt;
          btnNode.style.background = acc;
        }
        const whenNode = doc.getElementById("o-when");
        if(whenNode){
          whenNode.style.opacity = "1";
          whenNode.style.color = txt;
          whenNode.style.marginTop = "0";
        }
        const partItems = doc.getElementById("part-items");
        if(partItems){
          partItems.style.transform = transformForExport(partItems.style.transform);
          partItems.style.opacity = "1";
        }
        const items = doc.getElementById("o-items");
        if(items){
          items.style.color = "#ffffff";
          items.style.opacity = "1";
          items.style.fontWeight = "600";
          items.style.isolation = "isolate";
          items.style.position = "relative";
          items.style.zIndex = "2";
          items.style.mixBlendMode = "normal";
          items.style.webkitFontSmoothing = "antialiased";
          items.style.textShadow = "0 1px 2px rgba(0,0,0,.9)";
          items.style.background = "rgba(8, 14, 28, 0.96)";
          items.style.backgroundClip = "padding-box";
          items.querySelectorAll("div").forEach(row => {
            row.style.color = "#ffffff";
            row.style.opacity = "1";
          });
          items.querySelectorAll("div span").forEach(sp => {
            sp.style.color = acc;
            sp.style.opacity = "1";
          });
        }
      }
    });
    const a = document.createElement("a");
    const base = (S.name || "objava").replace(/\s+/g,"_").toLowerCase();
    if(fmt === "jpeg"){
      a.download = `${base}_${1080*scale}x${1350*scale}.jpg`;
      a.href = c.toDataURL("image/jpeg", S.exportJpgQ);
    }else{
      a.download = `${base}_${1080*scale}x${1350*scale}.png`;
      a.href = c.toDataURL("image/png");
    }
    a.click();
  }catch(err){ alert("Izvoz nije uspeo: " + err.message); }
  $("editMode").checked = true; highlightSelection();
}

function bindMisc(){
  $("btnUndo").onclick = undo;
  $("btnRedo").onclick = redo;
  $("dl").onclick = exportImage;
  $("addText").onclick = () => addElement("text");
  $("addLine").onclick = () => addElement("line");
  $("addRect").onclick = () => addElement("rect");
  $("addSquare").onclick = () => addElement("square");
  $("addCircle").onclick = () => addElement("circle");
  $("alignMainX").onclick = () => {
    if(selected.startsWith("el-") && S.elements[selectedElIdx]){
      const ex = S.elements[selectedElIdx];
      const w = ex.w || ex.len || ex.size || 200;
      if(ex.kind === "circle") ex.x = 540;
      else ex.x = snap(Math.round((1080 - w) / 2));
      render(); scheduleSave();
      return;
    }
    const pk = partKeyFromId(selected);
    if(pk && S.parts[pk]){
      const p = S.parts[pk];
      if(p.anchor === "center") p.x = 540;
      else if(p.anchor === "right") p.x = 1080 - (S.topPad ?? 70);
      else p.x = snap(p.w ? (p.align === "center" ? 540 : Math.round((1080 - p.w) / 2)) : 540);
      syncPartLegacyFields(pk);
      syncAll();
      render();
      scheduleSave();
      return;
    }
    S.mainX = 540;
    syncLayoutToParts("mainX");
    syncAll();
    render();
    scheduleSave();
  };
  $("alignMainY").onclick = () => {
    const pk = partKeyFromId(selected);
    if(pk && S.parts[pk]){
      S.parts[pk].y = snap(420);
      syncPartLegacyFields(pk);
      syncAll();
      render();
      scheduleSave();
      return;
    }
    if(selected.startsWith("el-") && S.elements[selectedElIdx]){
      S.elements[selectedElIdx].y = snap(420);
      render();
      scheduleSave();
      return;
    }
    if(S.parts?.bar) S.parts.bar.y = snap(420);
    S.tpos = S.parts?.bar?.y ?? 420;
    syncAll();
    render();
    scheduleSave();
  };
  $("gridToggle").onchange = e => $("gridOv").classList.toggle("on", e.target.checked);
  $("safeToggle").onchange = e => $("safeOv").classList.toggle("on", e.target.checked);
  $("guidesToggle").onchange = e => $("centerGuide").classList.toggle("on", e.target.checked);
  $("centerGuide").classList.toggle("on", $("guidesToggle").checked);
  $("zoomSlider").oninput = () => { fitPreview(); $("zoomLbl").textContent = Math.round(getZoom()*100)+"%"; };
  $("resetView")?.addEventListener("click", resetViewPan);
  $("editMode").onchange = () => { highlightSelection(); updateTransformOverlay(); };
  $("swapImg").onclick = () => { [imgL, imgR] = [imgR, imgL]; try{ localStorage.setItem(IMG_L,imgL); localStorage.setItem(IMG_R,imgR);}catch{} render(); scheduleSave(); };
  $("projectSelect").onchange = e => loadProject(e.target.value);
  $("projectNew").onclick = () => {
    const name = prompt("Ime novog projekta:", "Nova objava");
    if(name === null) return;
    const id = "p_"+Date.now();
    const state = { ...DEF, elements: [] };
    S = { ...state }; syncAll(); render();
    const list = projects(); list.unshift({ id, name, state }); localStorage.setItem(PROJECTS, JSON.stringify(list));
    localStorage.setItem(PROJ_ACTIVE, id); refreshProjectSelect(); scheduleSave();
  };
  $("exportJson").onclick = () => {
    const blob = new Blob([JSON.stringify({ v:3, state:S }, null, 2)], { type:"application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "studio-objava.json"; a.click();
  };
  $("importJson").onchange = e => {
    const f = e.target.files[0]; if(!f) return;
    const r = new FileReader();
    r.onload = () => { try{ S = normalizeElements({ ...DEF, ...(JSON.parse(r.result).state || JSON.parse(r.result)) }); syncAll(); render(); scheduleSave(); }catch{ alert("Loš JSON"); } };
    r.readAsText(f); e.target.value = "";
  };
  $("savePreset").onclick = () => {
    const name = $("presetName").value.trim() || `Šablon ${Date.now()}`;
    const list = JSON.parse(localStorage.getItem(PRESETS) || "[]");
    list.unshift({ name, state:S }); localStorage.setItem(PRESETS, JSON.stringify(list.slice(0,25)));
    $("presetName").value = ""; renderPresets();
  };
  $("reset").onclick = () => {
    if(!confirm("Obrisati sve lokalne podatke za editor?")) return;
    [STORE,"igorPostPro","igorPost",IMG_L,IMG_R,IMG_LOGO,PRESETS,PROJECTS,PROJ_ACTIVE].forEach(k=>localStorage.removeItem(k));
    location.reload();
  };
  loadImg($("fl"),"L"); loadImg($("fr"),"R");
  $("fLogo").addEventListener("change", () => {
    const f = $("fLogo").files[0]; if(!f) return;
    const r = new FileReader();
    r.onload = () => { imgLogo = r.result; try{localStorage.setItem(IMG_LOGO, imgLogo);}catch{} S.showLogo = 1; syncAll(); render(); scheduleSave(); };
    r.readAsDataURL(f);
  });
  document.addEventListener("keydown", e => {
    if(e.target.matches("input,textarea,select")) return;
    if(e.ctrlKey && e.key === "z"){ e.preventDefault(); undo(); }
    if(e.ctrlKey && e.key === "y"){ e.preventDefault(); redo(); }
    if((e.key === "Delete" || e.key === "Backspace") && selected !== "document"){
      e.preventDefault();
      deleteSelected();
    }
    const step = e.shiftKey ? 10 : 1;
    if(selectedElIdx >= 0 && S.elements[selectedElIdx]){
      const ex = S.elements[selectedElIdx];
      if(e.key === "ArrowLeft"){ ex.x -= step; e.preventDefault(); }
      if(e.key === "ArrowRight"){ ex.x += step; e.preventDefault(); }
      if(e.key === "ArrowUp"){ ex.y -= step; e.preventDefault(); }
      if(e.key === "ArrowDown"){ ex.y += step; e.preventDefault(); }
      if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key)){ renderElementEditor(); render(); scheduleSave(); }
    }
    const pk = partKeyFromId(selected);
    if(pk && S.parts?.[pk] && ["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key)){
      e.preventDefault();
      const d = e.key === "ArrowLeft" ? [-step,0] : e.key === "ArrowRight" ? [step,0] : e.key === "ArrowUp" ? [0,-step] : [0,step];
      dragPart(pk, d[0], d[1]);
      syncAll(); render(); scheduleSave();
    }
  });
  window.addEventListener("resize", fitPreview);
}

function loadImg(input, side){
  input.addEventListener("change", () => {
    const f = input.files[0]; if(!f) return;
    const r = new FileReader();
    r.onload = () => {
      if(side === "L") imgL = r.result; else imgR = r.result;
      try{ localStorage.setItem("igorImg"+side, r.result); }catch{}
      render(); scheduleSave();
    };
    r.readAsDataURL(f);
  });
}

function renderPresets(){
  const list = JSON.parse(localStorage.getItem(PRESETS) || "[]");
  const box = $("presetList");
  box.innerHTML = list.map((p,i)=>`<button type="button" data-i="${i}">${esc(p.name)}</button>`).join("") || `<p class="hint">Nema šablona.</p>`;
  box.querySelectorAll("button").forEach(b => {
    b.onclick = () => { S = normalizeElements({ ...DEF, ...list[+b.dataset.i].state }); syncAll(); render(); scheduleSave(); };
    b.oncontextmenu = e => { e.preventDefault(); if(confirm("Obrisati?")){ list.splice(+b.dataset.i,1); localStorage.setItem(PRESETS, JSON.stringify(list)); renderPresets(); } };
  });
}

function init(){
  S = loadState();
  initImages();
  syncAll();
  bindFields();
  bindMisc();
  setupDrag();
  setupViewPan();
  setupAltZoom();
  setupSearch();
  setupThemes();
  setupValueEditors();
  setupTransformUi();
  refreshProjectSelect();
  renderPresets();
  render();
  pushHist();
  $("selHint").textContent = "Sloj: ceo dokument";
}

init();