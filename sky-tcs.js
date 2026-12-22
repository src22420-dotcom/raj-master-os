// =========================================================================
// RAJ PROJECT — PERMANENT FIXED TCS CBT ENGINE | sky-tcs.js
// Exact tcs-engine_2.js Architecture + Permanent Section Name Fix:
//  - Exact Multi-Worker terms.json / attempt.json + Auto __NEXT_DATA__ buildId
//  - Exact Cloud Vault (pdfsownlaoder) + Secondary Vault + Local IDB Cache
//  - Zero Duplicate "Computer" / "Section 209" Bug (Strict Word-Boundary Scorer)
//  - Optional Subjects, Sectional Timing, Pause/Resume, Strict Real-Exam Mode,
//    Night Exam, 4-Colour Heatmap, Cut-Off, All-India Leaderboard & PNG Scorecard
// =========================================================================

let NEXT_BUILD_ID = localStorage.getItem("rwa_next_build_id") || "TDvVxPHlB8LGPavKJeaEV";
const RWA_V1_RAW_PROXY = "https://wild-surf-3c1b.miniappr22.workers.dev/proxy?url=";
const RWA_TERMS_WORKERS = [
  "https://test.src22420.workers.dev/?url=",
  "https://wild-surf-3c1b.miniappr22.workers.dev/proxy?url=",
  "https://proplayer.allswbatch22.workers.dev/proxy?url="
];
const SKY_RAW_PROXY_URL = RWA_V1_RAW_PROXY;
const PAUSED_TESTS_STORAGE_KEY = "rwa_paused_tests_v1";
const SKY_OFFLINE_SUBMIT_QUEUE_KEY = "rwa_offline_submit_queue_v1";
const SKY_VAULT_BACKEND_BASE = "https://pdfsownlaoder.onrender.com";
const _workerDownUntil = {};

(function injectExactTcsStyles() {
  if (document.getElementById("tcs-exact-fix-styles")) return;
  const st = document.createElement("style");
  st.id = "tcs-exact-fix-styles";
  st.innerHTML = `
    .tcs-sec-heading { font-size: 15px; font-weight: 800; color: #1a237e; margin: 10px 0 12px 0; padding-bottom: 8px; border-bottom: 1px solid #e2e8f0; display: flex; align-items: center; gap: 6px; }
    #subjects-selection-container { display: flex !important; flex-direction: column !important; gap: 10px !important; position: relative !important; width: 100% !important; margin-bottom: 14px !important; }
    .tcs-sub-row { position: relative !important; width: 100% !important; display: flex !important; justify-content: space-between !important; align-items: center !important; padding: 13px 15px !important; border-radius: 12px !important; font-size: 14px !important; transition: all 0.18s ease !important; margin: 0 !important; }
    .tcs-sub-row.fixed-sub { background: #e0f2fe !important; border: 1.5px solid #bae6fd !important; }
    .tcs-sub-row.opt-sub { background: #ffffff !important; border: 1.5px solid #cbd5e1 !important; cursor: pointer !important; }
    .tcs-sub-row.opt-sub.selected { background: #dcfce7 !important; border: 2px solid #22c55e !important; }
    .tcs-sub-left { display: flex !important; align-items: center !important; gap: 9px !important; font-weight: 800 !important; color: #0f172a !important; text-align: left !important; line-height: 1.35 !important; }
    .tcs-sub-pill { background: rgba(255,255,255,0.85) !important; color: #1e293b !important; font-size: 12px !important; font-weight: 800 !important; padding: 4px 11px !important; border-radius: 14px !important; white-space: nowrap !important; flex-shrink: 0 !important; }
    .tcs-opt-heading { font-size: 14px !important; font-weight: 900 !important; color: #0f172a !important; margin: 10px 0 4px 0 !important; }

    .tcs-q-text, .sol-q-txt, .fs-q-txt, .fs-exp-text { font-size: 16.5px; line-height: 1.7 !important; color: #0f172a; font-weight: 600 !important; word-break: break-word !important; }
    .tcs-q-para { margin: 0 0 10px 0 !important; padding: 0 !important; display: block !important; line-height: 1.7 !important; }
    .tcs-q-para:last-child { margin-bottom: 0 !important; }
    .tcs-q-text p, .sol-q-txt p, .fs-q-txt p, .fs-exp-text p { margin: 0 0 8px 0 !important; padding: 0 !important; line-height: 1.7 !important; }
    .tcs-q-text p:last-child, .sol-q-txt p:last-child, .fs-q-txt p:last-child, .fs-exp-text p:last-child { margin-bottom: 0 !important; }
    #live-test-screen .tcs-option p, #live-test-screen .tcs-option div, .fs-opt p, .fs-opt div { margin: 0 !important; padding: 0 !important; display: inline !important; line-height: 1.5 !important; }
    .tcs-opt-letter { font-weight: 900 !important; color: #1e293b !important; margin-right: 12px !important; min-width: 22px !important; flex-shrink: 0 !important; }
    .tcs-option.selected .tcs-opt-letter { color: #2563eb !important; }
    .tcs-fullscreen-shell.tcs-night-exam .tcs-opt-letter { color: #38bdf8 !important; }

    .tcs-q-text mjx-container, .sol-q-txt mjx-container, .fs-q-txt mjx-container, .fs-exp-text mjx-container,
    .tcs-option mjx-container, .fs-opt mjx-container,
    mjx-container[jax="CHTML"], mjx-container[display="true"],
    .MathJax, .math-tex, math, .katex, .katex-html {
      display: inline-block !important; vertical-align: middle !important; margin: 0 2px !important; padding: 0 !important; line-height: 1.2 !important; text-align: left !important; font-style: normal !important;
    }
    .tcs-q-text img, .sol-q-txt img, .fs-q-txt img, .fs-exp-text img,
    .tcs-option img, .fs-opt img, .tcs-q-text svg, .sol-q-txt svg, .fs-q-txt svg, .fs-exp-text svg {
      display: inline-block !important; vertical-align: middle !important; max-width: 100% !important; height: auto !important; margin: 2px 3px !important;
    }
    .tcs-modal-backdrop { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.72); backdrop-filter: blur(4px); z-index: 999999; display: flex; align-items: center; justify-content: center; padding: 16px; }
    .tcs-modal-card { background: #ffffff; width: 100%; max-width: 390px; border-radius: 22px; padding: 22px 20px; box-shadow: 0 20px 45px rgba(0,0,0,0.35); text-align: center; color: #0f172a; }
  `;
  document.head.appendChild(st);
})();

let tcsState = {
  activeTestKey: null,
  testMeta: null,
  pagePropsMeta: null,
  isCustomMode: false,
  strictMode: false,
  fiveMinWarned: false,
  rawAllQuestions: [],
  allParsedSections: [],
  selectedOptionalByGroup: {},
  activeSections: [],
  questions: [],
  currentQIdx: 0,
  responses: {},
  activeSectionIndex: 0,
  timerInterval: null,
  secondsLeft: 0,
  isSectionalTiming: false,
  isPartSwitchingRestricted: false,
  sectionTimeAllocated: [],
  sectionSecondsLeft: [],
  isSubmitted: false,
  lang: "en",
  fontSizePx: Number(localStorage.getItem("rwa_tcs_font_px") || 16),
  tabSwitchWarnings: 0,
  activeSolFilter: "all",
  activeFullSolIdx: 0,
  lastSubmittedScore: 0,
  lastMaxMarks: 0,
  lastAccuracy: 0,
  lastTotalSpentSec: 0,
  lastRankStr: "--",
  lastPercStr: "--",
  lastCounts: { correct: 0, incorrect: 0, unattempted: 0 },
  lastWrongQuestions: []
};
window.tcsState = tcsState;

function _tcsToast(msg, type = "info") {
  if (typeof window.skyToast === "function") window.skyToast(msg, type);
}

function _tcsEsc(s) {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function stripPlainText(html) {
  if (!html) return "";
  return String(html).replace(/<style[^>]*>[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/gi, " ").replace(/\s+/g, " ").trim();
}

function playSubtleBeep() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 880;
    gain.gain.value = 0.12;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    setTimeout(() => { try { osc.stop(); ctx.close(); } catch {} }, 280);
  } catch {}
}

function isGenericSectionName(name) {
  const s = String(name || "").trim();
  return !s || /^(section|part|subject)\s*#?\s*\d+$/i.test(s) || /^\d+$/.test(s);
}

// =========================================================================
// 1. STRICT SCORING-BASED SUBJECT RESOLVER (ONLY IF UPSTREAM TITLE MISSING)
//    Fixes "Computer / Computer / Computer" bug permanently:
//    - Uses strict \b word boundaries + per-question scoring
//    - Guarantees UNIQUE subject names across sections (never duplicates!)
// =========================================================================
function scoreSectionSubjects(questions) {
  const scores = {
    "Mathematics": 0,
    "Reasoning": 0,
    "General Awareness": 0,
    "English": 0,
    "Hindi": 0,
    "Computer": 0
  };
  let totalHindiChars = 0, totalLatinChars = 0;

  const sampleQs = (questions || []).slice(0, 25);
  sampleQs.forEach(q => {
    const plain = stripPlainText(`${q.question || q.question_text || ""} ${q.option_1 || ""} ${q.option_2 || ""} ${q.option_3 || ""} ${q.option_4 || ""}`);
    const low = plain.toLowerCase();

    for (let i = 0; i < plain.length; i++) {
      const c = plain.charCodeAt(i);
      if (c >= 0x0900 && c <= 0x097F) totalHindiChars++;
      else if ((c >= 65 && c <= 90) || (c >= 97 && c <= 122)) totalLatinChars++;
    }

    // Mathematics (strict word boundaries + Hindi math keywords)
    if (/\b(ratio|proportion|compound interest|simple interest|profit|loss|discount|average|lcm|hcf|trigonometry|cylinder|sphere|cone|cuboid|perimeter|radius|diameter|quadratic|polynomial|equation|speed|train|downstream|upstream|cistern|percentage|fraction|decimal|remainder|divisible|median|simplify|find the value|interest|principal|cost price|selling price|marked price)\b/i.test(low) ||
        /(अनुपात|चक्रवृद्धि ब्याज|साधारण ब्याज|लाभ|हानि|बट्टा|औसत|प्रतिशत|क्षेत्रफल|आयतन|त्रिज्या|व्यास|समीकरण|चाल|दूरी|क्रय मूल्य|विक्रय मूल्य|अंकित मूल्य|मान ज्ञात|सरल कीजिए|विभाज्य|ल\.स\.|म\.स\.)/.test(plain)) {
      scores["Mathematics"] += 3;
    }
    if (/[÷×√∑π]|(?:\d+\s*[%₹])|(?:\b\d+\s*:\s*\d+\b)/.test(plain)) {
      scores["Mathematics"] += 1;
    }

    // Reasoning (strict word boundaries + Hindi reasoning keywords)
    if (/\b(coded as|certain code|code language|mirror image|water image|syllogism|blood relation|seating arrangement|circular table|missing number|next term|odd one out|venn diagram|dice|statements?|conclusions?|related to|same way|letter-cluster|alphabetical order|interchanging|mathematical signs|father of|mother of|sister of|brother of|facing north|facing south)\b/i.test(low) ||
        /(कथन|निष्कर्ष|दर्पण प्रतिबिंब|जल प्रतिबिंब|कोड भाषा|कूट भाषा|श्रृंखला|लुप्त संख्या|असंगत|वेन आरेख|पासा|रक्त संबंध|बैठने की व्यवस्था|अक्षर-समूह|गणितीय चिह्नों|बायें|दायें|उत्तर की ओर|दक्षिण की ओर)/.test(plain)) {
      scores["Reasoning"] += 3;
    }

    // General Awareness / GK / GS
    if (/\b(constitution|article\s+\d+|amendment|parliament|supreme court|president of india|prime minister|governor|rbi|niti aayog|five year plan|river|tributary|mountain|national park|biosphere|battle of|dynasty|empire|mughal|maurya|gupta|harappa|indus valley|vitamin|deficiency|photosynthesis|chromosome|mitochondria|si unit|atomic number|periodic table|isotope|ph value|nobel prize|olympics|census|festival|classical dance|folk dance|unesco|headquarters|capital of|ministry|planet|satellite)\b/i.test(low) ||
        /(संविधान|अनुच्छेद|संशोधन|संसद|उच्चतम न्यायालय|राष्ट्रपति|प्रधानमंत्री|राज्यपाल|नदी|पर्वत|राष्ट्रीय उद्यान|युद्ध|वंश|साम्राज्य|विटामिन|कोशिका|एसआई मात्रक|परमाणु क्रमांक|आवर्त सारणी|नोबेल पुरस्कार|जनगणना|शास्त्रीय नृत्य|मुख्यालय|राजधानी|मंत्रालय|ग्रह|उपग्रह)/.test(plain)) {
      scores["General Awareness"] += 3;
    }

    // English Language
    if (/\b(synonym|antonym|idiom|one word|misspelt|incorrectly spelt|grammatical error|fill in the blank|most appropriate option|passive voice|active voice|indirect speech|direct speech|reported speech|cloze test|spelling)\b/i.test(low)) {
      scores["English"] += 4;
    }

    // Hindi Language
    if (/(विलोम|पर्यायवाची|मुहावरा|लोकोक्ति|वर्तनी|अनेकार्थी|वाक्यांश|रिक्त स्थान|तत्सम|तद्भव|संधि|समास|शुद्ध वाक्य|अशुद्ध वाक्य|गद्यांश|विशेषण|सर्वनाम|अलंकार)/.test(plain)) {
      scores["Hindi"] += 4;
    }

    // Computer (STRICT word boundaries — NEVER matches "from" or "diagram"!)
    if (/\b(ms excel|ms word|ms powerpoint|microsoft excel|microsoft word|ctrl\s*\+|shortcut key|operating system|ip address|motherboard|compiler|assembler|firewall|malware|phishing|spreadsheet|worksheet|formula bar|cpu|alu|ram|rom|lan|wan|http|html|url|browser|hard disk|keyboard|mouse|printer|database|sql|binary|kilobyte|megabyte|gigabyte)\b/i.test(low) ||
        /(कंप्यूटर|कीबोर्ड|मदरबोर्ड|ऑपरेटिंग सिस्टम|एमएस वर्ड|एमएस एक्सेल|शॉर्टकट कुंजी|इंटरनेट|ब्राउज़र|फ़ायरवॉल|सॉफ्टवेयर|हार्डवेयर)/.test(plain)) {
      scores["Computer"] += 3;
    }
  });

  // Penalize English/Hindi if bilingual paper (both Hindi & English present in questions)
  const totalChars = totalHindiChars + totalLatinChars || 1;
  const hindiRatio = totalHindiChars / totalChars;
  const latinRatio = totalLatinChars / totalChars;
  if (hindiRatio > 0.78 && scores["Hindi"] >= 4) scores["Hindi"] += 10;
  if (latinRatio > 0.85 && scores["English"] >= 4) scores["English"] += 10;
  // Computer needs genuine multi-question evidence (at least 3 questions = score >= 9)
  if (scores["Computer"] < 9) scores["Computer"] = 0;

  return scores;
}

function assignFallbackNamesToGenericSections(parsedSections) {
  const usedNames = new Set();
  parsedSections.forEach(s => {
    if (!isGenericSectionName(s.name)) usedNames.add(s.name.toLowerCase());
  });

  const genericList = parsedSections.filter(s => isGenericSectionName(s.name));
  if (!genericList.length) return;

  // Compute score matrix for all generic sections
  const candidates = genericList.map(sec => ({
    sec,
    scores: scoreSectionSubjects(sec.questions)
  }));

  // Greedy highest-score unique assignment so no two sections ever get the same subject name!
  const remaining = new Set(candidates);
  while (remaining.size > 0) {
    let bestPair = null;
    remaining.forEach(item => {
      Object.entries(item.scores).forEach(([subj, sc]) => {
        if (sc <= 0 || usedNames.has(subj.toLowerCase())) return;
        if (!bestPair || sc > bestPair.score) {
          bestPair = { item, subj, score: sc };
        }
      });
    });

    if (bestPair && bestPair.score >= 3) {
      bestPair.item.sec.name = bestPair.subj;
      usedNames.add(bestPair.subj.toLowerCase());
      remaining.delete(bestPair.item);
    } else {
      break;
    }
  }

  // Any still-unclassified section gets clean Part 1 / Part 2 name
  let partNum = 1;
  remaining.forEach(item => {
    while (usedNames.has(`part ${partNum}`)) partNum++;
    item.sec.name = `Part ${partNum}`;
    usedNames.add(`part ${partNum}`);
    partNum++;
  });
}

