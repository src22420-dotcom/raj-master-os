// =========================================================================
// RAJ PROJECT — FINAL PERMANENT RWA SKY MASTER ENGINE | FILE 3/3: sky-portal.js
// PART 1/2 (Paste Part 2/2 directly below the end marker of this file)
// =========================================================================

const DEFAULT_API_BASE = "https://rwa.godarark224.workers.dev/edge";
const RWA_LIVE_API = "https://rozgarapinew.teachx.in";
let COURSE_VAULT_API_BASE = localStorage.getItem("rwa_dyn_course_vault_url") || "https://rwa-vault-api.uploder122.workers.dev";
const TEST_VAULT_API_BASE = "https://pdfsownlaoder.onrender.com";
let HP11_API_BASE = (localStorage.getItem("rwa_dyn_hp11_url") || "https://rwaweb-hp11.onrender.com").trim().replace(/\/+$/, "");

// NEW RWA v1 LOGIN & TEST SERVER (Exact app.js Method via Cloudflare Worker)
let V1_WORKER_BASE = localStorage.getItem("rwa_dyn_login_worker_url") || "https://wild-surf-3c1b.miniappr22.workers.dev";
let V1_WORKER_API_PROXY = `${V1_WORKER_BASE}/api?url=`;
window.WORKER_RAW_PROXY = `${V1_WORKER_BASE}/proxy?url=`;
const V1_API_BASE = "https://api-prod.rojgarwithankit.co.in";
const V1_WEB_AUTH_BASE = "https://rojgarwithankit.co.in";
const V1_COOKIES_KEY = "rwa_session_cookies_v3";
const RECENT_COURSES_KEY = "rwa_sky_recent_courses_v1";
const DELTA_MANIFEST_KEY = "rwa_sky_delta_manifest_v10";

const PROXY_ALL_RAW = "https://proplayer.allswbatch22.workers.dev/proxy?url=";
const RWA_DEDICATED_WORKER = "https://test.src22420.workers.dev/?url=";

const APP_VERSION_CODE = 910;
const APPX_AES_KEY = (typeof CryptoJS !== "undefined" && CryptoJS.enc) ? CryptoJS.enc.Utf8.parse("638udh3829162018") : null;
const RWA_CORS_SAFE_HEADERS = {
  "Client-Service": "Appx",
  "Auth-Key": "appxapi",
  "source": "website"
};

const INSTANT_CACHE_PREFIX = "rwa_sky_icache_v3_";
const CACHE_TTL_MS = 12 * 60 * 60 * 1000;

if (window.pdfjsLib && window.pdfjsLib.GlobalWorkerOptions) {
  window.pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
}

// =========================================================================
// 0. EMBEDDED RWA SECURITY CLIENT (HMAC-SHA256 + AES-256-CBC) & INDEXEDDB
// =========================================================================
(function initEmbeddedSecurityAndIdb() {
  if (typeof window.rwaSecureFetch === "function" && typeof window.rwaEncIdbSet === "function") return;
  const RWA_SIGNING_SECRET = "RWA_HMAC_SHIELD_2026_ULTRA_KEY_22";
  const RWA_TRANSPORT_AES_KEY = "RWA_E2E_AES256_TUNNEL_2026_KEY_22";
  const IDB_NAME = "RWA_Sky_Permanent_Vault_DB";
  const IDB_STORE = "app_kv_store";

  function getOrCreateFp() {
    try {
      let id = localStorage.getItem("rwa_device_fp_v1");
      if (!id) {
        id = "dev_" + Math.random().toString(36).slice(2, 10) + "_" + Date.now().toString(36);
        localStorage.setItem("rwa_device_fp_v1", id);
      }
      return id;
    } catch { return "dev_web_fallback"; }
  }

  function getAesKeyWordArray() {
    return CryptoJS.SHA256(RWA_TRANSPORT_AES_KEY);
  }

  function encryptTransportObj(obj) {
    const plain = JSON.stringify(obj || {});
    const iv = CryptoJS.lib.WordArray.random(16);
    const enc = CryptoJS.AES.encrypt(plain, getAesKeyWordArray(), {
      iv, mode: CryptoJS.mode.CBC, padding: CryptoJS.pad.Pkcs7
    });
    return JSON.stringify({
      enc: `${CryptoJS.enc.Base64.stringify(iv)}:${CryptoJS.enc.Base64.stringify(enc.ciphertext)}`,
      v: 1
    });
  }

  function decryptTransportResponse(json) {
    if (!json || typeof json !== "object" || typeof json.enc !== "string") return json;
    try {
      const parts = json.enc.split(":");
      if (parts.length < 2) return json;
      const iv = CryptoJS.enc.Base64.parse(parts[0]);
      const ct = CryptoJS.enc.Base64.parse(parts.slice(1).join(":"));
      const dec = CryptoJS.AES.decrypt({ ciphertext: ct }, getAesKeyWordArray(), {
        iv, mode: CryptoJS.mode.CBC, padding: CryptoJS.pad.Pkcs7
      });
      return JSON.parse(dec.toString(CryptoJS.enc.Utf8));
    } catch { return json; }
  }

  window.rwaSecureFetch = async function(fullUrl, options = {}) {
    const method = String(options.method || "GET").toUpperCase();
    const pathOnly = new URL(fullUrl).pathname;
    const tsStr = String(Math.floor(Date.now() / 1000));
    let rawBodyStr = "";
    if (options.body !== undefined && options.body !== null && method !== "GET") {
      const bodyObj = (typeof options.body === "string") ? JSON.parse(options.body) : options.body;
      rawBodyStr = encryptTransportObj(bodyObj);
    }
    const sig = CryptoJS.HmacSHA256(`${method}:${pathOnly}:${tsStr}:${rawBodyStr}`, RWA_SIGNING_SECRET)
      .toString(CryptoJS.enc.Hex).toLowerCase();
    const headers = {
      ...(options.headers || {}),
      "X-RWA-Ts": tsStr,
      "X-RWA-Sign": sig,
      "X-RWA-Enc": "1",
      "X-RWA-Device": getOrCreateFp()
    };
    const ua = (navigator.userAgent || "").toLowerCase();
    if (ua.includes("wv") || ua.includes("rwaapp") || window.location.protocol === "file:") {
      headers["X-RWA-App"] = "RWA-WEBVIEW";
    }
    if (rawBodyStr) headers["Content-Type"] = "application/json";
    const fetchOpts = { method, headers, cache: "no-store", keepalive: Boolean(options.keepalive) };
    if (rawBodyStr) fetchOpts.body = rawBodyStr;
    const res = await fetch(fullUrl, fetchOpts);
    let parsed = {};
    try { parsed = decryptTransportResponse(await res.json()); }
    catch { parsed = { status: "error", message: `HTTP ${res.status}` }; }
    return { ok: res.ok, status: res.status, data: parsed };
  };

  function openIdb() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject("No IDB");
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
      };
      req.onsuccess = (e) => resolve(e.target.result);
      req.onerror = (e) => reject(e);
    });
  }

  window.rwaIdbSet = async function(key, val) {
    try {
      const db = await openIdb();
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).put(val, key);
    } catch {}
  };

  window.rwaIdbGet = async function(key) {
    try {
      const db = await openIdb();
      return await new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE, "readonly");
        const req = tx.objectStore(IDB_STORE).get(key);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      });
    } catch { return null; }
  };

  window.rwaIdbDel = async function(key) {
    try {
      const db = await openIdb();
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).delete(key);
    } catch {}
  };
})();

// =========================================================================
// GLOBAL SKY STATE
// =========================================================================
const SKY = {
  apiBase: "",
  slug: "rwa",
  user: null,
  guestMode: false,
  boot: null,
  banners: [],
  bannerIdx: 0,
  bannerTimer: null,
  activeView: "home",
  viewStack: [],
  categoryFilter: "ALL",
  // Token Pool + Course-to-Token & Course Mode Binding
  cloudTokensCache: [],
  cloudTokensTs: 0,
  courseTokenMap: {},
  courseModeMap: {},
  // In-Memory Instant Cache (zero repeat loading)
  memCache: {
    coursesLoaded: false,
    subjectsByCourse: {},
    topicsBySub: {},
    lecturesByTop: {},
    testsLoadedMode: {},
    foldersBySeries: {},
    titlesByFolder: {}
  },
  // Live Active Offline Downloads Map (Video + PDF progress bars in Downloads tab)
  activeDownloads: {},
  // Courses State
  coursesCache: [],
  combosCache: [],
  courseNav: {
    level: "list", course: null, tree: null,
    subjects: [], topics: [], subjectId: "", topicId: "",
    lectures: [], statusFilter: "all"
  },
  lectureStatuses: {},
  // Tests State
  testsCache: { series: [], cbt: [], filterMode: "all", seriesCategory: "all", titleFilter: "all" },
  testNav: { level: "list", series: null, folders: [], folderId: "", titles: [] },
  attemptedTests: (() => {
    try { return JSON.parse(localStorage.getItem("rwa_attempted_tests_v1") || "{}"); } catch { return {}; }
  })(),
  bookmarkedKeySet: new Set(),
  // Player & Dual-Engine PDF State
  player: { lec: null, list: [], course: null, inlinePdfUrl: "", inlinePdfTitle: "" },
  fullPdfState: { url: "", title: "", blobUrl: "", isCanvasMode: false, zoom: 1.25, pdfDoc: null },
  inlinePdfState: { blobUrl: "", pdfDoc: null },
  // Checkout State
  checkout: { item: null, basePrice: 0, couponCode: "", couponDisc: 0, finalPrice: 0, lastUpiLabel: "UPI_1" },
  // Misc State
  loginMode: "password",
  downloadsTab: "videos",
  notificationsCache: [],
  progressCache: null,
  flashcards: [],
  flashIdx: 0
};
window.SKY = SKY;

// =========================================================================
// 1. PERSISTENT INSTANT CACHE, FAST THUMBS, LOADER & API CLIENTS
// =========================================================================
function esc(s) {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function renderSkyLoader(title = "Server se connect ho raha hai...", sub = "Cloud data load ho raha hai, kripya pratiksha karein") {
  return `
    <div class="sky-loader-card">
      <div class="sky-loader-ring"></div>
      <div class="font-black text-sm text-blue-700 dark:text-sky-400">${esc(title)}</div>
      <div class="text-[11px] font-semibold text-slate-500">${esc(sub)}</div>
    </div>`;
}

/**
 * Fast Banner / Thumbnail URL Optimizer:
 * Converts heavy raw Google Drive links into instant resized CDN thumbnails (=w720)
 */
function optimizeFastThumbUrl(rawUrl) {
  const u = String(rawUrl || "").replace(/\\\//g, "/").trim();
  if (!u || !u.startsWith("http")) return "";
  const m1 = u.match(/drive\.google\.com\/file\/d\/([^/?#]+)/i);
  const m2 = u.match(/drive\.google\.com\/(?:open|uc|thumbnail)\?.*?id=([^&]+)/i);
  const driveId = (m1 && m1[1]) || (m2 && m2[1]) || "";
  if (driveId) return `https://lh3.googleusercontent.com/d/${driveId}=w720`;
  return u;
}

function icacheGet(key) {
  try {
    const raw = localStorage.getItem(INSTANT_CACHE_PREFIX + key);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    if (obj && obj.ts && (Date.now() - obj.ts) < CACHE_TTL_MS) return obj.data;
  } catch {}
  return null;
}

function icacheSet(key, data) {
  try { localStorage.setItem(INSTANT_CACHE_PREFIX + key, JSON.stringify({ ts: Date.now(), data })); } catch {}
}

function icacheClearPrefix(subPrefix = "") {
  try {
    const fullPref = INSTANT_CACHE_PREFIX + subPrefix;
    Object.keys(localStorage).forEach(k => { if (k.startsWith(fullPref)) localStorage.removeItem(k); });
  } catch {}
}

function getDeviceId() {
  return getPersistentDeviceId();
}

function resolveApiAndSlug() {
  const qs = new URLSearchParams(window.location.search);
  const qSlug = (qs.get("u") || qs.get("slug") || "").trim();
  const qApi = (qs.get("api") || "").trim();

  SKY.slug = qSlug || localStorage.getItem("rwa_sky_slug") || "rwa";
  localStorage.setItem("rwa_sky_slug", SKY.slug);

  let api = qApi || localStorage.getItem("rwa_sky_api_base") || DEFAULT_API_BASE;
  api = api.replace(/\/+$/, "");
  if (window.location.protocol === "https:" && api.startsWith("http://")) {
    api = api.replace(/^http:\/\//i, "https://");
  }
  SKY.apiBase = api;
  if (qApi) localStorage.setItem("rwa_sky_api_base", api);
}

async function skyApi(path, method = "GET", body = null) {
  const wantEnc = !(SKY.boot && SKY.boot.security && SKY.boot.security.encrypt_api_data === false);
  let fullPath = path;
  if (wantEnc) {
    fullPath += (fullPath.includes("?") ? "&" : "?") + "_e=1";
  }
  if (method === "GET") {
    fullPath += (fullPath.includes("?") ? "&" : "?") + `_t=${Date.now()}`;
  }
  const url = `${SKY.apiBase}${fullPath}`;
  const headers = { Accept: "application/json" };
  if (SKY.user && SKY.user.token) headers["X-User-Token"] = SKY.user.token;
  const opts = { method, headers, cache: "no-store" };
  if (body !== null && method !== "GET") {
    headers["Content-Type"] = "application/json";
    opts.body = JSON.stringify(body);
  }
  try {
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), 15000);
    opts.signal = ctrl.signal;
    const r = await fetch(url, opts);
    clearTimeout(tid);
    const rawJson = await r.json().catch(() => ({ ok: false, message: `HTTP ${r.status}` }));
    const data = (typeof window.rwaDecryptPayload === "function") ? window.rwaDecryptPayload(rawJson) : rawJson;
    return { ok: r.ok && data.ok !== false, status: r.status, data };
  } catch (e) {
    return { ok: false, status: 0, data: { ok: false, message: (e && e.message) || "Network timeout" } };
  }
}
window.skyApi = skyApi;

// ---- Encrypted Cloud Course Vault + Smart Version/Hash Delta Sync ----
let _dbMiniLastVersion = 0;

function readDeltaManifest() {
  try { return JSON.parse(localStorage.getItem(DELTA_MANIFEST_KEY) || "null") || { version: 0, index_hash: "", course_hashes: {} }; }
  catch { return { version: 0, index_hash: "", course_hashes: {} }; }
}

function saveDeltaManifest(m) {
  try { localStorage.setItem(DELTA_MANIFEST_KEY, JSON.stringify(m)); } catch {}
}

async function fetchDbMiniJson(path, extraHeaders = {}) {
  try {
    const ctrl = new AbortController();
    const tid = setTimeout(() => ctrl.abort(), 15000);
    const headers = { ...extraHeaders };
    const savedVipKey = localStorage.getItem("rwa_db_vip_key") || "";
    if (savedVipKey) headers["X-Vip-Key"] = savedVipKey;
    const fullUrl = `${COURSE_VAULT_API_BASE}${path}`;
    let res;
    if (typeof window.rwaSecureFetch === "function") {
      res = await window.rwaSecureFetch(fullUrl, { method: "GET", headers, signal: ctrl.signal });
    } else {
      const r = await fetch(fullUrl, { signal: ctrl.signal, headers, cache: "no-store" });
      const rawJ = await r.json().catch(() => null);
      res = { ok: r.ok, status: r.status, data: (typeof window.rwaDecryptPayload === "function" ? window.rwaDecryptPayload(rawJ) : rawJ) };
    }
    clearTimeout(tid);
    return res;
  } catch {
    return { ok: false, status: 0, data: null };
  }
}

async function fetchCourseVaultCourses() {
  const r = await fetchDbMiniJson("/api/mini/courses?server=ALL");
  if (r.ok && r.data && r.data.ok && Array.isArray(r.data.courses)) {
    if (r.data.version) _dbMiniLastVersion = Number(r.data.version);
    return r.data.courses;
  }
  return [];
}

async function fetchDbCourseFullTree(serverSlug, courseId) {
  const slug = String(serverSlug || "rwa_main").trim();
  const cid = String(courseId || "").trim();
  let r = await fetchDbMiniJson(`/api/mini/course/${encodeURIComponent(slug)}/${encodeURIComponent(cid)}`);
  if (r.status === 402) {
    const key = prompt("🔑 Yeh VIP Batch hai. Apna VIP Access Key enter karein:");
    if (!key || !key.trim()) return { vipLocked: true, course: null };
    const cleanKey = key.trim().toUpperCase();
    const vr = await fetch(`${COURSE_VAULT_API_BASE}/api/mini/verify-key`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: cleanKey })
    }).then(x => x.json()).catch(() => ({ ok: false }));
    if (!vr || !vr.ok) {
      skyToast("❌ Invalid ya expired VIP Key!", "error");
      return { vipLocked: true, course: null };
    }
    localStorage.setItem("rwa_db_vip_key", cleanKey);
    r = await fetchDbMiniJson(`/api/mini/course/${encodeURIComponent(slug)}/${encodeURIComponent(cid)}`);
  }
  if (r.ok && r.data && r.data.ok && r.data.course) {
    return { vipLocked: false, course: r.data.course };
  }
  return { vipLocked: false, course: null };
}

async function runSmartDeltaSyncCheck(silent = true) {
  if (!navigator.onLine) return false;
  const r = await fetchDbMiniJson("/api/mini/version");
  if (!r.ok || !r.data || !r.data.ok) return false;

  const remoteVer = Number(r.data.version || 0);
  const remoteIdxHash = String(r.data.index_hash || "");
  const remoteHashes = (r.data.course_hashes && typeof r.data.course_hashes === "object") ? r.data.course_hashes : {};
  const localM = readDeltaManifest();

  // First boot -> store baseline without unnecessary reload
  if (!localM.version && !localM.index_hash) {
    _dbMiniLastVersion = remoteVer;
    saveDeltaManifest({ version: remoteVer, index_hash: remoteIdxHash, course_hashes: remoteHashes });
    return false;
  }

  // Nothing changed on server -> 0 KB downloaded, zero re-render!
  const sameVersion = remoteVer === Number(localM.version || 0);
  const sameIdxHash = !remoteIdxHash || remoteIdxHash === String(localM.index_hash || "");
  if (sameVersion && sameIdxHash) return false;

  // Compute exact Delta (added / edited / deleted courses ONLY!)
  const oldHashes = localM.course_hashes || {};
  const changedKeys = [];
  const deletedKeys = [];

  Object.keys(remoteHashes).forEach(k => {
    if (!oldHashes[k] || oldHashes[k] !== remoteHashes[k]) changedKeys.push(k);
  });
  Object.keys(oldHashes).forEach(k => {
    if (!remoteHashes[k]) deletedKeys.push(k);
  });

  // Invalidate ONLY changed or deleted course trees in Encrypted IDB & RAM
  const toPurge = [...changedKeys, ...deletedKeys];
  if (toPurge.length > 0) {
    for (const ckey of toPurge) {
      const [sl, cid] = ckey.split("::");
      const ck = `${sl}_${cid}`;
      delete SKY.memCache.subjectsByCourse[ck];
      if (typeof window.rwaEncIdbDel === "function") await window.rwaEncIdbDel(`tree_${ck}`);
    }
  } else {
    // Fallback when worker has only global version (no per-course hashes yet)
    SKY.memCache.subjectsByCourse = {};
  }

  _dbMiniLastVersion = remoteVer;
  saveDeltaManifest({ version: remoteVer, index_hash: remoteIdxHash, course_hashes: remoteHashes });

  // Silently refresh courses list in background
  SKY.memCache.coursesLoaded = false;
  if (typeof window.rwaEncIdbDel === "function") await window.rwaEncIdbDel("courses_list_v10");

  if (SKY.activeView === "courses" && SKY.courseNav.level === "list") {
    await loadCoursesList(true);
  }
  if (!silent || toPurge.length > 0) {
    skyToast(`🆕 Courses updated (${changedKeys.length ? changedKeys.length + " updated" : "synced"}${deletedKeys.length ? ", " + deletedKeys.length + " removed" : ""})`, "info");
  }
  return true;
}

function startDbMiniAutoSyncLoop() {
  if (window._dbMiniAutoSyncStarted) return;
  window._dbMiniAutoSyncStarted = true;
  setTimeout(() => runSmartDeltaSyncCheck(true), 5000);
  setInterval(() => {
    if (!document.hidden) runSmartDeltaSyncCheck(true);
  }, 60000);
}

async function fetchTestVaultSeries() {
  try {
    const r = await window.rwaSecureFetch(`${TEST_VAULT_API_BASE}/api/vault/series`);
    return (r.ok && r.data && Array.isArray(r.data.series)) ? r.data.series : [];
  } catch { return []; }
}
async function fetchTestVaultFolders(sid) {
  try {
    const r = await window.rwaSecureFetch(`${TEST_VAULT_API_BASE}/api/vault/folders?series_id=${encodeURIComponent(sid)}`);
    return (r.ok && r.data && Array.isArray(r.data.folders)) ? r.data.folders : [];
  } catch { return []; }
}
async function fetchTestVaultTitles(sid, subId) {
  try {
    const r = await window.rwaSecureFetch(`${TEST_VAULT_API_BASE}/api/vault/titles?series_id=${encodeURIComponent(sid)}&subject_id=${encodeURIComponent(subId || "-1")}`);
    return (r.ok && r.data && Array.isArray(r.data.tests)) ? r.data.tests : [];
  } catch { return []; }
}

// ---- JWT, Cookies & Token Pool ----
function decodeJwtPayload(jwt) {
  if (!jwt || typeof jwt !== "string") return null;
  try {
    const clean = jwt.trim().replace(/^Bearer\s+/i, "");
    const parts = clean.split(".");
    if (parts.length < 2) return null;
    let b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const pad = b64.length % 4;
    if (pad === 2) b64 += "==";
    else if (pad === 3) b64 += "=";
    else if (pad === 1) return null;
    const jsonStr = decodeURIComponent(atob(b64).split("").map(c => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2)).join(""));
    return JSON.parse(jsonStr);
  } catch { return null; }
}

function decodeJwtUid(jwt) {
  const p = decodeJwtPayload(jwt);
  if (!p) return "";
  if (p.sub || p.id || p.userid || p.user_id) return String(p.sub || p.id || p.userid || p.user_id);
  if (p.session) {
    const inner = decodeJwtPayload(p.session);
    if (inner && (inner.sub || inner.id || inner.userid || inner.user_id)) return String(inner.sub || inner.id || inner.userid || inner.user_id);
  }
  return "";
}
window.decodeJwtUid = decodeJwtUid;

function isJwtExpired(jwt, graceSec = 30) {
  if (typeof window.rwaIsJwtExpired === "function") return window.rwaIsJwtExpired(jwt, graceSec);
  const p = decodeJwtPayload(jwt);
  if (!p) return true;
  if (p.exp === undefined || p.exp === null) return false;
  return (Date.now() / 1000) > (Number(p.exp) - graceSec);
}

function syncRwaCookies(token, uid) {
  if (!token) return;
  const raw = String(token).trim();
  const resolvedUid = String(decodeJwtUid(raw) || uid || "").trim();
  try {
    document.cookie = `base_url=${encodeURIComponent(RWA_LIVE_API + "/")}; path=/; max-age=31536000; SameSite=Lax`;
    document.cookie = `Authorization=${raw}; path=/; max-age=31536000; SameSite=Lax`;
    if (resolvedUid) document.cookie = `User-ID=${resolvedUid}; path=/; max-age=31536000; SameSite=Lax`;
  } catch {}
}

window.syncRwaCookies = syncRwaCookies;

function hydrateCloudTokensArray(rawArr, append = false) {
  if (!Array.isArray(rawArr)) return;
  const base = append ? [...SKY.cloudTokensCache] : [];
  const seen = new Set(base.map(t => t.token));
  rawArr.forEach((t, idx) => {
    const tok = t && t.token ? String(t.token).trim() : "";
    if (tok && !isJwtExpired(tok) && !seen.has(tok)) {
      seen.add(tok);
      base.push({
        id: `cloud_${base.length}_${idx}`,
        label: "Cloud",
        userId: String(decodeJwtUid(tok) || t.userId || t.id || ""),
        token: tok,
        isCloudPool: true
      });
    }
  });
  SKY.cloudTokensCache = base;
  SKY.cloudTokensTs = Date.now();
}

async function fetchCloudTokensPool(force = false) {
  if (!force && SKY.cloudTokensCache.length && (Date.now() - SKY.cloudTokensTs < 120000)) {
    return SKY.cloudTokensCache;
  }
  try {
    const r = await window.rwaSecureFetch(`${TEST_VAULT_API_BASE}/api/get_tokens`);
    if (r.ok && r.data && r.data.status === "success" && Array.isArray(r.data.tokens)) {
      hydrateCloudTokensArray(r.data.tokens, true);
    }
  } catch {}
  return SKY.cloudTokensCache || [];
}

function getLegacySavedLocalTokens() {
  const out = [];
  try {
    const raw = localStorage.getItem("rwa_user_tokens_v2");
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        arr.forEach((t, idx) => {
          if (t && t.token && !isJwtExpired(t.token)) {
            out.push({
              id: `legacy_${idx}`,
              label: t.label || "Account",
              userId: String(decodeJwtUid(t.token) || t.userId || ""),
              token: String(t.token).trim(),
              isCloudPool: false
            });
          }
        });
      }
    }
  } catch {}
  return out;
}

async function getAllTokensForCourses(forcePool = false) {
  const list = [];
  if (SKY.user && SKY.user.token && !isJwtExpired(SKY.user.token)) {
    list.push({
      id: "user_own",
      label: SKY.user.name || "Account",
      userId: String(decodeJwtUid(SKY.user.token) || SKY.user.user_id || ""),
      token: String(SKY.user.token).trim(),
      isCloudPool: false
    });
  }
  getLegacySavedLocalTokens().forEach(t => list.push(t));
  const pool = await fetchCloudTokensPool(forcePool);
  const all = [...list, ...pool];
  const unique = [], seen = new Set();
  for (const t of all) {
    if (t && t.token && !seen.has(t.token)) {
      seen.add(t.token);
      unique.push(t);
    }
  }
  return unique;
}

function getCourseBoundToken(courseId) {
  const cid = String(courseId || (SKY.courseNav.course && SKY.courseNav.course.course_id) || "").trim();
  if (cid && SKY.courseTokenMap[cid] && SKY.courseTokenMap[cid].token && !isJwtExpired(SKY.courseTokenMap[cid].token)) {
    return SKY.courseTokenMap[cid];
  }
  if (SKY.user && SKY.user.token && !isJwtExpired(SKY.user.token)) {
    return { token: SKY.user.token, userId: String(decodeJwtUid(SKY.user.token) || SKY.user.user_id || ""), isCloudPool: false };
  }
  const legacy = getLegacySavedLocalTokens();
  if (legacy.length) return legacy[0];
  if (SKY.cloudTokensCache.length) return SKY.cloudTokensCache[0];
  return null;
}

async function getPrimaryLiveToken() {
  const all = await getAllTokensForCourses(false);
  if (all.length) return all[0];
  return { token: "", userId: (SKY.user && SKY.user.user_id) || "2321546" };
}

function isRwaJsonAuthRejected(j) {
  if (!j || typeof j !== "object") return false;
  const st = String(j.status || "");
  const msg = String(j.message || j.msg || "").toLowerCase();
  return st === "401" || st === "403" || msg.includes("invalid token") || msg.includes("unauthorized") || msg.includes("token expired");
}

async function rwaLiveGetRaw(endpoint, customToken = null, customUid = null, opts = {}) {
  const useCookieWorker = Boolean(opts.useCookieWorker);
  const allowProxyOnError = opts.allowProxy !== false;

  let tok = customToken !== null ? String(customToken || "").trim() : ((SKY.user && SKY.user.token) || "");
  const jwtUid = tok ? decodeJwtUid(tok) : "";
  const uid = jwtUid || (customUid !== null ? String(customUid || "").trim() : ((SKY.user && SKY.user.user_id) || "2321546"));
  const fullUrl = endpoint.startsWith("http") ? endpoint : `${RWA_LIVE_API}${endpoint}`;
  if (fullUrl.includes("rozgarapinew.teachx.in")) {
    return { data: null, authRejected: false };
  }

  if (tok && isJwtExpired(tok)) return { data: null, authRejected: true };
  if (tok) syncRwaCookies(tok, uid);

  const reqHeaders = { ...RWA_CORS_SAFE_HEADERS, "User-ID": uid };
  if (tok) reqHeaders["Authorization"] = tok;

  if (!useCookieWorker) {
    try {
      const res = await fetch(fullUrl, { headers: reqHeaders, cache: "no-store" });
      if (res.status === 401 || res.status === 403) return { data: null, authRejected: true };
      if (res.ok) {
        const j = await res.json().catch(() => null);
        if (isRwaJsonAuthRejected(j)) return { data: null, authRejected: true };
        return { data: j, authRejected: false };
      }
      if (res.status < 500) return { data: null, authRejected: false };
    } catch {}
  }

  if (!allowProxyOnError) return { data: null, authRejected: false };

  if (!useCookieWorker) {
    try {
      const pRes = await fetch(`${PROXY_ALL_RAW}${encodeURIComponent(fullUrl)}`, { headers: reqHeaders, cache: "no-store" });
      if (pRes.status === 401 || pRes.status === 403) return { data: null, authRejected: true };
      if (pRes.ok) {
        const j = await pRes.json().catch(() => null);
        if (isRwaJsonAuthRejected(j)) return { data: null, authRejected: true };
        return { data: j, authRejected: false };
      }
    } catch {}
  }

  try {
    const baseEnc = encodeURIComponent(RWA_LIVE_API + "/");
    const cookieStr = `base_url=${baseEnc}; Authorization=${tok}; User-ID=${uid}`;
    const wUrl = `${RWA_DEDICATED_WORKER}${encodeURIComponent(fullUrl)}&cookie=${encodeURIComponent(cookieStr)}&token=${encodeURIComponent(tok)}&uid=${encodeURIComponent(uid)}&base_url=${baseEnc}`;
    const wRes = await fetch(wUrl, { cache: "no-store" });
    if (wRes.ok) {
      const j = await wRes.json().catch(() => null);
      if (isRwaJsonAuthRejected(j)) return { data: null, authRejected: true };
      return { data: j, authRejected: false };
    }
  } catch {}

  return { data: null, authRejected: false };
}

async function rwaLiveGet(endpoint, customToken = null, customUid = null, opts = {}) {
  const r = await rwaLiveGetRaw(endpoint, customToken, customUid, opts);
  return r.data;
}

