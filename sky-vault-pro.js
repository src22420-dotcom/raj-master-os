// =========================================================================
// RAJ PROJECT — RWA SKY PRO VAULT, LIVE RADAR & 24H SHORTENER | sky-vault-pro.js
// Complete Upgraded Modular Engine:
//  1. 3D Smart Revision Vault (Auto-Create Course->Subject->Topic->Class PDF)
//  2. Custom 3D Input & Confirm Popups (Zero Browser/GitHub URL Leak)
//  3. True Edge-to-Edge Fullscreen + Landscape PDF/SS Reader:
//     - Single Tap ANYWHERE Hides/Shows ALL Buttons & Bars (Portrait + Landscape)
//     - Zoom In / Out / Reset (50%-300%) + 2-Finger Pinch-to-Zoom + Double-Tap Zoom
//     - Auto-Enhances Portal's Main Class Notes PDF Viewer (#skyPdfOverlay) too!
//  4. Manual JSON & Image Test Studio:
//     - 1-Click Copy Sample JSON & Copy Updated JSON
//     - Upload/Paste All Questions & Options -> Direct Question Jumper (Q.1..Q.N)
//     - Attach Image via Google Drive Upload OR Direct Image URL for:
//       Question Image, Every Option (A/B/C/D/E), and Explanation Image
//  5. Full Enrolled Course + Subject-wise Progress Report Dashboard
//     (Auto-injects into Progress Report + Cloudflare Vault Tree Fallback)
//  6. Live Online Radar Ping + Complete User Activity Logger
//  7. In-App 24h Link Shortener Gate (AroLinks + Strict Device ID Lock)
// =========================================================================

