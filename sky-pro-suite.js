// =========================================================================
// RWA SKY PORTAL v10 — MODULAR PRO SUITE (sky-pro-suite.js)
// Features:
//  1. Manual Background Changer (3D Presets + Gradient Colors + Phone Gallery Wallpaper)
//  2. Custom Target Exam Live Ulta Countdown (Days : Hrs : Min : Sec)
//  3. Unified Live Clock Bar
//  4. Interactive SVG Spline Waveform Graph + Weakest Subject 10-Min Booster
//  5. Weekly XP League + 1-v-1 Friend Challenge + Smart Jitter Heartbeat
//  6. Pro Study Vault (Rapid Quiz, Mistake Bank, Custom Mock, CA Capsules,
//     3D Flip Flashcards, Pomodoro + Soft Rain Sound, Daily Study Planner)
// =========================================================================

window.NEW_PRO_API_BASE = "https://pdfsownlaoder.onrender.com";
const SKY_PRO_KEY = "rwa_sky_pro_store_v10";
const SKY_BG_PREF_KEY = "rwa_sky_bg_pref_v10";
const SKY_BG_IMG_IDB_KEY = "sky_custom_wallpaper_dataurl_v10";

const DEFAULT_RAPID_QUIZ = [
  { q: "भारतीय संविधान के किस अनुच्छेद को डॉ. अम्बेडकर ने 'संविधान की आत्मा' कहा है?", opts: ["अनुच्छेद 14", "अनुच्छेद 19", "अनुच्छेद 32", "अनुच्छेद 51A"], ans: 2, exp: "अनुच्छेद 32 (संवैधानिक उपचारों का अधिकार) को संविधान की आत्मा कहा गया है।" },
  { q: "यदि 25 और 45 का तृतीय समानुपाती (Third Proportional) x है, तो x का मान क्या होगा?", opts: ["75", "81", "85", "90"], ans: 1, exp: "तृतीय समानुपाती = (b × b) / a = (45 × 45) / 25 = 81." },
  { q: "सिंधु घाटी सभ्यता का प्रमुख बंदरगाह नगर 'लोथल' किस राज्य में स्थित है?", opts: ["राजस्थान", "पंजाब", "हरियाणा", "गुजरात"], ans: 3, exp: "लोथल गुजरात में भोगवा नदी के तट पर स्थित था।" },
  { q: "Choose the exact synonym of 'METICULOUS':", opts: ["Careless", "Thorough", "Hasty", "Lazy"], ans: 1, exp: "'Meticulous' means showing great attention to detail; 'Thorough' is its exact synonym." },
  { q: "एक वस्तु ₹800 में खरीदकर ₹920 में बेची गई। लाभ प्रतिशत कितना होगा?", opts: ["12%", "15%", "18%", "20%"], ans: 1, exp: "लाभ = 920 - 800 = ₹120; लाभ% = (120 / 800) × 100 = 15%." }
];

let ACTIVE_RAPID_BANK = [...DEFAULT_RAPID_QUIZ];
let ACTIVE_RAPID_TITLE = "Daily 5-Min Rapid Quiz";
window.ACTIVE_CHALLENGE = null;

function createDefaultSkyProStore() {
  return {
    mistake_bank: [],
    flashcards: [
      { id: "fc_1", subject: "Maths Formula", front: "Third Proportional of a and b = ?", back: "(b × b) / a" },
      { id: "fc_2", subject: "Polity", front: "Article 17 (संविधान) किससे संबंधित है?", back: "अस्पृश्यता का अंत (Abolition of Untouchability)" }
    ],
    planner_tasks: [],
    exam_countdown: { name: "SSC GD 2027", date: "" },
    study_stats: { dailyMinutes: {}, streak: 1, lastDate: "", totalMinutes: 0 },
    daily_quiz_history: {}
  };
}

function loadSkyProStore() {
  try {
    const raw = localStorage.getItem(SKY_PRO_KEY);
    if (raw) return { ...createDefaultSkyProStore(), ...JSON.parse(raw) };
  } catch {}
  return createDefaultSkyProStore();
}

window.SKY_PRO = loadSkyProStore();
let _proPomo = { mode: "25", secondsLeft: 1500, running: false, interval: null, audioCtx: null, noiseNode: null, soundOn: false };
let _proFcIdx = 0, _proRapidIdx = 0, _proRapidScore = 0, _proRapidAnswered = false;
let _examCountdownTick = null;
let _skyHeartbeatTimer = null;