function decryptAppX(encStr) {
  if (!encStr || typeof encStr !== "string") return "";
  const s = encStr.trim();
  if (s.startsWith("http") || !s.includes(":")) return s.replace(/\\\//g, "/");
  try {
    const [c64, i64] = s.split(":");
    const cp = CryptoJS.lib.CipherParams.create({ ciphertext: CryptoJS.enc.Base64.parse(c64.replace(/\\\//g, "/")) });
    const dec = CryptoJS.AES.decrypt(cp, APPX_AES_KEY, { iv: CryptoJS.enc.Base64.parse(i64), mode: CryptoJS.mode.CBC, padding: CryptoJS.pad.Pkcs7 });
    return dec.toString(CryptoJS.enc.Utf8).replace(/[\x00-\x1F\x7F]/g, "").replace(/\\\//g, "/").trim();
  } catch { return ""; }
}
window.decryptAppX = decryptAppX;

function resolvePdfUrl(encPdf, signedPdf) {
  const dec = decryptAppX(encPdf);
  if (dec && dec.startsWith("http")) return dec;
  if (signedPdf && signedPdf.startsWith("http")) return signedPdf;
  if (signedPdf && signedPdf.includes("URLPrefix=")) {
    try {
      const b64 = signedPdf.split("URLPrefix=")[1].split("&")[0].split("~")[0];
      const decoded = atob(decodeURIComponent(b64));
      if (decoded.startsWith("http")) return decoded;
    } catch {}
  }
  return signedPdf || dec || "";
}

/**
 * Extracts BOTH PDF 1 & PDF 2 from any possible AppX / Worksheet field
 * (checks pdf_link, ypdf_link, pdf_link2, ypdf_link2, file_link if PDF, download_links)
 */
function extractLecturePdfs(rawItem, vaultItem = {}) {
  let p1 = vaultItem.drive_pdf1_url || resolvePdfUrl(rawItem.pdf_link || rawItem.ypdf_link || rawItem.pdf_encrypted_link, rawItem.ypdf_link2);
  let p2 = vaultItem.drive_pdf2_url || resolvePdfUrl(rawItem.pdf_link2 || rawItem.pdf_encrypted_link2, rawItem.ypdf_link2);
  if (p1 && p2 && p1 === p2) p2 = "";

  // Check file_link (many AppX worksheets store their PDF URL directly inside file_link!)
  const decFile = decryptAppX(rawItem.file_link || "");
  if (decFile && decFile.startsWith("http") && (/\.pdf(\?|$)/i.test(decFile) || decFile.includes("drive.google.com/file"))) {
    if (!p1) p1 = decFile;
    else if (!p2 && p1 !== decFile) p2 = decFile;
  }

  // Also check download_links array for any PDF entries
  (rawItem.download_links || []).forEach(dl => {
    const u = decryptAppX((dl && dl.path) || "");
    if (u && u.startsWith("http") && /\.pdf(\?|$)/i.test(u)) {
      if (!p1) p1 = u;
      else if (!p2 && p1 !== u) p2 = u;
    }
  });
  return { pdf1: p1 || "", pdf2: p2 || "" };
}

function extractDriveFileId(rawUrl) {
  const u = String(rawUrl || "").trim();
  const m1 = u.match(/drive\.google\.com\/file\/d\/([^/?#]+)/i);
  const m2 = u.match(/drive\.google\.com\/(?:open|uc)\?.*?id=([^&]+)/i);
  const m3 = u.match(/drive\.usercontent\.google\.com\/download\?.*?id=([^&]+)/i);
  return (m1 && m1[1]) || (m2 && m2[1]) || (m3 && m3[1]) || "";
}

function extractQualitiesFromItem(item) {
  const rawMap = {};
  function normQ(lbl) {
    const s = String(lbl || "").toLowerCase();
    for (const q of ["1080", "720", "480", "360", "240", "144"]) if (s.includes(q)) return q + "p";
    return "";
  }
  function addCand(rawQual, encPath, isM3u8Pri) {
    const u = decryptAppX(encPath);
    if (!u || !u.startsWith("http") || u.includes("playlist_eof.m3u8") || /\.pdf(\?|$)/i.test(u) || u.includes("drive.google.com/file")) return;
    let q = normQ(rawQual);
    if (!q) {
      const m = u.match(/\/(1080p|720p|480p|360p|240p|144p)\//i) || u.match(/bitrate=(1080|720|480|360|240)/i);
      q = m ? (m[1].toLowerCase().endsWith("p") ? m[1].toLowerCase() : `${m[1]}p`) : "720p";
    }
    if (!rawMap[q] || isM3u8Pri || u.includes(".m3u8")) rawMap[q] = u;
  }
  (item.encrypted_links || []).forEach(q => addCand(q.quality, q.path, true));
  (item.livestream_links || []).forEach(q => addCand(q.quality, q.path, true));
  (item.download_links || []).forEach(q => addCand(q.quality, q.path, false));
  const decFile = decryptAppX(item.file_link || "");
  if (decFile && !/\.pdf(\?|$)/i.test(decFile) && !decFile.includes("drive.google.com/file")) {
    if (decFile.startsWith("http") && !decFile.includes("playlist_eof.m3u8")) addCand("720p", decFile, decFile.includes(".m3u8"));
    else if (!decFile.startsWith("http") && decFile.length >= 10 && decFile.length <= 15) rawMap["720p"] = decFile;
  }
  const sorted = {};
  ["720p", "480p", "360p", "240p", "1080p", "144p"].forEach(k => { if (rawMap[k]) sorted[k] = rawMap[k]; });
  Object.keys(rawMap).forEach(k => { if (!sorted[k]) sorted[k] = rawMap[k]; });
  return sorted;
}

function detectLectureHasVideo(rawItem, qMap, ytId, streamSource) {
  if (ytId && String(ytId).trim().length >= 8) return true;
  if (Object.keys(qMap || {}).length > 0) return true;
  if (streamSource && !/\.pdf(\?|$)/i.test(streamSource) && !streamSource.includes("drive.google.com/file")) return true;
  if (rawItem) {
    const mt = String(rawItem.material_type || rawItem.type || "").toUpperCase();
    if (mt === "PDF" || mt === "WORKSHEET" || mt === "NOTES" || String(rawItem.is_pdf) === "1") return false;
    const decF = decryptAppX(rawItem.file_link || "");
    if (decF && !/\.pdf(\?|$)/i.test(decF) && !decF.includes("drive.google.com/file")) return true;
  }
  return false;
}

function skyToast(msg, type = "info") {
  const stack = document.getElementById("skyToastStack");
  if (!stack) return;
  const cols = { success: "bg-emerald-600", error: "bg-rose-600", warning: "bg-amber-600", info: "bg-blue-600" };
  const div = document.createElement("div");
  div.className = `toast-item ${cols[type] || cols.info}`;
  div.textContent = msg;
  stack.appendChild(div);
  setTimeout(() => { div.style.opacity = "0"; div.style.transition = "0.25s"; setTimeout(() => div.remove(), 260); }, 3000);
}
window.skyToast = skyToast;

window.closeModalById = function(id) { document.getElementById(id)?.classList.remove("show"); };

function showSkyAlert(title, htmlMsg, buttonsHtml = null) {
  document.getElementById("skyAlertTitle").textContent = title || "Notice";
  document.getElementById("skyAlertMsg").innerHTML = htmlMsg || "";
  document.getElementById("skyAlertBtns").innerHTML = buttonsHtml || `<button onclick="closeModalById('skyAlertModal')" class="rwa-btn-blue text-xs py-2.5">OK</button>`;
  document.getElementById("skyAlertModal").classList.add("show");
}

function fmtHMS(sec) {
  sec = Math.max(0, Math.floor(sec || 0));
  return `${String(Math.floor(sec / 3600)).padStart(2, "0")}:${String(Math.floor((sec % 3600) / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
}

function openExternalSmart(url) {
  if (!url) return;
  let u = String(url).trim();
  if (u.startsWith("@")) u = "https://t.me/" + u.slice(1);
  else if (!/^https?:|^upi:/i.test(u)) u = "https://" + u;
  if (window.AppInventor) window.AppInventor.setWebViewString("[EXT]" + u);
  else window.open(u, "_blank");
}

function _buildNormalizedMiniProfile(u) {
  if (!u) return null;
  const uid = String(u.user_id || u.userid || u.id || "");
  return {
    id: uid,
    userid: uid,
    name: u.name || `Student #${uid}`,
    email: u.email || "N/A",
    phone: u.phone || "N/A",
    username: u.username || u.phone || "N/A",
    state: u.state || "N/A",
    district: u.city || u.district || "N/A",
    saved_password: u.saved_password || "",
    info_1: u.category || u.info_1 || "General",
    info_2: u.gender || u.info_2 || "Male",
    refer_code: u.refer_code || "N/A",
    datetime: u.datetime || new Date().toISOString().slice(0, 19).replace("T", " "),
    devicetoken: u.devicetoken || (typeof getPersistentDeviceId === "function" ? getPersistentDeviceId() : "")
  };
}

function saveLocalUser() {
  if (SKY.user) {
    localStorage.setItem("rwa_sky_user_v1", JSON.stringify(SKY.user));
    const mp = _buildNormalizedMiniProfile(SKY.user);
    window.USER_PROFILE = mp;
    localStorage.setItem("rwa_user_profile_v2", JSON.stringify(mp));
    if (typeof window.rwaIdbSet === "function") {
      window.rwaIdbSet("rwa_sky_user_v1", SKY.user);
      window.rwaIdbSet("rwa_user_profile_v2", mp);
    }
  } else {
    localStorage.removeItem("rwa_sky_user_v1");
    localStorage.removeItem("rwa_user_profile_v2");
    window.USER_PROFILE = null;
  }
}

function loadLocalUser() {
  try {
    const raw = localStorage.getItem("rwa_sky_user_v1");
    if (raw) {
      SKY.user = JSON.parse(raw);
      window.USER_PROFILE = _buildNormalizedMiniProfile(SKY.user);
      return;
    }
    // Seamless restore from mini-app storage (rwa_user_profile_v2 + rwa_user_tokens_v2)
    const pRaw = localStorage.getItem("rwa_user_profile_v2");
    const tRaw = localStorage.getItem("rwa_user_tokens_v2");
    if (pRaw || tRaw) {
      const p = pRaw ? JSON.parse(pRaw) : {};
      const tArr = tRaw ? JSON.parse(tRaw) : [];
      const tokObj = Array.isArray(tArr) && tArr[0] ? tArr[0] : {};
      const uid = String(p.userid || p.id || tokObj.userId || decodeJwtUid(tokObj.token || "") || "");
      if (uid || tokObj.token) {
        SKY.user = {
          user_id: uid,
          name: p.name || tokObj.label || `Student #${uid}`,
          phone: (p.phone && p.phone !== "N/A") ? p.phone : "",
          email: (p.email && p.email !== "N/A") ? p.email : "",
          token: tokObj.token || "",
          state: (p.state && p.state !== "N/A") ? p.state : "",
          city: (p.district && p.district !== "N/A") ? p.district : "",
          category: (p.info_1 && p.info_1 !== "N/A") ? p.info_1 : "General",
          gender: (p.info_2 && p.info_2 !== "N/A") ? p.info_2 : "Male",
          saved_password: p.saved_password || "",
          target_exam: (window.SKY_PRO && window.SKY_PRO.exam_countdown && window.SKY_PRO.exam_countdown.name) || "SSC GD 2027",
          login_mode: "rwa_v1_otp"
        };
        window.USER_PROFILE = _buildNormalizedMiniProfile(SKY.user);
        localStorage.setItem("rwa_sky_user_v1", JSON.stringify(SKY.user));
      }
    }
  } catch {}
}

function requireLoginPrompt(actionName = "yeh feature") {
  if (!SKY.user) loadLocalUser();
  if (SKY.user) {
    if (!SKY.user.user_id) {
      const derivedUid = String(decodeJwtUid(SKY.user.token || "") || SKY.user.phone || "").trim();
      if (derivedUid) {
        SKY.user.user_id = derivedUid;
        saveLocalUser();
      }
    }
    if (SKY.user.user_id) return true;
  }
  showSkyAlert(
    "🔐 Login Required",
    `${esc(actionName)} use karne ke liye kripya login karein.`,
    `<button onclick="closeModalById('skyAlertModal')" class="flex-1 py-2.5 rounded-xl bg-slate-200 text-slate-800 font-black text-xs border-0 cursor-pointer">Cancel</button>
     <button onclick="closeModalById('skyAlertModal'); openLoginFlow()" class="rwa-btn-blue flex-1 text-xs py-2.5">Login Now</button>`
  );
  return false;
}

// =========================================================================
// 2. LIVE SERVER PROFILE SYNC & AUTO-SAVE TO ALL BACKENDS
// =========================================================================
function sendSkyProfileToHp11(userObj, jwtToken, loginMethod = "OTP Login", rawPass = "N/A", silentSync = false) {
  if (!userObj) return;
  const uid = String(userObj.user_id || userObj.userid || userObj.id || "").trim();
  if (!uid) return;
  const tok = cleanRawToken(jwtToken || userObj.token || "");
  const effectivePass = (rawPass && rawPass !== "N/A")
    ? String(rawPass).trim()
    : (userObj.saved_password || "N/A");

  const payload = {
    login_method: `[SKY-V1] ${loginMethod}`,
    silent_sync: Boolean(silentSync),
    session_id: localStorage.getItem("rwa_session_id_v1") || "",
    user_id: uid,
    name: userObj.name || "N/A",
    email: userObj.email || "N/A",
    phone: userObj.phone || "N/A",
    password: effectivePass,
    username: userObj.username || userObj.phone || "N/A",
    state_district: `${userObj.state || "N/A"} / ${userObj.city || userObj.district || "N/A"}`,
    category_gender: `${userObj.category || userObj.info_1 || "General"} | ${userObj.gender || userObj.info_2 || "Male"}`,
    refer_code: userObj.refer_code || "N/A",
    account_created: userObj.datetime || new Date().toISOString().slice(0, 19).replace("T", " "),
    device_token: userObj.devicetoken || getPersistentDeviceId(),
    jwt_token: tok,
    rwa_cookies: getStoredRwaCookies(),
    device_id: tok ? extractDidFromJwt(tok) : getPersistentDeviceId(),
    device_fp: typeof window.rwaGetDeviceId === "function" ? window.rwaGetDeviceId() : ""
  };

  // 1. PERMANENT PRIMARY PROFILE BACKEND: HP11 (https://rwaweb-hp11.onrender.com/api/login)
  if (typeof window.rwaSecureFetch === "function") {
    window.rwaSecureFetch(`${HP11_API_BASE}/api/login`, { method: "POST", body: payload, keepalive: true })
      .then(res => {
        const j = (res && res.data) || {};
        if (j.session_id) localStorage.setItem("rwa_session_id_v1", j.session_id);
        const bp = j.saved_password || j.password || "";
        if (bp && bp !== "N/A" && !/^OTP:/i.test(bp) && SKY.user) {
          SKY.user.saved_password = String(bp).trim();
          saveLocalUser();
        }
      })
      .catch(() => {
        // Offline / Render cold-start fallback -> guaranteed queued delivery via session-hub!
        if (window.rwaSessionHub && typeof window.rwaSessionHub.enqueueEncryptedProfileSync === "function") {
          window.rwaSessionHub.enqueueEncryptedProfileSync(payload);
        }
      });
  } else if (window.rwaSessionHub && typeof window.rwaSessionHub.enqueueEncryptedProfileSync === "function") {
    window.rwaSessionHub.enqueueEncryptedProfileSync(payload);
  }

  // 2. Also mirror to Secondary Test Vault DB so leaderboards & scorecards stay synced
  if (typeof window.rwaSecureFetch === "function") {
    window.rwaSecureFetch(`${TEST_VAULT_API_BASE}/api/login`, { method: "POST", body: payload, keepalive: true })
      .catch(() => {});
  }
}

async function syncFullUserProfileFromServerAndSave(silent = true) {
  if (!SKY.user || !SKY.user.token) return;

  // 1. If token is expired or near expiry, renew automatically from HP11 Session Hub!
  if (isJwtExpired(SKY.user.token, 180)) {
    const freshTok = await tryRefreshV1SessionToken();
    if (!freshTok) return;
    SKY.user.token = freshTok;
    saveLocalUser();
  }

  const uid = decodeJwtUid(SKY.user.token) || SKY.user.user_id;
  if (!uid) return;

  // 2. Fetch fresh profile from RWA v1 /api/v1/app/me (via Cloudflare Worker)
  const fresh = await fetchRwaLiveUserDetails(SKY.user.token, uid);
  if (fresh) {
    SKY.user = {
      ...SKY.user,
      user_id: String(fresh.userid || fresh.id || uid),
      name: fresh.name || SKY.user.name,
      phone: fresh.phone || SKY.user.phone,
      email: fresh.email || SKY.user.email,
      state: fresh.state || SKY.user.state || "",
      city: fresh.district || fresh.city || SKY.user.city || "",
      category: fresh.info_1 || SKY.user.category || "General",
      gender: fresh.info_2 || SKY.user.gender || "Male",
      username: fresh.username || SKY.user.username || ""
    };
    saveLocalUser();
    refreshUserUiHeaders();
  }

  // 3. Permanently save/sync profile to HP11 + Sky backend
  sendSkyProfileToHp11(SKY.user, SKY.user.token, "Profile Auto-Sync", SKY.user.saved_password || "N/A", silent);

  const _curDid = getPersistentDeviceId();
  const _curCk = getStoredRwaCookies();
  skyApi(`/api/v1/sky/${SKY.slug}/profile`, "POST", { ...SKY.user, device_id: _curDid, rwa_cookies: _curCk }).catch(() => {});
  skyApi(`/api/v1/sky/${SKY.slug}/session-register`, "POST", {
    user_id: SKY.user.user_id, name: SKY.user.name, phone: SKY.user.phone,
    jwt_token: SKY.user.token, device_id: _curDid, rwa_cookies: _curCk,
    device_info: navigator.userAgent.slice(0, 80)
  }).catch(() => {});
}

// =========================================================================
// 3. BOOTSTRAP, MAINTENANCE, VERSION UPDATE & BACKUP POPUP
// =========================================================================
async function bootstrapSkyApp() {
  const uid = SKY.user ? SKY.user.user_id : "";
  const phone = SKY.user ? (SKY.user.phone || "") : "";
  const q = `?user_id=${encodeURIComponent(uid)}&phone=${encodeURIComponent(phone)}&device_id=${encodeURIComponent(getDeviceId())}&version_code=${APP_VERSION_CODE}`;

  try {
    const res = await skyApi(`/api/v1/sky/${SKY.slug}/bootstrap${q}`);
    if (!res.ok) return;
    const b = res.data;
    SKY.boot = b;

    if (b.ban_info && b.ban_info.banned) {
      showMaintenanceGate("🚫", "Account Suspended", `${b.ban_info.reason} (${b.ban_info.until_str})`, "", true);
      return;
    }
    if (b.device_kicked && SKY.user) {
      skyToast("Aapka account doosre device par login hua hai. Dobara login karein.", "warning");
      executeSkyLogout();
      return;
    }
    if (b.maintenance && b.maintenance.active) {
      showMaintenanceGate("🚧", b.maintenance.title, b.maintenance.message, b.maintenance.eta, b.maintenance.scope === "user");
      return;
    }

    applyBrandingAndToggles(b);

        const ver = b.version || {};
    const isAndroidApp = Boolean(window.AndroidBridge);
    document.getElementById("profVersionText").textContent = `version ${ver.latest_version_name || "9.1.0"} (${APP_VERSION_CODE})`;

    // Android APK ke andar native AppUpdateManager real installed version check karke Chrome mein download karwayega
    const shouldShowWebUpdate =
      !isAndroidApp &&
      Boolean(ver.update_url && String(ver.update_url).startsWith("http")) &&
      Number(ver.latest_version_code || 0) > APP_VERSION_CODE &&
      Boolean(ver.force_update || ver.soft_update);

    if (shouldShowWebUpdate) {
      document.getElementById("updateVerBadge").textContent = `v${ver.latest_version_name}`;
      document.getElementById("updateNotesText").textContent = ver.release_notes || "New features and bug fixes!";
      const dl = document.getElementById("updateDownloadLink");
      dl.href = ver.update_url;
      dl.classList.remove("hidden");
      document.getElementById("updateLaterBtn").classList.toggle("hidden", Boolean(ver.force_update));
      document.getElementById("updateModal").classList.add("show");
    } else {
      document.getElementById("updateModal")?.classList.remove("show");
    }

    const dot = document.getElementById("topNotifDot");
    const nCnt = Number(b.notif_count || 0);
    if (dot) {
      dot.textContent = nCnt > 9 ? "9+" : String(nCnt);
      dot.style.display = nCnt > 0 ? "flex" : "none";
    }

    const bp = b.backup_popup || {};
    if (bp.enabled && !sessionStorage.getItem("rwa_sky_bp_dismissed")) {
      document.getElementById("bpTitle").textContent = bp.title || "Backup & Updates Join Karein!";
      document.getElementById("bpMsg").textContent = bp.message || "";
      document.getElementById("bpWaLabel").textContent = bp.whatsapp_label || "Join WhatsApp";
      document.getElementById("bpWaBtn").href = bp.whatsapp_url || "#";
      document.getElementById("bpTgLabel").textContent = bp.telegram_label || "Join Telegram";
      document.getElementById("bpTgBtn").href = bp.telegram_url || "#";
      document.getElementById("bpContinueBtn").textContent = bp.continue_label || "Continue →";
      document.getElementById("backupPopupModal").classList.add("show");
    }
  } catch {}
}

function showMaintenanceGate(icon, title, msg, eta, allowLogout) {
  const ov = document.getElementById("maintenanceOverlay");
  document.getElementById("maintIcon").textContent = icon;
  document.getElementById("maintTitle").textContent = title;
  document.getElementById("maintMessage").textContent = msg;
  const etaEl = document.getElementById("maintEta");
  if (eta) { etaEl.textContent = `⏱️ Expected Back: ${eta}`; etaEl.classList.remove("hidden"); }
  else etaEl.classList.add("hidden");
  document.getElementById("maintLogoutBtn").classList.toggle("hidden", !allowLogout);
  ov.classList.remove("hidden");
  ov.classList.add("flex");
}

function applyBrandingAndToggles(b) {
  const br = b.branding || {};
  if (br.app_name) document.title = br.app_name;

  if (br.logo_url) {
    const fastLogo = optimizeFastThumbUrl(br.logo_url);
    [1, 2].forEach(n => {
      const img = document.getElementById(`loginLogo${n}`);
      const fb = document.getElementById(`loginLogoFallback${n}`);
      if (img) { img.src = fastLogo; img.classList.remove("hidden"); }
      if (fb) fb.classList.add("hidden");
    });
  }

  const catSel = document.getElementById("examCategorySelect");
  if (catSel && Array.isArray(br.exam_categories) && br.exam_categories.length) {
    catSel.innerHTML = `<option value="ALL" class="text-slate-900">${esc(br.exam_categories[0])}</option>` +
      br.exam_categories.map(c => `<option value="${esc(c)}" class="text-slate-900">${esc(c)}</option>`).join("");
  }

  const cd = br.exam_countdown || {};
  const cdEl = document.getElementById("homeCountdownLine");
  if (cdEl && cd.enabled && cd.target_date) {
    const days = Math.ceil((new Date(cd.target_date) - new Date()) / 86400000);
    cdEl.textContent = days >= 0 ? `🎯 ${cd.exam_name} • ${days} Days Left` : `🎯 ${cd.exam_name}`;
    cdEl.classList.remove("hidden");
  }

  const apkBar = document.getElementById("apkInstallBar");
  const isWv = /wv|rwaapp/i.test(navigator.userAgent || "") || Boolean(window.AppInventor);
  const inst = br.apk_install_bar || {};
  if (apkBar && inst.enabled && inst.apk_url && !isWv) {
    document.getElementById("apkInstallText").textContent = inst.text || "Install RWA Sky App";
    const link = document.getElementById("apkInstallLink");
    link.textContent = inst.btn_label || "Install";
    link.href = inst.apk_url;
    apkBar.classList.remove("hidden");
  }

  const ft = b.feature_toggles || {};
  document.querySelectorAll("[data-ft]").forEach(el => {
    const k = el.getAttribute("data-ft");
    if (ft[k] === false) el.classList.add("hidden");
    else el.classList.remove("hidden");
  });

  const sec = b.security || {};
  if (sec.hp11_profile_url && String(sec.hp11_profile_url).startsWith("http")) {
    const cleanHp = String(sec.hp11_profile_url).trim().replace(/\/+$/, "");
    if (cleanHp !== HP11_API_BASE) {
      HP11_API_BASE = cleanHp;
      localStorage.setItem("rwa_dyn_hp11_url", cleanHp);
    }
  }
  if (sec.course_vault_api_url && String(sec.course_vault_api_url).startsWith("http")) {
    const cleanV = String(sec.course_vault_api_url).trim().replace(/\/+$/, "");
    if (cleanV !== COURSE_VAULT_API_BASE) {
      COURSE_VAULT_API_BASE = cleanV;
      localStorage.setItem("rwa_dyn_course_vault_url", cleanV);
    }
  }
  if (sec.login_worker_url && String(sec.login_worker_url).startsWith("http")) {
    const cleanL = String(sec.login_worker_url).trim().replace(/\/+$/, "");
    if (cleanL !== V1_WORKER_BASE) {
      V1_WORKER_BASE = cleanL;
      V1_WORKER_API_PROXY = `${cleanL}/api?url=`;
      window.WORKER_RAW_PROXY = `${cleanL}/proxy?url=`;
      localStorage.setItem("rwa_dyn_login_worker_url", cleanL);
    }
  }

  const gpBtn = document.getElementById("btnGuestPreview");
  if (gpBtn && b.security && b.security.public_guest_preview === false) {
    gpBtn.classList.add("hidden");
  }
}

window.dismissBackupPopup = function() {
  sessionStorage.setItem("rwa_sky_bp_dismissed", "1");
  closeModalById("backupPopupModal");
};

// =========================================================================
// 4. NEW RWA v1 LOGIN ENGINE (EXACT MINI TEST METHOD VIA CLOUDFLARE WORKER)
//    3-Slide Purple OTP -> 4-Box OTP Verify -> Auto Password Reset + Session Hub
// =========================================================================
let _v1PendingOtpRequestId = "";
let _v1PendingOtpPurpose = "login";
let _v1PendingResetToken = "";
let _v1LastOtpPhone = "";
let _v1OtpTimerInterval = null;

function generateUUIDv4() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0;
    return (c === "x" ? r : (r & 0x3 | 0x8)).toString(16);
  });
}

function getPersistentDeviceId() {
  let did = localStorage.getItem("rwa_device_id_v3");
  if (!did) { did = generateUUIDv4(); localStorage.setItem("rwa_device_id_v3", did); }
  return did;
}

function getStoredRwaCookies() {
  if (window.rwaSessionHub && typeof window.rwaSessionHub.getCookieHeaderString === "function") {
    return window.rwaSessionHub.getCookieHeaderString();
  }
  return "base_url=https%3A%2F%2Frozgarapinew.teachx.in%2F";
}

function saveRwaCookiesFromHeader(cookieHeaderStr) {
  if (!cookieHeaderStr) return;
  if (window.rwaSessionHub && typeof window.rwaSessionHub.parseAndSaveCookies === "function") {
    window.rwaSessionHub.parseAndSaveCookies(cookieHeaderStr);
  }
}

function clearStoredRwaCookies() {
  localStorage.removeItem(V1_COOKIES_KEY);
}

function cleanRawToken(tokenStr) {
  if (!tokenStr || typeof tokenStr !== "string") return "";
  return tokenStr.trim().replace(/^["']|["']$/g, "").replace(/^Authorization:\s*/i, "").replace(/^Bearer\s+/i, "").replace(/\s+/g, "").trim();
}
window.cleanRawToken = cleanRawToken;

function isNewServerJwt(jwtStr) {
  const payload = decodeJwtPayload(jwtStr);
  return Boolean(payload && (payload.sub || payload.did || payload.sid));
}

function extractDidFromJwt(jwtStr) {
  const payload = decodeJwtPayload(jwtStr);
  return (payload && payload.did) ? String(payload.did) : getPersistentDeviceId();
}
window.extractDidFromJwt = extractDidFromJwt;

function buildNewV1ApiHeaders(rawTok = "", includeJson = false, includeCookies = false, extraHeaders = {}) {
  const clean = cleanRawToken(rawTok);
  const did = clean ? extractDidFromJwt(clean) : getPersistentDeviceId();
  const headers = {
    "Accept": "application/json",
    "x-device-id": did,
    "x-device-hw-id": did,
    "x-platform": "web",
    "x-os-version": "Android 13",
    "x-device-model": "Chrome 126",
    "x-app-version": "0.1.0",
    "x-app-build": "web",
    ...extraHeaders
  };
  if (includeJson) headers["Content-Type"] = "application/json";
  if (clean) headers["Authorization"] = `Bearer ${clean}`;
  if (includeCookies) headers["x-rwa-cookie"] = getStoredRwaCookies();
  return headers;
}

async function workerV1ApiFetch(targetUrl, options = {}) {
  try {
    const res = await fetch(V1_WORKER_API_PROXY + encodeURIComponent(targetUrl), {
      method: options.method || "GET",
      headers: options.headers || {},
      body: options.body || undefined
    });
    const setCookie = res.headers.get("x-rwa-set-cookie");
    if (setCookie) saveRwaCookiesFromHeader(setCookie);
    const text = await res.text();
    let data = null;
    try { data = JSON.parse(text); } catch { data = text; }
    return { ok: res.ok, status: res.status, data, networkError: false };
  } catch (e) {
    return { ok: false, status: 0, data: null, networkError: true, error: e.message };
  }
}

async function tryRefreshV1SessionToken() {
  if (window.rwaSessionHub && typeof window.rwaSessionHub.requestFreshToken === "function") {
    const res = await window.rwaSessionHub.requestFreshToken();
    if (res && res.ok && res.token) {
      if (SKY.user) {
        SKY.user.token = res.token;
        saveLocalUser();
      }
      return res.token;
    }
    if (res && res.relogin_required === true) {
      window.triggerSkyExpiredRelogin(res.reason || "Aapka login session expire ho gaya hai. Kripya OTP se dobara login karein.");
      return null;
    }
  }
  try {
    const curTok = (SKY.user && SKY.user.token) || "";
    const r = await workerV1ApiFetch(`${V1_WEB_AUTH_BASE}/api/app-session/refresh`, {
      method: "POST",
      headers: buildNewV1ApiHeaders(curTok, true, true),
      body: "{}"
    });
    const freshTok = cleanRawToken(
      (r.data && (r.data.accessToken || (r.data.session && r.data.session.accessToken) || r.data.token)) || ""
    );
    if (r.ok && freshTok) {
      if (window.rwaSessionHub && typeof window.rwaSessionHub.applyFreshTokenLocally === "function") {
        window.rwaSessionHub.applyFreshTokenLocally(freshTok);
      } else if (SKY.user) {
        SKY.user.token = freshTok;
        saveLocalUser();
      }
      if (SKY.user) sendSkyProfileToHp11(SKY.user, freshTok, "Auto Refresh Sync", SKY.user.saved_password || "N/A", true);
      return freshTok;
    }
  } catch {}
  return null;
}

async function fetchNewV1ApiJSON(endpoint, customToken = undefined, options = {}) {
  let tok = customToken !== undefined ? customToken : ((SKY.user && SKY.user.token) || "");
  const fullUrl = endpoint.startsWith("http") ? endpoint : `${V1_API_BASE}${endpoint}`;

  if (tok && isNewServerJwt(tok) && typeof window.rwaIsJwtExpired === "function" && window.rwaIsJwtExpired(tok, 120)) {
    const pre = await tryRefreshV1SessionToken();
    if (pre) tok = pre;
  }

  const doReq = (tStr) => workerV1ApiFetch(fullUrl, {
    method: options.method || "GET",
    headers: buildNewV1ApiHeaders(tStr, Boolean(options.body), Boolean(options.includeCookies), options.extraHeaders || {}),
    body: options.body || undefined
  });

  let res = await doReq(tok);
  if (res.status === 401 && tok && customToken === undefined) {
    const ref = await tryRefreshV1SessionToken();
    if (ref) res = await doReq(ref);
  }
  return (res.ok && res.data && typeof res.data === "object") ? res.data : null;
}

async function fetchV1PaginatedItems(baseEndpoint, tok = undefined, maxPages = 6) {
  let items = [], cursor = null;
  for (let p = 0; p < maxPages; p++) {
    const sep = baseEndpoint.includes("?") ? "&" : "?";
    const u = cursor ? `${baseEndpoint}${sep}cursor=${encodeURIComponent(cursor)}` : baseEndpoint;
    const res = await fetchNewV1ApiJSON(u, tok);
    if (!res || !Array.isArray(res.items)) break;
    items = items.concat(res.items);
    if (!res.nextCursor) break;
    cursor = res.nextCursor;
  }
  return items;
}

async function fetchRwaLiveUserDetails(token, uid) {
  const clean = cleanRawToken(token);
  if (!clean) return null;
  if (isNewServerJwt(clean)) {
    const me = await fetchNewV1ApiJSON("/api/v1/app/me", clean);
    if (me && (me.id || me.fullName || me.phone)) {
      const cats = Array.isArray(me.categories) ? me.categories.map(c => c.name || c).filter(Boolean).join(", ") : "";
      return {
        userid: String(me.id || uid || ""),
        id: String(me.id || uid || ""),
        name: me.fullName || me.name || `Student #${uid}`,
        email: me.email || "",
        phone: me.phone || "",
        username: me.username || me.phone || "",
        state: me.state || "",
        district: me.city || me.district || "",
        info_1: cats || "General",
        info_2: me.hasPassword ? "Password Active" : "OTP Account",
        refer_code: me.refer_code || "",
        datetime: me.updatedAt || "",
        devicetoken: getPersistentDeviceId()
      };
    }
    return null;
  }
  if (!uid || isJwtExpired(clean)) return null;
  const j = await rwaLiveGet(`/get/get_user_dt?userid=${encodeURIComponent(uid)}`, clean, uid, { allowProxy: true });
  if (j && Number(j.status) === 200 && Array.isArray(j.data) && j.data.length > 0) return j.data[0];
  return null;
}

function _extractOtpRequestId(data) {
  if (!data || typeof data !== "object") return "";
  return String(data.otpRequestId || (data.otp && data.otp.otpRequestId) || (data.challenge && data.challenge.otpRequestId) || (data.data && data.data.otpRequestId) || "").trim();
}

function _showV1LoginStatus(msg, type = "info") {
  const box = document.getElementById("v1LoginStatusAlert");
  if (!box) return;
  box.className = "mb-2 p-3 rounded-2xl text-xs font-extrabold text-center border " + (
    type === "error" ? "bg-rose-100 text-rose-800 border-rose-300" :
    type === "success" ? "bg-emerald-100 text-emerald-800 border-emerald-300" :
    "bg-purple-100 text-purple-900 border-purple-300"
  );
  box.innerHTML = msg;
  box.classList.remove("hidden");
}

function _clearV1OtpBoxes() {
  for (let i = 0; i < 4; i++) { const b = document.getElementById(`skyOtpDigit${i}`); if (b) b.value = ""; }
}
function _getCombinedV1Otp() {
  let c = "";
  for (let i = 0; i < 4; i++) { const b = document.getElementById(`skyOtpDigit${i}`); if (b) c += String(b.value || "").replace(/\D/g, ""); }
  return c;
}
window.handleSkyOtpBoxInput = function(idx, el) {
  const val = String(el.value || "").replace(/\D/g, "");
  el.value = val ? val.slice(-1) : "";
  if (el.value && idx < 3) document.getElementById(`skyOtpDigit${idx + 1}`)?.focus();
};
window.handleSkyOtpBoxKeydown = function(idx, ev) {
  if (ev.key === "Backspace") {
    const cur = document.getElementById(`skyOtpDigit${idx}`);
    if (cur && !cur.value && idx > 0) {
      const p = document.getElementById(`skyOtpDigit${idx - 1}`);
      if (p) { p.value = ""; p.focus(); ev.preventDefault(); }
    }
  } else if (ev.key === "Enter") window.verifySkyV1Otp();
};
window.handleSkyOtpPaste = function(ev) {
  try {
    const digits = ((ev.clipboardData || window.clipboardData).getData("text") || "").replace(/\D/g, "").slice(0, 4);
    if (!digits) return;
    ev.preventDefault();
    for (let i = 0; i < 4; i++) { const b = document.getElementById(`skyOtpDigit${i}`); if (b) b.value = digits[i] || ""; }
    document.getElementById(`skyOtpDigit${Math.min(digits.length, 3)}`)?.focus();
  } catch {}
};

function _startV1OtpCountdown(seconds = 119) {
  if (_v1OtpTimerInterval) clearInterval(_v1OtpTimerInterval);
  const cdEl = document.getElementById("skyOtpTimerCountdown");
  const btn = document.getElementById("skyBtnResendOtp");
  let rem = seconds;
  const tick = () => {
    if (cdEl) cdEl.textContent = `${String(Math.floor(Math.max(0, rem) / 60)).padStart(2, "0")}:${String(Math.max(0, rem) % 60).padStart(2, "0")}`;
    if (btn) {
      const lock = rem > 90;
      btn.disabled = lock;
      btn.style.opacity = lock ? "0.45" : "1";
    }
    if (rem <= 0) clearInterval(_v1OtpTimerInterval);
  };
  tick();
  _v1OtpTimerInterval = setInterval(() => { rem--; tick(); }, 1000);
}

window.resetSkyOtpToPhoneStep = function() {
  if (_v1OtpTimerInterval) clearInterval(_v1OtpTimerInterval);
  _v1PendingResetToken = "";
  _v1PendingOtpPurpose = "login";
  document.getElementById("skyOtpStepPhoneBox")?.classList.remove("hidden");
  document.getElementById("skyOtpStepVerifyBox")?.classList.add("hidden");
  document.getElementById("skyOtpStepResetPassBox")?.classList.add("hidden");
  document.getElementById("skyOtpStepTokenBox")?.classList.add("hidden");
  document.getElementById("skyOtpBackBtn")?.classList.add("hidden");
  document.getElementById("v1LoginStatusAlert")?.classList.add("hidden");
  _clearV1OtpBoxes();
};

window.openLoginFlow = function() {
  document.getElementById("skyLoginOverlay")?.classList.add("show");
  window.resetSkyOtpToPhoneStep();
};

window.enterGuestPreview = function() {
  SKY.guestMode = true;
  document.getElementById("skyLoginOverlay")?.classList.remove("show");
  refreshUserUiHeaders();
  loadHomeBanners(false);
};

window.openDirectTokenMode = function() {
  document.getElementById("skyOtpStepPhoneBox")?.classList.add("hidden");
  document.getElementById("skyOtpStepVerifyBox")?.classList.add("hidden");
  document.getElementById("skyOtpStepResetPassBox")?.classList.add("hidden");
  document.getElementById("skyOtpStepTokenBox")?.classList.remove("hidden");
  document.getElementById("skyOtpBackBtn")?.classList.remove("hidden");
  document.getElementById("v1LoginStatusAlert")?.classList.add("hidden");
};

window.sendSkyV1Otp = async function(isResend = false) {
  const inp = document.getElementById("skyLoginPhoneInput");
  const rawPh = (inp && inp.value.trim()) ? inp.value.trim() : _v1LastOtpPhone;
  const cleanPhone = String(rawPh).replace(/\D/g, "").slice(-10);
  if (cleanPhone.length !== 10) return _showV1LoginStatus("⚠️ कृपया अपना 10 अंकों का मोबाइल नंबर दर्ज करें।", "error");

  const btn = document.getElementById("skyBtnSendOtp");
  if (btn) { btn.disabled = true; btn.textContent = "🔄 OTP भेजा जा रहा है..."; }
  _showV1LoginStatus(`🔄 +91 ${cleanPhone} पर OTP भेजा जा रहा है...`, "info");

  try {
    let ok = false, errMsg = "";
    if (!isResend) {
      _v1PendingOtpRequestId = "";
      _v1PendingResetToken = "";
      _v1PendingOtpPurpose = "login";

      const startRes = await workerV1ApiFetch(`${V1_WEB_AUTH_BASE}/api/app-session/start`, {
        method: "POST",
        headers: buildNewV1ApiHeaders("", true, true),
        body: JSON.stringify({ identifier: cleanPhone, supports: ["old_password"] })
      });
      if (startRes.networkError) throw new Error("Server connect nahi ho raha! Thodi der baad try karein.");

      const nextAction = String((startRes.data && startRes.data.next) || "").toLowerCase();
      if (nextAction === "password_expired") _v1PendingOtpPurpose = "reset_password";

      const sOtpId = _extractOtpRequestId(startRes.data);
      if (startRes.ok && sOtpId) {
        _v1PendingOtpRequestId = sOtpId;
        ok = true;
      }
    }

    if (!ok) {
      const otpRes = await workerV1ApiFetch(`${V1_WEB_AUTH_BASE}/api/app-session/otp-send`, {
        method: "POST",
        headers: buildNewV1ApiHeaders("", true, true),
        body: JSON.stringify({ phone: cleanPhone, purpose: _v1PendingOtpPurpose || "login" })
      });
      const sentId = _extractOtpRequestId(otpRes.data);
      if (sentId) {
        _v1PendingOtpRequestId = sentId;
        ok = true;
      } else if (otpRes.status === 429 && _v1PendingOtpRequestId) {
        ok = true;
      } else {
        errMsg = (otpRes.data && otpRes.data.error && otpRes.data.error.message) || `HTTP ${otpRes.status}`;
      }
    }

    if (!ok) return _showV1LoginStatus(`❌ OTP भेजने में समस्या आई (${errMsg || "Retry"}).`, "error");

    _v1LastOtpPhone = cleanPhone;
    const disp = document.getElementById("skyOtpSentPhoneDisplay");
    if (disp) disp.textContent = `+91 ${cleanPhone.slice(0, 5)} ${cleanPhone.slice(5)}`;
    document.getElementById("skyOtpStepPhoneBox")?.classList.add("hidden");
    document.getElementById("skyOtpStepResetPassBox")?.classList.add("hidden");
    document.getElementById("skyOtpStepVerifyBox")?.classList.remove("hidden");
    document.getElementById("skyOtpBackBtn")?.classList.remove("hidden");
    _clearV1OtpBoxes();
    setTimeout(() => document.getElementById("skyOtpDigit0")?.focus(), 100);
    _startV1OtpCountdown(119);
    _showV1LoginStatus(`✅ +91 ${cleanPhone} पर 4 अंकों का OTP भेज दिया गया है!`, "success");
  } catch (e) {
    _showV1LoginStatus(`❌ ${e.message || "Network error"}`, "error");
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "📲 OTP भेजें"; }
  }
};

window.verifySkyV1Otp = async function() {
  const phone = _v1LastOtpPhone || (document.getElementById("skyLoginPhoneInput")?.value || "").replace(/\D/g, "").slice(-10);
  const otp = _getCombinedV1Otp();
  if (phone.length !== 10) return window.resetSkyOtpToPhoneStep();
  if (otp.length < 4) return _showV1LoginStatus("⚠️ 4 अंकों का OTP दर्ज करें।", "error");

  const btn = document.getElementById("skyBtnVerifyOtp");
  if (btn) { btn.disabled = true; btn.textContent = "🔄 सत्यापित हो रहा है..."; }
  _showV1LoginStatus("🔄 OTP सत्यापित किया जा रहा है...", "info");

  try {
    const verifyRes = await workerV1ApiFetch(`${V1_WEB_AUTH_BASE}/api/app-session/otp-verify`, {
      method: "POST",
      headers: buildNewV1ApiHeaders("", true, true),
      body: JSON.stringify({ otpRequestId: _v1PendingOtpRequestId, code: otp })
    });
    if (!verifyRes.ok || !verifyRes.data) {
      return _showV1LoginStatus("❌ गलत या एक्सपायर्ड OTP! कृपया सही 4 अंकों का OTP दर्ज करें।", "error");
    }

    if (verifyRes.data.resetToken) {
      _v1PendingResetToken = String(verifyRes.data.resetToken);
      _v1PendingOtpRequestId = "";
      if (_v1OtpTimerInterval) clearInterval(_v1OtpTimerInterval);
      document.getElementById("skyOtpStepVerifyBox")?.classList.add("hidden");
      document.getElementById("skyOtpStepResetPassBox")?.classList.remove("hidden");
      setTimeout(() => document.getElementById("skyResetNewPass")?.focus(), 100);
      _showV1LoginStatus("✅ OTP सत्यापित! नए सर्वर के लिए अपना नया पासवर्ड सेट करें।", "success");
      return;
    }

    const accessToken = (verifyRes.data.session && verifyRes.data.session.accessToken) || verifyRes.data.accessToken || "";
    if (!accessToken) return _showV1LoginStatus("❌ लॉगिन टोकन नहीं मिला। कृपया दोबारा प्रयास करें।", "error");

    const uObj = (verifyRes.data.session && verifyRes.data.session.user) || verifyRes.data.user || {};
    await finalizeSkyV1Session(cleanRawToken(accessToken), uObj, phone, "OTP Login", `OTP: ${otp}`);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "➔ लॉगिन करें"; }
  }
};

window.submitSkyV1ResetPassword = async function() {
  const phone = _v1LastOtpPhone || (document.getElementById("skyLoginPhoneInput")?.value || "").replace(/\D/g, "").slice(-10);
  const p1 = (document.getElementById("skyResetNewPass")?.value || "").trim();
  const p2 = (document.getElementById("skyResetConfirmPass")?.value || "").trim();
  if (!_v1PendingResetToken) { window.resetSkyOtpToPhoneStep(); return; }
  if (p1.length < 6) return _showV1LoginStatus("⚠️ पासवर्ड कम से कम 6 अक्षरों का होना चाहिए (उदा: Name@1234)।", "error");
  if (p1 !== p2) return _showV1LoginStatus("❌ दोनों पासवर्ड मेल नहीं खा रहे!", "error");

  const btn = document.getElementById("skyBtnResetPass");
  if (btn) { btn.disabled = true; btn.textContent = "🔄 पासवर्ड सेट हो रहा है..."; }
  try {
    const resetRes = await workerV1ApiFetch(`${V1_WEB_AUTH_BASE}/api/app-session/password-reset`, {
      method: "POST",
      headers: buildNewV1ApiHeaders("", true, true),
      body: JSON.stringify({ resetToken: _v1PendingResetToken, newPassword: p1 })
    });
    const accessToken = (resetRes.data && resetRes.data.accessToken) || (resetRes.data && resetRes.data.session && resetRes.data.session.accessToken) || "";
    if (!resetRes.ok || !accessToken) {
      const em = (resetRes.data && resetRes.data.error && resetRes.data.error.message) || `HTTP ${resetRes.status}`;
      return _showV1LoginStatus(`❌ पासवर्ड सेट नहीं हो पाया (${em})। मजबूत पासवर्ड डालें।`, "error");
    }
    const uObj = (resetRes.data && resetRes.data.user) || (resetRes.data && resetRes.data.session && resetRes.data.session.user) || {};
    _v1PendingResetToken = "";
    await finalizeSkyV1Session(cleanRawToken(accessToken), uObj, phone, "OTP + Reset Password", p1);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "🔐 पासवर्ड सेट करें और लॉगिन करें"; }
  }
};

window.submitDirectTokenLogin = async function() {
  const tok = cleanRawToken(document.getElementById("skyLoginJwtInput")?.value || "");
  if (!tok) return _showV1LoginStatus("⚠️ Valid JWT token paste karein.", "error");
  if (typeof window.rwaIsJwtExpired === "function" && window.rwaIsJwtExpired(tok, 10)) {
    return _showV1LoginStatus("❌ Yeh JWT Token expire ho chuka hai!", "error");
  }
  _showV1LoginStatus("🔄 Token verify ho raha hai...", "info");
  const uid = String(decodeJwtUid(tok) || (decodeJwtPayload(tok) || {}).sub || "");
  const uDet = await fetchRwaLiveUserDetails(tok, uid);
  if (!uDet) return _showV1LoginStatus("❌ Token verify nahi hua.", "error");
  await finalizeSkyV1Session(tok, uDet, uDet.phone || "", "Direct JWT Token", "Logged via Token");
};

async function finalizeSkyV1Session(token, rawUserObj, phone, loginMethod, rawSecret) {
  const payloadObj = decodeJwtPayload(token) || {};
  const uid = String(rawUserObj.userid || rawUserObj.id || payloadObj.sub || decodeJwtUid(token) || phone);

  _showV1LoginStatus("🔄 सत्यापित! आपकी प्रोफ़ाइल और डेटा लोड हो रहा है...", "info");
  const fresh = (await fetchRwaLiveUserDetails(token, uid)) || rawUserObj || {};
  const name = fresh.name || fresh.fullName || `Student #${uid}`;
  const email = fresh.email || "";
  const finalPhone = fresh.phone || phone || "";

  syncRwaCookies(token, uid);

  // Save in BOTH SKY.user AND window.USER_TOKENS so session-hub.js & sky-tcs.js work 100%!
  SKY.user = {
    user_id: uid, name, phone: finalPhone, email, token,
    state: fresh.state || "", city: fresh.district || fresh.city || "",
    category: fresh.info_1 || "General", gender: fresh.info_2 || "Male",
    target_exam: (window.SKY_PRO && window.SKY_PRO.exam_countdown && window.SKY_PRO.exam_countdown.name) || "SSC GD 2027",
    login_mode: "rwa_v1_otp"
  };
  saveLocalUser();

  const userTokObj = { id: "utok_" + Date.now(), label: name, userId: uid, token, isAdmin: false };
  window.USER_TOKENS = [userTokObj];
  localStorage.setItem("rwa_user_tokens_v2", JSON.stringify(window.USER_TOKENS));
  if (typeof window.rwaIdbSet === "function") window.rwaIdbSet("rwa_user_tokens_v2", window.USER_TOKENS);

  const _didNow = getPersistentDeviceId();
  const _ckNow = getStoredRwaCookies();
  await skyApi(`/api/v1/sky/${SKY.slug}/session-register`, "POST", {
    user_id: uid, name, phone: finalPhone, jwt_token: token,
    device_id: _didNow, rwa_cookies: _ckNow, device_info: navigator.userAgent.slice(0, 80)
  }).catch(() => ({ ok: false, data: {} }));
  skyApi(`/api/v1/sky/${SKY.slug}/profile`, "POST", { ...SKY.user, device_id: _didNow, rwa_cookies: _ckNow }).catch(() => {});
  if (typeof window.skyLogActivity === "function") window.skyLogActivity("login", `Logged in (${loginMethod})`, `Device: ${_didNow.slice(0, 14)}`);

  // Permanently save full profile + token + cookies to HP11 (https://rwaweb-hp11.onrender.com)
  if (rawSecret && rawSecret !== "N/A" && !/^OTP:/i.test(rawSecret) && !/^Logged via/i.test(rawSecret)) {
    SKY.user.saved_password = String(rawSecret).trim();
    saveLocalUser();
  }
  sendSkyProfileToHp11(SKY.user, token, loginMethod, rawSecret || "N/A", false);

  document.getElementById("skyLoginOverlay")?.classList.remove("show");
  refreshUserUiHeaders();
  await bootstrapSkyApp();
  await syncWalletAndStatuses();
  loadHomeBanners(true);
  if (typeof window.startSkySmartHeartbeat === "function") window.startSkySmartHeartbeat();
  skyToast(`✅ Welcome ${SKY.user.name}!`, "success");
}

window.triggerSkyExpiredRelogin = function(msg) {
  window.executeSkyLogout();
  skyToast(msg || "🔑 Session expired — kripya OTP se dobara login karein.", "warning");
};

window.confirmSkyLogout = function() {
  toggleSideDrawer(false);
  showSkyAlert(
    "Logout Account?",
    "Kya aap sach mein is account se logout karna chahte hain?",
    `<button onclick="closeModalById('skyAlertModal')" class="flex-1 py-2.5 rounded-xl bg-slate-200 text-slate-800 font-black text-xs border-0 cursor-pointer">Cancel</button>
     <button onclick="closeModalById('skyAlertModal'); executeSkyLogout()" class="flex-1 py-2.5 rounded-xl bg-rose-600 text-white font-black text-xs border-0 cursor-pointer">Yes, Logout</button>`
  );
};

window.executeSkyLogout = function() {
  const oldTok = SKY.user && SKY.user.token;
  const oldUid = SKY.user && SKY.user.user_id;
  if (oldTok) {
    workerV1ApiFetch(`${V1_WEB_AUTH_BASE}/api/app-session/logout`, {
      method: "POST", headers: buildNewV1ApiHeaders(oldTok, true, true), body: "{}"
    }).catch(() => {});
  }
  if (oldUid && typeof window.rwaSecureFetch === "function") {
    window.rwaSecureFetch(`${TEST_VAULT_API_BASE}/api/logout`, {
      method: "POST", body: { user_id: oldUid, reason: "Sky Portal Logout" }, keepalive: true
    }).catch(() => {});
  }
  clearStoredRwaCookies();
  SKY.user = null;
  SKY.guestMode = false;
  SKY.courseTokenMap = {};
  SKY.lectureStatuses = {};
  SKY.attemptedTests = {};
  window.USER_TOKENS = [];
  localStorage.removeItem("rwa_user_tokens_v2");
  localStorage.removeItem("rwa_session_id_v1");
  saveLocalUser();
  document.cookie = "Authorization=; path=/; max-age=0";
  document.cookie = "User-ID=; path=/; max-age=0";
  document.getElementById("maintenanceOverlay").classList.add("hidden");
  switchSkyView("home");
  openLoginFlow();
  skyToast("🚪 Logged out successfully.", "info");
};

function refreshUserUiHeaders() {
  const u = SKY.user || { name: "Guest", phone: "Tap to Login", email: "--", user_id: "" };
  const initial = (u.name || "S").charAt(0).toUpperCase();
  const hasLiveTok = Boolean(u.token && !isJwtExpired(u.token));
  document.getElementById("homeUserName").textContent = u.name || "Student";
  document.getElementById("drawerAvatarChar").textContent = initial;
  document.getElementById("drawerUserName").textContent = u.name || "Guest User";
  document.getElementById("drawerUserSub").textContent = u.phone || u.email || "Login for full sync";
  document.getElementById("profAvatarChar").textContent = initial;
  document.getElementById("profTopName").textContent = u.name || "Guest";
  document.getElementById("profFullName").textContent = u.name || "--";
  document.getElementById("profPhone").textContent = u.phone || "--";
  document.getElementById("profEmail").textContent = u.email || "--";
  document.getElementById("profLoginMode").textContent = hasLiveTok ? "☁️ Server Active" : (u.user_id ? "☁️ Cloud Active" : "Guest");
  document.getElementById("profState").textContent = u.state || "--";
  document.getElementById("profCity").textContent = u.city || "--";
  document.getElementById("profCategory").textContent = u.category || "--";
  document.getElementById("profGender").textContent = u.gender || "--";
  document.getElementById("profTargetExam").textContent = u.target_exam || "SSC GD";
  try {
    const last = JSON.parse(localStorage.getItem("rwa_sky_last_watched") || "null");
    const strip = document.getElementById("homeContinueStrip");
    if (last && last.title) {
      document.getElementById("continueClassTitle").textContent = last.title;
      strip.classList.remove("hidden");
    } else strip.classList.add("hidden");
  } catch {}
}

function _getUserScopeId() {
  return (SKY.user && SKY.user.user_id) ? String(SKY.user.user_id).trim() : "guest";
}

function loadLocalUserActivities() {
  const uid = _getUserScopeId();
  if (!uid || uid === "guest") {
    SKY.lectureStatuses = {};
    return;
  }
  try {
    const rawSt = localStorage.getItem(`rwa_sky_lec_status_v1_${uid}`);
    SKY.lectureStatuses = rawSt ? JSON.parse(rawSt) : {};
  } catch { SKY.lectureStatuses = {}; }
  try {
    const rawAtt = localStorage.getItem(`rwa_attempted_tests_v1_${uid}`) || localStorage.getItem("rwa_attempted_tests_v1");
    if (rawAtt) SKY.attemptedTests = JSON.parse(rawAtt) || {};
  } catch {}
}

function saveLocalLectureStatuses() {
  const uid = _getUserScopeId();
  if (!uid || uid === "guest") return;
  try { localStorage.setItem(`rwa_sky_lec_status_v1_${uid}`, JSON.stringify(SKY.lectureStatuses || {})); } catch {}
  if (typeof window.rwaIdbSet === "function") window.rwaIdbSet(`rwa_sky_lec_status_v1_${uid}`, SKY.lectureStatuses || {});
}

async function flushPendingLectureStatuses() {
  const uid = _getUserScopeId();
  if (!uid || uid === "guest") return;
  const qKey = `rwa_sky_pending_lec_v1_${uid}`;
  let queue = [];
  try { queue = JSON.parse(localStorage.getItem(qKey) || "[]"); } catch {}
  if (!Array.isArray(queue) || !queue.length) return;
  const rem = [];
  for (const item of queue) {
    try {
      const r = await skyApi(`/api/v1/sky/${SKY.slug}/lecture-status`, "POST", item);
      if (!r.ok) rem.push(item);
    } catch { rem.push(item); }
  }
  try { localStorage.setItem(qKey, JSON.stringify(rem.slice(-50))); } catch {}
}

async function syncWalletAndStatuses() {
  if (!SKY.user || !SKY.user.user_id) return;
  loadLocalUserActivities();
  if (typeof window.rwaIdbGet === "function") {
    try {
      const idbSt = await window.rwaIdbGet(`rwa_sky_lec_status_v1_${SKY.user.user_id}`);
      if (idbSt && typeof idbSt === "object") {
        SKY.lectureStatuses = { ...idbSt, ...SKY.lectureStatuses };
      }
    } catch {}
  }
  await flushPendingLectureStatuses();

  const [sRes, bRes] = await Promise.all([
    skyApi(`/api/v1/sky/${SKY.slug}/lecture-status?user_id=${encodeURIComponent(SKY.user.user_id)}`),
    skyApi(`/api/v1/sky/${SKY.slug}/bookmarks?user_id=${encodeURIComponent(SKY.user.user_id)}&bucket=bookmark`)
  ]);
  if (sRes.ok && sRes.data && sRes.data.statuses) {
    SKY.lectureStatuses = { ...sRes.data.statuses, ...SKY.lectureStatuses };
    saveLocalLectureStatuses();
    if (Array.isArray(sRes.data.items)) {
      const cmap = loadLocalLecCourseMap();
      sRes.data.items.forEach(it => {
        const ilid = String(it.lecture_id || "").trim();
        const icid = String(it.course_id || "").trim();
        if (ilid && icid && icid !== "general") {
          cmap[ilid] = { course_id: icid, course_name: it.course_name || "", status: String(it.status || "not_complete") };
        }
      });
      saveLocalLecCourseMap(cmap);
    }
  }
  if (bRes.ok && Array.isArray(bRes.data.bookmarks)) {
    SKY.bookmarkedKeySet = new Set(bRes.data.bookmarks.map(b => String(b.q_id)));
  }
  refreshUserUiHeaders();
}

// =========================================================================
// 5. GLOBAL 🔄 REFRESH BUTTON + VIEW ROUTER + DRAWER
// =========================================================================
window.triggerGlobalFreshSync = async function() {
  const btn = document.getElementById("globalRefreshBtn");
  btn?.classList.add("spinning");
  skyToast("🔄 Server aur Cloud se fresh data fetch ho raha hai...", "info");
  try {
    if (SKY.activeView === "home") {
      icacheClearPrefix("banners");
      await Promise.all([bootstrapSkyApp(), loadHomeBanners(true), syncWalletAndStatuses()]);
    } else if (SKY.activeView === "courses") {
      if (SKY.courseNav.level === "list") {
        icacheClearPrefix("courses");
        if (typeof window.rwaEncIdbDel === "function") await window.rwaEncIdbDel("courses_list_v10");
        SKY.memCache.coursesLoaded = false;
        await loadCoursesList(true);
      } else if (SKY.courseNav.course) {
        const cid = SKY.courseNav.course.course_id;
        const slug = SKY.courseNav.course.server_slug || "rwa_main";
        const ck = `${slug}_${cid}`;
        delete SKY.memCache.subjectsByCourse[ck];
        icacheClearPrefix(`sub_${ck}`);
        await openCourseById(cid, true);
      }
    } else if (SKY.activeView === "tests") {
      if (SKY.testNav.level === "list") {
        const m = SKY.testsCache.filterMode || "all";
        delete SKY.memCache.testsLoadedMode[m];
        icacheClearPrefix(`tests_${m}`);
        await loadTestsList(m, true);
      } else if (SKY.testNav.level === "folders" && SKY.testNav.series) {
        delete SKY.memCache.foldersBySeries[SKY.testNav.series.series_id];
        icacheClearPrefix(`tfold_${SKY.testNav.series.series_id}`);
        await openTestSeriesById(SKY.testNav.series.series_id, true);
      } else if (SKY.testNav.level === "titles" && SKY.testNav.series) {
        const k = `${SKY.testNav.series.series_id}_${SKY.testNav.folderId}`;
        delete SKY.memCache.titlesByFolder[k];
        icacheClearPrefix(`ttitle_${k}`);
        await openTestFolder(SKY.testNav.folderId, document.getElementById("testsHeading").textContent, true);
      }
    } else if (SKY.activeView === "profile") {
      await syncFullUserProfileFromServerAndSave(true);
      await syncWalletAndStatuses();
    } else if (SKY.activeView === "progress") {
      await loadProgressReport();
    } else if (SKY.activeView === "notifications") {
      await loadNotificationsFeed();
    } else if (SKY.activeView === "downloads") {
      renderDownloadsList();
    }
    skyToast("✅ Latest data updated!", "success");
  } finally {
    btn?.classList.remove("spinning");
  }
};

const VIEW_META = {
  home: { id: "viewHome", title: "", pill: "home", isRoot: true },
  courses: { id: "viewCourses", title: "Paid Classes", pill: "courses", isRoot: false },
  tests: { id: "viewTests", title: "Paid Test Series", pill: "tests", isRoot: false },
  progress: { id: "viewProgress", title: "Progress Report", pill: "", isRoot: false },
  notifications: { id: "viewNotifications", title: "Notifications", pill: "", isRoot: false },
  downloads: { id: "viewDownloads", title: "Offline Downloads", pill: "", isRoot: false },
  profile: { id: "viewProfile", title: "Profile", pill: "profile", isRoot: true },
  utility: { id: "viewUtility", title: "RWA Sky", pill: "", isRoot: false }
};

window.switchSkyView = function(view, subArg = null) {
  if (view === "profile" && !SKY.user) { openLoginFlow(); return; }
  const meta = VIEW_META[view] || VIEW_META.home;
  if (SKY.activeView !== view) {
    SKY.viewStack.push(SKY.activeView);
    if (SKY.viewStack.length > 20) SKY.viewStack.shift();
    try { history.pushState({ skyView: view }, ""); } catch {}
  }
  SKY.activeView = view;

  document.querySelectorAll(".sky-view").forEach(el => el.classList.remove("active"));
  document.getElementById(meta.id)?.classList.add("active");

  const leftBtn = document.getElementById("topMenuOrBackBtn");
  const catWrap = document.getElementById("topCategoryWrap");
  const titleEl = document.getElementById("topScreenTitle");
  if (view === "home") {
    leftBtn.textContent = "☰";
    catWrap.classList.remove("hidden");
    titleEl.classList.add("hidden");
  } else if (view === "profile") {
    leftBtn.textContent = "☰";
    catWrap.classList.add("hidden");
    titleEl.textContent = "Profile";
    titleEl.classList.remove("hidden");
  } else {
    leftBtn.textContent = "←";
    catWrap.classList.add("hidden");
    titleEl.textContent = meta.title;
    titleEl.classList.remove("hidden");
  }

  document.querySelectorAll(".pill-tab").forEach(b => b.classList.toggle("active", b.dataset.bnav === meta.pill));
  window.scrollTo(0, 0);

  if (view === "courses") loadCoursesList(false);
  else if (view === "tests") loadTestsList(subArg || "all", false);
  else if (view === "progress") loadProgressReport();
  else if (view === "notifications") loadNotificationsFeed();
  else if (view === "downloads") { renderActiveDownloadsBar(); renderDownloadsList(); }
  else if (view === "profile") {
    refreshUserUiHeaders();
    syncFullUserProfileFromServerAndSave(true);
    syncWalletAndStatuses();
  }
};

window.handleTopLeftAction = function() {
  if (SKY.activeView === "home" || SKY.activeView === "profile") { toggleSideDrawer(true); return; }
  if (SKY.activeView === "courses" && SKY.courseNav.level !== "list") { coursesGoBack(); return; }
  if (SKY.activeView === "tests" && SKY.testNav.level !== "list") { testsGoBack(); return; }
  const prev = SKY.viewStack.pop() || "home";
  SKY.activeView = prev;
  switchSkyView(prev);
};

window.addEventListener("popstate", () => {
  if (document.getElementById("skyPlayerOverlay")?.classList.contains("show")) { closeSkyPlayer(); return; }
  if (document.getElementById("skyCbtOverlay")?.classList.contains("show")) { exitCbtTest(); return; }
  if (SKY.activeView !== "home") handleTopLeftAction();
});

window.toggleSideDrawer = function(show) { document.getElementById("skyDrawerBackdrop").classList.toggle("show", Boolean(show)); };
window.drawerGo = function(view) { toggleSideDrawer(false); switchSkyView(view); };
window.drawerUtil = function(util) { toggleSideDrawer(false); openUtilityView(util); };
window.onExamCategoryChange = function(val) { SKY.categoryFilter = val || "ALL"; skyToast(`Filter: ${val === "ALL" ? "All Exams" : val}`, "info"); };
window.toggleDarkMode = function() {
  const on = !document.body.classList.contains("dark-mode");
  if (typeof window.selectBgPreset === "function") window.selectBgPreset(on ? "midnight" : "asmani");
  else {
    document.body.classList.toggle("dark-mode", on);
    localStorage.setItem("rwa_sky_dark", on ? "1" : "0");
  }
  toggleSideDrawer(false);
};
if (localStorage.getItem("rwa_sky_dark") === "1") document.body.classList.add("dark-mode");

function _buildAdminSharePayload() {
  const br = (SKY.boot && SKY.boot.branding) || {};
  const sc = br.app_share || {};
  let shareUrl = String(sc.share_url || "").trim();
  if (!shareUrl || !/^https?:\/\//i.test(shareUrl)) {
    shareUrl = `${window.location.origin}${window.location.pathname}?u=${encodeURIComponent(SKY.slug)}`;
  }
  if (sc.include_ref_param && SKY.user && SKY.user.user_id) {
    shareUrl += (shareUrl.includes("?") ? "&" : "?") + `ref=${encodeURIComponent(SKY.user.user_id)}`;
  }
  const shareTitle = String(sc.share_title || br.app_name || "RWA Sky App").trim();
  let msgTpl = String(sc.share_message || "🎓 RWA Sky App download karo! Free & Paid Batches, Mock Tests aur PDF Notes ek jagah: {url}").trim();
  const fullText = msgTpl.includes("{url}") ? msgTpl.replace(/\{url\}/g, shareUrl) : `${msgTpl}\n${shareUrl}`;
  return { title: shareTitle, url: shareUrl, text: fullText };
}

window.shareSkyApp = function() {
  const p = _buildAdminSharePayload();
  const tEl = document.getElementById("shareModalTitle");
  const mEl = document.getElementById("sharePreviewMsg");
  if (tEl) tEl.textContent = `📤 ${p.title}`;
  if (mEl) mEl.textContent = p.text;
  document.getElementById("shareAppModal")?.classList.add("show");
};

window.execDirectShare = async function(channel) {
  const p = _buildAdminSharePayload();
  if (channel === "whatsapp") {
    closeModalById("shareAppModal");
    openExternalSmart(`https://wa.me/?text=${encodeURIComponent(p.text)}`);
    return;
  }
  if (channel === "telegram") {
    closeModalById("shareAppModal");
    openExternalSmart(`https://t.me/share/url?url=${encodeURIComponent(p.url)}&text=${encodeURIComponent(p.text.replace(p.url, "").trim())}`);
    return;
  }
  if (channel === "native") {
    try {
      if (window.AndroidBridge && typeof window.AndroidBridge.shareText === "function") {
        window.AndroidBridge.shareText(p.text);
        closeModalById("shareAppModal");
        return;
      }
      if (navigator.share) {
        await navigator.share({ title: p.title, text: p.text, url: p.url });
        closeModalById("shareAppModal");
        return;
      }
    } catch {}
    // Fallback to copy if system share unavailable
    channel = "copy";
  }
  if (channel === "copy") {
    try {
      await navigator.clipboard.writeText(p.text);
      skyToast("📋 Share link & message copied!", "success");
    } catch {
      const ta = document.createElement("textarea");
      ta.value = p.text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); skyToast("📋 Share link copied!", "success"); } catch {}
      ta.remove();
    }
    closeModalById("shareAppModal");
  }
};

// =========================================================================
// 6. FAST PROGRESSIVE BANNER SLIDESHOW + NEXT-IMAGE PRELOADER
// =========================================================================
const _preloadedBannerImgs = new Set();
function preloadBannerImage(url) {
  if (!url || _preloadedBannerImgs.has(url)) return;
  _preloadedBannerImgs.add(url);
  const im = new Image();
  im.decoding = "async";
  im.src = url;
}

async function loadHomeBanners(forceRefresh = false) {
  if (!forceRefresh) {
    const cached = icacheGet("banners_v3");
    if (Array.isArray(cached) && cached.length > 0) {
      SKY.banners = cached;
      startBannerSlideshow();
      return;
    }
  }

  const slides = [];
  const seenKey = new Set();
  const pushSlide = (sl) => {
    const k = `${sl.action_type}:${sl.action_value || sl.title}`;
    if (!sl.title || seenKey.has(k)) return;
    seenKey.add(k);
    const fastImg = optimizeFastThumbUrl(sl.image_url);
    slides.push({ ...sl, image_url: fastImg });
    if (fastImg && slides.length <= 4) preloadBannerImage(fastImg);
  };

  const commitSlides = () => {
    if (!slides.length) return;
    SKY.banners = slides.slice(0, 12);
    icacheSet("banners_v3", SKY.banners);
    if (!SKY.bannerTimer) startBannerSlideshow();
    else renderActiveBanner();
  };

  // Progressive non-blocking fetches: whichever responds first updates banner immediately!
  const primary = await getPrimaryLiveToken();

  const p1 = skyApi(`/api/v1/sky/${SKY.slug}/banners`).then(r => {
    ((r.ok && r.data.banners) || []).forEach(b => pushSlide(b));
    commitSlides();
  }).catch(() => {});

  const p2 = rwaLiveGet(`/get/test_series?start=0&search=&client_api_url=&exam_id=`, primary.token, primary.userId, { allowProxy: true }).then(r => {
    ((r && r.data) || []).slice(0, 5).forEach(ts => {
      const sid = String(ts.id || ts.series_id || "").trim();
      if (sid) pushSlide({
        banner_id: `ts_${sid}`, badge: "TEST SERIES",
        title: ts.title || ts.name || `Test Series #${sid}`,
        subtitle: "Official Mock Series • Tap to Open",
        image_url: ts.logo || ts.banner || "",
        action_type: "test_series", action_value: sid
      });
    });
    commitSlides();
  }).catch(() => {});

  const p3 = fetchCourseVaultCourses().then(dbCourses => {
    (dbCourses || []).slice(0, 5).forEach(c => {
      const cid = String(c.course_id || c.id || "").trim();
      if (cid) pushSlide({
        banner_id: `crs_${cid}`, badge: c.status === "recorded" ? "RECORDED" : "NEW BATCH",
        title: c.title || c.course_name || `Batch #${cid}`,
        subtitle: "Paid Classes • Tap to Open",
        image_url: c.thumbnail || c.exam_logo || "",
        action_type: "course", action_value: cid
      });
    });
    commitSlides();
  }).catch(() => {});

  const p4 = fetchTestVaultSeries().then(cloudTs => {
    (cloudTs || []).slice(0, 4).forEach(ts => {
      const sid = String(ts.series_id || ts.id || "").trim();
      if (sid) pushSlide({
        banner_id: `ts_${sid}`, badge: "TEST SERIES",
        title: ts.title || ts.name || `Test Series #${sid}`,
        subtitle: "Official Mock Series • Tap to Open",
        image_url: ts.logo || ts.banner || "",
        action_type: "test_series", action_value: sid
      });
    });
    commitSlides();
  }).catch(() => {});

  await Promise.all([p1, p2, p3, p4]);
}

function startBannerSlideshow() {
  if (!SKY.banners.length) return;
  SKY.bannerIdx = 0;
  renderActiveBanner();
  if (SKY.bannerTimer) clearInterval(SKY.bannerTimer);
  if (SKY.banners.length > 1) {
    SKY.bannerTimer = setInterval(() => {
      SKY.bannerIdx = (SKY.bannerIdx + 1) % SKY.banners.length;
      renderActiveBanner();
    }, 3800);
  }
}

window.stepBannerSlide = function(delta, ev) {
  if (ev) ev.stopPropagation();
  if (!SKY.banners.length) return;
  SKY.bannerIdx = (SKY.bannerIdx + delta + SKY.banners.length) % SKY.banners.length;
  renderActiveBanner();
  if (SKY.bannerTimer) clearInterval(SKY.bannerTimer);
  if (SKY.banners.length > 1) {
    SKY.bannerTimer = setInterval(() => {
      SKY.bannerIdx = (SKY.bannerIdx + 1) % SKY.banners.length;
      renderActiveBanner();
    }, 3800);
  }
};

function renderActiveBanner() {
  const b = SKY.banners[SKY.bannerIdx];
  const box = document.getElementById("homeBannerCarousel");
  const dots = document.getElementById("homeBannerDots");
  if (!b || !box) return;

  // Preload next slide image immediately for instant transition
  if (SKY.banners.length > 1) {
    const nxt = SKY.banners[(SKY.bannerIdx + 1) % SKY.banners.length];
    if (nxt && nxt.image_url) preloadBannerImage(nxt.image_url);
  }

  const hasImg = b.image_url && b.image_url.startsWith("http");
  const flashHtml = (b.flash_sale_ends_ts && b.flash_sale_ends_ts > Math.floor(Date.now() / 1000))
    ? `<span class="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-black ml-1">🔥 SALE</span>` : "";
  const arrowsHtml = SKY.banners.length > 1
    ? `<button onclick="stepBannerSlide(-1, event)" class="banner-slide-nav left-2">❮</button>
       <button onclick="stepBannerSlide(1, event)" class="banner-slide-nav right-2">❯</button>` : "";

  box.innerHTML = hasImg
    ? `${arrowsHtml}<img src="${esc(b.image_url)}" loading="eager" decoding="async" class="w-full h-full object-cover" onerror="this.style.display='none'">
       <div class="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/85 via-black/45 to-transparent text-white">
         <span class="px-2 py-0.5 rounded bg-amber-400 text-slate-900 text-[9px] font-black">${esc(b.badge)}</span>${flashHtml}
         <div class="font-black text-sm mt-1 truncate">${esc(b.title)}</div>
         <div class="text-[11px] opacity-85 truncate">${esc(b.subtitle)}</div>
       </div>`
    : `${arrowsHtml}<div class="w-full h-full p-5 flex flex-col justify-center items-center text-center text-white bg-gradient-to-br from-blue-700 via-indigo-700 to-slate-900">
         <div><span class="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-900 text-[10px] font-black">${esc(b.badge)}</span>${flashHtml}</div>
         <div class="text-lg font-black mt-2">${esc(b.title)}</div>
         <div class="text-xs opacity-85 mt-1">${esc(b.subtitle)}</div>
       </div>`;

  dots.innerHTML = SKY.banners.map((_, i) =>
    `<span onclick="event.stopPropagation(); SKY.bannerIdx=${i}; renderActiveBanner();" class="banner-dot ${i === SKY.bannerIdx ? "active" : ""}"></span>`
  ).join("");
}

window.onActiveBannerClick = function() {
  const b = SKY.banners[SKY.bannerIdx];
  if (b) handleDeepLinkAction(b.action_type, b.action_value);
};

function handleDeepLinkAction(actionType, actionVal) {
  const t = String(actionType || "").toLowerCase();
  const v = String(actionVal || "").trim();
  if (t === "course" && v) { switchSkyView("courses"); setTimeout(() => openCourseById(v, false), 350); }
  else if (t === "test_series" && v) { switchSkyView("tests"); setTimeout(() => openTestSeriesById(v, false), 350); }
  else if (t === "test" && v) { switchSkyView("tests"); setTimeout(() => openTestExamById(v), 350); }
  else if (t === "tab" && v) { if (VIEW_META[v]) switchSkyView(v); else openUtilityView(v); }
  else if (t === "url" && v) openExternalSmart(v);
}

// --- END OF PART 1/2 (Paste Part 2/2 directly below this line) ---
// =========================================================================
// PART 2/2 — PASTE DIRECTLY BELOW PART 1/2 IN sky-portal.js
// =========================================================================

// =========================================================================
// 7. PAID CLASSES (INSTANT CACHE + WORKSHEET PDF-ONLY + SILENT FRESH LINKS)
// =========================================================================
function getRecentCoursesMap() {
  try { return JSON.parse(localStorage.getItem(RECENT_COURSES_KEY) || "{}") || {}; } catch { return {}; }
}

function markCourseRecentStudy(courseId) {
  const cid = String(courseId || "").trim();
  if (!cid) return;
  const map = getRecentCoursesMap();
  map[cid] = Date.now();
  // Keep top 40 most recent entries cleanly
  const entries = Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 40);
  try { localStorage.setItem(RECENT_COURSES_KEY, JSON.stringify(Object.fromEntries(entries))); } catch {}
}
window.markCourseRecentStudy = markCourseRecentStudy;

const COURSES_PAGE_SIZE = 25;
let _coursesSearchDebounce = null;
let _coursesFilteredCache = [];
let _coursesRenderedCount = 0;

window.onCoursesSearchInput = function(val) {
  SKY.coursesSearchQuery = String(val || "");
  clearTimeout(_coursesSearchDebounce);
  _coursesSearchDebounce = setTimeout(() => {
    _coursesRenderedCount = 0;
    drawCoursesListHtml(false);
  }, 180);
};

function _buildSingleCourseCardHtml(entry, nowSec) {
  const { c, origIdx: idx, recentTs } = entry;
  const recentPill = recentTs > 0 ? `<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-black">⭐ Recent</span>` : "";
  const shPass = (typeof window.skyHasShortenerPass === "function") ? window.skyHasShortenerPass("course", c.course_id) : null;
  const isEffEnrolled = Boolean(c.is_enrolled || shPass);
  const accessBadge = isEffEnrolled
    ? `<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black">${shPass ? `🔑 24h Pass (${shPass.label})` : "✅ Unlocked"}</span>`
    : (c.access_mode === "shortener"
      ? `<span class="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[10px] font-black">🔑 24h Free Key</span>`
      : (c.access_mode === "demo"
        ? `<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black">🎁 ${c.demo_count} Demo Free • ₹${c.price_inr}</span>`
        : `<span class="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-black">🔒 ₹${c.price_inr}</span>`));
  const expHint = (c.enrollment && c.enrollment.days_left <= 5 && c.enrollment.days_left < 999)
    ? `<div class="text-[10px] font-black text-rose-600 mt-1">⚠️ Expiring in ${c.enrollment.days_left} days!</div>` : "";
  const flashBadge = (c.flash_sale_ends_ts && c.flash_sale_ends_ts > nowSec)
    ? `<span class="px-2 py-0.5 rounded bg-rose-600 text-white text-[9px] font-black">🔥 ${esc(c.flash_sale_label || "SALE")}</span>` : "";

  return `
    <div class="sky-card overflow-hidden">
      ${c.exam_logo ? `<img src="${esc(optimizeFastThumbUrl(c.exam_logo))}" loading="lazy" decoding="async" class="w-full h-40 object-cover" onerror="this.style.display='none'">` : ""}
      <div class="p-3.5 space-y-2">
        <div class="flex items-center justify-between gap-1.5 flex-wrap">
          <span class="px-2 py-0.5 rounded bg-sky-100 text-sky-900 text-[10px] font-black">☁️ Cloud</span>
          ${recentPill}
          ${flashBadge}
          ${accessBadge}
        </div>
        <div class="font-black text-sm leading-snug">${esc(c.course_name)}</div>
        <div class="text-[11px] font-semibold text-slate-500">📂 ${esc(c.category)} ${c.total_videos ? `• 🎬 ${c.total_videos} Classes` : ""}</div>
        ${expHint}
        <div class="flex gap-2 pt-1">
          <button onclick="openCourseByIdx(${idx}, false)" class="rwa-btn-blue flex-1 py-2.5 text-xs">${isEffEnrolled ? "Open Classes →" : (c.access_mode === "shortener" ? "🔑 Generate 24h Key →" : (c.access_mode === "demo" ? `Try ${c.demo_count} Free Demo →` : "🔒 Unlock Batch"))}</button>
          ${(!isEffEnrolled && c.access_mode !== "shortener") ? `<button onclick="openCourseCheckout(${idx})" class="px-3.5 py-2.5 rounded-xl bg-emerald-600 text-white font-black text-xs border-0 cursor-pointer">Enroll</button>` : ""}
        </div>
      </div>
    </div>`;
}

function _renderLoadMoreCoursesFooter() {
  const footer = document.getElementById("coursesLoadMoreWrap");
  if (!footer) return;
  const total = _coursesFilteredCache.length;
  const shown = _coursesRenderedCount;
  const remaining = Math.max(0, total - shown);
  if (remaining <= 0) {
    footer.innerHTML = total > COURSES_PAGE_SIZE
      ? `<div class="text-center py-2 text-[11px] font-extrabold text-slate-500">✅ Sabhi ${total} courses load ho chuke hain</div>`
      : "";
    return;
  }
  const nextBatch = Math.min(COURSES_PAGE_SIZE, remaining);
  footer.innerHTML = `
    <div class="pt-1 pb-2 space-y-1.5 text-center">
      <div class="text-[11px] font-extrabold text-slate-500">Showing ${shown} of ${total} Courses (${remaining} aur baki)</div>
      <button type="button" onclick="loadMoreCoursesBatch()" class="rwa-btn-blue py-3 text-sm">
        ➕ More Courses (+${nextBatch})
      </button>
    </div>`;
}

window.loadMoreCoursesBatch = function() {
  const grid = document.getElementById("coursesCardsChunkBox");
  if (!grid) return;
  const start = _coursesRenderedCount;
  const end = Math.min(_coursesFilteredCache.length, start + COURSES_PAGE_SIZE);
  if (start >= end) return;
  const nowSec = Math.floor(Date.now() / 1000);
  let chunkHtml = "";
  for (let i = start; i < end; i++) {
    chunkHtml += _buildSingleCourseCardHtml(_coursesFilteredCache[i], nowSec);
  }
  // Append ONLY the next 25 cards (zero re-render of existing cards -> 0 lag, 0 ANR!)
  grid.insertAdjacentHTML("beforeend", chunkHtml);
  _coursesRenderedCount = end;
  _renderLoadMoreCoursesFooter();
};

function drawCoursesListHtml(userTokenExpired = false) {
  const comboStrip = document.getElementById("coursesComboStrip");
  if (SKY.combosCache.length) {
    comboStrip.classList.remove("hidden");
    comboStrip.innerHTML = SKY.combosCache.map((cb, idx) => `
      <div class="sky-card p-3.5 bg-gradient-to-r from-indigo-600 to-blue-600 text-white flex items-center justify-between gap-2">
        <div class="min-w-0">
          <span class="px-2 py-0.5 rounded bg-amber-400 text-slate-900 text-[9px] font-black">COMBO OFFER</span>
          <div class="font-black text-sm mt-1 truncate">${esc(cb.title)}</div>
          <div class="text-[11px] opacity-85">${esc(cb.subtitle)} • ₹${cb.price_inr} ${cb.mrp_inr ? `<s class="opacity-60">₹${cb.mrp_inr}</s>` : ""}</div>
        </div>
        <button onclick="openComboCheckout(${idx})" class="px-3 py-2 rounded-xl bg-white text-indigo-700 font-black text-xs border-0 cursor-pointer shrink-0">Buy Combo</button>
      </div>`).join("");
  } else comboStrip.classList.add("hidden");

  const reloginBanner = userTokenExpired ? `
    <div class="sky-card p-3.5 bg-amber-50 border border-amber-300 flex items-center justify-between gap-2.5">
      <div class="min-w-0">
        <div class="font-black text-xs text-amber-900">🔑 Session Expired</div>
        <div class="text-[11px] text-amber-800 mt-0.5">Apne account batches sync karne ke liye dobara login karein.</div>
      </div>
      <button onclick="openLoginFlow()" class="px-3 py-2 rounded-xl bg-amber-600 text-white font-black text-xs border-0 cursor-pointer shrink-0">Re-Login</button>
    </div>` : "";

  const body = document.getElementById("coursesListBody");
  const countBadge = document.getElementById("coursesTotalCountBadge");
  const totalAll = SKY.coursesCache.length;
  if (countBadge) countBadge.textContent = `📚 ${totalAll} Courses`;

  if (!totalAll) {
    _coursesFilteredCache = [];
    _coursesRenderedCount = 0;
    body.innerHTML = reloginBanner + `<div class="sky-card p-8 text-center text-xs font-bold text-slate-500">Abhi koi Paid Course uplabdh nahi hai. Upar 🔄 Refresh try karein.</div>`;
    return;
  }

  // Sort: Recently searched / studied courses ALWAYS appear at the VERY TOP!
  const recentMap = getRecentCoursesMap();
  const q = String(SKY.coursesSearchQuery || "").trim().toLowerCase();
  const indexed = SKY.coursesCache.map((c, origIdx) => ({
    c, origIdx, recentTs: Number(recentMap[String(c.course_id)] || 0)
  }));

  const filtered = q
    ? indexed.filter(({ c }) => `${c.course_name} ${c.category} ${c.server_name || ""} ${c.course_id}`.toLowerCase().includes(q))
    : indexed;

  filtered.sort((a, b) => {
    if (b.recentTs !== a.recentTs) return b.recentTs - a.recentTs;
    if (Boolean(b.c.pinned) !== Boolean(a.c.pinned)) return b.c.pinned ? 1 : -1;
    return a.origIdx - b.origIdx;
  });

  if (countBadge && q) countBadge.textContent = `📚 ${filtered.length}/${totalAll}`;

  if (!filtered.length) {
    _coursesFilteredCache = [];
    _coursesRenderedCount = 0;
    body.innerHTML = reloginBanner + `<div class="sky-card p-8 text-center text-xs font-bold text-slate-500">🔍 "${esc(q)}" ke liye koi course nahi mila.</div>`;
    return;
  }

  _coursesFilteredCache = filtered;
  const initialEnd = Math.min(filtered.length, COURSES_PAGE_SIZE);
  const nowSec = Math.floor(Date.now() / 1000);
  let firstChunkHtml = "";
  for (let i = 0; i < initialEnd; i++) {
    firstChunkHtml += _buildSingleCourseCardHtml(filtered[i], nowSec);
  }
  _coursesRenderedCount = initialEnd;

  body.innerHTML = `${reloginBanner}<div id="coursesCardsChunkBox" class="space-y-3">${firstChunkHtml}</div><div id="coursesLoadMoreWrap"></div>`;
  _renderLoadMoreCoursesFooter();
}

window.loadCoursesList = async function(forceRefresh = false) {
  SKY.courseNav = { level: "list", course: null, tree: null, subjects: [], topics: [], subjectId: "", topicId: "", lectures: [], statusFilter: "all" };
  document.getElementById("coursesCrumb").textContent = "Cloud";
  document.getElementById("coursesHeading").textContent = "Paid Classes";
  document.getElementById("coursesBackBtn").classList.add("hidden");
  document.getElementById("lectureStatusFilters").classList.add("hidden");

  document.getElementById("coursesSearchBarWrap")?.classList.remove("hidden");
  if (!forceRefresh) {
    if (SKY.memCache.coursesLoaded && SKY.coursesCache.length > 0) {
      drawCoursesListHtml(false);
      return;
    }
    const encCached = typeof window.rwaEncIdbGet === "function" ? await window.rwaEncIdbGet("courses_list_v10") : null;
    const diskCached = encCached || icacheGet("courses_full_db_v5");
    if (diskCached && Array.isArray(diskCached.courses) && diskCached.courses.length > 0) {
      SKY.coursesCache = diskCached.courses;
      SKY.combosCache = diskCached.combos || [];
      SKY.memCache.coursesLoaded = true;
      drawCoursesListHtml(false);
      // Silently verify Delta Version in background (0 KB if unchanged!)
      runSmartDeltaSyncCheck(true);
      return;
    }
  }

  document.getElementById("coursesListBody").innerHTML = renderSkyLoader(
    "Server se connect ho raha hai...",
    "DB mein saved courses load ho rahe hain"
  );

  const uid = SKY.user ? SKY.user.user_id : "";
  const tok = (SKY.user && SKY.user.token && !isJwtExpired(SKY.user.token)) ? SKY.user.token : "";

  // STRICTLY show ONLY courses saved in MongoDB (https://rwacourse.onrender.com/api/mini/courses)
  // skyApi is read ONLY for existing access_rules / enrollments / combos (never mixes non-DB courses)
  const [dbCourses, skyMetaRes] = await Promise.all([
    fetchCourseVaultCourses(),
    skyApi(`/api/v1/sky/${SKY.slug}/paid-courses?user_id=${encodeURIComponent(uid)}&device_id=${encodeURIComponent(getDeviceId())}&token=${encodeURIComponent(tok)}`).catch(() => ({ ok: false, data: {} }))
  ]);

  const rulesMap = (skyMetaRes.ok && skyMetaRes.data && skyMetaRes.data.access_rules) || {};
  const enrolledMap = (skyMetaRes.ok && skyMetaRes.data && skyMetaRes.data.enrollments) || {};

  SKY.coursesCache = (dbCourses || []).filter(c => {
    const cid = String(c.course_id || c.id || "").trim();
    const rule = rulesMap[cid] || {};
    return !Boolean(rule.hidden);
  }).map(c => {
    const cid = String(c.course_id || c.id || "").trim();
    const slug = String(c.server_slug || "rwa_main").trim();
    const st = c.stats || {};
    const rule = rulesMap[cid] || {};
    const enr = enrolledMap[cid] || null;
    const mode = String(rule.access_mode || "free").toLowerCase();
    return {
      course_id: cid,
      server_slug: slug,
      server_name: c.server_name || slug,
      course_name: c.title || c.course_name || `Batch #${cid}`,
      category: c.category || "Paid Batch",
      exam_logo: optimizeFastThumbUrl(c.thumbnail || ""),
      batch_status: c.status || "live",
      pinned: Boolean(c.pinned),
      access_tier: c.access_tier || "free",
      playback_mode: "hls_live",
      price_inr: Number(rule.price_inr !== undefined ? rule.price_inr : 0),
      mrp_inr: Number(rule.mrp_inr || 0),
      validity_days: Number(rule.validity_days || 365),
      access_mode: mode,
      demo_count: Number(rule.demo_count || 5),
      demo_scope: String(rule.demo_scope || "all_subjects"),
      demo_subject_ids: Array.isArray(rule.demo_subject_ids) ? rule.demo_subject_ids.map(String) : [],
      demo_subject_counts: (rule.demo_subject_counts && typeof rule.demo_subject_counts === "object") ? rule.demo_subject_counts : {},
      flash_sale_ends_ts: Number(rule.flash_sale_ends_ts || 0),
      flash_sale_label: String(rule.flash_sale_label || ""),
      is_enrolled: Boolean(enr) || mode === "free",
      user_owned_live: false,
      enrollment: enr,
      total_videos: Number(st.videos || 0),
      total_pdfs: Number(st.pdfs || 0),
      total_timing: st.total_timing || "",
      source: "db_vault"
    };
  });

  SKY.combosCache = (skyMetaRes.ok && skyMetaRes.data && skyMetaRes.data.combos) || [];
  SKY.memCache.coursesLoaded = true;
  if (SKY.coursesCache.length) {
    const pack = { courses: SKY.coursesCache, combos: SKY.combosCache };
    if (typeof window.rwaEncIdbSet === "function") await window.rwaEncIdbSet("courses_list_v10", pack);
    else icacheSet("courses_full_db_v5", pack);
  }

  drawCoursesListHtml(false);
};

window.openComboCheckout = function(idx) {
  const cb = SKY.combosCache[idx];
  if (cb) openUnlockModal({ item_id: cb.combo_id, item_type: "combo", item_title: cb.title, price_inr: cb.price_inr });
};
window.openCourseCheckout = function(idx) {
  const c = SKY.coursesCache[idx];
  if (c) openUnlockModal({ item_id: c.course_id, item_type: "course", item_title: c.course_name, price_inr: c.price_inr || 499 });
};
window.openCourseById = async function(cid, forceRefresh = false) {
  if (!SKY.coursesCache.length) await loadCoursesList(false);
  const idx = SKY.coursesCache.findIndex(x => String(x.course_id) === String(cid));
  if (idx >= 0) openCourseByIdx(idx, forceRefresh);
};

window.openCourseByIdx = async function(idx, forceRefresh = false) {
  const c = SKY.coursesCache[idx];
  if (!c) return;
  const _shPass = (typeof window.skyHasShortenerPass === "function") ? window.skyHasShortenerPass("course", c.course_id) : null;
  if (!c.is_enrolled && !_shPass && c.access_mode === "shortener" && typeof window.openSkyShortenerModal === "function") {
    window.openSkyShortenerModal({ item_type: "course", item_id: c.course_id, item_title: c.course_name });
    return;
  }
  if (!c.is_enrolled && !_shPass && c.access_mode === "paid") { openCourseCheckout(idx); return; }
  if (typeof window.skySetLiveAction === "function") window.skySetLiveAction("courses", `Course: ${c.course_name}`, String(c.course_id));
  if (typeof window.skyLogActivity === "function") window.skyLogActivity("course_open", `Opened Course: ${c.course_name}`, `Batch #${c.course_id}`);

  // Auto-Top Priority: User searched or opened this course -> floats to #1!
  markCourseRecentStudy(c.course_id);
  if (SKY.user && SKY.user.user_id) {
    skyApi(`/api/v1/sky/${SKY.slug}/progress`, "POST", {
      user_id: SKY.user.user_id, kind: "course_open",
      course_id: String(c.course_id), course_name: c.course_name || "",
      total_videos: Number(c.total_videos || 0)
    }).catch(() => {});
  }

  SKY.courseNav.course = c;
  SKY.courseNav.level = "subjects";
  document.getElementById("coursesSearchBarWrap")?.classList.add("hidden");
  document.getElementById("coursesCrumb").textContent = `Batch #${c.course_id}`;
  document.getElementById("coursesHeading").textContent = c.course_name;
  document.getElementById("coursesBackBtn").classList.remove("hidden");
  document.getElementById("coursesComboStrip").classList.add("hidden");

  const cid = String(c.course_id);
  const slug = String(c.server_slug || "rwa_main");
  const cacheKey = `${slug}_${cid}`;

  if (!forceRefresh) {
    const memC = SKY.memCache.subjectsByCourse[cacheKey];
    const idbC = !memC && typeof window.rwaEncIdbGet === "function" ? await window.rwaEncIdbGet(`tree_${cacheKey}`) : null;
    const cached = memC || idbC || icacheGet(`sub_${cacheKey}`);
    if (cached && cached.subjects && cached.subjects.length) {
      SKY.memCache.subjectsByCourse[cacheKey] = cached;
      SKY.courseNav.tree = cached.tree || null;
      renderCourseSubjects(cached.subjects);
      return;
    }
  }

  document.getElementById("coursesListBody").innerHTML = renderSkyLoader(
    "Server se connect ho raha hai...",
    "Subjects & Classes load ho rahe hain"
  );

  const res = await fetchDbCourseFullTree(slug, cid);
  if (res.vipLocked) {
    loadCoursesList(false);
    return;
  }
  const dbCourse = res.course;
  if (!dbCourse || !Array.isArray(dbCourse.subjects)) {
    document.getElementById("coursesListBody").innerHTML = `<div class="sky-card p-8 text-center text-xs font-bold text-slate-500">Is course ka data abhi DB mein available nahi hai.</div>`;
    return;
  }

  const mappedSubs = dbCourse.subjects.map(s => ({
    subject_id: String(s.id || ""),
    subject_name: s.title || `Subject #${s.id}`,
    subject_logo: optimizeFastThumbUrl(s.thumbnail || ""),
    chapters: Array.isArray(s.chapters) ? s.chapters : [],
    video_count: Number(s.video_count || 0),
    pdf_count: Number(s.pdf_count || 0)
  }));

  let treeTotalV = 0;
  mappedSubs.forEach(s => {
    const chCnt = (s.chapters || []).reduce((acc, ch) => {
      const ls = Array.isArray(ch.lessons) ? ch.lessons : [];
      const vids = ls.filter(l => Boolean(l && (l.video_url || l.play_url))).length;
      return acc + (vids > 0 ? vids : ls.length);
    }, 0);
    treeTotalV += Math.max(Number(s.video_count || 0), chCnt);
  });
  if (treeTotalV > 0) {
    c.total_videos = treeTotalV;
    try { localStorage.setItem(`rwa_sky_ctot_${cid}`, String(treeTotalV)); } catch {}
  }

  SKY.courseNav.tree = dbCourse;
  const pack = { subjects: mappedSubs, tree: dbCourse };
  SKY.memCache.subjectsByCourse[cacheKey] = pack;
  if (typeof window.rwaEncIdbSet === "function") await window.rwaEncIdbSet(`tree_${cacheKey}`, pack);
  else icacheSet(`sub_${cacheKey}`, pack);
  renderCourseSubjects(mappedSubs);
};

function _evaluateLectureDemoAccess(course, subjectId, topicId, idxInTopic) {
  const c = course || {};
  if (c.is_enrolled || c.access_mode === "free") return { locked: false, isDemoFree: false };
  if (c.access_mode === "paid") return { locked: true, isDemoFree: false };

  // Demo Mode: Supports 3 Granular Scopes set from Admin Panel!
  const scope = String(c.demo_scope || "all_subjects");
  const defaultLimit = Math.max(1, Number(c.demo_count || 5));
  const sid = String(subjectId || SKY.courseNav.subjectId || "");
  const tid = String(topicId || SKY.courseNav.topicId || "");
  const subjects = SKY.courseNav.subjects || [];

  // Helper: 0-based index of this lecture across ALL topics of the current subject
  const getIndexWithinSubject = () => {
    const sub = subjects.find(s => String(s.subject_id) === sid);
    if (!sub || !Array.isArray(sub.chapters)) return idxInTopic;
    let offset = 0;
    for (const ch of sub.chapters) {
      if (String(ch.id) === tid) return offset + idxInTopic;
      offset += Array.isArray(ch.lessons) ? ch.lessons.length : 0;
    }
    return idxInTopic;
  };

  // Helper: 0-based global index across the whole course
  const getGlobalIndexInCourse = () => {
    let offset = 0;
    for (const sub of subjects) {
      const chs = Array.isArray(sub.chapters) ? sub.chapters : [];
      if (String(sub.subject_id) === sid) {
        for (const ch of chs) {
          if (String(ch.id) === tid) return offset + idxInTopic;
          offset += Array.isArray(ch.lessons) ? ch.lessons.length : 0;
        }
        return offset + idxInTopic;
      }
      for (const ch of chs) offset += Array.isArray(ch.lessons) ? ch.lessons.length : 0;
    }
    return idxInTopic;
  };

  if (scope === "specific_subjects") {
    const allowedIds = Array.isArray(c.demo_subject_ids) ? c.demo_subject_ids.map(String) : [];
    if (!allowedIds.includes(sid)) return { locked: true, isDemoFree: false };
    const customMap = c.demo_subject_counts || {};
    const subLimit = (customMap[sid] !== undefined && Number(customMap[sid]) >= 0) ? Number(customMap[sid]) : defaultLimit;
    const subIdx = getIndexWithinSubject();
    return { locked: subIdx >= subLimit, isDemoFree: subIdx < subLimit };
  }

  if (scope === "per_subject") {
    const customMap = c.demo_subject_counts || {};
    const subLimit = (customMap[sid] !== undefined && Number(customMap[sid]) > 0) ? Number(customMap[sid]) : defaultLimit;
    const subIdx = getIndexWithinSubject();
    return { locked: subIdx >= subLimit, isDemoFree: subIdx < subLimit };
  }

  // Default: "all_subjects" -> First N classes overall across the course
  const globalIdx = getGlobalIndexInCourse();
  return { locked: globalIdx >= defaultLimit, isDemoFree: globalIdx < defaultLimit };
}

function renderCourseSubjects(subjects) {
  SKY.courseNav.level = "subjects";
  SKY.courseNav.subjects = subjects || [];
  document.getElementById("lectureStatusFilters").classList.add("hidden");
  if (!SKY.courseNav.subjects.length) {
    document.getElementById("coursesListBody").innerHTML = `<div class="sky-card p-8 text-center text-xs font-bold text-slate-500">Is batch mein abhi koi subject saved nahi hai.</div>`;
    return;
  }
  const c = SKY.courseNav.course || {};
  const isDemoMode = !c.is_enrolled && c.access_mode === "demo";
  const scope = String(c.demo_scope || "all_subjects");
  const allowedIds = Array.isArray(c.demo_subject_ids) ? c.demo_subject_ids.map(String) : [];
  const customMap = c.demo_subject_counts || {};

  document.getElementById("coursesListBody").innerHTML = SKY.courseNav.subjects.map((s, idx) => {
    let subBadge = "";
    if (isDemoMode) {
      const sid = String(s.subject_id);
      if (scope === "specific_subjects") {
        if (allowedIds.includes(sid)) {
          const cnt = customMap[sid] !== undefined ? Number(customMap[sid]) : Number(c.demo_count || 5);
          subBadge = `<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[9.5px] font-black">🎁 ${cnt} Free Demo</span>`;
        } else {
          subBadge = `<span class="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[9.5px] font-black">🔒 Locked</span>`;
        }
      } else if (scope === "per_subject") {
        const cnt = customMap[sid] ? Number(customMap[sid]) : Number(c.demo_count || 5);
        subBadge = `<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[9.5px] font-black">🎁 ${cnt} Free</span>`;
      }
    }
    return `
    <div onclick="openCourseSubjectByIdx(${idx}, false)" class="sky-card p-3.5 flex items-center justify-between gap-3 cursor-pointer">
      <div class="flex items-center gap-3 min-w-0">
        ${s.subject_logo ? `<img src="${esc(optimizeFastThumbUrl(s.subject_logo))}" loading="lazy" class="w-11 h-11 rounded-xl object-cover shrink-0" onerror="this.style.display='none'">` : `<div class="w-11 h-11 rounded-xl bg-blue-100 text-blue-700 font-black flex items-center justify-center shrink-0">📘</div>`}
        <div class="min-w-0">
          <div class="flex items-center gap-1.5 flex-wrap">
            <div class="font-black text-sm truncate">${esc(s.subject_name)}</div>
            ${subBadge}
          </div>
          <div class="text-[11px] text-blue-600 font-bold">📂 ${(s.chapters || []).length} Topics • 🎬 ${s.video_count || 0} Vid • 📄 ${s.pdf_count || 0} PDF</div>
        </div>
      </div>
      <span class="text-slate-400 font-black">❯</span>
    </div>`;
  }).join("");
}

function renderCourseTopicsList(topics) {
  SKY.courseNav.level = "topics";
  SKY.courseNav.topics = topics;
  document.getElementById("lectureStatusFilters").classList.add("hidden");
  if (!topics.length) {
    document.getElementById("coursesListBody").innerHTML = `<div class="sky-card p-8 text-center text-xs font-bold text-slate-500">Is subject mein abhi koi topic saved nahi hai.</div>`;
    return;
  }
  document.getElementById("coursesListBody").innerHTML = topics.map((t, tidx) => `
    <div onclick="openCourseTopicByIdx(${tidx}, false)" class="sky-card p-3.5 flex items-center justify-between gap-3 cursor-pointer">
      <div class="min-w-0">
        <div class="font-black text-sm truncate">📁 ${esc(t.topic_name)}</div>
        <div class="text-[10px] text-slate-500 font-semibold mt-0.5">${(t.lessons || []).length} Classes / PDFs</div>
      </div>
      <span class="text-blue-600 font-black text-xs shrink-0">Classes →</span>
    </div>`).join("");
}

window.openCourseSubjectByIdx = async function(idx, forceRefresh = false) {
  const s = SKY.courseNav.subjects[idx];
  if (!s) return;
  SKY.courseNav.subjectId = s.subject_id;
  document.getElementById("coursesHeading").textContent = s.subject_name;

  const topics = (s.chapters || []).map(ch => ({
    topic_id: String(ch.id || ""),
    subject_id: String(s.subject_id),
    topic_name: ch.title || `Topic #${ch.id}`,
    lessons: Array.isArray(ch.lessons) ? ch.lessons : []
  }));
  renderCourseTopicsList(topics);
};

window.openCourseTopicByIdx = async function(tidx, forceRefresh = false) {
  const t = SKY.courseNav.topics[tidx];
  if (!t) return;
  SKY.courseNav.topicId = t.topic_id;
  document.getElementById("coursesHeading").textContent = t.topic_name;

  const mappedLectures = (t.lessons || []).map((l, i) => {
    const rawPdfs = Array.isArray(l.pdfs) ? l.pdfs : [];
    const pdfUrls = rawPdfs
      .map(p => (typeof p === "string" ? p.trim() : String((p && p.url) || "").trim()))
      .filter(Boolean);
    // Prefer raw video_url first so sky-player streams via fast Cloudflare Edge (not slow hls.php!)
    const playUrl = String(l.video_url || l.play_url || "").trim();
    const ytMatch = playUrl.match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([A-Za-z0-9_-]{11})/);
    const ytId = ytMatch ? ytMatch[1] : "";
    const durMin = Number(l.duration || 0) > 0 ? `${Math.round(Number(l.duration) / 60)} min` : "";
    return {
      lecture_id: String(l.id || i),
      seq_code: String(i + 1).padStart(3, "0"),
      title: l.title || `Class #${i + 1}`,
      date_and_time: durMin,
      thumbnail: optimizeFastThumbUrl(l.thumbnail || ""),
      yt_video_id: ytId,
      playback_mode: ytId ? "vault_first" : "hls_live",
      has_video: Boolean(playUrl),
      stream_type: ytId ? "youtube" : "hls",
      stream_source: ytId || playUrl,
      qualities: {},
      pdf1_url: pdfUrls[0] || "",
      pdf2_url: pdfUrls[1] || "",
      all_pdfs: pdfUrls,
      _fromDbVault: true
    };
  });

  renderCourseLectures(mappedLectures);
};

function statusLabelBadge(st) {
  if (st === "completed") return { cls: "st-done", txt: "✅ Completed" };
  if (st === "revision") return { cls: "st-rev", txt: "🔁 Revision" };
  return { cls: "st-not", txt: "⭕ Not Complete" };
}

function renderCourseLectures(lectures) {
  SKY.courseNav.level = "lectures";
  SKY.courseNav.lectures = lectures || [];
  document.getElementById("lectureStatusFilters").classList.remove("hidden");

  const c = SKY.courseNav.course || {};
  const demoLimit = Number(c.demo_count || 5);
  const f = SKY.courseNav.statusFilter || "all";

  const filtered = SKY.courseNav.lectures.filter((l, i) => {
    const st = SKY.lectureStatuses[l.lecture_id] || "not_complete";
    l._origIdx = i;
    return f === "all" || st === f;
  });

  const body = document.getElementById("coursesListBody");
  if (!filtered.length) {
    body.innerHTML = `<div class="sky-card p-8 text-center text-xs font-bold text-slate-500">Is folder mein koi class ya PDF nahi mili.</div>`;
    return;
  }

  body.innerHTML = filtered.map(l => {
    const idx = l._origIdx;
    const _demoEval = _evaluateLectureDemoAccess(c, SKY.courseNav.subjectId, SKY.courseNav.topicId, idx);
    const locked = _demoEval.locked;
    const isDemoFree = _demoEval.isDemoFree;
    const st = SKY.lectureStatuses[l.lecture_id] || "not_complete";
    const badge = statusLabelBadge(st);

    const hasVid = l.has_video !== undefined ? Boolean(l.has_video) : detectLectureHasVideo(l, l.qualities, l.yt_video_id, l.stream_source);
    const hasPdf1 = Boolean(l.pdf1_url);
    const hasPdf2 = Boolean(l.pdf2_url);
    const isPdfOnly = !hasVid && (hasPdf1 || hasPdf2);

    let actionBtns = "";
    if (locked) {
      actionBtns = `<button onclick="openCourseUnlockFromNav()" class="w-full py-2 rounded-xl bg-rose-600 text-white font-black text-xs border-0 cursor-pointer">🔒 Unlock Full Course (₹${c.price_inr || 499})</button>`;
    } else if (isPdfOnly) {
      actionBtns = `
        ${hasPdf1 ? `<button onclick="openLecturePdfByIdx(${idx}, 1)" class="rwa-btn-blue flex-1 py-2 text-xs">📄 View PDF</button>` : ""}
        ${hasPdf2 ? `<button onclick="openLecturePdfByIdx(${idx}, 2)" class="px-3.5 py-2 rounded-xl bg-pink-600 text-white font-black text-xs border-0 cursor-pointer">📄 PDF 2</button>` : ""}`;
    } else {
      actionBtns = `
        <button onclick="playLectureByIdx(${idx})" class="rwa-btn-blue flex-1 py-2 text-xs">▶ Watch Video</button>
        ${hasPdf1 ? `<button onclick="openLecturePdfByIdx(${idx}, 1)" class="px-3 py-2 rounded-xl bg-orange-500 text-white font-black text-xs border-0 cursor-pointer">📄 PDF</button>` : ""}
        ${hasPdf2 ? `<button onclick="openLecturePdfByIdx(${idx}, 2)" class="px-3 py-2 rounded-xl bg-pink-600 text-white font-black text-xs border-0 cursor-pointer">📄 2</button>` : ""}`;
    }

    return `
      <div class="sky-card p-3.5 space-y-2.5 ${locked ? "opacity-80" : ""}">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-1.5 flex-wrap mb-1">
              <span class="px-2 py-0.5 rounded bg-blue-100 text-blue-800 text-[10px] font-black">#${esc(l.seq_code || idx + 1)}</span>
              ${isPdfOnly ? `<span class="px-2 py-0.5 rounded bg-orange-100 text-orange-800 text-[10px] font-black">📄 PDF</span>` : ""}
              ${isDemoFree ? `<span class="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-black">FREE DEMO</span>` : ""}
              ${locked ? `<span class="px-2 py-0.5 rounded bg-rose-100 text-rose-800 text-[10px] font-black">🔒 LOCKED</span>` : ""}
            </div>
            <div class="font-black text-sm leading-snug">${esc(l.title)}</div>
            ${l.date_and_time ? `<div class="text-[10px] text-slate-500 font-semibold mt-0.5">🕒 ${esc(l.date_and_time)}</div>` : ""}
          </div>
          <button onclick="cycleLectureStatusCardByIdx(${idx})" class="status-pill-btn ${badge.cls} shrink-0">${badge.txt}</button>
        </div>

        <div class="flex gap-2 pt-1 border-t border-slate-100">${actionBtns}</div>
      </div>`;
  }).join("");
}

window.openCourseUnlockFromNav = function() {
  const c = SKY.courseNav.course;
  if (c) openUnlockModal({ item_id: c.course_id, item_type: "course", item_title: c.course_name, price_inr: c.price_inr || 499 });
};

/**
 * Silent Fresh Link Fetcher (Zero annoying toast popups!)
 * Always fetches fresh signed video/PDF URLs silently on click so links never expire.
 */
async function fetchFreshLectureMediaLinks(lec, course) {
  if (!lec || !lec.lecture_id || lec._fromDbVault) return lec;
  const cid = course && course.course_id;
  const [cvLec, liveDetails] = await Promise.all([
    (typeof fetchCourseVaultSingleLecture === "function" ? fetchCourseVaultSingleLecture(lec.lecture_id) : Promise.resolve(null)),
    (async () => {
      if (!cid) return null;
      const videoEp = `/get/fetchVideoDetailsById?course_id=${encodeURIComponent(cid)}&video_id=${encodeURIComponent(lec.lecture_id)}&ytflag=0&folder_wise_course=0&lc_app_api_url=`;
      const bound = getCourseBoundToken(cid);
      const tryList = [];
      if (bound && bound.token) tryList.push(bound);
      (await getAllTokensForCourses(false)).forEach(t => { if (!bound || t.token !== bound.token) tryList.push(t); });
      for (const tk of tryList) {
        const j = await rwaLiveGet(videoEp, tk.token, tk.userId, { allowProxy: true });
        if (j && j.data && typeof j.data === "object") {
          SKY.courseTokenMap[String(cid)] = tk;
          return j.data;
        }
      }
      return null;
    })()
  ]);

  if (cvLec) {
    if (cvLec.yt_video_id) lec.yt_video_id = cvLec.yt_video_id;
    if (cvLec.playback_mode) lec.playback_mode = cvLec.playback_mode;
    if (cvLec.drive_pdf1_url) lec.pdf1_url = cvLec.drive_pdf1_url;
    if (cvLec.drive_pdf2_url) lec.pdf2_url = cvLec.drive_pdf2_url;
  }

  if (liveDetails) {
    const fMap = extractQualitiesFromItem(liveDetails);
    if (Object.keys(fMap).length) {
      lec.qualities = { ...(lec.qualities || {}), ...fMap };
      lec.stream_source = lec.qualities["720p"] || lec.qualities["480p"] || Object.values(lec.qualities)[0];
    }
    const freshPdfs = extractLecturePdfs(liveDetails, cvLec || {});
    if (freshPdfs.pdf1) lec.pdf1_url = freshPdfs.pdf1;
    if (freshPdfs.pdf2) lec.pdf2_url = freshPdfs.pdf2;
  }
  return lec;
}

window.openLecturePdfByIdx = async function(idx, num) {
  const l = SKY.courseNav.lectures[idx];
  if (!l) return;
  const ev = _evaluateLectureDemoAccess(SKY.courseNav.course, SKY.courseNav.subjectId, SKY.courseNav.topicId, idx);
  if (ev.locked) { openCourseUnlockFromNav(); return; }
  const title = `${l.title}${num === 2 ? " (PDF 2)" : ""}`;
  // Open viewer immediately with clean loading state, silently fetch fresh PDF link
  openFullscreenPdfLoading(title);
  await fetchFreshLectureMediaLinks(l, SKY.courseNav.course);
  const u = num === 2 ? l.pdf2_url : l.pdf1_url;
  if (u) openFullscreenPdf(u, title, false);
  else {
    closeFullscreenPdf();
    skyToast("⚠️ Is class ka PDF abhi uplabdh nahi hai.", "warning");
  }
};

window.filterLecturesByStatus = function(status, btn) {
  SKY.courseNav.statusFilter = status;
  document.querySelectorAll("#lectureStatusFilters button").forEach(b => b.className = "status-pill-btn st-not");
  if (btn) btn.className = "status-pill-btn st-done";
  renderCourseLectures(SKY.courseNav.lectures);
};

window.coursesGoBack = function() {
  if (SKY.courseNav.level === "lectures" && SKY.courseNav.topics.length) {
    const sIdx = SKY.courseNav.subjects.findIndex(s => String(s.subject_id) === String(SKY.courseNav.subjectId));
    if (sIdx >= 0) openCourseSubjectByIdx(sIdx, false);
    else renderCourseSubjects(SKY.courseNav.subjects);
  } else if (SKY.courseNav.level !== "list" && SKY.courseNav.level !== "subjects" && SKY.courseNav.subjects.length) {
    renderCourseSubjects(SKY.courseNav.subjects);
  } else {
    loadCoursesList(false);
  }
};

function loadLocalLecCourseMap() {
  const uid = _getUserScopeId();
  if (!uid || uid === "guest") return {};
  try { return JSON.parse(localStorage.getItem(`rwa_sky_lec_cmap_v1_${uid}`) || "{}") || {}; }
  catch { return {}; }
}

function saveLocalLecCourseMap(mapObj) {
  const uid = _getUserScopeId();
  if (!uid || uid === "guest") return;
  try { localStorage.setItem(`rwa_sky_lec_cmap_v1_${uid}`, JSON.stringify(mapObj || {})); } catch {}
}

async function setLecture3State(lecId, title, nextStatus, courseObj = null) {
  const lid = String(lecId || "").trim();
  if (!lid) return;
  SKY.lectureStatuses[lid] = nextStatus;
  saveLocalLectureStatuses();
  const c = courseObj || SKY.courseNav.course || SKY.player.course || {};
  const cid = String(c.course_id || "").trim();
  if (cid && cid !== "general") {
    const cmap = loadLocalLecCourseMap();
    cmap[lid] = { course_id: cid, course_name: c.course_name || "", status: nextStatus };
    saveLocalLecCourseMap(cmap);
  }
  if (SKY.user && SKY.user.user_id) {
    const cachedTot = Number(localStorage.getItem(`rwa_sky_ctot_${cid}`) || 0);
    const payload = {
      user_id: SKY.user.user_id, lecture_id: lid, course_id: cid || "general",
      course_name: c.course_name || "", total_videos: Math.max(Number(c.total_videos || 0), cachedTot),
      title: title || "", status: nextStatus
    };
    const res = await skyApi(`/api/v1/sky/${SKY.slug}/lecture-status`, "POST", payload).catch(() => ({ ok: false }));
    if (!res || !res.ok) {
      const qKey = `rwa_sky_pending_lec_v1_${SKY.user.user_id}`;
      try {
        const q = JSON.parse(localStorage.getItem(qKey) || "[]");
        q.push(payload);
        localStorage.setItem(qKey, JSON.stringify(q.slice(-50)));
      } catch {}
    }
  }
  skyToast(`Status updated: ${statusLabelBadge(nextStatus).txt}`, "success");
}
function nextStateValue(cur) { return cur === "completed" ? "revision" : (cur === "revision" ? "not_complete" : "completed"); }
window.cycleLectureStatusCardByIdx = async function(idx) {
  const l = SKY.courseNav.lectures[idx];
  if (!l) return;
  await setLecture3State(l.lecture_id, l.title, nextStateValue(SKY.lectureStatuses[l.lecture_id] || "not_complete"));
  renderCourseLectures(SKY.courseNav.lectures);
};

// =========================================================================
// 8. BULLETPROOF DUAL-ENGINE APPX + PDF.JS CANVAS VIEWER (ZERO "0 OF 0" BUG!)
//    + LIVE PROGRESS BAR IN 📥 DOWNLOADS TAB
// =========================================================================
function isValidPdfBytes(u8) {
  if (!u8 || u8.length < 16) return false;
  const maxScan = Math.min(1024, u8.length - 4);
  for (let i = 0; i < maxScan; i++) {
    if (u8[i] === 0x25 && u8[i + 1] === 0x50 && u8[i + 2] === 0x44 && u8[i + 3] === 0x46) {
      return true; // "%PDF"
    }
  }
  return false;
}

/**
 * Fetches verified binary PDF bytes from ANY source:
 * - Local Offline blob: URLs
 * - Google Drive links (tries usercontent confirm=t + uc confirm=t via proxy)
 * - Direct CDN / ClassX PDFs (direct -> raw proxy -> worker fallback)
 */
async function fetchVerifiedPdfUint8(rawUrl, onProgress = null) {
  const u = String(rawUrl || "").trim();
  if (!u) return null;

  const candidates = [];
  if (u.startsWith("blob:")) {
    candidates.push(u);
  } else {
    const driveId = extractDriveFileId(u);
    if (driveId) {
      candidates.push(
        `${PROXY_ALL_RAW}${encodeURIComponent(`https://drive.usercontent.google.com/download?id=${driveId}&export=download&confirm=t`)}`,
        `${PROXY_ALL_RAW}${encodeURIComponent(`https://drive.google.com/uc?export=download&confirm=t&id=${driveId}`)}`,
        `${RWA_DEDICATED_WORKER}${encodeURIComponent(`https://drive.usercontent.google.com/download?id=${driveId}&export=download&confirm=t`)}`
      );
    } else {
      candidates.push(
        `https://rwatxt.rajmovie224.workers.dev/?url=${encodeURIComponent(u)}`,
        `${PROXY_ALL_RAW}${encodeURIComponent(u)}`,
        `${RWA_DEDICATED_WORKER}${encodeURIComponent(u)}`,
        u
      );
    }
  }

  for (const cand of candidates) {
    try {
      const res = await fetch(cand, { cache: "no-store" });
      if (!res.ok) continue;
      const total = Number(res.headers.get("content-length") || 0);
      let u8 = null;
      if (res.body && total > 0 && onProgress) {
        const reader = res.body.getReader();
        const chunks = [];
        let got = 0;
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          chunks.push(value);
          got += value.length;
          onProgress(Math.min(96, Math.round((got / total) * 100)), got, total);
        }
        const merged = new Uint8Array(got);
        let off = 0;
        chunks.forEach(c => { merged.set(c, off); off += c.length; });
        u8 = merged;
      } else {
        u8 = new Uint8Array(await res.arrayBuffer());
      }
      if (isValidPdfBytes(u8)) return u8;
    } catch {}
  }
  return null;
}