// =========================================================================
// 2. SMART QUESTION, MATH & OPTION HTML NORMALIZER (EXACT tcs-engine_2.js)
// =========================================================================
function cleanQuestionHtml(rawHtml, isOption = false) {
  if (!rawHtml) return "";
  let str = String(rawHtml).trim();
  if (!str) return "";

  str = str
    .replace(/font-size:\s*\d+(\.\d+)?(pt|px|em|rem)\s*;?/gi, "")
    .replace(/font-family:\s*['"]?KOKILA['"]?\s*;?/gi, "")
    .replace(/line-height:\s*[^;"]+;?/gi, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/\\\[([\s\S]*?)\\\]/g, "\\($1\\)")
    .replace(/\$\$([\s\S]*?)\$\$/g, "\\($1\\)")
    .replace(/\\\(\s*([+-]?\d+(?:[.,:/]\d+)*(?:\s*\\?%)?)\s*\\\)/g, (_, num) => num.replace(/\\%/g, "%"))
    .replace(/\$\s*([+-]?\d+(?:[.,:/]\d+)*(?:\s*\\?%)?)\s*\$/g, (_, num) => num.replace(/\\%/g, "%"));

  const temp = document.createElement("div");
  temp.innerHTML = str;
  temp.querySelectorAll("style, script, meta, link").forEach(el => el.remove());

  temp.querySelectorAll("math").forEach(mathEl => {
    mathEl.setAttribute("display", "inline");
    mathEl.style.display = "inline-block";
    mathEl.style.verticalAlign = "middle";
    mathEl.querySelectorAll("mi").forEach(mi => {
      if (/^[\s\d.,+%₹:-]+$/.test(mi.textContent || "")) {
        const mn = document.createElement("mn");
        mn.textContent = mi.textContent.trim();
        mi.replaceWith(mn);
      }
    });
    if (!mathEl.querySelector("mfrac, msqrt, mroot, msup, msub, msubsup, munder, mover, munderover, mtable, mmultiscripts")) {
      const span = document.createElement("span");
      span.textContent = (mathEl.textContent || "").replace(/\s+/g, " ").trim();
      mathEl.replaceWith(span);
    }
  });

  temp.querySelectorAll(".katex").forEach(kEl => {
    const htmlPart = kEl.querySelector(".katex-html");
    const mmlPart = kEl.querySelector(".katex-mathml");
    if (htmlPart && mmlPart) htmlPart.remove();
  });
  temp.querySelectorAll("mjx-container").forEach(mjx => {
    mjx.removeAttribute("display");
    mjx.style.display = "inline-block";
    mjx.style.margin = "0 2px";
  });
  temp.querySelectorAll("i, em, var, dfn, cite, address, blockquote").forEach(el => {
    const txt = (el.textContent || "").trim();
    if (/^[\s\d.,:;%₹+-]+$/.test(txt) && !el.querySelector("img, svg")) {
      const span = document.createElement("span");
      span.textContent = txt;
      el.replaceWith(span);
    } else if (el.tagName === "BLOCKQUOTE" || el.tagName === "ADDRESS") {
      const span = document.createElement("span");
      span.innerHTML = el.innerHTML;
      el.replaceWith(span);
    }
  });

  if (temp.querySelector("table")) return temp.innerHTML;

  const workingHtml = temp.innerHTML
    .replace(/<\s*br\s*\/?\s*>/gi, "___RWA_LINE_BREAK___")
    .replace(/<\/\s*(p|div|h[1-6]|li)\s*>/gi, "___RWA_LINE_BREAK___")
    .replace(/<\s*(p|div|h[1-6]|li)(\s[^>]*)?>/gi, "___RWA_LINE_BREAK___");

  const rawSegments = workingHtml.split("___RWA_LINE_BREAK___").map(s => s.replace(/\s+/g, " ").trim()).filter(s => {
    if (!s) return false;
    return Boolean(s.replace(/<[^>]+>/g, "").trim()) || /<(img|svg|math|mjx-container)/i.test(s);
  });
  if (rawSegments.length === 0) return temp.innerHTML;
  if (isOption) return rawSegments.join(" ").replace(/\s+([.,;?!।%])/g, "$1").trim();

  const getPlain = (h) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const isPureNumOrMath = (p, h) => (!p && /<(img|svg|math|mjx-container)/i.test(h)) || /^[+-]?[\d.,:%₹/()+-]+$/.test(p) || (p.length <= 12 && /^\\\(.*\\\)$/.test(p));
  const hasDevanagari = (s) => /[\u0900-\u097F]/.test(s);
  const hasLatinWords = (s) => /[a-zA-Z]{3,}/.test(s);
  const endsWithSentencePunct = (p) => Boolean(p) && !/\b(Rs|Dr|Mr|Mrs|Ms|Prof|St|No|Fig|Eq|vs|etc|i\.e|e\.g)\.$/i.test(p) && /[.?!।:…]["')\]}]*$/.test(p);
  const startsWithListMarker = (p) => /^(?:\(?\d+[.)]\s+|\(?[a-eA-E][.)]\s+|\(?[ivxIVX]+[.)]\s+|[-•*]\s+|Statement\b|Conclusion\b|Assertion\b|Reason\b|Direction\b|Note\b|कथन\b|निष्कर्ष\b|अभिकथन\b|कारण\b|निर्देश\b|नोट\b)/i.test(p);

  const merged = [];
  for (let i = 0; i < rawSegments.length; i++) {
    const segHtml = rawSegments[i], segPlain = getPlain(segHtml);
    if (merged.length === 0) { merged.push(segHtml); continue; }
    const prevHtml = merged[merged.length - 1], prevPlain = getPlain(prevHtml);
    const nextPlain = (i + 1 < rawSegments.length) ? getPlain(rawSegments[i + 1]) : "";
    const startsPunct = /^[.,;?!।%)}\]]/.test(segPlain);
    const isNumHindi = isPureNumOrMath(segPlain, segHtml) && hasDevanagari(nextPlain) && hasLatinWords(prevPlain) && !hasDevanagari(prevPlain);
    const isLangSwitch = hasLatinWords(prevPlain) && !hasDevanagari(prevPlain) && hasDevanagari(segPlain);
    const join = startsPunct || (!isNumHindi && !isLangSwitch && !startsWithListMarker(segPlain) && !endsWithSentencePunct(prevPlain));
    if (join) merged[merged.length - 1] = `${prevHtml}${startsPunct ? "" : " "}${segHtml}`.replace(/\s+([.,;?!।])/g, "$1");
    else merged.push(segHtml);
  }
  return merged.length === 1 ? merged[0] : merged.map(p => `<div class="tcs-q-para">${p}</div>`).join("");
}
window.cleanQuestionHtml = cleanQuestionHtml;

function isLanguageOrOptionalTitle(titleStr) {
  const s = String(titleStr || "").toLowerCase().trim();
  return /\b(hindi|english|sanskrit|urdu|bengali|marathi|gujarati|punjabi|tamil|telugu|kannada|malayalam|odia|assamese|optional|language)\b/i.test(s) || /(हिन्दी|हिंदी|अंग्रेजी|संस्कृत)/.test(s);
}

// =========================================================================
// 3. PAUSE / RESUME + OFFLINE SUBMIT QUEUE + LOCAL IDB EDGE CACHE
// =========================================================================
function getCurrentTestStorageId() {
  return String((tcsState.testMeta && tcsState.testMeta.id) || tcsState.activeTestKey || "").trim();
}
function getAllPausedTestsMap() {
  try {
    const r = localStorage.getItem(PAUSED_TESTS_STORAGE_KEY);
    if (r) { const p = JSON.parse(r); if (p && typeof p === "object") return p; }
  } catch {}
  return {};
}
function getPausedTestState(testId) {
  const tid = String(testId || "").trim();
  return tid ? (getAllPausedTestsMap()[tid] || null) : null;
}
window.getPausedTestState = getPausedTestState;

function savePausedTestState() {
  if (tcsState.isCustomMode) return;
  const tid = getCurrentTestStorageId();
  if (!tid || tcsState.isSubmitted || !tcsState.questions || !tcsState.questions.length) return;
  const map = getAllPausedTestsMap();
  map[tid] = {
    testId: tid, activeTestKey: tcsState.activeTestKey, selectedOptionalByGroup: tcsState.selectedOptionalByGroup,
    currentQIdx: tcsState.currentQIdx, activeSectionIndex: tcsState.activeSectionIndex, secondsLeft: tcsState.secondsLeft,
    isSectionalTiming: tcsState.isSectionalTiming, isPartSwitchingRestricted: tcsState.isPartSwitchingRestricted,
    sectionTimeAllocated: tcsState.sectionTimeAllocated, sectionSecondsLeft: tcsState.sectionSecondsLeft,
    responses: tcsState.responses, lang: tcsState.lang,
    savedAt: new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })
  };
  try { localStorage.setItem(PAUSED_TESTS_STORAGE_KEY, JSON.stringify(map)); } catch {}
}

function clearPausedTestState(testId) {
  const tid = String(testId || getCurrentTestStorageId() || "").trim();
  if (!tid) return;
  const map = getAllPausedTestsMap();
  if (map[tid]) {
    delete map[tid];
    try { localStorage.setItem(PAUSED_TESTS_STORAGE_KEY, JSON.stringify(map)); } catch {}
  }
}

function enqueueOfflineSubmit(payload) {
  try {
    let q = JSON.parse(localStorage.getItem(SKY_OFFLINE_SUBMIT_QUEUE_KEY) || "[]");
    if (!Array.isArray(q)) q = [];
    if (!q.some(x => String(x.test_id) === String(payload.test_id) && x.score === payload.score)) {
      q.push({ ...payload, queued_at: Date.now() });
    }
    localStorage.setItem(SKY_OFFLINE_SUBMIT_QUEUE_KEY, JSON.stringify(q.slice(-25)));
  } catch {}
}

window.flushSkyOfflineSubmitQueue = async function() {
  if (!navigator.onLine || typeof window.rwaSecureFetch !== "function") return;
  let q = [];
  try { q = JSON.parse(localStorage.getItem(SKY_OFFLINE_SUBMIT_QUEUE_KEY) || "[]"); } catch {}
  if (!Array.isArray(q) || !q.length) return;
  const rem = [];
  let okCnt = 0;
  for (const item of q) {
    try {
      const res = await window.rwaSecureFetch(`${SKY_VAULT_BACKEND_BASE}/api/test/submit`, { method: "POST", body: item });
      if (res.ok && res.data && res.data.status === "success") okCnt++;
      else rem.push(item);
    } catch { rem.push(item); }
  }
  try { localStorage.setItem(SKY_OFFLINE_SUBMIT_QUEUE_KEY, JSON.stringify(rem)); } catch {}
  if (okCnt > 0) _tcsToast(`☁️ ${okCnt} offline score(s) synced!`, "success");
};
window.addEventListener("online", () => setTimeout(() => window.flushSkyOfflineSubmitQueue(), 1500));

function ensureCloseResumeUI() {
  const headerRight = document.querySelector("#live-test-screen .tcs-header > div:last-child");
  if (headerRight && !document.getElementById("tcs-close-resume-btn")) {
    const btn = document.createElement("button");
    btn.id = "tcs-close-resume-btn";
    btn.className = "px-2 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-[11px] border-0 cursor-pointer shadow-sm";
    btn.innerHTML = "⏸ Pause";
    btn.onclick = () => window.openCloseOrResumeModal();
    headerRight.insertBefore(btn, headerRight.firstChild);
  }
  const liveScreen = document.getElementById("live-test-screen");
  if (liveScreen && !document.getElementById("tcs-action-modal")) {
    const modal = document.createElement("div");
    modal.id = "tcs-action-modal";
    modal.className = "tcs-modal-backdrop tcs-hidden";
    modal.innerHTML = `<div class="tcs-modal-card" id="tcs-action-modal-content"></div>`;
    liveScreen.appendChild(modal);
  }
}

window.openCloseOrResumeModal = function() {
  ensureCloseResumeUI();
  const modal = document.getElementById("tcs-action-modal");
  const box = document.getElementById("tcs-action-modal-content");
  if (!modal || !box) return;
  box.innerHTML = `
    <div style="font-size:34px; margin-bottom:8px;">⏸️</div>
    <h3 style="font-size:18px; font-weight:800; color:#0f172a; margin:0 0 6px 0;">Test Close ya Resume?</h3>
    <p style="font-size:13px; color:#475569; font-weight:600; line-height:1.5; margin-bottom:18px;">Kya aap is test ko <b>Resume</b> ke liye save rakhna chahte hain ya <b>Close</b> karna chahte hain?</p>
    <div style="display:flex; flex-direction:column; gap:10px;">
      ${!tcsState.isCustomMode ? `<button onclick="saveAndExitForResume()" style="width:100%; padding:13px; border-radius:11px; border:none; background:#16a34a; color:#fff; font-weight:800; font-size:14px; cursor:pointer;">💾 Save & Resume Later</button>` : ""}
      <button onclick="discardAndCloseTest()" style="width:100%; padding:12px; border-radius:11px; border:none; background:#e11d48; color:#fff; font-weight:800; font-size:14px; cursor:pointer;">🚪 Test Close (Exit)</button>
      <button onclick="closeTcsActionModal()" style="width:100%; padding:11px; border-radius:11px; border:1.5px solid #cbd5e1; background:#f8fafc; color:#1e293b; font-weight:800; font-size:13px; cursor:pointer;">▶️ Continue Test</button>
    </div>`;
  modal.classList.remove("tcs-hidden");
};
window.closeTcsActionModal = function() { document.getElementById("tcs-action-modal")?.classList.add("tcs-hidden"); };
window.saveAndExitForResume = function() { savePausedTestState(); window.closeTcsActionModal(); window.exitCbtTest(); _tcsToast("⏸️ Test paused — baad mein Resume kar sakte hain.", "info"); };
window.discardAndCloseTest = function() { clearPausedTestState(); window.closeTcsActionModal(); window.exitCbtTest(); };

// =========================================================================
// 4. EXACT tcs-engine_2.js MULTI-WORKER + CLOUD VAULT + IDB FETCHER
// =========================================================================
function getLoggedInUserAuthDetails() {
  const skyU = (window.SKY && window.SKY.user) || null;
  let token = (tcsState.testMeta && tcsState.testMeta.tokenObj && tcsState.testMeta.tokenObj.token) || (skyU && skyU.token) || "";

  // Fallback to legacy saved token or cloud token pool (so guest / portal-mode users also get exact terms.json!)
  if (!token) {
    try {
      const legacy = JSON.parse(localStorage.getItem("rwa_user_tokens_v2") || "[]");
      if (Array.isArray(legacy) && legacy[0] && legacy[0].token) token = legacy[0].token;
    } catch {}
  }
  if (!token && window.SKY && Array.isArray(window.SKY.cloudTokensCache) && window.SKY.cloudTokensCache[0]) {
    token = window.SKY.cloudTokensCache[0].token || "";
  }

  token = String(token || "").replace(/^Bearer\s+/i, "").trim();
  const userId = String(
    (typeof window.decodeJwtUid === "function" ? window.decodeJwtUid(token) : "") ||
    (skyU && skyU.user_id) ||
    "2321546"
  ).trim();
  const normalizedBaseUrl = "https://rozgarapinew.teachx.in/";

  const cookieParts = [
    `base_url=${encodeURIComponent(normalizedBaseUrl)}`,
    `Authorization=${token}`,
    `User-ID=${userId}`
  ];
  if (document.cookie && document.cookie.trim()) {
    document.cookie.split(";").forEach(pair => {
      const t = pair.trim();
      if (t && !/^(base_url|Authorization|User-ID)=/i.test(t)) cookieParts.push(t);
    });
  }
  return { token, userId, baseUrl: normalizedBaseUrl, cookieString: cookieParts.join("; ") };
}

function buildWorkerTargetUrl(workerBase, targetUrl, u) {
  const isPrimary = workerBase.includes("test.src22420");
  return isPrimary
    ? `${workerBase}${encodeURIComponent(targetUrl)}&cookie=${encodeURIComponent(u.cookieString)}&token=${encodeURIComponent(u.token)}&uid=${encodeURIComponent(u.userId)}&base_url=${encodeURIComponent(u.baseUrl)}`
    : `${workerBase}${encodeURIComponent(targetUrl)}`;
}

async function fetchTermsViaMultiWorker(targetUrl) {
  const u = getLoggedInUserAuthDetails();
  for (const workerBase of RWA_TERMS_WORKERS) {
    if (Date.now() < (_workerDownUntil[workerBase] || 0)) continue;
    try {
      // Exact tcs-engine_2.js plain fetch (zero extra CORS preflight headers!)
      const res = await fetch(buildWorkerTargetUrl(workerBase, targetUrl, u));
      if (res.status >= 500) {
        _workerDownUntil[workerBase] = Date.now() + 120000;
        continue;
      }
      if (!res.ok) continue;
      const json = await res.json();
      if (json && json.buildId && json.buildId !== NEXT_BUILD_ID) {
        NEXT_BUILD_ID = json.buildId;
        localStorage.setItem("rwa_next_build_id", NEXT_BUILD_ID);
      }
      if (json && json.pageProps) return json;
    } catch {
      _workerDownUntil[workerBase] = Date.now() + 120000;
    }
  }
  return null;
}