function _proEsc(s) {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function _proToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function _proToast(msg, type = "info") {
  if (typeof window.skyToast === "function") window.skyToast(msg, type);
}
function _proUid() {
  return (window.SKY && window.SKY.user && window.SKY.user.user_id) ? String(window.SKY.user.user_id) : "";
}
function _proName() {
  return (window.SKY && window.SKY.user && window.SKY.user.name) ? String(window.SKY.user.name) : "RWA Student";
}
function saveSkyProStore() {
  try { localStorage.setItem(SKY_PRO_KEY, JSON.stringify(window.SKY_PRO)); } catch {}
}

// =========================================================================
// 1. UNIFIED LIVE CLOCK BAR (TOP BAR)
// =========================================================================
(function startSkyUnifiedClock() {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function tick() {
    const now = new Date();
    const dEl = document.getElementById("skyClockDate");
    const tEl = document.getElementById("skyClockTime");
    if (!dEl || !tEl) return;
    const day = String(now.getDate()).padStart(2, "0");
    const mon = months[now.getMonth()];
    let hrs = now.getHours();
    const ampm = hrs >= 12 ? "PM" : "AM";
    hrs = hrs % 12 || 12;
    dEl.textContent = `${day} ${mon}`;
    tEl.textContent = `${String(hrs).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}:${String(now.getSeconds()).padStart(2, "0")} ${ampm}`;
  }
  tick();
  setInterval(tick, 1000);
})();

// =========================================================================
// 2. MANUAL BACKGROUND CHANGER (6 3D THEMES + COLOR PICKER + PHONE WALLPAPER)
// =========================================================================
function getSavedBgPref() {
  try {
    const raw = localStorage.getItem(SKY_BG_PREF_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { mode: "preset", preset: localStorage.getItem("rwa_sky_dark") === "1" ? "midnight" : "asmani", c1: "#e0f2fe", c2: "#dbeafe", dim: 0 };
}

async function applySavedBackground() {
  const pref = getSavedBgPref();
  const layer = document.getElementById("skyCustomBgLayer");
  if (!layer) return;

  const isDark = pref.mode === "preset" && pref.preset === "midnight";
  document.body.classList.toggle("dark-mode", isDark);
  localStorage.setItem("rwa_sky_dark", isDark ? "1" : "0");
  document.documentElement.style.setProperty("--bg-dim-opacity", String(Number(pref.dim || 0) / 100));

  if (pref.mode === "custom_color") {
    document.body.removeAttribute("data-bg-theme");
    layer.style.backgroundImage = `linear-gradient(160deg, ${pref.c1 || "#e0f2fe"} 0%, ${pref.c2 || "#dbeafe"} 100%)`;
  } else if (pref.mode === "wallpaper") {
    document.body.removeAttribute("data-bg-theme");
    const dataUrl = typeof window.rwaIdbGet === "function" ? await window.rwaIdbGet(SKY_BG_IMG_IDB_KEY) : null;
    if (dataUrl) {
      layer.style.backgroundImage = `url("${dataUrl}")`;
    } else {
      document.body.setAttribute("data-bg-theme", "asmani");
      layer.style.backgroundImage = "";
    }
  } else {
    document.body.setAttribute("data-bg-theme", pref.preset || "asmani");
    layer.style.backgroundImage = "";
  }

  document.querySelectorAll(".bg-swatch-btn").forEach(btn => {
    btn.classList.toggle("active", pref.mode === "preset" && btn.dataset.bgpreset === pref.preset);
  });
}
window.applySavedBackground = applySavedBackground;

window.openBgChangerModal = function() {
  const pref = getSavedBgPref();
  const c1 = document.getElementById("bgCustomColor1");
  const c2 = document.getElementById("bgCustomColor2");
  const dim = document.getElementById("bgDimSlider");
  const dimLbl = document.getElementById("bgDimVal");
  if (c1) c1.value = pref.c1 || "#e0f2fe";
  if (c2) c2.value = pref.c2 || "#93c5fd";
  if (dim) dim.value = String(pref.dim || 0);
  if (dimLbl) dimLbl.textContent = `${pref.dim || 0}%`;
  document.querySelectorAll(".bg-swatch-btn").forEach(btn => {
    btn.classList.toggle("active", pref.mode === "preset" && btn.dataset.bgpreset === pref.preset);
  });
  document.getElementById("bgChangerModal")?.classList.add("show");
};

window.selectBgPreset = function(presetName) {
  const pref = { ...getSavedBgPref(), mode: "preset", preset: presetName };
  localStorage.setItem(SKY_BG_PREF_KEY, JSON.stringify(pref));
  applySavedBackground();
  _proToast(`🎨 Background: ${presetName.toUpperCase()}`, "success");
};

window.applyCustomBgGradient = function() {
  const c1 = document.getElementById("bgCustomColor1")?.value || "#e0f2fe";
  const c2 = document.getElementById("bgCustomColor2")?.value || "#dbeafe";
  const dim = Number(document.getElementById("bgDimSlider")?.value || 0);
  const pref = { ...getSavedBgPref(), mode: "custom_color", c1, c2, dim };
  localStorage.setItem(SKY_BG_PREF_KEY, JSON.stringify(pref));
  applySavedBackground();
  _proToast("🎨 Custom gradient applied!", "success");
};

window.onBgDimSliderChange = function(val) {
  const num = Math.max(0, Math.min(75, Number(val || 0)));
  const lbl = document.getElementById("bgDimVal");
  if (lbl) lbl.textContent = `${num}%`;
  const pref = { ...getSavedBgPref(), dim: num };
  localStorage.setItem(SKY_BG_PREF_KEY, JSON.stringify(pref));
  document.documentElement.style.setProperty("--bg-dim-opacity", String(num / 100));
};

window.onBgWallpaperSelected = function(inputEl) {
  const file = inputEl && inputEl.files && inputEl.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = async () => {
      // Compress smoothly to max 1080px so app stays 60fps & lightweight
      const maxDim = 1080;
      let w = img.width, h = img.height;
      if (w > maxDim || h > maxDim) {
        const ratio = Math.min(maxDim / w, maxDim / h);
        w = Math.round(w * ratio);
        h = Math.round(h * ratio);
      }
      const cv = document.createElement("canvas");
      cv.width = w; cv.height = h;
      cv.getContext("2d").drawImage(img, 0, 0, w, h);
      const dataUrl = cv.toDataURL("image/jpeg", 0.78);
      if (typeof window.rwaIdbSet === "function") await window.rwaIdbSet(SKY_BG_IMG_IDB_KEY, dataUrl);
      const pref = { ...getSavedBgPref(), mode: "wallpaper", dim: Math.max(20, Number(getSavedBgPref().dim || 25)) };
      localStorage.setItem(SKY_BG_PREF_KEY, JSON.stringify(pref));
      const dim = document.getElementById("bgDimSlider");
      const dimLbl = document.getElementById("bgDimVal");
      if (dim) dim.value = String(pref.dim);
      if (dimLbl) dimLbl.textContent = `${pref.dim}%`;
      await applySavedBackground();
      _proToast("🖼️ Custom wallpaper set!", "success");
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
};

window.resetBgToDefault = async function() {
  localStorage.setItem(SKY_BG_PREF_KEY, JSON.stringify({ mode: "preset", preset: "asmani", c1: "#e0f2fe", c2: "#dbeafe", dim: 0 }));
  if (typeof window.rwaIdbDel === "function") await window.rwaIdbDel(SKY_BG_IMG_IDB_KEY);
  await applySavedBackground();
  _proToast("♻️ Default Asmani 3D theme restored!", "info");
};

// =========================================================================
// 3. CUSTOM USER TARGET EXAM LIVE ULTA COUNTDOWN (DAYS : HRS : MIN : SEC)
// =========================================================================
window.openTargetExamModal = function() {
  const cd = window.SKY_PRO.exam_countdown || { name: "SSC GD 2027", date: "" };
  const nInp = document.getElementById("targetExamNameInput");
  const dInp = document.getElementById("targetExamDateInput");
  if (nInp) nInp.value = cd.name || "";
  if (dInp) dInp.value = cd.date || "";
  document.getElementById("targetExamModal")?.classList.add("show");
};

window.saveTargetExamCountdown = function() {
  const name = (document.getElementById("targetExamNameInput")?.value || "").trim() || "My Target Exam";
  const date = (document.getElementById("targetExamDateInput")?.value || "").trim();
  if (!date) return _proToast("Kripya Exam Date select karein!", "warning");
  window.SKY_PRO.exam_countdown = { name, date };
  saveSkyProStore();
  if (window.SKY && window.SKY.user) {
    window.SKY.user.target_exam = name;
    try { localStorage.setItem("rwa_sky_user_v1", JSON.stringify(window.SKY.user)); } catch {}
    const pe = document.getElementById("profTargetExam");
    if (pe) pe.textContent = name;
  }
  if (typeof window.closeModalById === "function") window.closeModalById("targetExamModal");
  renderTargetExamCountdownCard();
  _proToast(`🎯 Target Exam Set: ${name}!`, "success");
};

window.clearTargetExamCountdown = function() {
  window.SKY_PRO.exam_countdown = { name: "", date: "" };
  saveSkyProStore();
  if (typeof window.closeModalById === "function") window.closeModalById("targetExamModal");
  renderTargetExamCountdownCard();
  _proToast("Target exam cleared.", "info");
};

function renderTargetExamCountdownCard() {
  const card = document.getElementById("userExamCountdownCard");
  if (!card) return;
  const cd = window.SKY_PRO.exam_countdown || {};
  const titleEl = document.getElementById("cdCardExamTitle");
  const dateEl = document.getElementById("cdCardExamDate");
  const gridEl = document.getElementById("cdCardDigitsGrid");
  const emptyEl = document.getElementById("cdCardEmptyHint");

  if (!cd.date) {
    if (titleEl) titleEl.textContent = cd.name || "Set Your Target Exam";
    if (dateEl) dateEl.textContent = "Apna exam naam aur date add karein -> live ulta countdown chalega!";
    if (gridEl) gridEl.classList.add("hidden");
    if (emptyEl) emptyEl.classList.remove("hidden");
    return;
  }

  if (titleEl) titleEl.textContent = `🎯 ${cd.name || "Target Exam"}`;
  if (dateEl) dateEl.textContent = `Exam Date: ${cd.date}`;
  if (gridEl) gridEl.classList.remove("hidden");
  if (emptyEl) emptyEl.classList.add("hidden");

  const updateDigits = () => {
    const targetMs = new Date(`${cd.date}T09:00:00`).getTime();
    const diffMs = targetMs - Date.now();
    const dEl = document.getElementById("cdValDays");
    const hEl = document.getElementById("cdValHours");
    const mEl = document.getElementById("cdValMins");
    const sEl = document.getElementById("cdValSecs");
    if (!dEl) return;
    if (diffMs <= 0) {
      dEl.textContent = "00"; hEl.textContent = "00"; mEl.textContent = "00"; sEl.textContent = "00";
      if (dateEl) dateEl.textContent = "🎉 Exam Day Arrived! All The Best!";
      return;
    }
    const totSec = Math.floor(diffMs / 1000);
    const days = Math.floor(totSec / 86400);
    const hrs = Math.floor((totSec % 86400) / 3600);
    const mins = Math.floor((totSec % 3600) / 60);
    const secs = totSec % 60;
    dEl.textContent = String(days).padStart(2, "0");
    hEl.textContent = String(hrs).padStart(2, "0");
    mEl.textContent = String(mins).padStart(2, "0");
    sEl.textContent = String(secs).padStart(2, "0");
  };

  updateDigits();
  if (_examCountdownTick) clearInterval(_examCountdownTick);
  _examCountdownTick = setInterval(updateDigits, 1000);
}
window.renderTargetExamCountdownCard = renderTargetExamCountdownCard;

// =========================================================================
// 4. INTERACTIVE SVG SPLINE WAVEFORM GRAPH ENGINE
// =========================================================================
window.renderSplineWaveformSvg = function(containerId, readoutId, points) {
  const container = document.getElementById(containerId);
  const readout = document.getElementById(readoutId);
  if (!container) return;

  if (!Array.isArray(points) || points.length === 0) {
    container.innerHTML = `<div class="py-6 text-center text-xs font-bold text-slate-400">Mock test attempt karte hi smooth Spline Waveform graph yahan banega.</div>`;
    return;
  }

  const safePts = points.length === 1 ? [points[0], { ...points[0], label: points[0].label + " " }] : points;
  const w = Math.max(340, safePts.length * 70);
  const h = 158;
  const padX = 30, padTop = 22, padBot = 28, plotH = h - padTop - padBot;
  const stepX = (w - padX * 2) / Math.max(1, safePts.length - 1);

  const coords = safePts.map((pt, i) => {
    const val = Math.max(0, Math.min(100, Number(pt.value) || 0));
    return {
      ...pt,
      x: Number((padX + i * stepX).toFixed(1)),
      y: Number((padTop + plotH - (val / 100) * plotH).toFixed(1)),
      val
    };
  });

  let lineD = `M ${coords[0].x} ${coords[0].y}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i], p1 = coords[i + 1];
    const midX = ((p0.x + p1.x) / 2).toFixed(1);
    lineD += ` C ${midX} ${p0.y}, ${midX} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  const baseY = h - padBot;
  const areaD = `${lineD} L ${coords[coords.length - 1].x} ${baseY} L ${coords[0].x} ${baseY} Z`;
  const uid = containerId.replace(/[^a-zA-Z0-9]/g, "");

  const nodesHtml = coords.map((c, idx) => `
    <g class="wave-node-pt" data-widx="${idx}" style="cursor:pointer;">
      <circle cx="${c.x}" cy="${c.y}" r="12" fill="transparent"></circle>
      <circle cx="${c.x}" cy="${c.y}" r="5.5" fill="#ffffff" stroke="#2563eb" stroke-width="3"></circle>
      <text x="${c.x}" y="${c.y - 10}" text-anchor="middle" fill="#1d4ed8" font-size="9.5" font-weight="900">${Math.round(c.val)}%</text>
      <text x="${c.x}" y="${h - 8}" text-anchor="middle" fill="#64748b" font-size="9.5" font-weight="800">${_proEsc(String(c.label || "").slice(0, 10))}</text>
    </g>`).join("");

  container.innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" class="w-full min-w-[300px] h-40 overflow-visible">
      <defs>
        <linearGradient id="wgA_${uid}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.45"/>
          <stop offset="100%" stop-color="#6366f1" stop-opacity="0.02"/>
        </linearGradient>
        <linearGradient id="wgL_${uid}" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#06b6d4"/>
          <stop offset="50%" stop-color="#2563eb"/>
          <stop offset="100%" stop-color="#7c3aed"/>
        </linearGradient>
      </defs>
      <line x1="${padX}" y1="${padTop}" x2="${w - padX}" y2="${padTop}" stroke="rgba(148,163,184,0.28)" stroke-dasharray="4 4"/>
      <line x1="${padX}" y1="${padTop + plotH / 2}" x2="${w - padX}" y2="${padTop + plotH / 2}" stroke="rgba(148,163,184,0.28)" stroke-dasharray="4 4"/>
      <line x1="${padX}" y1="${baseY}" x2="${w - padX}" y2="${baseY}" stroke="rgba(148,163,184,0.35)"/>
      <path d="${areaD}" fill="url(#wgA_${uid})"/>
      <path d="${lineD}" fill="none" stroke="url(#wgL_${uid})" stroke-width="3.2" stroke-linecap="round"/>
      ${nodesHtml}
    </svg>`;

  const showNode = (idx) => {
    const it = coords[idx];
    if (readout && it) readout.textContent = it.detail || `${it.label}: ${Math.round(it.val)}%`;
  };
  container.querySelectorAll(".wave-node-pt").forEach(el => {
    el.addEventListener("click", () => showNode(Number(el.dataset.widx)));
  });
  showNode(coords.length - 1);
};

// =========================================================================
// 5. PROGRESS WAVEFORM + SUBJECT STRENGTH + WEEKLY XP LEAGUE
// =========================================================================
window.tsAwardXp = async function(points, reason = "Study Activity") {
  const uid = _proUid();
  if (!uid || points <= 0 || typeof window.rwaSecureFetch !== "function") return;
  try {
    const res = await window.rwaSecureFetch(`${window.NEW_PRO_API_BASE}/api/xp/add`, {
      method: "POST",
      body: { user_id: uid, points, reason }
    });
    if (res.ok && res.data && res.data.xp) {
      _proToast(`⚡ +${points} XP Earned (${res.data.xp.tier})!`, "success");
    }
  } catch {}
};

window.tsAddMistakeQuestions = function(wrongList, testMeta = {}) {
  if (!Array.isArray(wrongList) || !wrongList.length) return;
  wrongList.forEach(({ qObj, chosenOption }) => {
    if (!qObj) return;
    const qId = String(qObj.id || qObj.question_id || ("m_" + (qObj.question || "").slice(0, 28)));
    const entry = {
      qId, testId: String(testMeta.id || ""), testTitle: testMeta.title || "Mock Test",
      subject: qObj._sectionName || qObj.subject || "General",
      wrongAns: chosenOption, questionObj: qObj, savedAt: new Date().toLocaleDateString("en-IN")
    };
    const idx = window.SKY_PRO.mistake_bank.findIndex(m => String(m.qId) === qId);
    if (idx >= 0) window.SKY_PRO.mistake_bank[idx] = entry;
    else window.SKY_PRO.mistake_bank.unshift(entry);
  });
  window.SKY_PRO.mistake_bank = window.SKY_PRO.mistake_bank.slice(0, 250);
  saveSkyProStore();
};

window.tsAddFlashcard = function(front, back, subject = "Revision") {
  if (!front || !back) return;
  window.SKY_PRO.flashcards.unshift({ id: "fc_" + Date.now(), subject, front: front.trim(), back: back.trim() });
  saveSkyProStore();
  _proToast("🃏 Flashcard Saved in Vault!", "success");
};

window.renderSkyProProgressExtras = async function() {
  const attempts = Object.values((window.SKY && window.SKY.attemptedTests) || {});
  const last10 = attempts.slice(-10);
  const pts = last10.map((a, i) => {
    const scPct = Math.max(0, Math.min(100, Math.round((Number(a.score || 0) / (Number(a.maxMarks) || 100)) * 100)));
    return {
      label: `M${i + 1}`, value: scPct,
      detail: `${a.title}: Score ${a.score}/${a.maxMarks} (${scPct}%) • Accuracy ${Math.round(a.accuracy || 0)}%`
    };
  });
  window.renderSplineWaveformSvg("skyProgWaveContainer", "skyProgWaveReadout", pts);

  // Subject Strength Meter + 1-Click Weakest Booster
  const strCard = document.getElementById("skySubjectStrengthCard");
  const strBars = document.getElementById("skySubjectStrengthBars");
  if (strCard && strBars) {
    const bySub = {};
    attempts.forEach(a => {
      (a.sectionStats || []).forEach(s => {
        const nm = String(s.name || "General").trim();
        if (!bySub[nm]) bySub[nm] = { sum: 0, cnt: 0 };
        bySub[nm].sum += Number(s.accuracy || 0);
        bySub[nm].cnt += 1;
      });
    });
    const list = Object.entries(bySub).map(([sub, d]) => ({ sub, avg: Math.round(d.sum / d.cnt) })).sort((a, b) => a.avg - b.avg);
    if (list.length) {
      strCard.classList.remove("hidden");
      strBars.innerHTML = list.map((it, idx) => {
        const weak = idx === 0 || it.avg < 55;
        const barCls = it.avg >= 75 ? "bg-emerald-500" : (it.avg >= 50 ? "bg-amber-500" : "bg-rose-500");
        const safeSub = it.sub.replace(/'/g, "\\'");
        return `
          <div class="space-y-1 ${weak ? "p-2.5 rounded-xl bg-rose-50 border border-rose-200" : ""}">
            <div class="flex justify-between items-center gap-2 font-extrabold text-xs">
              <span class="truncate">${_proEsc(it.sub)} (${it.avg}%)</span>
              ${weak ? `<button onclick="launchWeakestBooster('${safeSub}')" class="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[10px] font-black border-0 cursor-pointer shrink-0">⚡ 10m Boost</button>` : ""}
            </div>
            <div class="w-full h-2 bg-slate-200 rounded-full overflow-hidden"><div class="h-full ${barCls}" style="width:${Math.max(5, it.avg)}%"></div></div>
          </div>`;
      }).join("");
    } else strCard.classList.add("hidden");
  }

  // Weekly XP League
  const xpList = document.getElementById("skyXpLeagueList");
  const xpBadge = document.getElementById("skyXpMyTierBadge");
  if (xpList && typeof window.rwaSecureFetch === "function") {
    try {
      const uid = _proUid();
      const res = await window.rwaSecureFetch(`${window.NEW_PRO_API_BASE}/api/xp/league?user_id=${encodeURIComponent(uid)}`);
      const lg = res.data && res.data.league;
      if (lg) {
        if (xpBadge && lg.my_stats) xpBadge.textContent = `${lg.my_stats.tier || "🥉 Bronze"} • ${lg.my_stats.weekly_xp || 0} XP`;
        const rows = lg.top_players || [];
        xpList.innerHTML = rows.length ? rows.slice(0, 10).map(p => {
          const isMe = uid && String(p.user_id) === String(uid);
          const medal = p.rank === 1 ? "🥇" : p.rank === 2 ? "🥈" : p.rank === 3 ? "🥉" : `#${p.rank}`;
          return `<div class="p-2.5 rounded-xl flex justify-between items-center text-xs ${isMe ? "bg-indigo-100 border border-indigo-400 font-black" : "bg-slate-50 border border-slate-200"}"><div class="flex items-center gap-2 min-w-0"><span class="font-black text-indigo-700 w-7">${medal}</span><span class="truncate font-bold">${_proEsc(p.name)}${isMe ? " (You)" : ""}</span></div><span class="px-2 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-black">${p.weekly_xp} XP</span></div>`;
        }).join("") : `<div class="text-center py-3 text-xs text-slate-400 font-bold">Mock test ya Rapid Quiz complete karke League mein aayein!</div>`;
      }
    } catch {}
  }
};