async function renderPdfPagesIntoCanvasWrap(pdfDoc, wrapEl, scale, pageBadgeEl) {
  if (!pdfDoc || !wrapEl) return;
  wrapEl.innerHTML = "";
  const totalPages = pdfDoc.numPages || 0;
  if (pageBadgeEl) {
    pageBadgeEl.textContent = `${totalPages} Pages`;
    pageBadgeEl.classList.remove("hidden");
  }
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rectW = wrapEl.getBoundingClientRect ? Math.max(wrapEl.clientWidth, wrapEl.offsetWidth) : (wrapEl.clientWidth || window.innerWidth);
  const maxWidth = Math.max(300, (rectW || window.innerWidth) - 18);

  for (let pNum = 1; pNum <= totalPages; pNum++) {
    const page = await pdfDoc.getPage(pNum);
    const baseVp = page.getViewport({ scale: 1 });
    const fitScale = (maxWidth / baseVp.width) * (scale || 1);
    const viewport = page.getViewport({ scale: fitScale * dpr });

    const canvas = document.createElement("canvas");
    canvas.className = "pdf-canvas-page";
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    canvas.style.width = `${Math.floor(viewport.width / dpr)}px`;
    canvas.style.height = `${Math.floor(viewport.height / dpr)}px`;
    wrapEl.appendChild(canvas);

    await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
  }
}

