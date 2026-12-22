// =========================================================================
// RAJ PROJECT — MASTER ADMIN PRO MODULES | sky-admin-pro.js
// 1. ☁️ Google Drive Multi-Pool Manager (OAuth2 + Service Account + Guards)
// 2. 📡 Live Online Users Radar + Full Activity Logs + Force Logout
// 3. 🔑 24h Link Shortener (AroLinks + Multi-API Pool + Anti-Bypass Stats)
// =========================================================================

(function initAdminProModules() {
  const PRO_ADM = {
    driveAccounts: [],
    driveGuards: { max_user_mb: 100, daily_upload_limit: 60, max_image_kb: 650, auto_switch_gb: 13.8 },
    shortenerCfg: {
      enabled: false, pass_mode: "per_item", validity_hours: 24,
      min_bypass_sec: 18, demo_free_count: 1, strict_device_lock: true,
      guide_video_url: "", providers: []
    },
    radarTimer: null,
    radarAutoOn: false
  };
  window.PRO_ADM = PRO_ADM;

  function _esc(s) {
    return typeof esc === "function"
      ? esc(s)
      : String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  // =========================================================================
  // ROUTER HOOK CALLED FROM sky-admin.html reloadActiveTab()
  // =========================================================================
  window.admProLoadTab = async function(tabName) {
    if (tabName !== "live_radar" && PRO_ADM.radarTimer) {
      clearInterval(PRO_ADM.radarTimer);
      PRO_ADM.radarTimer = null;
      PRO_ADM.radarAutoOn = false;
    }
    if (tabName === "drive_vault") await window.admLoadDrivePool();
    else if (tabName === "live_radar") await window.admLoadLiveRadar();
    else if (tabName === "shortener") await window.admLoadShortenerConfig();
  };

  window.admProRefreshHubBadges = async function() {
    if (typeof api !== "function" || typeof ADM === "undefined" || !ADM.key) return;
    try {
      const [dRes, rRes, sRes] = await Promise.all([
        api(`/api/v1/admin/sky/${ADM.slug}/drive-pool`),
        api(`/api/v1/admin/sky/${ADM.slug}/live-radar`),
        api(`/api/v1/admin/sky/${ADM.slug}/shortener-config`)
      ]);
      const bd = document.getElementById("fldBadgeDrive");
      const br = document.getElementById("fldBadgeRadar");
      const bs = document.getElementById("fldBadgeShortener");
      if (bd && dRes.ok) bd.textContent = `${(dRes.data.accounts || []).length} Drives`;
      if (br && rRes.ok) br.textContent = `🟢 ${rRes.data.online_count || 0} Online`;
      if (bs && sRes.ok) bs.textContent = `${(sRes.data.stats && sRes.data.stats.active_passes) || 0} Active`;
    } catch {}
  };

  // =========================================================================
  // 1. ☁️ GOOGLE DRIVE MULTI-POOL & STORAGE GUARDS
  // =========================================================================
  window.admLoadDrivePool = async function() {
    const res = await api(`/api/v1/admin/sky/${ADM.slug}/drive-pool`);
    if (!res.ok) return toast((res.data && res.data.message) || "Drive Pool load fail hua.", "error");
    PRO_ADM.driveAccounts = res.data.accounts || [];
    PRO_ADM.driveGuards = res.data.guards || PRO_ADM.driveGuards;

    const g = PRO_ADM.driveGuards;
    const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
    setV("drvMaxUserMb", g.max_user_mb ?? 100);
    setV("drvDailyLim", g.daily_upload_limit ?? 60);
    setV("drvMaxImgKb", g.max_image_kb ?? 650);
    setV("drvAutoSwGb", g.auto_switch_gb ?? 13.8);

    const bd = document.getElementById("fldBadgeDrive");
    if (bd) bd.textContent = `${PRO_ADM.driveAccounts.length} Drives`;

    const box = document.getElementById("drivePoolListBox");
    if (!box) return;
    box.innerHTML = PRO_ADM.driveAccounts.length ? PRO_ADM.driveAccounts.map((a, i) => {
      const pct = a.limit_gb > 0 ? Math.min(100, Math.round((a.used_gb / a.limit_gb) * 100)) : 0;
      const barCol = pct >= 85 ? "bg-rose-500" : (pct >= 65 ? "bg-amber-500" : "bg-emerald-500");
      return `
        <div class="app-card p-3.5 space-y-2.5 ${a.enabled ? "" : "opacity-55"}">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="font-black text-sm text-sky-300">☁️ #${i + 1} ${_esc(a.label)}</span>
                <span class="px-2 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/40 text-indigo-200 text-[9.5px] font-black uppercase">${_esc(a.auth_type)}</span>
                <span class="px-2 py-0.5 rounded-full text-[9.5px] font-black ${a.enabled ? "bg-emerald-500/20 text-emerald-300" : "bg-slate-700 text-slate-300"}">${a.enabled ? "ACTIVE" : "PAUSED"}</span>
              </div>
              <div class="text-[11px] text-slate-400 font-semibold truncate mt-0.5">${_esc(a.email || "Connected")}</div>
            </div>
            <div class="flex gap-1.5 shrink-0">
              <button onclick="admToggleDriveAcc('${_esc(a.id)}')" class="btn btn-amber py-1 px-2.5 text-[10px]">${a.enabled ? "Pause" : "Enable"}</button>
              <button onclick="admDelDriveAcc('${_esc(a.id)}')" class="btn btn-red py-1 px-2.5 text-[10px]">🗑</button>
            </div>
          </div>
          <div class="space-y-1">
            <div class="flex justify-between text-[10.5px] font-bold">
              <span class="text-slate-300">Used: <b>${a.used_gb} GB</b> / ${a.limit_gb} GB</span>
              <span class="text-emerald-400">Free: ${a.free_gb} GB (${pct}%)</span>
            </div>
            <div class="w-full h-2 bg-slate-800 rounded-full overflow-hidden"><div class="h-full ${barCol}" style="width:${Math.max(2, pct)}%"></div></div>
          </div>
        </div>`;
    }).join("") : `<div class="col-span-full list-row text-center text-xs text-slate-400 py-5">Abhi koi Google Drive account add nahi hai. Upar OAuth2 / Service Account JSON paste ya upload karke connect karein.</div>`;
  };

  window.admPickDriveJsonFile = function(inp) {
    const f = inp && inp.files && inp.files[0];
    if (!f) return;
    const fr = new FileReader();
    fr.onload = () => {
      const ta = document.getElementById("drvJsonText");
      if (ta) ta.value = String(fr.result || "");
      toast("📄 JSON file loaded — ab Connect Drive dabayein!", "info");
    };
    fr.readAsText(f);
  };

  window.admAddDriveAccount = async function(btn) {
    const label = (document.getElementById("drvLabel")?.value || "").trim() || "Google Drive";
    const auth_type = document.getElementById("drvAuthType")?.value || "oauth";
    const json_text = (document.getElementById("drvJsonText")?.value || "").trim();
    const refresh_token = (document.getElementById("drvRefreshTok")?.value || "").trim();
    const root_folder_id = (document.getElementById("drvRootFolder")?.value || "").trim();
    if (!json_text) return toast("Google API JSON paste ya upload karein.", "warning");
    if (btn) { btn.disabled = true; btn.textContent = "⏳ Verifying Drive Auth..."; }
    try {
      const res = await api(`/api/v1/admin/sky/${ADM.slug}/drive-pool`, "POST", {
        label, auth_type, json_text, refresh_token, root_folder_id
      });
      if (res.ok) {
        document.getElementById("drvLabel").value = "";
        document.getElementById("drvJsonText").value = "";
        document.getElementById("drvRefreshTok").value = "";
        toast(`✅ Drive Connected (${(res.data.account && res.data.account.email) || "OK"})!`, "success");
        await window.admLoadDrivePool();
      } else {
        toast((res.data && res.data.message) || "Drive connect fail hua.", "error");
      }
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = "➕ Connect Google Drive"; }
    }
  };

  window.admToggleDriveAcc = async function(id) {
    const res = await api(`/api/v1/admin/sky/${ADM.slug}/drive-pool`, "POST", { action: "toggle", id });
    if (res.ok) { toast("Updated!", "success"); window.admLoadDrivePool(); }
  };

  window.admDelDriveAcc = async function(id) {
    if (!confirm("Is Google Drive account ko pool se remove karein?")) return;
    await api(`/api/v1/admin/sky/${ADM.slug}/drive-pool?id=${encodeURIComponent(id)}`, "DELETE");
    toast("🗑 Drive removed.", "info");
    window.admLoadDrivePool();
  };

  window.admSaveDriveGuards = async function() {
    const res = await api(`/api/v1/admin/sky/${ADM.slug}/drive-pool`, "POST", {
      action: "save_guards",
      max_user_mb: Number(document.getElementById("drvMaxUserMb")?.value || 100),
      daily_upload_limit: Number(document.getElementById("drvDailyLim")?.value || 60),
      max_image_kb: Number(document.getElementById("drvMaxImgKb")?.value || 650),
      auto_switch_gb: Number(document.getElementById("drvAutoSwGb")?.value || 13.8)
    });
    if (res.ok) toast("🛡️ Storage & Spam Guards Saved!", "success");
  };

  window.admTestDriveUpload = async function(btn) {
    const out = document.getElementById("drvTestResultBox");
    if (btn) { btn.disabled = true; btn.textContent = "⏳ Testing Upload..."; }
    if (out) { out.classList.remove("hidden"); out.textContent = "🔄 Testing Drive upload + public link + quota sync..."; }
    try {
      const res = await api(`/api/v1/admin/sky/${ADM.slug}/drive-pool/test`, "POST", {});
      if (out) out.textContent = (res.data && res.data.message) || (res.ok ? "✅ Test Passed!" : "❌ Test Failed");
      toast((res.data && res.data.message) || (res.ok ? "✅ Drive OK!" : "❌ Failed"), res.ok ? "success" : "error");
      if (res.ok) await window.admLoadDrivePool();
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = "🧪 Test Drive Upload & Quota"; }
    }
  };

  // =========================================================================
  // 2. 📡 LIVE ONLINE USERS RADAR & COMPLETE ACTIVITY TIMELINE
  // =========================================================================
  window.admLoadLiveRadar = async function() {
    const uidF = (document.getElementById("radarUidFilter")?.value || "").trim();
    const etF = document.getElementById("radarEventFilter")?.value || "all";
    const qs = `?user_id=${encodeURIComponent(uidF)}&event_type=${encodeURIComponent(etF)}`;
    const res = await api(`/api/v1/admin/sky/${ADM.slug}/live-radar${qs}`);
    if (!res.ok) return;

    const online = res.data.online_users || [];
    const logs = res.data.activity_logs || [];
    const cntEl = document.getElementById("radarOnlineCount");
    const bEl = document.getElementById("fldBadgeRadar");
    if (cntEl) cntEl.textContent = String(online.length);
    if (bEl) bEl.textContent = `🟢 ${online.length} Online`;

    const onBox = document.getElementById("radarOnlineListBox");
    if (onBox) {
      onBox.innerHTML = online.length ? online.map(u => `
        <div class="app-card p-3.5 space-y-2 border-l-4 border-l-emerald-500 text-xs">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <div class="font-black text-white text-sm truncate cursor-pointer underline" onclick="openUserProfileModal('${_esc(u.user_id)}')">🟢 ${_esc(u.user_name || "Student")}</div>
              <div class="text-[10.5px] text-slate-400 truncate">ID: ${_esc(u.user_id)} • 📱 ${_esc(u.phone || "--")}</div>
            </div>
            <button onclick="admForceLogoutLive('${_esc(u.user_id)}')" class="btn btn-red py-1 px-2 text-[10px] shrink-0">🚪 Logout</button>
          </div>
          <div class="p-2 rounded-xl bg-sky-950/70 border border-sky-700/50 text-sky-200 font-bold">
            ⚡ ${_esc(u.current_action || "Active")} ${u.current_item ? `<span class="text-amber-300">(${_esc(u.current_item)})</span>` : ""}
          </div>
          <div class="flex justify-between text-[10px] text-slate-400 font-mono">
            <span>💻 ${_esc((u.device_id || "--").slice(0, 14))}</span>
            <span>🌐 ${_esc(u.ip || "--")} • ${_esc(u.last_ping_at || "")}</span>
          </div>
        </div>`).join("") : `<div class="col-span-full list-row text-center text-xs text-slate-400 py-5">Abhi koi student active live nahi hai.</div>`;
    }

    const logBox = document.getElementById("radarLogsListBox");
    if (logBox) {
      const icoMap = {
        login: "🔐", course_open: "📚", class_watch: "🎬", screenshot_save: "📸",
        test_start: "📝", test_submit: "🏆", shortener_unlock: "🔑"
      };
      logBox.innerHTML = logs.length ? logs.map(lg => `
        <div class="list-row flex flex-wrap items-center justify-between gap-2 text-xs">
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-1.5 flex-wrap">
              <span>${icoMap[lg.event_type] || "⚡"}</span>
              <b class="text-white cursor-pointer underline" onclick="openUserProfileModal('${_esc(lg.user_id)}')">${_esc(lg.user_name || lg.user_id)}</b>
              <span class="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 text-[9.5px] font-black uppercase">${_esc(lg.event_type)}</span>
            </div>
            <div class="text-sky-300 font-bold mt-0.5">${_esc(lg.title)}</div>
            ${lg.detail ? `<div class="text-[10.5px] text-slate-400">${_esc(lg.detail)}</div>` : ""}
          </div>
          <div class="text-right text-[10px] text-slate-400 shrink-0">
            <div>🕒 ${_esc(lg.created_at)}</div>
            ${lg.device_id ? `<div class="font-mono">💻 ${_esc(lg.device_id.slice(0, 12))}</div>` : ""}
          </div>
        </div>`).join("") : `<div class="list-row text-center text-xs text-slate-400 py-5">Is filter mein koi activity log nahi hai.</div>`;
    }
  };

  window.admToggleRadarAuto = function(btn) {
    PRO_ADM.radarAutoOn = !PRO_ADM.radarAutoOn;
    if (PRO_ADM.radarTimer) { clearInterval(PRO_ADM.radarTimer); PRO_ADM.radarTimer = null; }
    if (PRO_ADM.radarAutoOn) {
      PRO_ADM.radarTimer = setInterval(() => { if (ADM.tab === "live_radar") window.admLoadLiveRadar(); }, 15000);
      if (btn) { btn.textContent = "🟢 Auto 15s: ON"; btn.className = "btn btn-green py-1.5 px-3 text-xs"; }
    } else {
      if (btn) { btn.textContent = "⚪ Auto 15s: OFF"; btn.className = "btn btn-slate py-1.5 px-3 text-xs"; }
    }
  };

  window.admForceLogoutLive = async function(uid) {
    if (!confirm(`User ${uid} ko turant live logout kar dein?`)) return;
    const res = await api(`/api/v1/admin/sky/${ADM.slug}/live-force-logout`, "POST", { user_id: uid });
    if (res.ok) { toast("🚪 Force logout command sent!", "success"); window.admLoadLiveRadar(); }
  };

  // =========================================================================
  // 3. 🔑 24H LINK SHORTENER & ANTI-BYPASS CONTROL
  // =========================================================================
  window.admLoadShortenerConfig = async function() {
    const res = await api(`/api/v1/admin/sky/${ADM.slug}/shortener-config`);
    if (!res.ok) return toast("Shortener config load fail hua.", "error");
    const c = res.data.config || PRO_ADM.shortenerCfg;
    const st = res.data.stats || {};
    PRO_ADM.shortenerCfg = c;

    const setC = (id, v) => { const el = document.getElementById(id); if (el) el.checked = Boolean(v); };
    const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = v ?? ""; };
    setC("shCfgEn", c.enabled);
    setV("shCfgPassMode", c.pass_mode || "per_item");
    setV("shCfgValHrs", c.validity_hours || 24);
    setV("shCfgMinSec", c.min_bypass_sec || 18);
    setV("shCfgDemoCnt", c.demo_free_count ?? 1);
    setC("shCfgDevLock", c.strict_device_lock !== false);
    setV("shCfgGuideUrl", c.guide_video_url || "");

    const s1 = document.getElementById("shStatActive");
    const s2 = document.getElementById("shStatToday");
    const s3 = document.getElementById("shStatBypass");
    const fb = document.getElementById("fldBadgeShortener");
    if (s1) s1.textContent = st.active_passes || 0;
    if (s2) s2.textContent = st.today_unlocks || 0;
    if (s3) s3.textContent = st.today_bypasses || 0;
    if (fb) fb.textContent = `${st.active_passes || 0} Active`;

    _renderShortenerProviders();
  };

  function _renderShortenerProviders() {
    const list = PRO_ADM.shortenerCfg.providers || [];
    const box = document.getElementById("shProvidersListBox");
    if (!box) return;
    box.innerHTML = list.length ? list.map((p, i) => `
      <div class="app-card p-3 flex flex-wrap items-center justify-between gap-2 text-xs ${p.enabled === false ? "opacity-55" : ""}">
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-1.5">
            <b class="text-sky-300">🔗 ${_esc(p.name)}</b>
            <span class="px-2 py-0.5 rounded-full text-[9px] font-black ${p.enabled !== false ? "bg-emerald-500/20 text-emerald-300" : "bg-slate-700 text-slate-300"}">${p.enabled !== false ? "ACTIVE" : "OFF"}</span>
          </div>
          <div class="text-[10px] font-mono text-slate-400 truncate mt-0.5">${_esc(p.api_url_tpl)}</div>
        </div>
        <div class="flex gap-1.5 shrink-0">
          <button onclick="admTestShortenerProv(${i})" class="btn btn-green py-1 px-2.5 text-[10px]">🧪 Test</button>
          <button onclick="admToggleShortenerProv(${i})" class="btn btn-amber py-1 px-2.5 text-[10px]">${p.enabled !== false ? "OFF" : "ON"}</button>
          <button onclick="admDelShortenerProv(${i})" class="btn btn-red py-1 px-2.5 text-[10px]">🗑</button>
        </div>
      </div>`).join("") : `<div class="list-row text-center text-xs text-slate-400 py-4">Abhi koi Shortener API add nahi hai. Niche AroLinks preset select karke API Key dalein.</div>`;
  }

  window.admApplyShortenerPreset = function(name, tpl) {
    document.getElementById("shProvName").value = name;
    document.getElementById("shProvTpl").value = tpl;
    document.getElementById("shProvKey").focus();
  };

  window.admAddShortenerProvider = async function() {
    const name = (document.getElementById("shProvName")?.value || "").trim() || "Shortener";
    const api_url_tpl = (document.getElementById("shProvTpl")?.value || "").trim();
    const api_key = (document.getElementById("shProvKey")?.value || "").trim();
    if (!api_url_tpl || !api_key) return toast("API URL Template aur API Key dono dalein.", "warning");
    const provs = [...(PRO_ADM.shortenerCfg.providers || [])];
    provs.push({ id: "shp_" + Date.now(), name, api_url_tpl, api_key, enabled: true, order: provs.length + 1 });
    PRO_ADM.shortenerCfg.providers = provs;
    document.getElementById("shProvKey").value = "";
    await window.admSaveShortenerConfig();
    _renderShortenerProviders();
  };

  window.admToggleShortenerProv = async function(idx) {
    const provs = [...(PRO_ADM.shortenerCfg.providers || [])];
    if (!provs[idx]) return;
    provs[idx].enabled = provs[idx].enabled === false;
    PRO_ADM.shortenerCfg.providers = provs;
    await window.admSaveShortenerConfig();
    _renderShortenerProviders();
  };

  window.admDelShortenerProv = async function(idx) {
    if (!confirm("Is shortener provider ko delete karein?")) return;
    const provs = [...(PRO_ADM.shortenerCfg.providers || [])];
    provs.splice(idx, 1);
    PRO_ADM.shortenerCfg.providers = provs;
    await window.admSaveShortenerConfig();
    _renderShortenerProviders();
  };

  window.admTestShortenerProv = async function(idx) {
    const prov = (PRO_ADM.shortenerCfg.providers || [])[idx];
    if (!prov) return;
    toast(`🧪 Testing ${prov.name}...`, "info");
    const res = await api(`/api/v1/admin/sky/${ADM.slug}/shortener-config`, "POST", { action: "test_provider", provider: prov });
    toast((res.data && res.data.message) || (res.ok ? "✅ Working!" : "❌ Failed"), res.ok ? "success" : "error");
  };

  window.admSaveShortenerConfig = async function() {
    const payload = {
      enabled: Boolean(document.getElementById("shCfgEn")?.checked),
      pass_mode: document.getElementById("shCfgPassMode")?.value || "per_item",
      validity_hours: Number(document.getElementById("shCfgValHrs")?.value || 24),
      min_bypass_sec: Number(document.getElementById("shCfgMinSec")?.value || 18),
      demo_free_count: Number(document.getElementById("shCfgDemoCnt")?.value || 1),
      strict_device_lock: Boolean(document.getElementById("shCfgDevLock")?.checked),
      guide_video_url: (document.getElementById("shCfgGuideUrl")?.value || "").trim(),
      providers: PRO_ADM.shortenerCfg.providers || []
    };
    const res = await api(`/api/v1/admin/sky/${ADM.slug}/shortener-config`, "POST", payload);
    if (res.ok) {
      PRO_ADM.shortenerCfg = res.data.config;
      toast("🔑 24h Shortener Settings Saved!", "success");
    } else toast("Save failed", "error");
  };

  // Auto-sync live badges once admin unlocks
  setTimeout(() => { if (typeof ADM !== "undefined" && ADM.key) window.admProRefreshHubBadges(); }, 2500);
})();