window.launchWeakestBooster = function(subName) {
  const low = String(subName || "").toLowerCase();
  let pool = (window.SKY_PRO.mistake_bank || [])
    .filter(m => !low || String(m.subject || "").toLowerCase().includes(low))
    .map(m => m.questionObj).filter(Boolean);
  if (!pool.length) pool = (window.SKY_PRO.mistake_bank || []).map(m => m.questionObj).filter(Boolean);
  if (!pool.length) return _proToast(`Pehle ${subName} ka mock test attempt karein!`, "warning");
  if (typeof window.launchCustomQuestionsTcs === "function") {
    window.launchCustomQuestionsTcs(`⚡ ${subName} 10-Min Booster`, pool.slice(0, 15), 10);
  }
};

// =========================================================================
// 6. PRO STUDY VAULT HUB (ALL MINI TEST PRO TOOLS INSIDE SKY PORTAL!)
// =========================================================================
window.renderProStudyVaultHub = function(box) {
  const mCnt = (window.SKY_PRO.mistake_bank || []).length;
  const fCnt = (window.SKY_PRO.flashcards || []).length;
  const tasks = window.SKY_PRO.planner_tasks || [];
  const tDone = tasks.filter(t => t.done).length;

  box.innerHTML = `
    <div class="sky-card p-5 text-center text-white space-y-2" style="background:linear-gradient(135deg,#f97316,#ef4444,#ec4899) !important;">
      <div class="text-xl font-black">⚡ Daily 5-Min Rapid Quiz</div>
      <div class="text-xs font-bold opacity-90">Rozana 5 sawal solve karein (+30 XP & Streak active rakhein)</div>
      <button onclick="openProVaultSubTool('rapid_quiz')" class="btn-3d-action mt-2 px-6 py-2.5 bg-white text-rose-600 font-black text-xs">Start Rapid Quiz ⚡</button>
    </div>

    <div class="grid grid-cols-2 gap-3">
      <div onclick="openProVaultSubTool('mistakes')" class="rwa-tile p-4">
        <div class="text-3xl">📕</div>
        <div class="font-black text-xs mt-1">Mistake Bank</div>
        <span class="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black">${mCnt} Qs</span>
      </div>
      <div onclick="openProVaultSubTool('custom_mock')" class="rwa-tile p-4">
        <div class="text-3xl">🛠️</div>
        <div class="font-black text-xs mt-1">Custom Mock Builder</div>
        <span class="text-[10px] font-bold text-slate-500">Mix Qs & Timer</span>
      </div>
      <div onclick="openProVaultSubTool('ca_capsules')" class="rwa-tile p-4">
        <div class="text-3xl">📰</div>
        <div class="font-black text-xs mt-1">Current Affairs & GK</div>
        <span class="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[10px] font-black">Daily Capsules</span>
      </div>
      <div onclick="openProVaultSubTool('flashcards')" class="rwa-tile p-4">
        <div class="text-3xl">🃏</div>
        <div class="font-black text-xs mt-1">3D Flip Flashcards</div>
        <span class="px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 text-[10px] font-black">${fCnt} Cards</span>
      </div>
      <div onclick="openProVaultSubTool('pomodoro')" class="rwa-tile p-4">
        <div class="text-3xl">🍅</div>
        <div class="font-black text-xs mt-1">Pomodoro Focus</div>
        <span class="text-[10px] font-bold text-slate-500">+25 XP • Rain Sound</span>
      </div>
      <div onclick="openProVaultSubTool('planner')" class="rwa-tile p-4">
        <div class="text-3xl">📅</div>
        <div class="font-black text-xs mt-1">Daily Study Planner</div>
        <span class="text-[10px] font-bold text-slate-500">${tasks.length ? `${tDone}/${tasks.length} Done` : "Add Targets"}</span>
      </div>
    </div>`;
};