(function initRwaSkyVaultPro() {
  const PRO_STATE = {
    tree: [],
    storage: { used_mb: 0, max_mb: 100, drive_ready: false },
    nav: { level: "series", series: null, subject: null, cls: null, subTab: "pdf" },
    pages: [],
    tests: [],
    pageFilter: "all",
    pdfReader: { open: false, landscape: false, zoom: 1.0, night: false, barsHidden: false },
    portalPdf: { zoom: 1.0, barsHidden: false, hookInstalled: false },
    undoTimer: null,
    lastUndo: null,
    editingTestQs: [],
    editingTestId: "",
    activeEditQIdx: 0,
    shortenerCfg: { enabled: false, pass_mode: "per_item", validity_hours: 24, guide_video_url: "" },
    shortenerPasses: [],
    activeShortenerItem: null,
    liveAction: { view: "home", action: "Home Screen", item: "" },
    sessionStartedTs: Math.floor(Date.now() / 1000),
    radarTimer: null,
    pendingSsDataUrl: "",
    pendingSsSec: 0,
    progressCache: null,
    expandedCourses: {}
  };
  window.SKY_VAULT_PRO = PRO_STATE;

  const _esc = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const _toast = (m, t = "info") => { if (typeof window.skyToast === "function") window.skyToast(m, t); };
  const _uid = () => (window.SKY && window.SKY.user && window.SKY.user.user_id) ? String(window.SKY.user.user_id).trim() : "";
  const _did = () => (typeof window.getPersistentDeviceId === "function" ? window.getPersistentDeviceId() : (localStorage.getItem("rwa_device_id_v3") || "dev_web"));
  const _slug = () => (window.SKY && window.SKY.slug) || "rwa";

  const STATUS_META = {
    not_complete: { lbl: "⭕ Not Complete", cls: "bg-slate-100 text-slate-700 border-slate-300", rank: 0 },
    revision:     { lbl: "🔁 Revision",     cls: "bg-amber-100 text-amber-900 border-amber-300", rank: 1 },
    rev2:         { lbl: "🔥 2nd Revision", cls: "bg-purple-100 text-purple-900 border-purple-300", rank: 2 },
    complete:     { lbl: "✅ Complete",     cls: "bg-emerald-100 text-emerald-800 border-emerald-300", rank: 3 }
  };

  function _fmtSec(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(sec / 60), s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  async function _copyTextClean(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {}
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return Boolean(ok);
    } catch {
      return false;
    }
  }

  function _b64ByteSize(dataUrl) {
    const idx = String(dataUrl || "").indexOf(",");
    const raw = idx >= 0 ? dataUrl.slice(idx + 1) : String(dataUrl || "");
    return Math.ceil((raw.length * 3) / 4);
  }

  function _compressImageFileOrDataUrl(src, maxW = 1280, quality = 0.78, maxH = 1600, maxKb = 520) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        try {
          let w = img.naturalWidth || img.width || 1000;
          let h = img.naturalHeight || img.height || 1000;
          const scale = Math.min(1, maxW / w, maxH / h);
          w = Math.max(1, Math.round(w * scale));
          h = Math.max(1, Math.round(h * scale));

          const cv = document.createElement("canvas");
          cv.width = w; cv.height = h;
          const ctx = cv.getContext("2d");
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);

          let out = cv.toDataURL("image/jpeg", quality);
          const steps = [0.64, 0.50, 0.38, 0.28];
          for (const q of steps) {
            if (_b64ByteSize(out) <= maxKb * 1024) break;
            out = cv.toDataURL("image/jpeg", q);
          }
          // If still oversized (super dense image), shrink dimensions once more
          if (_b64ByteSize(out) > maxKb * 1024) {
            const cv2 = document.createElement("canvas");
            cv2.width = Math.max(1, Math.round(w * 0.7));
            cv2.height = Math.max(1, Math.round(h * 0.7));
            cv2.getContext("2d").drawImage(cv, 0, 0, cv2.width, cv2.height);
            out = cv2.toDataURL("image/jpeg", 0.55);
          }
          resolve(out);
        } catch (err) {
          reject(err);
        }
      };
      img.onerror = () => reject(new Error("Image decode failed"));
      img.src = src;
    });
  }

  function _fileToCompressedDataUrl(file, maxW = 1280, quality = 0.78) {
    return new Promise((resolve, reject) => {
      try {
        if (window.URL && URL.createObjectURL) {
          const objUrl = URL.createObjectURL(file);
          _compressImageFileOrDataUrl(objUrl, maxW, quality)
            .then((res) => { try { URL.revokeObjectURL(objUrl); } catch {} resolve(res); })
            .catch(() => {
              try { URL.revokeObjectURL(objUrl); } catch {}
              const fr = new FileReader();
              fr.onload = () => _compressImageFileOrDataUrl(fr.result, maxW, quality).then(resolve).catch(reject);
              fr.onerror = () => reject(new Error("File read error"));
              fr.readAsDataURL(file);
            });
          return;
        }
      } catch {}
      const fr = new FileReader();
      fr.onload = () => _compressImageFileOrDataUrl(fr.result, maxW, quality).then(resolve).catch(reject);
      fr.onerror = () => reject(new Error("File read error"));
      fr.readAsDataURL(file);
    });
  }

  // =========================================================================
  // 1. LIVE ONLINE RADAR + FULL USER ACTIVITY LOGGER
  // =========================================================================
  window.skySetLiveAction = function(view, action, item = "") {
    PRO_STATE.liveAction = { view: view || "home", action: action || "Active", item: item || "" };
  };

  window.skyLogActivity = function(eventType, title = "", detail = "", meta = {}) {
    const uid = _uid();
    if (!uid || typeof window.skyApi !== "function") return;
    const u = window.SKY.user || {};
    window.skyApi(`/api/v1/sky/${_slug()}/activity/log`, "POST", {
      user_id: uid,
      user_name: u.name || "Student",
      phone: u.phone || "",
      device_id: _did(),
      event_type: eventType,
      title,
      detail,
      meta
    }).catch(() => {});
  };

  window.startSkyLiveRadarPing = function() {
    if (PRO_STATE.radarTimer) clearTimeout(PRO_STATE.radarTimer);
    const schedule = () => {
      PRO_STATE.radarTimer = setTimeout(sendPing, (50 + Math.floor(Math.random() * 15)) * 1000);
    };
    const sendPing = async () => {
      if (document.hidden) { schedule(); return; }
      const uid = _uid();
      if (!uid || typeof window.skyApi !== "function") { schedule(); return; }
      const u = window.SKY.user || {};
      const act = PRO_STATE.liveAction;
      try {
        const res = await window.skyApi(`/api/v1/sky/${_slug()}/live/ping`, "POST", {
          user_id: uid,
          user_name: u.name || "Student",
          phone: u.phone || "",
          device_id: _did(),
          current_view: act.view || (window.SKY && window.SKY.activeView) || "home",
          current_action: act.action || "Browsing Portal",
          current_item: act.item || "",
          session_started_ts: PRO_STATE.sessionStartedTs
        });
        if (res.ok && res.data && res.data.valid === false && res.data.reason === "force_logout") {
          if (typeof window.triggerSkyExpiredRelogin === "function") {
            window.triggerSkyExpiredRelogin(res.data.message || "Admin ne session logout kiya hai.");
          }
          return;
        }
      } catch {}
      schedule();
    };
    sendPing();
  };

  // =========================================================================
  // 2. INJECT OVERLAYS (SS CAPTURE + FULLSCREEN PDF + SHORTENER + 3D DIALOG)
  // =========================================================================
  function ensureProVaultDom() {
    if (document.getElementById("skyVaultProOverlaysRoot")) return;
    const root = document.createElement("div");
    root.id = "skyVaultProOverlaysRoot";
    root.innerHTML = `
      <style>
        #revPdfFsOverlay {
          background: #000 !important;
          width: 100vw; height: 100vh; height: 100dvh;
        }
        #revPdfFsOverlay.rev-css-rot {
          position: fixed !important; top: 50% !important; left: 50% !important;
          width: 100vh !important; height: 100vw !important;
          transform: translate(-50%, -50%) rotate(90deg) !important; z-index: 99999 !important;
        }
        #revPdfFsBar, #revPdfFsFilters, #revPdfBottomHint {
          transition: opacity 0.2s ease, transform 0.2s ease;
        }
        /* SINGLE TAP IMMERSIVE MODE: HIDE ALL BARS, FILTERS & CARD BUTTONS */
        #revPdfFsOverlay.rev-bars-hidden #revPdfFsBar,
        #revPdfFsOverlay.rev-bars-hidden #revPdfFsFilters,
        #revPdfFsOverlay.rev-bars-hidden #revPdfBottomHint,
        #revPdfFsOverlay.rev-bars-hidden .rev-page-chrome {
          display: none !important;
        }
        #revPdfFsOverlay.rev-bars-hidden #revPdfFsBody {
          padding: 0 !important;
          gap: 4px !important;
        }
        #revPdfFsOverlay.rev-bars-hidden .rev-fs-card {
          border: 0 !important;
          border-radius: 0 !important;
          padding: 0 !important;
          background: #000 !important;
          margin: 0 !important;
        }
        #revPdfFsOverlay.rev-bars-hidden .rev-fs-img-wrap {
          border-radius: 0 !important;
        }
        #revPdfFsOverlay.rev-bars-hidden .rev-fs-img-wrap img {
          border-radius: 0 !important;
        }
        .rev-pdf-invert img { filter: invert(0.92) hue-rotate(180deg); }

        /* MAIN PORTAL PDF VIEWER (#skyPdfOverlay) TAP-TO-HIDE ALL BUTTONS + ZOOM */
        #skyPdfOverlay.sky-pdf-ui-hidden > div:first-child,
        #skyPdfOverlay.sky-pdf-ui-hidden .pdf-top-bar,
        #skyPdfOverlay.sky-pdf-ui-hidden [id*="PdfBar"],
        #skyPdfOverlay.sky-pdf-ui-hidden [id*="pdfBar"],
        #skyPdfOverlay.sky-pdf-ui-hidden #skyPortalPdfZoomBar {
          display: none !important;
        }
        #skyPdfOverlay.sky-pdf-ui-hidden {
          padding: 0 !important;
          background: #000 !important;
        }
        #skyPortalPdfZoomBar {
          position: fixed;
          bottom: 14px;
          left: 50%;
          transform: translateX(-50%);
          z-index: 99998;
          display: flex;
          align-items: center;
          gap: 6px;
          background: rgba(15, 23, 42, 0.88);
          border: 1px solid rgba(56, 189, 248, 0.45);
          padding: 5px 10px;
          border-radius: 999px;
          box-shadow: 0 8px 24px rgba(0,0,0,0.5);
          backdrop-filter: blur(8px);
        }
      </style>

      <!-- MODAL A: CLEAN SCREENSHOT AUTO-SAVE TO 3D REVISION VAULT -->
      <div id="skySsSaveModal" class="modal-bg" style="z-index:98;">
        <div class="sky-card max-w-md w-full p-4 space-y-3 max-h-[92vh] overflow-y-auto">
          <div class="flex items-center justify-between">
            <h3 class="font-black text-sm m-0">📸 Save Board Screenshot to 3D PDF</h3>
            <button onclick="closeModalById('skySsSaveModal')" class="bg-transparent border-0 text-rose-600 font-black text-base cursor-pointer">✕</button>
          </div>
          <div id="ssAutoHierarchyBadge" class="p-2.5 rounded-xl bg-sky-50 border border-sky-200 text-[11px] font-extrabold text-blue-900"></div>
          <div id="ssPreviewWrap" class="rounded-2xl overflow-hidden bg-slate-900 border border-slate-700 aspect-video flex items-center justify-center">
            <img id="ssPreviewImg" src="" class="max-h-56 w-full object-contain hidden">
            <div id="ssGalleryHint" class="text-center p-4 text-xs text-slate-300 font-bold hidden">
              YouTube video par phone screenshot lein aur niche se upload karein:
            </div>
          </div>
          <label id="ssGalleryPickBtn" class="hidden rwa-btn-blue block text-center py-2.5 text-xs cursor-pointer">
            🖼️ Choose Screenshot from Gallery
            <input type="file" accept="image/*" onchange="skyOnGallerySsPicked(this)" style="position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0;">
          </label>
          <input id="ssNoteInp" type="text" placeholder="Short note (optional, e.g. IMP Formula / Doubt Q.12)..." class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-bold outline-none" style="background:var(--rwa-card);color:var(--rwa-text);">
          <div class="grid grid-cols-2 gap-2">
            <button id="ssSaveDriveBtn" onclick="skyConfirmSaveScreenshotToVault()" class="rwa-btn-blue py-2.5 text-xs">☁️ Save to Revision PDF</button>
            <button onclick="skyDownloadRawSsPng()" class="btn-3d-action py-2.5 bg-slate-900 text-white font-black text-xs">⬇ Save PNG Only</button>
          </div>
        </div>
      </div>

      <!-- MODAL B: TRUE FULLSCREEN + LANDSCAPE 3D REVISION PDF READER -->
      <div id="revPdfFsOverlay" class="fixed inset-0 z-[97] bg-black text-white hidden flex-col">
        <div id="revPdfFsBar" class="p-2 bg-[#0d1629]/95 border-b border-slate-700 flex items-center justify-between gap-1.5 shrink-0">
          <button onclick="skyCloseRevPdfFs()" class="px-2.5 py-1.5 rounded-xl bg-rose-600 text-white font-black text-xs border-0 cursor-pointer shrink-0">✖</button>
          <div class="min-w-0 flex-1 text-center">
            <div id="revPdfFsTitle" class="text-xs font-black truncate">Revision PDF</div>
            <div id="revPdfFsSub" class="text-[10px] text-sky-300 font-bold">0 Pages</div>
          </div>
          <div class="flex items-center gap-1 shrink-0">
            <button onclick="skyAdjRevPdfZoom(-0.2)" class="px-2 py-1.5 rounded-lg bg-slate-700 text-white font-black text-xs border-0 cursor-pointer" title="Zoom Out">−</button>
            <button id="revPdfZoomPctBtn" onclick="skyResetRevPdfZoom()" class="px-2 py-1.5 rounded-lg bg-slate-800 text-sky-300 font-black text-[10px] border border-slate-600 cursor-pointer" title="Reset Zoom">100%</button>
            <button onclick="skyAdjRevPdfZoom(0.2)" class="px-2 py-1.5 rounded-lg bg-slate-700 text-white font-black text-xs border-0 cursor-pointer" title="Zoom In">+</button>
            <button id="revPdfFsRotBtn" onclick="skyToggleRevPdfLandscape()" class="px-2.5 py-1.5 rounded-lg bg-sky-600 text-white font-black text-xs border-0 cursor-pointer" title="Landscape">🔄</button>
            <button onclick="skyToggleRevPdfNight()" class="px-2 py-1.5 rounded-lg bg-slate-700 text-white font-black text-xs border-0 cursor-pointer" title="Night Invert">🌙</button>
          </div>
        </div>
        <div id="revPdfFsFilters" class="px-2.5 py-1.5 bg-[#091122] border-b border-slate-800 flex gap-1.5 overflow-x-auto hide-scrollbar shrink-0"></div>
        <div id="revPdfFsBody" class="flex-1 overflow-auto p-2.5 space-y-3" style="touch-action:pan-x pan-y;"></div>
        <div id="revPdfBottomHint" class="px-3 py-1 bg-[#0d1629]/90 text-center text-[10px] font-bold text-slate-400 border-t border-slate-800 shrink-0">
          👆 Screen par 1 tap se sabhi buttons hide/show karein • 🤏 Pinch ya +/− se Zoom karein
        </div>
        <div id="revPdfUndoToast" class="hidden fixed bottom-5 left-1/2 -translate-x-1/2 z-[100] bg-slate-900 border-2 border-amber-400 text-white px-4 py-2.5 rounded-2xl shadow-2xl flex items-center gap-3 text-xs font-black">
          <span id="revPdfUndoTxt">Moved to bottom</span>
          <button onclick="skyUndoRevPageStatus()" class="px-3 py-1 rounded-xl bg-amber-400 text-slate-950 font-black border-0 cursor-pointer">↩ Undo</button>
        </div>
      </div>

      <!-- MODAL C: IN-APP 24H SHORTENER KEY GATE (AROLINKS + DEVICE LOCK) -->
      <div id="skyShortenerModal" class="modal-bg" style="z-index:98;">
        <div class="sky-card max-w-md w-full overflow-hidden max-h-[94vh] flex flex-col">
          <div class="p-4 bg-gradient-to-r from-indigo-600 to-blue-600 text-white flex items-center justify-between gap-2">
            <div class="min-w-0">
              <div class="text-[10px] font-black uppercase text-amber-300">🔑 24h Free Access Pass • Device Locked</div>
              <h3 id="shModalItemTitle" class="font-black text-sm truncate m-0">Course / Test Series</h3>
            </div>
            <button onclick="closeSkyShortenerModal()" class="bg-white/20 border-0 text-white w-8 h-8 rounded-full font-black cursor-pointer shrink-0">✕</button>
          </div>
          <div id="shStepIntro" class="p-4 space-y-3 overflow-y-auto">
            <div class="p-3 rounded-2xl bg-sky-50 border border-sky-200 text-xs space-y-1 text-slate-800">
              <div class="font-black text-blue-800">🛡️ 24 Ghante ke liye Free Unlock Karein</div>
              <div class="font-semibold">Short link isi app ke andar open hoga. Verify hote hi yeh course/test aapke isi Device ID par <b id="shValHrsTxt">24</b> ghante ke liye unlock ho jayega.</div>
            </div>
            <div id="shDeviceBadge" class="text-[10.5px] font-mono font-bold text-center text-slate-500"></div>
            <button id="shGenBtn" onclick="skyGenerateShortenerLink()" class="rwa-btn-blue py-3 text-sm">🔑 Generate 24h Key (In-App)</button>
            <a id="shGuideBtn" href="#" target="_blank" class="hidden block text-center py-2.5 rounded-xl bg-amber-100 text-amber-900 font-black text-xs no-underline border border-amber-300">🎥 Key Kaise Banaye? (Video Guide)</a>
            <div class="pt-2 border-t border-slate-200 space-y-2">
              <div class="text-[11px] font-extrabold text-slate-600">Already got 6-Digit Key? Paste here:</div>
              <div class="flex gap-2">
                <input id="shManualCodeInp" type="text" maxlength="8" placeholder="6-DIGIT KEY" class="flex-1 px-3 py-2 rounded-xl border border-slate-300 font-mono font-black uppercase text-center text-xs outline-none" style="background:var(--rwa-card);color:var(--rwa-text);">
                <button onclick="skyVerifyManualShortenerCode()" class="px-4 py-2 rounded-xl bg-emerald-600 text-white font-black text-xs border-0 cursor-pointer">Verify</button>
              </div>
            </div>
          </div>
          <div id="shStepWeb" class="hidden flex-1 flex flex-col">
            <div class="px-3 py-2 bg-slate-900 text-white flex items-center justify-between gap-2 text-[11px]">
              <span id="shWebStatus" class="font-bold text-amber-300 truncate">⏳ Complete steps inside app (No bypass)...</span>
              <div class="flex gap-1.5 shrink-0">
                <button onclick="skyCheckShortenerUnlockedNow()" class="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-black border-0 cursor-pointer">✅ Check</button>
                <button onclick="skyOpenShortenerFallbackTab()" class="px-2.5 py-1 rounded-lg bg-sky-600 text-white font-black border-0 cursor-pointer">↗ Open</button>
              </div>
            </div>
            <iframe id="shInAppFrame" class="w-full h-[66vh] border-0 bg-white" sandbox="allow-scripts allow-forms allow-same-origin allow-popups allow-top-navigation-by-user-activation" src=""></iframe>
          </div>
        </div>
      </div>

      <!-- MODAL D: CUSTOM 3D POPUP (ZERO BROWSER / GITHUB URL LEAK) -->
      <div id="skyVaultDialogModal" class="modal-bg" style="z-index:105;" onclick="if(event.target===this) _skyDlgCancel()">
        <div class="sky-card max-w-sm w-full overflow-hidden">
          <div id="skyDlgHeader" class="p-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white flex items-center justify-between gap-2">
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="w-10 h-10 rounded-2xl bg-white/20 border border-white/30 flex items-center justify-center text-xl shrink-0">
                <span id="skyDlgIcon">📁</span>
              </div>
              <div class="min-w-0">
                <div id="skyDlgTitle" class="font-black text-sm truncate">Create New</div>
                <div id="skyDlgSub" class="text-[10px] font-bold opacity-85 truncate">RWA Sky Portal</div>
              </div>
            </div>
            <button type="button" onclick="_skyDlgCancel()" class="bg-white/20 border-0 text-white w-8 h-8 rounded-full font-black cursor-pointer shrink-0">✕</button>
          </div>
          <div class="p-4 space-y-3">
            <div id="skyDlgMsg" class="text-xs font-bold leading-relaxed" style="color:var(--rwa-sub);"></div>
            <div id="skyDlgInputWrap" class="hidden space-y-1.5">
              <input id="skyDlgInput" type="text" placeholder="Type here..." onkeydown="if(event.key==='Enter') _skyDlgSubmit(); else if(event.key==='Escape') _skyDlgCancel();" class="w-full px-3.5 py-3 rounded-xl border-2 border-blue-300 focus:border-blue-600 text-sm font-extrabold outline-none" style="background:var(--rwa-card);color:var(--rwa-text);">
              <div id="skyDlgErr" class="hidden text-[11px] font-black text-rose-600"></div>
            </div>
            <div class="flex gap-2.5 pt-1">
              <button type="button" onclick="_skyDlgCancel()" class="btn-3d-action flex-1 py-2.5 bg-slate-200 text-slate-800 font-black text-xs">Cancel</button>
              <button type="button" id="skyDlgOkBtn" onclick="_skyDlgSubmit()" class="rwa-btn-blue flex-1 py-2.5 text-xs">Confirm</button>
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(root);
    _bindRevPdfTouchGestures();
  }

  // ---- PINCH-TO-ZOOM + CLEAN SINGLE-TAP / DOUBLE-TAP FOR REVISION PDF ----
  function _bindRevPdfTouchGestures() {
    const body = document.getElementById("revPdfFsBody");
    if (!body || body._gesturesBound) return;
    body._gesturesBound = true;

    let pinchStartDist = 0;
    let pinchStartZoom = 1.0;
    let tapStartX = 0, tapStartY = 0, tapStartTs = 0, moved = false;
    let lastTapTs = 0, singleTapTimer = null;

    const getDist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);

    body.addEventListener("touchstart", (e) => {
      if (e.touches.length === 2) {
        pinchStartDist = getDist(e.touches);
        pinchStartZoom = PRO_STATE.pdfReader.zoom || 1.0;
        moved = true;
      } else if (e.touches.length === 1) {
        tapStartX = e.touches[0].clientX;
        tapStartY = e.touches[0].clientY;
        tapStartTs = Date.now();
        moved = false;
      }
    }, { passive: true });

    body.addEventListener("touchmove", (e) => {
      if (e.touches.length === 2 && pinchStartDist > 10) {
        const curDist = getDist(e.touches);
        const ratio = curDist / pinchStartDist;
        const nextZ = Math.min(3.0, Math.max(0.5, Number((pinchStartZoom * ratio).toFixed(2))));
        if (Math.abs(nextZ - PRO_STATE.pdfReader.zoom) >= 0.04) {
          PRO_STATE.pdfReader.zoom = nextZ;
          _applyRevPdfZoomLive();
        }
        moved = true;
      } else if (e.touches.length === 1) {
        if (Math.hypot(e.touches[0].clientX - tapStartX, e.touches[0].clientY - tapStartY) > 12) {
          moved = true;
        }
      }
    }, { passive: true });

    body.addEventListener("touchend", (e) => {
      if (e.touches.length === 0) pinchStartDist = 0;
    }, { passive: true });

    body.addEventListener("click", (ev) => {
      if (moved && Date.now() - tapStartTs < 400) return;
      if (ev.target && ev.target.closest("button, a, input, textarea, label")) return;
      const now = Date.now();
      if (now - lastTapTs < 260) {
        clearTimeout(singleTapTimer);
        lastTapTs = 0;
        // Double tap: toggle 100% <-> 180% zoom
        PRO_STATE.pdfReader.zoom = PRO_STATE.pdfReader.zoom > 1.2 ? 1.0 : 1.8;
        _applyRevPdfZoomLive();
        return;
      }
      lastTapTs = now;
      singleTapTimer = setTimeout(() => {
        window.skyToggleRevPdfBars();
      }, 240);
    });
  }

  function _applyRevPdfZoomLive() {
    const z = PRO_STATE.pdfReader.zoom;
    const pctEl = document.getElementById("revPdfZoomPctBtn");
    if (pctEl) pctEl.textContent = `${Math.round(z * 100)}%`;
    document.querySelectorAll("#revPdfFsBody .rev-fs-img-wrap img").forEach(im => {
      im.style.width = `${Math.round(z * 100)}%`;
      im.style.maxWidth = "none";
    });
  }

  // ---- MAIN PORTAL PDF VIEWER (#skyPdfOverlay) TAP-TO-HIDE + ZOOM ENHANCER ----
  function _attachPortalPdfEnhancer() {
    if (PRO_STATE.portalPdf.hookInstalled) return;
    const ov = document.getElementById("skyPdfOverlay");
    if (!ov) return;
    PRO_STATE.portalPdf.hookInstalled = true;

    let zBar = document.getElementById("skyPortalPdfZoomBar");
    if (!zBar) {
      zBar = document.createElement("div");
      zBar.id = "skyPortalPdfZoomBar";
      zBar.innerHTML = `
        <button type="button" onclick="skyAdjPortalPdfZoom(-0.2)" class="px-2.5 py-1 rounded-full bg-slate-700 text-white font-black text-xs border-0 cursor-pointer">−</button>
        <button type="button" id="skyPortalPdfZoomPct" onclick="skyResetPortalPdfZoom()" class="px-2 py-1 rounded-full bg-slate-900 text-sky-300 font-black text-[11px] border border-slate-600 cursor-pointer">100%</button>
        <button type="button" onclick="skyAdjPortalPdfZoom(0.2)" class="px-2.5 py-1 rounded-full bg-slate-700 text-white font-black text-xs border-0 cursor-pointer">+</button>
        <button type="button" onclick="skyTogglePortalPdfUi()" class="px-2.5 py-1 rounded-full bg-sky-600 text-white font-black text-[11px] border-0 cursor-pointer">👁️ Hide</button>
      `;
      ov.appendChild(zBar);
    }

    let pDist = 0, pZoom = 1.0, startX = 0, startY = 0, dragged = false;
    const getD = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);

    ov.addEventListener("touchstart", (e) => {
      if (e.touches.length === 2) {
        pDist = getD(e.touches);
        pZoom = PRO_STATE.portalPdf.zoom || 1.0;
        dragged = true;
      } else if (e.touches.length === 1) {
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        dragged = false;
      }
    }, { passive: true });

    ov.addEventListener("touchmove", (e) => {
      if (e.touches.length === 2 && pDist > 10) {
        const nz = Math.min(3.0, Math.max(0.5, Number((pZoom * (getD(e.touches) / pDist)).toFixed(2))));
        if (Math.abs(nz - PRO_STATE.portalPdf.zoom) >= 0.04) {
          PRO_STATE.portalPdf.zoom = nz;
          _applyPortalPdfZoom();
        }
        dragged = true;
      } else if (e.touches.length === 1) {
        if (Math.hypot(e.touches[0].clientX - startX, e.touches[0].clientY - startY) > 12) dragged = true;
      }
    }, { passive: true });

    ov.addEventListener("click", (ev) => {
      if (dragged) { dragged = false; return; }
      if (ev.target && ev.target.closest("button, a, input, select, #skyPortalPdfZoomBar")) return;
      // Only toggle if tap is outside top header bar (or if bars are already hidden, ANY tap brings them back)
      const firstBar = ov.firstElementChild;
      if (!PRO_STATE.portalPdf.barsHidden && firstBar && firstBar.contains(ev.target)) return;
      window.skyTogglePortalPdfUi();
    });
  }

  function _applyPortalPdfZoom() {
    const ov = document.getElementById("skyPdfOverlay");
    if (!ov) return;
    const z = PRO_STATE.portalPdf.zoom || 1.0;
    const pct = document.getElementById("skyPortalPdfZoomPct");
    if (pct) pct.textContent = `${Math.round(z * 100)}%`;
    const canvases = ov.querySelectorAll("canvas");
    if (canvases.length) {
      canvases.forEach(c => {
        c.style.width = `${Math.round(z * 100)}%`;
        c.style.maxWidth = "none";
        c.style.height = "auto";
      });
    } else {
      const fr = ov.querySelector("iframe");
      if (fr) {
        fr.style.transformOrigin = "top left";
        fr.style.transform = z === 1 ? "" : `scale(${z})`;
        fr.style.width = z === 1 ? "100%" : `${Math.round(100 / z)}%`;
        fr.style.height = z === 1 ? "100%" : `${Math.round(100 / z)}%`;
      }
    }
  }

  window.skyAdjPortalPdfZoom = function(delta) {
    PRO_STATE.portalPdf.zoom = Math.min(3.0, Math.max(0.5, Number(((PRO_STATE.portalPdf.zoom || 1.0) + delta).toFixed(2))));
    _applyPortalPdfZoom();
  };

  window.skyResetPortalPdfZoom = function() {
    PRO_STATE.portalPdf.zoom = 1.0;
    _applyPortalPdfZoom();
  };

  window.skyTogglePortalPdfUi = function(forceState) {
    const ov = document.getElementById("skyPdfOverlay");
    if (!ov) return;
    const next = typeof forceState === "boolean" ? forceState : !PRO_STATE.portalPdf.barsHidden;
    PRO_STATE.portalPdf.barsHidden = next;
    ov.classList.toggle("sky-pdf-ui-hidden", next);
    try {
      if (window.AndroidBridge && typeof window.AndroidBridge.setPdfImmersive === "function") {
        window.AndroidBridge.setPdfImmersive(next);
      }
    } catch {}
  };

  // ---- CUSTOM 3D PROMPT & CONFIRM ENGINE (ZERO BROWSER DIALOGS) ----
  let _dlgMode = "prompt";
  let _dlgResolver = null;

  window._skyDlgCancel = function() {
    document.getElementById("skyVaultDialogModal")?.classList.remove("show");
    if (_dlgResolver) {
      const fn = _dlgResolver;
      _dlgResolver = null;
      fn(_dlgMode === "confirm" ? false : null);
    }
  };

  window._skyDlgSubmit = function() {
    if (_dlgMode === "prompt") {
      const inp = document.getElementById("skyDlgInput");
      const err = document.getElementById("skyDlgErr");
      const val = (inp ? inp.value : "").trim();
      if (!val) {
        if (err) { err.textContent = "⚠️ Kripya naam / text enter karein."; err.classList.remove("hidden"); }
        inp?.focus();
        return;
      }
      document.getElementById("skyVaultDialogModal")?.classList.remove("show");
      if (_dlgResolver) { const fn = _dlgResolver; _dlgResolver = null; fn(val); }
      return;
    }
    document.getElementById("skyVaultDialogModal")?.classList.remove("show");
    if (_dlgResolver) { const fn = _dlgResolver; _dlgResolver = null; fn(true); }
  };

  window.skyCustomPrompt = function(opts = {}) {
    ensureProVaultDom();
    _dlgMode = "prompt";
    const hdr = document.getElementById("skyDlgHeader");
    hdr.className = "p-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white flex items-center justify-between gap-2";
    document.getElementById("skyDlgIcon").textContent = opts.icon || "📁";
    document.getElementById("skyDlgTitle").textContent = opts.title || "Enter Details";
    document.getElementById("skyDlgSub").textContent = opts.subtitle || "3D Smart Revision Vault";
    document.getElementById("skyDlgMsg").textContent = opts.message || "";
    document.getElementById("skyDlgInputWrap").classList.remove("hidden");
    document.getElementById("skyDlgErr").classList.add("hidden");
    const inp = document.getElementById("skyDlgInput");
    inp.value = opts.defaultValue || "";
    inp.placeholder = opts.placeholder || "Naam likhein...";
    const okBtn = document.getElementById("skyDlgOkBtn");
    okBtn.textContent = opts.okText || "Save →";
    okBtn.className = "rwa-btn-blue flex-1 py-2.5 text-xs";
    document.getElementById("skyVaultDialogModal").classList.add("show");
    setTimeout(() => inp.focus(), 80);
    return new Promise(resolve => { _dlgResolver = resolve; });
  };

  window.skyCustomConfirm = function(opts = {}) {
    ensureProVaultDom();
    _dlgMode = "confirm";
    const isDanger = opts.danger !== false;
    const hdr = document.getElementById("skyDlgHeader");
    hdr.className = isDanger
      ? "p-4 bg-gradient-to-r from-rose-600 to-red-600 text-white flex items-center justify-between gap-2"
      : "p-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white flex items-center justify-between gap-2";
    document.getElementById("skyDlgIcon").textContent = opts.icon || (isDanger ? "🗑️" : "❓");
    document.getElementById("skyDlgTitle").textContent = opts.title || "Confirm Action";
    document.getElementById("skyDlgSub").textContent = opts.subtitle || "RWA Sky Portal";
    document.getElementById("skyDlgMsg").textContent = opts.message || "Kya aap sure hain?";
    document.getElementById("skyDlgInputWrap").classList.add("hidden");
    const okBtn = document.getElementById("skyDlgOkBtn");
    okBtn.textContent = opts.okText || (isDanger ? "Yes, Delete" : "Confirm");
    okBtn.className = isDanger
      ? "flex-1 py-2.5 rounded-xl bg-rose-600 text-white font-black text-xs border-0 cursor-pointer"
      : "rwa-btn-blue flex-1 py-2.5 text-xs";
    document.getElementById("skyVaultDialogModal").classList.add("show");
    return new Promise(resolve => { _dlgResolver = resolve; });
  };

  // =========================================================================
  // 3. CLEAN RAW VIDEO FRAME SCREENSHOT -> AUTO-CREATE VAULT MODAL
  // =========================================================================
  function _inferTopicFromTitle(titleStr) {
    const s = String(titleStr || "").trim();
    if (!s) return "";
    const cleaned = s.replace(/\s*(?:[-|(\[,:]+\s*)?(?:class|lec(?:ture)?|part|day|episode|ep|session|video|vid|ch(?:apter)?|#)\s*[-.:#]?\s*\d+\s*[\)\]]*\s*$/i, "").replace(/^[\s\-|,:;()[\]]+|[\s\-|,:;()[\]]+$/g, "");
    return cleaned.length >= 2 ? cleaned : s;
  }

  function _resolveActiveLectureHierarchy() {
    const p = (window.SKY && window.SKY.player) || {};
    const nav = (window.SKY && window.SKY.courseNav) || {};
    const c = p.course || nav.course || {};
    const l = p.lec || {};

    const normKey = (s) => String(s || "").trim().replace(/\s+/g, " ").toLowerCase();
    const rawSubId = String(l.subject_id || l.subjectid || nav.subjectId || "").trim();
    const rawTopId = String(l.topic_id || l.topicid || nav.topicId || "").trim();

    const subObj = (nav.subjects || []).find(s => String(s.subject_id || s.subjectid || s.id || "") === rawSubId) || {};
    const topObj = (nav.topics || []).find(t => String(t.topic_id || t.topicid || t.id || "") === rawTopId) || {};

    const courseName = String(c.course_name || c.title || c.name || "Saved Classes").trim();
    const courseId = String(c.course_id || c.id || c.batch_id || (`cname:${normKey(courseName)}`)).trim();

    const subjectName = String(l.subject_name || subObj.subject_name || subObj.name || "General Subject").trim();
    const subjectId = String(rawSubId || subObj.subject_id || subObj.subjectid || subObj.id || (`sname:${normKey(subjectName)}`)).trim();

    const lectureTitle = String(l.title || l.Title || l.name || "Saved Class").trim();
    const explicitTopic = String(l.topic_name || l.topic || topObj.topic_name || topObj.name || nav.topicName || "").trim();
    const topicName = explicitTopic || _inferTopicFromTitle(lectureTitle) || lectureTitle;
    const rawTidClean = String(rawTopId || topObj.topic_id || topObj.topicid || topObj.id || "").trim();
    const topicId = (rawTidClean && !["-1", "0", "null", "undefined", "none"].includes(rawTidClean.toLowerCase()))
      ? rawTidClean
      : `ttitle:${normKey(topicName)}`;

    const stableLecId = String(
      l.lecture_id || l.id || l.video_id || l.yt_video_id || l.youtube_id || (`ltitle:${normKey(lectureTitle)}`)
    ).trim();

    return { courseId, courseName, subjectId, subjectName, topicId, topicName, lectureId: stableLecId, lectureTitle };
  }

  window.skyOpenVaultScreenshotModal = function(dataUrl, videoSec = 0, isYtFallback = false) {
    ensureProVaultDom();
    PRO_STATE.pendingSsDataUrl = dataUrl || "";
    PRO_STATE.pendingSsSec = Math.max(0, Math.floor(videoSec || 0));

    const h = _resolveActiveLectureHierarchy();
    const badge = document.getElementById("ssAutoHierarchyBadge");
    if (badge) {
      badge.innerHTML = `📁 Topic PDF: <b>${_esc(h.courseName)}</b> › <b>${_esc(h.subjectName)}</b> › <b class="text-indigo-700">📂 ${_esc(h.topicName)}</b><div class="text-[10px] text-slate-600 mt-0.5">🎬 ${_esc(h.lectureTitle)} ${videoSec ? `<span class="text-blue-600 font-black">• ⏱ ${_fmtSec(videoSec)}</span>` : ""}</div>`;
    }

    const img = document.getElementById("ssPreviewImg");
    const gh = document.getElementById("ssGalleryHint");
    const gb = document.getElementById("ssGalleryPickBtn");
    document.getElementById("ssNoteInp").value = "";

    if (dataUrl && !isYtFallback) {
      img.src = dataUrl;
      img.classList.remove("hidden");
      gh.classList.add("hidden");
      gb.classList.add("hidden");
    } else {
      img.src = "";
      img.classList.add("hidden");
      gh.classList.remove("hidden");
      gb.classList.remove("hidden");
    }
    document.getElementById("skySsSaveModal")?.classList.add("show");
  };

  window.skyOnGallerySsPicked = async function(inp) {
    const f = inp && inp.files && inp.files[0];
    if (!f) return;
    _toast("⏳ Screenshot compress ho raha hai...", "info");
    try {
      const comp = await _fileToCompressedDataUrl(f, 1280, 0.78);
      PRO_STATE.pendingSsDataUrl = comp;
      const img = document.getElementById("ssPreviewImg");
      img.src = comp;
      img.classList.remove("hidden");
      document.getElementById("ssGalleryHint")?.classList.add("hidden");
      _toast("✅ Screenshot ready! Ab 'Save to Revision PDF' dabayein.", "success");
    } catch (e) {
      _toast("Image load nahi ho payi: " + (e && e.message ? e.message : "Format error"), "error");
    } finally {
      try { inp.value = ""; } catch {}
    }
  };

  window.skyDownloadRawSsPng = function() {
    if (!PRO_STATE.pendingSsDataUrl) return _toast("Pehle screenshot capture ya select karein.", "warning");
    const a = document.createElement("a");
    a.href = PRO_STATE.pendingSsDataUrl;
    a.download = `RWA_Board_${_fmtSec(PRO_STATE.pendingSsSec).replace(/:/g, "-")}.jpg`;
    document.body.appendChild(a); a.click(); a.remove();
    _toast("📸 Image device mein save ho gayi!", "success");
  };

  window.skyConfirmSaveScreenshotToVault = async function() {
    if (!_uid()) return _toast("Screenshot cloud mein save karne ke liye login karein.", "warning");
    if (!PRO_STATE.pendingSsDataUrl) return _toast("Pehle screenshot select karein.", "warning");
    const btn = document.getElementById("ssSaveDriveBtn");
    if (btn) { btn.disabled = true; btn.textContent = "☁️ Uploading to Drive..."; }

    try {
      const comp = await _compressImageFileOrDataUrl(PRO_STATE.pendingSsDataUrl, 1280, 0.78);
      const h = _resolveActiveLectureHierarchy();

      const res = await window.skyApi(`/api/v1/sky/${_slug()}/vault/screenshot`, "POST", {
        user_id: _uid(),
        user_name: (window.SKY.user && window.SKY.user.name) || "Student",
        device_id: _did(),
        image_b64: comp,
        note: (document.getElementById("ssNoteInp")?.value || "").trim(),
        video_ts_sec: PRO_STATE.pendingSsSec,
        course_id: h.courseId,
        course_name: h.courseName,
        source_subject_id: h.subjectId,
        subject_name: h.subjectName,
        topic_id: h.topicId,
        topic_name: h.topicName,
        lecture_id: h.lectureId,
        lecture_title: h.lectureTitle
      });

      if (res.ok) {
        if (typeof window.closeModalById === "function") window.closeModalById("skySsSaveModal");
        const pgNo = (res.data && res.data.page_count) ? ` (Page #${res.data.page_count})` : "";
        const savedTop = (res.data && res.data.hierarchy && res.data.hierarchy.class_title) || h.topicName;
        _toast(`✅ "${savedTop}" Topic PDF mein save ho gaya${pgNo}!`, "success");
      } else {
        _toast((res.data && res.data.message) || "Upload failed — Admin Drive check karein.", "error");
      }
    } catch (e) {
      _toast("Upload error: " + (e.message || "Network"), "error");
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = "☁️ Save to Revision PDF"; }
    }
  };

  // =========================================================================
  // 4. 3D SMART REVISION VAULT HUB (SERIES -> SUBJECT -> CLASS -> PDF / TEST)
  // =========================================================================
  window.renderSkyRevisionVaultHub = async function(box) {
    ensureProVaultDom();
    if (!_uid()) {
      box.innerHTML = `<div class="sky-card p-6 text-center text-xs font-bold">🔐 Apna Personal 3D Revision Vault open karne ke liye login karein.</div>`;
      return;
    }
    window.skySetLiveAction("revision_vault", "3D Revision Vault", "");
    box.innerHTML = `<div class="sky-loader-card"><div class="sky-loader-ring"></div><div class="font-black text-sm text-blue-700">3D Revision Vault load ho raha hai...</div></div>`;
    await _reloadVaultTree();
    PRO_STATE.nav = { level: "series", series: null, subject: null, cls: null, subTab: "pdf" };
    _drawVaultView();
  };

  async function _reloadVaultTree() {
    const res = await window.skyApi(`/api/v1/sky/${_slug()}/vault/tree?user_id=${encodeURIComponent(_uid())}`);
    if (res.ok) {
      PRO_STATE.tree = res.data.series || [];
      PRO_STATE.storage = res.data.storage || PRO_STATE.storage;
    }
  }

  function _drawVaultView() {
    const box = document.getElementById("utilityBody");
    if (!box) return;
    const nav = PRO_STATE.nav;
    const st = PRO_STATE.storage;
    const pct = st.max_mb > 0 ? Math.min(100, Math.round((st.used_mb / st.max_mb) * 100)) : 0;

    const topStorageBar = `
      <div class="sky-card p-3.5 space-y-2 border-l-4 border-sky-500">
        <div class="flex items-center justify-between gap-2 text-xs">
          <div class="font-black">📸 3D Smart Revision Vault</div>
          <span class="px-2 py-0.5 rounded-full ${st.drive_ready ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900"} text-[10px] font-black">${st.drive_ready ? "☁️ Drive Ready" : "⚠️ Drive Setup Pending"}</span>
        </div>
        <div class="flex items-center gap-2 text-[10.5px] font-bold text-slate-500">
          <div class="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden"><div class="h-full bg-gradient-to-r from-sky-500 to-blue-600" style="width:${Math.max(2, pct)}%"></div></div>
          <span>${st.used_mb} / ${st.max_mb} MB</span>
        </div>
        <button onclick="skyOpenFullSubjectProgressModal()" class="w-full py-2 rounded-xl bg-sky-100 text-blue-900 font-black text-[11px] border border-sky-200 cursor-pointer">📊 View Enrolled Course & Subject-wise Progress →</button>
      </div>`;

    if (nav.level === "series") {
      box.innerHTML = topStorageBar + `
        <div class="flex items-center justify-between gap-2">
          <div class="font-black text-sm">📁 My Revision Series (${PRO_STATE.tree.length})</div>
          <button onclick="skyCreateVaultFolder('series')" class="rwa-btn-blue py-2 px-3.5 text-xs" style="width:auto;">➕ New Manual Series</button>
        </div>
        <div class="grid grid-cols-1 gap-3">
          ${PRO_STATE.tree.length ? PRO_STATE.tree.map(ser => {
            const subCnt = (ser.subjects || []).length;
            const clsCnt = (ser.subjects || []).reduce((a, s) => a + (s.classes || []).length, 0);
            return `
              <div class="sky-card p-4 flex items-center justify-between gap-3 cursor-pointer" onclick="skyOpenVaultSeries('${_esc(ser.series_id)}')">
                <div class="flex items-center gap-3 min-w-0">
                  <div class="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white text-2xl flex items-center justify-center shrink-0 shadow">${ser.is_auto ? "⚡" : "📁"}</div>
                  <div class="min-w-0">
                    <div class="flex items-center gap-1.5 flex-wrap">
                      <span class="font-black text-sm truncate">${_esc(ser.title)}</span>
                      <span class="px-2 py-0.5 rounded-full ${ser.is_auto ? "bg-sky-100 text-sky-800" : "bg-purple-100 text-purple-800"} text-[9.5px] font-black">${ser.is_auto ? "AUTO" : "MANUAL"}</span>
                    </div>
                    <div class="text-[11px] font-bold text-slate-500 mt-0.5">📘 ${subCnt} Subjects • 📂 ${clsCnt} Topics</div>
                  </div>
                </div>
                <button onclick="event.stopPropagation(); skyDeleteVaultFolder('series','${_esc(ser.series_id)}')" class="px-2.5 py-1.5 rounded-xl bg-rose-100 text-rose-700 font-black text-xs border-0 cursor-pointer shrink-0">🗑</button>
              </div>`;
          }).join("") : `<div class="sky-card p-8 text-center text-xs font-bold text-slate-500 space-y-2"><div class="text-4xl">📸</div><div>Abhi koi Revision Series nahi hai.<br>Chalti class mein 📸 Screenshot dabao (auto ban jayegi) ya upar <b>➕ New Manual Series</b> banao!</div></div>`}
        </div>`;
      return;
    }

    if (nav.level === "subject") {
      const ser = PRO_STATE.tree.find(x => x.series_id === nav.series.series_id) || nav.series;
      nav.series = ser;
      const subs = ser.subjects || [];
      box.innerHTML = `
        <div class="flex items-center justify-between gap-2">
          <button onclick="skyVaultGoUp()" class="btn-3d-action px-3 py-2 bg-slate-900 text-white font-black text-xs">← Series</button>
          <button onclick="skyCreateVaultFolder('subject')" class="rwa-btn-blue py-2 px-3.5 text-xs" style="width:auto;">➕ Add Subject</button>
        </div>
        <div class="font-black text-base px-1">📁 ${_esc(ser.title)}</div>
        <div class="grid grid-cols-1 gap-2.5">
          ${subs.length ? subs.map(sub => `
            <div class="sky-card p-3.5 flex items-center justify-between gap-3 cursor-pointer" onclick="skyOpenVaultSubject('${_esc(sub.subject_id)}')">
              <div class="flex items-center gap-3 min-w-0">
                <div class="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 text-white text-xl flex items-center justify-center shrink-0">📘</div>
                <div class="min-w-0">
                  <div class="font-black text-sm truncate">${_esc(sub.title)}</div>
                  <div class="text-[11px] font-bold text-blue-600">📂 ${(sub.classes || []).length} Topic PDFs</div>
                </div>
              </div>
              <button onclick="event.stopPropagation(); skyDeleteVaultFolder('subject','${_esc(sub.subject_id)}')" class="px-2.5 py-1.5 rounded-xl bg-rose-100 text-rose-700 font-black text-xs border-0 cursor-pointer shrink-0">🗑</button>
            </div>`).join("") : `<div class="sky-card p-7 text-center text-xs font-bold text-slate-400">➕ Add Subject karke folder banayein.</div>`}
        </div>`;
      return;
    }

    if (nav.level === "class_list") {
      const ser = PRO_STATE.tree.find(x => x.series_id === nav.series.series_id) || nav.series;
      const sub = (ser.subjects || []).find(x => x.subject_id === nav.subject.subject_id) || nav.subject;
      nav.series = ser; nav.subject = sub;
      const classes = sub.classes || [];
      box.innerHTML = `
        <div class="flex items-center justify-between gap-2">
          <button onclick="skyVaultGoUp()" class="btn-3d-action px-3 py-2 bg-slate-900 text-white font-black text-xs">← Subjects</button>
          <button onclick="skyCreateVaultFolder('class')" class="rwa-btn-blue py-2 px-3.5 text-xs" style="width:auto;">➕ Add Topic Folder</button>
        </div>
        <div class="font-black text-sm px-1">📘 ${_esc(sub.title)}</div>
        <div class="grid grid-cols-1 gap-2.5">
          ${classes.length ? classes.map(cls => {
            const ps = cls.page_stats || { total: 0, complete: 0 };
            return `
              <div class="sky-card p-3.5 space-y-2.5 cursor-pointer" onclick="skyOpenVaultClass('${_esc(cls.class_id)}')">
                <div class="flex items-start justify-between gap-2">
                  <div class="min-w-0">
                    <div class="font-black text-sm truncate">📂 ${_esc(cls.title)}</div>
                    ${cls.topic_name && cls.topic_name !== cls.title ? `<div class="text-[10.5px] font-bold text-slate-500">📘 ${_esc(cls.topic_name)}</div>` : `<div class="text-[10px] font-bold text-slate-400">1 Topic = 1 Combined PDF</div>`}
                  </div>
                  <button onclick="event.stopPropagation(); skyDeleteVaultFolder('class','${_esc(cls.class_id)}')" class="px-2 py-1 rounded-lg bg-rose-100 text-rose-700 font-black text-[11px] border-0 cursor-pointer shrink-0">🗑</button>
                </div>
                <div class="flex items-center gap-2 flex-wrap text-[10.5px] font-black">
                  <span class="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800">📄 ${ps.total || 0} SS Pages (${ps.complete || 0} Done)</span>
                  <span class="px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800">📝 ${cls.tests_count || 0} JSON Tests</span>
                </div>
              </div>`;
          }).join("") : `<div class="sky-card p-7 text-center text-xs font-bold text-slate-400">➕ Add Topic Folder banayein.</div>`}
        </div>`;
      return;
    }

    if (nav.level === "class_studio") {
      _drawClassStudio(box);
    }
  }

  window.skyVaultGoUp = function() {
    const n = PRO_STATE.nav;
    if (n.level === "class_studio") n.level = "class_list";
    else if (n.level === "class_list") n.level = "subject";
    else n.level = "series";
    _drawVaultView();
  };

  window.skyOpenVaultSeries = function(sid) {
    const ser = PRO_STATE.tree.find(x => x.series_id === sid);
    if (!ser) return;
    PRO_STATE.nav = { ...PRO_STATE.nav, level: "subject", series: ser, subject: null, cls: null };
    _drawVaultView();
  };

  window.skyOpenVaultSubject = function(subId) {
    const sub = (PRO_STATE.nav.series.subjects || []).find(x => x.subject_id === subId);
    if (!sub) return;
    PRO_STATE.nav = { ...PRO_STATE.nav, level: "class_list", subject: sub, cls: null };
    _drawVaultView();
  };

  window.skyOpenVaultClass = async function(clsId) {
    const cls = (PRO_STATE.nav.subject.classes || []).find(x => x.class_id === clsId);
    if (!cls) return;
    PRO_STATE.nav = { ...PRO_STATE.nav, level: "class_studio", cls, subTab: "pdf" };
    PRO_STATE.pageFilter = "all";
    PRO_STATE.activeEditQIdx = 0;
    const box = document.getElementById("utilityBody");
    box.innerHTML = `<div class="sky-loader-card"><div class="sky-loader-ring"></div><div class="font-black text-xs text-blue-700">Loading PDF Pages & Tests...</div></div>`;
    await _reloadClassStudioData(clsId);
    _drawVaultView();
  };

  async function _reloadClassStudioData(clsId) {
    const [pRes, tRes] = await Promise.all([
      window.skyApi(`/api/v1/sky/${_slug()}/vault/pages?user_id=${encodeURIComponent(_uid())}&class_id=${encodeURIComponent(clsId)}`),
      window.skyApi(`/api/v1/sky/${_slug()}/vault/tests?user_id=${encodeURIComponent(_uid())}&class_id=${encodeURIComponent(clsId)}`)
    ]);
    PRO_STATE.pages = (pRes.ok && pRes.data.pages) || [];
    PRO_STATE.tests = (tRes.ok && tRes.data.tests) || [];
  }

  window.skyCreateVaultFolder = async function(level) {
    const metaMap = {
      series:  { lbl: "Manual Series", icon: "📁", ph: "e.g. SSC GD Maths 2027" },
      subject: { lbl: "Subject",       icon: "📘", ph: "e.g. Arithmetic / Reasoning" },
      class:   { lbl: "Topic Folder",  icon: "📂", ph: "e.g. Percentage / Ratio & Proportion" }
    };
    const m = metaMap[level] || metaMap.class;
    const title = await window.skyCustomPrompt({
      icon: m.icon,
      title: `New ${m.lbl}`,
      subtitle: "3D Smart Revision Vault",
      message: `Naye ${m.lbl} ka naam enter karein:`,
      placeholder: m.ph,
      okText: `➕ Create ${m.lbl}`
    });
    if (!title || !title.trim()) return;
    const payload = { user_id: _uid(), level, title: title.trim() };
    if (level !== "series") payload.series_id = PRO_STATE.nav.series.series_id;
    if (level === "class") payload.subject_id = PRO_STATE.nav.subject.subject_id;
    const res = await window.skyApi(`/api/v1/sky/${_slug()}/vault/tree`, "POST", payload);
    if (res.ok) {
      await _reloadVaultTree();
      _drawVaultView();
      _toast(`✅ ${m.lbl} created!`, "success");
    } else _toast((res.data && res.data.message) || "Create failed", "error");
  };

  window.skyDeleteVaultFolder = async function(level, id) {
    const ok = await window.skyCustomConfirm({
      icon: "🗑️",
      title: "Delete Folder?",
      message: "Kya aap is folder aur iske sabhi Drive screenshots permanently delete karna chahte hain?",
      okText: "🗑 Yes, Delete",
      danger: true
    });
    if (!ok) return;
    const res = await window.skyApi(`/api/v1/sky/${_slug()}/vault/tree?user_id=${encodeURIComponent(_uid())}&level=${encodeURIComponent(level)}&id=${encodeURIComponent(id)}`, "DELETE");
    if (res.ok) {
      await _reloadVaultTree();
      _drawVaultView();
      _toast("🗑 Folder & Drive files deleted!", "info");
    }
  };

  function _sortedFilteredPages() {
    const f = PRO_STATE.pageFilter || "all";
    return [...PRO_STATE.pages]
      .filter(p => f === "all" || (p.status || "not_complete") === f)
      .sort((a, b) => {
        const ra = (STATUS_META[a.status] || STATUS_META.not_complete).rank;
        const rb = (STATUS_META[b.status] || STATUS_META.not_complete).rank;
        if (ra !== rb) return ra - rb;
        return (a.order_idx || 0) - (b.order_idx || 0);
      });
  }

  function _drawClassStudio(box) {
    const cls = PRO_STATE.nav.cls;
    const tab = PRO_STATE.nav.subTab || "pdf";
    const hdr = `
      <div class="flex items-center justify-between gap-2">
        <button onclick="skyVaultGoUp()" class="btn-3d-action px-3 py-2 bg-slate-900 text-white font-black text-xs">← Topics</button>
        <div class="font-black text-xs truncate flex-1 text-right">${_esc(cls.title)}</div>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <button onclick="PRO_STATE_TAB('pdf')" class="py-2.5 rounded-2xl font-black text-xs border-0 cursor-pointer ${tab === "pdf" ? "rwa-btn-blue" : "sky-card text-slate-700"}">📄 Topic PDF (${PRO_STATE.pages.length})</button>
        <button onclick="PRO_STATE_TAB('test')" class="py-2.5 rounded-2xl font-black text-xs border-0 cursor-pointer ${tab === "test" ? "rwa-btn-blue" : "sky-card text-slate-700"}">📝 Create JSON Test (${PRO_STATE.tests.length})</button>
      </div>`;

    if (tab === "pdf") {
      const list = _sortedFilteredPages();
      const filters = [
        ["all", `All (${PRO_STATE.pages.length})`],
        ["not_complete", "⭕ Not Complete"],
        ["revision", "🔁 Revision"],
        ["rev2", "🔥 2nd Rev"],
        ["complete", "✅ Complete"]
      ];
      box.innerHTML = hdr + `
        <div class="grid grid-cols-2 gap-2">
          <button onclick="skyOpenRevPdfFs()" class="rwa-btn-blue py-2.5 text-xs">⛶ Fullscreen + Landscape PDF</button>
          <label class="btn-3d-action bg-emerald-600 text-white font-black text-xs py-2.5 text-center cursor-pointer block">
            ➕ Upload Screenshots
            <input type="file" accept="image/*" multiple onchange="skyBulkUploadClassSs(this)" style="position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0;">
          </label>
        </div>
        <div id="skyBulkSsUploadStatus" class="hidden p-2.5 rounded-xl bg-sky-100 border border-sky-300 text-blue-900 text-xs font-black text-center"></div>
        <div class="flex gap-1.5 overflow-x-auto pb-1 hide-scrollbar">
          ${filters.map(([k, l]) => `<button onclick="skySetVaultPageFilter('${k}')" class="cat-pill ${PRO_STATE.pageFilter === k ? "active" : ""}">${l}</button>`).join("")}
        </div>
        <div class="space-y-3">
          ${list.length ? list.map((pg, idx) => _buildRevPageCardHtml(pg, idx, false)).join("") : `<div class="sky-card p-8 text-center text-xs font-bold text-slate-400">Is filter mein koi screenshot page nahi hai.</div>`}
        </div>`;
    } else {
      box.innerHTML = hdr + _buildManualTestStudioHtml();
    }
  }

  window.PRO_STATE_TAB = function(t) { PRO_STATE.nav.subTab = t; _drawVaultView(); };
  window.skySetVaultPageFilter = function(f) {
    PRO_STATE.pageFilter = f;
    _drawVaultView();
    if (PRO_STATE.pdfReader.open) _renderRevPdfFsContent();
  };

  function _buildRevPageCardHtml(pg, idx, dark) {
    const st = pg.status || "not_complete";
    const meta = STATUS_META[st] || STATUS_META.not_complete;
    const cardCls = dark ? "rev-fs-card rounded-2xl bg-[#131f38] border border-slate-700 p-2.5 space-y-2" : "sky-card p-3 space-y-2.5";
    const imgStyle = dark ? `width:${Math.round(PRO_STATE.pdfReader.zoom * 100)}%;max-width:none;` : "width:100%;";
    return `
      <div class="${cardCls} ${st === "complete" ? "opacity-80" : ""}">
        <div class="rev-page-chrome flex items-center justify-between gap-2 flex-wrap">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="px-2 py-0.5 rounded-lg bg-blue-600 text-white text-[10px] font-black">Page #${idx + 1}</span>
            <span class="px-2 py-0.5 rounded-full border text-[10px] font-black ${meta.cls}">${meta.lbl}</span>
            ${pg.source_lecture_title ? `<span class="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-900 text-[10px] font-black truncate max-w-[170px]">🎬 ${_esc(pg.source_lecture_title)}</span>` : ""}
            ${pg.video_ts_sec > 0 ? `<span class="px-2 py-0.5 rounded-full bg-sky-100 text-sky-900 text-[10px] font-black">▶ ${_fmtSec(pg.video_ts_sec)}</span>` : ""}
          </div>
          <button onclick="event.stopPropagation(); skyDeleteRevPage('${_esc(pg.page_id)}')" class="px-2 py-1 rounded-lg bg-rose-600/20 text-rose-500 text-[10px] font-black border-0 cursor-pointer">🗑</button>
        </div>
        <div class="rev-fs-img-wrap overflow-x-auto rounded-xl bg-black text-center">
          <img src="${_esc(pg.image_url)}" onerror="if(!this.dataset.fb && this.src.includes('lh3.googleusercontent.com/d/')){this.dataset.fb='1';var m=this.src.match(/\/d\/([^=?&]+)/);if(m)this.src='https://drive.google.com/thumbnail?id='+m[1]+'&sz=w1200';}" loading="lazy" style="${imgStyle}" class="rounded-xl mx-auto block">
        </div>
        ${pg.note ? `<div class="rev-page-chrome text-xs font-bold ${dark ? "text-amber-300" : "text-slate-700"}">📝 ${_esc(pg.note)}</div>` : ""}
        <div class="rev-page-chrome grid grid-cols-4 gap-1.5">
          <button onclick="event.stopPropagation(); skyUpdateRevPageStatus('${_esc(pg.page_id)}','not_complete')" class="py-1.5 rounded-xl text-[10px] font-black border cursor-pointer ${st==='not_complete'?'bg-slate-800 text-white border-slate-600':'bg-slate-100 text-slate-700 border-slate-300'}">⭕ Not</button>
          <button onclick="event.stopPropagation(); skyUpdateRevPageStatus('${_esc(pg.page_id)}','revision')" class="py-1.5 rounded-xl text-[10px] font-black border cursor-pointer ${st==='revision'?'bg-amber-500 text-slate-950 border-amber-600':'bg-amber-50 text-amber-900 border-amber-200'}">🔁 Rev 1</button>
          <button onclick="event.stopPropagation(); skyUpdateRevPageStatus('${_esc(pg.page_id)}','rev2')" class="py-1.5 rounded-xl text-[10px] font-black border cursor-pointer ${st==='rev2'?'bg-purple-600 text-white border-purple-700':'bg-purple-50 text-purple-900 border-purple-200'}">🔥 Rev 2</button>
          <button onclick="event.stopPropagation(); skyUpdateRevPageStatus('${_esc(pg.page_id)}','complete')" class="py-1.5 rounded-xl text-[10px] font-black border cursor-pointer ${st==='complete'?'bg-emerald-600 text-white border-emerald-700':'bg-emerald-50 text-emerald-900 border-emerald-200'}">✅ Done</button>
        </div>
      </div>`;
  }

  window.skyUpdateRevPageStatus = async function(pageId, nextStatus) {
    const pg = PRO_STATE.pages.find(x => x.page_id === pageId);
    if (!pg) return;
    const prevStatus = pg.status || "not_complete";
    pg.status = nextStatus;
    PRO_STATE.lastUndo = { pageId, prevStatus };

    _drawVaultView();
    if (PRO_STATE.pdfReader.open) _renderRevPdfFsContent();

    const ut = document.getElementById("revPdfUndoToast");
    const uTxt = document.getElementById("revPdfUndoTxt");
    if (ut && PRO_STATE.pdfReader.open) {
      if (uTxt) uTxt.textContent = `${(STATUS_META[nextStatus] || {}).lbl || nextStatus} — Auto-Sorted`;
      ut.classList.remove("hidden");
      clearTimeout(PRO_STATE.undoTimer);
      PRO_STATE.undoTimer = setTimeout(() => ut.classList.add("hidden"), 3500);
    } else {
      _toast(`${(STATUS_META[nextStatus] || {}).lbl} (Auto-Sorted)`, "success");
    }

    await window.skyApi(`/api/v1/sky/${_slug()}/vault/pages`, "PATCH", { user_id: _uid(), page_id: pageId, status: nextStatus });
  };

  window.skyUndoRevPageStatus = function() {
    if (!PRO_STATE.lastUndo) return;
    const { pageId, prevStatus } = PRO_STATE.lastUndo;
    PRO_STATE.lastUndo = null;
    document.getElementById("revPdfUndoToast")?.classList.add("hidden");
    window.skyUpdateRevPageStatus(pageId, prevStatus);
  };

  window.skyDeleteRevPage = async function(pageId) {
    const ok = await window.skyCustomConfirm({
      icon: "🗑️",
      title: "Delete Screenshot?",
      message: "Is screenshot ko PDF aur Google Drive dono se permanently delete karein?",
      okText: "🗑 Delete",
      danger: true
    });
    if (!ok) return;
    const res = await window.skyApi(`/api/v1/sky/${_slug()}/vault/pages?user_id=${encodeURIComponent(_uid())}&page_id=${encodeURIComponent(pageId)}`, "DELETE");
    if (res.ok) {
      PRO_STATE.pages = PRO_STATE.pages.filter(p => p.page_id !== pageId);
      _drawVaultView();
      if (PRO_STATE.pdfReader.open) _renderRevPdfFsContent();
      _toast("🗑 Deleted from PDF & Drive!", "info");
    }
  };

  window.skyBulkUploadClassSs = async function(inp) {
    const files = Array.from((inp && inp.files) || []);
    if (!files.length) return;
    if (!_uid()) {
      try { inp.value = ""; } catch {}
      return _toast("🔐 Screenshot upload karne ke liye pehle login karein.", "warning");
    }
    const cls = PRO_STATE.nav.cls;
    if (!cls || !cls.class_id) {
      try { inp.value = ""; } catch {}
      return _toast("⚠️ Class folder open karke upload karein.", "warning");
    }

    const stBar = document.getElementById("skyBulkSsUploadStatus");
    const setSt = (msg) => {
      if (stBar) { stBar.textContent = msg; stBar.classList.remove("hidden"); }
    };
    setSt(`☁️ Uploading 1/${files.length} screenshot to Drive...`);
    _toast(`☁️ Uploading ${files.length} screenshot(s) to Drive...`, "info");

    let ok = 0;
    let lastErr = "";
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      setSt(`☁️ Uploading ${i + 1}/${files.length}: ${f.name || "Screenshot"}...`);
      try {
        const comp = await _fileToCompressedDataUrl(f, 1280, 0.78);
        const res = await window.skyApi(`/api/v1/sky/${_slug()}/vault/screenshot`, "POST", {
          user_id: _uid(),
          user_name: (window.SKY.user && window.SKY.user.name) || "Student",
          device_id: _did(),
          class_id: cls.class_id,
          image_b64: comp
        });
        if (res && res.ok && res.data && res.data.page) {
          PRO_STATE.pages.push(res.data.page);
          ok++;
        } else {
          lastErr = (res && res.data && res.data.message) || `Upload HTTP ${(res && res.status) || "Error"}`;
        }
      } catch (e) {
        lastErr = (e && e.message) ? e.message : "Network/Compression error";
      }
    }
    try { inp.value = ""; } catch {}
    if (ok > 0) {
      _reloadVaultTree().catch(() => {});
    }
    _drawVaultView();
    if (ok === files.length) {
      _toast(`✅ ${ok}/${files.length} screenshot(s) PDF mein add ho gaye!`, "success");
    } else if (ok > 0) {
      _toast(`⚠️ ${ok}/${files.length} uploaded. Baaki fail: ${lastErr}`, "warning");
    } else {
      _toast(`❌ Upload failed: ${lastErr || "Server/Drive error — check karein"}`, "error");
    }
  };

  // ---- FULLSCREEN + LANDSCAPE + TAP-TO-HIDE + ZOOM PDF READER ----
  window.skyOpenRevPdfFs = function() {
    ensureProVaultDom();
    PRO_STATE.pdfReader = { open: true, landscape: false, zoom: 1.0, night: false, barsHidden: false };
    const ov = document.getElementById("revPdfFsOverlay");
    ov.classList.remove("hidden", "rev-css-rot", "rev-bars-hidden", "rev-pdf-invert");
    ov.classList.add("flex");
    document.getElementById("revPdfFsRotBtn").textContent = "🔄";
    document.getElementById("revPdfZoomPctBtn").textContent = "100%";
    _renderRevPdfFsContent();
  };

  function _renderRevPdfFsContent() {
    const cls = PRO_STATE.nav.cls || {};
    const list = _sortedFilteredPages();
    document.getElementById("revPdfFsTitle").textContent = cls.title || "Smart Revision PDF";
    document.getElementById("revPdfFsSub").textContent = `${list.length} / ${PRO_STATE.pages.length} Pages • Auto-Sink ON`;
    const zEl = document.getElementById("revPdfZoomPctBtn");
    if (zEl) zEl.textContent = `${Math.round((PRO_STATE.pdfReader.zoom || 1.0) * 100)}%`;

    const filters = [["all", "All"], ["not_complete", "⭕ Not Complete"], ["revision", "🔁 Rev 1"], ["rev2", "🔥 Rev 2"], ["complete", "✅ Complete"]];
    document.getElementById("revPdfFsFilters").innerHTML = filters.map(([k, l]) =>
      `<button onclick="skySetVaultPageFilter('${k}')" class="px-3 py-1 rounded-full text-[11px] font-black border-0 cursor-pointer shrink-0 ${PRO_STATE.pageFilter === k ? "bg-blue-600 text-white" : "bg-slate-800 text-slate-300"}">${l}</button>`
    ).join("");

    document.getElementById("revPdfFsBody").innerHTML = list.length
      ? list.map((pg, idx) => _buildRevPageCardHtml(pg, idx, true)).join("")
      : `<div class="text-center py-16 text-xs text-slate-400 font-bold">Is filter mein koi page nahi hai.</div>`;
  }

  window.skyAdjRevPdfZoom = function(d) {
    PRO_STATE.pdfReader.zoom = Math.min(3.0, Math.max(0.5, Number(((PRO_STATE.pdfReader.zoom || 1.0) + d).toFixed(2))));
    _applyRevPdfZoomLive();
  };

  window.skyResetRevPdfZoom = function() {
    PRO_STATE.pdfReader.zoom = 1.0;
    _applyRevPdfZoomLive();
  };

  window.skyToggleRevPdfNight = function() {
    PRO_STATE.pdfReader.night = !PRO_STATE.pdfReader.night;
    document.getElementById("revPdfFsOverlay")?.classList.toggle("rev-pdf-invert", PRO_STATE.pdfReader.night);
  };

  window.skyToggleRevPdfBars = function(forceHide) {
    const ov = document.getElementById("revPdfFsOverlay");
    if (!ov || !PRO_STATE.pdfReader.open) return;
    const next = typeof forceHide === "boolean" ? forceHide : !PRO_STATE.pdfReader.barsHidden;
    PRO_STATE.pdfReader.barsHidden = next;
    ov.classList.toggle("rev-bars-hidden", next);
    try {
      if (window.AndroidBridge && typeof window.AndroidBridge.setPdfImmersive === "function") {
        window.AndroidBridge.setPdfImmersive(next);
      }
    } catch {}
  };

  window.skyToggleRevPdfLandscape = async function() {
    const ov = document.getElementById("revPdfFsOverlay");
    const want = !PRO_STATE.pdfReader.landscape;
    PRO_STATE.pdfReader.landscape = want;
    document.getElementById("revPdfFsRotBtn").textContent = want ? "📱" : "🔄";
    try {
      if (window.AndroidBridge && typeof window.AndroidBridge.setPdfLandscape === "function") {
        ov.classList.remove("rev-css-rot");
        window.AndroidBridge.setPdfLandscape(want);
        if (want) _toast("🔄 Landscape ON — 1 tap se sabhi buttons hide/show karein", "info");
        return;
      }
    } catch {}
    if (want) {
      let locked = false;
      try {
        if (!document.fullscreenElement && ov.requestFullscreen) await ov.requestFullscreen();
        if (screen.orientation && screen.orientation.lock) { await screen.orientation.lock("landscape"); locked = true; }
      } catch {}
      if (!locked && window.innerHeight > window.innerWidth) ov.classList.add("rev-css-rot");
      _toast("🔄 Landscape ON — 1 tap se sabhi buttons hide/show karein", "info");
    } else {
      ov.classList.remove("rev-css-rot", "rev-bars-hidden");
      PRO_STATE.pdfReader.barsHidden = false;
      try { screen.orientation?.unlock?.(); } catch {}
      try { if (document.fullscreenElement) await document.exitFullscreen(); } catch {}
    }
  };

  window.skyCloseRevPdfFs = function() {
    if (PRO_STATE.pdfReader.landscape) window.skyToggleRevPdfLandscape();
    PRO_STATE.pdfReader.open = false;
    PRO_STATE.pdfReader.barsHidden = false;
    try { window.AndroidBridge?.setPdfImmersive?.(false); } catch {}
    const ov = document.getElementById("revPdfFsOverlay");
    ov?.classList.add("hidden"); ov?.classList.remove("flex", "rev-css-rot", "rev-bars-hidden");
  };

  // =========================================================================
  // 5. MANUAL JSON + DIRECT QUESTION IMAGE/URL STUDIO
  // =========================================================================
  const SAMPLE_MANUAL_JSON = [
    {
      question_en: "Find the value of $x$ if $2x + 10 = 30$.",
      question_hi: "यदि $2x + 10 = 30$ हो, तो $x$ का मान ज्ञात कीजिए।",
      question_image: "",
      options_en: ["5", "10", "15", "20"],
      options_hi: ["5", "10", "15", "20"],
      option_images: ["", "", "", ""],
      correct_index: 1,
      solution_en: "2x = 30 - 10 = 20, so x = 10.",
      solution_hi: "2x = 30 - 10 = 20, अतः x = 10 होगा।",
      explanation_image: ""
    },
    {
      question_en: "Which article of the Indian Constitution deals with Equality before Law?",
      question_hi: "भारतीय संविधान का कौन सा अनुच्छेद विधि के समक्ष समता से संबंधित है?",
      question_image: "",
      options_en: ["Article 14", "Article 19", "Article 21", "Article 32"],
      options_hi: ["अनुच्छेद 14", "अनुच्छेद 19", "अनुच्छेद 21", "अनुच्छेद 32"],
      option_images: ["", "", "", ""],
      correct_index: 0,
      solution_en: "Article 14 guarantees equality before law and equal protection of laws.",
      solution_hi: "अनुच्छेद 14 विधि के समक्ष समता की गारंटी देता है।",
      explanation_image: ""
    }
  ];

  function _qHasAnyImage(q) {
    if (!q) return false;
    if (q.question_image || q.explanation_image) return true;
    return Array.isArray(q.option_images) && q.option_images.some(u => u && String(u).trim());
  }

  function _buildActiveQuestionMediaEditorHtml() {
    const qs = PRO_STATE.editingTestQs || [];
    if (!qs.length) return "";
    const total = qs.length;
    if (PRO_STATE.activeEditQIdx >= total) PRO_STATE.activeEditQIdx = total - 1;
    if (PRO_STATE.activeEditQIdx < 0) PRO_STATE.activeEditQIdx = 0;

    const qi = PRO_STATE.activeEditQIdx;
    const q = qs[qi];
    const optsEn = Array.isArray(q.options_en) && q.options_en.length ? q.options_en : (Array.isArray(q.options_hi) ? q.options_hi : ["", "", "", ""]);
    const optCount = Math.max(4, Math.min(5, optsEn.length));
    const optImgs = Array.isArray(q.option_images) ? q.option_images : [];
    const optLabels = ["A", "B", "C", "D", "E"];

    const pillsHtml = qs.map((item, idx) => {
      const active = idx === qi;
      const hasImg = _qHasAnyImage(item);
      return `<button type="button" onclick="skySelectManualEditQ(${idx})" class="px-2.5 py-1.5 rounded-xl text-[11px] font-black border cursor-pointer shrink-0 ${active ? "bg-blue-600 text-white border-blue-700 shadow" : (hasImg ? "bg-emerald-50 text-emerald-800 border-emerald-300" : "bg-white text-slate-700 border-slate-300")}">Q.${idx + 1}${hasImg ? " 🖼️" : ""}</button>`;
    }).join("");

    const optsHtml = Array.from({ length: optCount }, (_, oi) => {
      const oImg = String(optImgs[oi] || "").trim();
      const oTxt = optsEn[oi] || (Array.isArray(q.options_hi) ? q.options_hi[oi] : "") || `Option ${optLabels[oi]}`;
      const isCorr = Number(q.correct_index) === oi;
      return `
        <div class="p-2.5 rounded-xl bg-white border ${isCorr ? "border-emerald-500 ring-1 ring-emerald-200" : "border-slate-200"} space-y-1.5">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] font-extrabold text-slate-800 truncate">${optLabels[oi]}. ${_esc(oTxt)} ${isCorr ? `<span class="text-emerald-600 font-black">(✓ Ans)</span>` : ""}</span>
            ${oImg ? `<button type="button" onclick="skyClearManualQImg(${qi},'opt',${oi})" class="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 font-black text-[9.5px] border-0 cursor-pointer shrink-0">✖ Remove</button>` : ""}
          </div>
          ${oImg ? `<img src="${_esc(oImg)}" class="max-h-24 rounded-lg border border-slate-200 block">` : ""}
          <div class="flex gap-1.5 items-center">
            <input id="mtOptImgUrl_${oi}" type="text" value="${_esc(oImg)}" placeholder="Option ${optLabels[oi]} Image URL (https://...)" class="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-slate-300 text-[10.5px] font-semibold outline-none text-slate-900 bg-slate-50">
            <button type="button" onclick="skySetManualQImgUrl(${qi},'opt',${oi},'mtOptImgUrl_${oi}')" class="px-2 py-1.5 rounded-lg bg-blue-600 text-white font-black text-[10px] border-0 cursor-pointer shrink-0">Set</button>
            <label class="px-2 py-1.5 rounded-lg bg-indigo-600 text-white font-black text-[10px] cursor-pointer shrink-0">☁️ Up<input type="file" accept="image/*" onchange="skyAttachManualQImg(${qi},'opt',${oi},this)" style="position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0;"></label>
          </div>
        </div>`;
    }).join("");

    return `
      <div class="p-3 rounded-2xl bg-sky-50 border-2 border-sky-200 space-y-3 text-slate-900">
        <!-- DIRECT QUESTION JUMPER HEADER -->
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="font-black text-xs text-blue-900">🎯 Direct Question Media Editor (Q.${qi + 1} / ${total})</div>
          <div class="flex items-center gap-1">
            <input id="mtJumpQInp" type="number" min="1" max="${total}" value="${qi + 1}" onkeydown="if(event.key==='Enter') skyJumpManualEditQ()" class="w-14 px-2 py-1 rounded-lg border border-blue-300 text-xs font-black text-center bg-white text-slate-900">
            <button type="button" onclick="skyJumpManualEditQ()" class="px-2.5 py-1 rounded-lg bg-blue-600 text-white font-black text-[10.5px] border-0 cursor-pointer">Go</button>
            <button type="button" onclick="skySelectManualEditQ(${qi - 1})" ${qi === 0 ? "disabled" : ""} class="px-2 py-1 rounded-lg bg-slate-800 text-white font-black text-[10.5px] border-0 cursor-pointer disabled:opacity-40">◀</button>
            <button type="button" onclick="skySelectManualEditQ(${qi + 1})" ${qi >= total - 1 ? "disabled" : ""} class="px-2 py-1 rounded-lg bg-slate-800 text-white font-black text-[10.5px] border-0 cursor-pointer disabled:opacity-40">▶</button>
          </div>
        </div>

        <!-- SCROLLABLE QUESTION NUMBER PILLS -->
        <div class="flex gap-1.5 overflow-x-auto pb-1 hide-scrollbar">${pillsHtml}</div>

        <!-- 1. QUESTION TEXT + QUESTION IMAGE (UPLOAD OR URL) -->
        <div class="p-2.5 rounded-xl bg-white border border-blue-200 space-y-2">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] font-black text-blue-800">❓ Question #${qi + 1} Image</span>
            ${q.question_image ? `<button type="button" onclick="skyClearManualQImg(${qi},'question',-1)" class="px-2 py-0.5 rounded bg-rose-100 text-rose-700 font-black text-[10px] border-0 cursor-pointer">✖ Remove</button>` : ""}
          </div>
          <div class="text-xs font-bold text-slate-800 leading-snug">${_esc(q.question_en || q.question_hi || q.question || "")}</div>
          ${q.question_hi && q.question_en && q.question_hi !== q.question_en ? `<div class="text-[11px] font-semibold text-slate-500">${_esc(q.question_hi)}</div>` : ""}
          ${q.question_image ? `<img src="${_esc(q.question_image)}" class="max-h-36 rounded-xl border border-slate-200 block">` : ""}
          <div class="flex gap-1.5 items-center">
            <input id="mtQImgUrlInp" type="text" value="${_esc(q.question_image || "")}" placeholder="Question Image URL paste karein (https://...)" class="flex-1 min-w-0 px-2.5 py-2 rounded-lg border border-slate-300 text-[11px] font-semibold outline-none bg-slate-50 text-slate-900">
            <button type="button" onclick="skySetManualQImgUrl(${qi},'question',-1,'mtQImgUrlInp')" class="px-2.5 py-2 rounded-lg bg-blue-600 text-white font-black text-[10.5px] border-0 cursor-pointer shrink-0">Set URL</button>
            <label class="px-2.5 py-2 rounded-lg bg-indigo-600 text-white font-black text-[10.5px] cursor-pointer shrink-0">☁️ Upload<input type="file" accept="image/*" onchange="skyAttachManualQImg(${qi},'question',-1,this)" style="position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0;"></label>
          </div>
        </div>

        <!-- 2. OPTIONS A/B/C/D IMAGES (UPLOAD OR URL) -->
        <div class="space-y-1.5">
          <div class="text-[11px] font-black text-slate-700">🔘 Options Image (Upload ya Image URL dalein):</div>
          ${optsHtml}
        </div>

        <!-- 3. EXPLANATION / SOLUTION IMAGE (UPLOAD OR URL) -->
        <div class="p-2.5 rounded-xl bg-white border border-emerald-200 space-y-2">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] font-black text-emerald-800">💡 Explanation / Solution Image</span>
            ${q.explanation_image ? `<button type="button" onclick="skyClearManualQImg(${qi},'exp',-1)" class="px-2 py-0.5 rounded bg-rose-100 text-rose-700 font-black text-[10px] border-0 cursor-pointer">✖ Remove</button>` : ""}
          </div>
          ${(q.solution_en || q.solution_hi || q.solution) ? `<div class="text-[11px] font-semibold text-slate-600">${_esc(q.solution_en || q.solution_hi || q.solution)}</div>` : ""}
          ${q.explanation_image ? `<img src="${_esc(q.explanation_image)}" class="max-h-36 rounded-xl border border-emerald-200 block">` : ""}
          <div class="flex gap-1.5 items-center">
            <input id="mtExpImgUrlInp" type="text" value="${_esc(q.explanation_image || "")}" placeholder="Explanation Image URL paste karein (https://...)" class="flex-1 min-w-0 px-2.5 py-2 rounded-lg border border-slate-300 text-[11px] font-semibold outline-none bg-slate-50 text-slate-900">
            <button type="button" onclick="skySetManualQImgUrl(${qi},'exp',-1,'mtExpImgUrlInp')" class="px-2.5 py-2 rounded-lg bg-emerald-600 text-white font-black text-[10.5px] border-0 cursor-pointer shrink-0">Set URL</button>
            <label class="px-2.5 py-2 rounded-lg bg-teal-600 text-white font-black text-[10.5px] cursor-pointer shrink-0">☁️ Upload<input type="file" accept="image/*" onchange="skyAttachManualQImg(${qi},'exp',-1,this)" style="position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0;"></label>
          </div>
        </div>
      </div>`;
  }

  function _buildManualTestStudioHtml() {
    const savedHtml = PRO_STATE.tests.length ? PRO_STATE.tests.map((t, i) => `
      <div class="sky-card p-3.5 flex items-center justify-between gap-2">
        <div class="min-w-0 flex-1">
          <div class="font-black text-sm truncate">📝 ${_esc(t.title)}</div>
          <div class="text-[10.5px] font-bold text-slate-500">❓ ${(t.questions || []).length} Qs • ⏱ ${t.duration_mins}m • +${t.marks_pos}/-${t.marks_neg}</div>
        </div>
        <div class="flex gap-1.5 shrink-0">
          <button onclick="skyLaunchManualVaultTest(${i})" class="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-black text-xs border-0 cursor-pointer">▶ Start</button>
          <button onclick="skyEditManualVaultTest(${i})" class="px-2.5 py-1.5 rounded-xl bg-blue-100 text-blue-800 font-black text-xs border-0 cursor-pointer" title="Edit Questions & Images">✏️</button>
          <button onclick="skyDelManualVaultTest('${_esc(t.test_id)}')" class="px-2.5 py-1.5 rounded-xl bg-rose-100 text-rose-700 font-black text-xs border-0 cursor-pointer">🗑</button>
        </div>
      </div>`).join("") : `<div class="sky-card p-5 text-center text-xs font-bold text-slate-400">Is class mein abhi koi manual JSON test saved nahi hai.</div>`;

    return `
      <div class="space-y-2.5">${savedHtml}</div>
      <div class="sky-card p-4 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="font-black text-sm">➕ Create / Upload JSON Test</div>
          <div class="flex gap-1.5">
            <button type="button" onclick="skyCopySampleManualJson()" class="px-2.5 py-1.5 rounded-xl bg-sky-100 text-blue-900 font-black text-[10.5px] border border-sky-300 cursor-pointer">📋 Copy Sample JSON</button>
            <button type="button" onclick="skyLoadSampleManualJson()" class="px-2.5 py-1.5 rounded-xl bg-amber-100 text-amber-900 font-black text-[10.5px] border border-amber-300 cursor-pointer">⚡ Load Sample</button>
          </div>
        </div>

        <input id="mtTitleInp" type="text" value="${_esc(PRO_STATE._draftTitle || "")}" oninput="SKY_VAULT_PRO._draftTitle=this.value" placeholder="Test Title (e.g. Percentage Revision Test)" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold" style="background:var(--rwa-card);color:var(--rwa-text);">
        <div class="grid grid-cols-3 gap-2 text-xs">
          <input id="mtMinsInp" type="number" value="${PRO_STATE._draftMins || 15}" oninput="SKY_VAULT_PRO._draftMins=this.value" placeholder="Mins" class="px-2.5 py-2 rounded-xl border border-slate-300 font-bold" style="background:var(--rwa-card);color:var(--rwa-text);">
          <input id="mtPosInp" type="number" step="0.5" value="${PRO_STATE._draftPos || 2}" oninput="SKY_VAULT_PRO._draftPos=this.value" placeholder="+Marks" class="px-2.5 py-2 rounded-xl border border-slate-300 font-bold" style="background:var(--rwa-card);color:var(--rwa-text);">
          <input id="mtNegInp" type="number" step="0.25" value="${PRO_STATE._draftNeg ?? 0.5}" oninput="SKY_VAULT_PRO._draftNeg=this.value" placeholder="-Neg" class="px-2.5 py-2 rounded-xl border border-slate-300 font-bold" style="background:var(--rwa-card);color:var(--rwa-text);">
        </div>

        <div class="flex gap-2">
          <label class="flex-1 py-2 rounded-xl bg-slate-900 text-white font-black text-xs text-center cursor-pointer">
            📂 Choose .JSON File
            <input type="file" accept=".json,application/json" onchange="skyPickManualJsonFile(this)" style="position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0;">
          </label>
          <button type="button" onclick="skyValidateManualJsonText()" class="px-3.5 py-2 rounded-xl bg-indigo-600 text-white font-black text-xs border-0 cursor-pointer">✅ Parse & Load Qs</button>
        </div>

        <div class="space-y-1">
          <div class="flex items-center justify-between text-[10.5px] font-bold text-slate-500">
            <span>Questions JSON (Paste karke Parse dabayein, phir niche direct image/URL lagayein):</span>
            ${PRO_STATE.editingTestQs.length ? `<button type="button" onclick="skyCopyCurrentManualJson()" class="px-2 py-0.5 rounded bg-slate-200 text-slate-800 font-black text-[10px] border-0 cursor-pointer">📋 Copy JSON</button>` : ""}
          </div>
          <textarea id="mtJsonArea" rows="5" placeholder='Paste JSON array here...' class="w-full p-2.5 rounded-xl border border-slate-300 text-[11px] font-mono outline-none" style="background:var(--rwa-card);color:var(--rwa-text);">${PRO_STATE.editingTestQs.length ? _esc(JSON.stringify(PRO_STATE.editingTestQs, null, 2)) : ""}</textarea>
        </div>

        <div id="mtDirectEditorWrap">${_buildActiveQuestionMediaEditorHtml()}</div>

        <button type="button" onclick="skySaveManualVaultTest()" class="rwa-btn-blue py-3 text-xs">💾 Save Manual Test (${PRO_STATE.editingTestQs.length} Qs)</button>
      </div>`;
  }

  window.skyCopySampleManualJson = async function() {
    const ok = await _copyTextClean(JSON.stringify(SAMPLE_MANUAL_JSON, null, 2));
    _toast(ok ? "✅ Sample JSON clipboard mein copy ho gaya!" : "Copy fail hua — Load Sample use karein.", ok ? "success" : "warning");
  };

  window.skyCopyCurrentManualJson = async function() {
    const raw = PRO_STATE.editingTestQs.length ? JSON.stringify(PRO_STATE.editingTestQs, null, 2) : (document.getElementById("mtJsonArea")?.value || "");
    if (!raw.trim()) return _toast("Copy karne ke liye JSON empty hai.", "warning");
    const ok = await _copyTextClean(raw);
    _toast(ok ? "✅ Updated JSON copy ho gaya!" : "Copy failed.", ok ? "success" : "warning");
  };

  window.skyLoadSampleManualJson = function() {
    PRO_STATE.editingTestQs = JSON.parse(JSON.stringify(SAMPLE_MANUAL_JSON));
    PRO_STATE.editingTestId = "";
    PRO_STATE.activeEditQIdx = 0;
    _drawVaultView();
    _toast("📋 Sample JSON loaded! Ab niche direct Q.1 / Q.2 mein Image ya URL add karein.", "info");
  };

  window.skyPickManualJsonFile = function(inp) {
    const f = inp && inp.files && inp.files[0];
    if (!f) return;
    const fr = new FileReader();
    fr.onload = () => {
      const ta = document.getElementById("mtJsonArea");
      if (ta) ta.value = String(fr.result || "");
      window.skyValidateManualJsonText();
    };
    fr.readAsText(f);
  };

  window.skyValidateManualJsonText = function() {
    const raw = (document.getElementById("mtJsonArea")?.value || "").trim();
    if (!raw) return _toast("Pehle JSON paste ya upload karein.", "warning");
    try {
      const parsed = JSON.parse(raw);
      const arr = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.questions) ? parsed.questions : null);
      if (!arr || !arr.length) throw new Error("JSON mein questions array hona chahiye");
      PRO_STATE.editingTestQs = arr;
      PRO_STATE.activeEditQIdx = 0;
      _drawVaultView();
      _toast(`✅ ${arr.length} Questions loaded! Kisi bhi Q# par ja kar Image / URL add karein.`, "success");
    } catch (e) {
      _toast(`❌ JSON Error: ${e.message}`, "error");
    }
  };

  window.skySelectManualEditQ = function(idx) {
    const total = PRO_STATE.editingTestQs.length;
    if (!total) return;
    PRO_STATE.activeEditQIdx = Math.max(0, Math.min(total - 1, Number(idx) || 0));
    const wrap = document.getElementById("mtDirectEditorWrap");
    if (wrap) wrap.innerHTML = _buildActiveQuestionMediaEditorHtml();
  };

  window.skyJumpManualEditQ = function() {
    const v = parseInt(document.getElementById("mtJumpQInp")?.value || "1", 10);
    if (isNaN(v)) return;
    window.skySelectManualEditQ(v - 1);
  };

  function _syncJsonTextareaAndEditor() {
    const ta = document.getElementById("mtJsonArea");
    if (ta) ta.value = JSON.stringify(PRO_STATE.editingTestQs, null, 2);
    const wrap = document.getElementById("mtDirectEditorWrap");
    if (wrap) wrap.innerHTML = _buildActiveQuestionMediaEditorHtml();
  }

  window.skySetManualQImgUrl = function(qIdx, target, optIdx, inputId) {
    const q = PRO_STATE.editingTestQs[qIdx];
    const inp = document.getElementById(inputId);
    if (!q || !inp) return;
    const url = String(inp.value || "").trim();
    if (url && !/^https?:\/\//i.test(url)) {
      return _toast("⚠️ Sahi Image URL dalein (https:// se start hona chahiye).", "warning");
    }
    if (target === "question") q.question_image = url;
    else if (target === "exp") q.explanation_image = url;
    else if (target === "opt") {
      if (!Array.isArray(q.option_images)) q.option_images = ["", "", "", ""];
      q.option_images[optIdx] = url;
    }
    _syncJsonTextareaAndEditor();
    _toast(url ? "✅ Image URL attach ho gaya!" : "Image URL hata diya gaya.", "success");
  };

  window.skyClearManualQImg = function(qIdx, target, optIdx) {
    const q = PRO_STATE.editingTestQs[qIdx];
    if (!q) return;
    if (target === "question") q.question_image = "";
    else if (target === "exp") q.explanation_image = "";
    else if (target === "opt" && Array.isArray(q.option_images)) q.option_images[optIdx] = "";
    _syncJsonTextareaAndEditor();
    _toast("🗑️ Image removed.", "info");
  };

  window.skyAttachManualQImg = async function(qIdx, target, optIdx, inp) {
    const f = inp && inp.files && inp.files[0];
    if (!f || !PRO_STATE.editingTestQs[qIdx]) return;
    _toast("☁️ Image Drive par upload ho rahi hai...", "info");
    try {
      const comp = await _fileToCompressedDataUrl(f, 1100, 0.78);
      const res = await window.skyApi(`/api/v1/sky/${_slug()}/vault/upload-image`, "POST", { user_id: _uid(), image_b64: comp });
      if (!res.ok || !res.data.url) return _toast((res.data && res.data.message) || "Image upload failed", "error");
      const q = PRO_STATE.editingTestQs[qIdx];
      if (target === "question") q.question_image = res.data.url;
      else if (target === "exp") q.explanation_image = res.data.url;
      else if (target === "opt") {
        if (!Array.isArray(q.option_images)) q.option_images = ["", "", "", ""];
        q.option_images[optIdx] = res.data.url;
      }
      _syncJsonTextareaAndEditor();
      _toast("✅ Image Drive par upload hokar Q." + (qIdx + 1) + " mein attach ho gayi!", "success");
    } catch { _toast("Image upload error.", "error"); }
  };

  window.skySaveManualVaultTest = async function() {
    if (!PRO_STATE.editingTestQs.length) window.skyValidateManualJsonText();
    if (!PRO_STATE.editingTestQs.length) return;
    const cls = PRO_STATE.nav.cls;
    const title = (document.getElementById("mtTitleInp")?.value || "").trim() || `${cls.title} Test`;
    const duration_mins = Number(document.getElementById("mtMinsInp")?.value || 15);
    const marks_pos = Number(document.getElementById("mtPosInp")?.value || 2);
    const marks_neg = Number(document.getElementById("mtNegInp")?.value || 0.5);
    const res = await window.skyApi(`/api/v1/sky/${_slug()}/vault/tests`, "POST", {
      user_id: _uid(), class_id: cls.class_id, test_id: PRO_STATE.editingTestId || "",
      title, duration_mins, marks_pos, marks_neg, questions: PRO_STATE.editingTestQs
    });
    if (res.ok) {
      PRO_STATE.editingTestQs = [];
      PRO_STATE.editingTestId = "";
      PRO_STATE.activeEditQIdx = 0;
      PRO_STATE._draftTitle = "";
      await _reloadClassStudioData(cls.class_id);
      _drawVaultView();
      _toast("✅ Manual JSON Test saved!", "success");
    } else _toast((res.data && res.data.message) || "Save failed", "error");
  };

  window.skyEditManualVaultTest = function(idx) {
    const t = PRO_STATE.tests[idx];
    if (!t) return;
    PRO_STATE.editingTestId = t.test_id;
    PRO_STATE.editingTestQs = JSON.parse(JSON.stringify(t.questions || []));
    PRO_STATE.activeEditQIdx = 0;
    PRO_STATE._draftTitle = t.title || "";
    PRO_STATE._draftMins = t.duration_mins || 15;
    PRO_STATE._draftPos = t.marks_pos ?? 2;
    PRO_STATE._draftNeg = t.marks_neg ?? 0.5;
    _drawVaultView();
    _toast("✏️ Test loaded! Ab kisi bhi question par direct Image ya URL edit karein.", "info");
  };

  window.skyDelManualVaultTest = async function(tid) {
    const ok = await window.skyCustomConfirm({
      icon: "🗑️",
      title: "Delete Manual Test?",
      message: "Kya aap is saved JSON test ko delete karna chahte hain?",
      okText: "🗑 Delete",
      danger: true
    });
    if (!ok) return;
    const res = await window.skyApi(`/api/v1/sky/${_slug()}/vault/tests?user_id=${encodeURIComponent(_uid())}&test_id=${encodeURIComponent(tid)}`, "DELETE");
    if (res.ok) {
      PRO_STATE.tests = PRO_STATE.tests.filter(x => x.test_id !== tid);
      _drawVaultView();
      _toast("🗑 Test deleted.", "info");
    }
  };

  window.skyLaunchManualVaultTest = function(idx) {
    const t = PRO_STATE.tests[idx];
    if (!t || typeof window.launchCustomQuestionsTcs !== "function") return;
    const qs = (t.questions || []).map(q => ({
      ...q,
      positive_marks: q.positive_marks ?? t.marks_pos ?? 2,
      negative_marks: q.negative_marks ?? t.marks_neg ?? 0.5
    }));
    window.launchCustomQuestionsTcs(t.title, qs, t.duration_mins || 15);
  };

  // =========================================================================
  // 6. FULL ENROLLED COURSE + SUBJECT-WISE PROGRESS REPORT ENGINE
  // =========================================================================
  async function _enrichCourseSubjectsFromCfVault(course, watchedIds, revIds) {
    if (Array.isArray(course.subjects) && course.subjects.length > 0) return course;
    const cfBase = ((window.SKY && window.SKY.boot && window.SKY.boot.security && window.SKY.boot.security.course_vault_api_url) || "https://rwa-vault-api.uploder122.workers.dev").replace(/\/+$/, "");
    try {
      const r = await fetch(`${cfBase}/api/course/${encodeURIComponent(course.course_id)}/tree`, { cache: "no-store" });
      if (!r.ok) return course;
      const d = await r.json();
      const subs = d.subjects || [];
      const lecs = d.lectures || [];
      if (!subs.length && !lecs.length) return course;

      const doneSet = new Set((watchedIds || []).map(String));
      const revSet = new Set((revIds || []).map(String));
      const subMap = {};
      subs.forEach(s => {
        const sid = String(s.subject_id || s.subjectid || s.id || "").trim();
        if (sid) subMap[sid] = { subject_id: sid, subject_name: s.subject_name || s.name || `Subject ${sid}`, lids: new Set() };
      });
      lecs.forEach(l => {
        const lid = String(l.lecture_id || l.video_id || l.id || "").trim();
        const sid = String(l.subject_id || l.subjectid || l.subject_name || "general").trim();
        if (!lid) return;
        if (!subMap[sid]) subMap[sid] = { subject_id: sid, subject_name: l.subject_name || `Subject ${sid}`, lids: new Set() };
        subMap[sid].lids.add(lid);
      });

      const list = Object.values(subMap).map(s => {
        const tot = s.lids.size;
        let done = 0, rev = 0;
        s.lids.forEach(lid => { if (doneSet.has(lid)) done++; if (revSet.has(lid)) rev++; });
        const rem = Math.max(0, tot - done);
        const pct = tot > 0 ? Math.min(100, Math.round((done / tot) * 100)) : 0;
        const status = (tot > 0 && done >= tot) ? "completed" : ((done > 0 || rev > 0) ? "in_progress" : "not_started");
        return { subject_id: s.subject_id, subject_name: s.subject_name, total_videos: tot, completed_videos: done, revision_videos: rev, remaining_videos: rem, completion_pct: pct, status };
      }).sort((a, b) => (b.completion_pct - a.completion_pct) || (b.completed_videos - a.completed_videos));

      course.subjects = list;
      course.subjects_total = list.length;
      course.subjects_completed = list.filter(x => x.status === "completed").length;
      course.subjects_in_progress = list.filter(x => x.status === "in_progress").length;
      course.subjects_not_started = list.filter(x => x.status === "not_started").length;
      if (lecs.length > (course.total_videos || 0)) {
        course.total_videos = lecs.length;
        course.remaining_videos = Math.max(0, lecs.length - (course.completed_videos || 0));
        course.completion_pct = lecs.length > 0 ? Math.min(100, Math.round(((course.completed_videos || 0) / lecs.length) * 100)) : 0;
      }
    } catch {}
    return course;
  }

  function _renderSubjectProgressCardsHtml(courses) {
    if (!courses || !courses.length) {
      return `<div class="sky-card p-5 text-center text-xs font-bold text-slate-400">Abhi koi enrolled course record nahi mila. Kisi course mein class open karein, progress yahan turant dikhega!</div>`;
    }
    return courses.map((c, idx) => {
      const cid = String(c.course_id || idx);
      const isOpen = PRO_STATE.expandedCourses[cid] !== undefined ? PRO_STATE.expandedCourses[cid] : (idx === 0);
      const subs = c.subjects || [];
      const barCol = c.completion_pct >= 100 ? "from-emerald-500 to-green-600" : "from-sky-500 to-blue-600";

      const subsHtml = subs.length ? subs.map(s => {
        const stBadge = s.status === "completed"
          ? `<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[9.5px] font-black">✅ Complete</span>`
          : (s.status === "in_progress"
            ? `<span class="px-2 py-0.5 rounded-full bg-sky-100 text-blue-800 text-[9.5px] font-black">🔵 Chal Raha</span>`
            : `<span class="px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 text-[9.5px] font-black">⚪ Start Nahi Kiya</span>`);
        const sBarCol = s.status === "completed" ? "bg-emerald-500" : (s.status === "in_progress" ? "bg-blue-600" : "bg-slate-300");
        return `
          <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-slate-900">
            <div class="flex items-center justify-between gap-2">
              <div class="font-black text-xs truncate">📘 ${_esc(s.subject_name)}</div>
              ${stBadge}
            </div>
            <div class="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
              <div class="h-full ${sBarCol}" style="width:${s.completion_pct > 0 ? Math.max(4, s.completion_pct) : 0}%"></div>
            </div>
            <div class="flex flex-wrap items-center justify-between gap-1 text-[10.5px] font-bold text-slate-600">
              <span>✅ <b>${s.completed_videos}/${s.total_videos}</b> Done • ⏳ <b>${s.remaining_videos}</b> Baaki${s.revision_videos > 0 ? ` • 🔁 <b>${s.revision_videos}</b> Rev` : ""}</span>
              <span class="font-black text-blue-700">${s.completion_pct}%</span>
            </div>
          </div>`;
      }).join("") : `<div class="p-3 rounded-xl bg-slate-50 text-center text-[11px] font-bold text-slate-500">Is course ka subject-wise data classes watch karne ke baad update hoga.</div>`;

      return `
        <div class="sky-card p-3.5 space-y-2.5 border-l-4 ${c.completion_pct >= 100 ? "border-emerald-500" : "border-blue-600"}">
          <div class="flex items-start justify-between gap-2 cursor-pointer" onclick="skyToggleCourseSubjectProgress('${_esc(cid)}')">
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="font-black text-sm truncate">📚 ${_esc(c.course_name)}</span>
                ${c.is_enrolled ? `<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[9px] font-black">ENROLLED</span>` : ""}
              </div>
              <div class="text-[11px] font-bold text-slate-500 mt-0.5">
                ✅ ${c.completed_videos}/${c.total_videos || c.completed_videos} Classes • ⏳ ${c.remaining_videos} Baaki ${c.revision_videos > 0 ? `• 🔁 ${c.revision_videos} Rev` : ""}
              </div>
            </div>
            <div class="text-right shrink-0">
              <div class="text-base font-black text-blue-600">${c.completion_pct}%</div>
              <div class="text-[10px] font-black text-slate-400">${isOpen ? "▲ Hide" : "▼ Subjects"}</div>
            </div>
          </div>
          <div class="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
            <div class="h-full bg-gradient-to-r ${barCol}" style="width:${c.completion_pct > 0 ? Math.max(3, c.completion_pct) : 0}%"></div>
          </div>
          ${subs.length ? `
            <div class="flex flex-wrap gap-1.5 text-[10px] font-black">
              <span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">✅ ${c.subjects_completed || 0} Done</span>
              <span class="px-2 py-0.5 rounded-full bg-sky-100 text-blue-800">🔵 ${c.subjects_in_progress || 0} In Progress</span>
              <span class="px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">⚪ ${c.subjects_not_started || 0} Not Started</span>
            </div>` : ""}
          <div class="${isOpen ? "space-y-2 pt-1" : "hidden"}">${subsHtml}</div>
        </div>`;
    }).join("");
  }

  window.skyToggleCourseSubjectProgress = function(cid) {
    const cur = PRO_STATE.expandedCourses[cid];
    PRO_STATE.expandedCourses[cid] = cur === undefined ? false : !cur;
    const host = document.getElementById("skySubjectProgressInjectedHost");
    if (host && PRO_STATE.progressCache) {
      host.innerHTML = _renderSubjectProgressCardsHtml(PRO_STATE.progressCache.enrolled_courses || []);
    }
  };

  window.renderSkySubjectProgressPanel = async function(targetEl) {
    if (!targetEl || !_uid()) return;
    targetEl.innerHTML = `<div class="sky-card p-4 text-center text-xs font-bold text-blue-600">📊 Enrolled Courses & Subject-wise Progress load ho raha hai...</div>`;
    const res = await window.skyApi(`/api/v1/sky/${_slug()}/progress?user_id=${encodeURIComponent(_uid())}`);
    if (!res.ok) {
      targetEl.innerHTML = `<div class="sky-card p-4 text-center text-xs font-bold text-rose-500">Progress data load nahi ho paya.</div>`;
      return;
    }
    const data = res.data || {};
    const courses = data.enrolled_courses || [];
    const wMap = data.watched_by_course || {};
    const rMap = data.revision_by_course || {};

    // Render immediately, then enrich any Cloudflare Vault course subjects in parallel
    PRO_STATE.progressCache = data;
    targetEl.innerHTML = `
      <div class="space-y-2.5">
        <div class="flex items-center justify-between gap-2 px-1">
          <div class="font-black text-sm">📊 Enrolled Course & Subject-wise Progress</div>
          <span class="text-[10.5px] font-black text-blue-600">${courses.length} Course(s)</span>
        </div>
        <div id="skySubjectProgressInjectedHost" class="space-y-3">${_renderSubjectProgressCardsHtml(courses)}</div>
      </div>`;

    const needEnrich = courses.filter(c => !Array.isArray(c.subjects) || !c.subjects.length).slice(0, 6);
    if (needEnrich.length) {
      await Promise.all(needEnrich.map(c => _enrichCourseSubjectsFromCfVault(c, wMap[c.course_id], rMap[c.course_id])));
      const host = document.getElementById("skySubjectProgressInjectedHost");
      if (host) host.innerHTML = _renderSubjectProgressCardsHtml(courses);
    }
  };

  window.skyOpenFullSubjectProgressModal = async function() {
    const box = document.getElementById("utilityBody");
    if (!box) return;
    box.innerHTML = `
      <div class="flex items-center justify-between gap-2 mb-2">
        <button onclick="renderSkyRevisionVaultHub(document.getElementById('utilityBody'))" class="btn-3d-action px-3 py-2 bg-slate-900 text-white font-black text-xs">← 3D Vault</button>
        <div class="font-black text-xs text-blue-600">Full Syllabus Tracker</div>
      </div>
      <div id="skyDedicatedSubjectProgWrap"></div>`;
    await window.renderSkySubjectProgressPanel(document.getElementById("skyDedicatedSubjectProgWrap"));
  };

  // Auto-enhance the Portal's Progress Report view whenever user opens it
  function _installPortalProgressAndPdfHooks() {
    if (typeof window.openUtilityView === "function" && !window.openUtilityView.__proVaultWrapped) {
      const origOpenUtil = window.openUtilityView;
      window.openUtilityView = async function(kind) {
        const ret = await origOpenUtil.apply(this, arguments);
        if (kind === "progress") {
          setTimeout(() => {
            const box = document.getElementById("utilityBody");
            if (!box || document.getElementById("skyAutoSubjectProgSection")) return;
            const sec = document.createElement("div");
            sec.id = "skyAutoSubjectProgSection";
            sec.className = "mt-3";
            box.prepend(sec);
            window.renderSkySubjectProgressPanel(sec);
          }, 350);
        }
        return ret;
      };
      window.openUtilityView.__proVaultWrapped = true;
    }

    if (typeof window.openFullscreenPdf === "function" && !window.openFullscreenPdf.__proPdfWrapped) {
      const origOpenPdf = window.openFullscreenPdf;
      window.openFullscreenPdf = function() {
        const r = origOpenPdf.apply(this, arguments);
        setTimeout(() => {
          PRO_STATE.portalPdf.zoom = 1.0;
          PRO_STATE.portalPdf.barsHidden = false;
          document.getElementById("skyPdfOverlay")?.classList.remove("sky-pdf-ui-hidden");
          _attachPortalPdfEnhancer();
          _applyPortalPdfZoom();
        }, 120);
        return r;
      };
      window.openFullscreenPdf.__proPdfWrapped = true;
    }

    if (typeof window.closeFullscreenPdf === "function" && !window.closeFullscreenPdf.__proPdfWrapped) {
      const origClosePdf = window.closeFullscreenPdf;
      window.closeFullscreenPdf = function() {
        PRO_STATE.portalPdf.barsHidden = false;
        PRO_STATE.portalPdf.zoom = 1.0;
        document.getElementById("skyPdfOverlay")?.classList.remove("sky-pdf-ui-hidden");
        try { window.AndroidBridge?.setPdfImmersive?.(false); } catch {}
        return origClosePdf.apply(this, arguments);
      };
      window.closeFullscreenPdf.__proPdfWrapped = true;
    }
  }

  // =========================================================================
  // 7. IN-APP 24H LINK SHORTENER GATE (AROLINKS + STRICT DEVICE LOCK)
  // =========================================================================
  window.skySyncShortenerStatus = async function() {
    if (typeof window.skyApi !== "function") return;
    const res = await window.skyApi(`/api/v1/sky/${_slug()}/shortener/status?user_id=${encodeURIComponent(_uid())}&device_id=${encodeURIComponent(_did())}`);
    if (res.ok) {
      PRO_STATE.shortenerCfg = res.data.config || PRO_STATE.shortenerCfg;
      PRO_STATE.shortenerPasses = res.data.passes || [];
    }
  };

  window.skyHasShortenerPass = function(itemType, itemId) {
    const now = Math.floor(Date.now() / 1000);
    const scope = `${itemType}:${itemId}`;
    const hit = (PRO_STATE.shortenerPasses || []).find(p =>
      Number(p.expires_ts || 0) > now && (p.pass_scope === "global" || p.pass_scope === scope)
    );
    if (!hit) return null;
    const rem = Math.max(0, Number(hit.expires_ts) - now);
    const hrs = Math.floor(rem / 3600), mins = Math.floor((rem % 3600) / 60);
    return { active: true, remaining_sec: rem, label: `${hrs}h ${mins}m left`, expires_at: hit.expires_at };
  };

  window.openSkyShortenerModal = async function(item) {
    ensureProVaultDom();
    if (!_uid()) {
      if (typeof window.openLoginFlow === "function") window.openLoginFlow();
      return _toast("24h Key generate karne ke liye pehle login karein.", "warning");
    }
    PRO_STATE.activeShortenerItem = item;
    PRO_STATE._lastShortUrl = "";
    document.getElementById("shModalItemTitle").textContent = item.item_title || "24h Free Access";
    document.getElementById("shValHrsTxt").textContent = String(PRO_STATE.shortenerCfg.validity_hours || 24);
    document.getElementById("shDeviceBadge").textContent = `🔒 Locked Device ID: ${_did().slice(0, 18)}...`;
    document.getElementById("shManualCodeInp").value = "";
    const gBtn = document.getElementById("shGuideBtn");
    if (gBtn) {
      const gu = PRO_STATE.shortenerCfg.guide_video_url || "";
      gBtn.href = gu || "#";
      gBtn.classList.toggle("hidden", !gu);
    }
    document.getElementById("shStepIntro").classList.remove("hidden");
    document.getElementById("shStepWeb").classList.add("hidden");
    document.getElementById("shInAppFrame").src = "";
    document.getElementById("skyShortenerModal").classList.add("show");
  };

  window.closeSkyShortenerModal = function() {
    document.getElementById("shInAppFrame").src = "";
    document.getElementById("skyShortenerModal")?.classList.remove("show");
  };

  window.skyGenerateShortenerLink = async function() {
    const it = PRO_STATE.activeShortenerItem;
    if (!it) return;
    const btn = document.getElementById("shGenBtn");
    if (btn) { btn.disabled = true; btn.textContent = "⏳ Generating Secure 24h Link..."; }
    try {
      const retUrl = `${window.location.origin}${window.location.pathname}?u=${encodeURIComponent(_slug())}`;
      const res = await window.skyApi(`/api/v1/sky/${_slug()}/shortener/generate`, "POST", {
        user_id: _uid(),
        device_id: _did(),
        item_type: it.item_type || "course",
        item_id: String(it.item_id || "global"),
        item_title: it.item_title || "24h Pass",
        api_origin: (window.SKY && window.SKY.apiBase) || "",
        return_url: retUrl
      });
      if (!res.ok || !res.data.short_url) {
        return _toast((res.data && res.data.message) || "Shortener link generate nahi hua.", "error");
      }
      PRO_STATE._lastShortUrl = res.data.short_url;

      if (window.AndroidBridge && typeof window.AndroidBridge.openInAppShortener === "function") {
        window.AndroidBridge.openInAppShortener(res.data.short_url);
        _toast("🔑 Complete steps inside app — auto-unlock ho jayega!", "info");
        return;
      }

      document.getElementById("shStepIntro").classList.add("hidden");
      document.getElementById("shStepWeb").classList.remove("hidden");
      document.getElementById("shInAppFrame").src = res.data.short_url;
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = "🔑 Generate 24h Key (In-App)"; }
    }
  };

  window.skyOpenShortenerFallbackTab = function() {
    if (PRO_STATE._lastShortUrl) window.open(PRO_STATE._lastShortUrl, "_blank");
  };

  window.skyCheckShortenerUnlockedNow = async function() {
    await window.skySyncShortenerStatus();
    const it = PRO_STATE.activeShortenerItem;
    if (it && window.skyHasShortenerPass(it.item_type || "course", String(it.item_id || ""))) {
      window.closeSkyShortenerModal();
      _toast("✅ 24h Access Key Active! Opening...", "success");
      if (window.SKY) {
        window.SKY.memCache.coursesLoaded = false;
        if (window.SKY.activeView === "courses" && typeof window.loadCoursesList === "function") window.loadCoursesList(true);
        else if (window.SKY.activeView === "tests" && typeof window.loadTestsList === "function") window.loadTestsList(window.SKY.testsCache.filterMode || "all", true);
      }
    } else {
      _toast("⏳ Verification abhi complete nahi hua — steps poore karke check karein.", "warning");
    }
  };

  window.skyVerifyManualShortenerCode = async function() {
    const code = (document.getElementById("shManualCodeInp")?.value || "").trim().toUpperCase();
    if (code.length < 4) return _toast("Sahi 6-Digit Key dalein.", "warning");
    const res = await window.skyApi(`/api/v1/sky/${_slug()}/shortener/verify-code`, "POST", {
      user_id: _uid(), device_id: _did(), code
    });
    if (res.ok) {
      await window.skySyncShortenerStatus();
      window.closeSkyShortenerModal();
      _toast(res.data.message || "✅ 24h Pass Unlocked!", "success");
      if (window.SKY && window.SKY.activeView === "courses" && typeof window.loadCoursesList === "function") window.loadCoursesList(true);
      else if (window.SKY && window.SKY.activeView === "tests" && typeof window.loadTestsList === "function") window.loadTestsList(window.SKY.testsCache.filterMode || "all", true);
    } else {
      _toast((res.data && res.data.message) || "Invalid Key", "error");
    }
  };

  window.addEventListener("message", (ev) => {
    if (ev && ev.data && ev.data.type === "RWA_SHORTENER_OK") {
      window.skyCheckShortenerUnlockedNow();
    }
  });

  // Boot Sync
  ensureProVaultDom();
  _installPortalProgressAndPdfHooks();
  setTimeout(_installPortalProgressAndPdfHooks, 1500);
  window.skySyncShortenerStatus();
  window.startSkyLiveRadarPing();
  if (new URLSearchParams(window.location.search).get("shortener_ok") === "1") {
    _toast("✅ 24h Shortener Key Activated!", "success");
    try { history.replaceState({}, "", window.location.pathname + `?u=${encodeURIComponent(_slug())}`); } catch {}
  }
})();