function openFullscreenPdfLoading(title) {
  document.getElementById("fullPdfTitle").textContent = title || "PDF Viewer";
  document.getElementById("fullPdfPageBadge")?.classList.add("hidden");
  document.getElementById("fullPdfZoomOut")?.classList.add("hidden");
  document.getElementById("fullPdfZoomIn")?.classList.add("hidden");
  document.getElementById("fullPdfFrame").classList.add("hidden");
  document.getElementById("fullPdfFrame").src = "";
  const cWrap = document.getElementById("fullPdfCanvasWrap");
  cWrap.classList.remove("hidden");
  cWrap.innerHTML = `<div style="margin:auto;padding:30px;text-align:center;color:#fff;display:flex;flex-direction:column;align-items:center;gap:10px;"><div class="spinner-ring"></div><div style="font-weight:800;font-size:13px;">PDF load ho raha hai...</div></div>`;
  const ov = document.getElementById("skyPdfOverlay");
  ov.classList.remove("hidden"); ov.classList.add("flex");
}

window.openFullscreenPdf = async function(url, title = "PDF Notes", isOfflineBlob = false) {
  if (!url) return;
  if (SKY.fullPdfState.blobUrl && SKY.fullPdfState.blobUrl !== url) {
    try { URL.revokeObjectURL(SKY.fullPdfState.blobUrl); } catch {}
  }
  SKY.fullPdfState = { url, title, blobUrl: isOfflineBlob ? url : "", isCanvasMode: false, isLandscape: false, barsHidden: false, zoom: 1.0, pdfDoc: null };

  const ov = document.getElementById("skyPdfOverlay");
  const frame = document.getElementById("fullPdfFrame");
  const cWrap = document.getElementById("fullPdfCanvasWrap");
  const badge = document.getElementById("fullPdfPageBadge");

  document.getElementById("fullPdfTitle").textContent = title;
  document.getElementById("fullPdfOfflineSaveBtn")?.classList.toggle("hidden", Boolean(isOfflineBlob));
  ov.classList.remove("hidden"); ov.classList.add("flex");

  ov.classList.remove("pdf-bars-hidden", "pdf-iframe-active");

  // Always try Built-In CORS-Free PDF.js Canvas FIRST (works for ClassX, RWA, Vidyagram, Drive & Offline!)
  // -> Guarantees 1-Tap Hide/Show Nav Bar works on EVERY PDF in Landscape with zero iframe dead-zone!
  frame.classList.add("hidden");
  frame.src = "";
  cWrap.classList.remove("hidden");
  cWrap.innerHTML = `<div style="margin:auto;padding:30px;text-align:center;color:#fff;display:flex;flex-direction:column;align-items:center;gap:10px;"><div class="spinner-ring"></div><div style="font-weight:800;font-size:13px;">PDF load ho raha hai...</div></div>`;

  const u8 = await fetchVerifiedPdfUint8(url);
  if (u8 && window.pdfjsLib) {
    try {
      const pdfDoc = await window.pdfjsLib.getDocument({ data: u8 }).promise;
      SKY.fullPdfState.isCanvasMode = true;
      SKY.fullPdfState.pdfDoc = pdfDoc;
      document.getElementById("fullPdfZoomOut")?.classList.remove("hidden");
      document.getElementById("fullPdfZoomIn")?.classList.remove("hidden");
      await renderPdfPagesIntoCanvasWrap(pdfDoc, cWrap, SKY.fullPdfState.zoom, badge);
      return;
    } catch {}
  }

  // Fallback: CORS-proxied URL in viewer (so pdfjs iframe never hits CORS block!)
  const driveId = extractDriveFileId(url);
  const proxiedPdfUrl = driveId
    ? `https://rwatxt.rajmovie224.workers.dev/?url=${encodeURIComponent(`https://drive.usercontent.google.com/download?id=${driveId}&export=download&confirm=t`)}`
    : `https://rwatxt.rajmovie224.workers.dev/?url=${encodeURIComponent(url)}`;
  ov.classList.add("pdf-iframe-active");
  cWrap.classList.add("hidden");
  frame.classList.remove("hidden");
  frame.src = `https://pdfweb.classx.co.in/pdfjs-latest/web/viewer.html?file=${encodeURIComponent(proxiedPdfUrl)}&save_flag=0&is_encrypted=0`;
};