async function fetchNextDataFromHtmlPage(tsId, testId) {
  const u = getLoggedInUserAuthDetails();
  const pageUrls = [
    `https://rojgarwithankit.co.in/test-series/${tsId}/test-ssc/${testId}/terms`,
    `https://rojgarwithankit.co.in/free-weekly-test/${tsId}/${testId}/terms`
  ];
  for (const htmlUrl of pageUrls) {
    for (const workerBase of RWA_TERMS_WORKERS) {
      if (Date.now() < (_workerDownUntil[workerBase] || 0)) continue;
      try {
        const res = await fetch(buildWorkerTargetUrl(workerBase, htmlUrl, u));
        if (res.status >= 500) { _workerDownUntil[workerBase] = Date.now() + 120000; continue; }
        if (!res.ok) continue;
        const html = await res.text();
        const m = html.match(/<script[^>]*id=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i);
        if (m && m[1]) {
          const parsed = JSON.parse(m[1]);
          if (parsed && parsed.buildId && parsed.buildId !== NEXT_BUILD_ID) {
            NEXT_BUILD_ID = parsed.buildId;
            localStorage.setItem("rwa_next_build_id", NEXT_BUILD_ID);
          }
          if (parsed && parsed.props && parsed.props.pageProps) {
            return { buildId: parsed.buildId, pageProps: parsed.props.pageProps };
          }
        }
      } catch {}
    }
  }
  return null;
}

async function fetchRwaNextTermsData(t) {
  const testId = t.id || t.test_id;
  if (!testId) return null;
  const uniqueSeriesIds = [...new Set([
    t.seriesId, t.series_id, t.test_series_id,
    window.SKY && window.SKY.testNav && window.SKY.testNav.series && window.SKY.testNav.series.series_id
  ].filter(Boolean).map(s => String(s).trim()))];

  for (const tsId of uniqueSeriesIds) {
    let data = await fetchTermsViaMultiWorker(`https://rojgarwithankit.co.in/_next/data/${NEXT_BUILD_ID}/test-series/${tsId}/test-ssc/${testId}/terms.json?id=${tsId}&testId=${testId}`);
    if (data && data.pageProps && (data.pageProps.test || data.pageProps.testSections || data.pageProps.test_sections)) return data;

    data = await fetchTermsViaMultiWorker(`https://rojgarwithankit.co.in/_next/data/${NEXT_BUILD_ID}/test-series/${tsId}/test-ssc/${testId}/attempt.json?id=${tsId}&testId=${testId}`);
    if (data && data.pageProps && (data.pageProps.test || data.pageProps.testSections || data.pageProps.test_sections)) return data;

    data = await fetchNextDataFromHtmlPage(tsId, testId);
    if (data && data.pageProps && (data.pageProps.test || data.pageProps.testSections || data.pageProps.test_sections)) return data;
  }
  return null;
}

async function fetchTestFromCloudVault(testId) {
  if (!testId) return null;
  // 1. Primary Cloud Vault (pdfsownlaoder.onrender.com — exact tcs-engine_2.js)
  if (typeof window.rwaSecureFetch === "function") {
    try {
      const res = await window.rwaSecureFetch(`${SKY_VAULT_BACKEND_BASE}/api/vault/test/${encodeURIComponent(testId)}`);
      if (res.ok && res.data && res.data.status === "success" && res.data.test_data) {
        return res.data.test_data;
      }
    } catch {}
  }
  // 2. Secondary Vault (bp_rwa_sky.py)
  if (typeof window.skyApi === "function" && window.SKY && window.SKY.slug) {
    try {
      const vRes = await window.skyApi(`/api/v1/sky/${window.SKY.slug}/vault-test-data/${encodeURIComponent(testId)}`);
      if (vRes.ok && vRes.data && vRes.data.test_data) return vRes.data.test_data;
    } catch {}
  }
  return null;
}

function saveTestToLocalCacheBg(t, loadedQuestions, orderedServerSections, exactTestMeta) {
  if (!t || !t.id || t.isCustom || !Array.isArray(loadedQuestions) || !loadedQuestions.length) return;
  if (typeof window.rwaIdbSet === "function") {
    window.rwaIdbSet(`vault_local_test_${t.id}`, {
      test_id: String(t.id),
      terms_meta: exactTestMeta || t,
      sections: orderedServerSections || [],
      questions: loadedQuestions,
      cached_at: Date.now()
    });
  }
}

function registerSectionObjects(rawSectionsArray, orderedServerSections, externalSecMap, loadedQuestionsOut = null) {
  if (!rawSectionsArray) return;
  let arr = rawSectionsArray;
  if (typeof arr === "string") {
    try { arr = JSON.parse(arr); } catch { arr = []; }
  }
  if (!Array.isArray(arr)) return;

  arr.forEach((sec, idx) => {
    if (!sec || typeof sec !== "object") return;
    const sidPrimary = String(sec.section_id || sec.secId || sec.id || sec.subjectid || (idx + 1)).trim();
    const sidSecondary = String(sec.id || sec.section_id || sec.secId || (idx + 1)).trim();
    const secTitle = String(
      sec.section_title || sec.section_name || sec.name || sec.title || sec.part_title || sec.subject_name || `Section ${sidPrimary}`
    ).trim();
    const secInfo = {
      secId: sidPrimary,
      name: secTitle,
      partTitle: String(sec.part_title || sec.partTitle || "").trim(),
      rawIsOptional: String(sec.is_optional || "0") === "1" || sec.rawIsOptional === true || sec.isOptional === true,
      fixedTiming: parseFloat(sec.fixed_timing || sec.fixedTiming || 0) || 0,
      cutoffScore: parseFloat(sec.cutoff_score || sec.cutoffScore || 0) || 0,
      numberOfQuestions: parseInt(sec.numberOfQuestions || sec.no_of_questions || 0) || 0,
      maximumMarks: parseFloat(sec.maximumMarks || sec.max_marks || 0) || 0,
      optGroup: sec.optional_group || sec.optGroup || "A",
      orderIndex: typeof sec.orderIndex === "number" ? sec.orderIndex : orderedServerSections.length
    };

    const existingIdx = orderedServerSections.findIndex(x => String(x.secId) === sidPrimary);
    if (existingIdx < 0) orderedServerSections.push(secInfo);
    else if (isGenericSectionName(orderedServerSections[existingIdx].name) && !isGenericSectionName(secTitle)) {
      orderedServerSections[existingIdx] = { ...orderedServerSections[existingIdx], ...secInfo };
    }

    if (!externalSecMap[sidPrimary] || (isGenericSectionName(externalSecMap[sidPrimary].name) && !isGenericSectionName(secTitle))) {
      externalSecMap[sidPrimary] = secInfo;
    }
    if (!externalSecMap[sidSecondary] || (isGenericSectionName(externalSecMap[sidSecondary].name) && !isGenericSectionName(secTitle))) {
      externalSecMap[sidSecondary] = secInfo;
    }

    if (loadedQuestionsOut && Array.isArray(sec.questions) && sec.questions.length > 0) {
      sec.questions.forEach(q => loadedQuestionsOut.push({ ...q, section_id: sidPrimary, section_name: secTitle }));
    }
  });
}

