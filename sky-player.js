// =========================================================================
// RAJ PROJECT — RWA SKY CLEAN OTT PLAYER ENGINE | FILE 2/3: sky-player.js
// Permanent Fixes:
//  - Live Progress Bar Synced Directly to 📥 Downloads Tab (+ Cancel Button)
//  - Background-Safe Fast Batched HLS/MP4 Offline Saving (IndexedDB Blob)
//  - Dynamic Full Quality Selector (Shows ALL qualities present in any link)
//  - Error 153 Permanent Fix (YouTube Anti-Leak) + HLS Dual-Proxy Failover
//  - 100% Transparent Auto-Hide Controls + Gestures + Auto-Play Next
// =========================================================================

const HLS_STREAM_PROXIES = [
  "https://rwatxt.rajmovie224.workers.dev/?url=",
  "https://proplayer.allswbatch22.workers.dev/stream?url=",
  "https://test.src22420.workers.dev/?url=",
  "https://rwa.studybeepro.site/hls.php?url="
];
const HLS_SEGMENT_PROXIES = [
  "https://rwatxt.rajmovie224.workers.dev/?url=",
  "https://proplayer.allswbatch22.workers.dev/proxy?url=",
  "https://test.src22420.workers.dev/?url=",
  "https://rwa.studybeepro.site/hls.php?url="
];

let _activeProxyIdx = 0;

const _v = () => document.getElementById("video");
const _urlInput = () => document.getElementById("url");
const _hlsScreen = () => document.getElementById("hlsScreen");
const _ctrlBar = () => document.getElementById("playerControlsBar");
const _centerCtrl = () => document.getElementById("playerCenterOverlay");

let _hls = null;
let _cachedEdgeToken = "";
let _resumeSeekTime = 0;
let _activeBlobUrl = "";

// Anti-Leak YouTube Engine State (Dynamic — All Available Qualities)
let _isYtMode = false;
let _ytPlayer = null;
let _ytApiReady = false;
let _ytPendingId = null;
let _ytTickInterval = null;
let _ytQualityRetryTimer = null;
let _savedYtQuality = localStorage.getItem("rwa_yt_quality_v3") || "default";

let _controlsAutoHideTimer = null;
let _brightnessLevel = 1.0;
let _sleepTimerId = null;
let _autoPlayTimerId = null;
let _lastProgressSaveTs = 0;
let _sessionWatchSec = 0;
let _lastWatchTickTs = 0;
let _normalSpeedBeforeHold = 1.0;
let _holdSpeedActive = false;
let _failoverCount = 0;

// Active Offline Download Controllers (supports Cancel from Downloads Tab!)
const _activeVidDownloads = {};

function _pToast(msg, type = "info") {
  if (typeof window.skyToast === "function") window.skyToast(msg, type);
}

// =========================================================================
// 1. UNIFIED MEDIA ADAPTER (HLS <video>, OFFLINE BLOB & YOUTUBE)
// =========================================================================
function getCurTime() {
  if (_isYtMode && _ytPlayer && typeof _ytPlayer.getCurrentTime === "function") {
    return _ytPlayer.getCurrentTime() || 0;
  }
  const v = _v();
  return (v && Number.isFinite(v.currentTime)) ? v.currentTime : 0;
}

function getDuration() {
  if (_isYtMode && _ytPlayer && typeof _ytPlayer.getDuration === "function") {
    return _ytPlayer.getDuration() || 0;
  }
  const v = _v();
  return (v && Number.isFinite(v.duration)) ? v.duration : 0;
}

function isPaused() {
  if (_isYtMode && _ytPlayer && typeof _ytPlayer.getPlayerState === "function") {
    return _ytPlayer.getPlayerState() !== 1;
  }
  const v = _v();
  return !v || v.paused;
}

function mediaPlay() {
  if (_isYtMode && _ytPlayer && typeof _ytPlayer.playVideo === "function") _ytPlayer.playVideo();
  else { const v = _v(); if (v) v.play().catch(() => {}); }
}

function mediaPause() {
  if (_isYtMode && _ytPlayer && typeof _ytPlayer.pauseVideo === "function") _ytPlayer.pauseVideo();
  else { const v = _v(); if (v) v.pause(); }
}

function mediaSeek(sec) {
  const dur = getDuration();
  const target = Math.max(0, dur > 0 ? Math.min(dur, sec) : sec);
  if (_isYtMode && _ytPlayer && typeof _ytPlayer.seekTo === "function") _ytPlayer.seekTo(target, true);
  else { const v = _v(); if (v) v.currentTime = target; }
}

function mediaSetRate(rate) {
  if (_isYtMode && _ytPlayer && typeof _ytPlayer.setPlaybackRate === "function") _ytPlayer.setPlaybackRate(rate);
  else { const v = _v(); if (v) v.playbackRate = rate; }
}

function mediaSetMuted(m) {
  if (_isYtMode && _ytPlayer) { m ? _ytPlayer.mute() : _ytPlayer.unMute(); }
  else { const v = _v(); if (v) v.muted = m; }
}

function mediaIsMuted() {
  if (_isYtMode && _ytPlayer && typeof _ytPlayer.isMuted === "function") return _ytPlayer.isMuted();
  const v = _v();
  return Boolean(v && v.muted);
}

function mediaSetVolume(vol01) {
  const clamped = Math.min(1, Math.max(0, vol01));
  if (_isYtMode && _ytPlayer && typeof _ytPlayer.setVolume === "function") _ytPlayer.setVolume(Math.round(clamped * 100));
  else { const v = _v(); if (v) v.volume = clamped; }
}

function fmtPlayerTime(x) {
  if (!Number.isFinite(x)) return "00:00";
  x = Math.floor(Math.max(0, x));
  const h = Math.floor(x / 3600);
  const m = Math.floor((x % 3600) / 60);
  const s = x % 60;
  return h
    ? `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
    : `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

// =========================================================================
// 2. 100% TRANSPARENT CONTROLS AUTO-HIDE ENGINE
// =========================================================================
function syncPlayPauseButtonsUi(playing) {
  const icon = playing ? "⏸" : "▶";
  const t1 = document.getElementById("toggle");
  const t2 = document.getElementById("centerPlayToggle");
  if (t1) t1.textContent = icon;
  if (t2) t2.textContent = icon;
}

function showPlayerControls(autoHide = true) {
  const bar = _ctrlBar();
  const ctr = _centerCtrl();
  if (bar) bar.classList.remove("hidden-controls");
  if (ctr) ctr.classList.remove("hidden-controls");
  if (_controlsAutoHideTimer) clearTimeout(_controlsAutoHideTimer);
  if (autoHide) scheduleControlsAutoHide();
}

function hidePlayerControlsNow() {
  const bar = _ctrlBar();
  const ctr = _centerCtrl();
  if (document.getElementById("settingsMenu")?.classList.contains("show")) return;
  if (bar) bar.classList.add("hidden-controls");
  if (ctr) ctr.classList.add("hidden-controls");
}

function scheduleControlsAutoHide(delayMs = 3000) {
  if (_controlsAutoHideTimer) clearTimeout(_controlsAutoHideTimer);
  _controlsAutoHideTimer = setTimeout(() => {
    if (!isPaused() && !document.getElementById("settingsMenu")?.classList.contains("show")) {
      hidePlayerControlsNow();
    }
  }, delayMs);
}

// =========================================================================
// 3. YOUTUBE ANTI-LEAK ENGINE (ERROR 153 FIX + STRICT 720p / 480p LOCK)
// =========================================================================
function extractCleanYtId(raw) {
  const s = String(raw || "").trim();
  const m = s.match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([A-Za-z0-9_-]{11})/);
  if (m) return m[1];
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  return "";
}