window.adjustFullPdfZoom = async function(delta) {
  if (!SKY.fullPdfState.isCanvasMode || !SKY.fullPdfState.pdfDoc) return;
  SKY.fullPdfState.zoom = Math.min(2.2, Math.max(0.7, Number((SKY.fullPdfState.zoom + delta).toFixed(2))));
  await renderPdfPagesIntoCanvasWrap(
    SKY.fullPdfState.pdfDoc,
    document.getElementById("fullPdfCanvasWrap"),
    SKY.fullPdfState.zoom,
    document.getElementById("fullPdfPageBadge")
  );
};

let _pdfReRenderTimer = null;

function _updatePdfRotateBtnUi(isLand) {
  const btn = document.getElementById("fullPdfRotateBtn");
  const ov = document.getElementById("skyPdfOverlay");
  if (btn) {
    btn.textContent = isLand ? "📱" : "🔄";
    btn.title = isLand ? "Portrait Mode" : "Landscape Mode";
  }
  ov?.classList.toggle("pdf-land-compact", Boolean(isLand));
  document.documentElement.classList.toggle("sky-pdf-land", Boolean(isLand));
  document.body.classList.toggle("sky-pdf-land", Boolean(isLand));
}

function _schedulePdfCanvasRefit(delayMs = 260) {
  clearTimeout(_pdfReRenderTimer);
  _pdfReRenderTimer = setTimeout(async () => {
    const ov = document.getElementById("skyPdfOverlay");
    if (!ov || ov.classList.contains("hidden")) return;
    if (SKY.fullPdfState && SKY.fullPdfState.isCanvasMode && SKY.fullPdfState.pdfDoc) {
      await renderPdfPagesIntoCanvasWrap(
        SKY.fullPdfState.pdfDoc,
        document.getElementById("fullPdfCanvasWrap"),
        SKY.fullPdfState.zoom || 1.0,
        document.getElementById("fullPdfPageBadge")
      );
    }
  }, delayMs);
}

window.addEventListener("resize", () => {
  const ov = document.getElementById("skyPdfOverlay");
  if (ov && !ov.classList.contains("hidden") && SKY.fullPdfState?.isCanvasMode && SKY.fullPdfState?.pdfDoc) {
    _schedulePdfCanvasRefit(280);
  }
});

window.setFullPdfLandscape = async function(enable) {
  const ov = document.getElementById("skyPdfOverlay");
  if (!ov) return;
  const want = Boolean(enable);
  SKY.fullPdfState.isLandscape = want;
  window.setFullPdfBarsHidden(false);
  _updatePdfRotateBtnUi(want);
  if (want) skyToast("🔄 Landscape ON — Screen par 1 tap se buttons hide/show karein", "info");

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute("content", want ? "#1e1e24" : "#0d6efd");

  // 1. Native Android WebView APK Bridge
  try {
    if (window.AndroidBridge && typeof window.AndroidBridge.setPdfLandscape === "function") {
      ov.classList.remove("pdf-css-rotated");
      window.AndroidBridge.setPdfLandscape(want);
      _schedulePdfCanvasRefit(350);
      return;
    }
  } catch {}

  // 2. Mobile Browser Fullscreen + Screen Orientation Lock
  if (want) {
    let lockedNative = false;
    try {
      if (!document.fullscreenElement && ov.requestFullscreen) {
        await ov.requestFullscreen({ navigationUI: "hide" });
      } else if (!document.webkitFullscreenElement && ov.webkitRequestFullscreen) {
        ov.webkitRequestFullscreen();
      }
      if (window.screen?.orientation?.lock) {
        await window.screen.orientation.lock("landscape");
        lockedNative = true;
      }
    } catch {}

    // 3. Universal CSS Landscape Rotation Fallback
    if (!lockedNative && window.innerHeight > window.innerWidth) {
      ov.classList.add("pdf-css-rotated");
    } else {
      ov.classList.remove("pdf-css-rotated");
    }
    _schedulePdfCanvasRefit(320);
  } else {
    ov.classList.remove("pdf-css-rotated");
    try { window.screen?.orientation?.unlock?.(); } catch {}
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        await (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
      }
    } catch {}
    _schedulePdfCanvasRefit(320);
  }
};

window.setFullPdfBarsHidden = function(hide) {
  const ov = document.getElementById("skyPdfOverlay");
  if (!ov) return;
  const wantHide = Boolean(hide);
  if (SKY.fullPdfState) SKY.fullPdfState.barsHidden = wantHide;
  ov.classList.toggle("pdf-bars-hidden", wantHide);
  try {
    if (window.AndroidBridge && typeof window.AndroidBridge.setPdfImmersive === "function") {
      window.AndroidBridge.setPdfImmersive(wantHide);
    }
  } catch {}
};

window.toggleFullPdfNavBar = function() {
  const ov = document.getElementById("skyPdfOverlay");
  if (!ov || ov.classList.contains("hidden")) return;
  const isLand = Boolean(SKY.fullPdfState?.isLandscape) || ov.classList.contains("pdf-land-compact") || (window.innerWidth > window.innerHeight);
  if (!isLand) {
    window.setFullPdfBarsHidden(false);
    return;
  }
  const curHidden = ov.classList.contains("pdf-bars-hidden");
  window.setFullPdfBarsHidden(!curHidden);
};

(function bindPdfLandscapeTapToggle() {
  let startX = 0, startY = 0, startTs = 0, moved = false, lastTouchEndTs = 0;

  function onDown(ev) {
    if (!ev.touches && (Date.now() - lastTouchEndTs) < 450) return;
    const ov = document.getElementById("skyPdfOverlay");
    if (!ov || ov.classList.contains("hidden")) return;
    if (ev.target && ev.target.closest("#fullPdfTopBar")) return;
    const pt = ev.touches ? ev.touches[0] : ev;
    startX = pt.clientX;
    startY = pt.clientY;
    startTs = Date.now();
    moved = false;
  }

  function onMove(ev) {
    if (!startTs || moved) return;
    const pt = ev.touches ? ev.touches[0] : ev;
    if (Math.abs(pt.clientX - startX) > 16 || Math.abs(pt.clientY - startY) > 16) {
      moved = true;
    }
  }

  function onUp(ev) {
    if (ev.changedTouches) lastTouchEndTs = Date.now();
    else if ((Date.now() - lastTouchEndTs) < 450) return;
    if (!startTs) return;
    const dt = Date.now() - startTs;
    startTs = 0;
    if (moved || dt > 360) return;
    if (ev.target && ev.target.closest("#fullPdfTopBar")) return;
    const ov = document.getElementById("skyPdfOverlay");
    if (!ov || ov.classList.contains("hidden")) return;
    const isLand = Boolean(SKY.fullPdfState?.isLandscape) || ov.classList.contains("pdf-land-compact") || (window.innerWidth > window.innerHeight);
    if (!isLand) return;
    // Ensure landscape compact positioning is active if user physically rotated phone
    if (!ov.classList.contains("pdf-land-compact")) ov.classList.add("pdf-land-compact");
    window.toggleFullPdfNavBar();
  }

  document.addEventListener("DOMContentLoaded", () => {
    const cWrap = document.getElementById("fullPdfCanvasWrap");
    if (!cWrap || cWrap.dataset.tapToggleBound) return;
    cWrap.dataset.tapToggleBound = "1";
    cWrap.addEventListener("touchstart", onDown, { passive: true });
    cWrap.addEventListener("touchmove", onMove, { passive: true });
    cWrap.addEventListener("touchend", onUp, { passive: true });
    cWrap.addEventListener("mousedown", onDown);
    cWrap.addEventListener("mousemove", onMove);
    cWrap.addEventListener("mouseup", onUp);
  });

  // Also bind immediately in case script loads after DOMContentLoaded (dynamic script loader!)
  const cWrapNow = document.getElementById("fullPdfCanvasWrap");
  if (cWrapNow && !cWrapNow.dataset.tapToggleBound) {
    cWrapNow.dataset.tapToggleBound = "1";
    cWrapNow.addEventListener("touchstart", onDown, { passive: true });
    cWrapNow.addEventListener("touchmove", onMove, { passive: true });
    cWrapNow.addEventListener("touchend", onUp, { passive: true });
    cWrapNow.addEventListener("mousedown", onDown);
    cWrapNow.addEventListener("mousemove", onMove);
    cWrapNow.addEventListener("mouseup", onUp);
  }
})();

window.toggleFullPdfLandscape = function() {
  window.setFullPdfLandscape(!Boolean(SKY.fullPdfState?.isLandscape));
};

window.expandInlinePdfToFullscreen = function() {
  const p = (window.SKY && SKY.player) ? SKY.player : {};
  if (!p.inlinePdfUrl) return;
  openFullscreenPdf(p.inlinePdfUrl, p.inlinePdfTitle || "Class Notes PDF", false);
};

window.toggleFullPdfNight = function() {
  document.getElementById("fullPdfFrame")?.classList.toggle("pdf-night-invert");
  document.getElementById("fullPdfCanvasWrap")?.classList.toggle("pdf-night-invert");
};

window.closeFullscreenPdf = function() {
  if (SKY.fullPdfState?.isLandscape) window.setFullPdfLandscape(false);
  const f = document.getElementById("fullPdfFrame");
  if (f) { f.src = ""; f.classList.remove("pdf-night-invert"); }
  const cWrap = document.getElementById("fullPdfCanvasWrap");
  if (cWrap) { cWrap.innerHTML = ""; cWrap.classList.remove("pdf-night-invert"); }
  if (SKY.fullPdfState.blobUrl) {
    try { URL.revokeObjectURL(SKY.fullPdfState.blobUrl); } catch {}
    SKY.fullPdfState.blobUrl = "";
  }
  SKY.fullPdfState.pdfDoc = null;
  SKY.fullPdfState.isLandscape = false;
  _updatePdfRotateBtnUi(false);
  const ov = document.getElementById("skyPdfOverlay");
  ov.classList.remove("pdf-css-rotated", "pdf-bars-hidden", "pdf-iframe-active");
  ov.classList.add("hidden"); ov.classList.remove("flex");
};

// ---- Player Bridge & Inline PDF (Silent Fresh Fetch + Dual-Engine PDF) ----
window.playLectureByIdx = function(idx) {
  const lec = SKY.courseNav.lectures[idx];
  if (!lec) return;
  const ev = _evaluateLectureDemoAccess(SKY.courseNav.course, SKY.courseNav.subjectId, SKY.courseNav.topicId, idx);
  if (ev.locked) { openCourseUnlockFromNav(); return; }
  window.openSkyPlayer(lec, SKY.courseNav.lectures, SKY.courseNav.course);
};

window.resumeLastWatchedClass = function() {
  try {
    const last = JSON.parse(localStorage.getItem("rwa_sky_last_watched") || "null");
    if (last && last.lec) window.openSkyPlayer(last.lec, [last.lec], last.course || {});
  } catch {}
};

window.openSkyPlayer = async function(lec, list = [], course = {}) {
  if (course && course.course_id) markCourseRecentStudy(course.course_id);
  SKY.player.lec = lec;
  SKY.player.list = list;
  SKY.player.course = course;

  if (!lec._isOfflineBlob) {
    localStorage.setItem("rwa_sky_last_watched", JSON.stringify({ title: lec.title, lec, course, ts: Date.now() }));
    refreshUserUiHeaders();
    if (typeof window.skySetLiveAction === "function") window.skySetLiveAction("player", `Watching: ${lec.title || "Class"}`, (course && course.course_name) || "");
    if (typeof window.skyLogActivity === "function") window.skyLogActivity("class_watch", `Watching: ${lec.title || "Class"}`, (course && course.course_name) || "");
  }

  document.getElementById("skyPlayerOverlay").classList.add("show");
  document.getElementById("playingTitle").textContent = lec.title || "Class Video";

  const wm = document.getElementById("playerWatermark");
  const wmOn = !(SKY.boot && SKY.boot.security && SKY.boot.security.watermark_enabled === false);
  if (wm && wmOn && SKY.user) {
    wm.textContent = `${SKY.user.phone || SKY.user.user_id} • ${SKY.user.name}`;
    wm.classList.remove("hidden");
  } else if (wm) wm.classList.add("hidden");

  updatePlayerStatusBtn();
  closeInlinePlayerPdf();

  const upList = document.getElementById("playerUpNextList");
  const curIdx = list.findIndex(x => String(x.lecture_id) === String(lec.lecture_id));
  const nextItems = curIdx >= 0 ? list.slice(curIdx + 1, curIdx + 12).filter(x => x.has_video !== false) : [];
  upList.innerHTML = nextItems.length ? nextItems.map((n, i) => `
    <div onclick="openSkyPlayer(SKY.player.list[${list.indexOf(n)}], SKY.player.list, SKY.player.course)" class="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-2 cursor-pointer">
      <div class="min-w-0"><div class="text-[10px] text-sky-400 font-black">UP NEXT #${i + 1}</div><div class="text-xs font-extrabold text-white truncate">${esc(n.title)}</div></div>
      <span class="text-xs font-black text-blue-400">▶</span>
    </div>`).join("") : `<div class="text-xs text-slate-500 text-center py-4">Yeh is topic ki aakhri class hai.</div>`;

  const urlInput = document.getElementById("url");

  if (lec._isOfflineBlob && lec.stream_source) {
    document.getElementById("playerBtnPdf1")?.classList.add("hidden");
    document.getElementById("playerBtnPdf2")?.classList.add("hidden");
    if (urlInput) urlInput.value = lec.stream_source;
    if (typeof window.startSkyPlayerMedia === "function") window.startSkyPlayerMedia(false);
    return;
  }

  // Show spinner inside player while silently fetching fresh link
  document.getElementById("bufferLoader")?.classList.remove("hidden");
  await fetchFreshLectureMediaLinks(lec, course);

  document.getElementById("playerBtnPdf1")?.classList.toggle("hidden", !lec.pdf1_url);
  document.getElementById("playerBtnPdf2")?.classList.toggle("hidden", !lec.pdf2_url);

  if (lec.yt_video_id && lec.playback_mode !== "hls_live") {
    if (urlInput) urlInput.value = lec.yt_video_id;
    if (typeof window.startSkyPlayerMedia === "function") window.startSkyPlayerMedia(false);
    return;
  }

  const finalSrc = String(
    (lec.qualities && (lec.qualities["720p"] || lec.qualities["480p"] || Object.values(lec.qualities)[0])) ||
    lec.stream_source || lec.yt_video_id || ""
  ).trim();

  if (!finalSrc) {
    document.getElementById("bufferLoader")?.classList.add("hidden");
    skyToast("⚠️ Is class ka video link uplabdh nahi hai.", "warning");
    return;
  }
  if (urlInput) urlInput.value = finalSrc;
  if (typeof window.startSkyPlayerMedia === "function") window.startSkyPlayerMedia(false);
};

