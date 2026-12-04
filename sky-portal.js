// =========================================================================
// RAJ PROJECT — FINAL UNIFIED RWA SKY PORTAL ENGINE | FILE 2/2: sky-portal.js
// Exact Old Sky Portal Request Headers, Cookies, Auto JWT Numeric UID,
// proplayer.allswbatch22 Primary Proxy, Cloud Token Pool + courseTokenMap,
// Multi-MongoDB Course Vault Auto-Fetch & Live/Backup Test Series Engine
// =========================================================================

const DEFAULT_API_BASE = "https://rwa.godarark224.workers.dev/edge";
const RWA_LIVE_API = "https://rozgarapinew.teachx.in";

// Exact Old RWA Portal Proxies ("allswbatch22" Primary + Dedicated Worker Fallback)
const PROXY_ALL_STREAM = "https://proplayer.allswbatch22.workers.dev/stream?url=";
const PROXY_ALL_RAW = "https://proplayer.allswbatch22.workers.dev/proxy?url=";
const RWA_DEDICATED_WORKER = "https://test.src22420.workers.dev/?url=";

const APP_VERSION_CODE = 910;
const APPX_AES_KEY = CryptoJS.enc.Utf8.parse("638udh3829162018");

// Exact Old RWA Portal CORS-Safe Headers (Web-main/app.js)
const RWA_CORS_SAFE_HEADERS = {
  "Client-Service": "Appx",
  "Auth-Key": "appxapi",
  "source": "website"
};

let NEXT_BUILD_ID = localStorage.getItem("rwa_next_build_id") || "TDvVxPHlB8LGPavKJeaEV";

const SKY = {
  apiBase: "",
  slug: "rwa",
  user: null, // { user_id, name, phone, email, token, state, city, category, gender, target_exam, login_mode }
  guestMode: false,
  boot: null,
  wallet: { coins: 0, refer_code: "", total_earned: 0, total_spent: 0, referrals_count: 0 },
  banners: [],
  bannerIdx: 0,
  bannerTimer: null,
  activeView: "home",
  viewStack: [],
  categoryFilter: "ALL",
  // Exact Old app.js Cloud Token Pool & Course-to-Token Binding
  cloudTokensCache: [],
  cloudTokensTs: 0,
  courseTokenMap: {},
  // Courses state
  coursesCache: [],
  combosCache: [],
  courseNav: {
    level: "list", course: null, tree: null,
    subjects: [], topics: [], subjectId: "", topicId: "",
    lectures: [], statusFilter: "all"
  },
  lectureStatuses: {},
  // Tests state
  testsCache: { series: [], cbt: [], filterMode: "all" },
  testNav: { level: "list", series: null, folders: [], folderId: "", titles: [] },
  // Player state
  player: { hls: null, lec: null, list: [], course: null, cachedEdgeTok: "", saveInterval: null },
  // Checkout state (Exact index(14) + Coins)
  checkout: { item: null, basePrice: 0, couponCode: "", couponDisc: 0, coinsUsed: 0, coinsDisc: 0, finalPrice: 0, lastUpiLabel: "UPI_1" },
  // CBT state
  cbt: { exam: null, questions: [], idx: 0, answers: {}, marked: {}, lang: "en", secLeft: 0, timer: null, submitted: false, lastRes: null },
  // Login & misc state
  loginMode: "password", // password | otp | token
  downloadsTab: "videos",
  notificationsCache: [],
  progressCache: null,
  flashcards: [],
  flashIdx: 0
};

