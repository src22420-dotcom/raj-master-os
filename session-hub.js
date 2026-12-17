// =========================================================================
// RWA CENTRAL SESSION HUB v10 (session-hub.js)
// Works seamlessly with SKY.user AND USER_TOKENS!
// 1. Clean Multi-Cookie Parser (rwa_app_refresh safe)
// 2. Single-Flight Central Renewal (/api/session/fresh_token)
// 3. Zero False Logout (Sirf explicit relogin_required par logout)
// 4. Encrypted Cloud Token Pool (/api/get_tokens + series_id filter)
// 5. Proactive 5-Min, Tab-Resume & Online-Reconnect Keeper
// =========================================================================

(function initRwaSessionHub() {
  const getHubApiBase = () => (localStorage.getItem("rwa_dyn_hp11_url") || "https://rwaweb-hp11.onrender.com").trim().replace(/\/+$/, "");
  const COOKIES_KEY = "rwa_session_cookies_v3";
  const TOKENS_KEY = "rwa_user_tokens_v2";
  const PENDING_SYNC_KEY = "pending_bot_sync";

  let _hubRefreshPromise = null;
  let _isSyncingQueue = false;

  function parseAndSaveCookies(cookieHeaderStr) {
    if (!cookieHeaderStr) return;
    try {
      const existing = JSON.parse(localStorage.getItem(COOKIES_KEY) || "{}");
      const skipKeys = new Set([
        "path", "domain", "expires", "max-age",
        "samesite", "secure", "httponly", "priority"
      ]);
      const cleaned = String(cookieHeaderStr).replace(/expires=[^;]+/gi, "");
      cleaned.split(/[;,]\s*/).forEach(pair => {
        const idx = pair.indexOf("=");
        if (idx > 0) {
          const k = pair.slice(0, idx).trim();
          const v = pair.slice(idx + 1).trim();
          if (k && v && !skipKeys.has(k.toLowerCase())) existing[k] = v;
        }
      });
      localStorage.setItem(COOKIES_KEY, JSON.stringify(existing));
    } catch {}
  }

  function getCookieHeaderString() {
    const base = "base_url=https%3A%2F%2Frozgarapinew.teachx.in%2F";
    try {
      const raw = localStorage.getItem(COOKIES_KEY);
      if (!raw) return base;
      const map = JSON.parse(raw);
      if (!map.base_url) map.base_url = "https%3A%2F%2Frozgarapinew.teachx.in%2F";
      return Object.entries(map).map(([k, v]) => `${k}=${v}`).join("; ");
    } catch {
      return base;
    }
  }

  function getCurrentActiveTokenInfo() {
    if (window.SKY && window.SKY.user && window.SKY.user.token) {
      return { token: String(window.SKY.user.token).trim(), userId: String(window.SKY.user.user_id || "") };
    }
    if (Array.isArray(window.USER_TOKENS) && window.USER_TOKENS[0] && window.USER_TOKENS[0].token) {
      return { token: String(window.USER_TOKENS[0].token).trim(), userId: String(window.USER_TOKENS[0].userId || "") };
    }
    return null;
  }

  function applyFreshTokenLocally(newTok) {
    const clean = String(newTok || "").trim().replace(/^Bearer\s+/i, "");
    if (!clean) return "";

    if (window.SKY && window.SKY.user) {
      window.SKY.user.token = clean;
      try { localStorage.setItem("rwa_sky_user_v1", JSON.stringify(window.SKY.user)); } catch {}
      if (typeof window.rwaIdbSet === "function") window.rwaIdbSet("rwa_sky_user_v1", window.SKY.user);
    }
    if (!Array.isArray(window.USER_TOKENS) || window.USER_TOKENS.length === 0) {
      const uid = (window.SKY && window.SKY.user && window.SKY.user.user_id) || "";
      const nm = (window.SKY && window.SKY.user && window.SKY.user.name) || "Student";
      window.USER_TOKENS = [{ id: "utok_hub", label: nm, userId: String(uid), token: clean, isAdmin: false }];
    } else {
      window.USER_TOKENS[0].token = clean;
    }
    try { localStorage.setItem(TOKENS_KEY, JSON.stringify(window.USER_TOKENS)); } catch {}
    if (typeof window.rwaIdbSet === "function") window.rwaIdbSet(TOKENS_KEY, window.USER_TOKENS);

    if (typeof window.syncRwaCookies === "function") {
      const info = getCurrentActiveTokenInfo();
      window.syncRwaCookies(clean, info ? info.userId : "");
    }
    return clean;
  }

  async function requestFreshToken() {
    if (_hubRefreshPromise) return _hubRefreshPromise;

    _hubRefreshPromise = (async () => {
      const info = getCurrentActiveTokenInfo();
      if (!info || !info.token) {
        return { ok: false, transientError: true, relogin_required: false, reason: "No active login token" };
      }
      if (typeof window.rwaSecureFetch !== "function") {
        return { ok: false, transientError: true, relogin_required: false, reason: "Security module loading" };
      }

      const oldTok = info.token;
      const uid = String(
        info.userId ||
        (typeof window.decodeJwtUid === "function" ? window.decodeJwtUid(oldTok) : "") ||
        ""
      ).trim();

      const did = (typeof window.extractDidFromJwt === "function")
        ? window.extractDidFromJwt(oldTok)
        : (localStorage.getItem("rwa_device_id_v3") || "");
      const dfp = typeof window.rwaGetDeviceId === "function" ? window.rwaGetDeviceId() : "";
      const cookieStr = getCookieHeaderString();

      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const res = await window.rwaSecureFetch(`${getHubApiBase()}/api/session/fresh_token`, {
            method: "POST",
            body: { user_id: uid, device_id: did, old_token: oldTok, device_fp: dfp, rwa_cookies: cookieStr }
          });
          const d = (res && res.data) || {};
          const freshTok = String(d.token || d.accessToken || d.jwt_token || "").trim();
          if (res.ok && freshTok) {
            if (d.rwa_cookies || d.cookies) parseAndSaveCookies(d.rwa_cookies || d.cookies);
            const saved = applyFreshTokenLocally(freshTok);
            return { ok: true, relogin_required: false, token: saved, refreshed_now: Boolean(d.refreshed_now) };
          }
          if (d.relogin_required === true) {
            return {
              ok: false,
              relogin_required: true,
              reason: d.reason || "Aapka session expire ho gaya hai. Kripya OTP se dobara login karein."
            };
          }
          if (attempt === 0 && (!res.status || res.status >= 500)) {
            await new Promise(r => setTimeout(r, 2200));
            continue;
          }
          return { ok: false, transientError: true, relogin_required: false, reason: d.error || `HTTP ${res.status || 0}` };
        } catch (err) {
          if (attempt === 0) {
            await new Promise(r => setTimeout(r, 2200));
            continue;
          }
          return { ok: false, transientError: true, relogin_required: false, reason: (err && err.message) || "Network error" };
        }
      }
      return { ok: false, transientError: true, relogin_required: false, reason: "Retry exhausted" };
    })();

    try {
      return await _hubRefreshPromise;
    } finally {
      _hubRefreshPromise = null;
    }
  }

  async function fetchEncryptedPoolTokens(options = {}) {
    if (typeof window.rwaSecureFetch !== "function") return [];
    const params = new URLSearchParams();
    if (options.seriesId) params.set("series_id", String(options.seriesId).trim());
    if (options.courseId) params.set("course_id", String(options.courseId).trim());
    if (options.strict) params.set("strict", "1");
    const qs = params.toString() ? `?${params.toString()}` : "";

    try {
      const res = await window.rwaSecureFetch(`${getHubApiBase()}/api/get_tokens${qs}`, { method: "GET" });
      const json = res && res.data;
      if (res.ok && json && Array.isArray(json.tokens)) return json.tokens;
    } catch {}
    return [];
  }

  function enqueueEncryptedProfileSync(payload) {
    try {
      let queue = JSON.parse(localStorage.getItem(PENDING_SYNC_KEY) || "[]");
      if (!Array.isArray(queue)) queue = [];
      queue.push(payload);
      localStorage.setItem(PENDING_SYNC_KEY, JSON.stringify(queue.slice(-10)));
      flushEncryptedProfileSync();
    } catch {}
  }

  async function flushEncryptedProfileSync() {
    if (_isSyncingQueue || typeof window.rwaSecureFetch !== "function") return;
    let queue = [];
    try { queue = JSON.parse(localStorage.getItem(PENDING_SYNC_KEY) || "[]"); } catch {}
    if (!Array.isArray(queue) || queue.length === 0) return;

    _isSyncingQueue = true;
    try {
      const res = await window.rwaSecureFetch(`${getHubApiBase()}/api/login`, {
        method: "POST",
        body: queue[0],
        keepalive: true
      });
      if ((res.ok && res.data && res.data.status === "success") || res.status === 400) {
        if (res.data && res.data.session_id) localStorage.setItem("rwa_session_id_v1", res.data.session_id);
        queue.shift();
        localStorage.setItem(PENDING_SYNC_KEY, JSON.stringify(queue));
        _isSyncingQueue = false;
        if (queue.length > 0) setTimeout(flushEncryptedProfileSync, 800);
      } else {
        _isSyncingQueue = false;
        setTimeout(flushEncryptedProfileSync, 12000);
      }
    } catch {
      _isSyncingQueue = false;
      setTimeout(flushEncryptedProfileSync, 12000);
    }
  }

  async function proactiveSessionCheck(graceSeconds = 900) {
    const info = getCurrentActiveTokenInfo();
    if (!info || !info.token || typeof window.rwaIsJwtExpired !== "function") return;
    if (!window.rwaIsJwtExpired(info.token, graceSeconds)) return;

    const res = await requestFreshToken();
    if (res && res.relogin_required && typeof window.triggerSkyExpiredRelogin === "function") {
      window.triggerSkyExpiredRelogin(res.reason || "Aapka session expire ho gaya hai. Kripya OTP se dobara login karein.");
    }
  }

  setInterval(() => proactiveSessionCheck(1200), 5 * 60 * 1000);

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      proactiveSessionCheck(900);
      flushEncryptedProfileSync();
    }
  });

  window.addEventListener("online", () => {
    flushEncryptedProfileSync();
    proactiveSessionCheck(900);
  });

  window.rwaSessionHub = {
    parseAndSaveCookies,
    getCookieHeaderString,
    applyFreshTokenLocally,
    requestFreshToken,
    fetchEncryptedPoolTokens,
    enqueueEncryptedProfileSync,
    flushEncryptedProfileSync,
    proactiveSessionCheck
  };
})();