window.openProVaultSubTool = async function(tool) {
  const box = document.getElementById("utilityBody");
  if (!box) return;
  const backHdr = `<button onclick="renderProStudyVaultHub(document.getElementById('utilityBody'))" class="btn-3d-action px-3.5 py-2 bg-slate-900 text-white font-black text-xs mb-1">← Back to Study Vault</button>`;

  if (tool === "rapid_quiz") {
    try {
      if (typeof window.rwaSecureFetch === "function") {
        const res = await window.rwaSecureFetch(`${window.NEW_PRO_API_BASE}/api/content/daily_quiz`);
        const qz = res.data && res.data.quiz;
        if (qz && Array.isArray(qz.questions) && qz.questions.length) {
          ACTIVE_RAPID_BANK = qz.questions;
          ACTIVE_RAPID_TITLE = qz.title || "Daily 5-Min Rapid Quiz";
        }
      }
    } catch {}
    renderSkyRapidQuiz(box, backHdr);
  } else if (tool === "mistakes") {
    const list = window.SKY_PRO.mistake_bank || [];
    box.innerHTML = backHdr + `
      <div class="flex justify-between items-center">
        <div class="font-black text-sm">📕 Mistake Bank (${list.length} Qs)</div>
        ${list.length ? `<button onclick="startMistakeBankReTest()" class="btn-3d-action px-3 py-1.5 bg-rose-600 text-white font-black text-xs">🔥 Re-Test All</button>` : ""}
      </div>
      ${list.length ? list.map((m, i) => `
        <div class="sky-card p-3.5 space-y-2 text-xs">
          <div class="flex justify-between items-center gap-2">
            <span class="px-2 py-0.5 rounded bg-rose-100 text-rose-800 text-[10px] font-black">${_proEsc(m.subject)} • ${_proEsc(m.testTitle)}</span>
            <button onclick="masterMistakeItem('${_proEsc(m.qId)}')" class="px-2 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-black text-[10px] border-0 cursor-pointer">✅ Mastered</button>
          </div>
          <div class="font-bold">Q${i + 1}. ${(m.questionObj && m.questionObj.question) || ""}</div>
          <details class="pt-1 border-t border-slate-100">
            <summary class="font-black text-blue-700 cursor-pointer">💡 View Solution</summary>
            <div class="mt-1.5 p-2.5 rounded-xl bg-sky-50"><b>Correct Option #${_proEsc((m.questionObj && m.questionObj.answer) || "1")}</b><div class="mt-1">${(m.questionObj && (m.questionObj.solution_text || m.questionObj.explanation)) || ""}</div></div>
          </details>
        </div>`).join("") : `<div class="sky-card p-8 text-center text-xs font-bold text-slate-400">Abhi koi mistake pending nahi hai! 🎉</div>`}`;
  } else if (tool === "custom_mock") {
    const mCnt = (window.SKY_PRO.mistake_bank || []).length;
    box.innerHTML = backHdr + `
      <div class="sky-card p-4 space-y-3">
        <div class="font-black text-base">🛠️ Custom Mock Builder</div>
        <div class="text-xs font-bold text-slate-500">Available Mistake Bank Questions: <b>${mCnt}</b></div>
        <div class="grid grid-cols-2 gap-2.5 text-xs">
          <div><label class="font-bold">Questions</label><input id="cmQCount" type="number" value="15" min="2" max="100" class="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 font-black"></div>
          <div><label class="font-bold">Time (Mins)</label><input id="cmQMins" type="number" value="15" min="2" max="120" class="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 font-black"></div>
        </div>
        <button onclick="launchBuiltCustomMock()" class="rwa-btn-blue text-xs py-3">🚀 Start Custom Mock</button>
      </div>`;
  } else if (tool === "ca_capsules") {
    box.innerHTML = backHdr + `<div class="sky-card p-6 text-center text-xs font-bold text-slate-500">🔄 Loading Daily Current Affairs...</div>`;
    try {
      const res = await window.rwaSecureFetch(`${window.NEW_PRO_API_BASE}/api/content/ca_capsules`);
      const caps = (res.data && res.data.capsules) || [];
      box.innerHTML = backHdr + (caps.length ? caps.map(c => `
        <div class="sky-card p-4 space-y-2 text-xs">
          <div class="flex justify-between items-center"><span class="px-2 py-0.5 rounded bg-blue-100 text-blue-800 text-[10px] font-black">${_proEsc(c.category || "Current Affairs")}</span><span class="text-[10px] text-slate-400">📅 ${_proEsc(c.date || c.created_at)}</span></div>
          <div class="font-black text-sm">${_proEsc(c.title)}</div>
          <ul class="list-disc pl-4 space-y-1 font-semibold">${(c.points || []).map(p => `<li>${_proEsc(p)}</li>`).join("")}</ul>
        </div>`).join("") : `<div class="sky-card p-8 text-center text-xs font-bold text-slate-400">Abhi koi CA Capsule publish nahi hua hai.</div>`);
    } catch {
      box.innerHTML = backHdr + `<div class="sky-card p-8 text-center text-xs font-bold text-slate-400">Current Affairs load nahi ho paye.</div>`;
    }
  } else if (tool === "flashcards") {
    renderSky3dFlashcards(box, backHdr);
  } else if (tool === "pomodoro") {
    renderSkyPomodoro(box, backHdr);
  } else if (tool === "planner") {
    renderSkyStudyPlanner(box, backHdr);
  }
};