// =========================================================================
// 1. CORE HELPERS, COOKIES, EXACT OLD RWA FETCH + ALLSWBATCH22 PROXY
// =========================================================================
function esc(s) {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function getDeviceId() {
  let id = localStorage.getItem("rwa_sky_device_id");
  if (!id) {
    id = "dev_" + Math.random().toString(36).slice(2, 10) + "_" + Date.now().toString(36);
    localStorage.setItem("rwa_sky_device_id", id);
  }
  return id;
}

function resolveApiAndSlug() {
  const qs = new URLSearchParams(window.location.search);
  const qSlug = (qs.get("u") || qs.get("slug") || "").trim();
  const qApi = (qs.get("api") || "").trim();
  const qRef = (qs.get("ref") || "").trim().toUpperCase();
  if (qRef) localStorage.setItem("rwa_sky_pending_ref", qRef);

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

/**
 * Backend API Caller — ALWAYS bypasses browser disk/304 cache using `_t` + `cache: "no-store"`
 */
async function skyApi(path, method = "GET", body = null) {
  let fullPath = path;
  if (method === "GET") {
    const sep = fullPath.includes("?") ? "&" : "?";
    fullPath = `${fullPath}${sep}_t=${Date.now()}`;
  }
  const url = `${SKY.apiBase}${fullPath}`;
  const headers = { Accept: "application/json", "Cache-Control": "no-cache" };
  if (SKY.user && SKY.user.token) headers["X-User-Token"] = SKY.user.token;
  const opts = { method, headers, cache: "no-store" };
  if (body !== null && method !== "GET") {
    headers["Content-Type"] = "application/json";
    opts.body = JSON.stringify(body);
  }
  const r = await fetch(url, opts);
  const data = await r.json().catch(() => ({ ok: false, message: `HTTP ${r.status}` }));
  return { ok: r.ok && data.ok !== false, status: r.status, data };
}

function decodeJwtPayload(jwt) {
  if (!jwt || typeof jwt !== "string") return null;
  try {
    const parts = jwt.trim().split(".");
    if (parts.length < 2) return null;
    const b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const jsonStr = decodeURIComponent(atob(b64).split("").map(c => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2)).join(""));
    return JSON.parse(jsonStr);
  } catch { return null; }
}

function decodeJwtUid(jwt) {
  const p = decodeJwtPayload(jwt);
  if (!p) return "";
  if (p.id || p.userid || p.user_id) return String(p.id || p.userid || p.user_id);
  if (p.session) {
    const inner = decodeJwtPayload(p.session);
    if (inner && (inner.id || inner.userid || inner.user_id)) return String(inner.id || inner.userid || inner.user_id);
  }
  return "";
}

function isJwtExpired(jwt, graceSec = 30) {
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

function unwrapOriginalUrl(u) {
  if (!u) return "";
  try {
    const parsed = new URL(u);
    if (parsed.hostname.includes("workers.dev") && parsed.searchParams.has("url")) {
      return decodeURIComponent(parsed.searchParams.get("url"));
    }
  } catch {}
  return u;
}

function hydrateCloudTokensArray(rawArr) {
  if (!Array.isArray(rawArr)) return;
  SKY.cloudTokensCache = rawArr
    .filter(t => t && t.token && !isJwtExpired(t.token))
    .map((t, idx) => ({
      id: `cloud_${idx}`,
      label: "Cloud Server",
      userId: String(decodeJwtUid(t.token) || t.userId || t.id || ""),
      token: String(t.token).trim(),
      isCloudPool: true
    }));
  SKY.cloudTokensTs = Date.now();
}

async function fetchCloudTokensPool(force = false) {
  if (!force && SKY.cloudTokensCache.length && (Date.now() - SKY.cloudTokensTs < 120000)) {
    return SKY.cloudTokensCache;
  }
  try {
    const res = await skyApi(`/api/v1/sky/${SKY.slug}/cloud-tokens`);
    if (res.ok && Array.isArray(res.data.tokens)) {
      hydrateCloudTokensArray(res.data.tokens);
      return SKY.cloudTokensCache;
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
              label: t.label || "My Account",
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

async function getAllTokensForCourses(skipRemoteFetch = false) {
  const list = [];
  if (SKY.user && SKY.user.token && !isJwtExpired(SKY.user.token)) {
    list.push({
      id: "user_own",
      label: SKY.user.name || "My Account",
      userId: String(decodeJwtUid(SKY.user.token) || SKY.user.user_id || ""),
      token: String(SKY.user.token).trim(),
      isCloudPool: false
    });
  }
  getLegacySavedLocalTokens().forEach(t => list.push(t));
  const pool = skipRemoteFetch ? (SKY.cloudTokensCache || []) : await fetchCloudTokensPool(false);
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
  return { token: "", userId: (SKY.user && SKY.user.user_id) || "4756316" };
}

function isRwaJsonAuthRejected(j) {
  if (!j || typeof j !== "object") return false;
  const st = String(j.status || "");
  const msg = String(j.message || j.msg || "").toLowerCase();
  return st === "401" || st === "403" || msg.includes("invalid token") || msg.includes("unauthorized") || msg.includes("token expired");
}

/**
 * Exact Old Sky Portal Request Engine (Detailed Status):
 * 1. Direct fetch to rozgarapinew.teachx.in with exact Appx headers & auto numeric JWT UID.
 * 2. Stops immediately on HTTP 401/403 OR JSON status 401 (Zero 403 proxy spam!).
 * 3. On CORS/network error: uses `proplayer.allswbatch22.workers.dev/proxy?url=` FIRST.
 * 4. Dedicated cookie worker (`test.src22420.workers.dev`) ONLY for Next.js terms/attempt JSON.
 */
async function rwaLiveGetRaw(endpoint, customToken = null, customUid = null, opts = {}) {
  const useCookieWorker = Boolean(opts.useCookieWorker);
  const allowProxyOnError = opts.allowProxy !== false;

  let tok = customToken !== null ? String(customToken || "").trim() : ((SKY.user && SKY.user.token) || "");
  const jwtUid = tok ? decodeJwtUid(tok) : "";
  let uid = jwtUid || (customUid !== null ? String(customUid || "").trim() : ((SKY.user && SKY.user.user_id) || "4756316"));
  const fullUrl = endpoint.startsWith("http") ? endpoint : `${RWA_LIVE_API}${endpoint}`;

  if (tok && isJwtExpired(tok)) return { data: null, authRejected: true };
  if (tok) syncRwaCookies(tok, uid);

  const reqHeaders = { ...RWA_CORS_SAFE_HEADERS, "User-ID": uid };
  if (tok) reqHeaders["Authorization"] = tok;

  // 1. Direct Fetch (Exact Old Web-main/app.js behavior)
  if (!useCookieWorker) {
    try {
      const res = await fetch(fullUrl, { headers: reqHeaders, cache: "no-store" });
      if (res.status === 401 || res.status === 403) {
        return { data: null, authRejected: true };
      }
      if (res.ok) {
        const j = await res.json().catch(() => null);
        if (isRwaJsonAuthRejected(j)) return { data: null, authRejected: true };
        return { data: j, authRejected: false };
      }
      if (res.status < 500) return { data: null, authRejected: false };
    } catch {
      // Network/CORS block -> fall through to allswbatch22 proxy
    }
  }

  if (!allowProxyOnError) return { data: null, authRejected: false };

  // 2. Primary Proxy: proplayer.allswbatch22.workers.dev/proxy?url=
  if (!useCookieWorker) {
    try {
      const pUrl = `${PROXY_ALL_RAW}${encodeURIComponent(fullUrl)}`;
      const pRes = await fetch(pUrl, { headers: reqHeaders, cache: "no-store" });
      if (pRes.status === 401 || pRes.status === 403) return { data: null, authRejected: true };
      if (pRes.ok) {
        const j = await pRes.json().catch(() => null);
        if (isRwaJsonAuthRejected(j)) return { data: null, authRejected: true };
        return { data: j, authRejected: false };
      }
    } catch {}
  }

  // 3. Secondary Cookie Worker (for Next.js terms.json / cookie-only routes)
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
  const res = await rwaLiveGetRaw(endpoint, customToken, customUid, opts);
  return res.data;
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

function extractQualitiesFromItem(item) {
  const rawMap = {};
  function normQ(lbl) {
    const s = String(lbl || "").toLowerCase();
    for (const q of ["1080", "720", "480", "360", "240", "144"]) if (s.includes(q)) return q + "p";
    return "";
  }
  function addCand(rawQual, encPath, isM3u8Pri) {
    const u = decryptAppX(encPath);
    if (!u || !u.startsWith("http") || u.includes("playlist_eof.m3u8")) return;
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
  if (decFile) {
    if (decFile.startsWith("http") && !decFile.includes("playlist_eof.m3u8")) addCand("720p", decFile, decFile.includes(".m3u8"));
    else if (!decFile.startsWith("http") && decFile.length >= 10 && decFile.length <= 15) rawMap["720p"] = decFile;
  }
  const sorted = {};
  ["1080p", "720p", "480p", "360p", "240p", "144p"].forEach(k => { if (rawMap[k]) sorted[k] = rawMap[k]; });
  Object.keys(rawMap).forEach(k => { if (!sorted[k]) sorted[k] = rawMap[k]; });
  return sorted;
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

function fmtMS(sec) {
  sec = Math.max(0, Math.floor(sec || 0));
  return `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
}

function openExternalSmart(url) {
  if (!url) return;
  let u = String(url).trim();
  if (u.startsWith("@")) u = "https://t.me/" + u.slice(1);
  else if (!/^https?:|^upi:/i.test(u)) u = "https://" + u;
  if (window.AppInventor) window.AppInventor.setWebViewString("[EXT]" + u);
  else window.open(u, "_blank");
}

function saveLocalUser() {
  if (SKY.user) localStorage.setItem("rwa_sky_user_v1", JSON.stringify(SKY.user));
  else localStorage.removeItem("rwa_sky_user_v1");
}

function loadLocalUser() {
  try {
    const raw = localStorage.getItem("rwa_sky_user_v1");
    if (raw) SKY.user = JSON.parse(raw);
  } catch {}
}

function requireLoginPrompt(actionName = "yeh feature") {
  if (SKY.user && SKY.user.user_id) return true;
  showSkyAlert(
    "🔐 Login Required",
    `${esc(actionName)} use karne ke liye kripya login karein.`,
    `<button onclick="closeModalById('skyAlertModal')" class="flex-1 py-2.5 rounded-xl bg-slate-200 text-slate-800 font-black text-xs border-0 cursor-pointer">Cancel</button>
     <button onclick="closeModalById('skyAlertModal'); openLoginFlow()" class="rwa-btn-blue flex-1 text-xs py-2.5">Login Now</button>`
  );
  return false;
}

// =========================================================================
// 2. BOOTSTRAP, MAINTENANCE, VERSION UPDATE & BACKUP POPUP (10 & 13)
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
    document.getElementById("profVersionText").textContent = `version ${ver.latest_version_name || "9.1.0"} (${APP_VERSION_CODE})`;
    if (ver.force_update || ver.soft_update) {
      document.getElementById("updateVerBadge").textContent = `v${ver.latest_version_name}`;
      document.getElementById("updateNotesText").textContent = ver.release_notes || "New features and bug fixes!";
      const dl = document.getElementById("updateDownloadLink");
      if (ver.update_url) { dl.href = ver.update_url; dl.classList.remove("hidden"); }
      else dl.classList.add("hidden");
      document.getElementById("updateLaterBtn").classList.toggle("hidden", Boolean(ver.force_update));
      document.getElementById("updateModal").classList.add("show");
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
  } catch (e) {
    console.warn("Bootstrap warning:", e);
  }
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
    [1, 2].forEach(n => {
      const img = document.getElementById(`loginLogo${n}`);
      const fb = document.getElementById(`loginLogoFallback${n}`);
      if (img) { img.src = br.logo_url; img.classList.remove("hidden"); }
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
// 3. 2-STEP LIVE RWA LOGIN (PASSWORD / OTP / DIRECT TOKEN — EXACT OLD FLOW)
// =========================================================================
window.openLoginFlow = function() {
  document.getElementById("loginStep2").classList.remove("show");
  document.getElementById("loginStep1").classList.add("show");
  if (SKY.user && (SKY.user.phone || SKY.user.email)) {
    const inp = document.getElementById("loginIdInput");
    if (inp && !inp.value) inp.value = SKY.user.phone || SKY.user.email;
  }
  const pendingRef = localStorage.getItem("rwa_sky_pending_ref") || "";
  const refInp = document.getElementById("loginRefCode");
  if (refInp && pendingRef && !refInp.value) refInp.value = pendingRef;
};

window.enterGuestPreview = function() {
  SKY.guestMode = true;
  document.getElementById("loginStep1").classList.remove("show");
  document.getElementById("loginStep2").classList.remove("show");
  refreshUserUiHeaders();
  loadHomeBanners();
};

window.goToLoginStep2 = function() {
  const idVal = (document.getElementById("loginIdInput").value || "").trim();
  if (!idVal) return skyToast("Kripya Phone Number ya Email dalein.", "warning");
  SKY.loginMode = "password";
  document.getElementById("loginStep2HeaderTxt").textContent = "Login via Password";
  document.getElementById("loginWelcomeSub").textContent = `Welcome, ${idVal}`;
  document.getElementById("passInputGroup").classList.remove("hidden");
  document.getElementById("otpInputGroup").classList.add("hidden");
  document.getElementById("tokenInputGroup").classList.add("hidden");
  document.getElementById("loginErrBox").classList.add("hidden");
  document.getElementById("loginStep1").classList.remove("show");
  document.getElementById("loginStep2").classList.add("show");
  setTimeout(() => document.getElementById("loginPassInput")?.focus(), 100);
};

window.backToLoginStep1 = function() {
  document.getElementById("loginStep2").classList.remove("show");
  document.getElementById("loginStep1").classList.add("show");
};

window.openDirectTokenMode = function() {
  SKY.loginMode = "token";
  document.getElementById("loginStep2HeaderTxt").textContent = "Login via Direct Token";
  document.getElementById("loginWelcomeSub").textContent = "Paste your active RWA JWT token";
  document.getElementById("passInputGroup").classList.add("hidden");
  document.getElementById("otpInputGroup").classList.add("hidden");
  document.getElementById("tokenInputGroup").classList.remove("hidden");
  document.getElementById("loginErrBox").classList.add("hidden");
  document.getElementById("loginStep1").classList.remove("show");
  document.getElementById("loginStep2").classList.add("show");
};

window.togglePassVisibility = function() {
  const inp = document.getElementById("loginPassInput");
  if (inp) inp.type = inp.type === "password" ? "text" : "password";
};

window.toggleOtpLoginSubmode = function() {
  if (SKY.loginMode === "otp") {
    SKY.loginMode = "password";
    document.getElementById("loginStep2HeaderTxt").textContent = "Login via Password";
    document.getElementById("passInputGroup").classList.remove("hidden");
    document.getElementById("otpInputGroup").classList.add("hidden");
  } else {
    SKY.loginMode = "otp";
    document.getElementById("loginStep2HeaderTxt").textContent = "Login via OTP";
    document.getElementById("passInputGroup").classList.add("hidden");
    document.getElementById("otpInputGroup").classList.remove("hidden");
  }
};

window.sendSkyOtp = async function() {
  const phone = (document.getElementById("loginIdInput").value || "").replace(/\D/g, "").slice(-10);
  if (phone.length !== 10) return skyToast("10-digit mobile number Step 1 mein dalein.", "warning");
  const btn = document.getElementById("btnSendOtp");
  btn.disabled = true; btn.textContent = "Sending...";
  try {
    let sent = false;
    for (const ep of [`/get/sendotp?phone=${encodeURIComponent(phone)}`, `/get/otplogin?phone=${encodeURIComponent(phone)}`]) {
      const j = await rwaLiveGet(ep, "", "-1", { allowProxy: true });
      if (j && (Number(j.status) === 200 || j.status === true || /otp|sent|success/i.test(String(j.message || j.msg || "")))) {
        sent = true; break;
      }
    }
    skyToast(sent ? `📲 +91 ${phone} par OTP bhej diya gaya hai!` : "OTP request sent (check SMS).", sent ? "success" : "info");
  } catch {
    skyToast("OTP request sent.", "info");
  } finally {
    btn.disabled = false; btn.textContent = "Resend";
  }
};

async function fetchRwaLiveUserDetails(token, uid) {
  if (!token || !uid || isJwtExpired(token)) return null;
  const j = await rwaLiveGet(`/get/get_user_dt?userid=${encodeURIComponent(uid)}`, token, uid, { allowProxy: true });
  if (j && Number(j.status) === 200 && Array.isArray(j.data) && j.data.length > 0) return j.data[0];
  return null;
}

async function postRwaPasswordLogin(phoneOrEmail, password) {
  const fd = new URLSearchParams({
    email: phoneOrEmail, phone: phoneOrEmail, username: phoneOrEmail,
    password, devicetoken: "", mydeviceid: ""
  });
  for (const ep of ["/post/userLogin", "/get/login", "/post/login"]) {
    const fullUrl = `${RWA_LIVE_API}${ep}`;
    try {
      const r = await fetch(fullUrl, {
        method: "POST",
        headers: { ...RWA_CORS_SAFE_HEADERS, "Content-Type": "application/x-www-form-urlencoded" },
        body: fd.toString()
      });
      const j = await r.json().catch(() => ({}));
      if (j && Number(j.status) === 200 && j.data && (j.data.token || j.data.jwt)) return j.data;
    } catch {}
    try {
      const r = await fetch(`${PROXY_ALL_RAW}${encodeURIComponent(fullUrl)}`, {
        method: "POST",
        headers: { ...RWA_CORS_SAFE_HEADERS, "Content-Type": "application/x-www-form-urlencoded" },
        body: fd.toString()
      });
      const j = await r.json().catch(() => ({}));
      if (j && Number(j.status) === 200 && j.data && (j.data.token || j.data.jwt)) return j.data;
    } catch {}
  }
  return null;
}

window.submitSkyLogin = async function() {
  const errBox = document.getElementById("loginErrBox");
  const btn = document.getElementById("btnFinalLogin");
  errBox.classList.add("hidden");
  btn.disabled = true; btn.textContent = "Verifying...";

  const idVal = (document.getElementById("loginIdInput").value || "").trim();
  const refCode = (document.getElementById("loginRefCode").value || "").trim().toUpperCase();

  try {
    let token = "", uid = "", name = "", email = "", phone = idVal;
    let stateStr = "", cityStr = "", catStr = "General", genderStr = "Male";

    if (SKY.loginMode === "token") {
      token = (document.getElementById("loginJwtInput").value || "").trim().replace(/^["']|["']$/g, "").replace(/^Authorization:\s*/i, "").trim();
      uid = decodeJwtUid(token);
      if (!token || !uid) throw new Error("Valid JWT token paste karein.");
      if (isJwtExpired(token)) throw new Error("Yeh JWT Token expire ho chuka hai!");
      const uDet = await fetchRwaLiveUserDetails(token, uid);
      if (!uDet) throw new Error("Token verify nahi hua (expired ya invalid hai).");
      name = uDet.name || `Student #${uid}`;
      email = uDet.email || "";
      phone = uDet.phone || "";
      stateStr = uDet.state || "";
      cityStr = uDet.district || "";
      catStr = uDet.info_1 || "General";
      genderStr = uDet.info_2 || "Male";
    } else if (SKY.loginMode === "otp") {
      const otp = (document.getElementById("loginOtpInput").value || "").trim();
      if (otp.length < 4) throw new Error("4-digit OTP enter karein.");
      const ph = idVal.replace(/\D/g, "").slice(-10);
      let loginObj = null;
      for (const ep of [
        `/get/otpverify?useremail=${encodeURIComponent(ph)}&otp=${encodeURIComponent(otp)}&device_type=WEB&mydeviceid=&extra_details=1`,
        `/get/verify_login_otp?username=${encodeURIComponent(ph)}&otp=${encodeURIComponent(otp)}&mydeviceid=&extra_details=1`,
        `/get/verify_login_otp?phone=${encodeURIComponent(ph)}&otp=${encodeURIComponent(otp)}`
      ]) {
        const j = await rwaLiveGet(ep, "", "-1", { allowProxy: true });
        if (j && (Number(j.status) === 200 || j.status === true || j.user || j.token)) {
          const cands = [j.user, Array.isArray(j.data) ? j.data[0] : j.data, j].filter(c => c && typeof c === "object");
          for (const c of cands) {
            const t = c.token || c.jwt || j.token || j.jwt || "";
            if (t && t.length > 10) { loginObj = { ...c, token: t.trim() }; break; }
          }
          if (loginObj) break;
        }
      }
      if (!loginObj || !loginObj.token) throw new Error("Galat ya expired OTP! Dobara try karein.");
      token = loginObj.token;
      uid = String(decodeJwtUid(token) || loginObj.userid || loginObj.id || ph);
      const uDet = (await fetchRwaLiveUserDetails(token, uid)) || loginObj;
      name = uDet.name || `Student ${ph.slice(-4)}`;
      email = uDet.email || "";
      phone = uDet.phone || ph;
      stateStr = uDet.state || "";
      cityStr = uDet.district || "";
      catStr = uDet.info_1 || "General";
      genderStr = uDet.info_2 || "Male";
    } else {
      const pass = (document.getElementById("loginPassInput").value || "").trim();
      if (!pass) throw new Error("Password enter karein.");
      if (pass.startsWith("eyJ")) {
        token = pass; uid = decodeJwtUid(token) || idVal;
        const uDet = await fetchRwaLiveUserDetails(token, uid);
        name = (uDet && uDet.name) || `Student #${uid}`;
        if (uDet) { email = uDet.email || ""; phone = uDet.phone || phone; stateStr = uDet.state || ""; cityStr = uDet.district || ""; }
      } else {
        const loginData = await postRwaPasswordLogin(idVal, pass);
        if (loginData) {
          token = loginData.token || loginData.jwt;
          uid = String(decodeJwtUid(token) || loginData.userid || loginData.id);
          const uDet = (await fetchRwaLiveUserDetails(token, uid)) || loginData;
          name = uDet.name || idVal;
          email = uDet.email || (idVal.includes("@") ? idVal : "");
          phone = uDet.phone || idVal;
          stateStr = uDet.state || "";
          cityStr = uDet.district || "";
          catStr = uDet.info_1 || "General";
          genderStr = uDet.info_2 || "Male";
        } else {
          uid = idVal.replace(/\s+/g, "").toLowerCase();
          name = idVal.includes("@") ? idVal.split("@")[0] : `Student ${idVal.slice(-4)}`;
          email = idVal.includes("@") ? idVal : "";
          phone = idVal;
          skyToast("ℹ️ Portal Mode login (RWA live batches ke liye OTP ya sahi RWA password/token use karein)", "warning");
        }
      }
    }

    if (token) syncRwaCookies(token, uid);

    const reg = await skyApi(`/api/v1/sky/${SKY.slug}/session-register`, "POST", {
      user_id: uid, name, phone, jwt_token: token,
      device_id: getDeviceId(), device_info: navigator.userAgent.slice(0, 80), referred_by: refCode
    });
    if (reg.data && reg.data.banned) throw new Error(reg.data.message || "Account banned.");

    SKY.user = {
      user_id: uid, name, phone, email, token,
      state: stateStr, city: cityStr, category: catStr, gender: genderStr,
      target_exam: "SSC GD", login_mode: token ? "rwa_live" : SKY.loginMode
    };
    if (reg.ok && reg.data.wallet) SKY.wallet = reg.data.wallet;

    const profRes = await skyApi(`/api/v1/sky/${SKY.slug}/profile?user_id=${encodeURIComponent(uid)}`);
    if (profRes.ok && profRes.data.profile && profRes.data.profile.name) {
      SKY.user = { ...profRes.data.profile, ...SKY.user, token };
    } else {
      await skyApi(`/api/v1/sky/${SKY.slug}/profile`, "POST", SKY.user);
    }

    saveLocalUser();
    SKY.cloudTokensTs = 0;
    localStorage.removeItem("rwa_sky_pending_ref");
    document.getElementById("loginStep1").classList.remove("show");
    document.getElementById("loginStep2").classList.remove("show");
    refreshUserUiHeaders();
    await bootstrapSkyApp();
    await syncWalletAndStatuses();
    await loadHomeBanners();
    if (SKY.activeView === "courses") loadCoursesList();
    else if (SKY.activeView === "tests") loadTestsList(SKY.testsCache.filterMode);
    skyToast(`✅ Welcome ${SKY.user.name}! ${token ? "(Live RWA Synced)" : ""}`, "success");
  } catch (e) {
    errBox.textContent = "❌ " + (e.message || "Login failed");
    errBox.classList.remove("hidden");
  } finally {
    btn.disabled = false; btn.textContent = "Continue";
  }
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
  SKY.user = null;
  SKY.guestMode = false;
  SKY.courseTokenMap = {};
  saveLocalUser();
  SKY.wallet = { coins: 0, refer_code: "" };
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
  document.getElementById("homeCoinCount").textContent = SKY.wallet.coins || 0;
  document.getElementById("drawerAvatarChar").textContent = initial;
  document.getElementById("drawerUserName").textContent = u.name || "Guest User";
  document.getElementById("drawerUserSub").textContent = u.phone || u.email || "Login for full sync";
  document.getElementById("profAvatarChar").textContent = initial;
  document.getElementById("profTopName").textContent = u.name || "Guest";
  document.getElementById("profFullName").textContent = u.name || "--";
  document.getElementById("profPhone").textContent = u.phone || "--";
  document.getElementById("profEmail").textContent = u.email || "--";
  document.getElementById("profLoginMode").textContent = hasLiveTok ? "🟢 Live RWA + Vault" : (u.user_id ? "Portal Account" : "Guest");
  document.getElementById("profState").textContent = u.state || "--";
  document.getElementById("profCity").textContent = u.city || "--";
  document.getElementById("profCategory").textContent = u.category || "--";
  document.getElementById("profGender").textContent = u.gender || "--";
  document.getElementById("profTargetExam").textContent = u.target_exam || "SSC GD";
  document.getElementById("profCoinsVal").textContent = SKY.wallet.coins || 0;
  try {
    const last = JSON.parse(localStorage.getItem("rwa_sky_last_watched") || "null");
    const strip = document.getElementById("homeContinueStrip");
    if (last && last.title) {
      document.getElementById("continueClassTitle").textContent = last.title;
      strip.classList.remove("hidden");
    } else strip.classList.add("hidden");
  } catch {}
}

async function syncWalletAndStatuses() {
  if (!SKY.user) return;
  const [wRes, sRes] = await Promise.all([
    skyApi(`/api/v1/sky/${SKY.slug}/wallet?user_id=${encodeURIComponent(SKY.user.user_id)}`),
    skyApi(`/api/v1/sky/${SKY.slug}/lecture-status?user_id=${encodeURIComponent(SKY.user.user_id)}`)
  ]);
  if (wRes.ok && wRes.data.wallet) SKY.wallet = wRes.data.wallet;
  if (sRes.ok && sRes.data.statuses) SKY.lectureStatuses = sRes.data.statuses;
  refreshUserUiHeaders();
}

// =========================================================================
// 4. VIEW ROUTER, TOP BAR, DRAWER, DARK MODE & SHARE
// =========================================================================
const VIEW_META = {
  home: { id: "viewHome", title: "", pill: "home", isRoot: true },
  courses: { id: "viewCourses", title: "Paid Classes", pill: "courses", isRoot: false },
  tests: { id: "viewTests", title: "Paid Test Series", pill: "tests", isRoot: false },
  progress: { id: "viewProgress", title: "Progress Report", pill: "", isRoot: false },
  notifications: { id: "viewNotifications", title: "Notifications", pill: "", isRoot: false },
  downloads: { id: "viewDownloads", title: "Downloads", pill: "", isRoot: false },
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

  if (view === "courses") loadCoursesList();
  else if (view === "tests") loadTestsList(subArg || "all");
  else if (view === "progress") loadProgressReport();
  else if (view === "notifications") loadNotificationsFeed();
  else if (view === "downloads") renderDownloadsList();
  else if (view === "profile") { syncWalletAndStatuses(); refreshUserUiHeaders(); }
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
  if (document.getElementById("skyPlayerOverlay").classList.contains("show")) { closeSkyPlayer(); return; }
  if (document.getElementById("skyCbtOverlay").classList.contains("show")) { exitSkyCbt(); return; }
  if (SKY.activeView !== "home") handleTopLeftAction();
});

window.toggleSideDrawer = function(show) { document.getElementById("skyDrawerBackdrop").classList.toggle("show", Boolean(show)); };
window.drawerGo = function(view) { toggleSideDrawer(false); switchSkyView(view); };
window.drawerUtil = function(util) { toggleSideDrawer(false); openUtilityView(util); };
window.onExamCategoryChange = function(val) { SKY.categoryFilter = val || "ALL"; skyToast(`Filter: ${val === "ALL" ? "All Exams" : val}`, "info"); };
window.toggleDarkMode = function() {
  const on = document.body.classList.toggle("dark-mode");
  localStorage.setItem("rwa_sky_dark", on ? "1" : "0");
  toggleSideDrawer(false);
};
if (localStorage.getItem("rwa_sky_dark") === "1") document.body.classList.add("dark-mode");

window.shareSkyApp = async function() {
  const refPart = SKY.wallet.refer_code ? `&ref=${encodeURIComponent(SKY.wallet.refer_code)}` : "";
  const url = `${window.location.origin}${window.location.pathname}?u=${encodeURIComponent(SKY.slug)}${refPart}`;
  const text = `🎓 RWA Sky Portal join karo! Free Mock Tests, Paid Batches & PDF Notes.\n${SKY.wallet.refer_code ? `Use Refer Code: ${SKY.wallet.refer_code} (Bonus Coins milenge!)\n` : ""}${url}`;
  if (navigator.share) { try { await navigator.share({ title: "RWA Sky Portal", text, url }); return; } catch {} }
  try { await navigator.clipboard.writeText(text); skyToast("🔗 Share link + Refer Code copied!", "success"); } catch { openExternalSmart(`https://wa.me/?text=${encodeURIComponent(text)}`); }
};

// =========================================================================
// 5. HOME AUTO-PRIORITY BANNER CAROUSEL (Newest Course/Test/Banner First!)
// =========================================================================
async function loadHomeBanners() {
  const res = await skyApi(`/api/v1/sky/${SKY.slug}/banners`);
  if (!res.ok || !Array.isArray(res.data.banners) || !res.data.banners.length) return;
  SKY.banners = res.data.banners;
  SKY.bannerIdx = 0;
  renderActiveBanner();
  if (SKY.bannerTimer) clearInterval(SKY.bannerTimer);
  if (SKY.banners.length > 1) {
    SKY.bannerTimer = setInterval(() => {
      SKY.bannerIdx = (SKY.bannerIdx + 1) % SKY.banners.length;
      renderActiveBanner();
    }, 4500);
  }
}

function renderActiveBanner() {
  const b = SKY.banners[SKY.bannerIdx];
  const box = document.getElementById("homeBannerCarousel");
  const dots = document.getElementById("homeBannerDots");
  if (!b || !box) return;

  const hasImg = b.image_url && b.image_url.startsWith("http");
  const flashHtml = (b.flash_sale_ends_ts && b.flash_sale_ends_ts > Math.floor(Date.now() / 1000))
    ? `<span class="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-black ml-1">🔥 SALE LIVE</span>` : "";

  box.innerHTML = hasImg
    ? `<img src="${esc(b.image_url)}" class="w-full h-full object-cover" onerror="this.style.display='none'">
       <div class="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/85 via-black/40 to-transparent text-white">
         <span class="px-2 py-0.5 rounded bg-amber-400 text-slate-900 text-[9px] font-black">${esc(b.badge)}</span>${flashHtml}
         <div class="font-black text-sm mt-1 truncate">${esc(b.title)}</div>
         <div class="text-[11px] opacity-85 truncate">${esc(b.subtitle)}</div>
       </div>`
    : `<div class="w-full h-full p-5 flex flex-col justify-center items-center text-center text-white bg-gradient-to-br from-blue-700 via-indigo-700 to-slate-900">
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
  if (!b) return;
  handleDeepLinkAction(b.action_type, b.action_value);
};

function handleDeepLinkAction(actionType, actionVal) {
  const t = String(actionType || "").toLowerCase();
  const v = String(actionVal || "").trim();
  if (t === "course" && v) { switchSkyView("courses"); setTimeout(() => openCourseById(v), 450); }
  else if (t === "test_series" && v) { switchSkyView("tests"); setTimeout(() => openTestSeriesById(v), 450); }
  else if (t === "test" && v) { switchSkyView("tests"); setTimeout(() => openTestExamById(v), 450); }
  else if (t === "tab" && v) { if (VIEW_META[v]) switchSkyView(v); else openUtilityView(v); }
  else if (t === "url" && v) openExternalSmart(v);
}

// =========================================================================
// 6. PAID CLASSES (EXACT OLD SKY PORTAL MULTI-TOKEN + AUTO COURSE VAULT)
// =========================================================================
async function loadCoursesList() {
  SKY.courseNav = { level: "list", course: null, tree: null, subjects: [], topics: [], subjectId: "", topicId: "", lectures: [], statusFilter: "all" };
  document.getElementById("coursesCrumb").textContent = "All Purchased Courses + Course Vault";
  document.getElementById("coursesHeading").textContent = "Paid Classes";
  document.getElementById("coursesBackBtn").classList.add("hidden");
  document.getElementById("lectureStatusFilters").classList.add("hidden");

  const body = document.getElementById("coursesListBody");
  body.innerHTML = `<div class="sky-card p-8 text-center text-xs font-bold text-slate-500">🔄 Fetching Your Live RWA Batches & Course Vault...</div>`;

  const uid = SKY.user ? SKY.user.user_id : "";
  const tok = (SKY.user && SKY.user.token && !isJwtExpired(SKY.user.token)) ? SKY.user.token : "";

  // Step 1: Single Backend Call returns Course Vault + Access Rules + Enrollments + Cloud Token Pool (Zero 404!)
  const res = await skyApi(`/api/v1/sky/${SKY.slug}/paid-courses?user_id=${encodeURIComponent(uid)}&token=${encodeURIComponent(tok)}`);

  if (res.ok && Array.isArray(res.data.cloud_tokens)) {
    hydrateCloudTokensArray(res.data.cloud_tokens);
  }

  let userTokenExpired = Boolean(
    (SKY.user && SKY.user.token && isJwtExpired(SKY.user.token)) ||
    (res.ok && res.data.user_token_status === "expired")
  );

  const rulesMap = (res.ok && res.data.access_rules) || {};
  const enrolledMap = (res.ok && res.data.enrollments) || {};
  const map = new Map();
  const seenNames = new Set();

  // Add Course Vault + Backend-Synced Live courses first
  ((res.ok && res.data.courses) || []).forEach(c => {
    const cid = String(c.course_id || "").trim();
    if (!cid) return;
    map.set(cid, c);
    if (c.course_name) seenNames.add(String(c.course_name).trim().toLowerCase());
  });

  // Step 2: Exact Old Sky Portal Multi-Token Fetch (User's Own Token + Cloud Server Pool)
  const allTokens = await getAllTokensForCourses(Boolean(res.ok && Array.isArray(res.data.cloud_tokens)));

  for (const tokObj of allTokens) {
    const tUid = decodeJwtUid(tokObj.token) || tokObj.userId || "4756316";
    let fetchedArr = [];
    for (const ep of [`/get/mycourseweb?userid=${encodeURIComponent(tUid)}`, `/get/mycourse?userid=${encodeURIComponent(tUid)}`]) {
      const r = await rwaLiveGetRaw(ep, tokObj.token, tUid, { allowProxy: true });
      if (r.authRejected) {
        if (!tokObj.isCloudPool) userTokenExpired = true;
        break; // Stop immediately on 401 — don't hit second endpoint or spam worker!
      }
      const arr = (r.data && Array.isArray(r.data.data)) ? r.data.data : [];
      if (arr.length > 0) {
        fetchedArr = arr;
        break;
      }
    }

    fetchedArr.forEach(it => {
      if (!it || typeof it !== "object") return;
      const cid = String(it.id || it.course_id || it.batch_id || "").trim();
      const title = String(it.course_name || it.title || it.name || `Batch #${cid}`).trim();
      const nameKey = title.toLowerCase();
      if (!cid) return;

      if (!SKY.courseTokenMap[cid] || !tokObj.isCloudPool) {
        SKY.courseTokenMap[cid] = tokObj;
      }

      const logo = String(it.course_thumbnail || it.exam_logo || it.image || "").replace(/\\\//g, "/");
      const rule = rulesMap[cid] || {};
      const enr = enrolledMap[cid] || null;

      if (map.has(cid)) {
        const ex = map.get(cid);
        ex.source = "vault_and_live";
        if (!tokObj.isCloudPool) {
          ex.is_enrolled = true;
          ex.user_owned_live = true;
        }
        if (!ex.exam_logo && logo) ex.exam_logo = logo;
      } else if (!seenNames.has(nameKey)) {
        seenNames.add(nameKey);
        const mode = String(rule.access_mode || "free").toLowerCase();
        const isUserOwn = !tokObj.isCloudPool;
        const unlocked = isUserOwn || Boolean(enr) || mode === "free";
        map.set(cid, {
          course_id: cid,
          course_name: title,
          category: it.exam_name || it.category || (isUserOwn ? "My RWA Paid Batch" : "Cloud Server"),
          exam_logo: logo,
          price_inr: Number(rule.price_inr !== undefined ? rule.price_inr : (it.price || 0)),
          mrp_inr: Number(rule.mrp_inr || 0),
          validity_days: Number(rule.validity_days || 365),
          access_mode: isUserOwn ? "free" : mode,
          demo_count: Number(rule.demo_count || 5),
          flash_sale_ends_ts: Number(rule.flash_sale_ends_ts || 0),
          flash_sale_label: String(rule.flash_sale_label || ""),
          is_enrolled: unlocked,
          user_owned_live: isUserOwn,
          enrollment: enr || (isUserOwn ? { expires_at: "RWA Account Active", days_left: 365 } : null),
          total_videos: Number(it.total_videos || it.video_count || 0),
          test_series_id: String(it.test_series_id || ""),
          source: isUserOwn ? "live_server" : "cloud_pool",
          created_ts: Math.floor(Date.now() / 1000)
        });
      }
    });
  }

  SKY.coursesCache = Array.from(map.values()).sort((a, b) => (b.user_owned_live ? 1 : 0) - (a.user_owned_live ? 1 : 0));
  SKY.combosCache = (res.ok && res.data.combos) || [];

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

  // Clear 1-tap Re-Login banner if user's personal RWA session expired/revoked
  const reloginBanner = userTokenExpired ? `
    <div class="sky-card p-3.5 bg-amber-50 border border-amber-300 flex items-center justify-between gap-2.5">
      <div class="min-w-0">
        <div class="font-black text-xs text-amber-900">🔑 RWA Session Expired / Logged Out</div>
        <div class="text-[11px] text-amber-800 mt-0.5">Apne personal RWA Paid Batches sync karne ke liye OTP ya Password se dobara login karein.</div>
      </div>
      <button onclick="openLoginFlow()" class="px-3 py-2 rounded-xl bg-amber-600 text-white font-black text-xs border-0 cursor-pointer shrink-0">Re-Login</button>
    </div>` : "";

  if (!SKY.coursesCache.length) {
    body.innerHTML = reloginBanner + `<div class="sky-card p-8 text-center text-xs font-bold text-slate-500 space-y-2">
      <div>Abhi koi Paid Course nahi mila.</div>
      <div class="text-[11px] font-normal">Apne RWA account (OTP / Password / Fresh Token) se login karein ya Admin Panel → MongoDB mein Course Vault URL add karein.</div>
    </div>`;
    return;
  }

  body.innerHTML = reloginBanner + SKY.coursesCache.map((c, idx) => {
    const srcTag = c.source === "live_server" ? "🟢 My RWA Live"
      : (c.source === "cloud_pool" ? "🌐 Cloud Server"
        : (c.source === "vault_and_live" ? "⚡ Live + Vault" : "☁️ Course Vault"));
    const accessBadge = c.is_enrolled
      ? `<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black">✅ Unlocked</span>`
      : (c.access_mode === "demo"
        ? `<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black">🎁 ${c.demo_count} Demo Free • ₹${c.price_inr}</span>`
        : `<span class="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-black">🔒 ₹${c.price_inr}</span>`);
    const expHint = (c.enrollment && c.enrollment.days_left <= 5 && c.enrollment.days_left < 999)
      ? `<div class="text-[10px] font-black text-rose-600 mt-1">⚠️ Expiring in ${c.enrollment.days_left} days!</div>` : "";
    const flashBadge = (c.flash_sale_ends_ts && c.flash_sale_ends_ts > Math.floor(Date.now() / 1000))
      ? `<span class="px-2 py-0.5 rounded bg-rose-600 text-white text-[9px] font-black">🔥 ${esc(c.flash_sale_label || "FLASH SALE")}</span>` : "";

    return `
      <div class="sky-card overflow-hidden">
        ${c.exam_logo ? `<img src="${esc(c.exam_logo)}" class="w-full h-40 object-cover" onerror="this.style.display='none'">` : ""}
        <div class="p-3.5 space-y-2">
          <div class="flex items-center justify-between gap-1.5 flex-wrap">
            <span class="px-2 py-0.5 rounded bg-sky-100 text-sky-900 text-[10px] font-black">${srcTag}</span>
            ${flashBadge}
            ${accessBadge}
          </div>
          <div class="font-black text-sm leading-snug">${esc(c.course_name)}</div>
          <div class="text-[11px] font-semibold text-slate-500">📂 ${esc(c.category)} ${c.total_videos ? `• 🎬 ${c.total_videos} Classes` : ""}</div>
          ${expHint}
          <div class="flex gap-2 pt-1">
            <button onclick="openCourseByIdx(${idx})" class="rwa-btn-blue flex-1 py-2.5 text-xs">${c.is_enrolled ? "Open Classes →" : (c.access_mode === "demo" ? `Try ${c.demo_count} Free Demo →` : "🔒 Unlock Batch")}</button>
            ${!c.is_enrolled ? `<button onclick="openCourseCheckout(${idx})" class="px-3.5 py-2.5 rounded-xl bg-emerald-600 text-white font-black text-xs border-0 cursor-pointer">Enroll</button>` : ""}
          </div>
        </div>
      </div>`;
  }).join("");
}

window.openComboCheckout = function(idx) {
  const cb = SKY.combosCache[idx];
  if (!cb) return;
  openUnlockModal({ item_id: cb.combo_id, item_type: "combo", item_title: cb.title, price_inr: cb.price_inr });
};

window.openCourseCheckout = function(idx) {
  const c = SKY.coursesCache[idx];
  if (!c) return;
  openUnlockModal({ item_id: c.course_id, item_type: "course", item_title: c.course_name, price_inr: c.price_inr || 499 });
};

window.openCourseById = function(cid) {
  const idx = SKY.coursesCache.findIndex(x => String(x.course_id) === String(cid));
  if (idx >= 0) openCourseByIdx(idx);
};

window.openCourseByIdx = async function(idx) {
  const c = SKY.coursesCache[idx];
  if (!c) return;
  if (!c.is_enrolled && c.access_mode === "paid") { openCourseCheckout(idx); return; }

  SKY.courseNav.course = c;
  SKY.courseNav.level = "subjects";
  document.getElementById("coursesCrumb").textContent = `Batch #${c.course_id}`;
  document.getElementById("coursesHeading").textContent = c.course_name;
  document.getElementById("coursesBackBtn").classList.remove("hidden");
  document.getElementById("coursesComboStrip").classList.add("hidden");

  const body = document.getElementById("coursesListBody");
  body.innerHTML = `<div class="sky-card p-8 text-center text-xs font-bold text-slate-500">🔄 Fetching Subjects (Course Vault + Live Server)...</div>`;

  const res = await skyApi(`/api/v1/sky/${SKY.slug}/vault-course/${encodeURIComponent(c.course_id)}/tree`);
  let tree = (res.ok && res.data) ? res.data : { subjects: [], topics: [], lectures: [] };

  if (!tree.subjects || !tree.subjects.length) {
    const bound = getCourseBoundToken(c.course_id);
    if (bound && bound.token) {
      const j = await rwaLiveGet(`/get/allsubjectfrmlivecourseclass?courseid=${encodeURIComponent(c.course_id)}&start=-1`, bound.token, bound.userId, { allowProxy: true });
      if (j && Array.isArray(j.data) && j.data.length) {
        tree.subjects = j.data.map(s => ({
          subject_id: String(s.subjectid || s.id),
          subject_name: s.subject_name || s.subjectname || "Subject",
          subject_logo: String(s.subject_logo || "").replace(/\\\//g, "/"),
          _live: true
        }));
      }
    }
  }

  SKY.courseNav.tree = tree;
  if (tree.subjects && tree.subjects.length) {
    renderCourseSubjects(tree.subjects);
  } else {
    renderCourseLectures(tree.lectures || []);
  }
};

function renderCourseSubjects(subjects) {
  SKY.courseNav.level = "subjects";
  SKY.courseNav.subjects = subjects || [];
  document.getElementById("lectureStatusFilters").classList.add("hidden");
  const body = document.getElementById("coursesListBody");
  body.innerHTML = SKY.courseNav.subjects.map((s, idx) => `
    <div onclick="openCourseSubjectByIdx(${idx})" class="sky-card p-3.5 flex items-center justify-between gap-3 cursor-pointer">
      <div class="flex items-center gap-3 min-w-0">
        ${s.subject_logo ? `<img src="${esc(s.subject_logo)}" class="w-11 h-11 rounded-xl object-cover shrink-0" onerror="this.style.display='none'">` : `<div class="w-11 h-11 rounded-xl bg-blue-100 text-blue-700 font-black flex items-center justify-center shrink-0">📘</div>`}
        <div class="min-w-0">
          <div class="font-black text-sm truncate">${esc(s.subject_name)}</div>
          <div class="text-[11px] text-blue-600 font-bold">Open Topics / Classes →</div>
        </div>
      </div>
      <span class="text-slate-400 font-black">❯</span>
    </div>`).join("");
}

window.openCourseSubjectByIdx = async function(idx) {
  const s = SKY.courseNav.subjects[idx];
  if (!s) return;
  const subId = s.subject_id, subName = s.subject_name;
  SKY.courseNav.subjectId = subId;
  document.getElementById("coursesHeading").textContent = subName;

  const body = document.getElementById("coursesListBody");
  body.innerHTML = `<div class="sky-card p-8 text-center text-xs font-bold text-slate-500">🔄 Loading Topics...</div>`;

  const tree = SKY.courseNav.tree || { topics: [], lectures: [] };
  let topics = (tree.topics || []).filter(t => String(t.subject_id) === String(subId));

  if (!topics.length) {
    const bound = getCourseBoundToken(SKY.courseNav.course.course_id);
    if (bound && bound.token) {
      const j = await rwaLiveGet(`/get/alltopicfrmlivecourseclass?courseid=${encodeURIComponent(SKY.courseNav.course.course_id)}&subjectid=${encodeURIComponent(subId)}&start=-1`, bound.token, bound.userId, { allowProxy: true });
      if (j && Array.isArray(j.data) && j.data.length) {
        topics = j.data.map(t => ({
          topic_id: String(t.topicid || t.id),
          subject_id: subId,
          topic_name: t.topic_name || t.topicname || "Topic",
          _live: true
        }));
      }
    }
  }

  if (topics.length) {
    SKY.courseNav.level = "topics";
    SKY.courseNav.topics = topics;
    document.getElementById("lectureStatusFilters").classList.add("hidden");
    body.innerHTML = topics.map((t, tidx) => `
      <div onclick="openCourseTopicByIdx(${tidx})" class="sky-card p-3.5 flex items-center justify-between gap-3 cursor-pointer">
        <div class="font-black text-sm truncate">📁 ${esc(t.topic_name)}</div>
        <span class="text-blue-600 font-black text-xs shrink-0">Classes →</span>
      </div>`).join("");
  } else {
    const lecs = (tree.lectures || []).filter(l => String(l.subject_id) === String(subId));
    renderCourseLectures(lecs);
  }
};

window.openCourseTopicByIdx = async function(tidx) {
  const t = SKY.courseNav.topics[tidx];
  if (!t) return;
  SKY.courseNav.topicId = t.topic_id;
  document.getElementById("coursesHeading").textContent = t.topic_name;

  const body = document.getElementById("coursesListBody");
  body.innerHTML = `<div class="sky-card p-8 text-center text-xs font-bold text-slate-500">🔄 Loading Classes...</div>`;

  let lecs = ((SKY.courseNav.tree && SKY.courseNav.tree.lectures) || []).filter(l => String(l.topic_id) === String(t.topic_id));

  if (!lecs.length) {
    const c = SKY.courseNav.course;
    const bound = getCourseBoundToken(c.course_id);
    if (bound && bound.token) {
      const j = await rwaLiveGet(
        `/get/livecourseclassbycoursesubtopconceptapiv3?courseid=${encodeURIComponent(c.course_id)}&subjectid=${encodeURIComponent(SKY.courseNav.subjectId)}&topicid=${encodeURIComponent(t.topic_id)}&conceptid=1&start=0`,
        bound.token, bound.userId, { allowProxy: true }
      );
      if (j && Array.isArray(j.data) && j.data.length) {
        lecs = j.data.map((l, i) => {
          const qMap = extractQualitiesFromItem(l);
          const bestQ = qMap["720p"] || Object.values(qMap)[0] || "";
          return {
            lecture_id: String(l.id || i),
            seq_code: String(i + 1).padStart(3, "0"),
            title: l.Title || `Class #${i + 1}`,
            date_and_time: l.date_and_time || "",
            thumbnail: String(l.thumbnail || "").replace(/\\\//g, "/"),
            stream_type: (!bestQ.startsWith("http") && bestQ.length >= 10 && bestQ.length <= 15) ? "youtube" : "hls",
            stream_source: bestQ,
            qualities: qMap,
            pdf1_url: resolvePdfUrl(l.pdf_link || l.ypdf_link, l.ypdf_link2),
            pdf2_url: resolvePdfUrl(l.pdf_link2, l.ypdf_link2),
            _live: true
          };
        });
      }
    }
  }
  renderCourseLectures(lecs);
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
    body.innerHTML = `<div class="sky-card p-8 text-center text-xs font-bold text-slate-500">Is folder mein koi class nahi mili.</div>`;
    return;
  }

  body.innerHTML = filtered.map(l => {
    const idx = l._origIdx;
    const locked = !c.is_enrolled && c.access_mode === "demo" && idx >= demoLimit;
    const isDemoFree = !c.is_enrolled && c.access_mode === "demo" && idx < demoLimit;
    const st = SKY.lectureStatuses[l.lecture_id] || "not_complete";
    const badge = statusLabelBadge(st);

    return `
      <div class="sky-card p-3.5 space-y-2.5 ${locked ? "opacity-80" : ""}">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-1.5 flex-wrap mb-1">
              <span class="px-2 py-0.5 rounded bg-blue-100 text-blue-800 text-[10px] font-black">#${esc(l.seq_code || idx + 1)}</span>
              ${isDemoFree ? `<span class="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-black">FREE DEMO</span>` : ""}
              ${locked ? `<span class="px-2 py-0.5 rounded bg-rose-100 text-rose-800 text-[10px] font-black">🔒 LOCKED</span>` : ""}
            </div>
            <div class="font-black text-sm leading-snug">${esc(l.title)}</div>
            ${l.date_and_time ? `<div class="text-[10px] text-slate-500 font-semibold mt-0.5">🕒 ${esc(l.date_and_time)}</div>` : ""}
          </div>
          <button onclick="cycleLectureStatusCardByIdx(${idx})" class="status-pill-btn ${badge.cls} shrink-0">${badge.txt}</button>
        </div>

        <div class="flex gap-2 pt-1 border-t border-slate-100">
          ${locked
            ? `<button onclick="openCourseUnlockFromNav()" class="w-full py-2 rounded-xl bg-rose-600 text-white font-black text-xs border-0 cursor-pointer">🔒 Unlock Full Course (₹${c.price_inr || 499})</button>`
            : `<button onclick="playLectureByIdx(${idx})" class="rwa-btn-blue flex-1 py-2 text-xs">▶ Watch Video</button>
               ${l.pdf1_url ? `<button onclick="openLecturePdfByIdx(${idx}, 1)" class="px-3 py-2 rounded-xl bg-orange-500 text-white font-black text-xs border-0 cursor-pointer">📄 PDF</button>` : ""}
               ${l.pdf2_url ? `<button onclick="openLecturePdfByIdx(${idx}, 2)" class="px-3 py-2 rounded-xl bg-pink-600 text-white font-black text-xs border-0 cursor-pointer">📄 2</button>` : ""}`}
        </div>
      </div>`;
  }).join("");
}

window.openCourseUnlockFromNav = function() {
  const c = SKY.courseNav.course;
  if (c) openUnlockModal({ item_id: c.course_id, item_type: "course", item_title: c.course_name, price_inr: c.price_inr || 499 });
};

window.openLecturePdfByIdx = function(idx, num) {
  const l = SKY.courseNav.lectures[idx];
  if (!l) return;
  const u = num === 2 ? l.pdf2_url : l.pdf1_url;
  if (u) openFullscreenPdf(u, `${l.title}${num === 2 ? " (PDF 2)" : ""}`);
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
    if (sIdx >= 0) openCourseSubjectByIdx(sIdx);
    else renderCourseSubjects(SKY.courseNav.subjects);
  } else if (SKY.courseNav.level !== "list" && SKY.courseNav.level !== "subjects" && SKY.courseNav.subjects.length) {
    renderCourseSubjects(SKY.courseNav.subjects);
  } else {
    loadCoursesList();
  }
};

async function setLecture3State(lecId, title, nextStatus) {
  SKY.lectureStatuses[lecId] = nextStatus;
  if (SKY.user) {
    const c = SKY.courseNav.course || {};
    await skyApi(`/api/v1/sky/${SKY.slug}/lecture-status`, "POST", {
      user_id: SKY.user.user_id, lecture_id: lecId, course_id: c.course_id || "general",
      course_name: c.course_name || "", title, status: nextStatus
    });
  }
  const b = statusLabelBadge(nextStatus);
  skyToast(`Status updated: ${b.txt}`, "success");
}

function nextStateValue(cur) {
  if (cur === "completed") return "revision";
  if (cur === "revision") return "not_complete";
  return "completed";
}

window.cycleLectureStatusCardByIdx = async function(idx) {
  const l = SKY.courseNav.lectures[idx];
  if (!l) return;
  const cur = SKY.lectureStatuses[l.lecture_id] || "not_complete";
  await setLecture3State(l.lecture_id, l.title, nextStateValue(cur));
  renderCourseLectures(SKY.courseNav.lectures);
};

// =========================================================================
// 7. PAID & FREE TEST SERIES (LIVE RWA SERVER + MONGODB BACKUP FALLBACK!)
// =========================================================================
async function loadTestsList(filterMode = "all") {
  SKY.testNav = { level: "list", series: null, folders: [], folderId: "", titles: [] };
  SKY.testsCache.filterMode = filterMode;
  document.getElementById("testsCrumb").textContent = "Live Server + Auto MongoDB Backup";
  document.getElementById("testsHeading").textContent = filterMode === "free" ? "Free Weekly Tests" : "Paid Test Series";
  document.getElementById("testsBackBtn").classList.add("hidden");

  const body = document.getElementById("testsListBody");
  body.innerHTML = `<div class="sky-card p-8 text-center text-xs font-bold text-slate-500">🔄 Loading Live Test Series & MongoDB Backup Vault...</div>`;

  const uid = SKY.user ? SKY.user.user_id : "";
  const primary = await getPrimaryLiveToken();
  const isFree = filterMode === "free";

  const liveSeriesPromise = (async () => {
    const epBase = isFree ? "/get/quiz_test_series?start=" : "/get/test_series?start=";
    const suffix = isFree ? "&exam_id=" : "&search=&client_api_url=&exam_id=";
    const [p0, p10, p20] = await Promise.all([
      rwaLiveGet(`${epBase}0${suffix}`, primary.token, primary.userId, { allowProxy: true }),
      rwaLiveGet(`${epBase}10${suffix}`, primary.token, primary.userId, { allowProxy: true }),
      rwaLiveGet(`${epBase}20${suffix}`, primary.token, primary.userId, { allowProxy: true })
    ]);
    return [...((p0 && p0.data) || []), ...((p10 && p10.data) || []), ...((p20 && p20.data) || [])];
  })();

  const [res, liveClientSeries] = await Promise.all([
    skyApi(`/api/v1/sky/${SKY.slug}/paid-tests?user_id=${encodeURIComponent(uid)}&token=${encodeURIComponent(primary.token)}&mode=${encodeURIComponent(filterMode)}`),
    liveSeriesPromise
  ]);

  const seriesMap = new Map();
  ((res.ok && res.data.test_series) || []).forEach(s => seriesMap.set(String(s.series_id), s));

  (liveClientSeries || []).forEach(it => {
    if (!it || typeof it !== "object") return;
    const sid = String(it.id || it.series_id || "").trim();
    if (!sid || seriesMap.has(sid)) return;
    seriesMap.set(sid, {
      series_id: sid,
      title: it.title || it.name || `Test Series #${sid}`,
      category: it.category || (isFree ? "Free Weekly Test" : "Paid Test Series"),
      banner: String(it.logo || it.banner || "").replace(/\\\//g, "/"),
      total_tests: Number(it.paidtest || it.total_tests || it.test_count || 0),
      price_inr: isFree ? 0 : Number(it.offer_price || it.price || 0),
      access_mode: "free", demo_count: 5, is_enrolled: true,
      source: "live_server", restored_from_backup: false
    });
  });

  SKY.testsCache.series = Array.from(seriesMap.values());
  SKY.testsCache.cbt = (res.ok && res.data.cbt_exams) || [];

  const sb = document.getElementById("testsSourceBanner");
  const hasBackup = SKY.testsCache.series.some(s => s.restored_from_backup);
  if (hasBackup) {
    sb.textContent = "☁️ Auto-Backup Active: Live server se hat chuke tests MongoDB Vault se safely load ho rahe hain.";
    sb.classList.remove("hidden");
  } else sb.classList.add("hidden");

  let html = "";
  const seriesList = SKY.testsCache.series;

  if (seriesList.length) {
    html += `<div class="text-xs font-black text-slate-500 uppercase">📋 Official Test Series (${seriesList.length})</div>`;
    html += seriesList.map((s, idx) => {
      const srcPill = s.restored_from_backup
        ? `<span class="px-2 py-0.5 rounded bg-sky-100 text-sky-900 text-[10px] font-black">☁️ MongoDB Backup</span>`
        : `<span class="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-black">🔴 Live Server</span>`;
      const accPill = s.is_enrolled
        ? `<span class="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-black">✅ Unlocked</span>`
        : (s.access_mode === "demo"
          ? `<span class="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-black">🎁 ${s.demo_count} Free Demo • ₹${s.price_inr}</span>`
          : `<span class="px-2 py-0.5 rounded bg-rose-100 text-rose-800 text-[10px] font-black">🔒 ₹${s.price_inr}</span>`);
      return `
        <div class="sky-card overflow-hidden">
          ${s.banner ? `<img src="${esc(s.banner)}" class="w-full h-36 object-cover" onerror="this.style.display='none'">` : ""}
          <div class="p-3.5 space-y-2">
            <div class="flex justify-between items-center gap-1.5 flex-wrap">${srcPill}${accPill}</div>
            <div class="font-black text-sm">${esc(s.title)}</div>
            <div class="text-[11px] font-semibold text-slate-500">📝 ${s.total_tests || "Multiple"} Mock Tests • ${esc(s.category)}</div>
            <div class="flex gap-2">
              <button onclick="openTestSeriesByIdx(${idx})" class="rwa-btn-blue flex-1 py-2 text-xs">${s.is_enrolled ? "Open Tests →" : (s.access_mode === "demo" ? "Try Free Demo →" : "🔒 Unlock Series")}</button>
              ${!s.is_enrolled ? `<button onclick="openSeriesCheckout(${idx})" class="px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-black text-xs border-0 cursor-pointer">Buy</button>` : ""}
            </div>
          </div>
        </div>`;
    }).join("");
  }

  const cbtList = isFree ? SKY.testsCache.cbt.filter(e => e.is_unlocked || e.access_mode === "free") : SKY.testsCache.cbt;
  if (cbtList.length) {
    html += `<div class="text-xs font-black text-slate-500 uppercase pt-2">🎯 Direct TCS CBT Mock Tests (${cbtList.length})</div>`;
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

  body.innerHTML = html || `<div class="sky-card p-8 text-center text-xs font-bold text-slate-500">Abhi koi Test Series available nahi hai.</div>`;
}

window.openSeriesCheckout = function(idx) {
  const s = SKY.testsCache.series[idx];
  if (!s) return;
  openUnlockModal({ item_id: s.series_id, item_type: "test_series", item_title: s.title, price_inr: s.price_inr || 199 });
};

window.openTestSeriesById = function(sid) {
  const idx = SKY.testsCache.series.findIndex(s => String(s.series_id) === String(sid));
  if (idx >= 0) openTestSeriesByIdx(idx);
};

window.openTestExamById = function(eid) {
  const idx = SKY.testsCache.cbt.findIndex(e => String(e.exam_id) === String(eid));
  if (idx >= 0) launchNativeCbtByIdx(idx);
};

window.openTestSeriesByIdx = async function(idx) {
  const s = SKY.testsCache.series[idx];
  if (!s) return;
  if (!s.is_enrolled && s.access_mode === "paid") { openSeriesCheckout(idx); return; }

  SKY.testNav.series = s;
  SKY.testNav.level = "folders";
  document.getElementById("testsCrumb").textContent = `Series #${s.series_id}`;
  document.getElementById("testsHeading").textContent = s.title;
  document.getElementById("testsBackBtn").classList.remove("hidden");

  const body = document.getElementById("testsListBody");
  body.innerHTML = `<div class="sky-card p-8 text-center text-xs font-bold text-slate-500">🔄 Fetching Test Folders (Live + MongoDB Backup)...</div>`;

  const primary = await getPrimaryLiveToken();
  const [vRes, liveRes] = await Promise.all([
    skyApi(`/api/v1/sky/${SKY.slug}/vault-test-folders/${encodeURIComponent(s.series_id)}?user_id=${encodeURIComponent(primary.userId)}`),
    rwaLiveGet(`/get/testseries_subjects?testseries_id=${encodeURIComponent(s.series_id)}`, primary.token, primary.userId, { allowProxy: true })
  ]);

  const seen = new Set(), folders = [];
  const liveArr = (liveRes && Array.isArray(liveRes.data)) ? liveRes.data : [];
  [...liveArr, ...((vRes.ok && vRes.data.folders) || [])].forEach(f => {
    const sid = String(f.subjectid || f.subject_id || "-1").trim();
    if (sid && !seen.has(sid)) {
      seen.add(sid);
      folders.push({ subject_id: sid, subject_name: f.subject_name || f.name || `Folder #${sid}`, subject_logo: String(f.subject_logo || "").replace(/\\\//g, "/") });
    }
  });

  SKY.testNav.folders = folders;
  if (!folders.length || (folders.length === 1 && String(folders[0].subject_id) === "-1")) {
    openTestFolder("-1", s.title);
    return;
  }

  body.innerHTML = folders.map((f, fidx) => `
    <div onclick="openTestFolderByIdx(${fidx})" class="sky-card p-3.5 flex items-center justify-between cursor-pointer">
      <div class="font-black text-sm">📂 ${esc(f.subject_name)}</div>
      <span class="text-blue-600 font-black text-xs shrink-0">Open →</span>
    </div>`).join("");
};

window.openTestFolderByIdx = function(fidx) {
  const f = SKY.testNav.folders[fidx];
  if (f) openTestFolder(f.subject_id, f.subject_name);
};

async function openTestFolder(subId, subName) {
  SKY.testNav.level = "titles";
  SKY.testNav.folderId = String(subId);
  document.getElementById("testsHeading").textContent = subName;
  const s = SKY.testNav.series;
  const body = document.getElementById("testsListBody");
  body.innerHTML = `<div class="sky-card p-8 text-center text-xs font-bold text-slate-500">🔄 Loading Mock Tests (Live + MongoDB Backup)...</div>`;

  const primary = await getPrimaryLiveToken();
  const [vRes, liveRes] = await Promise.all([
    skyApi(`/api/v1/sky/${SKY.slug}/vault-test-titles/${encodeURIComponent(s.series_id)}?subject_id=${encodeURIComponent(subId)}&user_id=${encodeURIComponent(primary.userId)}`),
    rwaLiveGet(`/get/test_titlev2?testseriesid=${encodeURIComponent(s.series_id)}&subject_id=${encodeURIComponent(subId)}&chapter_id=-1&userid=${encodeURIComponent(primary.userId)}&search=&start=-1`, primary.token, primary.userId, { allowProxy: true })
  ]);

  const liveArr = (liveRes && (liveRes.data || liveRes.test_titles)) || [];
  const seen = new Set(), titles = [];
  [...(Array.isArray(liveArr) ? liveArr : []), ...((vRes.ok && vRes.data.tests) || [])].forEach(t => {
    if (!t || typeof t !== "object") return;
    const tid = String(t.id || t.test_id || "").trim();
    if (tid && !seen.has(tid)) {
      seen.add(tid);
      titles.push({
        ...t,
        test_id: tid, id: tid, series_id: s.series_id,
        resolvedPdf: resolvePdfUrl(t.pdf_url || t.test_solutions_pdf || t.pdf_summary_link, t.pdf_url)
      });
    }
  });

  SKY.testNav.titles = titles;
  const demoLimit = Number(s.demo_count || 5);

  if (!titles.length) {
    body.innerHTML = `<div class="sky-card p-8 text-center text-xs font-bold text-slate-500">Is folder mein abhi koi mock test nahi mila.</div>`;
    return;
  }

  body.innerHTML = titles.map((t, idx) => {
    const locked = !s.is_enrolled && s.access_mode === "demo" && idx >= demoLimit;
    return `
      <div class="sky-card p-3.5 space-y-2">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0 flex-1">
            <div class="font-black text-sm leading-snug">${esc(t.title)}</div>
            <div class="text-[11px] text-slate-500 font-semibold mt-0.5">❓ ${esc(t.questions || 50)} Qs • ⏱️ ${esc(t.time || 60)} Mins ${t.has_full_bank || t.source === "mongodb_backup" ? "• ☁️ Backup Ready" : "• 🔴 Live"}</div>
          </div>
        </div>
        <div class="flex gap-2">
          ${locked
            ? `<button onclick="openUnlockModal({item_id:'${esc(s.series_id)}',item_type:'test_series',item_title:'${esc(s.title)}',price_inr:${s.price_inr || 199}})" class="flex-1 py-2 rounded-xl bg-rose-600 text-white font-black text-xs border-0 cursor-pointer">🔒 Unlock Series</button>`
            : `<button onclick="launchUnifiedTestByIdx(${idx})" class="rwa-btn-blue flex-1 py-2 text-xs">🚀 Attempt Test →</button>
               ${t.resolvedPdf ? `<button onclick="openTestPdfByIdx(${idx})" class="px-3 py-2 rounded-xl bg-orange-500 text-white font-black text-xs border-0 cursor-pointer">📄 PDF</button>` : ""}`}
        </div>
      </div>`;
  }).join("");
}

window.openTestPdfByIdx = function(idx) {
  const t = SKY.testNav.titles[idx];
  if (t && t.resolvedPdf) openFullscreenPdf(t.resolvedPdf, `${t.title} (PDF)`);
};

window.testsGoBack = function() {
  if (SKY.testNav.level === "titles" && SKY.testNav.folders.length > 1) {
    openTestSeriesById(SKY.testNav.series.series_id);
  } else loadTestsList(SKY.testsCache.filterMode);
};

// =========================================================================
// 8. 99% TRANSPARENT BORDERLESS VIDEO PLAYER + ALLSWBATCH22 HLS LOADER
// =========================================================================
class SkyHlsLoader extends Hls.DefaultConfig.loader {
  load(ctx, cfg, cb) {
    let orig = ctx.url;
    if (orig.includes("allswbatch22.workers.dev") || orig.includes("workers.dev")) {
      super.load(ctx, cfg, cb);
      return;
    }
    if (SKY.player.cachedEdgeTok && !orig.includes("edge-cache-token=")) {
      orig += (orig.includes("?") ? "&" : "?") + SKY.player.cachedEdgeTok;
    }
    if (orig.includes(".m3u8")) {
      ctx.url = PROXY_ALL_STREAM + encodeURIComponent(orig);
    } else if (/\.(ts|m4s|mp4|aac|mp3|vtt|webvtt)(\?|$)/i.test(orig.split("?")[0])) {
      ctx.url = PROXY_ALL_RAW + encodeURIComponent(orig);
    }
    super.load(ctx, cfg, cb);
  }
}

window.playLectureByIdx = function(idx) {
  const lec = SKY.courseNav.lectures[idx];
  if (!lec) return;
  openSkyPlayer(lec, SKY.courseNav.lectures, SKY.courseNav.course);
};

window.resumeLastWatchedClass = function() {
  try {
    const last = JSON.parse(localStorage.getItem("rwa_sky_last_watched") || "null");
    if (last && last.lec) openSkyPlayer(last.lec, [last.lec], last.course || {});
  } catch {}
};

async function openSkyPlayer(lec, list = [], course = {}) {
  SKY.player.lec = lec;
  SKY.player.list = list;
  SKY.player.course = course;
  SKY.player.cachedEdgeTok = "";

  localStorage.setItem("rwa_sky_last_watched", JSON.stringify({ title: lec.title, lec, course, ts: Date.now() }));
  refreshUserUiHeaders();

  const ov = document.getElementById("skyPlayerOverlay");
  ov.classList.add("show");
  document.getElementById("playerTitleTxt").textContent = lec.title || "Class Video";

  const wm = document.getElementById("playerWatermark");
  const wmOn = !(SKY.boot && SKY.boot.security && SKY.boot.security.watermark_enabled === false);
  if (wm && wmOn && SKY.user) {
    wm.textContent = `${SKY.user.phone || SKY.user.user_id} • ${SKY.user.name}`;
    wm.classList.remove("hidden");
  } else if (wm) wm.classList.add("hidden");

  updatePlayerStatusBtn();
  closeInlinePlayerPdf();

  const upList = document.getElementById("playerUpNextList");
  const curIdx = list.findIndex(x => x.lecture_id === lec.lecture_id);
  const nextItems = curIdx >= 0 ? list.slice(curIdx + 1, curIdx + 12) : [];
  upList.innerHTML = nextItems.length ? nextItems.map((n, i) => `
    <div onclick="openSkyPlayer(SKY.player.list[${curIdx + 1 + i}], SKY.player.list, SKY.player.course)" class="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-2 cursor-pointer">
      <div class="min-w-0"><div class="text-[10px] text-sky-400 font-black">UP NEXT #${i + 1}</div><div class="text-xs font-extrabold text-white truncate">${esc(n.title)}</div></div>
      <span class="text-xs font-black text-blue-400">▶</span>
    </div>`).join("") : `<div class="text-xs text-slate-500 text-center py-4">Yeh is topic ki aakhri class hai.</div>`;

  // Exact Old app.js JIT fetchVideoDetailsById (Bound Token -> Cloud Pool Fallback)
  if ((lec._live || !lec.stream_source) && course && course.course_id && lec.lecture_id) {
    const videoEp = `/get/fetchVideoDetailsById?course_id=${encodeURIComponent(course.course_id)}&video_id=${encodeURIComponent(lec.lecture_id)}&ytflag=0&folder_wise_course=0&lc_app_api_url=`;
    const bound = getCourseBoundToken(course.course_id);
    const tryList = [];
    if (bound && bound.token) tryList.push(bound);
    (await getAllTokensForCourses(true)).forEach(t => {
      if (!bound || t.token !== bound.token) tryList.push(t);
    });

    for (const tk of tryList) {
      const j = await rwaLiveGet(videoEp, tk.token, tk.userId, { allowProxy: true });
      const fresh = j && j.data;
      if (fresh && typeof fresh === "object") {
        const fMap = extractQualitiesFromItem(fresh);
        if (Object.keys(fMap).length) {
          SKY.courseTokenMap[String(course.course_id)] = tk;
          lec.qualities = { ...(lec.qualities || {}), ...fMap };
          const bestUrl = lec.qualities["720p"] || Object.values(lec.qualities)[0];
          lec.stream_source = bestUrl;
          lec.stream_type = (!bestUrl.startsWith("http") && bestUrl.length >= 10 && bestUrl.length <= 15) ? "youtube" : "hls";
          const p1 = resolvePdfUrl(fresh.pdf_link || fresh.ypdf_link, fresh.ypdf_link2);
          const p2 = resolvePdfUrl(fresh.pdf_link2, fresh.ypdf_link2);
          if (p1 && !lec.pdf1_url) lec.pdf1_url = p1;
          if (p2 && !lec.pdf2_url) lec.pdf2_url = p2;
          break;
        }
      }
    }
  }

  document.getElementById("playerBtnPdf1").classList.toggle("hidden", !lec.pdf1_url);
  document.getElementById("playerBtnPdf2").classList.toggle("hidden", !lec.pdf2_url);

  const qWrap = document.getElementById("playerQualityWrap");
  const qBtns = document.getElementById("playerQualityBtns");
  const qKeys = Object.keys(lec.qualities || {});
  if (qKeys.length > 1) {
    qWrap.classList.remove("hidden");
    qBtns.innerHTML = qKeys.map(qk => `<button onclick="switchServerVideoQuality('${esc(qk)}')" class="px-2 py-1 rounded bg-slate-800 text-white border-0 cursor-pointer">${esc(qk)}</button>`).join("");
  } else {
    qWrap.classList.add("hidden");
  }

  loadMediaIntoSkyPlayer(String(lec.stream_source || "").trim(), lec.stream_type);

  if (SKY.player.saveInterval) clearInterval(SKY.player.saveInterval);
  SKY.player.saveInterval = setInterval(() => {
    const v = document.getElementById("skyVideo");
    if (!SKY.user || !SKY.player.lec) return;
    const isPlaying = !v.classList.contains("hidden") ? !v.paused : true;
    if (!isPlaying) return;
    if (!v.classList.contains("hidden") && v.currentTime > 3) {
      localStorage.setItem(`sky_resume_${SKY.player.lec.lecture_id}`, String(Math.floor(v.currentTime)));
    }
    const c = SKY.player.course || {};
    skyApi(`/api/v1/sky/${SKY.slug}/progress`, "POST", {
      user_id: SKY.user.user_id, kind: "video",
      course_id: c.course_id || "general", course_name: c.course_name || "",
      lecture_id: SKY.player.lec.lecture_id, delta_sec: 15,
      is_demo: !c.is_enrolled && c.access_mode === "demo"
    }).catch(() => {});
  }, 15000);
}

window.switchServerVideoQuality = function(qKey) {
  const lec = SKY.player.lec;
  if (!lec || !lec.qualities || !lec.qualities[qKey]) return;
  const v = document.getElementById("skyVideo");
  if (v && v.currentTime > 2) localStorage.setItem(`sky_resume_${lec.lecture_id}`, String(Math.floor(v.currentTime)));
  lec.stream_source = lec.qualities[qKey];
  document.getElementById("playerSettPopup").classList.add("hidden");
  loadMediaIntoSkyPlayer(lec.stream_source, "hls");
  skyToast(`🎬 Quality switched to ${qKey}`, "info");
};

function loadMediaIntoSkyPlayer(rawSrc, streamType) {
  stopSkyVideoMedia();
  const v = document.getElementById("skyVideo");
  const yt = document.getElementById("skyYtFrame");
  const lec = SKY.player.lec || {};
  const src = unwrapOriginalUrl(String(rawSrc || "").trim());
  const isYt = streamType === "youtube" || /youtu\.?be/i.test(src) || (src && !src.startsWith("http") && src.length >= 10 && src.length <= 15);

  if (isYt && src) {
    let ytId = src;
    if (src.includes("v=")) ytId = src.split("v=")[1].split("&")[0];
    else if (src.includes("youtu.be/")) ytId = src.split("youtu.be/")[1].split("?")[0];
    else if (src.includes("/live/")) ytId = src.split("/live/")[1].split("?")[0];
    v.classList.add("hidden");
    yt.classList.remove("hidden");
    yt.src = `https://www.youtube.com/embed/${encodeURIComponent(ytId)}?autoplay=1&rel=0`;
    return;
  }

  if (!src) {
    skyToast("⚠️ Is class ka video link missing hai — 'Report Error' dabayein.", "warning");
    return;
  }

  yt.classList.add("hidden");
  v.classList.remove("hidden");

  const mTok = src.match(/(edge-cache-token=[^&]+)/);
  SKY.player.cachedEdgeTok = mTok ? mTok[1] : "";
  const resumeAt = parseFloat(localStorage.getItem(`sky_resume_${lec.lecture_id}`) || "0");

  if ((src.includes(".m3u8") || src.includes("classx.co.in") || src.includes("akamai.net.in")) && !src.includes(".mp4") && window.Hls && Hls.isSupported()) {
    const proxied = `${PROXY_ALL_STREAM}${encodeURIComponent(src)}`;
    const hls = new Hls({ enableWorker: true, lowLatencyMode: false, backBufferLength: 30, maxBufferLength: 25, loader: SkyHlsLoader });
    SKY.player.hls = hls;
    hls.loadSource(proxied);
    hls.attachMedia(v);
    hls.on(Hls.Events.MANIFEST_PARSED, (_, data) => {
      if (resumeAt > 5) v.currentTime = resumeAt;
      v.play().catch(() => {});
      if ((!lec.qualities || Object.keys(lec.qualities).length <= 1) && data.levels && data.levels.length > 1) {
        const qWrap = document.getElementById("playerQualityWrap");
        const qBtns = document.getElementById("playerQualityBtns");
        qWrap.classList.remove("hidden");
        qBtns.innerHTML = `<button onclick="setHlsLevel(-1)" class="px-2 py-1 rounded bg-blue-600 text-white border-0 cursor-pointer">Auto</button>` +
          data.levels.map((lv, li) => `<button onclick="setHlsLevel(${li})" class="px-2 py-1 rounded bg-slate-800 text-white border-0 cursor-pointer">${lv.height || li}p</button>`).join("");
      }
    });
    hls.on(Hls.Events.ERROR, (_, d) => {
      if (d.fatal && d.type === Hls.ErrorTypes.MEDIA_ERROR) {
        try { hls.recoverMediaError(); } catch {}
      }
    });
  } else {
    v.src = src;
    v.onloadedmetadata = () => { if (resumeAt > 5) v.currentTime = resumeAt; v.play().catch(() => {}); };
  }
}

function stopSkyVideoMedia() {
  if (SKY.player.hls) { try { SKY.player.hls.destroy(); } catch {} SKY.player.hls = null; }
  const v = document.getElementById("skyVideo");
  if (v) { v.pause(); v.removeAttribute("src"); v.load(); }
  const yt = document.getElementById("skyYtFrame");
  if (yt) yt.src = "";
}

window.closeSkyPlayer = function() {
  if (SKY.player.saveInterval) clearInterval(SKY.player.saveInterval);
  stopSkyVideoMedia();
  document.getElementById("skyPlayerOverlay").classList.remove("show");
};

window.playerTogglePlay = function() { const v = document.getElementById("skyVideo"); if (v) v.paused ? v.play().catch(() => {}) : v.pause(); };
window.playerSeekDelta = function(d) { const v = document.getElementById("skyVideo"); if (v && Number.isFinite(v.duration)) v.currentTime = Math.max(0, Math.min(v.duration, v.currentTime + d)); };
window.playerSeekToRange = function(val) { const v = document.getElementById("skyVideo"); if (v && Number.isFinite(v.duration)) v.currentTime = (Number(val) / 1000) * v.duration; };
window.playerToggleFullscreen = function() { const st = document.getElementById("playerStage"); if (!document.fullscreenElement) st.requestFullscreen?.().catch(() => {}); else document.exitFullscreen?.().catch(() => {}); };
window.togglePlayerSettMenu = function() { document.getElementById("playerSettPopup").classList.toggle("hidden"); };
window.setPlayerSpeed = function(spd) { const v = document.getElementById("skyVideo"); if (v) v.playbackRate = spd; document.getElementById("playerSpdBadge").textContent = `${spd}x`; document.getElementById("playerSettPopup").classList.add("hidden"); };
window.setHlsLevel = function(li) { if (SKY.player.hls) SKY.player.hls.currentLevel = li; document.getElementById("playerSettPopup").classList.add("hidden"); };

function updatePlayerStatusBtn() {
  const lec = SKY.player.lec, btn = document.getElementById("playerStatusCycleBtn");
  if (!lec || !btn) return;
  const st = SKY.lectureStatuses[lec.lecture_id] || "not_complete";
  const b = statusLabelBadge(st);
  btn.textContent = b.txt;
  btn.className = `px-3.5 py-2 rounded-xl font-extrabold text-xs border cursor-pointer shrink-0 ${st === "completed" ? "bg-emerald-600 text-white border-emerald-400" : (st === "revision" ? "bg-orange-600 text-white border-orange-400" : "bg-slate-800 text-white border-slate-600")}`;
}

window.cycleActiveLectureStatus = async function() {
  if (!SKY.player.lec) return;
  const cur = SKY.lectureStatuses[SKY.player.lec.lecture_id] || "not_complete";
  await setLecture3State(SKY.player.lec.lecture_id, SKY.player.lec.title, nextStateValue(cur));
  updatePlayerStatusBtn();
};

window.openInlinePlayerPdf = function(num) {
  const lec = SKY.player.lec; if (!lec) return;
  const u = num === 2 ? lec.pdf2_url : lec.pdf1_url; if (!u) return;
  const viewerUrl = u.includes("drive.google.com") ? u.replace(/\/view.*/, "/preview") : `https://pdfweb.classx.co.in/pdfjs-latest/web/viewer.html?file=${encodeURIComponent(u)}&save_flag=1&is_encrypted=0`;
  document.getElementById("inlinePlayerPdfFrame").src = viewerUrl;
  document.getElementById("inlinePlayerPdfBox").classList.remove("hidden");
  saveToLocalDownloads("pdfs", { title: lec.title, url: u });
};
window.closeInlinePlayerPdf = function() {
  document.getElementById("inlinePlayerPdfFrame").src = "";
  document.getElementById("inlinePlayerPdfBox").classList.add("hidden");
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

(function bindSkyVideoEvents() {
  const v = document.getElementById("skyVideo");
  if (!v) return;
  v.onplay = () => { document.getElementById("playerPlayPauseBtn").textContent = "⏸"; };
  v.onpause = () => { document.getElementById("playerPlayPauseBtn").textContent = "▶"; };
  v.ontimeupdate = () => {
    if (!Number.isFinite(v.duration) || v.duration <= 0) return;
    document.getElementById("playerSeekBar").value = Math.round((v.currentTime / v.duration) * 1000);
    document.getElementById("playerTimeTxt").textContent = `${fmtMS(v.currentTime)} / ${fmtMS(v.duration)}`;
  };
  v.onended = () => { if (SKY.player.lec) setLecture3State(SKY.player.lec.lecture_id, SKY.player.lec.title, "completed"); };
})();

window.openFullscreenPdf = function(url, title = "PDF Notes") {
  if (!url) return;
  const viewerUrl = url.includes("drive.google.com") ? url.replace(/\/view.*/, "/preview") : `https://pdfweb.classx.co.in/pdfjs-latest/web/viewer.html?file=${encodeURIComponent(url)}&save_flag=1&is_encrypted=0`;
  document.getElementById("fullPdfTitle").textContent = title;
  document.getElementById("fullPdfRawLink").href = url;
  document.getElementById("fullPdfFrame").src = viewerUrl;
  const ov = document.getElementById("skyPdfOverlay");
  ov.classList.remove("hidden"); ov.classList.add("flex");
  saveToLocalDownloads("pdfs", { title, url });
};
window.closeFullscreenPdf = function() {
  document.getElementById("fullPdfFrame").src = "";
  const ov = document.getElementById("skyPdfOverlay");
  ov.classList.add("hidden"); ov.classList.remove("flex");
};

// =========================================================================
// 9. EXACT INDEX(14).HTML PURCHASE MODAL + REFER COINS + DUAL UPI/QR/UTR
// =========================================================================
window.openUnlockModal = async function(item) {
  if (!requireLoginPrompt("Batch / Test Series Unlock")) return;
  await syncWalletAndStatuses();

  const base = Number(item.price_inr || 0);
  SKY.checkout = { item, basePrice: base, couponCode: "", couponDisc: 0, coinsUsed: 0, coinsDisc: 0, finalPrice: base, lastUpiLabel: "UPI_1" };

  document.getElementById("unlockItemName").textContent = item.item_title || "Premium Series";
  document.getElementById("chkCouponInput").value = "";
  document.getElementById("chkUtrInput").value = "";
  document.getElementById("chkActCodeInput").value = "";
  document.getElementById("chkUseCoinsToggle").checked = false;

  try {
    const saved = JSON.parse(localStorage.getItem("rwa_sky_saved_coupon") || "null");
    if (saved && (Date.now() - saved.ts < 300000) && saved.item_id === item.item_id) {
      SKY.checkout.couponCode = saved.code;
      SKY.checkout.couponDisc = Number(saved.disc || 0);
      document.getElementById("chkCouponInput").value = saved.code;
    }
  } catch {}

  const rc = (SKY.boot && SKY.boot.refer_coins) || { enabled: true, coin_value_inr: 1, max_coin_usage_pct: 100 };
  const pc = (SKY.boot && SKY.boot.payment_config) || {};
  document.getElementById("chkCoinsBox").classList.toggle("hidden", !rc.enabled);
  document.getElementById("chkAvailCoins").textContent = SKY.wallet.coins || 0;
  document.getElementById("chkCoinRuleTxt").textContent = `1 Coin = ₹${rc.coin_value_inr || 1} • Max ${rc.max_coin_usage_pct || 100}% usable`;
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
  const rc = (SKY.boot && SKY.boot.refer_coins) || { enabled: true, coin_value_inr: 1, max_coin_usage_pct: 100 };
  const afterCoupon = Math.max(0, c.basePrice - c.couponDisc);
  const useCoins = document.getElementById("chkUseCoinsToggle").checked && rc.enabled;
  if (useCoins && (SKY.wallet.coins || 0) > 0) {
    const coinVal = Number(rc.coin_value_inr || 1);
    const maxCoins = Math.floor((afterCoupon * (Number(rc.max_coin_usage_pct || 100) / 100)) / coinVal);
    c.coinsUsed = Math.min(SKY.wallet.coins || 0, maxCoins);
    c.coinsDisc = Number((c.coinsUsed * coinVal).toFixed(2));
  } else { c.coinsUsed = 0; c.coinsDisc = 0; }
  c.finalPrice = Math.max(0, Number((afterCoupon - c.coinsDisc).toFixed(2)));

  document.getElementById("chkBasePrice").textContent = `₹${c.basePrice}`;
  document.getElementById("chkCouponDisc").textContent = `- ₹${c.couponDisc}`;
  document.getElementById("chkCoinsDisc").textContent = `- ₹${c.coinsDisc}${c.coinsUsed ? ` (${c.coinsUsed} coins)` : ""}`;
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
  const upiLink = `upi://pay?pa=${encodeURIComponent(res.data.upi_id)}&pn=${encodeURIComponent(res.data.merchant_name || "RWA Sky")}&am=${SKY.checkout.finalPrice}&cu=INR&tn=${encodeURIComponent(tn)}`;
  openExternalSmart(upiLink);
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
  const c = SKY.checkout;
  const utr = (document.getElementById("chkUtrInput").value || "").trim();
  if (c.finalPrice > 0 && utr.length < 12) return skyToast("Sahi 12-Digit UTR Number dalein!", "warning");
  const res = await skyApi(`/api/v1/sky/${SKY.slug}/utr/submit`, "POST", {
    user_id: SKY.user.user_id, user_name: SKY.user.name, phone: SKY.user.phone || SKY.user.user_id,
    item_id: c.item.item_id, item_type: c.item.item_type, item_title: c.item.item_title,
    base_price: c.basePrice, coupon_code: c.couponCode, coupon_discount: c.couponDisc,
    use_coins: c.coinsUsed, utr, upi_used: c.lastUpiLabel
  });
  if (!res.ok) return skyToast(res.data.message || "Submission failed", "error");
  localStorage.removeItem("rwa_sky_saved_coupon");
  closeModalById("unlockModal");
  await syncWalletAndStatuses();
  showSkyAlert(res.data.auto_unlocked ? "🎉 Unlocked!" : "✅ UTR Submitted", res.data.message);
  if (res.data.auto_unlocked) {
    if (SKY.activeView === "courses") loadCoursesList();
    else if (SKY.activeView === "tests") loadTestsList();
  }
};

window.redeemSkyActivationCode = async function() {
  const code = (document.getElementById("chkActCodeInput").value || "").trim().toUpperCase();
  if (!code) return skyToast("Activation code dalein.", "warning");
  const res = await skyApi(`/api/v1/sky/${SKY.slug}/code/redeem`, "POST", { user_id: SKY.user.user_id, code });
  if (!res.ok) return skyToast(res.data.message || "Invalid code", "error");
  closeModalById("unlockModal");
  skyToast(res.data.message || "✅ Unlocked!", "success");
  if (SKY.activeView === "courses") loadCoursesList();
  else if (SKY.activeView === "tests") loadTestsList();
};

// =========================================================================
// 10. 3-TAB DARK-NAVY PROGRESS REPORT (EXACT SCREENSHOTS 8-13 MATCH)
// =========================================================================
async function loadProgressReport() {
  if (!requireLoginPrompt("Progress Report")) return;
  const u = SKY.user;
  document.getElementById("progAvatarChar").textContent = (u.name || "R").charAt(0).toUpperCase();
  document.getElementById("progUserName").textContent = (u.name || "STUDENT").toUpperCase();
  document.getElementById("progUserPhone").textContent = u.phone || u.user_id;

  const res = await skyApi(`/api/v1/sky/${SKY.slug}/progress?user_id=${encodeURIComponent(u.user_id)}`);
  if (!res.ok) return;
  const d = res.data;
  SKY.progressCache = d;
  const s = d.summary || {};

  document.getElementById("progLastLogin").textContent = `Last login: ${s.last_login_at || "--"}`;
  document.getElementById("progVideosCount").textContent = s.videos_watched || 0;
  document.getElementById("progWatchDuration").textContent = fmtHMS(s.total_watch_sec || 0);
  document.getElementById("progTestsCount").textContent = s.tests_attempted || 0;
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

  const cList = document.getElementById("progEnrolledCoursesList");
  const ec = d.enrolled_courses || [];
  cList.innerHTML = ec.length ? ec.map(c => `
    <div class="flex items-center gap-3 pb-3 border-b border-slate-100 last:border-0">
      <div class="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0">📖</div>
      <div class="min-w-0 flex-1">
        <div class="font-bold text-xs truncate">${esc(c.course_name)}</div>
        <div class="flex items-center gap-2 mt-1.5">
          <div class="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden"><div class="h-full bg-indigo-700 rounded-full" style="width:${Math.max(2, c.completion_pct)}%"></div></div>
          <span class="text-[10px] font-bold text-slate-500 shrink-0">${c.completed_videos}/${c.total_videos} videos</span>
        </div>
        <div class="text-[10px] text-slate-400 mt-0.5">Remaining: ${c.remaining_videos}${c.revision_videos ? ` • 🔁 ${c.revision_videos} Revision` : ""}</div>
      </div>
      <span class="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 font-black text-xs shrink-0">${c.completion_pct}%</span>
    </div>`).join("") : `<div class="text-center py-4 text-xs text-slate-400 font-bold">No courses started yet.</div>`;

  const tList = document.getElementById("progEnrolledTestsList");
  const et = d.enrolled_test_series || [];
  tList.innerHTML = et.length ? et.map(t => `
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

  const scList = document.getElementById("progScorecardsList");
  const scs = d.recent_scorecards || [];
  scList.innerHTML = scs.length ? scs.map(sc => `
    <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex justify-between items-center text-xs">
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
// 11. NOTIFICATIONS FEED (DEEP-LINK CLICKABLE!), DOWNLOADS & PROFILE
// =========================================================================
async function loadNotificationsFeed() {
  const body = document.getElementById("notificationsListBody");
  body.innerHTML = `<div class="sky-card p-8 text-center text-xs font-bold text-slate-500">🔄 Loading Notifications...</div>`;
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
        ${n.image_url ? `<img src="${esc(n.image_url)}" class="w-full rounded-xl object-cover max-h-52" onerror="this.style.display='none'">` : ""}
        <div class="flex items-center justify-between pt-1">
          <span class="text-[11px] font-bold text-blue-700">🕒 ${esc(n.created_at)}</span>
          ${hasLink ? `<span class="px-3 py-1 rounded-full bg-blue-600 text-white text-[10px] font-black">${esc(n.action_label || "Open Now →")}</span>` : ""}
        </div>
      </div>`;
  }).join("");
}

function saveToLocalDownloads(bucket, item) {
  try {
    const key = `rwa_sky_dl_${bucket}`;
    let arr = JSON.parse(localStorage.getItem(key) || "[]");
    arr = [item, ...arr.filter(x => x.url !== item.url)].slice(0, 40);
    localStorage.setItem(key, JSON.stringify(arr));
  } catch {}
}

window.switchDownloadsTab = function(tab) {
  SKY.downloadsTab = tab;
  document.getElementById("dlTabVideos").className = tab === "videos" ? "px-4 py-2 rounded-xl bg-blue-700 text-white font-extrabold text-xs border-0 cursor-pointer" : "px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 font-extrabold text-xs cursor-pointer";
  document.getElementById("dlTabPdfs").className = tab === "pdfs" ? "px-4 py-2 rounded-xl bg-blue-700 text-white font-extrabold text-xs border-0 cursor-pointer" : "px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 font-extrabold text-xs cursor-pointer";
  renderDownloadsList();
};

function renderDownloadsList() {
  const body = document.getElementById("downloadsListBody");
  const arr = JSON.parse(localStorage.getItem(`rwa_sky_dl_${SKY.downloadsTab}`) || "[]");
  if (!arr.length) {
    body.innerHTML = `<div class="flex-1 flex flex-col items-center justify-center py-20 text-center text-slate-500"><div class="text-6xl mb-3 opacity-40">👻</div><div class="font-black text-lg text-slate-800">Whoops!</div><div class="text-xs mt-1">We couldn't find any results</div></div>`;
    return;
  }
  body.innerHTML = arr.map((it, idx) => `
    <div class="sky-card p-3.5 mb-2.5 flex items-center justify-between gap-2">
      <div class="min-w-0 flex-1 font-bold text-xs truncate">📄 ${esc(it.title)}</div>
      <div class="flex gap-1.5 shrink-0">
        <button onclick="openDownloadPdfByIdx(${idx})" class="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-black text-[11px] border-0 cursor-pointer">Open</button>
        <button onclick="removeLocalDownload(${idx})" class="px-2.5 py-1.5 rounded-lg bg-rose-100 text-rose-700 font-black text-[11px] border-0 cursor-pointer">✕</button>
      </div>
    </div>`).join("");
}
window.openDownloadPdfByIdx = function(idx) {
  const arr = JSON.parse(localStorage.getItem(`rwa_sky_dl_${SKY.downloadsTab}`) || "[]");
  if (arr[idx]) openFullscreenPdf(arr[idx].url, arr[idx].title);
};
window.removeLocalDownload = function(idx) {
  const key = `rwa_sky_dl_${SKY.downloadsTab}`;
  const arr = JSON.parse(localStorage.getItem(key) || "[]");
  arr.splice(idx, 1);
  localStorage.setItem(key, JSON.stringify(arr));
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
  const res = await skyApi(`/api/v1/sky/${SKY.slug}/profile`, "POST", upd);
  if (res.ok) {
    SKY.user = { ...SKY.user, ...upd };
    saveLocalUser();
    refreshUserUiHeaders();
    closeModalById("editProfileModal");
    skyToast("✅ Profile updated!", "success");
  }
};

// =========================================================================
// 12. BUILT-IN TCS CBT ENGINE (LIVE RWA + ALLSWBATCH22 + MONGODB BACKUP!)
// =========================================================================
function normalizeRwaQuestions(rawArr) {
  return (rawArr || []).map((q, i) => ({
    q_id: String(q.id || q.q_id || `q_${i}`),
    subject: q.section_name || q.subject || "General",
    question_en: q.question_en || q.question || q.question_text || "",
    question_hi: q.question_hi || q.question_hindi || q.question || "",
    options_en: q.options_en || [q.option_1 || q.opt1, q.option_2 || q.opt2, q.option_3 || q.opt3, q.option_4 || q.opt4].filter(Boolean),
    options_hi: q.options_hi || [q.option_1 || q.opt1, q.option_2 || q.opt2, q.option_3 || q.opt3, q.option_4 || q.opt4].filter(Boolean),
    correct_index: q.correct_index !== undefined ? Number(q.correct_index) : Math.max(0, (parseInt(q.answer || q.correct_option || "1", 10) || 1) - 1),
    solution: q.solution || q.solution_text || q.explanation || ""
  }));
}

window.launchNativeCbtByIdx = async function(idx) {
  const ex = SKY.testsCache.cbt[idx];
  if (!ex) return;
  const res = await skyApi(`/api/v1/public/cbt/exam/${encodeURIComponent(ex.exam_id)}`);
  if (!res.ok || !res.data.questions || !res.data.questions.length) {
    return skyToast("Is test mein questions load nahi hue.", "warning");
  }
  startSkyCbtSession({
    exam_id: ex.exam_id, title: ex.title, duration_mins: ex.duration_mins || 60,
    marks_pos: ex.marks_pos || 2, marks_neg: ex.marks_neg || 0.25
  }, normalizeRwaQuestions(res.data.questions));
};

window.launchUnifiedTestByIdx = async function(idx) {
  const t = SKY.testNav.titles[idx];
  if (!t) return;
  const tid = String(t.test_id || t.id);
  const sid = String(t.series_id || (SKY.testNav.series && SKY.testNav.series.series_id) || "");
  skyToast("🔄 Loading Test Questions (Live + MongoDB Backup)...", "info");

  let rawQuestions = [];
  let loadedFrom = "live";
  const primary = await getPrimaryLiveToken();

  // 1. Live test_questions_url (Direct -> allswbatch22 raw proxy)
  const rawQUrlField = t.test_questions_url || t.questions_url || "";
  const qUrl = decryptAppX(String(rawQUrlField));
  if (qUrl && qUrl.startsWith("http")) {
    for (const u of [qUrl, `${PROXY_ALL_RAW}${encodeURIComponent(qUrl)}`]) {
      try {
        const r = await fetch(u, { cache: "no-store" });
        if (r.ok) {
          const j = await r.json();
          const arr = Array.isArray(j) ? j : (j.data || j.questions || []);
          if (arr && arr.length) { rawQuestions = arr; break; }
        }
      } catch {}
    }
  }

  // 2. Next.js terms.json / attempt.json via cookie worker
  if (!rawQuestions.length && sid) {
    for (const kind of ["terms.json", "attempt.json"]) {
      const target = `https://rojgarwithankit.co.in/_next/data/${NEXT_BUILD_ID}/test-series/${sid}/test-ssc/${tid}/${kind}?id=${sid}&testId=${tid}`;
      const j = await rwaLiveGet(target, primary.token, primary.userId, { useCookieWorker: true, allowProxy: true });
      if (j && j.buildId && j.buildId !== NEXT_BUILD_ID) {
        NEXT_BUILD_ID = j.buildId;
        localStorage.setItem("rwa_next_build_id", NEXT_BUILD_ID);
      }
      if (j && j.pageProps) {
        const secs = j.pageProps.testSections || j.pageProps.test_sections || (j.pageProps.test && j.pageProps.test.testSections) || [];
        secs.forEach(s => {
          const sname = s.section_title || s.section_name || s.title || "General";
          (s.questions || []).forEach(q => rawQuestions.push({ ...q, section_name: sname }));
        });
        if (!rawQuestions.length && j.pageProps.test && j.pageProps.test.test_questions_url) {
          const q2 = decryptAppX(String(j.pageProps.test.test_questions_url));
          if (q2 && q2.startsWith("http")) {
            try {
              const r = await fetch(`${PROXY_ALL_RAW}${encodeURIComponent(q2)}`, { cache: "no-store" });
              if (r.ok) {
                const jq = await r.json();
                rawQuestions = Array.isArray(jq) ? jq : (jq.data || jq.questions || []);
              }
            } catch {}
          }
        }
        if (rawQuestions.length) break;
      }
    }
  }

  // 3. Automatic MongoDB Backup Fallback (`vault_test_data`)
  if (!rawQuestions.length) {
    const vRes = await skyApi(`/api/v1/sky/${SKY.slug}/vault-test-data/${encodeURIComponent(tid)}`);
    if (vRes.ok && vRes.data.test_data && Array.isArray(vRes.data.test_data.questions) && vRes.data.test_data.questions.length) {
      rawQuestions = vRes.data.test_data.questions;
      loadedFrom = "mongodb_backup";
      skyToast("☁️ Loaded from MongoDB Backup Vault!", "success");
    }
  }

  if (!rawQuestions.length) {
    return skyToast("❌ Is test ke questions live server aur MongoDB backup dono mein nahi mile.", "error");
  }

  const timeStr = String(t.time || "60").trim();
  const mins = timeStr.includes("+") ? timeStr.split("+").reduce((a, b) => a + (parseInt(b, 10) || 0), 0) : (parseInt(timeStr, 10) || 60);
  startSkyCbtSession({
    exam_id: tid, title: t.title || `Mock Test #${tid}`,
    duration_mins: mins || 60, marks_pos: 2, marks_neg: 0.5, source: loadedFrom
  }, normalizeRwaQuestions(rawQuestions));
};

function startSkyCbtSession(exam, questions) {
  SKY.cbt = { exam, questions, idx: 0, answers: {}, marked: {}, lang: "en", secLeft: (exam.duration_mins || 20) * 60, timer: null, submitted: false, lastRes: null };
  document.getElementById("skyCbtOverlay").classList.add("show");
  document.getElementById("cbtFooter").classList.remove("hidden");
  renderActiveCbtQuestion();

  if (SKY.cbt.timer) clearInterval(SKY.cbt.timer);
  SKY.cbt.timer = setInterval(() => {
    if (SKY.cbt.submitted) return;
    SKY.cbt.secLeft--;
    document.getElementById("cbtTimerTxt").textContent = fmtHMS(SKY.cbt.secLeft);
    if (SKY.cbt.secLeft <= 0) submitSkyCbt();
  }, 1000);
}

function renderActiveCbtQuestion() {
  const c = SKY.cbt, q = c.questions[c.idx];
  if (!q) return;
  const qTxt = (c.lang === "hi" && q.question_hi) ? q.question_hi : (q.question_en || q.question_hi || "");
  const opts = (c.lang === "hi" && q.options_hi && q.options_hi.length) ? q.options_hi : (q.options_en || []);
  const chosen = c.answers[c.idx];

  document.getElementById("cbtBody").innerHTML = `
    <div class="max-w-2xl mx-auto space-y-3">
      <div class="flex justify-between items-center text-xs font-extrabold text-slate-600">
        <span class="px-2.5 py-1 rounded-full bg-indigo-100 text-indigo-800">Q.${c.idx + 1} / ${c.questions.length} • ${esc(q.subject || "General")}</span>
        <span class="text-emerald-700">+${c.exam.marks_pos} / -${c.exam.marks_neg}</span>
      </div>
      <div class="bg-white p-4 rounded-2xl border border-slate-200 font-bold text-sm leading-relaxed">${qTxt}</div>
      <div>
        ${opts.map((o, oi) => `
          <div onclick="selectCbtOpt(${oi})" class="cbt-opt ${chosen === oi ? "selected" : ""}">
            <span class="font-black text-blue-700">${["A", "B", "C", "D", "E"][oi]}.</span>
            <div class="flex-1">${o}</div>
          </div>`).join("")}
      </div>
    </div>`;
  if (window.MathJax && MathJax.typesetPromise) MathJax.typesetPromise([document.getElementById("cbtBody")]).catch(() => {});
}

window.selectCbtOpt = function(oi) { SKY.cbt.answers[SKY.cbt.idx] = oi; renderActiveCbtQuestion(); };
window.cbtPrevQ = function() { if (SKY.cbt.idx > 0) { SKY.cbt.idx--; renderActiveCbtQuestion(); } };
window.cbtSaveNext = function() { if (SKY.cbt.idx < SKY.cbt.questions.length - 1) { SKY.cbt.idx++; renderActiveCbtQuestion(); } else cbtConfirmSubmit(); };
window.cbtMarkReview = function() { SKY.cbt.marked[SKY.cbt.idx] = !SKY.cbt.marked[SKY.cbt.idx]; cbtSaveNext(); };
window.toggleCbtLang = function() { SKY.cbt.lang = SKY.cbt.lang === "en" ? "hi" : "en"; if (!SKY.cbt.submitted) renderActiveCbtQuestion(); };
window.toggleCbtPalette = function() {
  const dr = document.getElementById("cbtPaletteDrawer");
  dr.classList.toggle("hidden");
  if (!dr.classList.contains("hidden")) {
    document.getElementById("cbtPaletteGrid").innerHTML = SKY.cbt.questions.map((_, i) => {
      const cls = SKY.cbt.answers[i] !== undefined ? "bg-blue-600 text-white" : (SKY.cbt.marked[i] ? "bg-amber-400 text-slate-900" : "bg-slate-200 text-slate-700");
      return `<button onclick="SKY.cbt.idx=${i}; toggleCbtPalette(); renderActiveCbtQuestion();" class="h-10 rounded-lg font-black text-xs border-0 cursor-pointer ${cls}">${i + 1}</button>`;
    }).join("");
  }
};

window.bookmarkActiveCbtQ = async function() {
  if (!requireLoginPrompt("Bookmark Question")) return;
  const q = SKY.cbt.questions[SKY.cbt.idx];
  if (!q) return;
  await skyApi(`/api/v1/sky/${SKY.slug}/bookmarks`, "POST", {
    user_id: SKY.user.user_id, bucket: "bookmark", q_id: q.q_id || `bq_${SKY.cbt.idx}`,
    exam_title: SKY.cbt.exam.title, subject: q.subject || "General",
    question_en: q.question_en || "", question_hi: q.question_hi || "",
    options_en: q.options_en || [], options_hi: q.options_hi || [],
    correct_index: q.correct_index || 0, solution: q.solution || ""
  });
  skyToast("⭐ Question Bookmarked!", "success");
};

window.cbtConfirmSubmit = function() { if (confirm("Submit Mock Test now?")) submitSkyCbt(); };

async function submitSkyCbt() {
  if (SKY.cbt.timer) clearInterval(SKY.cbt.timer);
  SKY.cbt.submitted = true;
  document.getElementById("cbtFooter").classList.add("hidden");

  const c = SKY.cbt;
  let corr = 0, wrong = 0, skip = 0;
  const wrongQs = [];
  c.questions.forEach((q, i) => {
    const ch = c.answers[i];
    if (ch === undefined) skip++;
    else if (ch === Number(q.correct_index || 0)) corr++;
    else { wrong++; wrongQs.push(q); }
  });
  const pos = Number(c.exam.marks_pos || 2), neg = Number(c.exam.marks_neg || 0.25);
  const maxM = Number((c.questions.length * pos).toFixed(1));
  const score = Number((corr * pos - wrong * neg).toFixed(2));
  const acc = (corr + wrong) > 0 ? Math.round((corr / (corr + wrong)) * 100) : 0;
  c.lastRes = { score, maxM, corr, wrong, skip, acc };

  if (SKY.user) {
    skyApi(`/api/v1/sky/${SKY.slug}/progress`, "POST", { user_id: SKY.user.user_id, kind: "test" }).catch(() => {});
    wrongQs.slice(0, 20).forEach(wq => {
      skyApi(`/api/v1/sky/${SKY.slug}/bookmarks`, "POST", {
        user_id: SKY.user.user_id, bucket: "mistake", q_id: wq.q_id || `mq_${Math.random().toString(36).slice(2, 8)}`,
        exam_title: c.exam.title, subject: wq.subject || "General",
        question_en: wq.question_en || "", question_hi: wq.question_hi || "",
        options_en: wq.options_en || [], options_hi: wq.options_hi || [],
        correct_index: wq.correct_index || 0, solution: wq.solution || ""
      }).catch(() => {});
    });
  }

  document.getElementById("cbtBody").innerHTML = `
    <div class="max-w-xl mx-auto space-y-4 pb-10">
      <div class="bg-gradient-to-br from-blue-700 to-indigo-900 text-white p-5 rounded-3xl text-center space-y-2 shadow-xl">
        <div class="text-xs font-black uppercase opacity-80">🏆 Official Scorecard</div>
        <div class="font-black text-lg">${esc(c.exam.title)}</div>
        <div class="text-4xl font-black">${score} <span class="text-base opacity-80">/ ${maxM}</span></div>
        <div class="flex justify-center gap-3 text-xs font-bold pt-1">
          <span class="px-2.5 py-1 rounded-full bg-emerald-500/30">✓ ${corr}</span>
          <span class="px-2.5 py-1 rounded-full bg-rose-500/30">✕ ${wrong}</span>
          <span class="px-2.5 py-1 rounded-full bg-white/20">− ${skip}</span>
          <span class="px-2.5 py-1 rounded-full bg-amber-400/30">🎯 ${acc}%</span>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-2.5">
        <button onclick="shareSkyScorecardPng()" class="py-3 rounded-xl bg-emerald-600 text-white font-black text-xs border-0 cursor-pointer">📸 Share Scorecard PNG</button>
        <button onclick="exitSkyCbt()" class="py-3 rounded-xl bg-slate-900 text-white font-black text-xs border-0 cursor-pointer">🏠 Done & Exit</button>
      </div>

      <div class="space-y-2.5">
        <div class="font-black text-sm">💡 Detailed Solutions</div>
        ${c.questions.map((q, i) => {
          const ch = c.answers[i], ans = Number(q.correct_index || 0);
          const opts = q.options_en || [];
          return `
            <div class="bg-white p-3.5 rounded-2xl border border-slate-200 space-y-1.5 text-xs">
              <div class="font-black text-indigo-700">Q.${i + 1} ${ch === undefined ? "− Skipped" : (ch === ans ? "✅ Correct" : "❌ Wrong")}</div>
              <div class="font-bold">${q.question_en || q.question_hi}</div>
              <div class="text-emerald-700 font-extrabold">Correct: ${["A", "B", "C", "D"][ans]}. ${opts[ans] || ""}</div>
              ${q.solution ? `<div class="p-2 rounded-lg bg-slate-50 text-slate-600">${q.solution}</div>` : ""}
            </div>`;
        }).join("")}
      </div>
    </div>`;
}

window.shareSkyScorecardPng = function() {
  const r = SKY.cbt.lastRes;
  if (!r) return;
  const cv = document.createElement("canvas");
  cv.width = 900; cv.height = 960;
  const ctx = cv.getContext("2d");
  const g = ctx.createLinearGradient(0, 0, 900, 960);
  g.addColorStop(0, "#0b6ef3"); g.addColorStop(1, "#1e1b4b");
  ctx.fillStyle = g; ctx.fillRect(0, 0, 900, 960);
  ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.roundRect(55, 140, 790, 740, 34); ctx.fill();
  ctx.fillStyle = "#ffffff"; ctx.textAlign = "center";
  ctx.font = "900 40px Segoe UI, Arial"; ctx.fillText("RWA SKY PORTAL", 450, 78);
  ctx.font = "700 20px Segoe UI, Arial"; ctx.fillStyle = "#bfdbfe"; ctx.fillText("MOCK TEST OFFICIAL SCORECARD", 450, 114);
  ctx.fillStyle = "#0f172a"; ctx.font = "900 34px Segoe UI, Arial"; ctx.fillText((SKY.user && SKY.user.name) || "Student", 450, 225);
  ctx.fillStyle = "#2563eb"; ctx.font = "700 22px Segoe UI, Arial"; ctx.fillText((SKY.cbt.exam.title || "Mock Test").slice(0, 42), 450, 268);
  ctx.fillStyle = "#eff6ff"; ctx.beginPath(); ctx.roundRect(120, 310, 660, 175, 24); ctx.fill();
  ctx.fillStyle = "#1d4ed8"; ctx.font = "900 72px Segoe UI, Arial"; ctx.fillText(`${r.score} / ${r.maxM}`, 450, 415);
  ctx.fillStyle = "#475569"; ctx.font = "800 22px Segoe UI, Arial"; ctx.fillText(`🎯 Accuracy: ${r.acc}%  •  ✓ ${r.corr}  •  ✕ ${r.wrong}  •  − ${r.skip}`, 450, 462);
  ctx.fillStyle = "#0f172a"; ctx.font = "700 20px Segoe UI, Arial";
  ctx.fillText(`Refer Code: ${SKY.wallet.refer_code || "RWASKY"} • Join & Challenge Me!`, 450, 820);

  cv.toBlob(async blob => {
    if (!blob) return;
    const f = new File([blob], "RWA_Sky_Scorecard.png", { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [f] })) {
      try { await navigator.share({ title: "My RWA Scorecard", text: `Scored ${r.score}/${r.maxM} (${r.acc}% Accuracy)!`, files: [f] }); return; } catch {}
    }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `RWA_Scorecard_${Date.now()}.png`; a.click();
    skyToast("📸 Scorecard PNG saved! Share on WhatsApp Status.", "success");
  }, "image/png");
};

window.exitSkyCbt = function() {
  if (SKY.cbt.timer) clearInterval(SKY.cbt.timer);
  document.getElementById("skyCbtOverlay").classList.remove("show");
};

// =========================================================================
// 13. ALL UTILITY SCREENS (JOIN US, SUPPORT, REQUESTS, REVIEWS, BOOKMARKS,
//     REFER & COINS, CREATE TEST, CALCULATOR, FLASHCARDS, PDF CLASS NOTES)
// =========================================================================
window.openUtilityView = async function(kind) {
  const titles = {
    join_us: "Join Us", support: "Help & Support", requests: "Course / Test Request",
    reviews: "Reviews & Suggestions", bookmarks: "Saved Questions & Mistakes",
    refer: "Refer & Earn Coins", create_test: "Create Practice Test",
    calculator: "Score & Rank Calculator", flashcards: "Quick Revision Flashcards",
    pdf_notes: "PDF Class Notes", legal: "Terms & Privacy Policy"
  };
  VIEW_META.utility.title = titles[kind] || "RWA Sky";
  switchSkyView("utility");
  const box = document.getElementById("utilityBody");
  box.innerHTML = `<div class="sky-card p-8 text-center text-xs font-bold text-slate-500">🔄 Loading...</div>`;

  if (kind === "join_us") renderUtilJoinUs(box);
  else if (kind === "support") await renderUtilSupport(box);
  else if (kind === "requests") await renderUtilRequests(box);
  else if (kind === "reviews") await renderUtilReviews(box);
  else if (kind === "bookmarks") await renderUtilBookmarks(box);
  else if (kind === "refer") await renderUtilReferWallet(box);
  else if (kind === "create_test") await renderUtilCreateTest(box);
  else if (kind === "calculator") renderUtilRankCalculator(box);
  else if (kind === "flashcards") await renderUtilFlashcards(box);
  else if (kind === "pdf_notes") await renderUtilHubList(box, kind);
  else if (kind === "legal") box.innerHTML = `<div class="sky-card p-5 text-xs space-y-2"><h3 class="font-black text-base">Terms & Privacy Policy</h3><p class="text-slate-600 leading-relaxed">Yeh educational portal study materials, mock tests aur progress tracking ke liye hai. Account sharing ya unauthorized redistribution par account suspend kiya ja sakta hai.</p></div>`;
};

function renderUtilJoinUs(box) {
  const links = (SKY.boot && SKY.boot.join_links) || [];
  box.innerHTML = `
    <div class="sky-card p-4 text-center space-y-1">
      <div class="text-3xl">🌐</div>
      <div class="font-black text-base">Join Our Official Channels</div>
      <div class="text-xs text-slate-500">Free PDFs, Live Classes & Backup Links</div>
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
  await skyApi(`/api/v1/sky/${SKY.slug}/bookmarks?user_id=${encodeURIComponent(SKY.user.user_id)}&q_id=${encodeURIComponent(qid)}&bucket=${bucket}`, "DELETE");
  renderUtilBookmarks(document.getElementById("utilityBody"), bucket);
};
window.practiceSavedBucket = function(bucket) {
  if (!window._lastBucketRows || !window._lastBucketRows.length) return;
  startSkyCbtSession({ exam_id: `prac_${bucket}`, title: bucket === "mistake" ? "Mistake Bank Re-Practice" : "Bookmarked Questions Test", duration_mins: Math.max(5, window._lastBucketRows.length), marks_pos: 2, marks_neg: 0.5 }, window._lastBucketRows);
};

async function renderUtilReferWallet(box) {
  if (!requireLoginPrompt("Refer & Coin Wallet")) { box.innerHTML = ""; return; }
  const res = await skyApi(`/api/v1/sky/${SKY.slug}/wallet?user_id=${encodeURIComponent(SKY.user.user_id)}`);
  const w = (res.ok && res.data.wallet) || SKY.wallet;
  SKY.wallet = w;
  const txns = (res.ok && res.data.transactions) || [];
  const pays = (res.ok && res.data.payments) || [];
  const rc = (SKY.boot && SKY.boot.refer_coins) || { coins_per_refer: 50, coin_value_inr: 1 };

  box.innerHTML = `
    <div class="sky-card p-5 bg-gradient-to-br from-amber-500 to-orange-600 text-white text-center space-y-2">
      <div class="text-xs font-black uppercase opacity-90">🪙 My Coin Wallet Balance</div>
      <div class="text-4xl font-black">${w.coins || 0} Coins</div>
      <div class="text-xs font-bold opacity-90">1 Coin = ₹${rc.coin_value_inr || 1} • Use Coins to Buy Courses & Test Series!</div>
      <div class="bg-white/20 rounded-xl p-2.5 flex items-center justify-between gap-2 mt-2">
        <span class="font-mono font-black text-sm tracking-widest">${esc(w.refer_code || "--")}</span>
        <button onclick="shareSkyApp()" class="px-3 py-1.5 rounded-lg bg-white text-orange-700 font-black text-xs border-0 cursor-pointer">🔗 Share & Earn +${rc.coins_per_refer || 50}</button>
      </div>
      <div class="text-[11px] font-bold opacity-85">Total Referrals: ${w.referrals_count || 0} • Earned: ${w.total_earned || 0} • Spent: ${w.total_spent || 0}</div>
    </div>

    <div class="sky-card p-4 space-y-2">
      <div class="font-black text-sm">📒 Coin Passbook History</div>
      ${txns.length ? txns.map(t => `
        <div class="flex justify-between items-center text-xs py-2 border-b border-slate-100 last:border-0">
          <div><div class="font-bold">${esc(t.reason)}</div><div class="text-[10px] text-slate-400">${esc(t.created_at)}</div></div>
          <span class="font-black ${t.type === "credit" ? "text-emerald-600" : "text-rose-600"}">${t.type === "credit" ? "+" : "-"}${t.amount} 🪙</span>
        </div>`).join("") : `<div class="text-xs text-slate-400 text-center py-3">No coin transactions yet.</div>`}
    </div>

    <div class="sky-card p-4 space-y-2">
      <div class="font-black text-sm">🧾 My Purchase / UTR History</div>
      ${pays.length ? pays.map(p => `
        <div class="flex justify-between items-center text-xs py-2 border-b border-slate-100 last:border-0">
          <div><div class="font-bold">${esc(p.examName)}</div><div class="text-[10px] text-slate-400">UTR: ${esc(p.utr)} • ${esc(p.created_at)}</div></div>
          <div class="text-right"><div class="font-black">₹${p.amount}</div><span class="text-[10px] font-black ${p.status === "Used" ? "text-emerald-600" : (p.status === "Rejected" ? "text-rose-600" : "text-amber-600")}">${esc(p.status)}</span></div>
        </div>`).join("") : `<div class="text-xs text-slate-400 text-center py-3">No purchase requests yet.</div>`}
    </div>`;
}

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
  startSkyCbtSession({ exam_id: `custom_${Date.now()}`, title: `Custom Practice (${sub})`, duration_mins: Math.max(5, qs.length), marks_pos: 2, marks_neg: 0.5 }, normalizeRwaQuestions(qs));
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
      ${it.url ? `<div class="pt-1"><button onclick="openHubItemByIdx(${idx})" class="px-3.5 py-2 rounded-xl bg-blue-600 text-white font-black text-xs border-0 cursor-pointer">Open / View →</button></div>` : ""}
    </div>`).join("");
}
window.openHubItemByIdx = function(idx) {
  const it = (window._lastHubRows || [])[idx];
  if (!it || !it.url) return;
  if (it.url.includes(".pdf") || it.url.includes("drive.google.com")) openFullscreenPdf(it.url, it.title);
  else openExternalSmart(it.url);
};

// Global Search (#21)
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
    if (!term || (c.course_name || "").toLowerCase().includes(term)) hits.push({ tag: "💻 Batch", title: c.course_name, fn: `closeModalById('searchModal'); switchSkyView('courses'); setTimeout(()=>openCourseByIdx(${i}), 250);` });
  });
  SKY.testsCache.series.forEach((s, i) => {
    if (!term || (s.title || "").toLowerCase().includes(term)) hits.push({ tag: "📋 Series", title: s.title, fn: `closeModalById('searchModal'); switchSkyView('tests'); setTimeout(()=>openTestSeriesByIdx(${i}), 250);` });
  });
  SKY.testsCache.cbt.forEach((e, i) => {
    if (!term || (e.title || "").toLowerCase().includes(term)) hits.push({ tag: "📝 Mock", title: e.title, fn: `closeModalById('searchModal'); launchNativeCbtByIdx(${i});` });
  });
  resBox.innerHTML = hits.length ? hits.slice(0, 15).map(h => `
    <div onclick="${h.fn}" class="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex justify-between items-center gap-2 cursor-pointer">
      <span class="font-bold truncate">${esc(h.title)}</span>
      <span class="px-2 py-0.5 rounded bg-blue-100 text-blue-800 text-[10px] font-black shrink-0">${h.tag}</span>
    </div>`).join("") : `<div class="text-center py-6 text-slate-400 font-bold">Koi match nahi mila (pehle Paid Classes ya Tests open karke cache load karein).</div>`;
};

// =========================================================================
// 14. APP BOOT
// =========================================================================
(async function initRwaSkyPortal() {
  resolveApiAndSlug();
  loadLocalUser();
  if (SKY.user && SKY.user.token && !isJwtExpired(SKY.user.token)) {
    syncRwaCookies(SKY.user.token, SKY.user.user_id);
  }
  refreshUserUiHeaders();
  await bootstrapSkyApp();

  if (!SKY.user) {
    openLoginFlow();
  } else {
    await syncWalletAndStatuses();
  }
  await loadHomeBanners();

  const dl = new URLSearchParams(window.location.search).get("dl");
  if (dl && dl.includes(":")) {
    const [t, v] = dl.split(":", 2);
    handleDeepLinkAction(t, v);
  }
})();