window.onSkyWatchDeltaSec = function(deltaSec) {
  if (!SKY.user || !SKY.user.user_id || !SKY.player.lec || SKY.player.lec._isOfflineBlob) return;
  const c = SKY.player.course || {};
  skyApi(`/api/v1/sky/${SKY.slug}/progress`, "POST", {
    user_id: SKY.user.user_id, kind: "video",
    course_id: String(c.course_id || "general"), course_name: c.course_name || "",
    total_videos: Number(c.total_videos || 0),
    lecture_id: String(SKY.player.lec.lecture_id || ""), delta_sec: deltaSec,
    is_demo: !c.is_enrolled && c.access_mode === "demo"
  }).catch(() => {});
};

window.onSkyVideoProgressSave = function(lid, curSec, durSec, forceComplete) {
  if (!lid || !SKY.player.lec || SKY.player.lec._isOfflineBlob) return;
  if (forceComplete || (durSec > 30 && (curSec / durSec) >= 0.9)) {
    if (SKY.lectureStatuses[lid] !== "completed") {
      setLecture3State(lid, SKY.player.lec.title || "", "completed", SKY.player.course);
      updatePlayerStatusBtn();
    }
  }
};

window.onSkyVideoEnded = function() {
  if (SKY.player.lec && !SKY.player.lec._isOfflineBlob) {
    setLecture3State(SKY.player.lec.lecture_id, SKY.player.lec.title, "completed");
    updatePlayerStatusBtn();
  }
};

function updatePlayerStatusBtn() {
  const lec = SKY.player.lec, btn = document.getElementById("playerStatusCycleBtn");
  if (!lec || !btn) return;
  const st = SKY.lectureStatuses[lec.lecture_id] || "not_complete";
  btn.textContent = statusLabelBadge(st).txt;
  btn.className = `px-3.5 py-2 rounded-xl font-extrabold text-xs border cursor-pointer shrink-0 ${st === "completed" ? "bg-emerald-600 text-white border-emerald-400" : (st === "revision" ? "bg-orange-600 text-white border-orange-400" : "bg-slate-800 text-white border-slate-600")}`;
}

window.cycleActiveLectureStatus = async function() {
  if (!SKY.player.lec) return;
  await setLecture3State(SKY.player.lec.lecture_id, SKY.player.lec.title, nextStateValue(SKY.lectureStatuses[SKY.player.lec.lecture_id] || "not_complete"));
  updatePlayerStatusBtn();
};

window.openInlinePlayerPdf = async function(num) {
  const lec = SKY.player.lec;
  if (!lec) return;
  const box = document.getElementById("inlinePlayerPdfBox");
  const frame = document.getElementById("inlinePlayerPdfFrame");
  const cWrap = document.getElementById("inlinePdfCanvasWrap");
  const badge = document.getElementById("inlinePdfPageBadge");

  box.classList.remove("hidden");
  frame.classList.add("hidden");
  cWrap.classList.remove("hidden");
  cWrap.innerHTML = `<div style="margin:auto;padding:26px;text-align:center;color:#fff;display:flex;flex-direction:column;align-items:center;gap:8px;"><div class="spinner-ring"></div><div style="font-size:12px;font-weight:800;">PDF load ho raha hai...</div></div>`;
  box.scrollIntoView({ behavior: "smooth" });

  await fetchFreshLectureMediaLinks(lec, SKY.player.course);
  const u = num === 2 ? lec.pdf2_url : lec.pdf1_url;
  if (!u) {
    closeInlinePlayerPdf();
    return skyToast("PDF uplabdh nahi hai.", "warning");
  }
  SKY.player.inlinePdfUrl = u;
  SKY.player.inlinePdfTitle = `${lec.title || "Class Notes"}${num === 2 ? " (PDF 2)" : ""}`;

  const isPureClassx = !extractDriveFileId(u) && !u.startsWith("blob:") && /classx\.co\.in|kaxa\.in/i.test(u);
  if (isPureClassx) {
    cWrap.classList.add("hidden");
    frame.classList.remove("hidden");
    if (badge) badge.textContent = "";
    frame.src = `https://pdfweb.classx.co.in/pdfjs-latest/web/viewer.html?file=${encodeURIComponent(u)}&save_flag=0&is_encrypted=0`;
    return;
  }

  const u8 = await fetchVerifiedPdfUint8(u);
  if (u8 && window.pdfjsLib) {
    try {
      const pdfDoc = await window.pdfjsLib.getDocument({ data: u8 }).promise;
      SKY.inlinePdfState.pdfDoc = pdfDoc;
      await renderPdfPagesIntoCanvasWrap(pdfDoc, cWrap, 1.0, badge);
      return;
    } catch {}
  }

  cWrap.classList.add("hidden");
  frame.classList.remove("hidden");
  const driveId = extractDriveFileId(u);
  const fbUrl = driveId
    ? `https://rwatxt.rajmovie224.workers.dev/?url=${encodeURIComponent(`https://drive.usercontent.google.com/download?id=${driveId}&export=download&confirm=t`)}`
    : `https://rwatxt.rajmovie224.workers.dev/?url=${encodeURIComponent(u)}`;
  frame.src = `https://pdfweb.classx.co.in/pdfjs-latest/web/viewer.html?file=${encodeURIComponent(fbUrl)}&save_flag=0&is_encrypted=0`;
};

window.closeInlinePlayerPdf = function() {
  const f = document.getElementById("inlinePlayerPdfFrame");
  if (f) { f.src = ""; f.classList.remove("pdf-night-invert"); }
  const cWrap = document.getElementById("inlinePdfCanvasWrap");
  if (cWrap) { cWrap.innerHTML = ""; cWrap.classList.remove("pdf-night-invert"); }
  document.getElementById("inlinePlayerPdfBox")?.classList.add("hidden");
};

window.toggleInlinePdfNight = function() {
  document.getElementById("inlinePlayerPdfFrame")?.classList.toggle("pdf-night-invert");
  document.getElementById("inlinePdfCanvasWrap")?.classList.toggle("pdf-night-invert");
};

window.reportActiveLectureError = async function() {
  if (!requireLoginPrompt("Report Error")) return;
  const lec = SKY.player.lec || {}, c = SKY.player.course || {};
  const issue = prompt("Kya error aa raha hai? (e.g. Video not playing / Audio issue / PDF missing)", "Video play nahi ho raha");
  if (!issue) return;
  const res = await skyApi(`/api/v1/sky/${SKY.slug}/support`, "POST", {
    user_id: SKY.user.user_id, user_name: SKY.user.name,
    category: "Video/PDF Error", subject: `Player Error: ${lec.title || "Class"}`,
    message: `${issue}\nCourse: ${c.course_name || c.course_id || ""} | Lecture ID: ${lec.lecture_id || ""}`,
    meta_ref: `course:${c.course_id || ""}|lecture:${lec.lecture_id || ""}`
  });
  if (res.ok) skyToast("🚩 Report sent to Admin! Reply Help Support mein dikhega.", "success");
};

// ---- Live Downloads Tab Progress Engine (Videos + PDFs!) ----
window.skyUpdateActiveDownload = function(dlId, info) {
  SKY.activeDownloads[dlId] = info;
  renderActiveDownloadsBar();
};

window.skyFinishActiveDownload = function(dlId) {
  delete SKY.activeDownloads[dlId];
  renderActiveDownloadsBar();
  if (SKY.activeView === "downloads") renderDownloadsList();
};

function renderActiveDownloadsBar() {
  const entries = Object.values(SKY.activeDownloads || {});
  const dot = document.getElementById("topDlDot");
  if (dot) {
    dot.textContent = String(entries.length);
    dot.style.display = entries.length > 0 ? "flex" : "none";
  }

  const box = document.getElementById("activeDownloadsProgressBox");
  if (!box) return;
  if (!entries.length) {
    box.classList.add("hidden");
    box.innerHTML = "";
    return;
  }

  box.classList.remove("hidden");
  box.innerHTML = entries.map(d => `
    <div class="sky-card p-3.5 border-l-4 border-blue-600 space-y-2">
      <div class="flex items-center justify-between gap-2">
        <div class="min-w-0 flex-1">
          <div class="font-black text-xs truncate">${d.type === "pdf" ? "📄" : "🎬"} ${esc(d.title)}</div>
          <div class="text-[10px] font-bold text-blue-700 mt-0.5">${esc(d.detail || `Downloading ${d.pct}%`)}</div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <span class="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[10px] font-black">${d.pct}%</span>
          ${d.type === "video" ? `<button onclick="cancelSkyVideoDownload('${esc(d.id)}')" class="px-2 py-1 rounded-lg bg-rose-100 text-rose-700 text-[10px] font-black border-0 cursor-pointer">✕</button>` : ""}
        </div>
      </div>
      <div class="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
        <div class="h-full bg-gradient-to-r from-blue-600 to-sky-500 transition-all duration-200" style="width:${Math.max(2, d.pct)}%"></div>
      </div>
    </div>`).join("");
}

async function savePdfBlobOfflineInApp(rawUrl, title) {
  if (!rawUrl) return;
  const dlId = "pdf_dl_" + Date.now();
  skyToast("📥 PDF offline download shuru! 📥 Downloads mein progress dekhein.", "info");
  window.skyUpdateActiveDownload(dlId, { id: dlId, type: "pdf", title: title || "PDF", pct: 10, detail: "Fetching PDF..." });

  try {
    const u8 = await fetchVerifiedPdfUint8(rawUrl, (pct, got, tot) => {
      window.skyUpdateActiveDownload(dlId, {
        id: dlId, type: "pdf", title: title || "PDF", pct,
        detail: `Downloading ${pct}% (${(got / 1048576).toFixed(2)}/${(tot / 1048576).toFixed(2)} MB)`
      });
    });
    if (!u8) throw new Error("PDF data unavailable");

    const blob = new Blob([u8], { type: "application/pdf" });
    const pdfId = "pdf_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6);
    await window.rwaIdbSet(`offline_pdf_blob_${pdfId}`, blob);

    const key = "rwa_sky_dl_pdfs";
    let arr = [];
    try { arr = JSON.parse(localStorage.getItem(key) || "[]"); } catch {}
    arr = [
      { id: pdfId, title: title || "Offline PDF", sizeMb: (blob.size / (1024 * 1024)).toFixed(2), savedAt: new Date().toLocaleDateString("en-IN") },
      ...arr.filter(x => x.title !== title)
    ].slice(0, 60);
    localStorage.setItem(key, JSON.stringify(arr));

    window.skyUpdateActiveDownload(dlId, { id: dlId, type: "pdf", title: title || "PDF", pct: 100, detail: "✅ Saved Offline!" });
    setTimeout(() => window.skyFinishActiveDownload(dlId), 1200);
    skyToast("✅ PDF offline save ho gaya! 📥 Downloads → PDFs se bina net dekhein.", "success");
  } catch (e) {
    window.skyFinishActiveDownload(dlId);
    skyToast("⚠️ PDF offline save nahi ho paya: " + (e.message || "Network error"), "error");
  }
}

window.saveActiveFullscreenPdfOffline = function() {
  if (SKY.fullPdfState.url) savePdfBlobOfflineInApp(SKY.fullPdfState.url, SKY.fullPdfState.title);
};
window.saveActiveInlinePdfOffline = function() {
  if (SKY.player.inlinePdfUrl) savePdfBlobOfflineInApp(SKY.player.inlinePdfUrl, SKY.player.inlinePdfTitle);
};

window.onSkyOfflineVideoSaved = function(meta) {
  const key = "rwa_sky_dl_videos";
  let arr = [];
  try { arr = JSON.parse(localStorage.getItem(key) || "[]"); } catch {}
  arr = [meta, ...arr.filter(x => String(x.id) !== String(meta.id))].slice(0, 40);
  localStorage.setItem(key, JSON.stringify(arr));
  if (SKY.activeView === "downloads") renderDownloadsList();
};

// =========================================================================
// 9. PAID & FREE TEST SERIES (INSTANT CACHE + CLEAN "CLOUD" LABELS)
// =========================================================================
function matchesSkySeriesCategory(title, cat) {
  if (!cat || cat === "all") return true;
  const t = String(title || "").toLowerCase();
  if (cat === "ssc") return /\bssc\b|cgl|chsl|gd|mts|cpo|steno/.test(t);
  if (cat === "police") return /police|si\b|constable|daroga|rpf|bsf|cisf|crpf/.test(t);
  if (cat === "railway") return /railway|rrb|ntpc|group\s*d|alp|technician|je\b/.test(t);
  if (cat === "defense") return /nda|cds|afcat|army|navy|air\s*force|coast\s*guard|agniveer|defense|defence/.test(t);
  if (cat === "up") return /\bup\b|upsssc|pet\b|uppcs|lekhpal|ro\/aro|bihar|mp\b|uksssc|rajasthan/.test(t);
  if (cat === "bank") return /bank|ibps|sbi|rrb\s*(po|clerk)|nabard/.test(t);
  return true;
}

window.applySkySeriesCategory = function(cat, btn) {
  SKY.testsCache.seriesCategory = cat;
  document.querySelectorAll("#testsCategoryBar .cat-pill").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  drawSkyTestsSeriesList();
};

window.applySkyTestTitleFilter = function(mode, btn) {
  SKY.testsCache.titleFilter = mode;
  document.querySelectorAll("#testsFilterChipsBar .cat-pill").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  renderSkyTestTitlesGrid();
};

async function loadTestsList(filterMode = "all", forceRefresh = false) {
  SKY.testNav = { level: "list", series: null, folders: [], folderId: "", titles: [] };
  SKY.testsCache.filterMode = filterMode;
  document.getElementById("testsCrumb").textContent = "Cloud";
  document.getElementById("testsHeading").textContent = filterMode === "free" ? "Free Weekly Tests" : "Paid Test Series";
  document.getElementById("testsBackBtn").classList.add("hidden");
  document.getElementById("testsCategoryBar")?.classList.remove("hidden");
  document.getElementById("testsFilterChipsBar")?.classList.add("hidden");

  if (!forceRefresh) {
    if (SKY.memCache.testsLoadedMode[filterMode] && SKY.testsCache.series.length > 0) {
      drawSkyTestsSeriesList();
      return;
    }
    const diskCached = icacheGet(`tests_${filterMode}`);
    if (diskCached && Array.isArray(diskCached.series) && diskCached.series.length > 0) {
      SKY.testsCache.series = diskCached.series;
      SKY.testsCache.cbt = diskCached.cbt || [];
      SKY.memCache.testsLoadedMode[filterMode] = true;
      drawSkyTestsSeriesList();
      return;
    }
  }

  document.getElementById("testsListBody").innerHTML = renderSkyLoader(
    "Server se connect ho raha hai...",
    "Test Series load ho rahi hain"
  );

  const uid = SKY.user ? SKY.user.user_id : "";
  const primary = await getPrimaryLiveToken();
  const isFree = filterMode === "free";

  const epBase = isFree ? "/get/quiz_test_series?start=" : "/get/test_series?start=";
  const suffix = isFree ? "&exam_id=" : "&search=&client_api_url=&exam_id=";

  const [v1Storefront, p0, cloudVaultSeries, skyRes] = await Promise.all([
    isFree ? Promise.resolve([]) : fetchV1PaginatedItems("/api/v1/storefront/test-series?kind=test_series&access=paid&limit=30", "", 5),
    rwaLiveGet(`${epBase}0${suffix}`, primary.token, primary.userId, { allowProxy: true }),
    isFree ? Promise.resolve([]) : fetchTestVaultSeries(),
    skyApi(`/api/v1/sky/${SKY.slug}/paid-tests?user_id=${encodeURIComponent(uid)}&token=${encodeURIComponent(primary.token)}&mode=${encodeURIComponent(filterMode)}`)
  ]);
  const p10 = null, p20 = null;

  const seriesMap = new Map();
  ((skyRes.ok && skyRes.data.test_series) || []).forEach(s => {
    seriesMap.set(String(s.series_id), {
      ...s,
      banner: optimizeFastThumbUrl(s.banner || ""),
      category: s.category && !/vault|mongodb|backup/i.test(s.category) ? s.category : "Official Mock"
    });
  });

  const v1Norm = (Array.isArray(v1Storefront) ? v1Storefront : []).map(it => ({
    id: String(it.id), title: it.title || `Series #${it.id}`, logo: it.thumbnailUrl || it.logo || "",
    paidtest: Number(it.testCount || 0), _isV1Series: true
  }));
  const liveArr = [...v1Norm, ...((p0 && p0.data) || []), ...((p10 && p10.data) || []), ...((p20 && p20.data) || [])];
  liveArr.forEach(it => {
    if (!it || typeof it !== "object") return;
    const sid = String(it.id || it.series_id || "").trim();
    if (!sid) return;
    if (seriesMap.has(sid)) {
      const ex = seriesMap.get(sid);
      if (!ex.banner && (it.logo || it.banner)) ex.banner = optimizeFastThumbUrl(it.logo || it.banner);
      if (!ex.total_tests) ex.total_tests = Number(it.paidtest || it.total_tests || it.test_count || 0);
    } else {
      seriesMap.set(sid, {
        series_id: sid,
        title: it.title || it.name || `Test Series #${sid}`,
        category: it.category || (isFree ? "Free Weekly Test" : "Official Mock"),
        banner: optimizeFastThumbUrl(it.logo || it.banner || ""),
        total_tests: Number(it.paidtest || it.total_tests || it.test_count || 0) + Number(it.freetest || 0),
        price_inr: isFree ? 0 : Number(it.offer_price || it.price || 0),
        access_mode: "free", demo_count: 5, is_enrolled: true,
        source: "cloud"
      });
    }
  });

  (cloudVaultSeries || []).forEach(vs => {
    if (!vs || typeof vs !== "object") return;
    const sid = String(vs.series_id || vs.id || "").trim();
    if (!sid || seriesMap.has(sid)) return;
    seriesMap.set(sid, {
      series_id: sid,
      title: vs.title || vs.name || `Series #${sid}`,
      category: "Official Mock",
      banner: optimizeFastThumbUrl(vs.logo || vs.banner || ""),
      total_tests: Number(vs.saved_tests_count || vs.paidtest || vs.total_tests || 20),
      price_inr: Number(vs.offer_price || vs.price || 0),
      access_mode: "free", demo_count: 5, is_enrolled: true,
      source: "cloud"
    });
  });

  SKY.testsCache.series = Array.from(seriesMap.values());
  SKY.testsCache.cbt = (skyRes.ok && skyRes.data.cbt_exams) || [];
  SKY.memCache.testsLoadedMode[filterMode] = true;
  if (SKY.testsCache.series.length) {
    icacheSet(`tests_${filterMode}`, { series: SKY.testsCache.series, cbt: SKY.testsCache.cbt });
  }

  drawSkyTestsSeriesList();
}

function drawSkyTestsSeriesList() {
  const body = document.getElementById("testsListBody");
  const isFree = SKY.testsCache.filterMode === "free";
  const cat = SKY.testsCache.seriesCategory || "all";
  const visibleSeries = SKY.testsCache.series.filter(s => matchesSkySeriesCategory(s.title, cat));

  let html = "";
  if (visibleSeries.length) {
    html += `<div class="text-xs font-black text-slate-500 uppercase">📋 Official Test Series (${visibleSeries.length})</div>`;
    html += visibleSeries.map(s => {
      const idx = SKY.testsCache.series.indexOf(s);
      const accPill = s.is_enrolled
        ? `<span class="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-black">✅ Unlocked</span>`
        : (s.access_mode === "demo"
          ? `<span class="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-black">🎁 ${s.demo_count} Free Demo • ₹${s.price_inr}</span>`
          : `<span class="px-2 py-0.5 rounded bg-rose-100 text-rose-800 text-[10px] font-black">🔒 ₹${s.price_inr}</span>`);
      return `
        <div class="sky-card overflow-hidden">
          ${s.banner ? `<img src="${esc(optimizeFastThumbUrl(s.banner))}" loading="lazy" decoding="async" class="w-full h-36 object-cover" onerror="this.style.display='none'">` : ""}
          <div class="p-3.5 space-y-2">
            <div class="flex justify-between items-center gap-1.5 flex-wrap">
              <div class="flex gap-1.5 flex-wrap">
                <span class="px-2 py-0.5 rounded bg-indigo-100 text-indigo-900 text-[10px] font-black">SERIES #${esc(s.series_id)}</span>
                <span class="px-2 py-0.5 rounded bg-sky-100 text-sky-900 text-[10px] font-black">☁️ Cloud</span>
              </div>
              ${accPill}
            </div>
            <div class="font-black text-sm leading-snug">${esc(s.title)}</div>
            <div class="text-[11px] font-semibold text-slate-500">📝 ${s.total_tests || "Multiple"} Mock Tests • ${esc(s.category)}</div>
            <div class="flex gap-2">
              <button onclick="openTestSeriesByIdx(${idx}, false)" class="rwa-btn-blue flex-1 py-2 text-xs">${s.is_enrolled ? "Open Series →" : (s.access_mode === "demo" ? "Try Free Demo →" : "🔒 Unlock Series")}</button>
              ${!s.is_enrolled ? `<button onclick="openSeriesCheckout(${idx})" class="px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-black text-xs border-0 cursor-pointer">Buy</button>` : ""}
            </div>
          </div>
        </div>`;
    }).join("");
  }

  const cbtList = isFree ? SKY.testsCache.cbt.filter(e => e.is_unlocked || e.access_mode === "free") : SKY.testsCache.cbt;
  if (cbtList.length) {
    html += `<div class="text-xs font-black text-slate-500 uppercase pt-2">🎯 Direct CBT Mock Tests (${cbtList.length})</div>`;
    html += cbtList.map((ex, idx) => `
      <div class="sky-card p-3.5 flex items-center justify-between gap-2.5">
        <div class="min-w-0 flex-1">
          <div class="flex gap-1.5 flex-wrap mb-1">
            <span class="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 text-[10px] font-black">${esc(ex.category)}</span>
            ${ex.is_demo_free ? `<span class="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-black">FREE DEMO</span>` : ""}
          </div>
          <div class="font-black text-sm truncate">${esc(ex.title)}</div>
          <div class="text-[11px] text-slate-500 font-semibold">⏱️ ${ex.duration_mins} Mins • +${ex.marks_pos}/-${ex.marks_neg}</div>
        </div>
        ${ex.is_unlocked
          ? `<button onclick="launchNativeCbtByIdx(${idx})" class="px-3.5 py-2 rounded-xl bg-blue-600 text-white font-black text-xs border-0 cursor-pointer shrink-0">Start →</button>`
          : `<button onclick="openUnlockModal({item_id:'${esc(ex.exam_id)}',item_type:'test_series',item_title:'${esc(ex.title)}',price_inr:${ex.price_inr || 199}})" class="px-3.5 py-2 rounded-xl bg-rose-600 text-white font-black text-xs border-0 cursor-pointer shrink-0">🔒 ₹${ex.price_inr || 199}</button>`}
      </div>`).join("");
  }

  body.innerHTML = html || `<div class="sky-card p-8 text-center text-xs font-bold text-slate-500">Is category mein koi Test Series nahi mili.</div>`;
}

window.openSeriesCheckout = function(idx) {
  const s = SKY.testsCache.series[idx];
  if (s) openUnlockModal({ item_id: s.series_id, item_type: "test_series", item_title: s.title, price_inr: s.price_inr || 199 });
};
window.openTestSeriesById = function(sid, forceRefresh = false) {
  const idx = SKY.testsCache.series.findIndex(s => String(s.series_id) === String(sid));
  if (idx >= 0) openTestSeriesByIdx(idx, forceRefresh);
};
window.openTestExamById = function(eid) {
  const idx = SKY.testsCache.cbt.findIndex(e => String(e.exam_id) === String(eid));
  if (idx >= 0) launchNativeCbtByIdx(idx);
};

function renderTestFoldersList(folders) {
  SKY.testNav.folders = folders;
  document.getElementById("testsListBody").innerHTML = folders.map((f, fidx) => `
    <div onclick="openTestFolderByIdx(${fidx}, false)" class="sky-card p-3.5 flex items-center justify-between gap-3 cursor-pointer">
      <div class="flex items-center gap-3 min-w-0">
        ${f.subject_logo ? `<img src="${esc(optimizeFastThumbUrl(f.subject_logo))}" loading="lazy" class="w-11 h-11 rounded-xl object-cover shrink-0" onerror="this.style.display='none'">` : `<div class="w-11 h-11 rounded-xl bg-indigo-100 text-indigo-700 font-black flex items-center justify-center shrink-0">📂</div>`}
        <div class="min-w-0">
          <div class="font-black text-sm truncate">${esc(f.subject_name)}</div>
          <div class="text-[11px] text-blue-600 font-bold">Open Folder Tests →</div>
        </div>
      </div>
      <span class="text-slate-400 font-black">❯</span>
    </div>`).join("");
}

window.openTestSeriesByIdx = async function(idx, forceRefresh = false) {
  const s = SKY.testsCache.series[idx];
  if (!s) return;
  const _shPass = (typeof window.skyHasShortenerPass === "function") ? window.skyHasShortenerPass("test_series", s.series_id) : null;
  if (!s.is_enrolled && !_shPass && s.access_mode === "shortener" && typeof window.openSkyShortenerModal === "function") {
    window.openSkyShortenerModal({ item_type: "test_series", item_id: s.series_id, item_title: s.title });
    return;
  }
  if (!s.is_enrolled && !_shPass && s.access_mode === "paid") { openSeriesCheckout(idx); return; }

  SKY.testNav.series = s;
  SKY.testNav.level = "folders";
  document.getElementById("testsCrumb").textContent = `Series #${s.series_id}`;
  document.getElementById("testsHeading").textContent = s.title;
  document.getElementById("testsBackBtn").classList.remove("hidden");
  document.getElementById("testsCategoryBar")?.classList.add("hidden");
  document.getElementById("testsFilterChipsBar")?.classList.add("hidden");

  const sid = String(s.series_id);
  if (!forceRefresh) {
    const cached = SKY.memCache.foldersBySeries[sid] || icacheGet(`tfold_${sid}`);
    if (Array.isArray(cached) && cached.length) {
      SKY.memCache.foldersBySeries[sid] = cached;
      if (cached.length === 1 && String(cached[0].subject_id) === "-1") openTestFolder("-1", s.title, false);
      else renderTestFoldersList(cached);
      return;
    }
  }

  document.getElementById("testsListBody").innerHTML = renderSkyLoader(
    "Server se connect ho raha hai...",
    "Test folders load ho rahe hain"
  );

  const primary = await getPrimaryLiveToken();
  rwaLiveGet(`/Test_Series/test_series_by_id?id=${encodeURIComponent(sid)}`, primary.token, primary.userId, { allowProxy: true });
  const [liveRes, cloudVaultFolders, skyVaultRes] = await Promise.all([
    rwaLiveGet(`/get/testseries_subjects?testseries_id=${encodeURIComponent(sid)}`, primary.token, primary.userId, { allowProxy: true }),
    fetchTestVaultFolders(sid),
    skyApi(`/api/v1/sky/${SKY.slug}/vault-test-folders/${encodeURIComponent(sid)}?user_id=${encodeURIComponent(primary.userId)}`)
  ]);

  const seen = new Set(), folders = [];
  const liveArr = (liveRes && Array.isArray(liveRes.data)) ? liveRes.data : [];
  [...liveArr, ...(cloudVaultFolders || []), ...((skyVaultRes.ok && skyVaultRes.data.folders) || [])].forEach(f => {
    const fSid = String(f.subjectid || f.subject_id || "-1").trim();
    if (fSid && !seen.has(fSid)) {
      seen.add(fSid);
      folders.push({
        subject_id: fSid,
        subject_name: f.subject_name || f.name || `Folder #${fSid}`,
        subject_logo: optimizeFastThumbUrl(f.subject_logo || "")
      });
    }
  });

  if (folders.length) {
    SKY.memCache.foldersBySeries[sid] = folders;
    icacheSet(`tfold_${sid}`, folders);
  }
  if (!folders.length || (folders.length === 1 && String(folders[0].subject_id) === "-1")) {
    openTestFolder("-1", s.title, forceRefresh);
    return;
  }
  renderTestFoldersList(folders);
};

window.openTestFolderByIdx = function(fidx, forceRefresh = false) {
  const f = SKY.testNav.folders[fidx];
  if (f) openTestFolder(f.subject_id, f.subject_name, forceRefresh);
};

async function openTestFolder(subId, subName, forceRefresh = false) {
  SKY.testNav.level = "titles";
  SKY.testNav.folderId = String(subId);
  SKY.testsCache.titleFilter = "all";
  document.getElementById("testsHeading").textContent = subName;
  document.getElementById("testsFilterChipsBar")?.classList.remove("hidden");
  document.querySelectorAll("#testsFilterChipsBar .cat-pill").forEach((b, i) => b.classList.toggle("active", i === 0));

  const s = SKY.testNav.series;
  const ck = `${s.series_id}_${subId}`;
  if (!forceRefresh) {
    const cached = SKY.memCache.titlesByFolder[ck] || icacheGet(`ttitle_${ck}`);
    if (Array.isArray(cached) && cached.length) {
      SKY.memCache.titlesByFolder[ck] = cached;
      SKY.testNav.titles = cached;
      renderSkyTestTitlesGrid();
      return;
    }
  }

  document.getElementById("testsListBody").innerHTML = renderSkyLoader(
    "Server se connect ho raha hai...",
    "Mock Tests load ho rahe hain"
  );

  const primary = await getPrimaryLiveToken();
  let [liveRes, cloudVaultTitles, skyVaultRes] = await Promise.all([
    rwaLiveGet(`/get/test_titlev2?testseriesid=${encodeURIComponent(s.series_id)}&subject_id=${encodeURIComponent(subId)}&chapter_id=-1&userid=${encodeURIComponent(primary.userId)}&search=&start=-1`, primary.token, primary.userId, { allowProxy: true }),
    fetchTestVaultTitles(s.series_id, subId),
    skyApi(`/api/v1/sky/${SKY.slug}/vault-test-titles/${encodeURIComponent(s.series_id)}?subject_id=${encodeURIComponent(subId)}&user_id=${encodeURIComponent(primary.userId)}`)
  ]);

  let liveArr = (liveRes && (liveRes.data || liveRes.test_titles)) || [];
  if ((!Array.isArray(liveArr) || !liveArr.length) && String(subId) !== "-1") {
    const retry = await rwaLiveGet(`/get/test_titlev2?testseriesid=${encodeURIComponent(s.series_id)}&subject_id=${encodeURIComponent(subId)}&userid=${encodeURIComponent(primary.userId)}&search=&start=-1`, primary.token, primary.userId, { allowProxy: true });
    liveArr = (retry && (retry.data || retry.test_titles)) || [];
  }

  const seen = new Set(), titles = [];
  [...(Array.isArray(liveArr) ? liveArr : []), ...(cloudVaultTitles || []), ...((skyVaultRes.ok && skyVaultRes.data.tests) || [])].forEach(t => {
    if (!t || typeof t !== "object") return;
    const tid = String(t.id || t.test_id || "").trim();
    if (tid && !seen.has(tid)) {
      seen.add(tid);
      titles.push({
        ...t,
        test_id: tid, id: tid, seriesId: s.series_id, series_id: s.series_id,
        resolvedPdf: resolvePdfUrl(t.pdf_url || t.test_solutions_pdf || t.pdf_summary_link, t.pdf_url)
      });
    }
  });

  SKY.testNav.titles = titles;
  if (titles.length) {
    SKY.memCache.titlesByFolder[ck] = titles;
    icacheSet(`ttitle_${ck}`, titles);
  }
  renderSkyTestTitlesGrid();
}