function renderSkyRapidQuiz(box, backHdr) {
  const today = _proToday(), done = (window.SKY_PRO.daily_quiz_history || {})[today];
  if (done && _proRapidIdx === 0 && !_proRapidAnswered) {
    box.innerHTML = backHdr + `<div class="sky-card p-6 text-center space-y-3"><div class="text-4xl">🏆</div><div class="font-black text-lg">${_proEsc(ACTIVE_RAPID_TITLE)} Done!</div><div class="text-2xl font-black text-emerald-600">${done.score} / ${done.total}</div><button onclick="restartSkyRapid()" class="rwa-btn-blue text-xs py-2.5">🔄 Play Again</button></div>`;
    return;
  }
  const q = ACTIVE_RAPID_BANK[_proRapidIdx] || DEFAULT_RAPID_QUIZ[0];
  box.innerHTML = backHdr + `
    <div class="sky-card p-4 space-y-3">
      <div class="flex justify-between text-xs font-black"><span class="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900">⚡ Q${_proRapidIdx + 1}/${ACTIVE_RAPID_BANK.length}</span><span class="text-emerald-600">Score: ${_proRapidScore}</span></div>
      <div class="p-3.5 rounded-2xl bg-sky-50 font-extrabold text-sm text-slate-900">${_proEsc(q.q)}</div>
      <div id="skyRapidOpts" class="space-y-2">${(q.opts || []).map((o, idx) => `<button onclick="answerSkyRapid(${idx})" class="w-full text-left p-3 rounded-xl bg-white border-2 border-slate-200 font-bold text-xs text-slate-900 cursor-pointer">${["A", "B", "C", "D"][idx]}. ${_proEsc(o)}</button>`).join("")}</div>
      <div id="skyRapidExp" class="hidden p-3 rounded-xl bg-emerald-50 text-xs font-bold text-emerald-900"></div>
      <button id="skyRapidNextBtn" onclick="nextSkyRapid()" class="hidden rwa-btn-blue text-xs py-2.5">Next ➔</button>
    </div>`;
}
window.restartSkyRapid = function() { _proRapidIdx = 0; _proRapidScore = 0; _proRapidAnswered = false; delete window.SKY_PRO.daily_quiz_history[_proToday()]; saveSkyProStore(); openProVaultSubTool("rapid_quiz"); };
window.answerSkyRapid = function(chosen) {
  if (_proRapidAnswered) return;
  _proRapidAnswered = true;
  const q = ACTIVE_RAPID_BANK[_proRapidIdx];
  document.querySelectorAll("#skyRapidOpts button").forEach((b, i) => {
    if (i === Number(q.ans)) b.className = "w-full text-left p-3 rounded-xl bg-emerald-100 border-2 border-emerald-500 text-emerald-950 font-black text-xs";
    else if (i === chosen) b.className = "w-full text-left p-3 rounded-xl bg-rose-100 border-2 border-rose-500 text-rose-950 font-black text-xs";
  });
  if (chosen === Number(q.ans)) _proRapidScore++;
  const exp = document.getElementById("skyRapidExp"); exp.textContent = "💡 " + (q.exp || ""); exp.classList.remove("hidden");
  const nxt = document.getElementById("skyRapidNextBtn"); nxt.textContent = _proRapidIdx === ACTIVE_RAPID_BANK.length - 1 ? "🏁 Finish Quiz" : "Next ➔"; nxt.classList.remove("hidden");
};
window.nextSkyRapid = function() {
  _proRapidAnswered = false;
  if (_proRapidIdx < ACTIVE_RAPID_BANK.length - 1) { _proRapidIdx++; openProVaultSubTool("rapid_quiz"); }
  else {
    window.SKY_PRO.daily_quiz_history[_proToday()] = { score: _proRapidScore, total: ACTIVE_RAPID_BANK.length };
    saveSkyProStore();
    window.tsAwardXp(20 + (_proRapidScore * 5), "Daily Rapid Quiz");
    _proRapidIdx = 0;
    openProVaultSubTool("rapid_quiz");
  }
};

