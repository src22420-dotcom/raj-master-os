// =========================================================================
// RAJ PROJECT — MASTER CONTROL OS | FILE 12/22: assets/raj-core.js
// Core API Client, Auth/MFA Session Manager, Auto-Discovery Sidebar,
// Module Plugin Router, Master Global & Settings Search (Ctrl+K),
// Universal Modal + Double-Confirm Engine & Dynamic Custom Module Builder
// =========================================================================

window.RajOS = (function () {
    const state = {
        apiBase: (localStorage.getItem("raj_os_api_base") || "").replace(/\/+$/, ""),
        token: sessionStorage.getItem("raj_os_jwt") || "",
        masterKey: sessionStorage.getItem("raj_os_master_key") || "",
        authTab: "master",
        admin: JSON.parse(sessionStorage.getItem("raj_os_admin") || "null"),
        modules: [],
        coachings: [],
        activeCoaching: localStorage.getItem("raj_os_active_coaching") || "",
        activeModule: "global_dashboard",
        activeModuleOpts: {},
        handlers: {},       // moduleId -> async (container, opts) => void
        searchTimer: null,
        pollTimer: null
    };

    // =====================================================================
    // UTILITIES: HTML ESCAPE, TOASTS, CLIPBOARD, BADGES & DOWNLOADS
    // =====================================================================
    function esc(s) {
        return String(s ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function toast(msg, type = "info") {
        const box = document.getElementById("rajToastBox");
        if (!box) return;
        const clsMap = {
            success: "bg-emerald-600",
            error: "bg-rose-600",
            warning: "bg-amber-600",
            info: "bg-blue-600"
        };
        const el = document.createElement("div");
        el.className = `${clsMap[type] || clsMap.info} text-white font-extrabold text-xs px-4 py-3 rounded-2xl shadow-xl pointer-events-auto`;
        el.textContent = msg;
        box.appendChild(el);
        setTimeout(() => el.remove(), 3800);
    }

    function copy(text, label = "Copied!") {
        if (!navigator.clipboard) {
            toast("Clipboard unavailable", "warning");
            return;
        }
        navigator.clipboard.writeText(String(text ?? ""))
            .then(() => toast(`📋 ${label}`, "info"))
            .catch(() => toast("Copy failed", "error"));
    }

    function statusPill(status) {
        const st = String(status || "UNKNOWN").toUpperCase();
        const map = {
            LIVE: "bg-emerald-100 text-emerald-800",
            HEALTHY: "bg-emerald-100 text-emerald-800",
            ACTIVE: "bg-emerald-100 text-emerald-800",
            ONLINE: "bg-emerald-600 text-white",
            READY: "bg-emerald-100 text-emerald-800",
            COMPLETED: "bg-emerald-100 text-emerald-800",
            APPROVED: "bg-emerald-100 text-emerald-800",
            SUCCESS: "bg-emerald-100 text-emerald-800",
            OPERATIONAL: "bg-emerald-100 text-emerald-800",
            NORMAL: "bg-emerald-100 text-emerald-800",

            WARNING: "bg-amber-100 text-amber-900",
            ECO: "bg-amber-100 text-amber-900",
            MAINTENANCE: "bg-amber-500 text-white",
            PAUSED: "bg-amber-100 text-amber-800",
            PENDING: "bg-amber-100 text-amber-800",
            DEGRADED: "bg-amber-100 text-amber-900",
            REDIRECT: "bg-indigo-100 text-indigo-800",
            RATE_LIMITED: "bg-amber-500 text-white",

            DOWN: "bg-rose-600 text-white",
            DISABLED: "bg-rose-100 text-rose-800",
            BLOCKED: "bg-rose-600 text-white",
            LOCKED: "bg-rose-600 text-white",
            FAILED: "bg-rose-100 text-rose-800",
            ERROR: "bg-rose-100 text-rose-800",
            REVOKED: "bg-rose-100 text-rose-800",
            REJECTED: "bg-rose-100 text-rose-800",
            CRITICAL: "bg-rose-600 text-white",
            OFFLINE: "bg-slate-200 text-slate-700"
        };
        const cls = map[st] || "bg-sky-100 text-sky-900";
        return `<span class="pill ${cls}">${esc(st)}</span>`;
    }

    function fmtJson(obj) {
        try { return JSON.stringify(obj, null, 2); }
        catch { return String(obj); }
    }

    // =====================================================================
    // AUTHENTICATED API CLIENT & BLOB DOWNLOADER
    // =====================================================================
    function buildAuthHeaders(extra = {}) {
        const hdrs = { ...extra };
        if (state.token) hdrs["Authorization"] = `Bearer ${state.token}`;
        if (state.masterKey) hdrs["X-Raj-Admin-Key"] = state.masterKey;
        return hdrs;
    }

    async function api(path, method = "GET", body = null, extraHeaders = {}) {
        const base = (state.apiBase || "").replace(/\/+$/, "");
        if (!base) {
            return { ok: false, status: 0, data: { message: "Backend URL not configured" } };
        }
        const opts = {
            method: method.toUpperCase(),
            headers: buildAuthHeaders(extraHeaders)
        };
        if (body !== null && opts.method !== "GET" && opts.method !== "HEAD") {
            opts.headers["Content-Type"] = "application/json";
            opts.body = JSON.stringify(body);
        }

        try {
            const res = await fetch(`${base}${path}`, opts);
            const ct = (res.headers.get("Content-Type") || "").toLowerCase();
            let data = {};
            if (ct.includes("application/json")) {
                data = await res.json().catch(() => ({}));
            } else {
                const txt = await res.text().catch(() => "");
                data = { raw: txt };
            }

            // Update bandwidth pill dynamically from response header
            const bwMode = res.headers.get("X-Raj-Bandwidth-Mode");
            if (bwMode) updateBwPillModeOnly(bwMode);

            if (res.status === 401 && !path.includes("/auth/login")) {
                toast("Session expired — please unlock again.", "warning");
                logout(false);
                return { ok: false, status: 401, data };
            }
            return { ok: res.ok, status: res.status, data };
        } catch (err) {
            return { ok: false, status: 0, data: { message: `Network error: ${err.message || err}` } };
        }
    }

    async function downloadFile(path, fallbackFilename = "download.bin") {
        const base = (state.apiBase || "").replace(/\/+$/, "");
        if (!base) return toast("Backend URL missing", "error");
        toast("⏳ Preparing download...", "info");
        try {
            const res = await fetch(`${base}${path}`, {
                method: "GET",
                headers: buildAuthHeaders()
            });
            if (!res.ok) {
                const errData = await res.json().catch(() => ({}));
                return toast(errData.message || `Download failed (${res.status})`, "error");
            }
            const disp = res.headers.get("Content-Disposition") || "";
            const m = disp.match(/filename="?([^"]+)"?/i);
            const fname = m ? m[1] : fallbackFilename;
            const blob = await res.blob();
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = fname;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(a.href), 30000);
            toast(`⬇️ Downloaded: ${fname}`, "success");
        } catch (e) {
            toast(`Download error: ${e.message}`, "error");
        }
    }

    function updateBwPill(bw) {
        const el = document.getElementById("topBwPill");
        if (!el || !bw) return;
        const map = {
            NORMAL: "bg-emerald-100 text-emerald-800",
            ECO: "bg-amber-500 text-white",
            LOCKED: "bg-rose-600 text-white animate-pulse"
        };
        el.className = `pill cursor-pointer ${map[bw.mode] || "bg-sky-100 text-sky-900"}`;
        el.textContent = `📊 BW: ${bw.gb_used ?? 0}/${bw.cap_gb ?? 4.5} GB`;
    }

    function updateBwPillModeOnly(mode) {
        const el = document.getElementById("topBwPill");
        if (!el || el.textContent.includes("/")) return;
        el.textContent = `📊 BW: ${mode}`;
    }

    // =====================================================================
    // AUTHENTICATION FLOW (MASTER KEY & MULTI-ADMIN + MFA)
    // =====================================================================
    function switchAuthTab(tab) {
        state.authTab = tab;
        const mTab = document.getElementById("authTabMaster");
        const uTab = document.getElementById("authTabMulti");
        const mForm = document.getElementById("authFormMaster");
        const uForm = document.getElementById("authFormMulti");

        if (tab === "master") {
            mTab.className = "py-2 rounded-xl text-xs font-black bg-blue-600 text-white border-0 cursor-pointer";
            uTab.className = "py-2 rounded-xl text-xs font-black text-slate-700 bg-transparent border-0 cursor-pointer";
            mForm.classList.remove("hidden");
            uForm.classList.add("hidden");
        } else {
            uTab.className = "py-2 rounded-xl text-xs font-black bg-blue-600 text-white border-0 cursor-pointer";
            mTab.className = "py-2 rounded-xl text-xs font-black text-slate-700 bg-transparent border-0 cursor-pointer";
            uForm.classList.remove("hidden");
            mForm.classList.add("hidden");
        }
    }

    async function login() {
        const urlEl = document.getElementById("loginApiBase");
        const errEl = document.getElementById("loginErrorBox");
        const btn = document.getElementById("btnUnlockOs");
        const base = (urlEl.value || "").trim().replace(/\/+$/, "");

        if (!base || !/^https?:\/\//i.test(base)) {
            errEl.textContent = "Valid Backend URL dalein (https://...)";
            errEl.classList.remove("hidden");
            return;
        }

        const payload = { mfa_code: (document.getElementById("loginMfaCode").value || "").trim() };
        let tempMaster = "";
        if (state.authTab === "master") {
            tempMaster = (document.getElementById("loginMasterKey").value || "").trim();
            if (!tempMaster) {
                errEl.textContent = "ADMIN_MASTER_KEY dalein.";
                errEl.classList.remove("hidden");
                return;
            }
            payload.master_key = tempMaster;
        } else {
            payload.username = (document.getElementById("loginUsername").value || "").trim();
            payload.password = (document.getElementById("loginPassword").value || "").trim();
            if (!payload.username || !payload.password) {
                errEl.textContent = "Username aur Password dono dalein.";
                errEl.classList.remove("hidden");
                return;
            }
        }

        errEl.classList.add("hidden");
        btn.disabled = true;
        btn.textContent = "🔄 Verifying & Connecting...";
        state.apiBase = base;

        const r = await api("/api/v1/admin/auth/login", "POST", payload);
        btn.disabled = false;
        btn.textContent = "🔓 Unlock Raj Master OS";

        if (!r.ok || r.data.status !== "success") {
            errEl.textContent = r.data.message || "Authentication failed. URL aur Key check karein.";
            errEl.classList.remove("hidden");
            return;
        }

        state.token = r.data.token || "";
        state.masterKey = tempMaster;
        state.admin = r.data.admin || { username: "raj_super", role: "super_admin" };
        state.modules = r.data.modules || [];

        localStorage.setItem("raj_os_api_base", state.apiBase);
        sessionStorage.setItem("raj_os_jwt", state.token);
        if (state.masterKey) sessionStorage.setItem("raj_os_master_key", state.masterKey);
        else sessionStorage.removeItem("raj_os_master_key");
        sessionStorage.setItem("raj_os_admin", JSON.stringify(state.admin));

        await enterMasterShell();
        toast("🔓 Raj Master Control OS Unlocked!", "success");
    }

    function logout(showMsg = true) {
        if (state.pollTimer) { clearInterval(state.pollTimer); state.pollTimer = null; }
        state.token = "";
        state.masterKey = "";
        state.admin = null;
        sessionStorage.removeItem("raj_os_jwt");
        sessionStorage.removeItem("raj_os_master_key");
        sessionStorage.removeItem("raj_os_admin");
        document.getElementById("rajAppShell")?.classList.add("hidden");
        document.getElementById("rajLockScreen")?.classList.remove("hidden");
        if (showMsg) toast("🔒 Locked Raj Master OS", "info");
    }

    async function enterMasterShell() {
        document.getElementById("rajLockScreen")?.classList.add("hidden");
        document.getElementById("rajAppShell")?.classList.remove("hidden");

        const admPill = document.getElementById("topAdminPill");
        if (admPill && state.admin) {
            admPill.textContent = `👤 ${state.admin.username} (${state.admin.role})`;
        }

        await loadRegistryAndCoachings();
        openModule(state.activeModule || "global_dashboard");

        if (state.pollTimer) clearInterval(state.pollTimer);
        state.pollTimer = setInterval(async () => {
            if (state.activeModule === "global_dashboard") {
                await openModule("global_dashboard", { silent: true });
            }
        }, 30000);
    }

    // =====================================================================
    // AUTO-DISCOVERY SIDEBAR & COACHING CONTEXT SELECTOR
    // =====================================================================
    async function loadRegistryAndCoachings() {
        const [regRes, cRes] = await Promise.all([
            api("/api/v1/system/registry"),
            api("/api/v1/admin/coachings")
        ]);

        if (regRes.ok && Array.isArray(regRes.data.modules)) {
            state.modules = regRes.data.modules;
            const meta = document.getElementById("topStatusMeta");
            if (meta) {
                meta.textContent = `v${regRes.data.app_version || "1.0"} • ${(regRes.data.environment || "prod").toUpperCase()} • ${state.modules.length} Modules`;
            }
        }
        if (cRes.ok && Array.isArray(cRes.data.coachings)) {
            state.coachings = cRes.data.coachings;
            renderCoachingDropdown();
        }
        renderSidebar();
    }

    function renderCoachingDropdown() {
        const sel = document.getElementById("globalCoachingSelect");
        if (!sel) return;
        let html = `<option value="">🌐 All Coachings (Global)</option>`;
        state.coachings.forEach(c => {
            const selected = state.activeCoaching === c.slug ? "selected" : "";
            const stDot = c.status === "LIVE" ? "🟢" : (c.status === "MAINTENANCE" ? "🟡" : "🔴");
            html += `<option value="${esc(c.slug)}" ${selected}>${stDot} ${esc(c.name)} (${esc(c.slug)})</option>`;
        });
        sel.innerHTML = html;
    }

    function setActiveCoaching(slug) {
        state.activeCoaching = String(slug || "").trim();
        localStorage.setItem("raj_os_active_coaching", state.activeCoaching);
        toast(state.activeCoaching ? `🏫 Scope: ${state.activeCoaching}` : "🌐 Scope: Global (All Coachings)", "info");
        refreshCurrent();
    }

    function renderSidebar(filterText = "") {
        const nav = document.getElementById("rajSidebarNav");
        if (!nav) return;
        const q = String(filterText || "").toLowerCase().trim();

        const groups = {};
        const groupOrder = [
            "Overview", "Core", "Infrastructure", "Archiver", "Content",
            "Users", "Frontend", "Business", "Academic", "Engagement",
            "Operations", "System", "Custom", "Security"
        ];

        state.modules.forEach(m => {
            if (q && !(`${m.name} ${m.group} ${m.id}`.toLowerCase().includes(q))) return;
            const gName = m.group || "Custom";
            if (!groups[gName]) groups[gName] = [];
            groups[gName].push(m);
        });

        const sortedGroups = Object.keys(groups).sort((a, b) => {
            const ia = groupOrder.indexOf(a);
            const ib = groupOrder.indexOf(b);
            return (ia === -1 ? 90 : ia) - (ib === -1 ? 90 : ib);
        });

        if (!sortedGroups.length) {
            nav.innerHTML = `<div class="text-[11px] font-bold text-slate-500 p-2">No matching modules.</div>`;
            return;
        }

        nav.innerHTML = sortedGroups.map(gName => {
            const items = groups[gName].map(m => {
                const isAct = state.activeModule === m.id;
                const isEmg = m.id === "emergency_center";
                const cls = `nav-item ${isEmg ? "emergency-nav" : ""} ${isAct ? "active" : ""}`;
                const badge = m.is_custom ? `<span class="text-[9px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-black">NEW</span>` : "";
                return `
                    <button class="${cls}" onclick="RajOS.openModule('${esc(m.id)}')">
                        <span class="flex items-center gap-2 truncate"><span>${esc(m.icon || "🧩")}</span><span class="truncate">${esc(m.name)}</span></span>
                        ${badge}
                    </button>`;
            }).join("");
            return `
                <div class="space-y-1">
                    <div class="text-[10px] font-black uppercase text-sky-800/75 px-2 tracking-wider">${esc(gName)}</div>
                    ${items}
                </div>`;
        }).join("");
    }

    function filterSidebar(val) {
        renderSidebar(val);
    }

    function toggleSidebar(open) {
        const sb = document.getElementById("rajSidebar");
        const bd = document.getElementById("rajDrawerBackdrop");
        if (!sb) return;
        if (open) {
            sb.classList.add("open");
            bd?.classList.remove("hidden");
        } else {
            sb.classList.remove("open");
            bd?.classList.add("hidden");
        }
    }

    // =====================================================================
    // MODULE ROUTER & PLUGIN REGISTRY
    // =====================================================================
    function registerModule(moduleId, handlerFn) {
        state.handlers[moduleId] = handlerFn;
    }

    function setHeader(breadcrumb, title, actionsHtml = "") {
        const bc = document.getElementById("wsBreadcrumb");
        const tt = document.getElementById("wsTitle");
        const ac = document.getElementById("wsHeaderActions");
        if (bc) bc.textContent = breadcrumb;
        if (tt) tt.textContent = title;
        if (ac) ac.innerHTML = actionsHtml;
    }

    async function openModule(moduleId, opts = {}) {
        state.activeModule = moduleId;
        state.activeModuleOpts = opts || {};
        toggleSidebar(false);
        renderSidebar(document.getElementById("sidebarModuleFilter")?.value || "");

        const modMeta = state.modules.find(m => m.id === moduleId) || { id: moduleId, name: moduleId, icon: "🧩", group: "System" };
        const ws = document.getElementById("rajWorkspace");
        if (!ws) return;

        if (!opts.silent) {
            setHeader(
                `Raj Master OS / ${modMeta.group || "Module"}${state.activeCoaching ? ` / ${state.activeCoaching}` : ""}`,
                `${modMeta.icon || "🧩"} ${modMeta.name}`
            );
            ws.innerHTML = `<div class="glass rounded-2xl p-8 text-center text-xs font-extrabold text-sky-700 animate-pulse">Loading ${esc(modMeta.name)}...</div>`;
        }

        // 1. Registered Core Module Handler
        if (typeof state.handlers[moduleId] === "function") {
            try {
                await state.handlers[moduleId](ws, opts);
            } catch (err) {
                ws.innerHTML = `<div class="glass rounded-2xl p-6 text-rose-700 text-xs font-bold">Module render error: ${esc(err.message || err)}</div>`;
            }
            return;
        }

        // 2. Auto-Discovered Dynamic Custom Feature Module!
        if (modMeta.is_custom) {
            await renderDynamicCustomModule(ws, modMeta);
            return;
        }

        ws.innerHTML = `<div class="glass rounded-2xl p-6 text-xs font-bold text-slate-600">Module "${esc(moduleId)}" handler is loading...</div>`;
    }

    function refreshCurrent() {
        openModule(state.activeModule, state.activeModuleOpts);
    }

    async function flushAllCache() {
        const r = await api("/api/v1/admin/cache/flush", "POST", {});
        toast(r.data.message || "Cache flushed", r.ok ? "success" : "error");
        refreshCurrent();
    }

    // =====================================================================
    // UNIVERSAL MODAL & DOUBLE-CONFIRMATION ENGINE
    // =====================================================================
    function openModal(title, bodyHtml, footerHtml = "", sizeClass = "max-w-2xl") {
        const card = document.getElementById("rajModalCard");
        if (card) {
            card.className = `glass ${sizeClass} w-full rounded-3xl p-5 sm:p-6 max-h-[90vh] flex flex-col gap-3`;
        }
        document.getElementById("rajModalTitle").textContent = title;
        document.getElementById("rajModalBody").innerHTML = bodyHtml;
        document.getElementById("rajModalFooter").innerHTML = footerHtml || `<button onclick="RajOS.closeModal()" class="btn-sec px-4 py-2 text-xs">Close</button>`;
        document.getElementById("rajUniversalModal").classList.remove("hidden");
    }

    function closeModal() {
        document.getElementById("rajUniversalModal")?.classList.add("hidden");
    }

    function confirmAction({ icon = "⚠️", title = "Confirm Action", msg = "", okLabel = "Confirm", requireReason = false } = {}) {
        return new Promise((resolve) => {
            const modal = document.getElementById("rajConfirmModal");
            const reasonInp = document.getElementById("rajConfirmReason");
            document.getElementById("rajConfirmIcon").textContent = icon;
            document.getElementById("rajConfirmTitle").textContent = title;
            document.getElementById("rajConfirmMsg").textContent = msg;
            reasonInp.value = "";
            reasonInp.placeholder = requireReason ? "Audit reason REQUIRED..." : "Audit reason (optional)...";

            const okBtn = document.getElementById("rajConfirmOk");
            const cancelBtn = document.getElementById("rajConfirmCancel");
            okBtn.textContent = okLabel;

            const cleanup = (result) => {
                modal.classList.add("hidden");
                okBtn.onclick = null;
                cancelBtn.onclick = null;
                resolve(result);
            };

            okBtn.onclick = () => {
                const reason = reasonInp.value.trim();
                if (requireReason && !reason) {
                    toast("Audit reason likhna zaroori hai!", "warning");
                    return;
                }
                cleanup({ ok: true, reason });
            };
            cancelBtn.onclick = () => cleanup({ ok: false, reason: "" });
            modal.classList.remove("hidden");
        });
    }

    // =====================================================================
    // MASTER GLOBAL & SETTINGS SEARCH (CTRL+K)
    // =====================================================================
    function openGlobalSearch() {
        const m = document.getElementById("rajSearchModal");
        const inp = document.getElementById("globalSearchInput");
        m?.classList.remove("hidden");
        if (inp) { inp.focus(); inp.select(); }
    }

    function closeGlobalSearch() {
        document.getElementById("rajSearchModal")?.classList.add("hidden");
    }

    function runGlobalSearch(q) {
        clearTimeout(state.searchTimer);
        const box = document.getElementById("globalSearchResults");
        if (!box) return;
        const clean = String(q || "").trim();
        if (clean.length < 2) {
            box.innerHTML = `<div class="text-slate-500 font-bold py-6 text-center">Kam se kam 2 characters type karein...</div>`;
            return;
        }
        box.innerHTML = `<div class="text-sky-700 font-bold py-4 text-center">🔍 Searching across entire Raj OS...</div>`;
        state.searchTimer = setTimeout(async () => {
            const r = await api(`/api/v1/admin/search/global?q=${encodeURIComponent(clean)}`);
            if (!r.ok) {
                box.innerHTML = `<div class="text-rose-600 font-bold p-3">Search error: ${esc(r.data.message)}</div>`;
                return;
            }
            const res = r.data.results || {};
            const sets = r.data.settings_matches || [];
            let html = "";

            const addSection = (title, items, renderItem) => {
                if (!items || !items.length) return;
                html += `<div class="space-y-1.5"><div class="text-[10px] font-black uppercase text-sky-800">${title} (${items.length})</div><div class="space-y-1">${items.map(renderItem).join("")}</div></div>`;
            };

            addSection("🏫 Coachings", res.coachings, c =>
                `<div onclick="RajOS.closeGlobalSearch();RajOS.setActiveCoaching('${esc(c.slug)}');RajOS.openModule('coachings',{slug:'${esc(c.slug)}'})" class="p-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 cursor-pointer flex justify-between items-center font-bold"><span>${esc(c.name)} (${esc(c.slug)})</span>${statusPill(c.status)}</div>`);
            addSection("🔗 Custom URLs", res.custom_urls, u =>
                `<div onclick="RajOS.closeGlobalSearch();RajOS.openModule('custom_urls')" class="p-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 cursor-pointer flex justify-between items-center font-bold"><span>?u=${esc(u.slug)} → ${esc(u.coaching_slug)}</span>${statusPill(u.status)}</div>`);
            addSection("☁️ Proxies", res.proxies, p =>
                `<div onclick="RajOS.closeGlobalSearch();RajOS.openModule('proxies')" class="p-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 cursor-pointer flex justify-between items-center font-bold"><span>${esc(p.name)} — ${esc(p.url)}</span>${statusPill(p.health_status || "UNKNOWN")}</div>`);
            addSection("👥 Users", res.users, u =>
                `<div onclick="RajOS.closeGlobalSearch();RajOS.openModule('users_crm')" class="p-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 cursor-pointer flex justify-between items-center font-bold"><span>${esc(u.name)} (${esc(u.phone || u.user_id)})</span><span class="text-[10px] opacity-70">${esc(u.coaching_slug)}</span></div>`);
            addSection("📚 Courses", res.courses, c =>
                `<div onclick="RajOS.closeGlobalSearch();RajOS.openModule('cms_content')" class="p-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 cursor-pointer font-bold">#${esc(c.course_id)} ${esc(c.course_name)} <span class="opacity-60">(${esc(c.coaching_slug)})</span></div>`);
            addSection("🎬 Lectures", res.lectures, l =>
                `<div onclick="RajOS.closeGlobalSearch();RajOS.openModule('cms_content')" class="p-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 cursor-pointer font-bold">#${esc(l.lecture_id)} ${esc(l.title)} <span class="opacity-60">(${esc(l.course_name)})</span></div>`);
            addSection("📝 CBT Exams", res.exams, e =>
                `<div onclick="RajOS.closeGlobalSearch();RajOS.openModule('cbt_exams')" class="p-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 cursor-pointer font-bold">${esc(e.title)} (${esc(e.exam_id)})</div>`);
            addSection("⚙️ Matching System Settings", sets, s =>
                `<div onclick="RajOS.closeGlobalSearch();RajOS.openModule('staging_deploy')" class="p-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 cursor-pointer flex justify-between gap-2 font-mono text-[11px]"><span class="font-black text-indigo-900">${esc(s.path)}</span><span class="truncate opacity-80">${esc(JSON.stringify(s.value))}</span></div>`);

            box.innerHTML = html || `<div class="text-slate-500 font-bold py-6 text-center">No matches found for "${esc(clean)}".</div>`;
        }, 280);
    }

    // =====================================================================
    // DYNAMIC AUTO-DISCOVERY CUSTOM MODULE BUILDER + LIVE AUTO-UI RENDERER
    // =====================================================================
    async function renderDynamicCustomModule(ws, modMeta) {
        const qs = state.activeCoaching && modMeta.scope === "coaching"
            ? `?coaching_slug=${encodeURIComponent(state.activeCoaching)}`
            : "";
        const r = await api(`/api/v1/admin/system/custom-modules/${encodeURIComponent(modMeta.id)}/records${qs}`);
        if (!r.ok) {
            ws.innerHTML = `<div class="glass rounded-2xl p-5 text-rose-700 text-xs font-bold">${esc(r.data.message || "Load failed")}</div>`;
            return;
        }
        const mod = r.data.module || modMeta;
        const records = r.data.records || [];
        const fields = mod.fields || [];

        setHeader(
            `Raj Master OS / Custom Feature / ${mod.name}`,
            `${mod.icon || "🧩"} ${mod.name}`,
            `<button onclick="RajOS.openCustomRecordModal('${esc(mod.id)}')" class="btn-p px-3.5 py-2 text-xs">+ Add Record</button>`
        );

        ws.innerHTML = `
            <div class="glass rounded-2xl p-5 space-y-4">
                <div class="flex flex-wrap justify-between items-center gap-2 border-b border-sky-200 pb-3">
                    <div>
                        <div class="font-black text-sm">${esc(mod.description || "Dynamic Schema-Driven Feature Module")}</div>
                        <div class="text-[11px] font-bold text-slate-500">Scope: ${esc(mod.scope)} • Fields: ${fields.map(f => f.key).join(", ")}</div>
                    </div>
                    <span class="pill bg-sky-100 text-sky-900">${records.length} Record(s)</span>
                </div>
                <div class="overflow-x-auto">
                    <table class="w-full text-left text-xs border-collapse">
                        <thead>
                            <tr class="border-b-2 border-sky-200 text-[10px] uppercase text-sky-900">
                                <th class="p-2">ID</th>
                                ${fields.slice(0, 5).map(f => `<th class="p-2">${esc(f.label || f.key)}</th>`).join("")}
                                <th class="p-2">Updated</th>
                                <th class="p-2 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${records.map(rec => {
                                const vals = rec.values || {};
                                return `
                                    <tr class="border-b border-sky-100 hover:bg-sky-50/70">
                                        <td class="p-2 font-mono font-bold text-[11px]">${esc(rec.record_id)}</td>
                                        ${fields.slice(0, 5).map(f => `<td class="p-2 font-bold">${esc(vals[f.key] ?? "")}</td>`).join("")}
                                        <td class="p-2 text-[10px] opacity-70">${esc(rec.updated_at || "")}</td>
                                        <td class="p-2 text-right space-x-1">
                                            <button onclick='RajOS.openCustomRecordModal("${esc(mod.id)}", ${JSON.stringify(rec)})' class="btn-sec px-2 py-1 text-[10px]">✏️</button>
                                            <button onclick="RajOS.deleteCustomRecord('${esc(mod.id)}', '${esc(rec.record_id)}')" class="btn-danger px-2 py-1 text-[10px]">🗑</button>
                                        </td>
                                    </tr>`;
                            }).join("") || `<tr><td colspan="8" class="p-6 text-center text-slate-500 font-bold">Abhi koi record nahi hai. "+ Add Record" dabakar naya entry add karein.</td></tr>`}
                        </tbody>
                    </table>
                </div>
            </div>`;
        window.__rajActiveCustomMod = mod;
    }

    function openCustomRecordModal(modId, existing = null) {
        const mod = window.__rajActiveCustomMod || state.modules.find(m => m.id === modId);
        if (!mod) return;
        const fields = mod.fields || [];
        const vals = (existing && existing.values) || {};

        const bodyHtml = `
            <input id="cmRecId" type="hidden" value="${esc(existing ? existing.record_id : "")}">
            ${fields.map(f => {
                const v = vals[f.key] ?? f.default ?? "";
                if (f.type === "textarea") {
                    return `<div><label class="font-black text-[11px]">${esc(f.label || f.key)}</label><textarea data-cm-key="${esc(f.key)}" rows="3" class="inp mt-1">${esc(v)}</textarea></div>`;
                }
                if (f.type === "select" && Array.isArray(f.options)) {
                    return `<div><label class="font-black text-[11px]">${esc(f.label || f.key)}</label><select data-cm-key="${esc(f.key)}" class="inp mt-1">${f.options.map(o => `<option value="${esc(o)}" ${String(v) === String(o) ? "selected" : ""}>${esc(o)}</option>`).join("")}</select></div>`;
                }
                if (f.type === "checkbox") {
                    return `<div class="switch-row"><span class="font-black text-xs">${esc(f.label || f.key)}</span><input type="checkbox" data-cm-key="${esc(f.key)}" class="w-5 h-5 accent-blue-600" ${v ? "checked" : ""}></div>`;
                }
                return `<div><label class="font-black text-[11px]">${esc(f.label || f.key)}</label><input type="${esc(f.type || "text")}" data-cm-key="${esc(f.key)}" value="${esc(v)}" class="inp mt-1"></div>`;
            }).join("")}`;

        const footerHtml = `
            <button onclick="RajOS.closeModal()" class="btn-sec px-4 py-2 text-xs">Cancel</button>
            <button onclick="RajOS.saveCustomRecord('${esc(modId)}')" class="btn-p px-5 py-2 text-xs">💾 Save Record</button>`;
        openModal(`${mod.icon || "🧩"} ${existing ? "Edit" : "New"} ${mod.name} Record`, bodyHtml, footerHtml);
    }

    async function saveCustomRecord(modId) {
        const recId = document.getElementById("cmRecId")?.value || "";
        const values = {};
        document.querySelectorAll("#rajModalBody [data-cm-key]").forEach(el => {
            const k = el.getAttribute("data-cm-key");
            values[k] = el.type === "checkbox" ? el.checked : el.value;
        });
        const r = await api(`/api/v1/admin/system/custom-modules/${encodeURIComponent(modId)}/records`, "POST", {
            record_id: recId,
            coaching_slug: state.activeCoaching,
            values
        });
        if (r.ok) {
            closeModal();
            toast("✅ Saved!", "success");
            refreshCurrent();
        } else {
            toast(r.data.message || "Save failed", "error");
        }
    }

    async function deleteCustomRecord(modId, recId) {
        const c = await confirmAction({ title: "Delete Record?", msg: `Delete record ${recId}?`, okLabel: "Delete" });
        if (!c.ok) return;
        const r = await api(`/api/v1/admin/system/custom-modules/${encodeURIComponent(modId)}/records/${encodeURIComponent(recId)}`, "DELETE");
        if (r.ok) { toast("🗑 Deleted", "info"); refreshCurrent(); }
    }

    // Register Built-in "Dynamic Feature Builder (+)" Module Handler
    registerModule("custom_modules", async (ws) => {
        const r = await api("/api/v1/admin/system/custom-modules");
        const mods = (r.data && r.data.custom_modules) || [];
        setHeader(
            "Raj Master OS / System / Dynamic Feature Builder",
            "🧩 Dynamic Feature Builder (Auto-Appears in Sidebar)",
            `<button onclick="RajOS.openNewModuleBuilderModal()" class="btn-p px-4 py-2 text-xs">+ Create New Feature Module</button>`
        );
        ws.innerHTML = `
            <div class="glass rounded-2xl p-5 space-y-4">
                <p class="text-xs font-bold text-slate-600">Yahan se aap bina koi code likhe naya Feature Module define kar sakte hain — Save karte hi woh Sidebar mein automatically add ho jayega aur uska apna CRUD Database + Form + Table live ban jayega.</p>
                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    ${mods.map(m => `
                        <div class="p-4 rounded-2xl bg-white border-2 border-sky-200 space-y-2 text-xs">
                            <div class="flex justify-between items-center">
                                <div class="font-black text-sm">${esc(m.icon || "🧩")} ${esc(m.name)}</div>
                                <span class="pill bg-sky-100 text-sky-900">${esc(m.scope)}</span>
                            </div>
                            <div class="font-mono text-[10px] text-slate-500">ID: ${esc(m.id)} • Group: ${esc(m.group)}</div>
                            <div class="text-[11px] font-bold text-slate-700">Fields: ${(m.fields || []).map(f => f.key).join(", ")}</div>
                            <div class="flex gap-1.5 pt-1">
                                <button onclick="RajOS.openModule('${esc(m.id)}')" class="btn-p flex-1 py-1.5 text-[11px]">Open UI →</button>
                                <button onclick='RajOS.openNewModuleBuilderModal(${JSON.stringify(m)})' class="btn-sec px-2.5 py-1.5 text-[11px]">✏️</button>
                                <button onclick="RajOS.deleteCustomModuleDef('${esc(m.id)}')" class="btn-danger px-2.5 py-1.5 text-[11px]">🗑</button>
                            </div>
                        </div>`).join("") || `<div class="col-span-full p-6 rounded-2xl bg-sky-50 text-center text-xs font-bold text-slate-600">Abhi koi custom module nahi banaya gaya hai. Upar "+ Create New Feature Module" dabakar apna pehla auto-UI module banayein!</div>`}
                </div>
            </div>`;
    });

    function openNewModuleBuilderModal(existing = null) {
        const defaultFields = existing && existing.fields ? existing.fields : [
            { key: "title", label: "Title", type: "text", required: true },
            { key: "status", label: "Status", type: "select", options: ["ACTIVE", "PAUSED"], default: "ACTIVE" },
            { key: "notes", label: "Notes / Link", type: "textarea", required: false }
        ];
        const body = `
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div><label class="font-black text-[11px]">Module Name</label><input id="cmbName" class="inp mt-1" value="${esc(existing ? existing.name : "")}" placeholder="e.g. Offline Books Store"></div>
                <div><label class="font-black text-[11px]">Unique ID (slug)</label><input id="cmbId" class="inp mt-1 font-mono" value="${esc(existing ? existing.id : "")}" placeholder="auto from name" ${existing ? "readonly" : ""}></div>
                <div><label class="font-black text-[11px]">Icon Emoji</label><input id="cmbIcon" class="inp mt-1" value="${esc(existing ? existing.icon : "🧩")}"></div>
                <div><label class="font-black text-[11px]">Sidebar Group</label><input id="cmbGroup" class="inp mt-1" value="${esc(existing ? existing.group : "Custom")}"></div>
                <div><label class="font-black text-[11px]">Scope</label>
                    <select id="cmbScope" class="inp mt-1">
                        <option value="global" ${(existing?.scope || "global") === "global" ? "selected" : ""}>Global</option>
                        <option value="coaching" ${existing?.scope === "coaching" ? "selected" : ""}>Per-Coaching</option>
                    </select>
                </div>
                <div><label class="font-black text-[11px]">Sidebar Order</label><input id="cmbOrder" type="number" class="inp mt-1" value="${esc(existing ? existing.order : 60)}"></div>
            </div>
            <div><label class="font-black text-[11px]">Description</label><input id="cmbDesc" class="inp mt-1" value="${esc(existing ? existing.description : "")}" placeholder="Short description..."></div>
            <div>
                <label class="font-black text-[11px]">Fields Schema JSON (text / number / textarea / select / checkbox / url / date)</label>
                <textarea id="cmbFieldsJson" rows="7" class="inp mt-1 font-mono text-[11px]">${esc(JSON.stringify(defaultFields, null, 2))}</textarea>
            </div>`;
        const footer = `
            <button onclick="RajOS.closeModal()" class="btn-sec px-4 py-2 text-xs">Cancel</button>
            <button onclick="RajOS.saveNewModuleDef()" class="btn-p px-5 py-2 text-xs">🚀 Publish Feature Module</button>`;
        openModal("🧩 Dynamic Feature Module Builder", body, footer);
    }

    async function saveNewModuleDef() {
        let fields = [];
        try {
            fields = JSON.parse(document.getElementById("cmbFieldsJson").value);
            if (!Array.isArray(fields) || !fields.length) throw new Error("Array required");
        } catch {
            return toast("Fields Schema valid JSON array hona chahiye!", "error");
        }
        const r = await api("/api/v1/admin/system/custom-modules", "POST", {
            id: document.getElementById("cmbId").value.trim(),
            name: document.getElementById("cmbName").value.trim(),
            icon: document.getElementById("cmbIcon").value.trim() || "🧩",
            group: document.getElementById("cmbGroup").value.trim() || "Custom",
            scope: document.getElementById("cmbScope").value,
            order: parseInt(document.getElementById("cmbOrder").value, 10) || 60,
            description: document.getElementById("cmbDesc").value.trim(),
            fields
        });
        if (r.ok) {
            closeModal();
            if (Array.isArray(r.data.all_modules)) state.modules = r.data.all_modules;
            renderSidebar();
            toast(r.data.message || "Feature module published!", "success");
            refreshCurrent();
        } else {
            toast(r.data.message || "Failed to publish", "error");
        }
    }

    async function deleteCustomModuleDef(modId) {
        const c = await confirmAction({ title: "Remove Feature Module?", msg: `Remove custom module '${modId}' from Admin OS?`, okLabel: "Remove" });
        if (!c.ok) return;
        const r = await api(`/api/v1/admin/system/custom-modules/${encodeURIComponent(modId)}`, "DELETE");
        if (r.ok) {
            if (Array.isArray(r.data.all_modules)) state.modules = r.data.all_modules;
            renderSidebar();
            toast("Module removed", "info");
            refreshCurrent();
        }
    }

    // =====================================================================
    // KEYBOARD SHORTCUTS & AUTO-BOOT
    // =====================================================================
    document.addEventListener("keydown", (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
            e.preventDefault();
            if (state.token || state.masterKey) openGlobalSearch();
        } else if (e.key === "Escape") {
            closeGlobalSearch();
            closeModal();
            toggleSidebar(false);
        }
    });

    document.addEventListener("DOMContentLoaded", () => {
        const urlEl = document.getElementById("loginApiBase");
        if (urlEl && state.apiBase) urlEl.value = state.apiBase;

        if (state.apiBase && (state.token || state.masterKey)) {
            enterMasterShell();
        }
    });

    return {
        state,
        esc,
        toast,
        copy,
        statusPill,
        fmtJson,
        api,
        downloadFile,
        updateBwPill,
        switchAuthTab,
        login,
        logout,
        loadRegistryAndCoachings,
        setActiveCoaching,
        renderSidebar,
        filterSidebar,
        toggleSidebar,
        registerModule,
        setHeader,
        openModule,
        refreshCurrent,
        flushAllCache,
        openModal,
        closeModal,
        confirmAction,
        openGlobalSearch,
        closeGlobalSearch,
        runGlobalSearch,
        openCustomRecordModal,
        saveCustomRecord,
        deleteCustomRecord,
        openNewModuleBuilderModal,
        saveNewModuleDef,
        deleteCustomModuleDef
    };
})();