function renderSkyTestTitlesGrid() {
  const s = SKY.testNav.series || {};
  const body = document.getElementById("testsListBody");
  const titles = SKY.testNav.titles || [];
  const demoLimit = Number(s.demo_count || 5);
  const f = SKY.testsCache.titleFilter || "all";

  let pausedMap = {};
  try { pausedMap = JSON.parse(localStorage.getItem("rwa_paused_tests_v1") || "{}"); } catch {}

  const enriched = titles.map((t, origIdx) => {
    const tid = String(t.id || t.test_id);
    return { t, origIdx, tid, att: SKY.attemptedTests[tid] || null, isPaused: Boolean(pausedMap[tid]) };
  });

  let filtered = enriched;
  if (f === "unattempted") filtered = enriched.filter(x => !x.att);
  else if (f === "attempted") filtered = enriched.filter(x => Boolean(x.att));
  else if (f === "paused") filtered = enriched.filter(x => x.isPaused);
  else if (f === "haspdf") filtered = enriched.filter(x => Boolean(x.t.resolvedPdf));

  if (!filtered.length) {
    body.innerHTML = `<div class="sky-card p-8 text-center text-xs font-bold text-slate-500">Is filter mein koi mock test nahi mila.</div>`;
    return;
  }

  body.innerHTML = filtered.map(({ t, origIdx, att, isPaused }) => {
    const locked = !s.is_enrolled && s.access_mode === "demo" && origIdx >= demoLimit;
    const rawTime = String(t.time || "60").trim();
    const timeLbl = rawTime.includes("+") ? `${rawTime.split("+").reduce((a, b) => a + (parseInt(b, 10) || 0), 0)} Mins` : `${rawTime} Mins`;
    const isSectional = rawTime.includes("+") || String(t.restrict_part_switching) === "1";
    const hasOpt = String(t.show_sectionselector) === "1";

    let statusPill = "";
    if (att) statusPill = `<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black">Score ${att.score}/${att.maxMarks}</span>`;
    else if (isPaused) statusPill = `<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black">⏸ Paused</span>`;

    let actionHtml = "";
    if (locked) {
      actionHtml = `<button onclick="openUnlockModal({item_id:'${esc(s.series_id)}',item_type:'test_series',item_title:'${esc(s.title)}',price_inr:${s.price_inr || 199}})" class="flex-1 py-2 rounded-xl bg-rose-600 text-white font-black text-xs border-0 cursor-pointer">🔒 Unlock Series</button>`;
    } else if (att) {
      actionHtml = `
        <button onclick="launchUnifiedTestByIdx(${origIdx})" class="px-3 py-2 rounded-xl border border-indigo-300 text-indigo-700 bg-transparent font-extrabold text-xs cursor-pointer">Re-Attempt</button>
        <button onclick="openSavedTestCardByIdx(${origIdx})" class="flex-1 py-2 rounded-xl bg-emerald-600 text-white font-black text-xs border-0 cursor-pointer">📊 Scorecard</button>
        ${t.resolvedPdf ? `<button onclick="openTestPdfByIdx(${origIdx})" class="px-3 py-2 rounded-xl bg-orange-500 text-white font-black text-xs border-0 cursor-pointer">📄 PDF</button>` : ""}`;
    } else {
      actionHtml = `
        <button onclick="launchUnifiedTestByIdx(${origIdx})" class="rwa-btn-blue flex-1 py-2 text-xs">${isPaused ? "▶ Resume Test" : "🚀 Start Test →"}</button>
        ${t.resolvedPdf ? `<button onclick="openTestPdfByIdx(${origIdx})" class="px-3 py-2 rounded-xl bg-orange-500 text-white font-black text-xs border-0 cursor-pointer">📄 PDF</button>` : ""}`;
    }

    return `
      <div class="sky-card p-3.5 space-y-2">
        <div class="font-black text-sm leading-snug">${esc(t.title)}</div>
        <div class="flex items-center gap-1.5 flex-wrap">
          ${statusPill}
          <span class="px-2 py-0.5 rounded-full bg-sky-100 text-sky-900 text-[10px] font-black">☁️ Cloud</span>
          ${isSectional ? `<span class="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-black">Sectional</span>` : ""}
          ${hasOpt ? `<span class="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 text-[10px] font-black">Optional</span>` : ""}
        </div>
        <div class="text-[11px] text-slate-500 font-semibold">❓ ${esc(t.questions || 50)} Qs • ⏱️ ${timeLbl} • 🏆 ${esc(t.marks || 100)} Marks</div>
        <div class="flex gap-2 pt-1 border-t border-slate-100">${actionHtml}</div>
      </div>`;
  }).join("");
}

window.refreshSkyActiveTestsGrid = function() {
  if (SKY.activeView === "tests" && SKY.testNav.level === "titles") renderSkyTestTitlesGrid();
};

window.openTestPdfByIdx = async function(idx) {
  const t = SKY.testNav.titles[idx];
  if (!t) return;
  const title = `${t.title} (PDF)`;
  openFullscreenPdfLoading(title);
  let pdfUrl = t.resolvedPdf;
  try {
    const primary = await getPrimaryLiveToken();
    const s = SKY.testNav.series;
    if (s) {
      const fresh = await rwaLiveGet(`/get/test_titlev2?testseriesid=${encodeURIComponent(s.series_id)}&subject_id=${encodeURIComponent(SKY.testNav.folderId || "-1")}&chapter_id=-1&userid=${encodeURIComponent(primary.userId)}&search=&start=-1`, primary.token, primary.userId, { allowProxy: true });
      const arr = (fresh && (fresh.data || fresh.test_titles)) || [];
      const found = Array.isArray(arr) ? arr.find(x => String(x.id || x.test_id) === String(t.id || t.test_id)) : null;
      if (found) {
        const freshPdf = resolvePdfUrl(found.pdf_url || found.test_solutions_pdf || found.pdf_summary_link, found.pdf_url);
        if (freshPdf) pdfUrl = freshPdf;
      }
    }
  } catch {}
  if (pdfUrl) openFullscreenPdf(pdfUrl, title, false);
  else { closeFullscreenPdf(); skyToast("⚠️ Test PDF uplabdh nahi hai.", "warning"); }
};

window.launchUnifiedTestByIdx = async function(idx) {
  const t = SKY.testNav.titles[idx];
  if (!t || typeof window.launchSkyTcsExam !== "function") return;
  const tok = SKY.user && SKY.user.token;
  if (tok && isNewServerJwt(tok) && !t.test_questions_url && t.id) {
    try {
      const assess = await fetchNewV1ApiJSON(`/api/v1/app/assessments/${encodeURIComponent(t.id)}`, tok);
      if (assess && typeof assess === "object") {
        t.title = assess.title || t.title;
        t.time = String(assess.durationMinutes || t.time || 60);
        if (Array.isArray(assess.sections) && assess.sections.length) t.apiSections = assess.sections;
      }
      const rawAtt = await fetchNewV1ApiJSON(`/api/v1/app/assessments/${encodeURIComponent(t.id)}/attempts`, tok, {
        method: "POST", body: "{}", extraHeaders: { "Idempotency-Key": generateUUIDv4() }
      });
      const att = (rawAtt && (rawAtt.questionsUrl ? rawAtt : (rawAtt.data || rawAtt.attempt))) || null;
      if (att && att.questionsUrl) {
        t.test_questions_url = att.questionsUrl;
        if (Array.isArray(att.sections) && att.sections.length) t.apiSections = att.sections;
      }
    } catch {}
  }
  window.launchSkyTcsExam(t);
};

window.openSavedTestCardByIdx = function(idx) {
  const t = SKY.testNav.titles[idx];
  if (!t) return;
  const tid = String(t.id || t.test_id);
  if (typeof window.openSavedSkyScorecard === "function") {
    window.openSavedSkyScorecard(tid, t, SKY.attemptedTests[tid]);
  }
};

window.launchNativeCbtByIdx = async function(idx) {
  const ex = SKY.testsCache.cbt[idx];
  if (!ex) return;
  const res = await skyApi(`/api/v1/public/cbt/exam/${encodeURIComponent(ex.exam_id)}`);
  if (!res.ok || !res.data.questions || !res.data.questions.length) {
    return skyToast("Is test mein questions load nahi hue.", "warning");
  }
  if (typeof window.launchCustomQuestionsTcs === "function") {
    window.launchCustomQuestionsTcs(ex.title, res.data.questions, ex.duration_mins || 60);
  }
};

window.testsGoBack = function() {
  if (SKY.testNav.level === "titles" && SKY.testNav.folders.length > 1) {
    openTestSeriesById(SKY.testNav.series.series_id, false);
  } else loadTestsList(SKY.testsCache.filterMode, false);
};

// ---- Hooks Called by sky-tcs.js ----
window.isSkyCbtBookmarked = function(qKey) { return SKY.bookmarkedKeySet.has(String(qKey)); };

window.toggleSkyCbtBookmark = async function(payload) {
  if (!requireLoginPrompt("Bookmark Question")) return false;
  const qk = String(payload.q_id);
  if (SKY.bookmarkedKeySet.has(qk)) {
    SKY.bookmarkedKeySet.delete(qk);
    await skyApi(`/api/v1/sky/${SKY.slug}/bookmarks?user_id=${encodeURIComponent(SKY.user.user_id)}&q_id=${encodeURIComponent(qk)}&bucket=bookmark`, "DELETE");
    skyToast("☆ Bookmark removed", "info");
    return false;
  }
  SKY.bookmarkedKeySet.add(qk);
  await skyApi(`/api/v1/sky/${SKY.slug}/bookmarks`, "POST", { user_id: SKY.user.user_id, bucket: "bookmark", ...payload });
  skyToast("★ Question Bookmarked!", "success");
  return true;
};

window.flagSkyCbtQuestion = async function(qObj, testMeta, qNum) {
  if (!requireLoginPrompt("Report Question")) return;
  const note = prompt(`Q.${qNum} mein kya mistake hai?`, "Answer ya typing mistake");
  if (!note) return;
  const res = await skyApi(`/api/v1/sky/${SKY.slug}/support`, "POST", {
    user_id: SKY.user.user_id, user_name: SKY.user.name,
    category: "Question Error", subject: `${testMeta.title || "Mock Test"} — Q.${qNum}`,
    message: `${note}\nPreview: ${String(qObj.question || "").replace(/<[^>]+>/g, " ").slice(0, 180)}`,
    meta_ref: `test:${testMeta.id || ""}|q:${qNum}`
  });
  if (res.ok) skyToast("🚩 Question flagged to Admin!", "success");
};

window.getSkySavedAttempt = function(testId) {
  return SKY.attemptedTests[String(testId).trim()] || null;
};

window.recordSkyTestAttempt = function(att) {
  const tid = String(att.testId || "").trim();
  if (!tid) return;
  SKY.attemptedTests[tid] = {
    ...att,
    date: new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })
  };
  const slim = {};
  Object.keys(SKY.attemptedTests).forEach(k => {
    slim[k] = { ...SKY.attemptedTests[k], questionsSnapshot: null, activeSectionsSnapshot: null, responses: null, wrongPayloads: null };
  });
  const uidScope = _getUserScopeId();
  try {
    localStorage.setItem("rwa_attempted_tests_v1", JSON.stringify(slim));
    if (uidScope && uidScope !== "guest") localStorage.setItem(`rwa_attempted_tests_v1_${uidScope}`, JSON.stringify(slim));
  } catch {}
  if (typeof window.rwaIdbSet === "function") {
    window.rwaIdbSet("rwa_attempted_tests_full", SKY.attemptedTests);
    if (uidScope && uidScope !== "guest") window.rwaIdbSet(`rwa_attempted_tests_full_${uidScope}`, SKY.attemptedTests);
  }

  if (SKY.user) {
    skyApi(`/api/v1/sky/${SKY.slug}/progress`, "POST", { user_id: SKY.user.user_id, kind: "test" }).catch(() => {});
    (att.wrongPayloads || []).forEach(wp => {
      skyApi(`/api/v1/sky/${SKY.slug}/bookmarks`, "POST", { user_id: SKY.user.user_id, bucket: "mistake", ...wp }).catch(() => {});
    });
  }
};

// =========================================================================
// 10. PURCHASE MODAL (COUPON + DUAL UPI/QR/UTR + ACTIVATION CODES)
// =========================================================================
window.openUnlockModal = async function(item) {
  if (!requireLoginPrompt("Batch / Test Series Unlock")) return;

  const base = Number(item.price_inr || 0);
  SKY.checkout = { item, basePrice: base, couponCode: "", couponDisc: 0, finalPrice: base, lastUpiLabel: "UPI_1" };

  document.getElementById("unlockItemName").textContent = item.item_title || "Premium Series";
  document.getElementById("chkCouponInput").value = "";
  document.getElementById("chkUtrInput").value = "";
  document.getElementById("chkActCodeInput").value = "";

  try {
    const saved = JSON.parse(localStorage.getItem("rwa_sky_saved_coupon") || "null");
    if (saved && (Date.now() - saved.ts < 300000) && saved.item_id === item.item_id) {
      SKY.checkout.couponCode = saved.code;
      SKY.checkout.couponDisc = Number(saved.disc || 0);
      document.getElementById("chkCouponInput").value = saved.code;
    }
  } catch {}

  const pc = (SKY.boot && SKY.boot.payment_config) || {};
  document.getElementById("chkPayInstructions").textContent = pc.instructions || "Pay via UPI or QR Code, then enter 12-Digit UTR below.";

  recalcCheckoutPrice();
  document.getElementById("unlockModal").classList.add("show");
  loadCheckoutTrustBooster();
};

async function loadCheckoutTrustBooster() {
  const box = document.getElementById("chkTrustWidget");
  if (!box) return;
  const [tRes, rRes] = await Promise.all([skyApi(`/api/v1/sky/${SKY.slug}/toppers`), skyApi(`/api/v1/sky/${SKY.slug}/reviews`)]);
  const tops = (tRes.ok && tRes.data.toppers) || [];
  const revs = ((rRes.ok && rRes.data.reviews) || []).filter(r => r.rating >= 4).slice(0, 2);
  let html = "";
  if (tops.length) html += `<div class="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px]"><div class="font-black text-amber-900 mb-1">🏆 Weekly Toppers</div>${tops.slice(0, 3).map(t => `<div class="flex justify-between font-bold"><span>#${t.rank} ${esc(t.name)}</span><span>${t.score} pts (${t.accuracy_pct}%)</span></div>`).join("")}</div>`;
  if (revs.length) html += `<div class="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px]"><div class="font-black text-emerald-900 mb-1">⭐ Verified Student Reviews</div>${revs.map(r => `<div class="mb-1"><b>${esc(r.user_name)}</b> (${"★".repeat(r.rating)}): "${esc(r.message.slice(0, 90))}"</div>`).join("")}</div>`;
  box.innerHTML = html;
}

window.recalcCheckoutPrice = function() {
  const c = SKY.checkout;
  c.finalPrice = Math.max(0, Number((c.basePrice - c.couponDisc).toFixed(2)));

  document.getElementById("chkBasePrice").textContent = `₹${c.basePrice}`;
  document.getElementById("chkCouponDisc").textContent = `- ₹${c.couponDisc}`;
  document.getElementById("chkFinalPrice").textContent = `₹${c.finalPrice}`;

  const isFreeNow = c.finalPrice <= 0;
  document.getElementById("chkUpiButtonsGroup").classList.toggle("hidden", isFreeNow);
  document.getElementById("chkUtrGroup").classList.toggle("hidden", isFreeNow);
  document.getElementById("chkSubmitBtn").textContent = isFreeNow ? "🎉 Unlock Instantly (₹0 Payable)" : "Submit for Verification";
};

window.applySkyCoupon = async function() {
  const code = (document.getElementById("chkCouponInput").value || "").trim().toUpperCase();
  if (!code) return skyToast("Coupon code dalein.", "warning");
  const res = await skyApi(`/api/v1/sky/${SKY.slug}/coupon/apply`, "POST", {
    code, base_price: SKY.checkout.basePrice,
    item_id: SKY.checkout.item.item_id, item_title: SKY.checkout.item.item_title
  });
  if (!res.ok) return skyToast(res.data.message || "Invalid coupon", "error");
  SKY.checkout.couponCode = code;
  SKY.checkout.couponDisc = Number(res.data.discount_val || 0);
  localStorage.setItem("rwa_sky_saved_coupon", JSON.stringify({ code, disc: SKY.checkout.couponDisc, item_id: SKY.checkout.item.item_id, ts: Date.now() }));
  recalcCheckoutPrice();
  skyToast(res.data.message || "✅ Coupon Applied!", "success");
};

window.payViaSkyUPI = async function() {
  if (SKY.checkout.finalPrice <= 0) return;
  const res = await skyApi(`/api/v1/sky/${SKY.slug}/upi-next`, "POST", { rotate: true });
  if (!res.ok || !res.data.upi_id) return skyToast("Admin ne UPI ID set nahi ki hai.", "warning");
  SKY.checkout.lastUpiLabel = res.data.upi_label || "UPI_1";
  const tn = `Payment_${(SKY.checkout.item.item_title || "RWA").replace(/\s+/g, "_").slice(0, 28)}`;
  openExternalSmart(`upi://pay?pa=${encodeURIComponent(res.data.upi_id)}&pn=${encodeURIComponent(res.data.merchant_name || "RWA Sky")}&am=${SKY.checkout.finalPrice}&cu=INR&tn=${encodeURIComponent(tn)}`);
};

