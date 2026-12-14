// =========================================================================
// RWA ULTRA SECURITY SHIELD v10 (rwa-security.js)
// Layer 1: HMAC-SHA256 Signed Requests + Timestamp Anti-Replay
// Layer 2: End-to-End AES-256-CBC Encrypted Tunnel (Requests + Responses)
// Layer 3: Encrypted Cloudflare Course Vault Fetch (Zero Plaintext Network Leak)
// Layer 4: Encrypted IndexedDB Cache (Zero Plaintext Local Storage Leak)
// Layer 5: Safe Base64URL JWT Expiry Check + Console Anti-Leak Shield
// =========================================================================

(function initRwaSecurityShield() {
  const RWA_SIGNING_SECRET = "RWA_HMAC_SHIELD_2026_ULTRA_KEY_22";
  const RWA_TRANSPORT_AES_KEY = "RWA_E2E_AES256_TUNNEL_2026_KEY_22";
  const IDB_NAME = "RWA_Sky_Permanent_Vault_DB";
  const IDB_STORE = "app_kv_store";

  function getOrCreateDeviceId() {
    try {
      let id = localStorage.getItem("rwa_device_fp_v1");
      if (!id) {
        id = "dev_" + Math.random().toString(36).slice(2, 10) + "_" + Date.now().toString(36);
        localStorage.setItem("rwa_device_fp_v1", id);
      }
      return id;
    } catch {
      return "dev_web_fallback";
    }
  }

  function getAesKeyWordArray() {
    return CryptoJS.SHA256(RWA_TRANSPORT_AES_KEY);
  }

  function encryptObjToEnvelope(obj) {
    const plain = JSON.stringify(obj || {});
    const iv = CryptoJS.lib.WordArray.random(16);
    const enc = CryptoJS.AES.encrypt(plain, getAesKeyWordArray(), {
      iv: iv,
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7
    });
    return {
      enc: `${CryptoJS.enc.Base64.stringify(iv)}:${CryptoJS.enc.Base64.stringify(enc.ciphertext)}`,
      v: 1
    };
  }

  function encryptTransportObj(obj) {
    return JSON.stringify(encryptObjToEnvelope(obj));
  }

  function decryptTransportResponse(json) {
    if (!json || typeof json !== "object" || typeof json.enc !== "string") {
      return json;
    }
    try {
      const parts = json.enc.split(":");
      if (parts.length < 2) return json;
      const iv = CryptoJS.enc.Base64.parse(parts[0]);
      const ciphertext = CryptoJS.enc.Base64.parse(parts.slice(1).join(":"));
      const dec = CryptoJS.AES.decrypt(
        { ciphertext: ciphertext },
        getAesKeyWordArray(),
        { iv: iv, mode: CryptoJS.mode.CBC, padding: CryptoJS.pad.Pkcs7 }
      );
      const plainText = dec.toString(CryptoJS.enc.Utf8);
      if (!plainText) return json;
      return JSON.parse(plainText);
    } catch {
      return json;
    }
  }

  function buildHmacSignature(method, pathOnly, tsStr, rawBodyStr) {
    const msg = `${String(method).toUpperCase()}:${pathOnly}:${tsStr}:${rawBodyStr || ""}`;
    return CryptoJS.HmacSHA256(msg, RWA_SIGNING_SECRET)
      .toString(CryptoJS.enc.Hex)
      .toLowerCase();
  }

  function isAndroidWebViewEnv() {
    const ua = (navigator.userAgent || "").toLowerCase();
    return ua.includes("wv") || ua.includes("rwaapp") || Boolean(window.AndroidBridge) || window.location.protocol === "file:";
  }

  /**
   * Universal Encrypted & HMAC-Signed Fetch (Render Backends + Cloudflare Encrypted Vault)
   */
  window.rwaSecureFetch = async function(fullUrl, options = {}) {
    const method = String(options.method || "GET").toUpperCase();
    const urlObj = new URL(fullUrl);
    const pathOnly = urlObj.pathname;
    const tsStr = String(Math.floor(Date.now() / 1000));

    let rawBodyStr = "";
    if (options.body !== undefined && options.body !== null && method !== "GET") {
      const bodyObj = (typeof options.body === "string") ? JSON.parse(options.body) : options.body;
      rawBodyStr = encryptTransportObj(bodyObj);
    }

    const sig = buildHmacSignature(method, pathOnly, tsStr, rawBodyStr);
    const headers = {
      ...(options.headers || {}),
      "X-RWA-Ts": tsStr,
      "X-RWA-Sign": sig,
      "X-RWA-Enc": "1",
      "X-RWA-Device": getOrCreateDeviceId()
    };

    if (isAndroidWebViewEnv()) headers["X-RWA-App"] = "RWA-WEBVIEW";
    if (rawBodyStr) headers["Content-Type"] = "application/json";

    const fetchOpts = {
      method,
      headers,
      cache: "no-store",
      keepalive: Boolean(options.keepalive)
    };
    if (options.signal) fetchOpts.signal = options.signal;
    if (rawBodyStr) fetchOpts.body = rawBodyStr;

    const res = await fetch(fullUrl, fetchOpts);
    let parsed = {};
    try {
      const rawJson = await res.json();
      parsed = decryptTransportResponse(rawJson);
    } catch {
      parsed = { status: "error", message: `HTTP ${res.status}` };
    }

    return { ok: res.ok, status: res.status, data: parsed };
  };

  window.rwaDecryptPayload = decryptTransportResponse;
  window.rwaEncryptPayload = encryptObjToEnvelope;
  window.rwaGetDeviceId = getOrCreateDeviceId;

  // Safe Base64URL JWT Expiry Checker (Supports RWA v1 & Legacy JWT)
  window.rwaIsJwtExpired = function(jwtStr, graceSeconds = 30) {
    if (!jwtStr || typeof jwtStr !== "string" || !jwtStr.includes(".")) return true;
    try {
      const clean = jwtStr.trim().replace(/^Bearer\s+/i, "");
      const parts = clean.split(".");
      if (parts.length < 2) return true;
      let b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
      const pad = b64.length % 4;
      if (pad === 2) b64 += "==";
      else if (pad === 3) b64 += "=";
      else if (pad === 1) return true;

      const jsonStr = decodeURIComponent(
        atob(b64).split("").map(c => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2)).join("")
      );
      const payload = JSON.parse(jsonStr);
      if (!payload.exp) return false;
      return (Date.now() / 1000) > (Number(payload.exp) - graceSeconds);
    } catch {
      return true;
    }
  };

  // ================= PERMANENT INDEXEDDB + ENCRYPTED LOCAL CACHE =================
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
      await new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE, "readwrite");
        tx.objectStore(IDB_STORE).put(val, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      });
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
    } catch {
      return null;
    }
  };

  window.rwaIdbDel = async function(key) {
    try {
      const db = await openIdb();
      await new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE, "readwrite");
        tx.objectStore(IDB_STORE).delete(key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      });
    } catch {}
  };

  // Encrypted IndexedDB (prevents plaintext URL/tree extraction from browser DevTools)
  window.rwaEncIdbSet = async function(key, obj) {
    try {
      const env = encryptObjToEnvelope(obj);
      await window.rwaIdbSet(`enc_${key}`, env);
    } catch {}
  };

  window.rwaEncIdbGet = async function(key) {
    try {
      const env = await window.rwaIdbGet(`enc_${key}`);
      if (!env) return null;
      return decryptTransportResponse(env);
    } catch {
      // Self-healing: purge corrupt encrypted cache entry automatically
      try { await window.rwaIdbDel(`enc_${key}`); } catch {}
      return null;
    }
  };

  window.rwaEncIdbDel = async function(key) {
    await window.rwaIdbDel(`enc_${key}`);
  };

  // Production Anti-Leak Shield (Blocks casual console/DevTools leaks)
  if (window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1") {
    const noop = function() {};
    window.console.debug = noop;
    window.console.log = noop;
  }
})();