window.masterMistakeItem = function(qId) {
  window.SKY_PRO.mistake_bank = (window.SKY_PRO.mistake_bank || []).filter(m => String(m.qId) !== String(qId));
  saveSkyProStore();
  openProVaultSubTool("mistakes");
  _proToast("✅ Marked as Mastered!", "success");
};
window.startMistakeBankReTest = function() {
  const qs = (window.SKY_PRO.mistake_bank || []).map(m => m.questionObj).filter(Boolean);
  if (qs.length && typeof window.launchCustomQuestionsTcs === "function") {
    window.launchCustomQuestionsTcs("❌ Mistake Bank Re-Test", qs, Math.max(5, Math.ceil(qs.length * 0.8)));
  }
};
window.launchBuiltCustomMock = function() {
  const cnt = Math.max(2, parseInt(document.getElementById("cmQCount")?.value || "15", 10));
  const mins = Math.max(2, parseInt(document.getElementById("cmQMins")?.value || "15", 10));
  const pool = (window.SKY_PRO.mistake_bank || []).map(m => m.questionObj).filter(Boolean).sort(() => Math.random() - 0.5).slice(0, cnt);
  if (!pool.length) return _proToast("Pehle kuch Mock Tests attempt karein!", "warning");
  if (typeof window.launchCustomQuestionsTcs === "function") window.launchCustomQuestionsTcs(`🛠️ Custom Mock (${pool.length} Qs)`, pool, mins);
};