function ensureYtAntiLeakDom() {
  const screen = _hlsScreen();
  if (!screen || document.getElementById("ytAntiLeakWrap")) return;
  const wrap = document.createElement("div");
  wrap.id = "ytAntiLeakWrap";
  wrap.className = "hidden";
  wrap.style.cssText = "position:absolute;inset:0;width:100%;height:100%;background:#000;overflow:hidden;z-index:2;";
  wrap.innerHTML = `
    <div id="ytApiMount" style="position:absolute;top:-54px;left:0;width:100%;height:calc(100% + 108px);pointer-events:none;"></div>
    <div id="ytAntiLeakShield" oncontextmenu="return false;" style="position:absolute;inset:0;z-index:4;background:transparent !important;opacity:1;"></div>
    <div id="ytStreamErrorBox" class="hidden" style="position:absolute;inset:0;z-index:8;background:rgba(15,23,42,0.94);color:#fff;display:none;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:20px;gap:8px;">
      <div style="font-size:30px;">⚠️</div>
      <div id="ytErrTitle" style="font-size:15px;font-weight:900;">Stream Unavailable</div>
      <div id="ytErrDesc" style="font-size:12px;opacity:0.85;max-width:340px;line-height:1.5;"></div>
      <button onclick="retryActiveStream()" style="margin-top:6px;padding:8px 18px;border-radius:12px;background:#0284c7;color:#fff;font-weight:800;font-size:12px;border:0;cursor:pointer;">🔄 Retry Stream</button>
    </div>
  `;
  screen.insertBefore(wrap, screen.firstChild);
}

function showYtErrorOverlay(title, desc) {
  const box = document.getElementById("ytStreamErrorBox");
  if (!box) return;
  const t = document.getElementById("ytErrTitle");
  const d = document.getElementById("ytErrDesc");
  if (t) t.textContent = title;
  if (d) d.textContent = desc;
  box.classList.remove("hidden");
  box.style.display = "flex";
}

function hideYtErrorOverlay() {
  const box = document.getElementById("ytStreamErrorBox");
  if (!box) return;
  box.classList.add("hidden");
  box.style.display = "none";
}

window.retryActiveStream = function() {
  hideYtErrorOverlay();
  startSkyPlayerMedia(false);
};

function loadYouTubeIframeApi() {
  if (window.YT && window.YT.Player) { _ytApiReady = true; return; }
  if (document.getElementById("yt-iframe-api-script")) return;
  const tag = document.createElement("script");
  tag.id = "yt-iframe-api-script";
  tag.src = "https://www.youtube.com/iframe_api";
  document.head.appendChild(tag);
}
loadYouTubeIframeApi();

window.onYouTubeIframeAPIReady = function() {
  _ytApiReady = true;
  if (_ytPendingId) {
    const id = _ytPendingId;
    _ytPendingId = null;
    mountAntiLeakYouTube(id);
  }
};

function applyYtSelectedQuality(nudgeSeek = false) {
  if (!_isYtMode || !_ytPlayer) return;
  const q = _savedYtQuality || "default";
  try {
    if (q !== "default") {
      if (typeof _ytPlayer.setPlaybackQualityRange === "function") {
        _ytPlayer.setPlaybackQualityRange(q, q);
      }
      if (typeof _ytPlayer.setPlaybackQuality === "function") {
        _ytPlayer.setPlaybackQuality(q);
      }
    } else if (typeof _ytPlayer.setPlaybackQuality === "function") {
      _ytPlayer.setPlaybackQuality("default");
    }
    if (nudgeSeek && typeof _ytPlayer.getCurrentTime === "function" && typeof _ytPlayer.seekTo === "function") {
      const cur = _ytPlayer.getCurrentTime() || 0;
      if (cur > 1) _ytPlayer.seekTo(cur + 0.01, true);
    }
  } catch {}
}

function destroyYtPlayerInstance() {
  if (_ytTickInterval) { clearInterval(_ytTickInterval); _ytTickInterval = null; }
  if (_ytQualityRetryTimer) { clearTimeout(_ytQualityRetryTimer); _ytQualityRetryTimer = null; }
  if (_ytPlayer) {
    try { _ytPlayer.destroy(); } catch {}
    _ytPlayer = null;
  }
  const mount = document.getElementById("ytApiMount");
  if (mount) mount.innerHTML = "";
}

function mountAntiLeakYouTube(videoId) {
  ensureYtAntiLeakDom();
  hideYtErrorOverlay();
  _isYtMode = true;
  document.getElementById("ytScreen")?.classList.add("hidden");
  _hlsScreen()?.classList.remove("hidden");
  const v = _v();
  if (v) v.style.visibility = "hidden";
  document.getElementById("ytAntiLeakWrap")?.classList.remove("hidden");

  if (!_ytApiReady || !(window.YT && window.YT.Player)) {
    _ytPendingId = videoId;
    loadYouTubeIframeApi();
    return;
  }

  destroyYtPlayerInstance();
  const mount = document.getElementById("ytApiMount");
  if (!mount) return;

  const params = new URLSearchParams({
    enablejsapi: "1",
    autoplay: "1",
    controls: "0",
    disablekb: "1",
    fs: "0",
    iv_load_policy: "3",
    modestbranding: "1",
    playsinline: "1",
    rel: "0"
  });
  if (_savedYtQuality && _savedYtQuality !== "default") {
    params.set("vq", _savedYtQuality);
  }
  if (window.location.origin && window.location.origin.startsWith("http")) {
    params.set("origin", window.location.origin);
  }

  const ifr = document.createElement("iframe");
  ifr.id = "ytAntiLeakFrame";
  ifr.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
  ifr.setAttribute("allow", "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share");
  ifr.setAttribute("allowfullscreen", "");
  ifr.style.cssText = "width:100%;height:100%;border:0;display:block;";
  ifr.src = `https://www.youtube.com/embed/${videoId}?${params.toString()}`;
  mount.appendChild(ifr);

  _ytPlayer = new YT.Player("ytAntiLeakFrame", {
    events: {
      onReady: () => {
        showLoader(false);
        populateQualitySettings([]);
        applyYtSelectedQuality(false);
        applyAutoResumeIfAvailable();
        applySavedPlaybackRate();
        setupLockScreenMediaSession();
        try { _ytPlayer.playVideo(); } catch {}
        startYtProgressTicker();
        scheduleControlsAutoHide(3000);
        _ytQualityRetryTimer = setTimeout(() => {
          applyYtSelectedQuality(false);
          populateQualitySettings([]);
        }, 2000);
      },
      onStateChange: (ev) => {
        const st = ev.data;
        const toggleBtn = document.getElementById("toggle");
        if (st === 1) {
          showLoader(false);
          hideYtErrorOverlay();
          syncPlayPauseButtonsUi(true);
          _lastWatchTickTs = Date.now();
          applyYtSelectedQuality(false);
          populateQualitySettings([]);
          scheduleControlsAutoHide(3000);
          if ("mediaSession" in navigator) navigator.mediaSession.playbackState = "playing";
        } else if (st === 2) {
          syncPlayPauseButtonsUi(false);
          flushWatchSessionMinutes();
          showPlayerControls(false);
          if ("mediaSession" in navigator) navigator.mediaSession.playbackState = "paused";
          saveCurrentProgressNow(false);
        } else if (st === 3) {
          showLoader(true);
        } else if (st === 0) {
          flushWatchSessionMinutes();
          saveCurrentProgressNow(true);
          showPlayerControls(false);
          if (typeof window.onSkyVideoEnded === "function") window.onSkyVideoEnded();
          triggerAutoPlayNextCountdown();
        }
      },
      onError: (ev) => {
        showLoader(false);
        const code = Number(ev && ev.data);
        showYtErrorOverlay(
          `Stream Unavailable (Code ${code || "ERR"})`,
          "Video abhi load nahi ho paya. Kripya Retry dabayein ya Report Error se batayein."
        );
        _pToast(`⚠️ Stream error (Code ${code || "ERR"})`, "warning");
      }
    }
  });
}

function startYtProgressTicker() {
  if (_ytTickInterval) clearInterval(_ytTickInterval);
  _ytTickInterval = setInterval(() => {
    if (!_isYtMode || !_ytPlayer) return;
    handleUnifiedTimeTick();
  }, 500);
}