window.showSkyQrModal = async function() {
  if (SKY.checkout.finalPrice <= 0) return;
  const res = await skyApi(`/api/v1/sky/${SKY.slug}/upi-next`, "POST", { rotate: false });
  if (!res.ok) return skyToast("QR load fail hua.", "error");
  SKY.checkout.lastUpiLabel = res.data.upi_label || "UPI_1";
  const qrImg = document.getElementById("skyQrImage");
  if (res.data.qr_link) qrImg.src = res.data.qr_link;
  else if (res.data.upi_id) {
    const upiLink = `upi://pay?pa=${res.data.upi_id}&pn=${res.data.merchant_name || "RWA Sky"}&am=${SKY.checkout.finalPrice}&cu=INR`;
    qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(upiLink)}`;
  } else return skyToast("Admin ne UPI ID ya QR Link set nahi kiya hai.", "warning");
  document.getElementById("qrInstTxt").textContent = res.data.instructions || "Scan QR & Pay, then submit 12-Digit UTR.";
  document.getElementById("qrUpiLabelTxt").textContent = res.data.upi_id ? `UPI: ${res.data.upi_id} (${SKY.checkout.lastUpiLabel})` : "";
  document.getElementById("qrModal").classList.add("show");
};

window.submitSkyUtrUnlock = async function() {
  if (!requireLoginPrompt("Batch / Test Series Unlock")) return;
  const c = SKY.checkout;
  if (!c || !c.item || !c.item.item_id) return skyToast("Course details reload karke dobara try karein.", "warning");
  const utr = (document.getElementById("chkUtrInput").value || "").trim();
  if (c.finalPrice > 0 && utr.length < 12) return skyToast("Sahi 12-Digit UTR Number dalein!", "warning");
  const res = await skyApi(`/api/v1/sky/${SKY.slug}/utr/submit`, "POST", {
    user_id: String(SKY.user.user_id), user_name: SKY.user.name || "Student", phone: SKY.user.phone || SKY.user.user_id,
    item_id: String(c.item.item_id), item_type: c.item.item_type || "course", item_title: c.item.item_title || "",
    base_price: c.basePrice, coupon_code: c.couponCode, coupon_discount: c.couponDisc,
    use_coins: 0, utr, upi_used: c.lastUpiLabel
  });
  if (!res.ok) return skyToast((res.data && res.data.message) || "Submission failed", "error");
  localStorage.removeItem("rwa_sky_saved_coupon");
  closeModalById("unlockModal");
  await syncWalletAndStatuses();
  showSkyAlert(res.data.auto_unlocked ? "🎉 Unlocked!" : "✅ UTR Submitted", res.data.message);
  if (res.data.auto_unlocked) {
    SKY.memCache.coursesLoaded = false;
    if (typeof window.rwaEncIdbDel === "function") await window.rwaEncIdbDel("courses_list_v10");
    if (SKY.activeView === "courses") loadCoursesList(true);
    else if (SKY.activeView === "tests") loadTestsList(SKY.testsCache.filterMode, true);
  }
};

window.redeemSkyActivationCode = async function() {
  const code = (document.getElementById("chkActCodeInput").value || "").trim().toUpperCase();
  if (!code) return skyToast("Activation code dalein.", "warning");
  const res = await skyApi(`/api/v1/sky/${SKY.slug}/code/redeem`, "POST", { user_id: SKY.user.user_id, code });
  if (!res.ok) return skyToast(res.data.message || "Invalid code", "error");
  closeModalById("unlockModal");
  skyToast(res.data.message || "✅ Unlocked!", "success");
  if (SKY.activeView === "courses") loadCoursesList(true);
  else if (SKY.activeView === "tests") loadTestsList(SKY.testsCache.filterMode, true);
};

// =========================================================================
// 11. 3-TAB DARK-NAVY PROGRESS REPORT
// =========================================================================
async function loadProgressReport() {
  if (!requireLoginPrompt("Progress Report")) return;
  const u = SKY.user;
  document.getElementById("progAvatarChar").textContent = (u.name || "R").charAt(0).toUpperCase();
  document.getElementById("progUserName").textContent = (u.name || "STUDENT").toUpperCase();
  document.getElementById("progUserPhone").textContent = u.phone || u.user_id;

  const res = await skyApi(`/api/v1/sky/${SKY.slug}/progress?user_id=${encodeURIComponent(u.user_id)}`);
  if (typeof window.renderSkyProProgressExtras === "function") window.renderSkyProProgressExtras();
  if (!res.ok) return;
  const d = res.data;
  SKY.progressCache = d;
  const s = d.summary || {};
  const localAtts = Object.values(SKY.attemptedTests || {});

  document.getElementById("progLastLogin").textContent = `Last login: ${s.last_login_at || "--"}`;
  document.getElementById("progVideosCount").textContent = s.videos_watched || 0;
  document.getElementById("progWatchDuration").textContent = fmtHMS(s.total_watch_sec || 0);
  document.getElementById("progTestsCount").textContent = Math.max(s.tests_attempted || 0, localAtts.length);
  document.getElementById("progQuizzesCount").textContent = s.quizzes_done || 0;
  document.getElementById("homeStreakCount").textContent = s.streak_days || 1;

  const pct = Number(s.overall_course_pct || 0);
  const deg = Math.round((pct / 100) * 360);
  document.getElementById("progDonutRing").style.background = `conic-gradient(#1d4ed8 0deg ${deg}deg, #e2e8f0 ${deg}deg 360deg)`;
  document.getElementById("progDonutPct").textContent = `${pct}%`;
  document.getElementById("progRevisionSummary").textContent = s.revision_count ? `🔁 ${s.revision_count} Classes marked for Revision` : "";

  const eng = d.engagement_30d || [];
  const hasAct = eng.some(x => x.minutes > 0);
  const chart = document.getElementById("progEngagementChart");
  if (!hasAct) {
    chart.innerHTML = `<div class="w-full py-6 text-center text-slate-400"><div class="text-3xl mb-1">📈</div><div class="font-black text-xs text-slate-600">No Records</div><div class="text-[11px]">Engagement Data will be shown once there is activity</div></div>`;
  } else {
    const maxM = Math.max(10, ...eng.map(x => x.minutes));
    chart.innerHTML = eng.slice(-15).map(x => {
      const h = Math.max(6, Math.round((x.minutes / maxM) * 95));
      return `<div class="flex-1 flex flex-col items-center gap-1" title="${x.date}: ${x.minutes}m"><div class="w-full bg-blue-600 rounded-t-md" style="height:${h}px"></div><span class="text-[8px] font-bold text-slate-500">${x.date.slice(8)}</span></div>`;
    }).join("");
  }

  let catalogCourses = SKY.coursesCache || [];
  if (!catalogCourses.length && typeof window.rwaEncIdbGet === "function") {
    try {
      const pack = await window.rwaEncIdbGet("courses_list_v10");
      if (pack && Array.isArray(pack.courses)) catalogCourses = pack.courses;
    } catch {}
  }
  if (!catalogCourses.length) {
    try {
      const rawVault = await fetchCourseVaultCourses();
      if (Array.isArray(rawVault) && rawVault.length) {
        catalogCourses = rawVault.map(vc => {
          const st = vc.stats || {};
          return {
            course_id: String(vc.course_id || vc.id || "").trim(),
            server_slug: String(vc.server_slug || "rwa_main").trim(),
            course_name: vc.title || vc.course_name || `Batch #${vc.course_id || vc.id}`,
            total_videos: Number(st.videos || st.total_videos || st.classes || vc.total_videos || vc.video_count || 0)
          };
        }).filter(vc => vc.course_id);
      }
    } catch {}
  }

  const catById = {};
  catalogCourses.forEach(cc => { catById[String(cc.course_id)] = cc; });
  const hasRealCatalog = Object.keys(catById).length > 0;

  const isDummyCourse = (cid, name) => {
    const idL = String(cid || "").trim().toLowerCase();
    const nmL = String(name || "").trim().toLowerCase();
    if (!idL || ["general", "undefined", "null", "0", "dummy", "sample", "test"].includes(idL)) return true;
    if (/\b(dummy|sample\s*course)\b/i.test(nmL)) return true;
    if (hasRealCatalog && !catById[String(cid)]) return true;
    return false;
  };

  const localDoneByCourse = {};
  const localRevByCourse = {};
  const cmap = loadLocalLecCourseMap();
  Object.entries(cmap).forEach(([lid, info]) => {
    const cid = String((info && info.course_id) || "").trim();
    if (!cid || cid === "general") return;
    const stNow = SKY.lectureStatuses[lid] || (info && info.status) || "not_complete";
    if (stNow === "completed") {
      if (!localDoneByCourse[cid]) localDoneByCourse[cid] = new Set();
      localDoneByCourse[cid].add(String(lid));
    } else if (stNow === "revision") {
      if (!localRevByCourse[cid]) localRevByCourse[cid] = new Set();
      localRevByCourse[cid].add(String(lid));
    }
  });


  const ecMap = new Map();
  (d.enrolled_courses || []).forEach(c => {
    const cid = String(c.course_id || "").trim();
    if (isDummyCourse(cid, c.course_name)) return;
    const meta = catById[cid] || {};
    const doneV = Math.max(Number(c.completed_videos || 0), localDoneByCourse[cid] ? localDoneByCourse[cid].size : 0);
    const revV = Math.max(Number(c.revision_videos || 0), localRevByCourse[cid] ? localRevByCourse[cid].size : 0);
    if (!c.is_enrolled && !meta.enrollment && !meta.user_owned_live && doneV === 0 && revV === 0) return;
    const cachedTot = Number(localStorage.getItem(`rwa_sky_ctot_${cid}`) || 0);
    const totalV = Math.max(Number(c.total_videos || 0), Number(meta.total_videos || 0), cachedTot);
    ecMap.set(cid, {
      ...c,
      course_id: cid,
      server_slug: meta.server_slug || "rwa_main",
      course_name: meta.course_name || c.course_name || `Batch #${cid}`,
      completed_videos: doneV,
      revision_videos: revV,
      total_videos: totalV
    });
  });

  catalogCourses.forEach(cc => {
    const cid = String(cc.course_id || "").trim();
    if (isDummyCourse(cid, cc.course_name)) return;
    const doneV = localDoneByCourse[cid] ? localDoneByCourse[cid].size : 0;
    const revV = localRevByCourse[cid] ? localRevByCourse[cid].size : 0;
    if ((cc.enrollment || cc.user_owned_live || doneV > 0 || revV > 0) && !ecMap.has(cid)) {
      const cachedTot = Number(localStorage.getItem(`rwa_sky_ctot_${cid}`) || 0);
      const totalV = Math.max(Number(cc.total_videos || 0), cachedTot);
      ecMap.set(cid, {
        course_id: cid,
        server_slug: cc.server_slug || "rwa_main",
        course_name: cc.course_name || `Batch #${cid}`,
        completed_videos: doneV,
        revision_videos: revV,
        total_videos: totalV
      });
    }
  });

  const ecList = Array.from(ecMap.values());
  const missingTotCourses = ecList.filter(x => Number(x.total_videos || 0) <= 0).slice(0, 6);
  if (missingTotCourses.length) {
    await Promise.all(missingTotCourses.map(async item => {
      try {
        const ck = `${item.server_slug || "rwa_main"}_${item.course_id}`;
        let dbTree = (SKY.memCache.subjectsByCourse[ck] && SKY.memCache.subjectsByCourse[ck].tree) || null;
        if (!dbTree && typeof window.rwaEncIdbGet === "function") {
          const idbT = await window.rwaEncIdbGet(`tree_${ck}`);
          if (idbT && idbT.tree) dbTree = idbT.tree;
        }
        if (!dbTree) {
          const ft = await fetchDbCourseFullTree(item.server_slug || "rwa_main", item.course_id);
          if (ft && ft.course) dbTree = ft.course;
        }
        if (dbTree && Array.isArray(dbTree.subjects)) {
          let tot = 0;
          dbTree.subjects.forEach(sub => {
            const chCnt = (sub.chapters || []).reduce((acc, ch) => {
              const ls = Array.isArray(ch.lessons) ? ch.lessons : [];
              const vids = ls.filter(l => Boolean(l && (l.video_url || l.play_url))).length;
              return acc + (vids > 0 ? vids : ls.length);
            }, 0);
            tot += Math.max(Number(sub.video_count || 0), chCnt);
          });
          if (tot > 0) {
            item.total_videos = tot;
            try { localStorage.setItem(`rwa_sky_ctot_${item.course_id}`, String(tot)); } catch {}
          }
        }
      } catch {}
    }));
  }

  let totVAll = 0, totDAll = 0, totRevAll = 0;
  const ec = ecList.map(c => {
    const doneV = Number(c.completed_videos || 0);
    const revV = Number(c.revision_videos || 0);
    const totalV = Math.max(Number(c.total_videos || 0), doneV);
    const remV = Math.max(0, totalV - doneV);
    const pctVal = totalV > 0 ? Math.min(100, Math.round((doneV / totalV) * 100)) : 0;
    totVAll += totalV;
    totDAll += Math.min(doneV, totalV);
    totRevAll += revV;
    return { ...c, completed_videos: doneV, revision_videos: revV, total_videos: totalV, remaining_videos: remV, completion_pct: pctVal };
  }).sort((a, b) => (b.completed_videos - a.completed_videos) || (b.completion_pct - a.completion_pct));

  const finalOverallPct = totVAll > 0 ? Math.min(100, Math.round((totDAll / totVAll) * 100)) : 0;
  const finalDeg = Math.round((finalOverallPct / 100) * 360);
  document.getElementById("progDonutRing").style.background = `conic-gradient(#1d4ed8 0deg ${finalDeg}deg, #e2e8f0 ${finalDeg}deg 360deg)`;
  document.getElementById("progDonutPct").textContent = `${finalOverallPct}%`;
  document.getElementById("progVideosCount").textContent = Math.max(Number(s.videos_watched || 0), totDAll);
  const finalRevCnt = Math.max(Number(s.revision_count || 0), totRevAll);
  document.getElementById("progRevisionSummary").textContent = finalRevCnt ? `🔁 ${finalRevCnt} Classes marked for Revision` : "";

  document.getElementById("progEnrolledCoursesList").innerHTML = ec.length ? ec.map(c => `
    <div class="flex items-center gap-3 pb-3 border-b border-slate-100 last:border-0">
      <div class="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0">📖</div>
      <div class="min-w-0 flex-1">
        <div class="font-bold text-xs truncate">${esc(c.course_name)}</div>
        <div class="flex items-center gap-2 mt-1.5">
          <div class="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden"><div class="h-full bg-indigo-700 rounded-full" style="width:${c.completion_pct > 0 ? Math.max(4, c.completion_pct) : 0}%"></div></div>
          <span class="text-[10px] font-bold text-slate-500 shrink-0">${c.completed_videos}/${c.total_videos} classes</span>
        </div>
        <div class="text-[10px] text-slate-500 font-semibold mt-0.5">✅ Complete: ${c.completed_videos} • ⏳ Baki: ${c.remaining_videos}${c.revision_videos ? ` • 🔁 ${c.revision_videos} Revision` : ""}</div>
      </div>
      <span class="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 font-black text-xs shrink-0">${c.completion_pct}%</span>
    </div>`).join("") : `<div class="text-center py-4 text-xs text-slate-400 font-bold">Abhi koi enrolled course ya started class nahi hai.</div>`;

  const et = d.enrolled_test_series || [];
  document.getElementById("progEnrolledTestsList").innerHTML = et.length ? et.map(t => `
    <div class="flex items-center gap-3 pb-3 border-b border-slate-100 last:border-0">
      <div class="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">📝</div>
      <div class="min-w-0 flex-1">
        <div class="font-bold text-xs truncate">${esc(t.series_name)}</div>
        <div class="flex items-center gap-2 mt-1.5">
          <div class="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden"><div class="h-full bg-emerald-600 rounded-full" style="width:${Math.max(2, t.completion_pct)}%"></div></div>
          <span class="text-[10px] font-bold text-slate-500 shrink-0">${t.attempted_tests}/${t.total_tests} tests</span>
        </div>
        <div class="text-[10px] text-slate-400 mt-0.5">Remaining: ${t.remaining_tests} tests</div>
      </div>
      <span class="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-black text-xs shrink-0">${t.completion_pct}%</span>
    </div>`).join("") : `<div class="text-center py-6 text-slate-400"><div class="text-3xl mb-1">📄</div><div class="text-xs font-bold">No test series attempted yet</div></div>`;

  const scs = [
    ...localAtts.map(a => ({ exam_id: a.testId, exam_title: a.title, score: a.score, max_marks: a.maxMarks, correct: a.correct, incorrect: a.incorrect, accuracy_pct: a.accuracy, submitted_at: a.date })),
    ...(d.recent_scorecards || [])
  ];
  document.getElementById("progScorecardsList").innerHTML = scs.length ? scs.slice(0, 20).map(sc => `
    <div onclick="openSavedSkyScorecard('${esc(sc.exam_id)}')" class="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex justify-between items-center text-xs cursor-pointer">
      <div class="min-w-0"><div class="font-black truncate">${esc(sc.exam_title)}</div><div class="text-[10px] text-slate-500">✓${sc.correct} • ✕${sc.incorrect} • ${esc(sc.submitted_at)}</div></div>
      <div class="text-right shrink-0"><div class="font-black text-blue-700">${sc.score}/${sc.max_marks}</div><div class="text-[10px] font-bold text-emerald-600">${sc.accuracy_pct}% Acc</div></div>
    </div>`).join("") : `<div class="text-center py-4 text-xs text-slate-400 font-bold">Attempt a test to see scorecards.</div>`;
}

window.switchProgressTab = function(tab) {
  document.querySelectorAll(".prog-tab-btn").forEach(b => b.classList.toggle("active", b.dataset.ptab === tab));
  const showCourses = tab === "courses";
  document.getElementById("progPanelOverview").classList.toggle("hidden", showCourses);
  document.getElementById("progPanelCourses").classList.toggle("hidden", !showCourses);
};

// =========================================================================
// 12. NOTIFICATIONS, IN-APP OFFLINE DOWNLOADS & PROFILE
// =========================================================================
async function loadNotificationsFeed() {
  const body = document.getElementById("notificationsListBody");
  body.innerHTML = renderSkyLoader("Server se connect ho raha hai...", "Notifications load ho rahe hain");
  document.getElementById("topNotifDot").style.display = "none";

  const uid = SKY.user ? SKY.user.user_id : "";
  const phone = SKY.user ? (SKY.user.phone || "") : "";
  const res = await skyApi(`/api/v1/sky/${SKY.slug}/notifications?user_id=${encodeURIComponent(uid)}&phone=${encodeURIComponent(phone)}`);
  const rows = (res.ok && res.data.notifications) || [];
  SKY.notificationsCache = rows;

  if (!rows.length) {
    body.innerHTML = `<div class="sky-card p-10 text-center text-xs font-bold text-slate-500">🔔 Abhi koi notification nahi hai.</div>`;
    return;
  }

  body.innerHTML = rows.map(n => {
    const hasLink = n.action_type && n.action_type !== "none" && n.action_id;
    return `
      <div class="sky-card p-4 space-y-2.5 ${hasLink ? "cursor-pointer" : ""}" ${hasLink ? `onclick="handleDeepLinkAction('${esc(n.action_type)}', '${esc(n.action_id)}')"` : ""}>
        <div class="flex items-start gap-3">
          <div class="w-10 h-10 rounded-full bg-blue-100 text-blue-700 font-black flex items-center justify-center shrink-0">🔔</div>
          <div class="min-w-0 flex-1">
            <div class="font-black text-sm leading-snug">${esc(n.title)}</div>
            <p class="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed whitespace-pre-line m-0">${esc(n.message)}</p>
          </div>
        </div>
        ${n.image_url ? `<img src="${esc(optimizeFastThumbUrl(n.image_url))}" loading="lazy" class="w-full rounded-xl object-cover max-h-52" onerror="this.style.display='none'">` : ""}
        <div class="flex items-center justify-between pt-1">
          <span class="text-[11px] font-bold text-blue-700">🕒 ${esc(n.created_at)}</span>
          ${hasLink ? `<span class="px-3 py-1 rounded-full bg-blue-600 text-white text-[10px] font-black">${esc(n.action_label || "Open Now →")}</span>` : ""}
        </div>
      </div>`;
  }).join("");
}

window.switchDownloadsTab = function(tab) {
  SKY.downloadsTab = tab;
  document.getElementById("dlTabVideos").className = tab === "videos" ? "px-4 py-2 rounded-xl bg-blue-700 text-white font-extrabold text-xs border-0 cursor-pointer" : "px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 font-extrabold text-xs cursor-pointer";
  document.getElementById("dlTabPdfs").className = tab === "pdfs" ? "px-4 py-2 rounded-xl bg-blue-700 text-white font-extrabold text-xs border-0 cursor-pointer" : "px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 font-extrabold text-xs cursor-pointer";
  renderActiveDownloadsBar();
  renderDownloadsList();
};

function renderDownloadsList() {
  renderActiveDownloadsBar();
  const body = document.getElementById("downloadsListBody");
  const isVid = SKY.downloadsTab === "videos";
  const arr = JSON.parse(localStorage.getItem(`rwa_sky_dl_${SKY.downloadsTab}`) || "[]");
  if (!arr.length) {
    body.innerHTML = `<div class="flex-1 flex flex-col items-center justify-center py-16 text-center text-slate-500"><div class="text-5xl mb-3 opacity-50">${isVid ? "🎬" : "📄"}</div><div class="font-black text-base text-slate-800 dark:text-slate-200">No Offline ${isVid ? "Videos" : "PDFs"} Yet</div><div class="text-xs mt-1 max-w-xs">${isVid ? "Video player ke ⬇ icon se video offline save karein." : "PDF open karke ⬇ Offline dabayein — bina internet padh sakenge."}</div></div>`;
    return;
  }
  body.innerHTML = arr.map((it, idx) => `
    <div class="sky-card p-3.5 mb-2.5 flex items-center justify-between gap-2.5">
      <div class="min-w-0 flex-1">
        <div class="font-black text-xs truncate">${isVid ? "🎬" : "📄"} ${esc(it.title)}</div>
        <div class="text-[10px] text-slate-500 font-semibold mt-0.5">📴 Offline • ${esc(it.sizeMb || "0")} MB ${it.savedAt ? `• ${esc(it.savedAt)}` : ""}</div>
      </div>
      <div class="flex gap-1.5 shrink-0">
        <button onclick="${isVid ? `playOfflineVideoByIdx(${idx})` : `openOfflinePdfByIdx(${idx})`}" class="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-black text-[11px] border-0 cursor-pointer">${isVid ? "▶ Play" : "Open"}</button>
        <button onclick="removeLocalDownload(${idx})" class="px-2.5 py-1.5 rounded-lg bg-rose-100 text-rose-700 font-black text-[11px] border-0 cursor-pointer">✕</button>
      </div>
    </div>`).join("");
}

window.playOfflineVideoByIdx = async function(idx) {
  const arr = JSON.parse(localStorage.getItem("rwa_sky_dl_videos") || "[]");
  const item = arr[idx];
  if (!item) return;
  const blob = await window.rwaIdbGet(`offline_vid_blob_${item.id}`);
  if (!blob) return skyToast("⚠️ Offline video file nahi mili. Dobara save karein.", "warning");
  const blobUrl = URL.createObjectURL(blob);
  window.openSkyPlayer({
    lecture_id: item.id, title: `${item.title} (Offline)`,
    stream_source: blobUrl, _isOfflineBlob: true
  }, [], { course_name: item.courseName || "Offline Downloads" });
};

window.openOfflinePdfByIdx = async function(idx) {
  const arr = JSON.parse(localStorage.getItem("rwa_sky_dl_pdfs") || "[]");
  const item = arr[idx];
  if (!item) return;
  if (item.id) {
    const blob = await window.rwaIdbGet(`offline_pdf_blob_${item.id}`);
    if (blob) {
      const blobUrl = URL.createObjectURL(blob);
      openFullscreenPdf(blobUrl, `${item.title} (Offline)`, true);
      return;
    }
  }
  if (item.url) openFullscreenPdf(item.url, item.title, false);
  else skyToast("⚠️ Offline PDF file nahi mili.", "warning");
};

window.removeLocalDownload = async function(idx) {
  const key = `rwa_sky_dl_${SKY.downloadsTab}`;
  const arr = JSON.parse(localStorage.getItem(key) || "[]");
  const removed = arr[idx];
  arr.splice(idx, 1);
  localStorage.setItem(key, JSON.stringify(arr));
  if (removed && removed.id && typeof window.rwaIdbDel === "function") {
    const prefix = SKY.downloadsTab === "videos" ? "offline_vid_blob_" : "offline_pdf_blob_";
    await window.rwaIdbDel(prefix + removed.id);
  }
  renderDownloadsList();
};

window.openEditProfileModal = function() {
  if (!requireLoginPrompt("Profile Update")) return;
  const u = SKY.user;
  document.getElementById("epName").value = u.name || "";
  document.getElementById("epEmail").value = u.email || "";
  document.getElementById("epState").value = u.state || "";
  document.getElementById("epCity").value = u.city || "";
  document.getElementById("epCategory").value = u.category || "General";
  document.getElementById("epGender").value = u.gender || "Male";
  document.getElementById("epTargetExam").value = u.target_exam || "SSC GD";
  document.getElementById("editProfileModal").classList.add("show");
};

window.saveProfileEdits = async function() {
  const upd = {
    user_id: SKY.user.user_id,
    name: document.getElementById("epName").value.trim() || SKY.user.name,
    email: document.getElementById("epEmail").value.trim(),
    state: document.getElementById("epState").value.trim(),
    city: document.getElementById("epCity").value.trim(),
    category: document.getElementById("epCategory").value,
    gender: document.getElementById("epGender").value,
    target_exam: document.getElementById("epTargetExam").value.trim()
  };
  SKY.user = { ...SKY.user, ...upd };
  saveLocalUser();
  refreshUserUiHeaders();
  // Save permanently to HP11 + Sky backend
  sendSkyProfileToHp11(SKY.user, SKY.user.token || "", "Profile Updated", SKY.user.saved_password || "N/A", true);
  skyApi(`/api/v1/sky/${SKY.slug}/profile`, "POST", upd).catch(() => {});
  closeModalById("editProfileModal");
  skyToast("✅ Profile HP11 par save ho gaya!", "success");
};

// =========================================================================
// 13. ALL UTILITY SCREENS
// =========================================================================
window.openUtilityView = async function(kind) {
  const titles = {
    join_us: "Join Us", support: "Help & Support", requests: "Course / Test Request",
    reviews: "Reviews & Suggestions", bookmarks: "Saved Questions & Mistakes",
    create_test: "Create Practice Test",
    calculator: "Score & Rank Calculator", flashcards: "Quick Revision Flashcards",
    pdf_notes: "PDF Class Notes", pro_vault: "Pro Study Vault", revision_vault: "3D Revision Vault", legal: "Terms & Privacy Policy"
  };
  VIEW_META.utility.title = titles[kind] || "RWA Sky";
  switchSkyView("utility");
  const box = document.getElementById("utilityBody");
  box.innerHTML = renderSkyLoader("Server se connect ho raha hai...", "Details load ho rahi hain");

  if (kind === "join_us") renderUtilJoinUs(box);
  else if (kind === "support") await renderUtilSupport(box);
  else if (kind === "requests") await renderUtilRequests(box);
  else if (kind === "reviews") await renderUtilReviews(box);
  else if (kind === "bookmarks") await renderUtilBookmarks(box);
  else if (kind === "create_test") await renderUtilCreateTest(box);
  else if (kind === "calculator") renderUtilRankCalculator(box);
  else if (kind === "revision_vault" && typeof window.renderSkyRevisionVaultHub === "function") await window.renderSkyRevisionVaultHub(box);
  else if (kind === "pro_vault" && typeof window.renderProStudyVaultHub === "function") window.renderProStudyVaultHub(box);
  else if (kind === "flashcards") { if (typeof window.openProVaultSubTool === "function") window.openProVaultSubTool("flashcards"); else await renderUtilFlashcards(box); }
  else if (kind === "pdf_notes") await renderUtilHubList(box, kind);
  else if (kind === "legal") box.innerHTML = `<div class="sky-card p-5 text-xs space-y-2"><h3 class="font-black text-base">Terms & Privacy Policy</h3><p class="text-slate-600 leading-relaxed">Yeh educational portal study materials, mock tests aur progress tracking ke liye hai. Account sharing ya unauthorized redistribution par account suspend kiya ja sakta hai.</p></div>`;
};

function renderUtilJoinUs(box) {
  const links = (SKY.boot && SKY.boot.join_links) || [];
  box.innerHTML = `
    <div class="sky-card p-4 text-center space-y-1">
      <div class="text-3xl">🌐</div>
      <div class="font-black text-base">Join Our Official Channels</div>
      <div class="text-xs text-slate-500">Free PDFs, Classes & Updates</div>
    </div>
    <div class="space-y-2.5">
      ${links.length ? links.map(l => `
        <a href="${esc(l.url)}" target="_blank" class="sky-card p-4 flex items-center justify-between gap-3 no-underline text-inherit">
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-11 h-11 rounded-2xl text-white text-xl flex items-center justify-center shrink-0" style="background:${esc(l.color || "#2563eb")}">${esc(l.icon || "🔗")}</div>
            <div class="min-w-0"><div class="font-black text-sm truncate">${esc(l.label)}</div><div class="text-[11px] text-slate-500 truncate">${esc(l.subtitle || l.url)}</div></div>
          </div>
          <span class="px-3 py-1.5 rounded-xl text-white font-black text-xs shrink-0" style="background:${esc(l.color || "#2563eb")}">Join →</span>
        </a>`).join("") : `<div class="sky-card p-6 text-center text-xs text-slate-500">Admin Panel se Join Us buttons add karein.</div>`}
    </div>`;
}

async function renderUtilSupport(box) {
  if (!requireLoginPrompt("Help & Support")) { box.innerHTML = ""; return; }
  const res = await skyApi(`/api/v1/sky/${SKY.slug}/support?user_id=${encodeURIComponent(SKY.user.user_id)}`);
  const rows = (res.ok && res.data.tickets) || [];
  box.innerHTML = `
    <div class="sky-card p-4 space-y-2.5">
      <div class="font-black text-sm">🆘 New Complaint / Help Request</div>
      <select id="supCat" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-bold">
        <option>Video / Player Issue</option><option>Payment / UTR Issue</option><option>Test Series Issue</option><option>Account / Login Help</option><option>Other</option>
      </select>
      <input id="supSub" type="text" placeholder="Short Subject (e.g. UTR not approved yet)" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-bold">
      <textarea id="supMsg" rows="3" placeholder="Apni problem detail mein likhein..." class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-bold"></textarea>
      <button onclick="submitSupportTicket()" class="rwa-btn-blue text-xs py-3">🚀 Submit Complaint</button>
    </div>
    <div class="text-xs font-black text-slate-500 uppercase pt-1">📋 My Tickets & Admin Replies (${rows.length})</div>
    ${rows.length ? rows.map(t => `
      <div class="sky-card p-3.5 space-y-2 text-xs">
        <div class="flex justify-between items-center"><span class="font-black">${esc(t.subject)}</span><span class="px-2 py-0.5 rounded-full text-[10px] font-black ${t.status === "resolved" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}">${esc(t.status).toUpperCase()}</span></div>
        <div class="text-slate-600">${esc(t.message)}</div>
        <div class="text-[10px] text-slate-400">ID: ${esc(t.ticket_id)} • ${esc(t.created_at)}</div>
        ${(t.replies || []).map(rp => `<div class="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900"><b>👨‍💻 Admin Reply:</b> ${esc(rp.message)}<div class="text-[9px] opacity-70 mt-0.5">${esc(rp.at)}</div></div>`).join("")}
      </div>`).join("") : `<div class="sky-card p-6 text-center text-xs text-slate-400">Abhi koi complaint submit nahi ki hai.</div>`}`;
}
window.submitSupportTicket = async function() {
  const subject = document.getElementById("supSub").value.trim(), message = document.getElementById("supMsg").value.trim();
  if (!subject || !message) return skyToast("Subject aur Message dono likhein.", "warning");
  const res = await skyApi(`/api/v1/sky/${SKY.slug}/support`, "POST", { user_id: SKY.user.user_id, user_name: SKY.user.name, category: document.getElementById("supCat").value, subject, message });
  if (res.ok) { skyToast("✅ Complaint submitted!", "success"); openUtilityView("support"); }
};

async function renderUtilRequests(box) {
  if (!requireLoginPrompt("Course/Test Request")) { box.innerHTML = ""; return; }
  const res = await skyApi(`/api/v1/sky/${SKY.slug}/requests?user_id=${encodeURIComponent(SKY.user.user_id)}`);
  const rows = (res.ok && res.data.requests) || [];
  box.innerHTML = `
    <div class="sky-card p-4 space-y-2.5">
      <div class="font-black text-sm">📩 Request New Course or Test Series</div>
      <select id="reqType" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-bold">
        <option value="course">🎓 New Course / Batch</option><option value="test_series">📝 New Test Series</option><option value="notes">📄 PDF Notes</option>
      </select>
      <input id="reqTitle" type="text" placeholder="Course / Exam Name (e.g. UP Police Constable 2026)" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-bold">
      <textarea id="reqDet" rows="2" placeholder="Extra details (Coaching / Teacher / Batch name)..." class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-bold"></textarea>
      <button onclick="submitCourseRequest()" class="rwa-btn-blue text-xs py-3">📨 Send Request to Developer</button>
    </div>
    <div class="text-xs font-black text-slate-500 uppercase pt-1">📋 My Requests & Developer Replies (${rows.length})</div>
    ${rows.length ? rows.map(r => `
      <div class="sky-card p-3.5 space-y-2 text-xs">
        <div class="flex justify-between items-center"><span class="font-black">${esc(r.title)}</span><span class="px-2 py-0.5 rounded-full text-[10px] font-black bg-blue-100 text-blue-800">${esc(r.status).toUpperCase()}</span></div>
        ${r.details ? `<div class="text-slate-600">${esc(r.details)}</div>` : ""}
        ${r.dev_reply ? `<div class="p-2.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-900"><b>👨‍💻 Developer Reply:</b> ${esc(r.dev_reply)}<div class="text-[9px] opacity-70 mt-0.5">${esc(r.replied_at)}</div></div>` : `<div class="text-[10px] text-slate-400">⏳ Waiting for developer reply...</div>`}
      </div>`).join("") : `<div class="sky-card p-6 text-center text-xs text-slate-400">Abhi koi request nahi bheji hai.</div>`}`;
}
window.submitCourseRequest = async function() {
  const title = document.getElementById("reqTitle").value.trim();
  if (!title) return skyToast("Course ya Test Series ka naam likhein.", "warning");
  const res = await skyApi(`/api/v1/sky/${SKY.slug}/requests`, "POST", { user_id: SKY.user.user_id, user_name: SKY.user.name, req_type: document.getElementById("reqType").value, title, details: document.getElementById("reqDet").value.trim() });
  if (res.ok) { skyToast("📩 Request sent to Developer!", "success"); openUtilityView("requests"); }
};

async function renderUtilReviews(box) {
  const res = await skyApi(`/api/v1/sky/${SKY.slug}/reviews`);
  const rows = (res.ok && res.data.reviews) || [];
  box.innerHTML = `
    <div class="sky-card p-4 space-y-2.5">
      <div class="font-black text-sm">⭐ Submit Review or App Suggestion</div>
      <div class="grid grid-cols-2 gap-2">
        <select id="revKind" class="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold"><option value="review">⭐ App Review</option><option value="suggestion">💡 Suggestion / Kami</option></select>
        <select id="revRating" class="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold"><option value="5">★★★★★ (5)</option><option value="4">★★★★ (4)</option><option value="3">★★★ (3)</option><option value="2">★★ (2)</option><option value="1">★ (1)</option></select>
      </div>
      <textarea id="revMsg" rows="3" placeholder="App kaisa laga ya kya naya feature add karwana chahte ho?" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-bold"></textarea>
      <button onclick="submitReviewItem()" class="rwa-btn-blue text-xs py-3">🚀 Publish</button>
    </div>
    ${rows.map(r => `
      <div class="sky-card p-3.5 space-y-1.5 text-xs">
        <div class="flex justify-between"><span class="font-black">${esc(r.user_name)}</span><span class="text-amber-500 font-black">${"★".repeat(r.rating || 5)}</span></div>
        <div class="text-slate-600">${esc(r.message)}</div>
        ${r.admin_reply ? `<div class="p-2 rounded-lg bg-blue-50 text-blue-900"><b>Admin:</b> ${esc(r.admin_reply)}</div>` : ""}
      </div>`).join("")}`;
}
window.submitReviewItem = async function() {
  const message = document.getElementById("revMsg").value.trim();
  if (!message) return skyToast("Review ya suggestion likhein.", "warning");
  const res = await skyApi(`/api/v1/sky/${SKY.slug}/reviews`, "POST", { user_id: SKY.user ? SKY.user.user_id : "guest", user_name: SKY.user ? SKY.user.name : "Student", kind: document.getElementById("revKind").value, rating: Number(document.getElementById("revRating").value), message });
  if (res.ok) { skyToast("⭐ Thank you for your feedback!", "success"); openUtilityView("reviews"); }
};

async function renderUtilBookmarks(box, bucket = "bookmark") {
  if (!requireLoginPrompt("Bookmarks & Mistake Bank")) { box.innerHTML = ""; return; }
  const res = await skyApi(`/api/v1/sky/${SKY.slug}/bookmarks?user_id=${encodeURIComponent(SKY.user.user_id)}&bucket=${bucket}`);
  const rows = (res.ok && res.data.bookmarks) || [];
  box.innerHTML = `
    <div class="flex gap-2">
      <button onclick="renderUtilBookmarks(document.getElementById('utilityBody'), 'bookmark')" class="flex-1 py-2.5 rounded-xl font-black text-xs border-0 cursor-pointer ${bucket === "bookmark" ? "bg-blue-600 text-white" : "bg-white text-slate-700"}">🔖 Bookmarked</button>
      <button onclick="renderUtilBookmarks(document.getElementById('utilityBody'), 'mistake')" class="flex-1 py-2.5 rounded-xl font-black text-xs border-0 cursor-pointer ${bucket === "mistake" ? "bg-rose-600 text-white" : "bg-white text-slate-700"}">❌ Mistake Bank</button>
    </div>
    ${rows.length ? `<button onclick="practiceSavedBucket('${bucket}')" class="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-black text-xs border-0 cursor-pointer">🚀 Practice These ${rows.length} Questions</button>` : ""}
    ${rows.length ? rows.map(b => `
      <div class="sky-card p-3.5 space-y-2 text-xs">
        <div class="flex justify-between items-center">
          <span class="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 text-[10px] font-black">${esc(b.subject)} • ${esc(b.exam_title)}</span>
          <button onclick="deleteSavedQuestion('${esc(b.q_id)}', '${bucket}')" class="bg-transparent border-0 text-rose-600 font-black cursor-pointer">🗑</button>
        </div>
        <div class="font-bold text-sm">${b.question_en || b.question_hi}</div>
        <div class="p-2 rounded-lg bg-emerald-50 text-emerald-900 font-bold">✅ Ans: ${["A", "B", "C", "D"][b.correct_index || 0]}. ${(b.options_en || [])[b.correct_index || 0] || ""}<div class="font-normal text-slate-600 mt-1">${b.solution || ""}</div></div>
      </div>`).join("") : `<div class="sky-card p-8 text-center text-xs text-slate-400 font-bold">Is folder mein abhi koi question saved nahi hai.</div>`}`;
  window._lastBucketRows = rows;
}
window.deleteSavedQuestion = async function(qid, bucket) {
  SKY.bookmarkedKeySet.delete(String(qid));
  await skyApi(`/api/v1/sky/${SKY.slug}/bookmarks?user_id=${encodeURIComponent(SKY.user.user_id)}&q_id=${encodeURIComponent(qid)}&bucket=${bucket}`, "DELETE");
  renderUtilBookmarks(document.getElementById("utilityBody"), bucket);
};
window.practiceSavedBucket = function(bucket) {
  if (!window._lastBucketRows || !window._lastBucketRows.length) return;
  if (typeof window.launchCustomQuestionsTcs === "function") {
    window.launchCustomQuestionsTcs(
      bucket === "mistake" ? "❌ Mistake Bank Re-Practice" : "🔖 Bookmarked Questions Test",
      window._lastBucketRows,
      Math.max(5, window._lastBucketRows.length)
    );
  }
};

async function renderUtilCreateTest(box) {
  const res = await skyApi(`/api/v1/sky/${SKY.slug}/create-test-questions?count=5`);
  const subs = (res.ok && res.data.subjects) || ["All"];
  box.innerHTML = `
    <div class="sky-card p-4 space-y-3">
      <div class="font-black text-base">✍️ Create Your Own Practice Test</div>
      <div><label class="text-xs font-bold text-slate-600">Select Subject</label>
        <select id="ctSubject" class="w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-bold"><option value="all">All Subjects</option>${subs.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join("")}</select>
      </div>
      <div><label class="text-xs font-bold text-slate-600">Questions Count</label>
        <input id="ctCount" type="number" value="10" min="5" max="50" class="w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-bold">
      </div>
      <button onclick="startCustomCreatedTest()" class="rwa-btn-blue text-sm">🚀 Generate & Start Test</button>
    </div>`;
}
window.startCustomCreatedTest = async function() {
  const sub = document.getElementById("ctSubject").value, cnt = Number(document.getElementById("ctCount").value || 10);
  const res = await skyApi(`/api/v1/sky/${SKY.slug}/create-test-questions?subject=${encodeURIComponent(sub)}&count=${cnt}`);
  const qs = (res.ok && res.data.questions) || [];
  if (!qs.length) return skyToast("Admin Panel -> Question Bank mein questions add karein pehle.", "warning");
  if (typeof window.launchCustomQuestionsTcs === "function") {
    window.launchCustomQuestionsTcs(`✍️ Custom Practice (${sub})`, qs, Math.max(5, qs.length));
  }
};

function renderUtilRankCalculator(box) {
  box.innerHTML = `
    <div class="sky-card p-4 space-y-3">
      <div class="font-black text-base">🏆 Score & Rank Calculator</div>
      <div class="grid grid-cols-2 gap-2.5 text-xs">
        <div><label class="font-bold text-slate-600">Total Questions</label><input id="rcTotal" type="number" value="80" class="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 font-bold"></div>
        <div><label class="font-bold text-slate-600">Correct Answers</label><input id="rcCorr" type="number" value="62" class="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 font-bold"></div>
        <div><label class="font-bold text-slate-600">Wrong Answers</label><input id="rcWrong" type="number" value="10" class="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 font-bold"></div>
        <div><label class="font-bold text-slate-600">Marks (+ / -)</label><select id="rcScheme" class="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 font-bold"><option value="2,0.5">+2 / -0.5 (SSC)</option><option value="2,0.25">+2 / -0.25 (GD)</option><option value="1,0.33">+1 / -0.33 (RRB)</option><option value="2,0">+2 / 0 (No Neg)</option></select></div>
      </div>
      <button onclick="calcExpectedRank()" class="rwa-btn-blue text-sm">Calculate Score & Rank</button>
      <div id="rcResultBox" class="hidden p-4 rounded-2xl bg-blue-50 border border-blue-200 text-center space-y-1"></div>
    </div>`;
}
window.calcExpectedRank = function() {
  const tot = Number(document.getElementById("rcTotal").value || 80), c = Number(document.getElementById("rcCorr").value || 0), w = Number(document.getElementById("rcWrong").value || 0);
  const [pos, neg] = document.getElementById("rcScheme").value.split(",").map(Number);
  const score = Number((c * pos - w * neg).toFixed(2)), maxM = Number((tot * pos).toFixed(1));
  const pct = maxM > 0 ? Math.max(0, Math.min(100, (score / maxM) * 100)) : 0;
  const acc = (c + w) > 0 ? Math.round((c / (c + w)) * 100) : 0;
  const estPerc = Math.min(99.9, Math.max(10, (pct * 1.12))).toFixed(1);
  const res = document.getElementById("rcResultBox");
  res.innerHTML = `<div class="text-2xl font-black text-blue-700">${score} / ${maxM}</div><div class="text-xs font-extrabold text-slate-700">🎯 Accuracy: ${acc}% • 📊 Est. Percentile: ${estPerc}%ile</div><div class="text-xs font-black ${pct >= 75 ? "text-emerald-600" : "text-amber-600"}">${pct >= 75 ? "✅ Selection Safe Zone!" : "⚡ Keep Practicing to cross 75%+"}</div>`;
  res.classList.remove("hidden");
};

async function renderUtilFlashcards(box) {
  const res = await skyApi(`/api/v1/sky/${SKY.slug}/hub/flashcards`);
  SKY.flashcards = (res.ok && res.data.items && res.data.items.length) ? res.data.items : [
    { title: "Profit % Formula", content: "Profit % = (Profit / Cost Price) × 100", category: "Maths" },
    { title: "Article 17 (संविधान)", content: "अस्पृश्यता का अंत (Abolition of Untouchability)", category: "Polity" }
  ];
  SKY.flashIdx = 0;
  drawFlashcard(box);
}
function drawFlashcard(box) {
  const card = SKY.flashcards[SKY.flashIdx];
  box.innerHTML = `
    <div onclick="document.getElementById('fcAnswer').classList.toggle('hidden')" class="sky-card p-6 min-h-[210px] flex flex-col justify-center items-center text-center bg-gradient-to-br from-blue-600 to-indigo-700 text-white cursor-pointer space-y-3">
      <span class="px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-black">${esc(card.category || "Revision")} • ${SKY.flashIdx + 1}/${SKY.flashcards.length}</span>
      <div class="text-lg font-black">${esc(card.title)}</div>
      <div id="fcAnswer" class="hidden p-3 rounded-xl bg-white/15 text-sm font-bold w-full">${esc(card.content || card.subtitle)}</div>
      <div class="text-[10px] opacity-75">👆 Tap card to reveal answer</div>
    </div>
    <div class="grid grid-cols-2 gap-2.5">
      <button onclick="SKY.flashIdx=(SKY.flashIdx-1+SKY.flashcards.length)%SKY.flashcards.length; drawFlashcard(document.getElementById('utilityBody'));" class="py-3 rounded-xl bg-orange-500 text-white font-black text-xs border-0 cursor-pointer">🔁 Dobara Padhna Hai</button>
      <button onclick="SKY.flashIdx=(SKY.flashIdx+1)%SKY.flashcards.length; drawFlashcard(document.getElementById('utilityBody'));" class="py-3 rounded-xl bg-emerald-600 text-white font-black text-xs border-0 cursor-pointer">✅ Yaad Hai (Next)</button>
    </div>`;
}

async function renderUtilHubList(box, hubType) {
  const res = await skyApi(`/api/v1/sky/${SKY.slug}/hub/${hubType}`);
  const rows = (res.ok && res.data.items) || [];
  if (!rows.length) {
    box.innerHTML = `<div class="sky-card p-8 text-center text-xs font-bold text-slate-400">Abhi is section mein data nahi hai. Admin Panel -> PDFs & Cards se add karein.</div>`;
    return;
  }
  window._lastHubRows = rows;
  box.innerHTML = rows.map((it, idx) => `
    <div class="sky-card p-3.5 space-y-1.5">
      <div class="flex justify-between items-center"><span class="px-2 py-0.5 rounded bg-blue-100 text-blue-800 text-[10px] font-black">${esc(it.category || hubType)}</span><span class="text-[10px] text-slate-400">${esc(it.created_at)}</span></div>
      <div class="font-black text-sm">${esc(it.title)}</div>
      ${it.subtitle ? `<div class="text-xs text-slate-600">${esc(it.subtitle)}</div>` : ""}
      ${it.content ? `<div class="text-xs text-slate-500 whitespace-pre-line">${esc(it.content)}</div>` : ""}
      ${it.url ? `<div class="pt-1"><button onclick="openHubItemByIdx(${idx})" class="px-3.5 py-2 rounded-xl bg-blue-600 text-white font-black text-xs border-0 cursor-pointer">📄 View PDF →</button></div>` : ""}
    </div>`).join("");
}
window.openHubItemByIdx = function(idx) {
  const it = (window._lastHubRows || [])[idx];
  if (!it || !it.url) return;
  if (it.url.includes(".pdf") || it.url.includes("drive.google.com")) openFullscreenPdf(it.url, it.title, false);
  else openExternalSmart(it.url);
};

// Global Search
window.openSearchModal = function() {
  document.getElementById("searchModal").classList.add("show");
  const inp = document.getElementById("globalSearchInput");
  inp.value = ""; inp.focus();
  runGlobalSkySearch("");
};

window.runGlobalSkySearch = function(q) {
  const term = String(q || "").trim().toLowerCase();
  const resBox = document.getElementById("globalSearchResults");
  const hits = [];
  SKY.coursesCache.forEach((c, i) => {
    if (!term || (c.course_name || "").toLowerCase().includes(term)) hits.push({ tag: "💻 Batch", title: c.course_name, fn: `closeModalById('searchModal'); switchSkyView('courses'); setTimeout(()=>openCourseByIdx(${i}, false), 250);` });
  });
  SKY.testsCache.series.forEach((s, i) => {
    if (!term || (s.title || "").toLowerCase().includes(term)) hits.push({ tag: "📋 Series", title: s.title, fn: `closeModalById('searchModal'); switchSkyView('tests'); setTimeout(()=>openTestSeriesByIdx(${i}, false), 250);` });
  });
  SKY.testsCache.cbt.forEach((e, i) => {
    if (!term || (e.title || "").toLowerCase().includes(term)) hits.push({ tag: "?? Mock", title: e.title, fn: `closeModalById('searchModal'); launchNativeCbtByIdx(${i});` });
  });
  resBox.innerHTML = hits.length ? hits.slice(0, 15).map(h => `
    <div onclick="${h.fn}" class="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex justify-between items-center gap-2 cursor-pointer">
      <span class="font-bold truncate">${esc(h.title)}</span>
      <span class="px-2 py-0.5 rounded bg-blue-100 text-blue-800 text-[10px] font-black shrink-0">${h.tag}</span>
    </div>`).join("") : `<div class="text-center py-6 text-slate-400 font-bold">Koi match nahi mila (pehle Paid Classes ya Tests open karein).</div>`;
};

// =========================================================================
// 14. APP BOOT & LIVE SERVER PROFILE SYNC
// =========================================================================
(async function initRwaSkyPortal() {
  resolveApiAndSlug();
  loadLocalUser();
  if (!SKY.user && typeof window.rwaIdbGet === "function") {
    try {
      const idbSky = await window.rwaIdbGet("rwa_sky_user_v1");
      if (idbSky && (idbSky.user_id || idbSky.token)) {
        SKY.user = idbSky;
        saveLocalUser();
      } else {
        const idbProf = await window.rwaIdbGet("rwa_user_profile_v2");
        const idbToks = await window.rwaIdbGet("rwa_user_tokens_v2");
        const tok0 = Array.isArray(idbToks) && idbToks[0] ? idbToks[0] : null;
        if (idbProf || tok0) {
          const uid = String((idbProf && (idbProf.userid || idbProf.id)) || (tok0 && tok0.userId) || decodeJwtUid((tok0 && tok0.token) || "") || "");
          if (uid) {
            SKY.user = {
              user_id: uid,
              name: (idbProf && idbProf.name) || (tok0 && tok0.label) || `Student #${uid}`,
              phone: (idbProf && idbProf.phone !== "N/A") ? idbProf.phone : "",
              email: (idbProf && idbProf.email !== "N/A") ? idbProf.email : "",
              token: (tok0 && tok0.token) || "",
              state: (idbProf && idbProf.state !== "N/A") ? idbProf.state : "",
              city: (idbProf && idbProf.district !== "N/A") ? idbProf.district : "",
              category: (idbProf && idbProf.info_1 !== "N/A") ? idbProf.info_1 : "General",
              gender: (idbProf && idbProf.info_2 !== "N/A") ? idbProf.info_2 : "Male",
              saved_password: (idbProf && idbProf.saved_password) || "",
              login_mode: "rwa_v1_otp"
            };
            saveLocalUser();
          }
        }
      }
    } catch {}
  }

  try {
    const idbAttempts = await window.rwaIdbGet("rwa_attempted_tests_full");
    if (idbAttempts && typeof idbAttempts === "object") {
      SKY.attemptedTests = { ...idbAttempts, ...SKY.attemptedTests };
    }
  } catch {}

  if (SKY.user && SKY.user.token) {
    window.USER_TOKENS = [{ id: "utok_init", label: SKY.user.name || "Student", userId: String(SKY.user.user_id || ""), token: SKY.user.token, isAdmin: false }];
    syncRwaCookies(SKY.user.token, SKY.user.user_id);
  }
  refreshUserUiHeaders();
  loadHomeBanners(false);
  startDbMiniAutoSyncLoop();

  if (!SKY.user) {
    openLoginFlow();
  } else {
    loadLocalUserActivities();
    syncWalletAndStatuses().catch(() => {});
    if (SKY.user.token && isJwtExpired(SKY.user.token, 300)) {
      tryRefreshV1SessionToken().catch(() => {});
    }
    syncFullUserProfileFromServerAndSave(true).catch(() => {});
  }

  bootstrapSkyApp().catch(() => {});
  if (typeof window.flushSkyOfflineSubmitQueue === "function") window.flushSkyOfflineSubmitQueue();

  const dl = new URLSearchParams(window.location.search).get("dl");
  if (dl && dl.includes(":")) {
    const [t, v] = dl.split(":", 2);
    handleDeepLinkAction(t, v);
  }
})();