function renderSky3dFlashcards(box, backHdr) {
  const cards = window.SKY_PRO.flashcards || [];
  if (_proFcIdx >= cards.length) _proFcIdx = 0;
  const cur = cards[_proFcIdx];
  box.innerHTML = backHdr + `
    ${cur ? `
      <div class="flashcard-stage" onclick="this.classList.toggle('flipped')">
        <div class="flashcard-inner">
          <div class="flashcard-face flashcard-front">
            <span class="px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-black mb-2">${_proEsc(cur.subject)} • TAP TO FLIP</span>
            <div class="font-black text-base leading-snug">${_proEsc(cur.front)}</div>
            <div class="text-[10px] opacity-80 mt-2">${_proFcIdx + 1} / ${cards.length}</div>
          </div>
          <div class="flashcard-face flashcard-back">
            <span class="px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-black mb-2">ANSWER / TRICK</span>
            <div class="font-black text-base leading-snug">${_proEsc(cur.back)}</div>
          </div>
        </div>
      </div>
      <div class="grid grid-cols-3 gap-2">
        <button onclick="stepSkyFc(-1)" class="btn-3d-action py-2.5 bg-slate-900 text-white font-black text-xs">← Prev</button>
        <button onclick="delSkyFc()" class="btn-3d-action py-2.5 bg-rose-100 text-rose-700 font-black text-xs">🗑 Del</button>
        <button onclick="stepSkyFc(1)" class="rwa-btn-blue py-2.5 text-xs">Next →</button>
      </div>` : ""}
    <div class="sky-card p-4 space-y-2 text-xs">
      <div class="font-black text-sm">➕ Add Flashcard</div>
      <input id="skyFcSub" type="text" placeholder="Subject" class="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold">
      <input id="skyFcFront" type="text" placeholder="Front: Question / Formula" class="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold">
      <textarea id="skyFcBack" rows="2" placeholder="Back: Answer / Short Trick" class="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold"></textarea>
      <button onclick="addSkyFc()" class="rwa-btn-blue py-2.5 text-xs">💾 Save Card</button>
    </div>`;
}
window.stepSkyFc = function(d) { const l = (window.SKY_PRO.flashcards || []).length; if (!l) return; _proFcIdx = (_proFcIdx + d + l) % l; openProVaultSubTool("flashcards"); };
window.delSkyFc = function() { if (!(window.SKY_PRO.flashcards || []).length) return; window.SKY_PRO.flashcards.splice(_proFcIdx, 1); saveSkyProStore(); openProVaultSubTool("flashcards"); };
window.addSkyFc = function() {
  const s = document.getElementById("skyFcSub")?.value.trim() || "General";
  const f = document.getElementById("skyFcFront")?.value.trim();
  const b = document.getElementById("skyFcBack")?.value.trim();
  if (!f || !b) return _proToast("Front aur Back dono bharein.", "warning");
  window.tsAddFlashcard(f, b, s);
  _proFcIdx = 0;
  openProVaultSubTool("flashcards");
};

function renderSkyPomodoro(box, backHdr) {
  const m = String(Math.floor(_proPomo.secondsLeft / 60)).padStart(2, "0");
  const s = String(_proPomo.secondsLeft % 60).padStart(2, "0");
  box.innerHTML = backHdr + `
    <div class="sky-card p-5 text-center space-y-4">
      <div class="font-black text-base">🍅 Pomodoro Focus Timer</div>
      <div class="flex justify-center gap-2">
        <button onclick="setSkyPomo(25)" class="cat-pill ${_proPomo.mode === "25" ? "active" : ""}">25m Focus</button>
        <button onclick="setSkyPomo(50)" class="cat-pill ${_proPomo.mode === "50" ? "active" : ""}">50m Deep</button>
        <button onclick="setSkyPomo(5)" class="cat-pill ${_proPomo.mode === "5" ? "active" : ""}">5m Break</button>
      </div>
      <div id="skyPomoClock" class="text-5xl font-black font-mono tracking-wider py-2">${m}:${s}</div>
      <div class="flex gap-2">
        <button onclick="toggleSkyPomo()" class="rwa-btn-blue flex-1 py-3 text-sm">${_proPomo.running ? "⏸ Pause" : "▶ Start Focus"}</button>
        <button onclick="setSkyPomo(parseInt(_proPomo.mode)||25)" class="btn-3d-action px-4 bg-slate-200 text-slate-900 font-black">🔄</button>
      </div>
      <div class="flex items-center justify-between pt-2 border-t border-slate-200 text-xs">
        <span class="font-black">🌧️ Soft Rain Study Sound</span>
        <button onclick="toggleSkyRain()" class="btn-3d-action px-4 py-1.5 font-black text-xs ${_proPomo.soundOn ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-800"}">${_proPomo.soundOn ? "ON" : "OFF"}</button>
      </div>
    </div>`;
}
window.setSkyPomo = function(mins) { if (_proPomo.interval) clearInterval(_proPomo.interval); _proPomo.running = false; _proPomo.mode = String(mins); _proPomo.secondsLeft = mins * 60; openProVaultSubTool("pomodoro"); };
window.toggleSkyPomo = function() {
  if (_proPomo.running) { clearInterval(_proPomo.interval); _proPomo.running = false; openProVaultSubTool("pomodoro"); return; }
  _proPomo.running = true;
  _proPomo.interval = setInterval(() => {
    if (_proPomo.secondsLeft <= 0) {
      clearInterval(_proPomo.interval); _proPomo.running = false;
      const mins = parseInt(_proPomo.mode, 10) || 25;
      if (mins >= 15) window.tsAwardXp(mins >= 45 ? 45 : 25, `Pomodoro ${mins}m`);
      _proToast("🎉 Focus Session Complete!", "success");
      openProVaultSubTool("pomodoro");
      return;
    }
    _proPomo.secondsLeft--;
    const clk = document.getElementById("skyPomoClock");
    if (clk) clk.textContent = `${String(Math.floor(_proPomo.secondsLeft / 60)).padStart(2, "0")}:${String(_proPomo.secondsLeft % 60).padStart(2, "0")}`;
  }, 1000);
  openProVaultSubTool("pomodoro");
};
window.toggleSkyRain = function() {
  if (_proPomo.soundOn) { try { _proPomo.noiseNode.stop(); _proPomo.audioCtx.close(); } catch {} _proPomo.soundOn = false; openProVaultSubTool("pomodoro"); return; }
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext, ctx = new Ctx(), buf = ctx.createBuffer(1, 2 * ctx.sampleRate, ctx.sampleRate), out = buf.getChannelData(0);
    let last = 0; for (let i = 0; i < out.length; i++) { const w = Math.random() * 2 - 1; out[i] = ((last + 0.02 * w) / 1.02) * 0.25; last = out[i] * 4; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const gain = ctx.createGain(); gain.gain.value = 0.16; src.connect(gain); gain.connect(ctx.destination); src.start(0);
    _proPomo.audioCtx = ctx; _proPomo.noiseNode = src; _proPomo.soundOn = true;
    openProVaultSubTool("pomodoro");
  } catch {}
};

function renderSkyStudyPlanner(box, backHdr) {
  const tasks = window.SKY_PRO.planner_tasks || [];
  const done = tasks.filter(t => t.done).length;
  const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  box.innerHTML = backHdr + `
    <div class="sky-card p-4 space-y-3">
      <div class="flex justify-between items-center"><div class="font-black text-sm">📅 Daily Study Planner</div><span class="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-black">${done}/${tasks.length} (${pct}%)</span></div>
      <div class="flex gap-2">
        <input id="skyPlanInp" type="text" placeholder="e.g. Maths 2 Classes + 1 Full Mock" onkeydown="if(event.key==='Enter') addSkyPlanTask()" class="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold">
        <button onclick="addSkyPlanTask()" class="rwa-btn-blue px-4 py-2 text-xs" style="width:auto;">➕</button>
      </div>
      <div class="space-y-2">${tasks.length ? tasks.map(t => `<div class="p-2.5 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-between gap-2 text-xs text-slate-900"><label class="flex items-center gap-2 flex-1 font-bold ${t.done ? "line-through opacity-55" : ""}"><input type="checkbox" ${t.done ? "checked" : ""} onchange="togSkyPlanTask('${_proEsc(t.id)}')" class="w-4 h-4 accent-emerald-600"><span>${_proEsc(t.text)}</span></label><button onclick="delSkyPlanTask('${_proEsc(t.id)}')" class="bg-transparent border-0 text-rose-600 font-black cursor-pointer">✕</button></div>`).join("") : `<div class="text-center py-5 text-xs text-slate-400 font-bold">Aaj ka study target add karein.</div>`}</div>
    </div>`;
}
window.addSkyPlanTask = function() { const v = document.getElementById("skyPlanInp")?.value.trim(); if (!v) return; window.SKY_PRO.planner_tasks.unshift({ id: "tp_" + Date.now(), text: v, done: false }); saveSkyProStore(); openProVaultSubTool("planner"); };
window.togSkyPlanTask = function(id) { const t = window.SKY_PRO.planner_tasks.find(x => x.id === id); if (t) t.done = !t.done; saveSkyProStore(); openProVaultSubTool("planner"); };
window.delSkyPlanTask = function(id) { window.SKY_PRO.planner_tasks = window.SKY_PRO.planner_tasks.filter(x => x.id !== id); saveSkyProStore(); openProVaultSubTool("planner"); };