// =========================================================================
// 4. HLS DUAL-PROXY ENGINE (720p / 480p DEFAULT) + OFFLINE BLOB SUPPORT
// =========================================================================
function getStreamProxy() { return HLS_STREAM_PROXIES[_activeProxyIdx] || HLS_STREAM_PROXIES[0]; }
function getSegmentProxy() { return HLS_SEGMENT_PROXIES[_activeProxyIdx] || HLS_SEGMENT_PROXIES[0]; }
function showLoader(show) { document.getElementById("bufferLoader")?.classList.toggle("hidden", !show); }

function showGestureHud(text, autoHideMs = 1200) {
  const hud = document.getElementById("gestureHud");
  if (!hud) return;
  hud.textContent = text;
  hud.classList.remove("hidden");
  clearTimeout(hud._t);
  if (autoHideMs > 0) hud._t = setTimeout(() => hud.classList.add("hidden"), autoHideMs);
}

function isValidHttpUrl(u) {
  try { return ["http:", "https:", "blob:"].includes(new URL(u).protocol); } catch { return false; }
}

function unwrapOriginalPlayerUrl(u) {
  if (!u) return "";
  try {
    const p = new URL(u);
    if ((p.hostname.includes("workers.dev") || p.pathname.endsWith("/hls.php")) && p.searchParams.has("url")) {
      return decodeURIComponent(p.searchParams.get("url"));
    }
  } catch {}
  return u;
}

function wrapManifestUrl(u) {
  const rawUrl = unwrapOriginalPlayerUrl(u);
  try {
    const x = new URL(rawUrl);
    if (
      x.pathname.toLowerCase().includes(".m3u8") ||
      x.hostname.includes("rojgarwithankit.co.in") ||
      x.hostname.includes("classx.co.in") ||
      x.hostname.includes("akamai.net.in")
    ) {
      return getStreamProxy() + encodeURIComponent(rawUrl);
    }
  } catch {}
  return rawUrl;
}

function isMediaSegmentUrl(u) {
  return /\.(ts|m4s|mp4|aac|mp3|vtt|webvtt)(\?|$)/i.test(u.split("?")[0]);
}

class SkyBackendHlsLoader extends Hls.DefaultConfig.loader {
  load(ctx, cfg, cb) {
    let originalUrl = ctx.url;
    const inp = _urlInput();
    const mainUrl = inp ? unwrapOriginalPlayerUrl(inp.value.trim()) : "";
    const match = mainUrl.match(/(edge-cache-token=[^&]+)/);
    if (match) _cachedEdgeToken = match[1];

    if (originalUrl.includes("workers.dev") || originalUrl.includes("hls.php")) {
      ctx.url = originalUrl;
      super.load(ctx, cfg, cb);
      return;
    }
    if (_cachedEdgeToken && !originalUrl.includes("edge-cache-token=")) {
      originalUrl += (originalUrl.includes("?") ? "&" : "?") + _cachedEdgeToken;
    }
    if (originalUrl.includes(".m3u8")) ctx.url = getStreamProxy() + encodeURIComponent(originalUrl);
    else if (isMediaSegmentUrl(originalUrl)) ctx.url = getSegmentProxy() + encodeURIComponent(originalUrl);
    else ctx.url = originalUrl;
    super.load(ctx, cfg, cb);
  }
}

function setupLockScreenMediaSession() {
  if (!("mediaSession" in navigator)) return;
  try {
    const lec = (window.SKY && window.SKY.player && window.SKY.player.lec) || {};
    const crs = (window.SKY && window.SKY.player && window.SKY.player.course) || {};
    navigator.mediaSession.metadata = new MediaMetadata({
      title: lec.title || "RWA Sky Class",
      artist: crs.course_name || "RWA Sky Portal",
      album: "RWA Cloud",
      artwork: [{ src: lec.thumbnail || "https://placehold.co/512x512/0284c7/ffffff.png?text=RWA", sizes: "512x512", type: "image/png" }]
    });
    navigator.mediaSession.setActionHandler("play", () => mediaPlay());
    navigator.mediaSession.setActionHandler("pause", () => mediaPause());
    navigator.mediaSession.setActionHandler("seekbackward", () => mediaSeek(getCurTime() - 10));
    navigator.mediaSession.setActionHandler("seekforward", () => mediaSeek(getCurTime() + 10));
    navigator.mediaSession.setActionHandler("nexttrack", () => playNextClassNow());
  } catch {}
}

function getSavedPlaybackRate() {
  const saved = Number(localStorage.getItem("rwa_saved_playback_rate") || 1);
  return (saved >= 0.5 && saved <= 2.5) ? saved : 1.0;
}

function applySavedPlaybackRate() {
  const rate = getSavedPlaybackRate();
  mediaSetRate(rate);
  document.querySelectorAll(".spd-option").forEach(o => {
    const val = parseFloat(o.dataset.spd || o.textContent);
    o.classList.toggle("active", Math.abs(val - rate) < 0.01);
  });
}

function getActiveLectureId() {
  return (window.SKY && window.SKY.player && window.SKY.player.lec && window.SKY.player.lec.lecture_id) || "";
}

function saveCurrentProgressNow(forceComplete = false) {
  const dur = getDuration();
  const lid = getActiveLectureId();
  if (!lid || dur <= 0) return;
  const t = forceComplete ? dur : getCurTime();
  if (t > 3) {
    try { localStorage.setItem(`sky_resume_${lid}`, String(Math.floor(t))); } catch {}
  }
  if (typeof window.onSkyVideoProgressSave === "function") {
    window.onSkyVideoProgressSave(lid, t, dur, forceComplete);
  }
}

function flushWatchSessionMinutes() {
  if (_sessionWatchSec >= 10) {
    const deltaSec = Math.round(_sessionWatchSec);
    _sessionWatchSec = 0;
    if (typeof window.onSkyWatchDeltaSec === "function") {
      window.onSkyWatchDeltaSec(deltaSec);
    }
  }
}

function stopSkyPlayerMedia() {
  flushWatchSessionMinutes();
  cancelAutoPlayNext(true);
  if (_controlsAutoHideTimer) { clearTimeout(_controlsAutoHideTimer); _controlsAutoHideTimer = null; }
  destroyYtPlayerInstance();
  hideYtErrorOverlay();
  document.getElementById("ytAntiLeakWrap")?.classList.add("hidden");
  _isYtMode = false;

  if (_hls) { try { _hls.destroy(); } catch {} _hls = null; }
  const v = _v();
  if (v) { v.style.visibility = "visible"; v.pause(); v.removeAttribute("src"); v.load(); }
  if (_activeBlobUrl) {
    try { URL.revokeObjectURL(_activeBlobUrl); } catch {}
    _activeBlobUrl = "";
  }
  const ytFrame = document.getElementById("ytFrame");
  if (ytFrame) ytFrame.src = "";
  showLoader(false);
  showPlayerControls(false);
}
window.stopSkyPlayerMedia = stopSkyPlayerMedia;
window.stopPlayer = stopSkyPlayerMedia;

window.closeSkyPlayer = function() {
  saveCurrentProgressNow(false);
  stopSkyPlayerMedia();
  document.getElementById("settingsMenu")?.classList.remove("show");
  if (typeof window.closeInlinePlayerPdf === "function") window.closeInlinePlayerPdf();
  document.getElementById("skyPlayerOverlay")?.classList.remove("show");
};

function applyAutoResumeIfAvailable() {
  if (_resumeSeekTime > 0) {
    mediaSeek(_resumeSeekTime);
    _resumeSeekTime = 0;
    return;
  }
  const lid = getActiveLectureId();
  if (!lid) return;
  const saved = parseFloat(localStorage.getItem(`sky_resume_${lid}`) || "0");
  const dur = getDuration();
  if (saved > 5 && dur > 0 && saved < dur - 5) {
    mediaSeek(saved);
    showGestureHud(`▶ Resumed from ${fmtPlayerTime(saved)}`, 1800);
  }
}