async function fetchQuestionsAndSectionsForMeta(t) {
  let exactTestMeta = null, pagePropsObj = null, loadedQuestions = [], externalSecMap = {}, orderedServerSections = [];

  // 1. Register New RWA v1 apiSections first (exact order, official titles & sectional timing)
  if (Array.isArray(t.apiSections) && t.apiSections.length) {
    const mappedV1 = t.apiSections.map((sec, idx) => ({
      section_id: String(sec.cmsSectionId || sec.section_id || sec.id || (idx + 1)),
      id: String(sec.id || sec.cmsSectionId || (idx + 1)),
      section_title: String(sec.title || sec.name || sec.section_title || `Section ${idx + 1}`),
      is_optional: (sec.optional || sec.is_optional) ? "1" : "0",
      fixed_timing: sec.fixedTiming ? (Number(sec.durationMinutes || sec.fixed_timing) || 0) : 0,
      numberOfQuestions: Number(sec.questionCount || sec.numberOfQuestions || 0) || 0,
      maximumMarks: Number(sec.maxMarks || sec.maximumMarks || 0) || 0,
      optional_group: sec.optionalGroup || "A",
      orderIndex: idx
    }));
    registerSectionObjects(mappedV1, orderedServerSections, externalSecMap);
  }
  registerSectionObjects(t.testSections || t.test_sections || t.sections, orderedServerSections, externalSecMap);

  // Exact tcs-engine_2.js parallel Cloud Vault + Live Terms fetch
  const [vaultDoc, rawJsonData] = await Promise.all([
    fetchTestFromCloudVault(t.id),
    fetchRwaNextTermsData(t)
  ]);

  if (rawJsonData && rawJsonData.pageProps) {
    pagePropsObj = rawJsonData.pageProps;
    exactTestMeta = pagePropsObj.test || {};
    const rawSectionsArray =
      (Array.isArray(pagePropsObj.testSections) && pagePropsObj.testSections.length && pagePropsObj.testSections) ||
      (Array.isArray(pagePropsObj.test_sections) && pagePropsObj.test_sections.length && pagePropsObj.test_sections) ||
      (Array.isArray(exactTestMeta.testSections) && exactTestMeta.testSections.length && exactTestMeta.testSections) ||
      (Array.isArray(exactTestMeta.test_sections) && exactTestMeta.test_sections.length && exactTestMeta.test_sections) || [];
    registerSectionObjects(rawSectionsArray, orderedServerSections, externalSecMap, loadedQuestions);
  }

  // Merge Cloud Vault sections (rescues 502 & deleted upstream tests!)
  if (vaultDoc) {
    exactTestMeta = { ...(vaultDoc.terms_meta || {}), ...(exactTestMeta || {}) };
    registerSectionObjects(vaultDoc.sections, orderedServerSections, externalSecMap);
    if (vaultDoc.terms_meta) {
      registerSectionObjects(vaultDoc.terms_meta.testSections || vaultDoc.terms_meta.test_sections, orderedServerSections, externalSecMap);
    }
  }

  const rawQField = (exactTestMeta && (exactTestMeta.test_questions_url || exactTestMeta.test_questions_url_2)) || t.test_questions_url || t.questions_url || "";
  const qUrlToFetch = (typeof window.decryptAppX === "function" && rawQField && !String(rawQField).startsWith("http"))
    ? (window.decryptAppX(rawQField) || rawQField)
    : String(rawQField).replace(/\\\//g, "/").trim();

  if (loadedQuestions.length === 0 && qUrlToFetch && qUrlToFetch.startsWith("http")) {
    const parseTxtQ = (txt) => {
      const clean = String(txt || "").replace(/^\uFEFF/, "").trim();
      if (!clean) return [];
      const j = JSON.parse(clean);
      return Array.isArray(j) ? j : (j.data || j.questions || []);
    };
    const cands = qUrlToFetch.includes("rojgarwithankit.co.in")
      ? [RWA_V1_RAW_PROXY + encodeURIComponent(qUrlToFetch), qUrlToFetch, "https://proplayer.allswbatch22.workers.dev/proxy?url=" + encodeURIComponent(qUrlToFetch)]
      : [qUrlToFetch, RWA_V1_RAW_PROXY + encodeURIComponent(qUrlToFetch), "https://proplayer.allswbatch22.workers.dev/proxy?url=" + encodeURIComponent(qUrlToFetch)];
    for (const u of cands) {
      try {
        const r = await fetch(u);
        if (r.ok) {
          const arr = parseTxtQ(await r.text());
          if (arr.length > 0) { loadedQuestions = arr; break; }
        }
      } catch {}
    }
  }

  if (loadedQuestions.length > 0) {
    saveTestToLocalCacheBg(t, loadedQuestions, orderedServerSections, exactTestMeta);
  } else if (vaultDoc && Array.isArray(vaultDoc.questions) && vaultDoc.questions.length > 0) {
    loadedQuestions = vaultDoc.questions;
    exactTestMeta = exactTestMeta || vaultDoc.terms_meta || {};
    saveTestToLocalCacheBg(t, loadedQuestions, orderedServerSections, exactTestMeta);
  } else if (typeof window.rwaIdbGet === "function") {
    const localDoc = await window.rwaIdbGet(`vault_local_test_${t.id}`);
    if (localDoc && Array.isArray(localDoc.questions) && localDoc.questions.length > 0) {
      loadedQuestions = localDoc.questions;
      exactTestMeta = exactTestMeta || localDoc.terms_meta || {};
      registerSectionObjects(localDoc.sections, orderedServerSections, externalSecMap);
      _tcsToast("📴 Loaded from Offline Cache!", "info");
    }
  }

  return { loadedQuestions, externalSecMap, orderedServerSections, exactTestMeta, pagePropsObj };
}

// =========================================================================
// 5. LAUNCH REGULAR & CUSTOM MOCK TESTS
// =========================================================================
function _openTcsOverlayToStep(stepId) {
  document.getElementById("skyCbtOverlay")?.classList.add("show");
  ["start-screen", "live-test-screen", "submit-screen", "analysis-screen", "solutions-screen", "full-sol-screen"].forEach(id => {
    document.getElementById(id)?.classList.toggle("tcs-hidden", id !== stepId);
  });
}

window.launchCustomQuestionsTcs = function(title, questionsArr, mins = 15) {
  if (!Array.isArray(questionsArr) || !questionsArr.length) return _tcsToast("Questions available nahi hain.", "warning");
  const _imgTag = u => (u && String(u).startsWith("http")) ? `<div style="margin:6px 0;"><img src="${_tcsEsc(u)}" style="max-width:100%;max-height:260px;border-radius:10px;border:1px solid #cbd5e1;" loading="lazy"></div>` : "";
  const normalized = questionsArr.map((q, i) => {
    if (q.option_1 !== undefined || q.opt1 !== undefined) return q;
    const optsEn = Array.isArray(q.options_en) ? q.options_en : (Array.isArray(q.options_hi) ? q.options_hi : []);
    const optsHi = Array.isArray(q.options_hi) && q.options_hi.length ? q.options_hi : optsEn;
    const optImgs = Array.isArray(q.option_images) ? q.option_images : [];
    const qImgHtml = _imgTag(q.question_image || "");
    const eImgHtml = _imgTag(q.explanation_image || "");
    const joinOpt = (txt, idx) => `${txt || ""}${_imgTag(optImgs[idx] || "")}`;
    return {
      id: String(q.q_id || q.id || `cq_${i}`),
      section_id: q.subject || "1",
      section_name: q.subject || "General",
      question: `${q.question_en || q.question || ""}${qImgHtml}`,
      question_hi: `${q.question_hi || q.question_en || q.question || ""}${qImgHtml}`,
      option_1: joinOpt(optsEn[0], 0), option_2: joinOpt(optsEn[1], 1), option_3: joinOpt(optsEn[2], 2), option_4: joinOpt(optsEn[3], 3), option_5: joinOpt(optsEn[4], 4),
      option_1_hi: joinOpt(optsHi[0], 0), option_2_hi: joinOpt(optsHi[1], 1), option_3_hi: joinOpt(optsHi[2], 2), option_4_hi: joinOpt(optsHi[3], 3), option_5_hi: joinOpt(optsHi[4], 4),
      answer: String((Number(q.correct_index || 0)) + 1),
      solution_text: `${q.solution_en || q.solution || q.solution_text || ""}${eImgHtml}`,
      solution_hi: `${q.solution_hi || q.explanation_hi || q.solution || q.solution_en || ""}${eImgHtml}`,
      positive_marks: String(q.positive_marks || "2"),
      negative_marks: String(q.negative_marks || "0.5")
    };
  });

  const customId = "custom_" + Date.now();
  const meta = { id: customId, title: title || "Custom Revision Test", time: String(mins), questions: String(normalized.length), marks: String(normalized.length * 2), isCustom: true };
  tcsState.activeTestKey = `test_${customId}`;
  tcsState.testMeta = meta;
  tcsState.isCustomMode = true;
  tcsState.isSubmitted = false;
  tcsState.responses = {};
  tcsState.currentQIdx = 0;
  tcsState.activeSectionIndex = 0;
  tcsState.selectedOptionalByGroup = {};
  tcsState.tabSwitchWarnings = 0;
  tcsState.rawAllQuestions = normalized;

  _openTcsOverlayToStep("start-screen");
  document.getElementById("tcs-start-title").textContent = meta.title;
  prepareAllSectionsAndRenderStart({}, [], true);
};

window.launchSkyTcsExam = async function(testObj) {
  if (!testObj) return;
  const tid = String(testObj.id || testObj.test_id || Date.now());
  tcsState.activeTestKey = `test_${tid}`;
  tcsState.testMeta = { ...testObj, id: tid };
  tcsState.pagePropsMeta = null;
  tcsState.isCustomMode = Boolean(testObj.isCustom);
  tcsState.isSubmitted = false;
  tcsState.responses = {};
  tcsState.currentQIdx = 0;
  tcsState.activeSectionIndex = 0;
  tcsState.selectedOptionalByGroup = {};
  tcsState.tabSwitchWarnings = 0;

  _openTcsOverlayToStep("start-screen");
  document.getElementById("tcs-start-title").textContent = testObj.title || `Mock Test #${tid}`;
  document.getElementById("subjects-selection-container").innerHTML = `
    <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;padding:26px 14px;gap:10px;text-align:center;">
      <div class="sky-loader-ring"></div>
      <div style="font-weight:900;font-size:13.5px;color:#1e3a8a;">Server se connect ho raha hai...</div>
      <div style="font-weight:700;font-size:11.5px;color:#64748b;">Test subjects & questions load ho rahe hain</div>
    </div>`;
  const statsBox = document.querySelector("#start-screen .stats-box");
  if (statsBox) statsBox.style.display = "none";
  const startBtn = document.getElementById("tcs-start-btn");
  if (startBtn) { startBtn.disabled = true; startBtn.textContent = "Test Loading..."; }
  document.getElementById("tcs-resume-banner-box")?.remove();

  const { loadedQuestions, externalSecMap, orderedServerSections, exactTestMeta, pagePropsObj } = await fetchQuestionsAndSectionsForMeta(tcsState.testMeta);
  tcsState.rawAllQuestions = loadedQuestions || [];
  tcsState.pagePropsMeta = pagePropsObj || null;

  if (!tcsState.rawAllQuestions.length) {
    document.getElementById("subjects-selection-container").innerHTML = `<div style="text-align:center; padding:18px; font-weight:700; color:#e53935;">⚠️ Test data load nahi ho paya. Kripya dobara try karein.</div>`;
    if (startBtn) { startBtn.disabled = false; startBtn.textContent = "🔄 Retry"; startBtn.onclick = () => window.launchSkyTcsExam(testObj); }
    return;
  }

  if (exactTestMeta && typeof exactTestMeta === "object") {
    tcsState.testMeta = { ...tcsState.testMeta, ...exactTestMeta, id: tid };
    if (exactTestMeta.language) tcsState.lang = String(exactTestMeta.language).toLowerCase().startsWith("hi") ? "hi" : "en";
    else if (Array.isArray(exactTestMeta.test_languages) && exactTestMeta.test_languages.length === 1) {
      tcsState.lang = String(exactTestMeta.test_languages[0]).toLowerCase().includes("hindi") ? "hi" : "en";
    }
  }

  document.getElementById("tcs-start-title").textContent = tcsState.testMeta.title || "";
  if (statsBox) statsBox.style.display = "block";
  if (startBtn) startBtn.disabled = false;
  prepareAllSectionsAndRenderStart(externalSecMap, orderedServerSections, true);
};
window.launchTcsCbtEngine = window.launchSkyTcsExam;

function prepareAllSectionsAndRenderStart(externalSecMap = {}, orderedServerSections = [], shouldRenderUI = true) {
  const groupMap = new Map();
  if (Array.isArray(orderedServerSections) && orderedServerSections.length) {
    orderedServerSections.forEach(s => groupMap.set(String(s.secId), { secId: String(s.secId), name: s.name, secMeta: s, questions: [] }));
  }
  tcsState.rawAllQuestions.forEach((q, idx) => {
    const secId = String(q.section_id || q.part_id || q.subject_id || "1").trim();
    const ext = externalSecMap[secId];
    const canonicalSecId = ext ? String(ext.secId) : secId;
    const qLevelName = String(q.section_name || q.section_title || q.subject_name || q.part_title || q.subject || "").trim();

    if (!groupMap.has(canonicalSecId)) {
      const nm = (ext && !isGenericSectionName(ext.name) ? ext.name : "") || qLevelName || (ext && ext.name) || `Section ${canonicalSecId}`;
      groupMap.set(canonicalSecId, { secId: canonicalSecId, name: String(nm).trim(), secMeta: ext || null, questions: [] });
    } else if (isGenericSectionName(groupMap.get(canonicalSecId).name) && !isGenericSectionName(qLevelName)) {
      groupMap.get(canonicalSecId).name = qLevelName;
    }
    groupMap.get(canonicalSecId).questions.push({ ...q, rawIndex: idx });
  });

  const parsedSections = [];
  let orderCounter = 0;
  groupMap.forEach((secObj, secId) => {
    if (!secObj.questions.length) return;
    const ext = secObj.secMeta || externalSecMap[secId] || {};
    let secMarks = 0;
    secObj.questions.forEach(q => { secMarks += parseFloat(q.positive_marks || 0) || 0; });
    const rawIsOpt = Boolean(ext.rawIsOptional) || secObj.questions.some(q => String(q.is_optional || q.optional || "0") === "1");
    parsedSections.push({
      secId, name: secObj.name, questions: secObj.questions, rawIsOptional: rawIsOpt, isOptional: false,
      fixedTiming: parseFloat(ext.fixedTiming || 0) || 0, numberOfQuestions: ext.numberOfQuestions || secObj.questions.length,
      maximumMarks: ext.maximumMarks || secMarks || 0, cutoffScore: ext.cutoffScore || 0, optGroup: ext.optGroup || "A",
      orderIndex: typeof ext.orderIndex === "number" ? ext.orderIndex : orderCounter++
    });
  });
  parsedSections.sort((a, b) => a.orderIndex - b.orderIndex);

  // Only classify sections that STILL have generic IDs (like "Section 209") — strictly unique, zero duplicate "Computer"!
  assignFallbackNamesToGenericSections(parsedSections);

  const meta = tcsState.testMeta || {};
  const totalSecCount = parsedSections.length;
  const showSelector = String(meta.show_sectionselector || "0") === "1";
  const maxSecCount = parseInt(meta.maximumsection || meta.minimumsection || 0) || 0;
  const declaredMarks = parseFloat(meta.marks || 0) || 0;
  const sumSecMarks = parsedSections.reduce((a, s) => a + (parseFloat(s.maximumMarks) || 0), 0);
  const flaggedOpt = parsedSections.filter(s => s.rawIsOptional);

  if (!tcsState.isCustomMode && totalSecCount > 1) {
    if (flaggedOpt.length > 0 && flaggedOpt.length < totalSecCount) {
      if (declaredMarks === 0 || sumSecMarks > declaredMarks) flaggedOpt.forEach(s => { s.isOptional = true; });
    } else if (maxSecCount > 0 && maxSecCount < totalSecCount) {
      if (maxSecCount === 1) parsedSections.forEach(s => { s.isOptional = true; });
      else {
        const pool = totalSecCount - maxSecCount + 1;
        const langs = parsedSections.filter(s => isLanguageOrOptionalTitle(s.name));
        if (langs.length === pool) langs.forEach(s => { s.isOptional = true; });
        else parsedSections.forEach((s, i) => { if (i >= maxSecCount - 1) s.isOptional = true; });
      }
    } else if (declaredMarks > 0 && sumSecMarks > declaredMarks) {
      const excess = sumSecMarks - declaredMarks;
      const match = parsedSections.filter(s => Math.abs((parseFloat(s.maximumMarks) || 0) - excess) < 0.5);
      const langM = match.filter(s => isLanguageOrOptionalTitle(s.name));
      if (langM.length >= 2) langM.slice(-2).forEach(s => { s.isOptional = true; });
      else if (match.length >= 2 && showSelector) match.slice(-2).forEach(s => { s.isOptional = true; });
    }
  }

  const fixedSecs = parsedSections.filter(s => !s.isOptional);
  const optionalSecs = parsedSections.filter(s => s.isOptional);
  tcsState.allParsedSections = [...fixedSecs, ...optionalSecs];

  const pausedData = !tcsState.isCustomMode ? getPausedTestState(getCurrentTestStorageId()) : null;
  if (pausedData && pausedData.selectedOptionalByGroup && pausedData.selectedOptionalByGroup["A"]) {
    tcsState.selectedOptionalByGroup["A"] = pausedData.selectedOptionalByGroup["A"];
  } else if (optionalSecs.length > 0 && !tcsState.selectedOptionalByGroup["A"]) {
    tcsState.selectedOptionalByGroup["A"] = optionalSecs[0].secId;
  }

  if (shouldRenderUI) renderStartScreenUI();
}

function renderStartScreenUI() {
  const t = tcsState.testMeta || {};
  const container = document.getElementById("subjects-selection-container");
  const fixedSecs = tcsState.allParsedSections.filter(s => !s.isOptional);
  const optionalSecs = tcsState.allParsedSections.filter(s => s.isOptional);

  let html = `<div class="tcs-sec-heading">Subjects in this Test</div>`;
  fixedSecs.forEach(sec => {
    html += `<div class="tcs-sub-row fixed-sub"><div class="tcs-sub-left"><span class="w-5 h-5 rounded-full bg-emerald-600 text-white text-xs flex items-center justify-center font-black">✓</span><span>${_tcsEsc(sec.name)}</span></div><span class="tcs-sub-pill">${sec.questions.length} Qs</span></div>`;
  });
  if (optionalSecs.length > 0) {
    const chosenSecId = tcsState.selectedOptionalByGroup["A"];
    html += `<div class="tcs-opt-heading">Select Any One Optional Subject</div><div class="grid grid-cols-2 gap-2.5">`;
    optionalSecs.forEach(sec => {
      const isSel = String(sec.secId) === String(chosenSecId);
      html += `<div class="tcs-sub-row opt-sub ${isSel ? "selected" : ""}" onclick="selectOptionalSubject('A', '${_tcsEsc(sec.secId)}')"><div class="tcs-sub-left">${isSel ? `<span class="w-5 h-5 rounded-full bg-emerald-600 text-white text-xs flex items-center justify-center font-black">✓</span>` : ""}<span>${_tcsEsc(sec.name)}</span></div><span class="tcs-sub-pill">${sec.questions.length} Qs</span></div>`;
    });
    html += `</div>`;
  }
  container.innerHTML = html;

  const activeSecs = getActiveChosenSections();
  let totalActiveQs = 0, qMarks = 0, sMarks = 0, sPos = null, sNeg = null;
  activeSecs.forEach(sec => {
    totalActiveQs += sec.questions.length;
    sMarks += parseFloat(sec.maximumMarks || 0);
    sec.questions.forEach(q => {
      const p = parseFloat(q.positive_marks), n = parseFloat(q.negative_marks);
      if (!isNaN(p)) { qMarks += p; if (sPos === null) sPos = p; }
      if (!isNaN(n) && sNeg === null) sNeg = n;
    });
  });

  const finalMaxMarks = qMarks > 0 ? qMarks : ((!isNaN(parseFloat(t.marks)) && parseFloat(t.marks) > 0) ? parseFloat(t.marks) : sMarks);
  const rawTimeStr = String(t.time || "").trim();
  const hasPlus = rawTimeStr.includes("+");
  const hasFixed = activeSecs.some(s => parseFloat(s.fixedTiming || 0) > 0);
  const totalMins = hasPlus
    ? rawTimeStr.split("+").reduce((a, v) => a + (parseInt(v.trim()) || 0), 0)
    : (hasFixed ? activeSecs.reduce((a, s) => a + (parseFloat(s.fixedTiming) || 0), 0) : (parseInt(rawTimeStr) || 60));
  const timingMode = (hasPlus || hasFixed) ? "Sectional Timing" : "Overall Timing";
  const fmtN = (n) => Number.isInteger(n) ? String(n) : String(parseFloat(n.toFixed(2)));

  const statsBox = document.querySelector("#start-screen .stats-box");
  if (statsBox) {
    statsBox.style.display = "block";
    statsBox.innerHTML = `
      <div class="font-black text-sm text-slate-900 mb-2.5">Test Summary</div>
      <div class="grid grid-cols-2 gap-2.5 text-xs font-bold text-slate-700">
        <div>• Total Questions: <strong class="text-slate-950">${totalActiveQs}</strong></div>
        <div>• Total Time: <strong class="text-slate-950">${totalMins} mins</strong></div>
        <div>• Max Marks: <strong class="text-slate-950">${fmtN(finalMaxMarks)}</strong></div>
        <div>• Marking: <strong class="text-slate-950">${sPos !== null ? `+${fmtN(sPos)}` : "+2"} / ${sNeg !== null ? `-${fmtN(sNeg)}` : "-0.5"}</strong></div>
      </div>
      <div class="mt-2 pt-2 border-t border-slate-200 flex justify-between text-xs font-bold">
        <span>Timing Mode:</span>
        <span style="color:${timingMode === "Sectional Timing" ? "#e65100" : "#1e3a8a"};font-weight:900;">${timingMode}</span>
      </div>`;
  }

  const startBtn = document.getElementById("tcs-start-btn");
  document.getElementById("tcs-resume-banner-box")?.remove();
  const pausedData = !tcsState.isCustomMode ? getPausedTestState(getCurrentTestStorageId()) : null;

  if (pausedData && startBtn) {
    startBtn.disabled = false;
    startBtn.style.background = "linear-gradient(135deg, #16a34a, #059669)";
    startBtn.textContent = `▶️ Resume Test (Q.${(pausedData.currentQIdx || 0) + 1} • ${formatHHMMSS(pausedData.secondsLeft || 0)}) →`;
    startBtn.onclick = () => window.resumeSavedTest();
    const fw = document.createElement("div");
    fw.id = "tcs-resume-banner-box";
    fw.style.marginTop = "10px";
    fw.innerHTML = `<button onclick="startFreshTest()" style="width:100%; padding:11px; border-radius:12px; border:1.5px solid #cbd5e1; background:#f8fafc; color:#334155; font-weight:800; font-size:13px; cursor:pointer;">🔄 Start Fresh Test</button>`;
    startBtn.parentNode.appendChild(fw);
  } else if (startBtn) {
    startBtn.disabled = false;
    startBtn.style.background = "linear-gradient(135deg, #2563eb, #3730a3)";
    startBtn.textContent = "Start Test →";
    startBtn.onclick = () => window.startTest();
  }
}

window.startFreshTest = function() { clearPausedTestState(); window.startTest(); };
window.resumeSavedTest = function() {
  const p = getPausedTestState(getCurrentTestStorageId());
  if (!p) { window.startTest(); return; }
  if (p.selectedOptionalByGroup) tcsState.selectedOptionalByGroup = p.selectedOptionalByGroup;
  populateActiveQuestionsFromChosenSections();
  tcsState.responses = p.responses || {};
  tcsState.isSectionalTiming = Boolean(p.isSectionalTiming);
  tcsState.isPartSwitchingRestricted = tcsState.isSectionalTiming || Boolean(p.isPartSwitchingRestricted);
  tcsState.sectionTimeAllocated = Array.isArray(p.sectionTimeAllocated) ? p.sectionTimeAllocated : [];
  tcsState.sectionSecondsLeft = Array.isArray(p.sectionSecondsLeft) ? p.sectionSecondsLeft : [];
  tcsState.activeSectionIndex = Math.min(p.activeSectionIndex || 0, Math.max(0, tcsState.activeSections.length - 1));
  tcsState.secondsLeft = p.secondsLeft || 60;
  tcsState.currentQIdx = Math.min(p.currentQIdx || 0, Math.max(0, tcsState.questions.length - 1));
  tcsState.strictMode = Boolean(document.getElementById("strictExamToggle")?.checked);
  tcsState.fiveMinWarned = false;
  if (p.lang) tcsState.lang = p.lang;
  if (tcsState.strictMode && !document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
  _openTcsOverlayToStep("live-test-screen");
  ensureCloseResumeUI();
  if (typeof window.skySetLiveAction === "function") window.skySetLiveAction("tests", `Live Test: ${(t && t.title) || "Mock Test"}`, String((t && t.id) || ""));
  if (typeof window.skyLogActivity === "function") window.skyLogActivity("test_start", `Started Test: ${(t && t.title) || "Mock Test"}`, `${tcsState.questions.length} Qs`, { test_id: String((t && t.id) || "") });
  renderTcsTabs();
  updateDynamicSubmitBtnLabel();
  loadQuestion(tcsState.currentQIdx);
  startTcsTimer();
  applyTcsFontSize();
};

window.selectOptionalSubject = function(g, s) { tcsState.selectedOptionalByGroup[g] = String(s); renderStartScreenUI(); };
function getActiveChosenSections() {
  const c = tcsState.selectedOptionalByGroup["A"];
  return tcsState.allParsedSections.filter(s => !s.isOptional || String(s.secId) === String(c));
}
function populateActiveQuestionsFromChosenSections() {
  const flat = [];
  tcsState.activeSections = getActiveChosenSections().map(sec => ({
    secId: sec.secId, name: sec.name, fixedTiming: sec.fixedTiming || 0, maximumMarks: sec.maximumMarks || 0, cutoffScore: sec.cutoffScore || 0,
    questions: sec.questions.map(q => {
      const copy = { ...q, originalIndex: flat.length, _sectionName: sec.name };
      flat.push(copy);
      return copy;
    })
  }));
  tcsState.questions = flat;
}

// =========================================================================
// 6. LIVE CBT TEST ENGINE + STRICT MODE + KEYBOARD SHORTCUTS
// =========================================================================
window.startTest = function() {
  const t = tcsState.testMeta || {};
  populateActiveQuestionsFromChosenSections();
  tcsState.responses = {};
  tcsState.currentQIdx = 0;
  tcsState.activeSectionIndex = 0;
  tcsState.tabSwitchWarnings = 0;
  tcsState.strictMode = Boolean(document.getElementById("strictExamToggle")?.checked);
  tcsState.fiveMinWarned = false;
  document.getElementById("tcsTabSwitchBadge")?.classList.add("hidden");

  if (tcsState.strictMode) {
    document.documentElement.requestFullscreen?.().catch(() => {});
    _tcsToast("🛡️ Strict Real-Exam Mode ON (3 tab switches = auto-submit)", "warning");
  }

  const tStr = String(t.time || "60").trim();
  const hasPlus = tStr.includes("+");
  const hasFixed = tcsState.activeSections.some(s => parseFloat(s.fixedTiming || 0) > 0);
  if (hasPlus) {
    const parts = tStr.split("+").map(n => (parseInt(n.trim()) || 0) * 60);
    tcsState.isSectionalTiming = true;
    tcsState.sectionTimeAllocated = tcsState.activeSections.map((_, i) => parts[i] || parts[0] || 0);
    tcsState.sectionSecondsLeft = [...tcsState.sectionTimeAllocated];
    tcsState.secondsLeft = tcsState.sectionSecondsLeft[0];
  } else if (hasFixed) {
    tcsState.isSectionalTiming = true;
    tcsState.sectionTimeAllocated = tcsState.activeSections.map(s => (parseFloat(s.fixedTiming) || 0) * 60);
    tcsState.sectionSecondsLeft = [...tcsState.sectionTimeAllocated];
    tcsState.secondsLeft = tcsState.sectionSecondsLeft[0];
  } else {
    tcsState.isSectionalTiming = false;
    tcsState.secondsLeft = (parseInt(tStr) || 60) * 60;
  }

  tcsState.isPartSwitchingRestricted = tcsState.isSectionalTiming || String(t.restrict_part_switching || "0") === "1";
  _openTcsOverlayToStep("live-test-screen");
  ensureCloseResumeUI();
  if (typeof window.skySetLiveAction === "function") window.skySetLiveAction("tests", `Live Test: ${(t && t.title) || "Mock Test"}`, String((t && t.id) || ""));
  if (typeof window.skyLogActivity === "function") window.skyLogActivity("test_start", `Started Test: ${(t && t.title) || "Mock Test"}`, `${tcsState.questions.length} Qs`, { test_id: String((t && t.id) || "") });
  renderTcsTabs();
  updateDynamicSubmitBtnLabel();
  loadQuestion(0);
  startTcsTimer();
  applyTcsFontSize();
};

function applyTcsFontSize() {
  const qEl = document.getElementById("tcs-q-text");
  const optEl = document.getElementById("tcs-options-container");
  if (qEl) qEl.style.fontSize = `${tcsState.fontSizePx}px`;
  if (optEl) optEl.style.fontSize = `${Math.max(13, tcsState.fontSizePx - 1)}px`;
}
window.adjustTcsFont = function(d) {
  tcsState.fontSizePx = Math.min(24, Math.max(13, tcsState.fontSizePx + d));
  localStorage.setItem("rwa_tcs_font_px", String(tcsState.fontSizePx));
  applyTcsFontSize();
};
window.toggleTcsNightMode = function() {
  const s = document.getElementById("tcs-app-wrapper");
  if (!s) return;
  const on = s.classList.toggle("tcs-night-exam");
  const btn = document.getElementById("tcsNightBtn");
  if (btn) btn.textContent = on ? "☀️" : "🌙";
};

document.addEventListener("visibilitychange", () => {
  const liveEl = document.getElementById("live-test-screen");
  const ov = document.getElementById("skyCbtOverlay");
  if (document.hidden && ov?.classList.contains("show") && liveEl && !liveEl.classList.contains("tcs-hidden") && !tcsState.isSubmitted) {
    tcsState.tabSwitchWarnings++;
    savePausedTestState();
    const b = document.getElementById("tcsTabSwitchBadge");
    if (b) { b.textContent = `⚠️ ${tcsState.tabSwitchWarnings}${tcsState.strictMode ? "/3" : ""}`; b.classList.remove("hidden"); }
    if (tcsState.strictMode && tcsState.tabSwitchWarnings >= 3) {
      playSubtleBeep();
      window.submitTest();
      _tcsToast("🛡️ 3 tab switches — Strict Exam Auto-Submitted!", "warning");
      return;
    }
    _tcsToast(`⚠️ Tab switch #${tcsState.tabSwitchWarnings} detected!`, "warning");
  }
});

document.addEventListener("keydown", (e) => {
  const ov = document.getElementById("skyCbtOverlay");
  const liveEl = document.getElementById("live-test-screen");
  if (!ov?.classList.contains("show") || !liveEl || liveEl.classList.contains("tcs-hidden") || tcsState.isSubmitted) return;
  if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
  if (["1", "2", "3", "4"].includes(e.key)) selectTcsOption(e.key);
  else if (e.key === "Enter") { e.preventDefault(); saveAndNext(); }
  else if (e.key.toLowerCase() === "m") markForReview();
  else if (e.key.toLowerCase() === "c") clearResponse();
  else if (e.key === "ArrowRight") nextQuestion();
  else if (e.key === "ArrowLeft") prevQuestion();
});

function updateDynamicSubmitBtnLabel() {
  const btn = document.getElementById("btn-submit-dynamic");
  if (btn) btn.textContent = (tcsState.isSectionalTiming && tcsState.activeSectionIndex < tcsState.activeSections.length - 1) ? "Submit Section" : "Submit";
}

function advanceToNextLockedSection() {
  if (tcsState.activeSectionIndex < tcsState.activeSections.length - 1) {
    tcsState.sectionSecondsLeft[tcsState.activeSectionIndex] = 0;
    tcsState.activeSectionIndex++;
    tcsState.secondsLeft = tcsState.sectionSecondsLeft[tcsState.activeSectionIndex];
    tcsState.fiveMinWarned = false;
    renderTcsTabs();
    updateDynamicSubmitBtnLabel();
    const fq = tcsState.activeSections[tcsState.activeSectionIndex].questions[0];
    if (fq) loadQuestion(fq.originalIndex);
    savePausedTestState();
  } else submitTest();
}

function formatMMSS(sec) {
  sec = Math.max(0, Math.floor(sec || 0));
  return `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
}
function formatHHMMSS(sec) {
  sec = Math.max(0, Math.floor(sec || 0));
  return `${String(Math.floor(sec / 3600)).padStart(2, "0")}:${String(Math.floor((sec % 3600) / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
}

let _tcsAutoSaveCounter = 0;
function startTcsTimer() {
  if (tcsState.timerInterval) clearInterval(tcsState.timerInterval);
  tcsState.timerInterval = setInterval(() => {
    if (tcsState.isSubmitted) return;
    const idx = tcsState.currentQIdx;
    if (!tcsState.responses[idx]) tcsState.responses[idx] = { status: "unattempted", chosenOption: null, timeSpent: 0 };
    tcsState.responses[idx].timeSpent = (tcsState.responses[idx].timeSpent || 0) + 1;
    const qt = document.getElementById("tcs-q-time");
    if (qt) qt.textContent = formatMMSS(tcsState.responses[idx].timeSpent);
    if (++_tcsAutoSaveCounter % 15 === 0) savePausedTestState();

    if (tcsState.strictMode && !tcsState.fiveMinWarned && tcsState.secondsLeft === 300) {
      tcsState.fiveMinWarned = true;
      playSubtleBeep();
      _tcsToast("⏰ Only 5 Minutes Remaining!", "warning");
    }

    if (tcsState.secondsLeft <= 0) {
      if (tcsState.isSectionalTiming && tcsState.activeSectionIndex < tcsState.activeSections.length - 1) {
        window.closeTcsActionModal();
        advanceToNextLockedSection();
        return;
      }
      clearInterval(tcsState.timerInterval);
      submitTest();
      return;
    }
    tcsState.secondsLeft--;
    if (tcsState.isSectionalTiming) tcsState.sectionSecondsLeft[tcsState.activeSectionIndex] = tcsState.secondsLeft;
    const te = document.getElementById("tcs-timer-display");
    if (te) te.textContent = formatHHMMSS(tcsState.secondsLeft);
  }, 1000);
}

function renderTcsTabs() {
  const w = document.getElementById("tcs-tabs-container");
  if (!w) return;
  w.innerHTML = tcsState.activeSections.map((sec, i) => {
    const act = i === tcsState.activeSectionIndex;
    const lck = tcsState.isPartSwitchingRestricted && !act;
    return `<div class="${act ? "tcs-tab active" : (lck ? "tcs-tab locked" : "tcs-tab")}" onclick="switchTcsSection(${i})">${lck ? (i < tcsState.activeSectionIndex ? "✅ " : "🔒 ") : ""}${_tcsEsc(sec.name)}</div>`;
  }).join("");
}

window.switchTcsSection = function(i) {
  if (tcsState.isPartSwitchingRestricted && i !== tcsState.activeSectionIndex) return;
  if (tcsState.isSectionalTiming) {
    tcsState.sectionSecondsLeft[tcsState.activeSectionIndex] = tcsState.secondsLeft;
    tcsState.secondsLeft = tcsState.sectionSecondsLeft[i];
  }
  tcsState.activeSectionIndex = i;
  renderTcsTabs();
  updateDynamicSubmitBtnLabel();
  const fq = tcsState.activeSections[i].questions[0];
  if (fq) loadQuestion(fq.originalIndex);
};

function _getQKeyForIdx(idx) {
  const q = tcsState.questions[idx] || {};
  return `test_${(tcsState.testMeta && tcsState.testMeta.id) || tcsState.activeTestKey}_q_${q.id || idx}`;
}

function loadQuestion(globalIdx) {
  const q = tcsState.questions[globalIdx];
  if (!q) return;
  let found = tcsState.activeSectionIndex;
  tcsState.activeSections.forEach((s, i) => { if (s.questions.some(sq => sq.originalIndex === globalIdx)) found = i; });
  if (found !== tcsState.activeSectionIndex) {
    if (tcsState.isPartSwitchingRestricted) return;
    if (tcsState.isSectionalTiming) {
      tcsState.sectionSecondsLeft[tcsState.activeSectionIndex] = tcsState.secondsLeft;
      tcsState.secondsLeft = tcsState.sectionSecondsLeft[found];
    }
    tcsState.activeSectionIndex = found;
    renderTcsTabs();
    updateDynamicSubmitBtnLabel();
  }
  tcsState.currentQIdx = globalIdx;
  if (!tcsState.responses[globalIdx]) tcsState.responses[globalIdx] = { status: "unattempted", chosenOption: null, timeSpent: 0 };

  const sec = tcsState.activeSections[tcsState.activeSectionIndex];
  const fs = document.getElementById("tcs-footer-sec-info");
  if (fs && sec) fs.textContent = sec.name;
  document.getElementById("tcs-q-num").textContent = globalIdx + 1;
  document.getElementById("tcs-q-time").textContent = formatMMSS(tcsState.responses[globalIdx].timeSpent || 0);

  const posNum = parseFloat(q.positive_marks ?? 2);
  const negNum = parseFloat(q.negative_marks ?? 0.5);
  document.getElementById("tcs-live-pos").textContent = `+${Number.isInteger(posNum) ? posNum : posNum.toFixed(2)}`;
  document.getElementById("tcs-live-neg").textContent = `-${Number.isInteger(negNum) ? negNum : negNum}`;

  const qKey = _getQKeyForIdx(globalIdx);
  const bmBtn = document.getElementById("tcs-bookmark-btn");
  if (bmBtn) {
    const saved = typeof window.isSkyCbtBookmarked === "function" && window.isSkyCbtBookmarked(qKey);
    bmBtn.textContent = saved ? "★ Saved" : "☆ Save";
    bmBtn.className = saved
      ? "px-2.5 py-1 rounded-lg bg-amber-500 text-white border border-amber-600 font-extrabold text-xs cursor-pointer"
      : "px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 border border-amber-300 font-extrabold text-xs cursor-pointer";
  }

  const qTxtBox = document.getElementById("tcs-q-text");
  qTxtBox.innerHTML = cleanQuestionHtml(
    (tcsState.lang === "hi" && (q.question_hi || q.question_hindi)) ? (q.question_hi || q.question_hindi) : (q.question || q.question_text || ""),
    false
  );

  const optBox = document.getElementById("tcs-options-container");
  const chosen = (tcsState.responses[globalIdx] || {}).chosenOption;
  const getOpt = (i) => (tcsState.lang === "hi" && (q[`option_${i}_hi`] || q[`option_${i}_hindi`] || q[`opt${i}_hi`]))
    ? (q[`option_${i}_hi`] || q[`option_${i}_hindi`] || q[`opt${i}_hi`])
    : (q[`option_${i}`] || q[`opt${i}`] || "");
  const opts = [
    { id: "1", text: getOpt(1) }, { id: "2", text: getOpt(2) },
    { id: "3", text: getOpt(3) }, { id: "4", text: getOpt(4) },
    getOpt(5) ? { id: "5", text: getOpt(5) } : null
  ].filter(o => o && o.text !== "");

  optBox.innerHTML = opts.map((o, i) => `
    <div class="${String(chosen) === String(o.id) ? "tcs-option selected" : "tcs-option"}" data-optid="${o.id}" onclick="selectTcsOption('${o.id}')">
      <span class="tcs-opt-letter">${["A", "B", "C", "D", "E"][i] || o.id}.</span>
      <div style="flex:1;word-break:break-word;">${cleanQuestionHtml(o.text, true)}</div>
    </div>`).join("");
  applyTcsFontSize();
  if (window.MathJax && MathJax.typesetPromise) MathJax.typesetPromise([qTxtBox, optBox]).catch(() => {});
}

window.selectTcsOption = function(optId) {
  const idx = tcsState.currentQIdx;
  tcsState.responses[idx] = {
    status: "attempted",
    chosenOption: optId,
    timeSpent: (tcsState.responses[idx] && tcsState.responses[idx].timeSpent) || 0
  };
  Array.from(document.getElementById("tcs-options-container").children).forEach(el => {
    el.className = el.getAttribute("data-optid") === String(optId) ? "tcs-option selected" : "tcs-option";
  });
};

function _buildBookmarkPayload(idx) {
  const q = tcsState.questions[idx];
  if (!q) return null;
  const optsEn = [q.option_1 || q.opt1, q.option_2 || q.opt2, q.option_3 || q.opt3, q.option_4 || q.opt4, q.option_5 || q.opt5].filter(Boolean).map(o => cleanQuestionHtml(o, true));
  const optsHi = [1, 2, 3, 4, 5].map(i => q[`option_${i}_hi`] || q[`option_${i}_hindi`] || q[`opt${i}_hi`] || q[`option_${i}`] || q[`opt${i}`]).filter(Boolean).map(o => cleanQuestionHtml(o, true));
  const expEn = q.solution_text || q.explanation || q.solution || "";
  const expHi = q.explanation_hi || q.solution_hi || expEn;
  return {
    q_id: _getQKeyForIdx(idx),
    exam_title: (tcsState.testMeta && tcsState.testMeta.title) || "Mock Test",
    subject: q._sectionName || q.subject || "General",
    question_en: cleanQuestionHtml(q.question || q.question_text || "", false),
    question_hi: cleanQuestionHtml(q.question_hi || q.question_hindi || q.question || "", false),
    options_en: optsEn,
    options_hi: optsHi.length ? optsHi : optsEn,
    correct_index: Math.max(0, (parseInt(q.answer || q.correct_option || "1", 10) || 1) - 1),
    solution: cleanQuestionHtml(expEn, false),
    solution_en: cleanQuestionHtml(expEn, false),
    solution_hi: cleanQuestionHtml(expHi, false)
  };
}

window.toggleCurrentQuestionBookmark = async function() {
  const payload = _buildBookmarkPayload(tcsState.currentQIdx);
  if (!payload || typeof window.toggleSkyCbtBookmark !== "function") return;
  const saved = await window.toggleSkyCbtBookmark(payload);
  const bmBtn = document.getElementById("tcs-bookmark-btn");
  if (bmBtn) {
    bmBtn.textContent = saved ? "★ Saved" : "☆ Save";
    bmBtn.className = saved
      ? "px-2.5 py-1 rounded-lg bg-amber-500 text-white border border-amber-600 font-extrabold text-xs cursor-pointer"
      : "px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 border border-amber-300 font-extrabold text-xs cursor-pointer";
  }
};

window.toggleSolutionQuestionBookmark = async function() {
  const payload = _buildBookmarkPayload(tcsState.activeFullSolIdx);
  if (!payload || typeof window.toggleSkyCbtBookmark !== "function") return;
  const saved = await window.toggleSkyCbtBookmark(payload);
  const bmBtn = document.getElementById("fs-bookmark-btn");
  if (bmBtn) {
    bmBtn.textContent = saved ? "★ Saved" : "☆ Save";
    bmBtn.className = saved
      ? "px-2.5 py-1 rounded-lg bg-amber-500 text-white border border-amber-600 font-extrabold text-xs cursor-pointer"
      : "px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 border border-amber-300 font-extrabold text-xs cursor-pointer";
  }
};

window.flagCurrentLiveQuestion = function() {
  const q = tcsState.questions[tcsState.currentQIdx];
  if (q && typeof window.flagSkyCbtQuestion === "function") window.flagSkyCbtQuestion(q, tcsState.testMeta || {}, tcsState.currentQIdx + 1);
};
window.flagFullSolQuestion = function() {
  const q = tcsState.questions[tcsState.activeFullSolIdx];
  if (q && typeof window.flagSkyCbtQuestion === "function") window.flagSkyCbtQuestion(q, tcsState.testMeta || {}, tcsState.activeFullSolIdx + 1);
};

window.saveAndNext = function() {
  const c = tcsState.responses[tcsState.currentQIdx] || { timeSpent: 0 };
  c.status = c.chosenOption ? "attempted" : "unattempted";
  tcsState.responses[tcsState.currentQIdx] = c;
  nextQuestion();
};
window.markForReview = function() {
  const c = tcsState.responses[tcsState.currentQIdx] || { timeSpent: 0 };
  tcsState.responses[tcsState.currentQIdx] = { ...c, status: c.chosenOption ? "marked_attempted" : "marked" };
  nextQuestion();
};
window.clearResponse = function() {
  tcsState.responses[tcsState.currentQIdx] = { status: "unattempted", chosenOption: null, timeSpent: (tcsState.responses[tcsState.currentQIdx] && tcsState.responses[tcsState.currentQIdx].timeSpent) || 0 };
  loadQuestion(tcsState.currentQIdx);
};
window.nextQuestion = function() {
  if (tcsState.isPartSwitchingRestricted) {
    const s = tcsState.activeSections[tcsState.activeSectionIndex];
    if (s && s.questions.length && tcsState.currentQIdx >= s.questions[s.questions.length - 1].originalIndex) return;
  }
  if (tcsState.currentQIdx < tcsState.questions.length - 1) loadQuestion(tcsState.currentQIdx + 1);
};
window.prevQuestion = function() {
  if (tcsState.isPartSwitchingRestricted) {
    const s = tcsState.activeSections[tcsState.activeSectionIndex];
    if (s && s.questions.length && tcsState.currentQIdx <= s.questions[0].originalIndex) return;
  }
  if (tcsState.currentQIdx > 0) loadQuestion(tcsState.currentQIdx - 1);
};
window.toggleTcsLangMode = function() {
  tcsState.lang = tcsState.lang === "en" ? "hi" : "en";
  if (!document.getElementById("live-test-screen").classList.contains("tcs-hidden")) loadQuestion(tcsState.currentQIdx);
  else if (!document.getElementById("solutions-screen").classList.contains("tcs-hidden")) renderSolutionsList(tcsState.activeSolFilter);
  else if (!document.getElementById("full-sol-screen").classList.contains("tcs-hidden")) renderFullSolutionContent(tcsState.activeFullSolIdx);
};
window.toggleTcsFullScreen = function() {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
  else document.exitFullscreen?.().catch(() => {});
};
window.toggleTcsPalette = function() {
  const p = document.getElementById("tcs-palette");
  p.classList.toggle("show");
  if (p.classList.contains("show")) renderTcsAccordionGrid();
};

function renderTcsAccordionGrid() {
  const cont = document.getElementById("tcs-accordion-container");
  cont.innerHTML = "";
  tcsState.activeSections.forEach((sec, sIdx) => {
    const locked = tcsState.isPartSwitchingRestricted && sIdx !== tcsState.activeSectionIndex;
    let att = 0, una = 0, mar = 0;
    let gHtml = `<div class="tcs-q-grid ${locked ? "" : "open"}" id="grid_sec_${sIdx}">`;
    sec.questions.forEach(sq => {
      const r = tcsState.responses[sq.originalIndex];
      let cls = "tcs-q-box st-not-ans";
      if (r) {
        if (r.status === "attempted") { cls = "tcs-q-box st-ans"; att++; }
        else if (r.status === "marked") { cls = "tcs-q-box st-mark"; mar++; }
        else if (r.status === "marked_attempted") { cls = "tcs-q-box st-mark-ans"; att++; }
        else una++;
      } else una++;
      gHtml += `<div class="${cls}" ${locked ? `style="opacity:0.5;cursor:not-allowed;"` : `onclick="jumpToQuestion(${sq.originalIndex})"`}>${sq.originalIndex + 1}</div>`;
    });
    gHtml += `</div>`;
    cont.innerHTML += `<div class="tcs-accordion"><div class="tcs-acc-header" onclick="toggleGridSec(${sIdx})"><span>${locked ? (sIdx < tcsState.activeSectionIndex ? "✅ " : "🔒 ") : ""}${_tcsEsc(sec.name)}</span><span>${locked ? "🔒" : "▼"}</span></div><div class="tcs-acc-stats"><span>Att: ${att}</span><span>Marked: ${mar}</span><span>Un-Att: ${una}</span></div>${gHtml}</div>`;
  });
}
window.toggleGridSec = function(i) { if (tcsState.isPartSwitchingRestricted && i !== tcsState.activeSectionIndex) return; document.getElementById(`grid_sec_${i}`)?.classList.toggle("open"); };
window.jumpToQuestion = function(gi) {
  if (tcsState.isPartSwitchingRestricted) {
    const s = tcsState.activeSections[tcsState.activeSectionIndex];
    if (s && !s.questions.some(sq => sq.originalIndex === gi)) return;
  }
  toggleTcsPalette();
  loadQuestion(gi);
};

// =========================================================================
// 7. SUBMIT + 4-COLOUR HEATMAP + CUT-OFF + LEADERBOARD + SCORECARD PNG
// =========================================================================
window.handleDynamicSubmit = function() {
  if (tcsState.isSectionalTiming && tcsState.activeSectionIndex < tcsState.activeSections.length - 1) {
    ensureCloseResumeUI();
    const c = tcsState.activeSections[tcsState.activeSectionIndex];
    const n = tcsState.activeSections[tcsState.activeSectionIndex + 1];
    const m = document.getElementById("tcs-action-modal");
    const b = document.getElementById("tcs-action-modal-content");
    if (m && b) {
      b.innerHTML = `<div style="font-size:32px;margin-bottom:8px;">🔒</div><h3 style="font-size:17px;font-weight:800;margin:0 0 6px 0;">Submit Current Section?</h3><p style="font-size:13px;color:#475569;font-weight:600;margin-bottom:18px;">Submit <b>${_tcsEsc(c ? c.name : "")}</b> and move to <b>${_tcsEsc(n ? n.name : "")}</b>?</p><div style="display:flex;gap:10px;"><button onclick="closeTcsActionModal()" style="flex:1;padding:12px;border-radius:10px;border:1.5px solid #cbd5e1;background:#f8fafc;font-weight:800;cursor:pointer;">Cancel</button><button onclick="confirmSectionSubmit()" style="flex:1;padding:12px;border-radius:10px;border:none;background:#1a237e;color:#fff;font-weight:800;cursor:pointer;">Yes, Next ➔</button></div>`;
      m.classList.remove("tcs-hidden");
    }
    return;
  }
  prepareSubmit();
};
window.confirmSectionSubmit = function() { window.closeTcsActionModal(); advanceToNextLockedSection(); };

window.prepareSubmit = function() {
  if (tcsState.isSectionalTiming && tcsState.activeSectionIndex < tcsState.activeSections.length - 1) { window.handleDynamicSubmit(); return; }
  document.getElementById("tcs-palette").classList.remove("show");
  _openTcsOverlayToStep("submit-screen");
  document.getElementById("submit-summary-container").innerHTML = tcsState.activeSections.map(sec => {
    let att = 0, una = 0, mar = 0;
    sec.questions.forEach(sq => {
      const r = tcsState.responses[sq.originalIndex];
      if (r && (r.status === "attempted" || r.status === "marked_attempted")) att++;
      else if (r && r.status === "marked") mar++;
      else una++;
    });
    return `<div class="section-summary-card"><h3 class="font-black text-base text-slate-900 mb-3">${_tcsEsc(sec.name)}</h3><div class="grid grid-cols-2 gap-2.5 text-xs font-black"><div class="px-3 py-2 rounded-xl bg-slate-100 text-slate-800 text-center">Total: ${sec.questions.length}</div><div class="px-3 py-2 rounded-xl bg-blue-600 text-white text-center">Attempted: ${att}</div><div class="px-3 py-2 rounded-xl bg-amber-400 text-slate-900 text-center">Marked: ${mar}</div><div class="px-3 py-2 rounded-xl bg-slate-500 text-white text-center">Unattempted: ${una}</div></div></div>`;
  }).join("");
};
window.closeSubmit = function() { _openTcsOverlayToStep("live-test-screen"); };

function renderCategoryCutoffPredictor(score, maxMarks) {
  const box = document.getElementById("tcsCutoffBody");
  if (!box) return;
  const rawCat = String((window.SKY && window.SKY.user && window.SKY.user.category) || "UR").toUpperCase();
  let userCat = "UR";
  if (rawCat.includes("OBC")) userCat = "OBC";
  else if (rawCat.includes("EWS")) userCat = "EWS";
  else if (rawCat.includes("SC")) userCat = "SC";
  else if (rawCat.includes("ST")) userCat = "ST";

  const cutoffs = {
    UR: Math.round(maxMarks * 0.78), OBC: Math.round(maxMarks * 0.74),
    EWS: Math.round(maxMarks * 0.73), SC: Math.round(maxMarks * 0.67), ST: Math.round(maxMarks * 0.62)
  };
  const myCut = cutoffs[userCat] || cutoffs.UR;
  const diff = Number((score - myCut).toFixed(1));
  const safe = diff >= 0;

  box.innerHTML = `
    <div class="p-3 rounded-xl border ${safe ? "bg-emerald-50 border-emerald-300 text-emerald-900" : "bg-rose-50 border-rose-300 text-rose-900"} font-extrabold">
      ${safe ? `✅ Safe Zone (${userCat})` : `⚠️ Below Cut-Off (${userCat})`} — Expected ${userCat} Cut-Off: <strong>${myCut}/${maxMarks}</strong> • Your Score: <strong>${score}</strong> (${diff >= 0 ? `+${diff}` : diff})
    </div>
    <div class="grid grid-cols-5 gap-1.5 text-center text-[10px] font-black">
      ${Object.entries(cutoffs).map(([k, v]) => `<div class="p-1.5 rounded-lg ${k === userCat ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-700"}">${k}<br>${v}</div>`).join("")}
    </div>`;
}

function render4ColorTimeHeatmap() {
  const grid = document.getElementById("tcsHeatmapGrid");
  if (!grid) return;
  grid.innerHTML = tcsState.questions.map((q, i) => {
    const r = tcsState.responses[i] || {};
    const spent = r.timeSpent || 0;
    const ans = String(q.answer || q.correct_option || "1").trim();
    let cls = "hm-un", tip = `Q.${i + 1}: Skipped (${spent}s)`;
    if (r.chosenOption) {
      if (String(r.chosenOption) === ans) {
        cls = spent < 45 ? "hm-fc" : "hm-sc";
        tip = `Q.${i + 1}: ${spent < 45 ? "Fast" : "Slow"} Correct (${spent}s)`;
      } else {
        cls = spent >= 60 ? "hm-sw" : "hm-fw";
        tip = `Q.${i + 1}: ${spent >= 60 ? "Time-Trap" : (spent <= 5 ? "Fast Tukka" : "Wrong")} (${spent}s)`;
      }
    }
    return `<div onclick="openFullSolution(${i})" class="hm-cell ${cls}" title="${tip}">${i + 1}</div>`;
  }).join("");
}

window.submitTest = function(isRestoringSaved = false, fallbackSavedStats = null) {
  if (tcsState.timerInterval) clearInterval(tcsState.timerInterval);
  if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
  tcsState.isSubmitted = true;
  if (!isRestoringSaved) clearPausedTestState();

  _openTcsOverlayToStep("analysis-screen");

  let correct = 0, incorrect = 0, unattempted = 0, score = 0, timeCorr = 0, timeInc = 0, timeUna = 0, maxMarks = 0;
  const hasResponses = tcsState.responses && Object.keys(tcsState.responses).length > 0;
  const wrongForMistakes = [], timeTraps = [], fastGuesses = [];

  tcsState.questions.forEach((q, i) => {
    const pos = parseFloat(q.positive_marks ?? 2), neg = parseFloat(q.negative_marks ?? 0.5);
    maxMarks += pos;
    const r = tcsState.responses[i] || {}, spent = r.timeSpent || 0;
    const correctAns = String(q.answer || q.correct_option || "1").trim();
    if (!r.chosenOption) { unattempted++; timeUna += spent; }
    else if (String(r.chosenOption) === correctAns) { correct++; score += pos; timeCorr += spent; }
    else {
      incorrect++; score -= neg; timeInc += spent;
      wrongForMistakes.push({ qObj: q, chosenOption: r.chosenOption, idx: i });
      if (spent >= 60) timeTraps.push({ idx: i, spent });
      if (spent > 0 && spent <= 5) fastGuesses.push({ idx: i, spent });
    }
  });

  if (maxMarks === 0 && tcsState.testMeta && !isNaN(parseFloat(tcsState.testMeta.marks))) maxMarks = parseFloat(tcsState.testMeta.marks);
  score = parseFloat(score.toFixed(2));
  maxMarks = Math.round(maxMarks);

  if (isRestoringSaved && !hasResponses && fallbackSavedStats) {
    score = fallbackSavedStats.score ?? score; maxMarks = fallbackSavedStats.maxMarks ?? maxMarks;
    correct = fallbackSavedStats.correct ?? correct; incorrect = fallbackSavedStats.incorrect ?? incorrect; unattempted = fallbackSavedStats.unattempted ?? unattempted;
    timeCorr = fallbackSavedStats.timeCorr ?? timeCorr; timeInc = fallbackSavedStats.timeInc ?? timeInc; timeUna = fallbackSavedStats.timeUna ?? timeUna;
  }

  const accuracy = (correct + incorrect) > 0 ? Math.round((correct / (correct + incorrect)) * 100) : 0;
  const totalSpentSec = timeCorr + timeInc + timeUna;

  tcsState.lastSubmittedScore = score;
  tcsState.lastMaxMarks = maxMarks;
  tcsState.lastAccuracy = accuracy;
  tcsState.lastTotalSpentSec = totalSpentSec;
  tcsState.lastCounts = { correct, incorrect, unattempted };
  tcsState.lastWrongQuestions = wrongForMistakes.map(x => x.qObj);

  const sCont = document.getElementById("analysis-sections-container");
  const weakCard = document.getElementById("weak-areas-card");
  const weakList = document.getElementById("weak-areas-list");
  sCont.innerHTML = "";
  const weakSubjects = [], secStatsPayload = [];

  tcsState.activeSections.forEach(sec => {
    let sCorr = 0, sInc = 0, sUna = 0, sScore = 0, stCorr = 0, stInc = 0, stUna = 0;
    sec.questions.forEach(sq => {
      const r = tcsState.responses[sq.originalIndex] || {};
      const ans = String(sq.answer || sq.correct_option || "1").trim();
      const pos = parseFloat(sq.positive_marks ?? 2), neg = parseFloat(sq.negative_marks ?? 0.5), sp = r.timeSpent || 0;
      if (!r.chosenOption) { sUna++; stUna += sp; }
      else if (String(r.chosenOption) === ans) { sCorr++; sScore += pos; stCorr += sp; }
      else { sInc++; sScore -= neg; stInc += sp; }
    });
    if (isRestoringSaved && !hasResponses && tcsState.activeSections.length === 1 && fallbackSavedStats) {
      sCorr = correct; sInc = incorrect; sUna = unattempted; sScore = score;
    }
    const sAcc = (sCorr + sInc) > 0 ? Math.round((sCorr / (sCorr + sInc)) * 100) : 0;
    if (sAcc < 50 || sCorr < sec.questions.length * 0.35) {
      weakSubjects.push(`${sec.name} (Accuracy: ${sAcc}%, Correct: ${sCorr}/${sec.questions.length})`);
    }
    secStatsPayload.push({ name: sec.name, score: Number(sScore.toFixed(1)), correct: sCorr, incorrect: sInc, unattempted: sUna, accuracy: sAcc });

    sCont.innerHTML += `
      <div class="a-card">
        <div class="subj-header"><div class="subj-name">${_tcsEsc(sec.name)}</div><div class="black-circle"><span>Score</span><span>${sScore.toFixed(1)}</span></div></div>
        <div class="subj-q-stats">Total Questions: ${sec.questions.length} • Accuracy: ${sAcc}%</div>
        <div class="time-split">
          <div class="col"><div class="c-green">Correct</div><div class="val-num">${sCorr}</div><div class="val-time">${formatMMSS(stCorr)}</div></div>
          <div class="col"><div class="c-red">Incorrect</div><div class="val-num">${sInc}</div><div class="val-time">${formatMMSS(stInc)}</div></div>
          <div class="col"><div class="c-grey">Unattempted</div><div class="val-num">${sUna}</div><div class="val-time">${formatMMSS(stUna)}</div></div>
        </div>
      </div>`;
  });

  if (!isRestoringSaved && typeof window.recordSkyTestAttempt === "function") {
    window.recordSkyTestAttempt({
      testId: (tcsState.testMeta && tcsState.testMeta.id) || tcsState.activeTestKey,
      title: (tcsState.testMeta && tcsState.testMeta.title) || "Mock Test",
      seriesId: (tcsState.testMeta && (tcsState.testMeta.seriesId || tcsState.testMeta.series_id)) || "",
      score, maxMarks, correct, incorrect, unattempted, accuracy,
      timeCorr, timeInc, timeUna, sectionStats: secStatsPayload,
      testMeta: tcsState.testMeta, responses: tcsState.responses,
      selectedOptionalByGroup: tcsState.selectedOptionalByGroup,
      activeSectionsSnapshot: tcsState.activeSections, questionsSnapshot: tcsState.questions,
      wrongPayloads: wrongForMistakes.slice(0, 20).map(w => _buildBookmarkPayload(w.idx)).filter(Boolean)
    });
  }

  document.getElementById("res-score").textContent = `${score}/${maxMarks}`;
  document.getElementById("res-correct").textContent = correct;
  document.getElementById("res-incorrect").textContent = incorrect;
  document.getElementById("res-unatt").textContent = unattempted;
  document.getElementById("res-acc").textContent = `${accuracy}%`;
  document.getElementById("res-rank").textContent = "Syncing...";
  document.getElementById("res-perc").textContent = "--";

  render4ColorTimeHeatmap();
  renderCategoryCutoffPredictor(score, maxMarks);

  // Section Accuracy Spline Waveform
  if (typeof window.renderSplineWaveformSvg === "function") {
    const wavePts = secStatsPayload.map(s => ({
      label: String(s.name || "Sec").split(" ")[0],
      value: s.accuracy,
      detail: `${s.name}: Score ${s.score} • Accuracy ${s.accuracy}% (✓${s.correct} / ✕${s.incorrect} / −${s.unattempted})`
    }));
    window.renderSplineWaveformSvg("tcsAnalysisWaveContainer", "tcsAnalysisWaveReadout", wavePts);
  }

  // Feed Mistake Bank + Weekly XP
  if (!isRestoringSaved) {
    if (wrongForMistakes.length && typeof window.tsAddMistakeQuestions === "function") {
      window.tsAddMistakeQuestions(wrongForMistakes, tcsState.testMeta || {});
    }
    if (typeof window.tsAwardXp === "function") {
      window.tsAwardXp(Math.max(15, Math.round(accuracy / 2)), "Mock Test Completed");
    }
  }

  // 1-v-1 Friend Challenge Result Banner
  const chBanner = document.getElementById("tcsChallengeResultBanner");
  if (chBanner) {
    const ch = window.ACTIVE_CHALLENGE;
    if (!isRestoringSaved && ch && String(ch.test_id) === String((tcsState.testMeta && tcsState.testMeta.id) || "")) {
      const won = score > ch.challenger_score;
      const tie = score === ch.challenger_score;
      chBanner.innerHTML = `<div class="text-center space-y-1"><div class="text-xs font-black uppercase text-indigo-700">⚔️ 1-V-1 CHALLENGE RESULT</div><div class="text-lg font-black text-slate-900">${won ? "🏆 YOU WON!" : (tie ? "🤝 IT'S A TIE!" : "🔥 SO CLOSE!")}</div><div class="text-xs font-bold text-slate-700">You: <strong>${score}/${maxMarks}</strong> (${accuracy}%) vs ${_tcsEsc(ch.challenger_name)}: <strong>${ch.challenger_score}/${ch.max_marks}</strong> (${ch.challenger_accuracy}%)</div></div>`;
      chBanner.classList.remove("hidden");
    } else {
      chBanner.classList.add("hidden");
    }
  }

  document.getElementById("cmp-score").textContent = score;
  document.getElementById("cmp-top").textContent = (maxMarks * 0.88).toFixed(1);
  document.getElementById("cmp-avg").textContent = (maxMarks * 0.48).toFixed(1);
  document.getElementById("cmp-acc").textContent = `${accuracy}%`;
  document.getElementById("cmp-c").textContent = correct;
  document.getElementById("cmp-top-c").textContent = Math.round(tcsState.questions.length * 0.9);
  document.getElementById("cmp-avg-c").textContent = Math.round(tcsState.questions.length * 0.52);
  document.getElementById("cmp-w").textContent = incorrect;
  document.getElementById("cmp-top-w").textContent = Math.round(tcsState.questions.length * 0.04);
  document.getElementById("cmp-avg-w").textContent = Math.round(tcsState.questions.length * 0.18);

  const totalQ = tcsState.questions.length || (correct + incorrect + unattempted) || 1;
  const cDeg = (correct / totalQ) * 360, wDeg = cDeg + (incorrect / totalQ) * 360;
  const donut = document.getElementById("res-donut");
  if (donut) donut.style.background = `conic-gradient(#22c55e 0deg ${cDeg}deg, #ef4444 ${cDeg}deg ${wDeg}deg, #6366f1 ${wDeg}deg 360deg)`;
  document.getElementById("ts-box-corr").innerHTML = `Correct<br>${formatMMSS(timeCorr)}`;
  document.getElementById("ts-box-una").innerHTML = `Unattempted: ${formatMMSS(timeUna)}`;
  document.getElementById("ts-box-inc").innerHTML = `Incorrect<br>${formatMMSS(timeInc)}`;

  const trapBox = document.getElementById("tcsTimeTrapList");
  if (trapBox) {
    let tHtml = "";
    if (timeTraps.length) tHtml += `<div class="p-3 rounded-xl bg-rose-50 border border-rose-200"><div class="font-black text-rose-700 mb-1.5">⏳ ${timeTraps.length} Time Traps (>60s Wrong)</div><div class="flex flex-wrap gap-1.5">${timeTraps.map(x => `<button onclick="openFullSolution(${x.idx})" class="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold text-[11px] border-0 cursor-pointer">Q${x.idx + 1} (${x.spent}s)</button>`).join("")}</div></div>`;
    if (fastGuesses.length) tHtml += `<div class="p-3 rounded-xl bg-amber-50 border border-amber-200"><div class="font-black text-amber-800 mb-1.5">🎲 ${fastGuesses.length} Fast Guess (≤5s Wrong)</div><div class="flex flex-wrap gap-1.5">${fastGuesses.map(x => `<button onclick="openFullSolution(${x.idx})" class="px-2.5 py-1 rounded-lg bg-amber-500 text-white font-bold text-[11px] border-0 cursor-pointer">Q${x.idx + 1} (${x.spent}s)</button>`).join("")}</div></div>`;
    trapBox.innerHTML = tHtml || `<div class="p-3 rounded-xl bg-emerald-50 text-emerald-800 font-bold">✅ Great Exam Discipline! Koi major Time-Trap ya Fast Guess detect nahi hua.</div>`;
  }

  const rem = document.getElementById("dynamic-remark");
  if (rem) {
    rem.style.display = "block";
    if (accuracy >= 80 && correct > 0) { rem.className = "remark-banner rem-excellent"; rem.textContent = "🎉 Excellent Performance! Keep it up!"; }
    else if (accuracy >= 50 && correct > 0) { rem.className = "remark-banner rem-great"; rem.textContent = "👍 Good Attempt! Practice more to reach the top."; }
    else { rem.className = "remark-banner rem-poor"; rem.textContent = "⚠️ Needs Improvement! Review Time-Traps & Mistake Bank."; }
  }
  if (weakCard && weakList) {
    weakCard.style.display = weakSubjects.length ? "block" : "none";
    weakList.innerHTML = weakSubjects.map(w => `<li>${_tcsEsc(w)}</li>`).join("");
  }

  const u = (window.SKY && window.SKY.user) || {};
  const attemptPayload = {
    user_id: String(u.user_id || "guest"),
    user_name: String(u.name || "RWA Student"),
    test_id: String((tcsState.testMeta && tcsState.testMeta.id) || "custom"),
    test_title: `[PAID-TS] ${(tcsState.testMeta && tcsState.testMeta.title) || "Mock Test"}`,
    series_id: String((tcsState.testMeta && (tcsState.testMeta.seriesId || tcsState.testMeta.series_id || tcsState.testMeta.test_series_id)) || ""),
    score, max_marks: maxMarks, correct, incorrect, unattempted, accuracy,
    time_taken_sec: totalSpentSec, section_stats: secStatsPayload,
    time_traps_count: timeTraps.length, fast_guesses_count: fastGuesses.length
  };
  if (!isRestoringSaved && typeof window.skyLogActivity === "function") {
    window.skyLogActivity("test_submit", `Completed Test: ${(tcsState.testMeta && tcsState.testMeta.title) || "Mock Test"}`, `Score ${score}/${maxMarks} (${accuracy}% Acc)`, attemptPayload);
  }
  if (!isRestoringSaved && typeof window.skyLogActivity === "function") {
    window.skyLogActivity("test_submit", `Completed Test: ${(tcsState.testMeta && tcsState.testMeta.title) || "Mock Test"}`, `Score ${score}/${maxMarks} (${accuracy}% Acc)`, attemptPayload);
  }
  if (!isRestoringSaved && typeof window.skyLogActivity === "function") {
    window.skyLogActivity("test_submit", `Completed Test: ${(tcsState.testMeta && tcsState.testMeta.title) || "Mock Test"}`, `Score ${score}/${maxMarks} (${accuracy}% Acc)`, attemptPayload);
  }
  syncScoreAndLoadLeaderboard(attemptPayload, isRestoringSaved, score, maxMarks);
};

async function syncScoreAndLoadLeaderboard(attemptPayload, isRestoringSaved, score, maxMarks) {
  const lbBody = document.getElementById("tcsLeaderboardBody");
  const lbBadge = document.getElementById("lbParticipantsBadge");

  try {
    let res = null;
    if (typeof window.rwaSecureFetch === "function") {
      res = !isRestoringSaved
        ? await window.rwaSecureFetch(`${SKY_VAULT_BACKEND_BASE}/api/test/submit`, { method: "POST", body: attemptPayload })
        : await window.rwaSecureFetch(`${SKY_VAULT_BACKEND_BASE}/api/test/leaderboard?test_id=${encodeURIComponent(attemptPayload.test_id)}&user_id=${encodeURIComponent(attemptPayload.user_id)}`);
    }
    const json = res && res.data;

    if (json && json.status === "success" && json.leaderboard) {
      const lb = json.leaderboard;
      tcsState.lastRankStr = lb.my_rank ? `#${lb.my_rank}/${lb.total_participants}` : "#1";
      tcsState.lastPercStr = `${lb.my_percentile ?? 100}%ile`;
      document.getElementById("res-rank").textContent = tcsState.lastRankStr;
      document.getElementById("res-perc").textContent = tcsState.lastPercStr;

      if (lb.topper) {
        document.getElementById("cmp-top").textContent = lb.topper.score;
        document.getElementById("cmp-top-a").textContent = `${lb.topper.accuracy}%`;
        document.getElementById("cmp-top-c").textContent = lb.topper.correct;
        document.getElementById("cmp-top-w").textContent = lb.topper.incorrect;
      }
      if (lb.total_participants > 0) {
        document.getElementById("cmp-avg").textContent = lb.avg_score;
        document.getElementById("cmp-avg-a").textContent = `${lb.avg_accuracy}%`;
      }
      if (lbBadge) lbBadge.textContent = `${lb.total_participants} Students`;

      if (lbBody) {
        const myUid = String(attemptPayload.user_id);
        const rows = lb.top_10 || [];
        lbBody.innerHTML = rows.length ? rows.map(row => {
          const isMe = String(row.user_id) === myUid;
          const medal = row.rank === 1 ? "🥇" : row.rank === 2 ? "🥈" : row.rank === 3 ? "🥉" : `#${row.rank}`;
          return `<div class="flex justify-between items-center p-2.5 rounded-xl ${isMe ? "bg-indigo-100/90 border border-indigo-400 font-black" : "bg-slate-50 border border-slate-200/80"}"><div class="flex items-center gap-2 min-w-0"><span class="font-black text-indigo-800 w-7">${medal}</span><span class="truncate font-bold text-slate-900">${_tcsEsc(row.user_name)}${isMe ? " (You)" : ""}</span></div><div class="text-right shrink-0"><span class="font-black text-blue-700">${row.score}/${row.max_marks}</span><span class="text-[10px] text-emerald-700 ml-1">(${row.accuracy}%)</span></div></div>`;
        }).join("") : `<div class="text-slate-500 font-bold text-center py-2">First rank recorded!</div>`;
      }
      return;
    }
  } catch {}

  if (!isRestoringSaved) enqueueOfflineSubmit(attemptPayload);
  tcsState.lastRankStr = score >= maxMarks * 0.75 ? "#12" : "#148";
  tcsState.lastPercStr = `${Math.min(99.8, Math.max(15, (score / (maxMarks || 1)) * 100 + 12)).toFixed(1)}%ile`;
  document.getElementById("res-rank").textContent = tcsState.lastRankStr;
  document.getElementById("res-perc").textContent = tcsState.lastPercStr;
  if (lbBody) lbBody.innerHTML = `<div class="text-slate-500 font-bold text-center py-2">Score safely saved — network aate hi rank update ho jayegi.</div>`;
}

window.shareScorecardPng = function() {
  const canvas = document.createElement("canvas");
  canvas.width = 900; canvas.height = 1050;
  const ctx = canvas.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 900, 1050);
  grad.addColorStop(0, "#1e1b4b"); grad.addColorStop(0.55, "#2563eb"); grad.addColorStop(1, "#0ea5e9");
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 900, 1050);

  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.roundRect(50, 150, 800, 820, 36); ctx.fill();

  ctx.fillStyle = "#ffffff"; ctx.textAlign = "center";
  ctx.font = "900 42px Segoe UI, Arial"; ctx.fillText("RWA SKY PORTAL", 450, 80);
  ctx.font = "700 22px Segoe UI, Arial"; ctx.fillStyle = "#bae6fd"; ctx.fillText("OFFICIAL MOCK TEST SCORECARD", 450, 118);

  const studentName = (window.SKY && window.SKY.user && window.SKY.user.name) || "RWA Student";
  const testTitle = ((tcsState.testMeta && tcsState.testMeta.title) || "Paid Mock Test").slice(0, 42);

  ctx.fillStyle = "#0f172a"; ctx.font = "900 36px Segoe UI, Arial"; ctx.fillText(studentName, 450, 235);
  ctx.fillStyle = "#4f46e5"; ctx.font = "700 24px Segoe UI, Arial"; ctx.fillText(testTitle, 450, 280);

  const boxes = [
    { x: 95, y: 330, bg: "#ffedd5", lbl: "SCORE", val: `${tcsState.lastSubmittedScore}/${tcsState.lastMaxMarks}` },
    { x: 475, y: 330, bg: "#fef3c7", lbl: "ALL-INDIA RANK", val: tcsState.lastRankStr },
    { x: 95, y: 525, bg: "#dcfce7", lbl: "PERCENTILE", val: tcsState.lastPercStr },
    { x: 475, y: 525, bg: "#e0f2fe", lbl: "ACCURACY", val: `${tcsState.lastAccuracy}%` }
  ];
  boxes.forEach(b => {
    ctx.fillStyle = b.bg; ctx.beginPath(); ctx.roundRect(b.x, b.y, 330, 165, 24); ctx.fill();
    ctx.fillStyle = "#475569"; ctx.font = "800 20px Segoe UI, Arial"; ctx.fillText(b.lbl, b.x + 165, b.y + 52);
    ctx.fillStyle = "#0f172a"; ctx.font = "900 46px Segoe UI, Arial"; ctx.fillText(b.val, b.x + 165, b.y + 118);
  });

  const c = tcsState.lastCounts || { correct: 0, incorrect: 0, unattempted: 0 };
  const minis = [
    { x: 95, bg: "#dcfce7", col: "#15803d", txt: `✓ Correct: ${c.correct}` },
    { x: 345, bg: "#fee2e2", col: "#b91c1c", txt: `✕ Wrong: ${c.incorrect}` },
    { x: 595, bg: "#f1f5f9", col: "#475569", txt: `− Skip: ${c.unattempted}` }
  ];
  minis.forEach(m => {
    ctx.fillStyle = m.bg; ctx.beginPath(); ctx.roundRect(m.x, 730, 210, 74, 18); ctx.fill();
    ctx.fillStyle = m.col; ctx.font = "800 22px Segoe UI, Arial"; ctx.fillText(m.txt, m.x + 105, 775);
  });

  ctx.fillStyle = "#64748b"; ctx.font = "700 20px Segoe UI, Arial";
  ctx.fillText(`Generated on ${new Date().toLocaleDateString("en-IN")} • Verified RWA Sky Result`, 450, 910);

  canvas.toBlob(async blob => {
    if (!blob) return;
    const file = new File([blob], "RWA_Sky_Scorecard.png", { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ title: "My RWA Mock Scorecard", text: `I scored ${tcsState.lastSubmittedScore}/${tcsState.lastMaxMarks} (${tcsState.lastRankStr}) in ${testTitle}!`, files: [file] }); return; } catch {}
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `RWA_Scorecard_${Date.now()}.png`;
    a.click();
    _tcsToast("📸 Branded Scorecard PNG Downloaded!", "success");
  }, "image/png");
};

window.reAttemptWrongOnlyFromCurrent = function() {
  if (!tcsState.lastWrongQuestions || !tcsState.lastWrongQuestions.length) {
    return _tcsToast("🎉 Koi wrong question nahi hai!", "success");
  }
  window.launchCustomQuestionsTcs(
    `❌ Wrong Only: ${(tcsState.testMeta && tcsState.testMeta.title) || "Test"}`,
    tcsState.lastWrongQuestions,
    Math.max(5, Math.ceil(tcsState.lastWrongQuestions.length * 0.8))
  );
};

window.exportTestPdfSheet = function() {
  const title = (tcsState.testMeta && tcsState.testMeta.title) || "RWA Mock Test Scorecard";
  const rowsHtml = tcsState.questions.map((q, i) => {
    const r = tcsState.responses[i] || {}, ans = String(q.answer || q.correct_option || "1").trim();
    const status = !r.chosenOption ? "Unattempted" : (String(r.chosenOption) === ans ? "Correct ✓" : `Wrong ✕ (Your: ${r.chosenOption})`);
    return `<div style="margin-bottom:14px;padding:10px;border:1px solid #cbd5e1;border-radius:8px;page-break-inside:avoid;"><div style="font-weight:bold;color:#1a237e;font-size:13px;">Q${i + 1}. [${q._sectionName || "General"}] — ${status}</div><div style="margin:6px 0;font-size:13px;">${cleanQuestionHtml(q.question || q.question_text || "", false)}</div><div style="font-size:12px;color:#334155;">A) ${cleanQuestionHtml(q.option_1 || "", true)} &nbsp;|&nbsp; B) ${cleanQuestionHtml(q.option_2 || "", true)} &nbsp;|&nbsp; C) ${cleanQuestionHtml(q.option_3 || "", true)} &nbsp;|&nbsp; D) ${cleanQuestionHtml(q.option_4 || "", true)}</div><div style="margin-top:6px;font-size:12px;color:#15803d;"><b>Correct Option: ${ans}</b> — ${cleanQuestionHtml(q.solution_text || q.explanation || "", false)}</div></div>`;
  }).join("");
  const win = window.open("", "_blank");
  if (!win) return _tcsToast("Popup blocked — allow popups to print PDF.", "warning");
  const stName = (window.SKY && window.SKY.user && window.SKY.user.name) || "RWA Student";
  win.document.write(`<html><head><title>${_tcsEsc(title)}</title><style>body{font-family:Arial,sans-serif;padding:20px;color:#0f172a;} img{max-width:260px;height:auto;}</style></head><body><h2 style="color:#1a237e;margin-bottom:4px;">${_tcsEsc(title)}</h2><p style="font-size:13px;font-weight:bold;">Score: ${tcsState.lastSubmittedScore}/${tcsState.lastMaxMarks} • Student: ${_tcsEsc(stName)}</p><hr style="margin:14px 0;">${rowsHtml}<script>setTimeout(()=>window.print(), 450);</script></body></html>`);
  win.document.close();
};

window.openSavedSkyScorecard = async function(testId, testMeta, savedRecord) {
  const fullSaved = (typeof window.getSkySavedAttempt === "function" && window.getSkySavedAttempt(testId)) || savedRecord || {};
  const meta = testMeta || fullSaved.testMeta || { id: testId, title: fullSaved.title || `Test #${testId}` };
  tcsState.activeTestKey = `test_${testId}`;
  tcsState.testMeta = meta;
  tcsState.isCustomMode = false;
  tcsState.responses = fullSaved.responses || {};
  tcsState.selectedOptionalByGroup = fullSaved.selectedOptionalByGroup || {};
  tcsState.isSubmitted = true;

  if (fullSaved.questionsSnapshot && fullSaved.questionsSnapshot.length > 0) {
    tcsState.questions = fullSaved.questionsSnapshot;
    tcsState.activeSections = fullSaved.activeSectionsSnapshot;
    window.submitTest(true, fullSaved);
    return;
  }

  _openTcsOverlayToStep("analysis-screen");
  const { loadedQuestions, externalSecMap, orderedServerSections, exactTestMeta } = await fetchQuestionsAndSectionsForMeta(meta);
  if (exactTestMeta) tcsState.testMeta = { ...tcsState.testMeta, ...exactTestMeta };
  tcsState.rawAllQuestions = loadedQuestions;
  prepareAllSectionsAndRenderStart(externalSecMap, orderedServerSections, false);
  if (fullSaved.selectedOptionalByGroup && fullSaved.selectedOptionalByGroup["A"]) {
    tcsState.selectedOptionalByGroup["A"] = fullSaved.selectedOptionalByGroup["A"];
  }
  populateActiveQuestionsFromChosenSections();
  window.submitTest(true, fullSaved);
};
window.openSavedTestScorecard = window.openSavedSkyScorecard;

window.reAttemptCbtTest = function() {
  if (tcsState.isCustomMode) {
    window.launchCustomQuestionsTcs(tcsState.testMeta.title, tcsState.rawAllQuestions, parseInt(tcsState.testMeta.time || "15", 10));
  } else {
    window.launchSkyTcsExam(tcsState.testMeta);
  }
};
window.reAttemptTcsTest = window.reAttemptCbtTest;

window.exitCbtTest = function() {
  if (tcsState.timerInterval) clearInterval(tcsState.timerInterval);
  if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
  ["start-screen", "submit-screen", "live-test-screen", "solutions-screen", "full-sol-screen", "analysis-screen"].forEach(id => document.getElementById(id)?.classList.add("tcs-hidden"));
  document.getElementById("skyCbtOverlay")?.classList.remove("show");
  if (typeof window.refreshSkyActiveTestsGrid === "function") window.refreshSkyActiveTestsGrid();
};
window.exitSkyCbt = window.exitCbtTest;

// =========================================================================
// 8. SOLUTIONS LIST & INDIVIDUAL QUESTION FULL SOLUTION
// =========================================================================
window.openSolutions = function() { _openTcsOverlayToStep("solutions-screen"); tcsState.activeSolFilter = "all"; renderSolutionsList("all"); };
window.closeSolutions = function() { _openTcsOverlayToStep("analysis-screen"); };
window.filterSol = function(filterType, btnEl) {
  document.querySelectorAll(".flt-btn").forEach(b => b.classList.remove("flt-active"));
  if (btnEl) btnEl.classList.add("flt-active");
  tcsState.activeSolFilter = filterType;
  renderSolutionsList(filterType);
};

function renderSolutionsList(filter) {
  const cont = document.getElementById("sol-list-container");
  cont.innerHTML = "";
  tcsState.questions.forEach((q, idx) => {
    const r = tcsState.responses[idx];
    const correctAns = String(q.answer || q.correct_option || "1").trim();
    const hasChosen = r && r.chosenOption;
    const isCorr = hasChosen && String(r.chosenOption) === correctAns;
    const isInc = hasChosen && !isCorr;
    const isUna = !hasChosen;
    if ((filter === "correct" && !isCorr) || (filter === "incorrect" && !isInc) || (filter === "unattempted" && !isUna)) return;
    const badgeClass = isCorr ? "st-corr" : (isInc ? "st-wr" : "st-una");
    const iconHtml = isCorr ? "✓" : (isInc ? "✕" : "−");
    const qText = (tcsState.lang === "hi" && (q.question_hi || q.question_hindi)) ? (q.question_hi || q.question_hindi) : (q.question || q.question_text || "");
    cont.innerHTML += `<div class="sol-item" onclick="openFullSolution(${idx})" style="cursor:pointer;"><div class="sol-num-col"><div class="sol-num">Q${idx + 1}<div class="sol-status-icon ${badgeClass}">${iconHtml}</div></div><div class="sol-line"></div></div><div class="sol-card"><span class="sol-sec-badge">${_tcsEsc(q._sectionName || "")}</span><div class="sol-q-txt">${cleanQuestionHtml(qText, false)}</div><div class="text-right"><span class="text-xs font-black text-blue-600">View Full Solution →</span></div></div></div>`;
  });
  if (window.MathJax && MathJax.typesetPromise) MathJax.typesetPromise([cont]).catch(() => {});
}

window.openFullSolution = function(idx) {
  tcsState.activeFullSolIdx = idx;
  _openTcsOverlayToStep("full-sol-screen");
  renderFullSolutionContent(idx);
};

function renderFullSolutionContent(idx) {
  const q = tcsState.questions[idx];
  if (!q) return;
  const r = tcsState.responses[idx] || {};
  const correctAns = String(q.answer || q.correct_option || "1").trim();
  document.getElementById("fs-q-num").textContent = `Question ${idx + 1} (${q._sectionName || ""})`;
  document.getElementById("fs-q-time-compare").innerHTML = `<span class="time-compare-badge">⏱ ${formatMMSS(r.timeSpent || 0)}</span>`;

  const qKey = _getQKeyForIdx(idx);
  const bmBtn = document.getElementById("fs-bookmark-btn");
  if (bmBtn) {
    const saved = typeof window.isSkyCbtBookmarked === "function" && window.isSkyCbtBookmarked(qKey);
    bmBtn.textContent = saved ? "★ Saved" : "☆ Save";
    bmBtn.className = saved
      ? "px-2.5 py-1 rounded-lg bg-amber-500 text-white border border-amber-600 font-extrabold text-xs cursor-pointer"
      : "px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 border border-amber-300 font-extrabold text-xs cursor-pointer";
  }

  document.getElementById("fs-q-txt").innerHTML = cleanQuestionHtml(
    (tcsState.lang === "hi" && (q.question_hi || q.question_hindi)) ? (q.question_hi || q.question_hindi) : (q.question || q.question_text || ""),
    false
  );

  const optBox = document.getElementById("fs-options-container");
  const opts = [
    { id: "1", text: q.option_1 || q.opt1 }, { id: "2", text: q.option_2 || q.opt2 },
    { id: "3", text: q.option_3 || q.opt3 }, { id: "4", text: q.option_4 || q.opt4 },
    q.option_5 ? { id: "5", text: q.option_5 } : null
  ].filter(Boolean);
  optBox.innerHTML = opts.map((opt, oIdx) => {
    const isCorrectOpt = String(opt.id) === correctAns;
    const isUserChosen = r.chosenOption && String(r.chosenOption) === String(opt.id);
    return `<div class="${isCorrectOpt ? "fs-opt correct" : (isUserChosen ? "fs-opt wrong" : "fs-opt")}"><div style="display:flex;align-items:center;gap:10px;"><strong style="color:#1e293b;">${["A", "B", "C", "D", "E"][oIdx] || opt.id}.</strong><div>${cleanQuestionHtml(opt.text || "", true)}</div></div>${isCorrectOpt ? `<span class="fs-opt-perc">✓ Correct</span>` : ""}${isUserChosen && !isCorrectOpt ? `<span style="font-size:11px;font-weight:800;color:#dc2626;background:#fee2e2;padding:3px 8px;border-radius:99px;">✕ Your Ans</span>` : ""}</div>`;
  }).join("");

  document.getElementById("fs-exp-text").innerHTML = cleanQuestionHtml(
    (tcsState.lang === "hi" && (q.explanation_hi || q.solution_hi)) ? (q.explanation_hi || q.solution_hi) : (q.solution_text || q.explanation || q.solution || ""),
    false
  );
  if (window.MathJax && MathJax.typesetPromise) MathJax.typesetPromise([document.getElementById("full-sol-screen")]).catch(() => {});
}

window.createAndShareFriendChallenge = async function() {
  if (typeof window.rwaSecureFetch !== "function") return;
  const u = (window.SKY && window.SKY.user) || {};
  const payload = {
    user_id: String(u.user_id || "guest"),
    user_name: String(u.name || "RWA Student"),
    test_id: String((tcsState.testMeta && tcsState.testMeta.id) || ""),
    series_id: String((tcsState.testMeta && (tcsState.testMeta.seriesId || tcsState.testMeta.series_id)) || ""),
    test_title: (tcsState.testMeta && tcsState.testMeta.title) || "Mock Test",
    score: tcsState.lastSubmittedScore,
    max_marks: tcsState.lastMaxMarks,
    accuracy: tcsState.lastAccuracy,
    time_taken_sec: tcsState.lastTotalSpentSec
  };
  try {
    const res = await window.rwaSecureFetch(`${SKY_VAULT_BACKEND_BASE}/api/challenge/create`, { method: "POST", body: payload });
    const ch = res.data && res.data.challenge;
    if (!ch || !ch.challenge_id) throw new Error();
    const link = `${window.location.origin}${window.location.pathname}?challenge=${encodeURIComponent(ch.challenge_id)}`;
    const shareMsg = `⚔️ I scored ${payload.score}/${payload.max_marks} (${payload.accuracy}% Acc) in "${payload.test_title}"! Beat my score: ${link}`;
    if (navigator.share) { try { await navigator.share({ title: "1-v-1 RWA Challenge", text: shareMsg, url: link }); return; } catch {} }
    await navigator.clipboard.writeText(shareMsg);
    _tcsToast("⚔️ 1-v-1 Challenge Link Copied!", "success");
  } catch {
    _tcsToast("Challenge link create nahi ho paya.", "error");
  }
};

window.makeFlashcardFromFullSol = function() {
  const q = tcsState.questions[tcsState.activeFullSolIdx];
  if (!q || typeof window.tsAddFlashcard !== "function") return;
  const front = stripPlainText(q.question || q.question_text || "").slice(0, 260);
  const ansId = String(q.answer || q.correct_option || "1").trim();
  window.tsAddFlashcard(front, `Ans: ${stripPlainText(q[`option_${ansId}`] || "")}\n${stripPlainText(q.solution_text || q.explanation || "").slice(0, 240)}`, q._sectionName || "Mock Revision");
};

window.copyCurrentQuestionDoubt = function() {
  const q = tcsState.questions[tcsState.activeFullSolIdx];
  if (!q) return;
  const txt = [
    `❓ Question (${q._sectionName || "Mock"}):`,
    stripPlainText(q.question || q.question_text || ""),
    `A) ${stripPlainText(q.option_1 || "")}`,
    `B) ${stripPlainText(q.option_2 || "")}`,
    `C) ${stripPlainText(q.option_3 || "")}`,
    `D) ${stripPlainText(q.option_4 || "")}`,
    `✅ Official Ans: Option ${q.answer || "1"}`
  ].join("\n");
  navigator.clipboard.writeText(txt).then(() => _tcsToast("📋 Question copied!", "success"));
};

window.closeFullSol = function() { _openTcsOverlayToStep("solutions-screen"); };
window.nextFullSol = function() { if (tcsState.activeFullSolIdx < tcsState.questions.length - 1) renderFullSolutionContent(++tcsState.activeFullSolIdx); };
window.prevFullSol = function() { if (tcsState.activeFullSolIdx > 0) renderFullSolutionContent(--tcsState.activeFullSolIdx); };