// =========================================================================
// 7. 1-V-1 FRIEND CHALLENGE BANNER + SMART JITTER HEARTBEAT (90-120s)
// =========================================================================
async function checkIncomingSkyChallenge() {
  const cid = (new URLSearchParams(window.location.search).get("challenge") || "").trim();
  if (!cid || typeof window.rwaSecureFetch !== "function") return;
  try {
    const res = await window.rwaSecureFetch(`${window.NEW_PRO_API_BASE}/api/challenge/${encodeURIComponent(cid)}`);
    const ch = res.data && res.data.challenge;
    if (!ch) return;
    window.ACTIVE_CHALLENGE = ch;
    const b = document.getElementById("skyIncomingChallengeBanner");
    if (!b) return;
    b.innerHTML = `
      <div class="min-w-0 flex-1">
        <span class="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[9px] font-black">⚔️ 1-V-1 FRIEND CHALLENGE</span>
        <div class="font-black text-xs mt-1 truncate">${_proEsc(ch.challenger_name)} challenged you!</div>
        <div class="text-[11px] font-bold opacity-80">Beat ${ch.challenger_score}/${ch.max_marks} (${ch.challenger_accuracy}% Acc)</div>
      </div>
      <button onclick="acceptSkyFriendChallenge()" class="rwa-btn-blue px-3.5 py-2 text-xs shrink-0" style="width:auto;">⚔️ Accept →</button>`;
    b.classList.remove("hidden");
  } catch {}
}

window.acceptSkyFriendChallenge = function() {
  const ch = window.ACTIVE_CHALLENGE;
  if (!ch || !ch.test_id || typeof window.launchSkyTcsExam !== "function") return;
  window.launchSkyTcsExam({
    id: String(ch.test_id), test_id: String(ch.test_id),
    seriesId: String(ch.series_id || ""), series_id: String(ch.series_id || ""),
    title: ch.test_title || `Challenge #${ch.test_id}`,
    marks: String(ch.max_marks || 100), time: "60"
  });
};

window.startSkySmartHeartbeat = function() {
  if (_skyHeartbeatTimer) clearTimeout(_skyHeartbeatTimer);
  const schedule = () => {
    const ms = (90 + Math.floor(Math.random() * 31)) * 1000;
    _skyHeartbeatTimer = setTimeout(ping, ms);
  };
  const ping = async () => {
    if (document.hidden) { schedule(); return; }
    const uid = _proUid();
    const sid = localStorage.getItem("rwa_session_id_v1") || "";
    if (!uid || !sid || typeof window.rwaSecureFetch !== "function") { schedule(); return; }
    const hp11Base = (localStorage.getItem("rwa_dyn_hp11_url") || "https://rwaweb-hp11.onrender.com").trim().replace(/\/+$/, "");
    try {
      const res = await window.rwaSecureFetch(`${hp11Base}/api/heartbeat`, {
        method: "POST",
        body: { user_id: uid, current_page: `Sky: ${(window.SKY && window.SKY.activeView) || "home"}`, session_id: sid }
      });
      if (res && res.ok && res.data && res.data.valid === false && res.data.reason === "force_logout") {
        if (typeof window.triggerSkyExpiredRelogin === "function") {
          window.triggerSkyExpiredRelogin(res.data.message || "Admin ne session logout kiya hai.");
        }
        return;
      }
    } catch {}
    schedule();
  };
  ping();
};

// Boot Pro Suite UI cleanly
(function initSkyProSuite() {
  applySavedBackground();
  renderTargetExamCountdownCard();
  checkIncomingSkyChallenge();
  window.startSkySmartHeartbeat();
})();

// =========================================================================
// 8. UNIVERSAL 3D TACTILE PRESS PHYSICS + SUBTLE HAPTIC FEEDBACK (ANDROID/WEB)
//    Guarantees every quick mobile tap visibly pushes the 3D button down!
// =========================================================================
(function init3dTactilePressPhysics() {
  const SELECTOR = [
    ".rwa-btn-blue", ".rwa-purple-btn", ".btn-3d-action", ".rwa-tile",
    ".rwa-icon-btn", ".pill-tab", ".cat-pill", ".status-pill-btn",
    ".bg-swatch-btn", ".center-ctrl-btn",
    "button.bg-blue-600", "button.bg-blue-700", "button.bg-emerald-600",
    "button.bg-orange-500", "button.bg-orange-600", "button.bg-pink-600",
    "button.bg-rose-600", "button.bg-sky-600", "button.bg-slate-900",
    "button.bg-slate-800", "button.bg-slate-700",
    ".sky-card[onclick]", "button.sky-card", "a.sky-card",
    "#viewHome button.rounded-full"
  ].join(",");

  let activeEl = null;
  let downTs = 0;
  let releaseTimer = null;

  function releaseNow() {
    if (releaseTimer) { clearTimeout(releaseTimer); releaseTimer = null; }
    if (activeEl) {
      activeEl.classList.remove("sky-3d-pressed");
      activeEl = null;
    }
  }

  function handleDown(ev) {
    const target = ev.target && ev.target.closest ? ev.target.closest(SELECTOR) : null;
    if (!target || target.disabled) return;
    releaseNow();
    activeEl = target;
    downTs = Date.now();
    target.classList.add("sky-3d-pressed");
    try {
      if (navigator.vibrate) navigator.vibrate(10);
    } catch {}
  }

  function handleUp() {
    if (!activeEl) return;
    const elapsed = Date.now() - downTs;
    const minHoldMs = 105; // Keep physical press visible even on fast finger tap!
    if (elapsed < minHoldMs) {
      const elRef = activeEl;
      releaseTimer = setTimeout(() => {
        elRef.classList.remove("sky-3d-pressed");
        if (activeEl === elRef) activeEl = null;
      }, minHoldMs - elapsed);
    } else {
      releaseNow();
    }
  }

  document.addEventListener("pointerdown", handleDown, { passive: true });
  document.addEventListener("pointerup", handleUp, { passive: true });
  document.addEventListener("pointercancel", releaseNow, { passive: true });
  window.addEventListener("scroll", releaseNow, { passive: true });
})();