function pick720Or480HlsLevel(levels) {
  if (!Array.isArray(levels) || !levels.length) return -1;
  let idx720 = -1, idx480 = -1, bestUnder = -1, bestUnderH = 0;
  levels.forEach((lv, i) => {
    const h = Number(lv.height || 0);
    if (h >= 680 && h <= 760) idx720 = i;
    else if (h >= 440 && h <= 520) idx480 = i;
    if (h > 0 && h <= 760 && h > bestUnderH) { bestUnderH = h; bestUnder = i; }
  });
  if (idx720 >= 0) return idx720;
  if (idx480 >= 0) return idx480;
  if (bestUnder >= 0) return bestUnder;
  return 0;
}

function startSkyPlayerMedia(isFailoverRetry = false) {
  const inp = _urlInput();
  const raw = inp ? inp.value.trim() : "";
  if (!raw) return;
  if (!isFailoverRetry) { _activeProxyIdx = 0; _failoverCount = 0; }

  stopSkyPlayerMedia();
  showLoader(true);

  const cleanRaw = unwrapOriginalPlayerUrl(raw);

  if (cleanRaw.startsWith("blob:")) {
    _activeBlobUrl = cleanRaw;
    document.getElementById("ytScreen")?.classList.add("hidden");
    _hlsScreen()?.classList.remove("hidden");
    const v = _v();
    v.src = cleanRaw;
    populateQualitySettings([]);
    v.onloadedmetadata = () => {
      showLoader(false);
      applyAutoResumeIfAvailable();
      applySavedPlaybackRate();
      setupLockScreenMediaSession();
      v.play().catch(() => {});
      scheduleControlsAutoHide(3000);
    };
    return;
  }

  const ytId = extractCleanYtId(cleanRaw);
  const isYT = Boolean(ytId) && (
    !cleanRaw.startsWith("http") ||
    cleanRaw.includes("youtube.com") ||
    cleanRaw.includes("youtu.be")
  );

  if (isYT) {
    mountAntiLeakYouTube(ytId);
    return;
  }

  document.getElementById("ytScreen")?.classList.add("hidden");
  _hlsScreen()?.classList.remove("hidden");
  if (!isValidHttpUrl(cleanRaw)) { showLoader(false); return; }

  const tokMatch = cleanRaw.match(/(edge-cache-token=[^&]+)/);
  if (tokMatch) _cachedEdgeToken = tokMatch[1];

  const v = _v();
  if (cleanRaw.includes(".mp4") && !cleanRaw.includes(".m3u8")) {
    v.src = cleanRaw;
    populateQualitySettings([]);
    v.onloadedmetadata = () => {
      showLoader(false);
      applyAutoResumeIfAvailable();
      applySavedPlaybackRate();
      setupLockScreenMediaSession();
      v.play().catch(() => {});
      scheduleControlsAutoHide(3000);
    };
    return;
  }

  const src = wrapManifestUrl(cleanRaw);
  if (window.Hls && Hls.isSupported()) {
    _hls = new Hls({
      enableWorker: true,
      lowLatencyMode: false,
      startLevel: -1,
      capLevelToPlayerSize: false,
      autoLevelCapping: -1,
      backBufferLength: 30,
      maxBufferLength: 60,
      maxMaxBufferLength: 120,
      maxBufferSize: 80 * 1000 * 1000,
      maxBufferHole: 1.0,
      fragLoadingTimeOut: 25000,
      fragLoadingMaxRetry: 6,
      fragLoadingRetryDelay: 700,
      manifestLoadingTimeOut: 20000,
      manifestLoadingMaxRetry: 3,
      levelLoadingTimeOut: 20000,
      abrEwmaDefaultEstimate: 1200000,
      abrBandWidthFactor: 0.85,
      abrBandWidthUpFactor: 0.7,
      loader: SkyBackendHlsLoader
    });
    _hls.on(Hls.Events.MEDIA_ATTACHED, () => _hls.loadSource(src));
    _hls.on(Hls.Events.MANIFEST_PARSED, (_, data) => {
      showLoader(false);
      // Keep Auto ABR (-1) by default so video starts fast & never buffers on mobile net!
      if (data.levels && data.levels.length > 1) {
        const savedPref = parseInt(localStorage.getItem("rwa_hls_pref_height") || "0", 10);
        if (savedPref > 0) {
          const matchIdx = data.levels.findIndex(lv => Number(lv.height || 0) === savedPref);
          _hls.currentLevel = matchIdx >= 0 ? matchIdx : -1;
        } else {
          _hls.currentLevel = -1;
        }
      }
      populateQualitySettings(data.levels || []);
      v.onloadedmetadata = () => {
        populateQualitySettings((_hls && _hls.levels) || data.levels || []);
        applyAutoResumeIfAvailable();
        applySavedPlaybackRate();
        setupLockScreenMediaSession();
      };
      applySavedPlaybackRate();
      setupLockScreenMediaSession();
      v.play().catch(() => {});
      scheduleControlsAutoHide(3000);
    });
    _hls.on(Hls.Events.LEVEL_LOADED, () => {
      if (_hls && _hls.levels) populateQualitySettings(_hls.levels);
    });
    _hls.on(Hls.Events.LEVEL_SWITCHED, () => {
      if (_hls && _hls.levels) populateQualitySettings(_hls.levels);
    });
    _hls.on(Hls.Events.ERROR, (_, d) => {
      if (d.fatal) {
        if (d.type === Hls.ErrorTypes.MEDIA_ERROR) {
          try { _hls.recoverMediaError(); } catch {}
        } else if (d.type === Hls.ErrorTypes.NETWORK_ERROR && _failoverCount < HLS_STREAM_PROXIES.length - 1) {
          _failoverCount++;
          _activeProxyIdx = (_activeProxyIdx + 1) % HLS_STREAM_PROXIES.length;
          _resumeSeekTime = getCurTime();
          showGestureHud(`🔄 Fast server switch (${_failoverCount + 1}/${HLS_STREAM_PROXIES.length})...`, 1600);
          startSkyPlayerMedia(true);
        } else {
          showLoader(false);
          _pToast("⚠️ Network slow hai — low quality ya retry try karein.", "warning");
        }
      }
    });
    _hls.attachMedia(v);
  } else if (v && v.canPlayType("application/vnd.apple.mpegurl")) {
    v.src = src;
    v.onloadedmetadata = () => {
      showLoader(false);
      applyAutoResumeIfAvailable();
      applySavedPlaybackRate();
      setupLockScreenMediaSession();
      v.play().catch(() => {});
      scheduleControlsAutoHide(3000);
    };
  }
}
window.startSkyPlayerMedia = startSkyPlayerMedia;
window.start = startSkyPlayerMedia;

// =========================================================================
// 5. SCREENSHOT, SLEEP TIMER & AUTO-PLAY NEXT
// =========================================================================
window.captureBoardScreenshot = function() {
  const curSec = Math.floor(getCurTime() || 0);
  if (_isYtMode) {
    mediaPause();
    if (typeof window.skyOpenVaultScreenshotModal === "function") {
      window.skyOpenVaultScreenshotModal("", curSec, true);
      return;
    }
    return _pToast("Cloud HD video par phone ka screenshot use karein.", "info");
  }
  const v = _v();
  if (!v || !v.videoWidth) return _pToast("Video load hone ke baad screenshot lein.", "warning");
  try {
    mediaPause();
    // Captures pure raw <video> frame — player controls/overlays bilkul nahi aayenge!
    const canvas = document.createElement("canvas");
    canvas.width = v.videoWidth; canvas.height = v.videoHeight;
    canvas.getContext("2d").drawImage(v, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    if (typeof window.skyOpenVaultScreenshotModal === "function") {
      window.skyOpenVaultScreenshotModal(dataUrl, curSec, false);
      showGestureHud("📸 Clean Frame Captured!", 1200);
    } else {
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `RWA_Board_${fmtPlayerTime(curSec).replace(/:/g, "-")}.jpg`;
      document.body.appendChild(a); a.click(); a.remove();
      showGestureHud("📸 Board Screenshot Saved!", 1400);
    }
  } catch {
    if (typeof window.skyOpenVaultScreenshotModal === "function") {
      window.skyOpenVaultScreenshotModal("", curSec, true);
    } else {
      _pToast("Is stream par direct screenshot CORS-protected hai.", "warning");
    }
  }
};

window.setPlayerSleepTimer = function(minsStr) {
  if (_sleepTimerId) clearTimeout(_sleepTimerId);
  const mins = parseInt(minsStr || "0", 10);
  if (mins <= 0) return _pToast("🌙 Sleep Timer OFF", "info");
  _sleepTimerId = setTimeout(() => {
    mediaPause();
    _pToast(`🌙 ${mins}m Sleep Timer complete — Paused.`, "info");
  }, mins * 60 * 1000);
  _pToast(`🌙 Sleep Timer set for ${mins} mins`, "success");
};

function triggerAutoPlayNextCountdown() {
  const toggle = document.getElementById("autoPlayNextToggle");
  if (toggle && !toggle.checked) return;
  const p = window.SKY && window.SKY.player;
  if (!p || !Array.isArray(p.list) || !p.lec) return;
  const idx = p.list.findIndex(x => String(x.lecture_id) === String(p.lec.lecture_id));
  if (idx < 0 || idx >= p.list.length - 1) return;
  const nextLec = p.list[idx + 1];
  const ov = document.getElementById("autoPlayOverlay");
  const cntEl = document.getElementById("autoPlayCountdown");
  const titleEl = document.getElementById("autoPlayNextTitle");
  if (!ov || !nextLec) return;

  ov.dataset.nextIdx = String(idx + 1);
  if (titleEl) titleEl.textContent = nextLec.title || "Next Class";
  ov.classList.remove("hidden");
  let left = 5;
  if (cntEl) cntEl.textContent = left;
  cancelAutoPlayNext(false);
  _autoPlayTimerId = setInterval(() => {
    left--;
    if (cntEl) cntEl.textContent = left;
    if (left <= 0) playNextClassNow();
  }, 1000);
}

window.playNextClassNow = function() {
  const ov = document.getElementById("autoPlayOverlay");
  const p = window.SKY && window.SKY.player;
  if (!p || !Array.isArray(p.list)) return;
  let nextIdx = ov && ov.dataset.nextIdx !== undefined ? parseInt(ov.dataset.nextIdx, 10) : -1;
  if (isNaN(nextIdx) || nextIdx < 0) {
    const curIdx = p.lec ? p.list.findIndex(x => String(x.lecture_id) === String(p.lec.lecture_id)) : -1;
    if (curIdx >= 0 && curIdx < p.list.length - 1) nextIdx = curIdx + 1;
  }
  cancelAutoPlayNext(true);
  if (nextIdx >= 0 && p.list[nextIdx] && typeof window.openSkyPlayer === "function") {
    window.openSkyPlayer(p.list[nextIdx], p.list, p.course);
  }
};

window.cancelAutoPlayNext = function(hide = true) {
  if (_autoPlayTimerId) { clearInterval(_autoPlayTimerId); _autoPlayTimerId = null; }
  if (hide) document.getElementById("autoPlayOverlay")?.classList.add("hidden");
};

// =========================================================================
// 6. STRICT 720p / 480p QUALITY MENU + BACKGROUND-SAFE OFFLINE DOWNLOADER
//    (LIVE PROGRESS SYNCED DIRECTLY TO 📥 DOWNLOADS TAB!)
// =========================================================================
const YT_QUALITY_LABELS = {
  highres: "2160p 4K",
  hd2160: "2160p 4K",
  hd1440: "1440p",
  hd1080: "1080p HD",
  hd720: "720p HD",
  large: "480p",
  medium: "360p",
  small: "240p",
  tiny: "144p",
  default: "Auto"
};

function getHlsLevelLabel(lvl, idx) {
  if (!lvl) return `Quality ${idx + 1}`;
  const h = Number(lvl.height || 0);
  if (h > 0) return `${h}p`;
  const nm = String(lvl.name || (lvl.attrs && lvl.attrs.NAME) || "").trim();
  if (nm) return nm;
  const u = Array.isArray(lvl.url) ? String(lvl.url[0] || "") : String(lvl.url || "");
  const m = u.match(/\/(2160p|1440p|1080p|720p|480p|360p|240p|144p)\//i) || u.match(/[_-](2160p|1440p|1080p|720p|480p|360p|240p|144p)/i);
  if (m) return m[1].toLowerCase();
  const bw = Number(lvl.bitrate || 0);
  if (bw > 0) return `${Math.round(bw / 1000)} kbps`;
  return `Quality ${idx + 1}`;
}

function detectSingleStreamQualityLabel(hlsLevels) {
  if (hlsLevels && hlsLevels.length === 1) {
    const lbl = getHlsLevelLabel(hlsLevels[0], 0);
    if (lbl && !lbl.startsWith("Quality ")) return lbl;
  }
  const v = _v();
  if (v && v.videoHeight > 0) return `${v.videoHeight}p`;
  const inp = _urlInput();
  const raw = inp ? unwrapOriginalPlayerUrl(inp.value) : "";
  const m = raw.match(/\/(2160p|1440p|1080p|720p|480p|360p|240p|144p)\//i) || raw.match(/[_-](2160p|1440p|1080p|720p|480p|360p|240p|144p)/i);
  if (m) return m[1].toLowerCase();
  return "Auto";
}

function populateQualitySettings(hlsLevels) {
  const qList = document.getElementById("qualityList");
  if (!qList) return;

  // 1. YouTube Mode: Dynamically show ALL available qualities from this video!
  if (_isYtMode) {
    let avail = [];
    try {
      if (_ytPlayer && typeof _ytPlayer.getAvailableQualityLevels === "function") {
        avail = (_ytPlayer.getAvailableQualityLevels() || []).filter(q => q && q !== "auto");
      }
    } catch {}
    if (!avail.length) avail = ["hd1080", "hd720", "large", "medium", "small", "tiny"];
    const opts = [{ q: "default", lbl: "Auto" }];
    const seenYt = new Set(["default"]);
    avail.forEach(q => {
      if (!seenYt.has(q)) {
        seenYt.add(q);
        opts.push({ q, lbl: YT_QUALITY_LABELS[q] || q });
      }
    });
    qList.innerHTML = opts.map(o =>
      `<div class="q-option ${_savedYtQuality === o.q ? "active" : ""}" onclick="changeYtQuality('${o.q}', this)">${o.lbl}</div>`
    ).join("");
    return;
  }

  // 2. Server-provided qualities map (show ALL keys sorted highest -> lowest)
  const lec = (window.SKY && window.SKY.player && window.SKY.player.lec) || null;
  const serverQualsObj = (lec && lec.qualities) ? lec.qualities : {};
  const serverKeys = Object.keys(serverQualsObj).sort((a, b) => (parseInt(b, 10) || 0) - (parseInt(a, 10) || 0));

  let html = "";
  if (serverKeys.length > 0) {
    const inp = _urlInput();
    const currentRaw = inp ? unwrapOriginalPlayerUrl(inp.value) : "";
    serverKeys.forEach((qKey, idx) => {
      const isAct = (currentRaw && unwrapOriginalPlayerUrl(serverQualsObj[qKey]) === currentRaw) || (!currentRaw && idx === 0);
      html += `<div class="q-option ${isAct ? "active" : ""}" onclick="switchServerQuality('${qKey.replace(/'/g, "")}', this)">${qKey}</div>`;
    });
  } else if (hlsLevels && hlsLevels.length > 1) {
    // 3. HLS Master Playlist: Show Auto + EVERY quality level inside the link!
    const isAuto = !_hls || _hls.autoLevelEnabled || _hls.currentLevel === -1;
    const activeLvlObj = (_hls && _hls.currentLevel >= 0 && hlsLevels[_hls.currentLevel]) ? hlsLevels[_hls.currentLevel] : null;
    const autoLbl = (isAuto && activeLvlObj && activeLvlObj.height) ? `Auto (${activeLvlObj.height}p)` : "Auto";
    html += `<div class="q-option ${isAuto ? "active" : ""}" onclick="changeHlsLevel(-1, this)">${autoLbl}</div>`;

    const seen = new Set();
    const sorted = hlsLevels
      .map((lvl, idx) => ({ idx, lvl, h: Number(lvl.height || 0), bw: Number(lvl.bitrate || 0) }))
      .sort((a, b) => (b.h - a.h) || (b.bw - a.bw));

    sorted.forEach(({ idx, lvl }) => {
      const lbl = getHlsLevelLabel(lvl, idx);
      if (!seen.has(lbl)) {
        seen.add(lbl);
        const isAct = !isAuto && _hls && _hls.currentLevel === idx;
        html += `<div class="q-option ${isAct ? "active" : ""}" onclick="changeHlsLevel(${idx}, this)">${lbl}</div>`;
      }
    });
  } else {
    // 4. Single-resolution link (link itself contains only 1 quality)
    const singleLbl = detectSingleStreamQualityLabel(hlsLevels);
    html = `<div class="q-option active" onclick="toggleSettingsMenu()">${singleLbl}</div>`;
  }
  qList.innerHTML = html;
}

window.changeYtQuality = function(q, el) {
  _savedYtQuality = q || "default";
  localStorage.setItem("rwa_yt_quality_v3", _savedYtQuality);
  document.querySelectorAll("#qualityList .q-option").forEach(o => o.classList.remove("active"));
  el?.classList.add("active");
  applyYtSelectedQuality(true);
  toggleSettingsMenu();
  showGestureHud(`🎬 Quality: ${el ? el.textContent : q}`);
  scheduleControlsAutoHide(2500);
};

window.changeHlsLevel = function(idx, el) {
  if (_hls) {
    _hls.currentLevel = idx;
    if (idx === -1) {
      localStorage.removeItem("rwa_hls_pref_height");
      showGestureHud("🎬 Quality: Auto (Zero-Buffer)");
    } else {
      const lv = _hls.levels && _hls.levels[idx];
      if (lv && lv.height) localStorage.setItem("rwa_hls_pref_height", String(lv.height));
      showGestureHud(`🎬 Quality: ${lv && lv.height ? lv.height + "p" : "Selected"}`);
    }
    populateQualitySettings(_hls.levels || []);
  }
  toggleSettingsMenu();
  scheduleControlsAutoHide(2500);
};

window.switchServerQuality = function(qKey, el) {
  _resumeSeekTime = getCurTime();
  document.querySelectorAll("#qualityList .q-option").forEach(o => o.classList.remove("active"));
  el?.classList.add("active");
  toggleSettingsMenu();
  const lec = window.SKY && window.SKY.player && window.SKY.player.lec;
  if (lec && lec.qualities && lec.qualities[qKey]) {
    lec.stream_source = lec.qualities[qKey];
    const inp = _urlInput();
    if (inp) inp.value = lec.qualities[qKey];
    startSkyPlayerMedia(false);
    showGestureHud(`🎬 Quality: ${qKey}`);
  }
};

window.changeSpd = function(rate, el) {
  mediaSetRate(rate);
  localStorage.setItem("rwa_saved_playback_rate", String(rate));
  document.querySelectorAll(".spd-option").forEach(o => o.classList.remove("active"));
  el?.classList.add("active");
  toggleSettingsMenu();
  showGestureHud(`⚡ Speed ${rate}x (Saved)`);
  scheduleControlsAutoHide(2500);
};

window.toggleSettingsMenu = function() {
  const menu = document.getElementById("settingsMenu");
  if (!menu) return;
  const isNowOpen = menu.classList.toggle("show");
  if (isNowOpen) showPlayerControls(false);
  else scheduleControlsAutoHide(2500);
};

window.cancelSkyVideoDownload = function(dlId) {
  const entry = _activeVidDownloads[dlId];
  if (entry) {
    entry.cancelled = true;
    try { entry.ctrl.abort(); } catch {}
    delete _activeVidDownloads[dlId];
  }
  if (typeof window.skyFinishActiveDownload === "function") window.skyFinishActiveDownload(dlId);
  document.getElementById("downloadBox")?.classList.remove("show");
  _pToast("Download cancelled.", "info");
};

function _reportDlProgress(dlId, title, pct, detail) {
  const box = document.getElementById("downloadBox");
  const text = document.getElementById("downloadText");
  const bar = document.getElementById("bar");
  if (box && document.getElementById("skyPlayerOverlay")?.classList.contains("show")) {
    box.classList.add("show");
    if (text) text.textContent = detail;
    if (bar) bar.style.width = `${pct}%`;
  }
  if (typeof window.skyUpdateActiveDownload === "function") {
    window.skyUpdateActiveDownload(dlId, { id: dlId, type: "video", title, pct, detail });
  }
}

async function saveVideoOfflineInApp() {
  const lec = (window.SKY && window.SKY.player && window.SKY.player.lec) || {};
  const crs = (window.SKY && window.SKY.player && window.SKY.player.course) || {};
  const lid = String(lec.lecture_id || Date.now());
  const dlId = `vid_${lid}`;
  const title = lec.title || "Class Video";

  if (_activeVidDownloads[dlId]) {
    return _pToast("Yeh video already download ho raha hai — 📥 Downloads mein progress dekhein.", "info");
  }

  if (_isYtMode) {
    return _pToast("Cloud HD video streaming only hai — offline save HLS/MP4 classes par available hai.", "info");
  }

  const inp = _urlInput();
  const raw = inp ? unwrapOriginalPlayerUrl(inp.value.trim()) : "";
  if (raw.startsWith("blob:")) {
    return _pToast("✅ Yeh video pehle se Offline Downloads mein saved hai!", "success");
  }

  const ctrl = new AbortController();
  const dlCtx = { cancelled: false, ctrl };
  _activeVidDownloads[dlId] = dlCtx;

  // Direct MP4 offline save with streaming progress
  if (raw.includes(".mp4") && !raw.includes(".m3u8")) {
    _pToast("📥 Offline download shuru! Progress 📥 Downloads mein live dikhega.", "info");
    _reportDlProgress(dlId, title, 5, "Connecting to server...");
    try {
      let r = null;
      try { r = await fetch(raw, { signal: ctrl.signal }); } catch {}
      if (!r || !r.ok) r = await fetch(getSegmentProxy() + encodeURIComponent(raw), { signal: ctrl.signal });
      if (!r || !r.ok) throw new Error("Network error");

      const totalBytes = Number(r.headers.get("content-length") || 0);
      let blob = null;
      if (r.body && totalBytes > 0) {
        const reader = r.body.getReader();
        const chunks = [];
        let received = 0;
        while (true) {
          if (dlCtx.cancelled) throw new Error("CANCELLED");
          const { done, value } = await reader.read();
          if (done) break;
          chunks.push(value);
          received += value.length;
          const pct = Math.min(98, Math.round((received / totalBytes) * 100));
          _reportDlProgress(dlId, title, pct, `Downloading ${pct}% (${(received / 1048576).toFixed(1)} / ${(totalBytes / 1048576).toFixed(1)} MB)`);
        }
        blob = new Blob(chunks, { type: "video/mp4" });
      } else {
        _reportDlProgress(dlId, title, 50, "Downloading video...");
        blob = await r.blob();
      }
      if (dlCtx.cancelled) throw new Error("CANCELLED");

      await window.rwaIdbSet(`offline_vid_blob_${lid}`, blob);
      if (typeof window.onSkyOfflineVideoSaved === "function") {
        window.onSkyOfflineVideoSaved({
          id: lid, title, courseName: crs.course_name || "",
          sizeMb: (blob.size / (1024 * 1024)).toFixed(1),
          savedAt: new Date().toLocaleDateString("en-IN")
        });
      }
      _reportDlProgress(dlId, title, 100, "✅ Offline Saved!");
      setTimeout(() => {
        document.getElementById("downloadBox")?.classList.remove("show");
        if (typeof window.skyFinishActiveDownload === "function") window.skyFinishActiveDownload(dlId);
      }, 1500);
      _pToast("✅ Video offline save ho gaya! 📥 Downloads mein check karein.", "success");
    } catch (e) {
      if (e.message !== "CANCELLED") {
        _pToast("⚠️ Offline download fail hua: " + e.message, "error");
        if (typeof window.skyFinishActiveDownload === "function") window.skyFinishActiveDownload(dlId);
        document.getElementById("downloadBox")?.classList.remove("show");
      }
    } finally {
      delete _activeVidDownloads[dlId];
    }
    return;
  }

  // HLS Segments -> Copy fragment URLs snapshot so download continues EVEN IF user closes player!
  if (!isValidHttpUrl(raw) || !_hls || !_hls.levels || !_hls.levels.length) {
    delete _activeVidDownloads[dlId];
    return _pToast("Video play hone ke baad download icon dabayein.", "warning");
  }

  const levelIndex = _hls.currentLevel >= 0 ? _hls.currentLevel : (_hls.loadLevel >= 0 ? _hls.loadLevel : 0);
  const lvlDetails = _hls.levels[levelIndex] && _hls.levels[levelIndex].details;
  if (!lvlDetails || !Array.isArray(lvlDetails.fragments) || !lvlDetails.fragments.length) {
    delete _activeVidDownloads[dlId];
    return _pToast("Stream segments load ho rahe hain — 2 second baad try karein.", "warning");
  }

  const fragUrls = lvlDetails.fragments.map(f => f.url);
  const initSegUrl = (lvlDetails.fragments[0] && lvlDetails.fragments[0].initSegment && lvlDetails.fragments[0].initSegment.url) || "";
  const match = raw.match(/(edge-cache-token=[^&]+)/);
  const tokenStr = match ? match[1] : _cachedEdgeToken;
  const segProxy = getSegmentProxy();

  _pToast("📥 Offline download shuru! Progress 📥 Downloads tab mein live dikhega.", "info");
  _reportDlProgress(dlId, title, 2, `Starting (0/${fragUrls.length})...`);

  try {
    const buffers = new Array(fragUrls.length);
    let initBuf = null;
    const wrapSeg = (u) => {
      if (u.includes("workers.dev") || u.includes("hls.php")) return u;
      let out = u;
      if (tokenStr && !out.includes("edge-cache-token=")) out += (out.includes("?") ? "&" : "?") + tokenStr;
      return segProxy + encodeURIComponent(out);
    };

    if (initSegUrl) {
      const ir = await fetch(wrapSeg(initSegUrl), { signal: ctrl.signal });
      if (ir.ok) initBuf = await ir.arrayBuffer();
    }

    const total = fragUrls.length;
    let doneCount = 0;
    const BATCH_SIZE = 5; // 5x faster batched download

    for (let i = 0; i < total; i += BATCH_SIZE) {
      if (dlCtx.cancelled) throw new Error("CANCELLED");
      const batch = [];
      for (let j = i; j < Math.min(total, i + BATCH_SIZE); j++) {
        batch.push((async (idx) => {
          let sr = null;
          for (let attempt = 0; attempt < 2; attempt++) {
            try {
              sr = await fetch(wrapSeg(fragUrls[idx]), { signal: ctrl.signal });
              if (sr.ok) break;
            } catch (err) {
              if (dlCtx.cancelled) throw err;
            }
          }
          if (!sr || !sr.ok) throw new Error(`Part ${idx + 1}`);
          buffers[idx] = await sr.arrayBuffer();
          doneCount++;
          const pct = Math.min(99, Math.round((doneCount / total) * 100));
          _reportDlProgress(dlId, title, pct, `Downloading ${pct}% (${doneCount}/${total})`);
        })(j));
      }
      await Promise.all(batch);
    }

    if (dlCtx.cancelled) throw new Error("CANCELLED");
    const finalParts = initBuf ? [initBuf, ...buffers] : buffers;
    const blob = new Blob(finalParts, { type: "video/mp4" });
    await window.rwaIdbSet(`offline_vid_blob_${lid}`, blob);

    if (typeof window.onSkyOfflineVideoSaved === "function") {
      window.onSkyOfflineVideoSaved({
        id: lid, title, courseName: crs.course_name || "",
        sizeMb: (blob.size / (1024 * 1024)).toFixed(1),
        savedAt: new Date().toLocaleDateString("en-IN")
      });
    }

    _reportDlProgress(dlId, title, 100, "✅ Offline Saved!");
    setTimeout(() => {
      document.getElementById("downloadBox")?.classList.remove("show");
      if (typeof window.skyFinishActiveDownload === "function") window.skyFinishActiveDownload(dlId);
    }, 1500);
    _pToast("✅ Video offline save ho gaya! 📥 Downloads → Videos se bina net dekhein.", "success");
  } catch (e) {
    if (e.message !== "CANCELLED" && !dlCtx.cancelled) {
      _pToast("⚠️ Download error: " + (e.message || "Network"), "error");
      if (typeof window.skyFinishActiveDownload === "function") window.skyFinishActiveDownload(dlId);
      document.getElementById("downloadBox")?.classList.remove("show");
    }
  } finally {
    delete _activeVidDownloads[dlId];
  }
}

// =========================================================================
// 7. GESTURES, KEYBOARD SHORTCUTS & MEDIA EVENT BINDINGS
// =========================================================================
function handleUnifiedTimeTick() {
  const cur = getCurTime(), d = getDuration();
  const seekEl = document.getElementById("seek");
  const timeEl = document.getElementById("time");
  if (d > 0 && seekEl) seekEl.value = (cur / d) * 1000;
  if (timeEl) timeEl.textContent = `${fmtPlayerTime(cur)} / ${fmtPlayerTime(d)}`;

  const now = Date.now();
  if (!isPaused() && _lastWatchTickTs > 0) {
    const deltaSec = (now - _lastWatchTickTs) / 1000;
    if (deltaSec > 0 && deltaSec < 5) _sessionWatchSec += deltaSec;
  }
  _lastWatchTickTs = now;

  if (now - _lastProgressSaveTs > 15000 && d > 0) {
    _lastProgressSaveTs = now;
    flushWatchSessionMinutes();
    saveCurrentProgressNow(false);
  }
}

(function bindSkyPlayerControlsAndGestures() {
  const screen = _hlsScreen();
  const v = _v();
  const toggleBtn = document.getElementById("toggle");

  if (toggleBtn) {
    toggleBtn.onclick = () => {
      isPaused() ? mediaPlay() : mediaPause();
      scheduleControlsAutoHide(3000);
    };
  }

  if (v) {
    v.onplay = () => {
      syncPlayPauseButtonsUi(true);
      showLoader(false);
      _lastWatchTickTs = Date.now();
      scheduleControlsAutoHide(3000);
      if ("mediaSession" in navigator) navigator.mediaSession.playbackState = "playing";
    };
    v.onpause = () => {
      syncPlayPauseButtonsUi(false);
      flushWatchSessionMinutes();
      saveCurrentProgressNow(false);
      showPlayerControls(false);
      if ("mediaSession" in navigator) navigator.mediaSession.playbackState = "paused";
    };
    v.onended = () => {
      flushWatchSessionMinutes();
      saveCurrentProgressNow(true);
      showPlayerControls(false);
      if (typeof window.onSkyVideoEnded === "function") window.onSkyVideoEnded();
      triggerAutoPlayNextCountdown();
    };
    v.onwaiting = () => showLoader(true);
    v.onplaying = () => showLoader(false);
    v.oncanplay = () => showLoader(false);
    v.ontimeupdate = () => { if (!_isYtMode) handleUnifiedTimeTick(); };
  }

  document.getElementById("back")?.addEventListener("click", () => { mediaSeek(getCurTime() - 10); showGestureHud("⏪ -10s"); scheduleControlsAutoHide(3000); });
  document.getElementById("next")?.addEventListener("click", () => { mediaSeek(getCurTime() + 10); showGestureHud("⏩ +10s"); scheduleControlsAutoHide(3000); });
  document.getElementById("centerBack10")?.addEventListener("click", (e) => {
    e.stopPropagation();
    mediaSeek(getCurTime() - 10);
    showGestureHud("⏪ -10s");
    scheduleControlsAutoHide(3000);
  });
  document.getElementById("centerNext10")?.addEventListener("click", (e) => {
    e.stopPropagation();
    mediaSeek(getCurTime() + 10);
    showGestureHud("⏩ +10s");
    scheduleControlsAutoHide(3000);
  });
  document.getElementById("centerPlayToggle")?.addEventListener("click", (e) => {
    e.stopPropagation();
    if (isPaused()) { mediaPlay(); scheduleControlsAutoHide(3000); }
    else { mediaPause(); showPlayerControls(false); }
  });
  const muteBtn = document.getElementById("mute");
  if (muteBtn) {
    muteBtn.onclick = () => {
      const m = !mediaIsMuted();
      mediaSetMuted(m);
      muteBtn.textContent = m ? "🔇" : "🔊";
      scheduleControlsAutoHide(3000);
    };
  }
  document.getElementById("download")?.addEventListener("click", saveVideoOfflineInApp);
  document.getElementById("pip")?.addEventListener("click", async () => {
    if (_isYtMode || !v) return;
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture();
      else if (v.requestPictureInPicture) await v.requestPictureInPicture();
    } catch {}
  });

  const fsBtn = document.getElementById("fs");
  const headerBar = document.getElementById("playerHeaderBar");
  if (fsBtn && screen) {
    fsBtn.onclick = async () => {
      try {
        if (!document.fullscreenElement) {
          await screen.requestFullscreen();
          screen.orientation?.lock?.("landscape").catch(() => {});
        } else {
          await document.exitFullscreen();
        }
      } catch {}
    };
  }
  document.addEventListener("fullscreenchange", () => {
    if (document.fullscreenElement) {
      headerBar?.classList.add("hidden");
      if (fsBtn) fsBtn.textContent = "🗗";
    } else {
      headerBar?.classList.remove("hidden");
      if (fsBtn) fsBtn.textContent = "⛶";
    }
    scheduleControlsAutoHide(2500);
  });

  const seekEl = document.getElementById("seek");
  if (seekEl) {
    seekEl.oninput = (e) => {
      const d = getDuration();
      if (d > 0) mediaSeek((e.target.value / 1000) * d);
      scheduleControlsAutoHide(3000);
    };
  }

  if (!screen) return;
  let lastTapTime = 0, singleTapTimer = null, holdTimer = null;
  let touchStartX = 0, touchStartY = 0, touchStartVol = 1, touchStartBright = 1, swipeMode = null;

  function triggerRipple(side) {
    const el = document.getElementById(side === "left" ? "rippleLeft" : "rippleRight");
    if (!el) return;
    el.classList.remove("hidden");
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.add("hidden"), 550);
  }
  function startHold2x() {
    if (isPaused()) return;
    _normalSpeedBeforeHold = getSavedPlaybackRate();
    mediaSetRate(2.0);
    _holdSpeedActive = true;
    showGestureHud("⚡ 2.0x Speed Holding...", 0);
  }
  function endHold2x() {
    if (!_holdSpeedActive) return;
    _holdSpeedActive = false;
    mediaSetRate(_normalSpeedBeforeHold);
    document.getElementById("gestureHud")?.classList.add("hidden");
  }
  function isIgnoredGestureTarget(t) {
    return Boolean(t.closest("button") || t.closest("input") || t.closest("#settingsMenu") || t.closest("#ytStreamErrorBox") || t.closest("#playerControlsBar") || t.closest(".center-ctrl-btn"));
  }

  screen.addEventListener("touchstart", (e) => {
    if (isIgnoredGestureTarget(e.target)) return;
    const t = e.touches[0];
    touchStartX = t.clientX; touchStartY = t.clientY;
    touchStartVol = v ? v.volume : 1;
    touchStartBright = _brightnessLevel;
    swipeMode = null;
    holdTimer = setTimeout(startHold2x, 480);
  }, { passive: true });

  screen.addEventListener("touchmove", (e) => {
    if (!e.touches[0]) return;
    const dx = e.touches[0].clientX - touchStartX;
    const dy = touchStartY - e.touches[0].clientY;
    if (Math.abs(dy) > 16 && Math.abs(dy) > Math.abs(dx)) {
      clearTimeout(holdTimer);
      const rect = screen.getBoundingClientRect();
      const isLeft = (touchStartX - rect.left) < rect.width / 2;
      const delta = dy / (rect.height * 0.75);
      if (isLeft) {
        swipeMode = "brightness";
        _brightnessLevel = Math.min(1.6, Math.max(0.35, touchStartBright + delta));
        const targetEl = _isYtMode ? document.getElementById("ytAntiLeakWrap") : v;
        if (targetEl) targetEl.style.filter = `brightness(${_brightnessLevel.toFixed(2)})`;
        showGestureHud(`☀️ Brightness ${Math.round(_brightnessLevel * 100)}%`, 900);
      } else {
        swipeMode = "volume";
        const nv = Math.min(1, Math.max(0, touchStartVol + delta));
        mediaSetVolume(nv);
        mediaSetMuted(nv === 0);
        showGestureHud(`🔊 Volume ${Math.round(nv * 100)}%`, 900);
      }
    }
  }, { passive: true });

  screen.addEventListener("touchend", () => { clearTimeout(holdTimer); endHold2x(); });
  screen.addEventListener("mousedown", (e) => {
    if (isIgnoredGestureTarget(e.target)) return;
    holdTimer = setTimeout(startHold2x, 500);
  });
  window.addEventListener("mouseup", () => { clearTimeout(holdTimer); endHold2x(); });

  screen.addEventListener("click", (e) => {
    if (isIgnoredGestureTarget(e.target)) return;
    if (swipeMode) { swipeMode = null; return; }
    const now = Date.now();
    const rect = screen.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    if (now - lastTapTime < 280) {
      clearTimeout(singleTapTimer);
      lastTapTime = 0;
      if (relX < 0.4) { mediaSeek(getCurTime() - 10); triggerRipple("left"); }
      else if (relX > 0.6) { mediaSeek(getCurTime() + 10); triggerRipple("right"); }
      else { isPaused() ? mediaPlay() : mediaPause(); }
      return;
    }
    lastTapTime = now;
    singleTapTimer = setTimeout(() => {
      const bar = _ctrlBar();
      if (bar?.classList.contains("hidden-controls")) showPlayerControls(true);
      else hidePlayerControlsNow();
      document.getElementById("settingsMenu")?.classList.remove("show");
    }, 280);
  });

  document.addEventListener("keydown", (e) => {
    if (!document.getElementById("skyPlayerOverlay")?.classList.contains("show")) return;
    if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
    if (e.code === "Space") { e.preventDefault(); isPaused() ? mediaPlay() : mediaPause(); }
    else if (e.code === "ArrowLeft") { mediaSeek(getCurTime() - 10); showGestureHud("⏪ -10s"); }
    else if (e.code === "ArrowRight") { mediaSeek(getCurTime() + 10); showGestureHud("⏩ +10s"); }
    else if (e.key.toLowerCase() === "m") { const m = !mediaIsMuted(); mediaSetMuted(m); showGestureHud(m ? "🔇 Muted" : "🔊 Unmuted"); }
    else if (e.key.toLowerCase() === "f") { document.getElementById("fs")?.click(); }
  });
})();
