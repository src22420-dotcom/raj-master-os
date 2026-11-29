// =========================================================================
// RAJ PROJECT — MASTER CONTROL OS | FILE 13/22: assets/raj-dashboard.js
// Registers 4 Core Modules:
// 1. global_dashboard  -> Top Live Health Matrix + Per-Coaching Folder Cards
// 2. proxies           -> Cloudflare Proxy Fleet + Format Builder + Live Ping
// 3. termux_fleet      -> Portable 1-Click ZIP Kit + Device Pairing + Remote Controls
// 4. yt_tg_analytics   -> YT Quota/IST Reset + Channel Storage + TG Bots + Restore
// =========================================================================

window.RajDash = (function () {
    const _cache = {
        proxies: {},
        ytChannels: {},
        tgBots: {},
        overview: null,
        termuxFleet: null,
        ytTab: "analytics"
    };

    const E = () => RajOS.esc;
    const P = () => RajOS.statusPill;

    // =====================================================================
    // MODULE 1: TOP GLOBAL LIVE HEALTH DASHBOARD + COACHING FOLDERS MATRIX
    // =====================================================================
    RajOS.registerModule("global_dashboard", async (ws, opts = {}) => {
        const r = await RajOS.api("/api/v1/admin/overview");
        if (!r.ok || !r.data) {
            ws.innerHTML = `<div class="glass rounded-2xl p-6 text-rose-700 text-xs font-bold">Overview load failed: ${E()(r.data?.message || "Server unreachable")}</div>`;
            return;
        }

        const d = r.data;
        _cache.overview = d;
        RajOS.updateBwPill(d.bandwidth);

        // Keep global coaching selector synced
        if (Array.isArray(d.coachings)) {
            RajOS.state.coachings = d.coachings;
            const sel = document.getElementById("globalCoachingSelect");
            if (sel) {
                let optHtml = `<option value="">🌐 All Coachings (Global)</option>`;
                d.coachings.forEach(c => {
                    const stDot = c.status === "LIVE" ? "🟢" : (c.status === "MAINTENANCE" ? "🟡" : "🔴");
                    optHtml += `<option value="${E()(c.slug)}" ${RajOS.state.activeCoaching === c.slug ? "selected" : ""}>${stDot} ${E()(c.name)} (${E()(c.slug)})</option>`;
                });
                sel.innerHTML = optHtml;
            }
        }

        if (!opts.silent) {
            RajOS.setHeader(
                `Raj Master OS / Overview • Updated ${d.updated_at || "--"}`,
                "📡 Global Live Health & Coaching Control Center",
                `<button onclick="RajOS.openModule('coachings',{createNew:true})" class="btn-p px-3.5 py-2 text-xs">+ Add Coaching</button>
                 <button onclick="RajOS.openModule('termux_fleet')" class="btn-sec px-3 py-2 text-xs">📱 Termux Kit</button>
                 <button onclick="RajDash.testAllProxiesQuick()" class="btn-sec px-3 py-2 text-xs">☁️ Ping Proxies</button>`
            );
        }

        const bw = d.bandwidth || {};
        const bwBarCls = bw.mode === "LOCKED" ? "bg-rose-600" : (bw.mode === "ECO" ? "bg-amber-500" : "bg-emerald-500");
        const fh = d.free_hours || { estimated_used: 0, cap: 750 };
        const fhPct = Math.min(100, Math.round((fh.estimated_used / Math.max(1, fh.cap)) * 100));
        const cnt = d.counters || {};
        const wc = d.termux_global || {};
        const met = d.metrics || {};
        const rc = d.ram_cache || {};
        const emg = d.emergency || {};
        const sys = d.system || {};

        const emergencyBanner = (emg.stop_all || emg.emergency_lockdown || sys.maintenance_mode) ? `
            <div class="p-4 rounded-2xl bg-rose-600 text-white flex flex-wrap items-center justify-between gap-2 shadow-lg">
                <div class="text-xs font-black">🚨 ACTIVE LOCK / MAINTENANCE: ${E()(emg.last_emergency_note || sys.maintenance_message || "System Restricted")}</div>
                <button onclick="RajOS.openModule('emergency_center')" class="px-3 py-1.5 rounded-xl bg-white text-rose-700 font-black text-xs border-0 cursor-pointer">Open Red Center →</button>
            </div>` : "";

        const alertsHtml = (d.alerts && d.alerts.length) ? `
            <div class="glass rounded-2xl p-4 space-y-2 border-2 border-amber-200">
                <div class="flex justify-between items-center">
                    <div class="font-black text-xs text-amber-900">🔔 Unacknowledged System Alerts (${d.alerts.length})</div>
                    <button onclick="RajDash.ackAllAlerts()" class="btn-sec px-2.5 py-1 text-[10px]">✓ Clear All</button>
                </div>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-2">
                    ${d.alerts.slice(0, 6).map(a => `
                        <div class="p-2.5 rounded-xl bg-amber-50 border border-amber-200 flex justify-between items-start gap-2 text-[11px]">
                            <div class="min-w-0">
                                <div class="font-black text-amber-950 truncate">${E()(a.title)}</div>
                                <div class="text-slate-600 font-semibold truncate">${E()(a.created_at)}</div>
                            </div>
                            ${P()(a.severity)}
                        </div>`).join("")}
                </div>
            </div>` : "";

        ws.innerHTML = `
            ${emergencyBanner}
            ${alertsHtml}

            <!-- TOP 6 KPI SUMMARY CARDS -->
            <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <div onclick="RajOS.openModule('coachings')" class="glass rounded-2xl p-3.5 cursor-pointer hover:border-sky-400">
                    <div class="text-[10px] font-black uppercase text-slate-500">Live Coachings</div>
                    <div class="text-2xl font-black text-blue-600 mt-1">${cnt.coachings_live || 0} / ${cnt.coachings_total || 0}</div>
                    <div class="text-[10px] font-bold text-slate-500 mt-0.5">Isolated Folders</div>
                </div>
                <div onclick="RajOS.openModule('proxies')" class="glass rounded-2xl p-3.5 cursor-pointer hover:border-sky-400">
                    <div class="text-[10px] font-black uppercase text-slate-500">CF Proxies</div>
                    <div class="text-2xl font-black text-sky-600 mt-1">${cnt.proxies_healthy || 0} / ${cnt.proxies_total || 0}</div>
                    <div class="text-[10px] font-bold text-slate-500 mt-0.5">Healthy Workers</div>
                </div>
                <div onclick="RajOS.openModule('termux_fleet')" class="glass rounded-2xl p-3.5 cursor-pointer hover:border-sky-400">
                    <div class="text-[10px] font-black uppercase text-slate-500">Termux Online</div>
                    <div class="text-2xl font-black text-emerald-600 mt-1">${cnt.workers_online || 0} / ${(d.workers || []).length}</div>
                    <div class="text-[10px] font-bold text-slate-500 mt-0.5">Active Phones</div>
                </div>
                <div onclick="RajOS.openModule('users_crm')" class="glass rounded-2xl p-3.5 cursor-pointer hover:border-sky-400">
                    <div class="text-[10px] font-black uppercase text-slate-500">Total Users</div>
                    <div class="text-2xl font-black text-indigo-600 mt-1">${cnt.users_total || 0}</div>
                    <div class="text-[10px] font-bold text-slate-500 mt-0.5">Cross-Coaching CRM</div>
                </div>
                <div onclick="RajOS.openModule('yt_tg_analytics')" class="glass rounded-2xl p-3.5 cursor-pointer hover:border-sky-400">
                    <div class="text-[10px] font-black uppercase text-slate-500">YT / TG Pool</div>
                    <div class="text-2xl font-black text-rose-600 mt-1">${cnt.yt_channels_total || 0} / ${cnt.tg_bots_active || 0}</div>
                    <div class="text-[10px] font-bold text-slate-500 mt-0.5">YT Clients / TG Bots</div>
                </div>
                <div onclick="RajOS.openModule('observability')" class="glass rounded-2xl p-3.5 cursor-pointer hover:border-sky-400">
                    <div class="text-[10px] font-black uppercase text-slate-500">Open Errors / Inc</div>
                    <div class="text-2xl font-black ${(cnt.open_errors || 0) > 0 ? "text-rose-600" : "text-emerald-600"} mt-1">${cnt.open_errors || 0} / ${cnt.open_incidents || 0}</div>
                    <div class="text-[10px] font-bold text-slate-500 mt-0.5">Approvals: ${cnt.pending_approvals || 0}</div>
                </div>
            </div>

            <!-- RENDER 4.5 GB BANDWIDTH GUARD + ENGINE SWITCHES + FREE HOURS -->
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div class="glass rounded-2xl p-4 space-y-2.5">
                    <div class="flex justify-between items-center">
                        <h3 class="font-black text-sm">🛡️ Render 4.5 GB Hard Cap</h3>
                        ${P()(bw.mode || "NORMAL")}
                    </div>
                    <div class="flex justify-between text-xs font-black">
                        <span>${bw.gb_used ?? 0} GB (${bw.mb_used ?? 0} MB)</span>
                        <span>${bw.usage_pct ?? 0}% of ${bw.cap_gb ?? 4.5} GB</span>
                    </div>
                    <div class="w-full h-3 bg-slate-200 rounded-full overflow-hidden">
                        <div class="h-full ${bwBarCls} transition-all" style="width:${bw.usage_pct || 0}%"></div>
                    </div>
                    <div class="grid grid-cols-3 gap-1.5 text-[10px] font-bold text-slate-600 pt-1">
                        <div class="p-1.5 rounded-lg bg-sky-50 text-center">Reqs: <b>${bw.requests_total || 0}</b></div>
                        <div class="p-1.5 rounded-lg bg-sky-50 text-center">Pings: <b>${bw.ping_requests || 0}</b></div>
                        <div class="p-1.5 rounded-lg bg-sky-50 text-center">Err: <b>${met.error_rate_pct || 0}%</b></div>
                    </div>
                    <div class="text-[10px] font-bold text-slate-500">
                        Yellow Eco: ${bw.eco_gb || 3.5} GB • Red Lock: ${bw.lock_gb || 4.2} GB • Avg Latency: ${met.avg_latency_ms || 0} ms
                    </div>
                </div>

                <div class="glass rounded-2xl p-4 space-y-2.5">
                    <div class="flex justify-between items-center">
                        <h3 class="font-black text-sm">⚡ Zero-Sleep &amp; RAM Safety</h3>
                        <span class="pill bg-emerald-100 text-emerald-800">Uptime ${met.uptime_hours || 0}h</span>
                    </div>
                    <div class="space-y-1">
                        <div class="flex justify-between text-[11px] font-black">
                            <span>Monthly Free Hours</span>
                            <span>~${fh.estimated_used} / ${fh.cap} hrs</span>
                        </div>
                        <div class="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                            <div class="h-full bg-blue-600" style="width:${fhPct}%"></div>
                        </div>
                    </div>
                    <div class="space-y-1">
                        <div class="flex justify-between text-[11px] font-black">
                            <span>RAM LRU Cache (512MB Safe)</span>
                            <span>${rc.used_mb || 0} / ${rc.max_mb || 25} MB (${rc.hit_rate_pct || 0}% hit)</span>
                        </div>
                        <div class="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                            <div class="h-full bg-indigo-500" style="width:${Math.min(100, Math.round(((rc.used_mb || 0) / Math.max(1, rc.max_mb || 25)) * 100))}%"></div>
                        </div>
                    </div>
                    <div class="text-[10px] font-bold text-slate-500">
                        Cache Keys: ${rc.keys || 0}/${rc.max_keys || 600} • Circuit Breakers: ${Object.keys(d.circuit_breakers || {}).length}
                    </div>
                </div>

                <div class="glass rounded-2xl p-4 space-y-2.5">
                    <div class="flex justify-between items-center">
                        <h3 class="font-black text-sm">🎛️ Global Archiver Engines</h3>
                        ${P()(wc.state || "RUNNING")}
                    </div>
                    <div class="grid grid-cols-2 gap-2">
                        <button onclick="RajDash.quickToggleEngine('yt', ${wc.yt_worker_enabled !== false ? "false" : "true"})"
                                class="py-2 px-2.5 rounded-xl font-black text-xs border-0 cursor-pointer ${wc.yt_worker_enabled !== false ? "bg-red-600 text-white" : "bg-slate-200 text-slate-700"}">
                            ▶️ YT: ${wc.yt_worker_enabled !== false ? "ON" : "OFF"}
                        </button>
                        <button onclick="RajDash.quickToggleEngine('tg', ${wc.tg_worker_enabled !== false ? "false" : "true"})"
                                class="py-2 px-2.5 rounded-xl font-black text-xs border-0 cursor-pointer ${wc.tg_worker_enabled !== false ? "bg-sky-600 text-white" : "bg-slate-200 text-slate-700"}">
                            ✈️ TG: ${wc.tg_worker_enabled !== false ? "ON" : "OFF"}
                        </button>
                    </div>
                    <div class="grid grid-cols-2 gap-2">
                        <button onclick="RajDash.quickToggleEngine('state', '${wc.state === "PAUSED" ? "RUNNING" : "PAUSED"}')"
                                class="btn-sec py-1.5 text-[11px]">${wc.state === "PAUSED" ? "▶️ Resume Workers" : "⏸ Pause Workers"}</button>
                        <button onclick="RajOS.openModule('termux_fleet')" class="btn-p py-1.5 text-[11px]">⚙️ Proxy/Threads (${wc.download_threads || 12}T)</button>
                    </div>
                    <div class="text-[10px] font-bold text-slate-500">
                        Proxy Mode: <b>${E()((wc.proxy_mode || "round_robin").toUpperCase())}</b> (${wc.active_proxy_count || 2} proxies)
                    </div>
                </div>
            </div>

            <!-- =========================================================
                 PART B: SEPARATE PER-COACHING FOLDERS (A-TO-Z CONTROL)
                 ========================================================= -->
            <div class="glass rounded-2xl p-5 space-y-3">
                <div class="flex flex-wrap justify-between items-center gap-2 border-b border-sky-200 pb-2.5">
                    <div>
                        <h3 class="font-black text-base">🏫 Live Coaching Folders (Har Coaching Ka Apna A-to-Z Folder)</h3>
                        <p class="text-[11px] font-bold text-slate-500">Kisi bhi coaching folder par click karke uske API, Headers, Cookies, Proxies, Custom URLs, Scanner aur Portal UI ko control karein</p>
                    </div>
                    <button onclick="RajOS.openModule('coachings',{createNew:true})" class="btn-p px-3.5 py-2 text-xs">+ Add New Coaching</button>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    ${(d.coachings || []).map(c => `
                        <div class="p-4 rounded-2xl bg-white border-2 border-sky-200 hover:border-blue-500 transition flex flex-col justify-between gap-3">
                            <div class="flex items-start justify-between gap-2">
                                <div class="flex items-center gap-3 min-w-0 cursor-pointer" onclick="RajOS.setActiveCoaching('${E()(c.slug)}');RajOS.openModule('coachings',{slug:'${E()(c.slug)}'})">
                                    <img src="${E()(c.logo_url || 'https://placehold.co/64x64/0284c7/ffffff?text=' + encodeURIComponent((c.name || 'C').slice(0, 2)))}"
                                         onerror="this.src='https://placehold.co/64x64/0284c7/ffffff?text=C'"
                                         class="w-12 h-12 rounded-xl object-cover shrink-0 border border-sky-200">
                                    <div class="min-w-0">
                                        <div class="font-black text-sm truncate">${E()(c.name)}</div>
                                        <div class="font-mono text-[10px] text-slate-500 truncate">slug: ${E()(c.slug)} • ${E()(c.adapter_type)}</div>
                                    </div>
                                </div>
                                ${P()(c.status)}
                            </div>

                            <div class="grid grid-cols-3 gap-1.5 text-center text-[10px] font-black">
                                <div class="p-1.5 rounded-xl bg-sky-50 text-sky-900">🔗 ${c.active_urls || 0} URLs</div>
                                <div class="p-1.5 rounded-xl bg-indigo-50 text-indigo-800">👥 ${c.students_count || 0} Users</div>
                                <div class="p-1.5 rounded-xl bg-emerald-50 text-emerald-800">${c.playback_mode === "hls_live" ? "📡 HLS" : "☁️ YT HD"}</div>
                            </div>

                            <div class="flex items-center gap-1.5 flex-wrap pt-1 border-t border-sky-100">
                                <button onclick="RajOS.setActiveCoaching('${E()(c.slug)}');RajOS.openModule('coachings',{slug:'${E()(c.slug)}'})" class="btn-p flex-1 py-1.5 text-[11px]">📂 Open Folder →</button>
                                <button onclick="RajOS.setActiveCoaching('${E()(c.slug)}');RajOS.openModule('api_workbench')" class="btn-sec px-2.5 py-1.5 text-[11px]" title="Live API Workbench">🧪</button>
                                <button onclick="RajOS.setActiveCoaching('${E()(c.slug)}');RajOS.openModule('custom_urls')" class="btn-sec px-2.5 py-1.5 text-[11px]" title="Custom URLs">🔗</button>
                                <button onclick="RajDash.toggleCoachingMaint('${E()(c.slug)}', '${c.status === "LIVE" ? "MAINTENANCE" : "LIVE"}')"
                                        class="px-2.5 py-1.5 rounded-xl font-black text-[10px] border-0 cursor-pointer ${c.status === "LIVE" ? "bg-amber-500 text-white" : "bg-emerald-600 text-white"}">
                                    ${c.status === "LIVE" ? "🚧 Maint" : "▶ Go Live"}
                                </button>
                            </div>
                        </div>`).join("") || `<div class="col-span-full p-6 rounded-2xl bg-sky-50 text-center text-xs font-bold text-slate-600">Abhi koi coaching add nahi hai. "+ Add New Coaching" par click karke apni pehli coaching (jaise RWA, Apni Padhai, Utkarsh) live karein!</div>`}
                </div>
            </div>

            <!-- HEALTH GRIDS: MONGODB SHARDS + CLOUDFLARE PROXIES + TERMUX PHONES -->
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <!-- MongoDB Multi-Shard Health -->
                <div class="glass rounded-2xl p-4 space-y-3">
                    <div class="flex justify-between items-center border-b border-sky-200 pb-2">
                        <h3 class="font-black text-sm">🗄️ MongoDB Multi-Shard Health</h3>
                        <button onclick="RajOS.openModule('db_secrets')" class="text-[11px] font-black text-blue-600 bg-transparent border-0 cursor-pointer">Manage →</button>
                    </div>
                    <div class="space-y-2.5">
                        ${((d.databases && d.databases.databases) || []).map(db => `
                            <div class="p-2.5 rounded-xl bg-sky-50/80 border border-sky-200 space-y-1 text-[11px]">
                                <div class="flex justify-between items-center font-black">
                                    <span>${E()(db.label)}</span>
                                    <span>${db.size_mb || 0} / ${db.max_mb || 450} MB</span>
                                </div>
                                <div class="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                                    <div class="h-full ${db.status === "FULL_LOCKED" ? "bg-rose-600" : (db.status === "WARNING" ? "bg-amber-500" : "bg-blue-600")}" style="width:${db.usage_pct || 0}%"></div>
                                </div>
                                <div class="flex justify-between text-[10px] font-bold text-slate-500">
                                    <span>${db.collections_count || 0} colls • ${db.documents_total || 0} docs</span>
                                    <span>${db.latency_ms || 0} ms</span>
                                </div>
                            </div>`).join("")}
                    </div>
                </div>

                <!-- Cloudflare Proxies Health -->
                <div class="glass rounded-2xl p-4 space-y-3">
                    <div class="flex justify-between items-center border-b border-sky-200 pb-2">
                        <h3 class="font-black text-sm">☁️ Cloudflare Workers Health</h3>
                        <button onclick="RajOS.openModule('proxies')" class="text-[11px] font-black text-blue-600 bg-transparent border-0 cursor-pointer">Manage →</button>
                    </div>
                    <div class="space-y-2">
                        ${(d.proxies || []).map(p => `
                            <div class="p-2.5 rounded-xl bg-white border border-sky-200 flex justify-between items-center gap-2 text-[11px]">
                                <div class="min-w-0">
                                    <div class="font-black truncate">#${p.priority || 1} ${E()(p.name)}</div>
                                    <div class="text-[10px] text-slate-500 font-bold truncate">${p.last_latency_ms || 0} ms • Req: ${p.requests_today || 0} • Err: ${p.errors_today || 0}</div>
                                </div>
                                ${P()(p.enabled === false ? "DISABLED" : (p.health_status || "UNKNOWN"))}
                            </div>`).join("") || `<div class="p-4 rounded-xl bg-amber-50 text-[11px] font-bold text-amber-900">Koi Cloudflare Proxy add nahi hai.</div>`}
                    </div>
                </div>

                <!-- Termux Workers & Apps Health -->
                <div class="glass rounded-2xl p-4 space-y-3">
                    <div class="flex justify-between items-center border-b border-sky-200 pb-2">
                        <h3 class="font-black text-sm">📱 Termux Fleet &amp; Android APKs</h3>
                        <button onclick="RajOS.openModule('termux_fleet')" class="text-[11px] font-black text-blue-600 bg-transparent border-0 cursor-pointer">Kit →</button>
                    </div>
                    <div class="space-y-2">
                        ${(d.workers || []).map(w => `
                            <div class="p-2.5 rounded-xl bg-white border border-sky-200 space-y-1 text-[11px]">
                                <div class="flex justify-between items-center gap-1">
                                    <span class="font-black truncate">${E()(w.label)}</span>
                                    ${P()(w.online ? (w.status || "ONLINE") : "OFFLINE")}
                                </div>
                                <div class="text-[10px] font-bold text-slate-600 truncate">${E()(w.current_task || "Idle")}</div>
                                <div class="flex gap-2 text-[10px] font-black text-slate-500">
                                    <span>💾 ${w.free_gb ?? "--"} GB</span>
                                    <span>🔋 ${w.battery_pct ?? "--"}%</span>
                                    <span>🤖 ${E()(w.active_bot || "--")}</span>
                                </div>
                            </div>`).join("") || `<div class="p-3 rounded-xl bg-sky-50 text-[11px] font-bold text-slate-600">Koi Termux phone paired nahi hai. Termux Kit se 1-click ZIP download karein.</div>`}
                        ${(d.latest_apps && d.latest_apps.length) ? `
                            <div class="pt-2 border-t border-sky-100 space-y-1">
                                <div class="text-[10px] font-black uppercase text-sky-800">Connected Android APKs</div>
                                ${d.latest_apps.slice(0, 3).map(a => `
                                    <div class="flex justify-between items-center text-[11px] font-bold">
                                        <span class="truncate">🤖 ${E()(a.coaching_slug)} v${E()(a.version_name)} (${E()(a.channel)})</span>
                                        ${P()(a.is_active ? "ACTIVE" : "INACTIVE")}
                                    </div>`).join("")}
                            </div>` : ""}
                    </div>
                </div>
            </div>`;
    });

    async function toggleCoachingMaint(slug, nextStatus) {
        const r = await RajOS.api(`/api/v1/admin/coachings/${encodeURIComponent(slug)}/status`, "POST", { status: nextStatus });
        RajOS.toast(r.data?.message || "Updated", r.ok ? "success" : "error");
        RajOS.refreshCurrent();
    }

    async function quickToggleEngine(which, val) {
        const payload = which === "yt" ? { yt_worker_enabled: val } : (which === "tg" ? { tg_worker_enabled: val } : { state: val });
        const r = await RajOS.api("/api/v1/admin/termux/control", "POST", payload);
        RajOS.toast(r.data?.message || "Engine updated", r.ok ? "success" : "error");
        RajOS.refreshCurrent();
    }

    async function ackAllAlerts() {
        await RajOS.api("/api/v1/admin/obs/alerts/ack", "POST", {});
        RajOS.toast("✓ Alerts cleared", "info");
        RajOS.refreshCurrent();
    }

    async function testAllProxiesQuick() {
        RajOS.toast("☁️ Pinging all Cloudflare Workers...", "info");
        const r = await RajOS.api("/api/v1/admin/proxies/test", "POST", {});
        if (r.ok) {
            const list = r.data.results || [];
            const okCnt = list.filter(x => x.ok).length;
            RajOS.toast(`☁️ Ping complete: ${okCnt}/${list.length} healthy`, okCnt === list.length ? "success" : "warning");
            RajOS.refreshCurrent();
        }
    }

    // =====================================================================
    // MODULE 2: CLOUDFLARE PROXY FLEET & FORMAT BUILDER
    // =====================================================================
    RajOS.registerModule("proxies", async (ws) => {
        const r = await RajOS.api("/api/v1/admin/proxies");
        const list = (r.data && r.data.proxies) || [];
        _cache.proxies = {};
        list.forEach(p => { _cache.proxies[p.proxy_id] = p; });

        RajOS.setHeader(
            "Raj Master OS / Infrastructure / Cloudflare Proxies",
            "☁️ Cloudflare Proxy Fleet & Request Format Builder",
            `<button onclick="RajDash.openProxyModal()" class="btn-p px-3.5 py-2 text-xs">+ Add Cloudflare Worker</button>
             <button onclick="RajDash.testAllProxiesQuick()" class="btn-sec px-3.5 py-2 text-xs">⚡ Ping All</button>`
        );

        ws.innerHTML = `
            <div class="glass rounded-2xl p-5 space-y-4">
                <p class="text-xs font-bold text-slate-600">
                    Jitne chahein Cloudflare Workers (<code>raj_worker.js</code>) add karein. Har coaching folder mein aap Primary API Proxy, HLS Stream Proxy, Segment Proxy aur Backup Failover Workers select kar sakte hain.
                </p>
                <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    ${list.map(p => `
                        <div class="p-4 rounded-2xl bg-white border-2 ${p.enabled !== false ? "border-sky-200" : "border-slate-200 opacity-70"} space-y-2.5 text-xs">
                            <div class="flex justify-between items-start gap-2">
                                <div class="min-w-0">
                                    <div class="font-black text-sm truncate">#${p.priority || 1} ${E()(p.name)}</div>
                                    <div class="font-mono text-[10px] text-blue-700 truncate">${E()(p.url)}</div>
                                </div>
                                ${P()(p.enabled === false ? "DISABLED" : (p.health_status || "UNKNOWN"))}
                            </div>
                            <div class="flex flex-wrap gap-1.5 text-[10px] font-black">
                                <span class="px-2 py-0.5 rounded bg-sky-100 text-sky-900">Type: ${E()(p.proxy_type)}</span>
                                <span class="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800">Fmt: ${E()(p.request_format)}</span>
                                <span class="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800">${p.last_latency_ms || 0} ms</span>
                            </div>
                            <div class="grid grid-cols-3 gap-1.5 text-center text-[10px] font-bold">
                                <div class="p-1.5 rounded-lg bg-slate-50">Req: <b>${p.requests_today || 0}</b></div>
                                <div class="p-1.5 rounded-lg bg-rose-50 text-rose-700">Err: <b>${p.errors_today || 0}</b></div>
                                <div class="p-1.5 rounded-lg bg-sky-50">Cap: <b>${Math.round((p.daily_quota_limit || 100000) / 1000)}k</b></div>
                            </div>
                            ${p.last_error ? `<div class="text-[10px] font-bold text-rose-600 truncate">⚠️ ${E()(p.last_error)}</div>` : ""}
                            <div class="flex gap-1.5 pt-1">
                                <button onclick="RajDash.pingSingleProxy('${E()(p.proxy_id)}')" class="btn-sec flex-1 py-1.5 text-[11px]">⚡ Ping</button>
                                <button onclick="RajDash.openProxyModal('${E()(p.proxy_id)}')" class="btn-p flex-1 py-1.5 text-[11px]">✏️ Edit</button>
                                <button onclick="RajDash.deleteProxy('${E()(p.proxy_id)}')" class="btn-danger px-2.5 py-1.5 text-[11px]">🗑</button>
                            </div>
                        </div>`).join("") || `<div class="col-span-full p-6 rounded-2xl bg-sky-50 text-center text-xs font-bold text-slate-600">Abhi koi proxy add nahi hai. "+ Add Cloudflare Worker" par click karein.</div>`}
                </div>
            </div>`;
    });

    function openProxyModal(proxyId = "") {
        const p = proxyId ? (_cache.proxies[proxyId] || {}) : {};
        const body = `
            <input id="pxId" type="hidden" value="${E()(p.proxy_id || "")}">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div><label class="font-black text-[11px]">Worker Name</label><input id="pxName" class="inp mt-1" value="${E()(p.name || "")}" placeholder="e.g. CF-Worker-1 (Primary)"></div>
                <div><label class="font-black text-[11px]">Priority Order (1 = Highest)</label><input id="pxPriority" type="number" class="inp mt-1" value="${E()(p.priority ?? 1)}"></div>
                <div class="sm:col-span-2"><label class="font-black text-[11px]">Cloudflare Worker Base URL</label><input id="pxUrl" type="url" class="inp mt-1 font-mono" value="${E()(p.url || "")}" placeholder="https://raj-proxy-1.yourname.workers.dev"></div>
                <div><label class="font-black text-[11px]">Proxy Role Type</label>
                    <select id="pxType" class="inp mt-1">
                        ${["universal", "api", "stream", "segment"].map(t => `<option value="${t}" ${(p.proxy_type || "universal") === t ? "selected" : ""}>${t.toUpperCase()}</option>`).join("")}
                    </select>
                </div>
                <div><label class="font-black text-[11px]">Request Format Style</label>
                    <select id="pxFmt" class="inp mt-1">
                        <option value="path_proxy" ${(p.request_format || "path_proxy") === "path_proxy" ? "selected" : ""}>/proxy?url={url_enc} (raj_worker.js Default)</option>
                        <option value="path_stream" ${p.request_format === "path_stream" ? "selected" : ""}>/stream?url={url_enc} (HLS Rewriter)</option>
                        <option value="query" ${p.request_format === "query" ? "selected" : ""}>/?url={url_enc} (Root Query)</option>
                        <option value="header_target" ${p.request_format === "header_target" ? "selected" : ""}>Header X-Raj-Target-URL</option>
                        <option value="custom_template" ${p.request_format === "custom_template" ? "selected" : ""}>Custom URL Template</option>
                    </select>
                </div>
                <div class="sm:col-span-2"><label class="font-black text-[11px]">Custom URL Template (Only for custom_template mode)</label>
                    <input id="pxCustomTpl" class="inp mt-1 font-mono" value="${E()(p.custom_template || "")}" placeholder="https://worker.dev/?url={url_enc}&cookie={cookie_enc}&token={token}&uid={uid}">
                </div>
                <div><label class="font-black text-[11px]">Optional Proxy Access Key (PROXY_ACCESS_KEY)</label><input id="pxKey" type="password" class="inp mt-1 font-mono" value="${E()(p.access_key || "")}" placeholder="Blank if open"></div>
                <div><label class="font-black text-[11px]">Daily Quota Limit</label><input id="pxQuota" type="number" class="inp mt-1" value="${E()(p.daily_quota_limit ?? 100000)}"></div>
            </div>
            <div class="switch-row"><span class="font-black text-xs">Enabled (Active in Routing Pool)</span><input id="pxEnabled" type="checkbox" class="w-5 h-5 accent-blue-600" ${p.enabled !== false ? "checked" : ""}></div>
            <div><label class="font-black text-[11px]">Notes</label><input id="pxNotes" class="inp mt-1" value="${E()(p.notes || "")}" placeholder="e.g. Account #1 + 10-min Keep-Alive Cron"></div>`;

        const footer = `
            <button onclick="RajOS.closeModal()" class="btn-sec px-4 py-2 text-xs">Cancel</button>
            <button onclick="RajDash.saveProxy()" class="btn-p px-5 py-2 text-xs">💾 Save Proxy</button>`;
        RajOS.openModal(proxyId ? "✏️ Edit Cloudflare Proxy" : "☁️ Add New Cloudflare Proxy", body, footer);
    }

    async function saveProxy() {
        const r = await RajOS.api("/api/v1/admin/proxies", "POST", {
            proxy_id: document.getElementById("pxId").value.trim(),
            name: document.getElementById("pxName").value.trim(),
            url: document.getElementById("pxUrl").value.trim(),
            proxy_type: document.getElementById("pxType").value,
            request_format: document.getElementById("pxFmt").value,
            custom_template: document.getElementById("pxCustomTpl").value.trim(),
            access_key: document.getElementById("pxKey").value.trim(),
            priority: parseInt(document.getElementById("pxPriority").value, 10) || 1,
            daily_quota_limit: parseInt(document.getElementById("pxQuota").value, 10) || 100000,
            enabled: document.getElementById("pxEnabled").checked,
            notes: document.getElementById("pxNotes").value.trim()
        });
        if (r.ok) {
            RajOS.closeModal();
            RajOS.toast("✅ Cloudflare Proxy Saved!", "success");
            RajOS.refreshCurrent();
        } else {
            RajOS.toast(r.data?.errors?.join(", ") || r.data?.message || "Save failed", "error");
        }
    }

    async function pingSingleProxy(proxyId) {
        RajOS.toast("⚡ Pinging worker...", "info");
        const r = await RajOS.api("/api/v1/admin/proxies/test", "POST", { proxy_id: proxyId });
        const res = r.data?.result;
        if (res && res.ok) RajOS.toast(`✅ ${res.name}: HEALTHY (${res.latency_ms} ms)`, "success");
        else RajOS.toast(`❌ Ping failed: ${res?.error || r.data?.message || "Unreachable"}`, "error");
        RajOS.refreshCurrent();
    }

    async function deleteProxy(proxyId) {
        const c = await RajOS.confirmAction({ title: "Delete Proxy?", msg: "Delete this Cloudflare Worker from pool?", okLabel: "Delete" });
        if (!c.ok) return;
        const r = await RajOS.api(`/api/v1/admin/proxies/${encodeURIComponent(proxyId)}`, "DELETE");
        if (r.ok) { RajOS.toast("🗑 Proxy deleted", "info"); RajOS.refreshCurrent(); }
    }

    // =====================================================================
    // MODULE 3: TERMUX FLEET, 1-CLICK PORTABLE ZIP KIT & REMOTE CONTROLS
    // =====================================================================
    RajOS.registerModule("termux_fleet", async (ws) => {
        const r = await RajOS.api("/api/v1/admin/termux/fleet");
        if (!r.ok) {
            ws.innerHTML = `<div class="glass rounded-2xl p-5 text-rose-700 text-xs font-bold">${E()(r.data?.message || "Failed to load Termux Fleet")}</div>`;
            return;
        }
        const d = r.data;
        _cache.termuxFleet = d;
        const wc = d.termux_global || {};
        const sg = d.size_guard || {};
        const proxies = d.available_proxies || [];
        const selPids = new Set(wc.selected_proxy_ids || []);
        const fallbackStr = Array.isArray(wc.alt_link_fallback_chain) ? wc.alt_link_fallback_chain.join(", ") : "1080p, 720p, 480p, download_links, file_link, alt_proxy";

        RajOS.setHeader(
            "Raj Master OS / Archiver / Portable Termux Fleet",
            "📱 Termux Fleet, 1-Click Portable Kit & Multi-Proxy Controls",
            `<button onclick="RajDash.downloadTermuxKit('zip')" class="btn-p px-4 py-2 text-xs">📦 1-Click Download Full ZIP Kit</button>`
        );

        ws.innerHTML = `
            <!-- 1-CLICK PORTABLE TERMUX KIT DOWNLOADER (ANY NEW ANDROID PHONE) -->
            <div class="glass rounded-2xl p-5 space-y-4 border-2 border-emerald-200">
                <div class="flex flex-wrap justify-between items-center gap-2 border-b border-sky-200 pb-3">
                    <div>
                        <h3 class="font-black text-base text-emerald-800">📦 1-Click Portable Termux Kit (Kisi Bhi Naye Mobile Mein Chalayein)</h3>
                        <p class="text-[11px] font-bold text-slate-600">
                            Naye mobile ke liye 1 click mein poora ZIP (<code>raj_worker.py</code> + <code>requirements.txt</code> + <code>setup.sh</code> + fresh revocable <code>worker_pair.json</code>) download karein.
                        </p>
                    </div>
                    <span class="pill ${d.worker_script_bundled ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900"}">
                        ${d.worker_script_bundled ? "✅ Worker Bundled" : "⏳ Add Phase 4 raj_worker.py"}
                    </span>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                    <div class="sm:col-span-5">
                        <label class="text-[11px] font-black text-slate-700">New Android Device Label</label>
                        <input id="tkDeviceLabel" class="inp mt-1" placeholder="e.g. Poco-X6-Termux or Backup-Phone-2">
                    </div>
                    <div class="sm:col-span-7 flex flex-wrap gap-2">
                        <button onclick="RajDash.downloadTermuxKit('zip')" class="btn-p px-4 py-2.5 text-xs">📦 Download Complete ZIP</button>
                        <button onclick="RajDash.downloadTermuxKit('raj_worker.py')" class="btn-sec px-3 py-2.5 text-xs">🐍 raj_worker.py</button>
                        <button onclick="RajDash.downloadTermuxKit('requirements.txt')" class="btn-sec px-3 py-2.5 text-xs">📄 requirements.txt</button>
                        <button onclick="RajDash.downloadTermuxKit('setup.sh')" class="btn-sec px-3 py-2.5 text-xs">⚡ setup.sh</button>
                        <button onclick="RajDash.downloadTermuxKit('worker_pair.json')" class="btn-sec px-3 py-2.5 text-xs">🔑 Pair JSON</button>
                    </div>
                </div>
            </div>

            <!-- REMOTE TERMUX ENGINE, MULTI-PROXY (1/2/4), SEGMENTS & FALLBACK CONTROLS -->
            <div class="glass rounded-2xl p-5 space-y-4">
                <div class="flex flex-wrap justify-between items-center gap-2 border-b border-sky-200 pb-3">
                    <div>
                        <h3 class="font-black text-base">🎛️ Remote Termux Engine, Multi-Proxy &amp; Segment Controls</h3>
                        <p class="text-[11px] font-bold text-slate-500">Yahan se badla hua har setting Termux phone par live sync ho jata hai (bina Termux restart kiye)</p>
                    </div>
                    <button onclick="RajDash.saveTermuxControls()" class="btn-p px-5 py-2 text-xs">💾 Save All Worker Settings</button>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div class="switch-row border-red-200 bg-red-50/50">
                        <span class="text-xs font-black text-red-800">▶️ YouTube Uploader</span>
                        <input id="tmYtOn" type="checkbox" class="w-5 h-5 accent-red-600" ${wc.yt_worker_enabled !== false ? "checked" : ""}>
                    </div>
                    <div class="switch-row border-sky-200 bg-sky-50/50">
                        <span class="text-xs font-black text-sky-900">✈️ Telegram Uploader</span>
                        <input id="tmTgOn" type="checkbox" class="w-5 h-5 accent-blue-600" ${wc.tg_worker_enabled !== false ? "checked" : ""}>
                    </div>
                    <div class="switch-row">
                        <span class="text-xs font-black">🔒 1-Time Silent WakeLock</span>
                        <input id="tmWakeLock" type="checkbox" class="w-5 h-5 accent-blue-600" ${wc.silent_wakelock_once !== false ? "checked" : ""}>
                    </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    <div>
                        <label class="font-extrabold text-slate-600">Master Worker State</label>
                        <select id="tmState" class="inp mt-1">
                            <option value="RUNNING" ${(wc.state || "RUNNING") === "RUNNING" ? "selected" : ""}>▶️ RUNNING</option>
                            <option value="PAUSED" ${wc.state === "PAUSED" ? "selected" : ""}>⏸ PAUSED</option>
                        </select>
                    </div>
                    <div>
                        <label class="font-extrabold text-slate-600">Multi-Proxy Strategy</label>
                        <select id="tmProxyMode" class="inp mt-1">
                            <option value="round_robin" ${(wc.proxy_mode || "round_robin") === "round_robin" ? "selected" : ""}>⚡ Round-Robin Parallel (2x-4x Fast)</option>
                            <option value="failover" ${wc.proxy_mode === "failover" ? "selected" : ""}>🛡️ Strict Failover (1 → 2 → 3 → 4)</option>
                            <option value="single" ${wc.proxy_mode === "single" ? "selected" : ""}>1️⃣ Single Primary Proxy</option>
                        </select>
                    </div>
                    <div>
                        <label class="font-extrabold text-slate-600">Active Proxies Count (1 / 2 / 4+)</label>
                        <input id="tmProxyCount" type="number" min="1" max="10" class="inp mt-1" value="${E()(wc.active_proxy_count ?? 2)}">
                    </div>
                    <div>
                        <label class="font-extrabold text-slate-600">Parallel Segment Threads (2–32)</label>
                        <input id="tmThreads" type="number" min="2" max="32" class="inp mt-1" value="${E()(wc.download_threads ?? 12)}">
                    </div>
                    <div>
                        <label class="font-extrabold text-slate-600">Segment Batch Chunk Size</label>
                        <input id="tmChunk" type="number" min="10" max="500" class="inp mt-1" value="${E()(wc.segment_chunk_size ?? 100)}">
                    </div>
                    <div>
                        <label class="font-extrabold text-slate-600">Segment Timeout (Sec)</label>
                        <input id="tmTimeout" type="number" min="8" max="60" class="inp mt-1" value="${E()(wc.segment_timeout_sec ?? 25)}">
                    </div>
                    <div>
                        <label class="font-extrabold text-slate-600">Max Retries Per Segment</label>
                        <input id="tmRetries" type="number" min="1" max="10" class="inp mt-1" value="${E()(wc.segment_max_retries ?? 4)}">
                    </div>
                    <div>
                        <label class="font-extrabold text-rose-700">Skip Stuck Lecture ID</label>
                        <input id="tmSkipId" class="inp mt-1 font-mono" value="${E()(wc.skip_lecture_id || "")}" placeholder="e.g. 380188">
                    </div>
                </div>

                <!-- Multi-Proxy Checklist -->
                <div class="p-3.5 rounded-2xl bg-sky-50 border border-sky-200 space-y-2 text-xs">
                    <div class="font-black text-sky-900">☁️ Select Cloudflare Proxies For Termux Pool (Blank = Auto Use Top Enabled Proxies)</div>
                    <div class="flex flex-wrap gap-2">
                        ${proxies.map(p => `
                            <label class="px-3 py-1.5 rounded-xl bg-white border border-sky-200 flex items-center gap-2 cursor-pointer font-bold">
                                <input type="checkbox" class="tm-proxy-chk accent-blue-600" value="${E()(p.proxy_id)}" ${selPids.has(p.proxy_id) ? "checked" : ""}>
                                <span>#${p.priority} ${E()(p.name)}</span>
                            </label>`).join("") || `<span class="text-slate-500 font-bold">Pehle Cloudflare Proxies section mein 2-4 workers add karein.</span>`}
                    </div>
                </div>

                <!-- Alternative Link Fallback Chain + Device & 2GB Guards -->
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
                    <div class="p-3.5 rounded-2xl bg-white border border-sky-200 space-y-2">
                        <label class="font-black">🔁 Alternative Link Auto-Fallback Chain (Comma-Separated Priority Order)</label>
                        <input id="tmFallbackChain" class="inp font-mono" value="${E()(fallbackStr)}">
                        <div class="grid grid-cols-2 gap-2 pt-1">
                            <div class="switch-row"><span class="font-bold">💾 Storage Guard</span><input id="tmStGuard" type="checkbox" class="w-4 h-4 accent-blue-600" ${wc.storage_guard_enabled !== false ? "checked" : ""}></div>
                            <div><input id="tmMinGb" type="number" step="0.5" class="inp" value="${E()(wc.min_free_gb ?? 2.0)}" title="Min Free GB"></div>
                            <div class="switch-row"><span class="font-bold">🔋 Battery Guard</span><input id="tmBatGuard" type="checkbox" class="w-4 h-4 accent-blue-600" ${wc.battery_guard_enabled !== false ? "checked" : ""}></div>
                            <div><input id="tmMinBat" type="number" class="inp" value="${E()(wc.min_battery_pct ?? 15)}" title="Min Battery %"></div>
                        </div>
                    </div>

                    <div class="p-3.5 rounded-2xl bg-white border border-sky-200 space-y-2">
                        <div class="switch-row">
                            <span class="font-black">📦 2 GB Telegram Size Guard</span>
                            <input id="sgEnabled" type="checkbox" class="w-5 h-5 accent-blue-600" ${sg.enabled !== false ? "checked" : ""}>
                        </div>
                        <div class="grid grid-cols-2 gap-2">
                            <div>
                                <label class="font-bold text-[11px]">Max Size Cap (MB)</label>
                                <input id="sgMaxMb" type="number" min="200" max="1990" class="inp mt-1" value="${E()(sg.max_mb ?? 1950)}">
                            </div>
                            <div>
                                <label class="font-bold text-[11px]">Action Above Limit</label>
                                <select id="sgMode" class="inp mt-1">
                                    <option value="split" ${(sg.mode || "split") === "split" ? "selected" : ""}>Auto-Split (Lossless Parts)</option>
                                    <option value="compress" ${sg.mode === "compress" ? "selected" : ""}>FFmpeg Smart Compress</option>
                                </select>
                            </div>
                        </div>
                        <button onclick="RajDash.saveSizeGuard()" class="btn-sec w-full py-1.5 text-[11px]">💾 Save 2 GB Guard</button>
                    </div>
                </div>
            </div>

            <!-- PAIRED TERMUX DEVICES FLEET -->
            <div class="glass rounded-2xl p-5 space-y-3">
                <div class="flex justify-between items-center border-b border-sky-200 pb-2">
                    <h3 class="font-black text-base">📲 Paired Android Devices (${(d.devices || []).length})</h3>
                    <button onclick="RajDash.pairDeviceQuick()" class="btn-sec px-3 py-1.5 text-xs">+ Generate Pair Token</button>
                </div>
                <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                    ${(d.devices || []).map(dev => `
                        <div class="p-4 rounded-2xl bg-white border-2 ${dev.revoked ? "border-rose-200 opacity-65" : (dev.online ? "border-emerald-300" : "border-sky-200")} space-y-2 text-xs">
                            <div class="flex justify-between items-center gap-2">
                                <div class="font-black truncate">📱 ${E()(dev.label)}</div>
                                ${P()(dev.revoked ? "REVOKED" : (dev.online ? (dev.status || "ONLINE") : "OFFLINE"))}
                            </div>
                            <div class="font-mono text-[10px] text-slate-500">ID: ${E()(dev.worker_id)} • Token: ${E()(dev.token_hint || "***")}</div>
                            <div class="text-[11px] font-bold text-slate-700 truncate">${E()(dev.current_task || "Idle")}</div>
                            <div class="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                                <div class="h-full bg-emerald-500" style="width:${dev.online ? (dev.progress || 10) : 0}%"></div>
                            </div>
                            <div class="flex flex-wrap gap-1.5 text-[10px] font-black text-slate-600">
                                <span>💾 ${dev.free_gb ?? "--"} GB</span>
                                <span>🔋 ${dev.battery_pct ?? "--"}%</span>
                                <span>☁️ ${E()(dev.active_proxy_mode || "--")}</span>
                                <span>⏱ ${dev.seconds_ago != null ? dev.seconds_ago + "s ago" : "Never"}</span>
                            </div>
                            <div class="flex gap-1.5 pt-1">
                                <button onclick="RajDash.revokeDevice('${E()(dev.worker_id)}', ${!dev.revoked}, false)"
                                        class="flex-1 py-1.5 rounded-xl font-black text-[11px] border-0 cursor-pointer ${dev.revoked ? "bg-emerald-600 text-white" : "bg-amber-500 text-white"}">
                                    ${dev.revoked ? "♻️ Re-Enable" : "🚫 Revoke"}
                                </button>
                                <button onclick="RajDash.revokeDevice('${E()(dev.worker_id)}', true, true)" class="btn-danger px-2.5 py-1.5 text-[11px]">🗑</button>
                            </div>
                        </div>`).join("") || `<div class="col-span-full p-5 rounded-xl bg-sky-50 text-center text-xs font-bold text-slate-600">Koi paired device nahi hai. Upar "Download Complete ZIP" dabate hi auto-pair ho jayega.</div>`}
                </div>
            </div>`;
    });

    function downloadTermuxKit(fileMode) {
        const lbl = encodeURIComponent((document.getElementById("tkDeviceLabel")?.value || "").trim() || `Android-Termux-${Date.now() % 10000}`);
        const base = encodeURIComponent(RajOS.state.apiBase);
        const fnameMap = { zip: "Raj_Termux_Kit.zip", "raj_worker.py": "raj_worker.py", "requirements.txt": "requirements.txt", "setup.sh": "setup.sh", "worker_pair.json": "worker_pair.json" };
        RajOS.downloadFile(`/api/v1/admin/termux/download-kit?file=${encodeURIComponent(fileMode)}&label=${lbl}&backend_url=${base}`, fnameMap[fileMode] || "Raj_Termux_Kit.zip");
        if (fileMode === "zip" || fileMode === "worker_pair.json") {
            setTimeout(() => RajOS.refreshCurrent(), 1500);
        }
    }

    async function pairDeviceQuick() {
        const label = (document.getElementById("tkDeviceLabel")?.value || "").trim() || "New Termux Phone";
        const r = await RajOS.api("/api/v1/admin/termux/pair", "POST", { label, backend_url: RajOS.state.apiBase });
        if (!r.ok) return RajOS.toast(r.data?.message || "Pair failed", "error");
        const jsonTxt = RajOS.fmtJson(r.data.pair_json);
        RajOS.openModal(
            "🔑 Fresh Termux worker_pair.json",
            `<p class="font-bold text-slate-600">Is JSON ko naye mobile ke <code>worker_pair.json</code> mein save karein (yeh token sirf ek baar dikhta hai):</p>
             <pre class="code-box">${E()(jsonTxt)}</pre>`,
            `<button onclick='RajOS.copy(${JSON.stringify(jsonTxt)}, "worker_pair.json copied!")' class="btn-p px-4 py-2 text-xs">📋 Copy JSON</button>
             <button onclick="RajOS.closeModal()" class="btn-sec px-4 py-2 text-xs">Done</button>`
        );
        RajOS.refreshCurrent();
    }

    async function revokeDevice(wid, revoked, del) {
        const c = await RajOS.confirmAction({
            title: del ? "Delete Paired Device?" : (revoked ? "Revoke Worker Token?" : "Re-Enable Worker?"),
            msg: del ? `Remove device ${wid} permanently?` : `Update access for ${wid}?`,
            okLabel: del ? "Delete" : "Confirm"
        });
        if (!c.ok) return;
        const r = await RajOS.api("/api/v1/admin/termux/revoke", "POST", { worker_id: wid, revoked, delete: del });
        RajOS.toast(r.data?.message || "Updated", r.ok ? "success" : "error");
        RajOS.refreshCurrent();
    }

    async function saveTermuxControls() {
        const selectedPids = [];
        document.querySelectorAll(".tm-proxy-chk:checked").forEach(el => selectedPids.push(el.value));
        const chain = (document.getElementById("tmFallbackChain").value || "")
            .split(",").map(x => x.trim()).filter(Boolean);

        const r = await RajOS.api("/api/v1/admin/termux/control", "POST", {
            state: document.getElementById("tmState").value,
            yt_worker_enabled: document.getElementById("tmYtOn").checked,
            tg_worker_enabled: document.getElementById("tmTgOn").checked,
            silent_wakelock_once: document.getElementById("tmWakeLock").checked,
            proxy_mode: document.getElementById("tmProxyMode").value,
            active_proxy_count: parseInt(document.getElementById("tmProxyCount").value, 10) || 2,
            selected_proxy_ids: selectedPids,
            download_threads: parseInt(document.getElementById("tmThreads").value, 10) || 12,
            segment_chunk_size: parseInt(document.getElementById("tmChunk").value, 10) || 100,
            segment_timeout_sec: parseInt(document.getElementById("tmTimeout").value, 10) || 25,
            segment_max_retries: parseInt(document.getElementById("tmRetries").value, 10) || 4,
            skip_lecture_id: document.getElementById("tmSkipId").value.trim(),
            alt_link_fallback_chain: chain,
            storage_guard_enabled: document.getElementById("tmStGuard").checked,
            min_free_gb: parseFloat(document.getElementById("tmMinGb").value) || 2.0,
            battery_guard_enabled: document.getElementById("tmBatGuard").checked,
            min_battery_pct: parseInt(document.getElementById("tmMinBat").value, 10) || 15
        });
        RajOS.toast(r.data?.message || "Saved", r.ok ? "success" : "error");
    }

    async function saveSizeGuard() {
        const r = await RajOS.api("/api/v1/admin/settings", "POST", {
            size_guard: {
                enabled: document.getElementById("sgEnabled").checked,
                max_mb: parseInt(document.getElementById("sgMaxMb").value, 10) || 1950,
                mode: document.getElementById("sgMode").value
            }
        });
        RajOS.toast(r.ok ? "✅ 2 GB Size Guard Saved!" : (r.data?.message || "Failed"), r.ok ? "success" : "error");
    }

    // =====================================================================
    // MODULE 4: YOUTUBE QUOTA RENEWAL, CHANNEL STORAGE, TG BOTS & RESTORE
    // =====================================================================
    RajOS.registerModule("yt_tg_analytics", async (ws, opts = {}) => {
        if (opts.tab) _cache.ytTab = opts.tab;
        const tab = _cache.ytTab || "analytics";

        RajOS.setHeader(
            "Raj Master OS / Archiver / YT Quota & Telegram Storage",
            "📈 YouTube Quota Renewal, TG Multi-Bot Pool & 1-Click Restore",
            `<button onclick="RajOS.refreshCurrent()" class="btn-p px-3.5 py-2 text-xs">🔄 Refresh Stats</button>`
        );

        const tabsBar = `
            <div class="flex gap-2 overflow-x-auto pb-1">
                <button onclick="RajOS.openModule('yt_tg_analytics',{tab:'analytics'})" class="subtab-btn ${tab === "analytics" ? "active" : ""}">📈 YT Quota &amp; Channel Storage</button>
                <button onclick="RajOS.openModule('yt_tg_analytics',{tab:'bots'})" class="subtab-btn ${tab === "bots" ? "active" : ""}">🤖 TG Core &amp; Multi-Bot Pool</button>
                <button onclick="RajOS.openModule('yt_tg_analytics',{tab:'captions'})" class="subtab-btn ${tab === "captions" ? "active" : ""}">📝 Captions &amp; Inline Buttons</button>
                <button onclick="RajOS.openModule('yt_tg_analytics',{tab:'restore'})" class="subtab-btn ${tab === "restore" ? "active" : ""}">♻️ 1-Click Channel Restore</button>
            </div>`;

        if (tab === "analytics") {
            const r = await RajOS.api("/api/v1/admin/analytics/channels");
            const an = (r.data && r.data.analytics) || {};
            const t = an.totals || {};
            const qr = an.quota_reset || {};
            const ytList = an.yt_channels || [];
            const tgList = an.tg_channels || [];
            _cache.ytChannels = {};
            ytList.forEach(ch => { _cache.ytChannels[ch.client_key] = ch; });

            ws.innerHTML = `${tabsBar}
                <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    <div class="glass rounded-2xl p-3.5 text-center">
                        <div class="text-[10px] font-black uppercase text-slate-500">YT Quota Renew</div>
                        <div class="text-lg font-black text-amber-700 mt-1">${E()(qr.remaining_text || "--")}</div>
                        <div class="text-[10px] font-bold text-slate-500 truncate">${E()(qr.reset_ist || "")}</div>
                    </div>
                    <div class="glass rounded-2xl p-3.5 text-center">
                        <div class="text-[10px] font-black uppercase text-slate-500">YT Videos</div>
                        <div class="text-lg font-black text-red-600 mt-1">${t.yt_videos || 0}</div>
                        <div class="text-[10px] font-bold text-slate-500">${t.yt_channels_count || 0} Channel(s)</div>
                    </div>
                    <div class="glass rounded-2xl p-3.5 text-center">
                        <div class="text-[10px] font-black uppercase text-slate-500">YT Storage</div>
                        <div class="text-lg font-black text-rose-600 mt-1">${t.yt_gb || 0} GB</div>
                        <div class="text-[10px] font-bold text-slate-500">${t.yt_mb || 0} MB</div>
                    </div>
                    <div class="glass rounded-2xl p-3.5 text-center">
                        <div class="text-[10px] font-black uppercase text-slate-500">TG Videos / PDFs</div>
                        <div class="text-lg font-black text-sky-600 mt-1">${t.tg_videos || 0} / ${t.tg_pdfs || 0}</div>
                        <div class="text-[10px] font-bold text-slate-500">${t.tg_channels_count || 0} Channel(s)</div>
                    </div>
                    <div class="glass rounded-2xl p-3.5 text-center">
                        <div class="text-[10px] font-black uppercase text-slate-500">TG Storage</div>
                        <div class="text-lg font-black text-blue-700 mt-1">${t.tg_gb || 0} GB</div>
                        <div class="text-[10px] font-bold text-slate-500">${t.tg_mb || 0} MB</div>
                    </div>
                    <div class="glass rounded-2xl p-3.5 text-center">
                        <div class="text-[10px] font-black uppercase text-slate-500">Drive PDFs</div>
                        <div class="text-lg font-black text-emerald-700 mt-1">${t.drive_pdf_mb || 0} MB</div>
                        <div class="text-[10px] font-bold text-slate-500">Google Drive</div>
                    </div>
                </div>

                <div class="glass rounded-2xl p-5 space-y-3">
                    <h3 class="font-black text-sm text-red-700">▶️ YouTube Channels — Daily Uploads, Quota &amp; Storage</h3>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        ${ytList.map(ch => {
                            const limPct = Math.min(100, Math.round(((ch.today_uploads || 0) / Math.max(1, ch.daily_limit_est || 15)) * 100));
                            return `
                            <div class="p-4 rounded-2xl bg-white border-2 border-sky-200 space-y-2 text-xs">
                                <div class="flex justify-between items-start gap-2">
                                    <div class="min-w-0">
                                        <div class="font-black text-sm truncate">▶️ ${E()(ch.channel_title)}</div>
                                        <div class="font-mono text-[10px] text-slate-500">${E()(ch.client_key)}</div>
                                    </div>
                                    ${P()(ch.status)}
                                </div>
                                <div class="grid grid-cols-3 gap-2 text-center font-black text-[11px]">
                                    <div class="p-1.5 rounded-xl bg-sky-50">Today: ${ch.today_uploads}/${ch.daily_limit_est}</div>
                                    <div class="p-1.5 rounded-xl bg-emerald-50 text-emerald-800">Left: ~${ch.remaining_uploads_est}</div>
                                    <div class="p-1.5 rounded-xl bg-indigo-50 text-indigo-800">Total: ${ch.total_videos} vid</div>
                                </div>
                                <div class="space-y-1">
                                    <div class="flex justify-between text-[10px] font-black"><span>Daily Upload Usage (${ch.today_mb} MB)</span><span>${limPct}%</span></div>
                                    <div class="w-full h-2 bg-slate-200 rounded-full overflow-hidden"><div class="h-full ${limPct >= 95 ? "bg-rose-600" : "bg-red-500"}" style="width:${limPct}%"></div></div>
                                    <div class="flex justify-between text-[10px] font-black"><span>API Quota Units (${ch.today_quota_units}/${ch.daily_quota_cap})</span><span>${ch.quota_used_pct}%</span></div>
                                    <div class="w-full h-2 bg-slate-200 rounded-full overflow-hidden"><div class="h-full bg-amber-500" style="width:${ch.quota_used_pct}%"></div></div>
                                </div>
                                <div class="p-2 rounded-xl bg-slate-50 text-[11px] font-bold space-y-0.5">
                                    <div>💾 Storage: <b class="text-blue-700">${ch.total_gb} GB</b> (${ch.total_mb} MB)</div>
                                    <div>⏰ Renews: <b class="text-amber-800">${E()(ch.next_renew_ist)}</b> (${E()(ch.cooldown_remaining_text)})</div>
                                    ${ch.last_error ? `<div class="text-rose-600">⚠️ ${E()(ch.last_error)}</div>` : ""}
                                </div>
                                ${ch.client_key !== "legacy_untracked" ? `<button onclick="RajDash.openYtMetaModal('${E()(ch.client_key)}')" class="btn-sec w-full py-1.5 text-[11px]">✏️ Edit Daily Limit / Quota Cap</button>` : ""}
                            </div>`;
                        }).join("") || `<div class="col-span-full p-4 rounded-xl bg-sky-50 text-xs font-bold text-slate-600">Termux worker upload karte hi har YouTube channel ka live quota aur GB storage yahan dikhega.</div>`}
                    </div>
                </div>

                <div class="glass rounded-2xl p-5 space-y-3">
                    <h3 class="font-black text-sm text-sky-800">✈️ Telegram Channels — Videos, PDFs &amp; Storage</h3>
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
                        ${tgList.map(tc => `
                            <div class="p-3.5 rounded-2xl bg-white border border-sky-200 space-y-2 text-xs">
                                <div class="font-black font-mono text-sky-800 truncate">✈️ ${E()(tc.channel_id)}</div>
                                <div class="grid grid-cols-3 gap-1.5 text-center font-black text-[11px]">
                                    <div class="p-1.5 rounded-xl bg-sky-50">🎬 ${tc.videos}</div>
                                    <div class="p-1.5 rounded-xl bg-teal-50">📄 ${tc.pdfs}</div>
                                    <div class="p-1.5 rounded-xl bg-indigo-50">💾 ${tc.total_gb} GB</div>
                                </div>
                                ${(tc.courses && tc.courses.length) ? `<div class="text-[10px] font-bold text-slate-600 truncate">🎓 ${E()(tc.courses.join(", "))}</div>` : ""}
                            </div>`).join("") || `<div class="col-span-full p-4 rounded-xl bg-sky-50 text-xs font-bold text-slate-600">Abhi koi Telegram upload record nahi hai.</div>`}
                    </div>
                </div>`;
            return;
        }

        if (tab === "bots") {
            const [sRes, bRes] = await Promise.all([RajOS.api("/api/v1/admin/settings"), RajOS.api("/api/v1/admin/tg-bots")]);
            const tc = (sRes.data?.settings?.telegram_core) || {};
            const bots = (bRes.data && bRes.data.bots) || [];
            _cache.tgBots = {};
            bots.forEach(b => { _cache.tgBots[b.bot_id] = b; });

            ws.innerHTML = `${tabsBar}
                <div class="glass rounded-2xl p-5 space-y-4">
                    <div class="flex justify-between items-center border-b border-sky-200 pb-2.5">
                        <h3 class="font-black text-base">✈️ Telegram Core &amp; Topic-Wise Index Config</h3>
                        <button onclick="RajDash.saveTgCore()" class="btn-p px-4 py-2 text-xs">💾 Save TG Core</button>
                    </div>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        <div class="switch-row"><span class="text-xs font-black">✈️ Enable Telegram Backup</span><input id="tgEn" type="checkbox" class="w-5 h-5 accent-blue-600" ${tc.enabled !== false ? "checked" : ""}></div>
                        <div class="switch-row"><span class="text-xs font-black">📦 Auto-Forward to Master Channel</span><input id="tgAutoFwd" type="checkbox" class="w-5 h-5 accent-blue-600" ${tc.auto_forward_master !== false ? "checked" : ""}></div>
                        <div class="switch-row"><span class="text-xs font-black">📌 Topic-Wise Pinned Index</span><input id="tgTopIdx" type="checkbox" class="w-5 h-5 accent-blue-600" ${tc.topic_pinned_index !== false ? "checked" : ""}></div>
                        <div class="switch-row"><span class="text-xs font-black">🔢 Sequential Auto-Indexing</span><input id="tgSeqIdx" type="checkbox" class="w-5 h-5 accent-blue-600" ${tc.sequential_indexing !== false ? "checked" : ""}></div>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                        <div><label class="font-bold">Pyrogram API_ID</label><input id="tgApiId" class="inp mt-1" value="${E()(tc.api_id || "")}"></div>
                        <div><label class="font-bold">Pyrogram API_HASH</label><input id="tgApiHash" class="inp mt-1 font-mono" value="${E()(tc.api_hash || "")}"></div>
                        <div><label class="font-bold">Global Upload Mode</label>
                            <select id="tgMode" class="inp mt-1">
                                <option value="both" ${(tc.global_upload_mode || "both") === "both" ? "selected" : ""}>Both (YT + TG)</option>
                                <option value="only_tg" ${tc.global_upload_mode === "only_tg" ? "selected" : ""}>Only Telegram</option>
                                <option value="only_yt" ${tc.global_upload_mode === "only_yt" ? "selected" : ""}>Only YouTube</option>
                            </select>
                        </div>
                        <div><label class="font-bold">Master Backup Channel ID (-100...)</label><input id="tgMasterCh" class="inp mt-1 font-mono" value="${E()(tc.master_backup_channel_id || "")}"></div>
                        <div class="sm:col-span-2"><label class="font-bold">Admin Telegram Chat IDs (Comma-separated for Alerts &amp; JSON Backups)</label><input id="tgAdminIds" class="inp mt-1 font-mono" value="${E()(tc.admin_chat_ids || "")}"></div>
                    </div>
                </div>

                <div class="glass rounded-2xl p-5 space-y-4">
                    <div class="flex justify-between items-center border-b border-sky-200 pb-2.5">
                        <h3 class="font-black text-base">🤖 Multi-Bot Anti-Flood Rotation Pool (${bots.length})</h3>
                        <button onclick="RajDash.openTgBotModal()" class="btn-p px-3.5 py-2 text-xs">+ Add Bot Token</button>
                    </div>
                    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        ${bots.map(b => `
                            <div class="p-3.5 rounded-2xl bg-white border-2 ${b.active !== false ? "border-sky-200" : "border-slate-200 opacity-65"} space-y-2 text-xs">
                                <div class="flex justify-between items-center"><span class="font-black">#${b.order || 1} ${E()(b.label)}</span>${P()(b.active !== false ? "ACTIVE" : "PAUSED")}</div>
                                <div class="font-mono text-[10px] text-slate-500">${E()(b.token_masked || "***")}</div>
                                <div class="text-[11px] font-bold">📤 Uploads: ${b.uploads_count || 0} ${b.last_error ? `• ⚠️ ${E()(b.last_error)}` : ""}</div>
                                <div class="flex gap-1.5">
                                    <button onclick="RajDash.openTgBotModal('${E()(b.bot_id)}')" class="btn-sec flex-1 py-1 text-[11px]">✏️ Edit</button>
                                    <button onclick="RajDash.deleteTgBot('${E()(b.bot_id)}')" class="btn-danger px-2.5 py-1 text-[11px]">🗑</button>
                                </div>
                            </div>`).join("") || `<div class="col-span-full p-4 rounded-xl bg-amber-50 text-xs font-bold text-amber-900">Abhi koi Telegram Bot add nahi hai.</div>`}
                    </div>
                </div>`;
            return;
        }

        if (tab === "captions") {
            const sRes = await RajOS.api("/api/v1/admin/settings");
            const cap = sRes.data?.settings?.captions || {};
            const ib = sRes.data?.settings?.inline_buttons || { enabled: false, buttons: [] };
            ws.innerHTML = `${tabsBar}
                <div class="glass rounded-2xl p-5 space-y-4">
                    <div class="flex justify-between items-center border-b border-sky-200 pb-2.5">
                        <h3 class="font-black text-base">📝 Telegram Caption &amp; Inline Buttons Editor</h3>
                        <button onclick="RajDash.saveCaptionsAndButtons()" class="btn-p px-4 py-2 text-xs">💾 Save Templates</button>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div><label class="font-bold">Branding Tag</label><input id="capBrand" class="inp mt-1" value="${E()(cap.branding_tag || "RAJ OS")}"></div>
                        <div><label class="font-bold">Default Channel Link</label><input id="capLink" class="inp mt-1" value="${E()(cap.channel_link || "")}"></div>
                        <div><label class="font-bold">🎬 Video Caption Template</label><textarea id="capVid" rows="7" class="inp mt-1 font-mono">${E()(cap.video_template || "")}</textarea></div>
                        <div><label class="font-bold">📄 PDF Caption Template</label><textarea id="capPdf" rows="7" class="inp mt-1 font-mono">${E()(cap.pdf_template || "")}</textarea></div>
                    </div>
                    <div class="switch-row"><span class="text-xs font-black">🔘 Show Inline Buttons Under Telegram Uploads</span><input id="ibEn" type="checkbox" class="w-5 h-5 accent-blue-600" ${ib.enabled ? "checked" : ""}></div>
                    <div>
                        <label class="text-xs font-bold">Inline Buttons JSON (<code>[{"text":"🌐 Portal","url":"https://..."}]</code>)</label>
                        <textarea id="ibJson" rows="4" class="inp mt-1 font-mono">${E()(JSON.stringify(ib.buttons || [], null, 2))}</textarea>
                    </div>
                </div>`;
            return;
        }

        // tab === "restore"
        const rj = await RajOS.api("/api/v1/admin/restore-jobs");
        const jobs = (rj.data && rj.data.jobs) || [];
        ws.innerHTML = `${tabsBar}
            <div class="glass rounded-2xl p-5 space-y-4">
                <h3 class="font-black text-base">♻️ 1-Click Channel Restore (Zero-Data Copy From Master Backup)</h3>
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 text-xs items-end">
                    <div><label class="font-bold">Coaching Slug</label><input id="rstSlug" class="inp mt-1" value="${E()(RajOS.state.activeCoaching || "")}" placeholder="e.g. rwa"></div>
                    <div><label class="font-bold">Course ID</label><input id="rstCid" class="inp mt-1" placeholder="e.g. 542"></div>
                    <div><label class="font-bold">New Target Channel ID</label><input id="rstCh" class="inp mt-1 font-mono" placeholder="-1001234567890"></div>
                    <div><label class="font-bold">Optional Topic / Subject ID</label><input id="rstTopic" class="inp mt-1 font-mono" placeholder="Topic ID (optional)"></div>
                    <div><button onclick="RajDash.createRestoreJob()" class="btn-p w-full py-2.5 text-xs">🚀 Start Restore</button></div>
                </div>
                <div class="space-y-2 text-xs">
                    ${jobs.map(j => `
                        <div class="p-3 rounded-xl bg-sky-50 border border-sky-200 flex flex-wrap justify-between items-center gap-2">
                            <div>${P()(j.status)} <b class="ml-1">${E()(j.coaching_slug || "")} Course #${E()(j.course_id)} → ${E()(j.target_channel_id)}</b> ${j.error ? `<div class="text-rose-600 font-bold">${E()(j.error)}</div>` : ""}</div>
                            <div class="font-black text-emerald-700">${j.done_count || 0}/${j.total_count || 0} Copied • <span class="opacity-60">${E()(j.updated_at)}</span></div>
                        </div>`).join("") || `<div class="text-slate-500 font-bold">Abhi koi restore job nahi hai.</div>`}
                </div>
            </div>`;
    });

    function openYtMetaModal(ck) {
        const ch = _cache.ytChannels[ck] || {};
        RajOS.openModal(
            `▶️ Edit YT Limits: ${ck}`,
            `<input id="ymKey" type="hidden" value="${E()(ck)}">
             <div><label class="font-bold">Channel Title</label><input id="ymTitle" class="inp mt-1" value="${E()(ch.channel_title || ck)}"></div>
             <div><label class="font-bold">Daily Upload Limit Est.</label><input id="ymLim" type="number" class="inp mt-1" value="${E()(ch.daily_limit_est || 15)}"></div>
             <div><label class="font-bold">Daily API Quota Cap</label><input id="ymCap" type="number" class="inp mt-1" value="${E()(ch.daily_quota_cap || 10000)}"></div>`,
            `<button onclick="RajOS.closeModal()" class="btn-sec px-4 py-2 text-xs">Cancel</button>
             <button onclick="RajDash.saveYtMeta()" class="btn-p px-4 py-2 text-xs">💾 Save</button>`,
            "max-w-sm"
        );
    }

    async function saveYtMeta() {
        const r = await RajOS.api("/api/v1/admin/analytics/yt-channel/meta", "POST", {
            client_key: document.getElementById("ymKey").value,
            channel_title: document.getElementById("ymTitle").value.trim(),
            daily_limit_est: parseInt(document.getElementById("ymLim").value, 10) || 15,
            daily_quota_cap: parseInt(document.getElementById("ymCap").value, 10) || 10000
        });
        if (r.ok) { RajOS.closeModal(); RajOS.toast("✅ YT Limits Updated!", "success"); RajOS.refreshCurrent(); }
    }

    async function saveTgCore() {
        const r = await RajOS.api("/api/v1/admin/settings", "POST", {
            telegram_core: {
                enabled: document.getElementById("tgEn").checked,
                auto_forward_master: document.getElementById("tgAutoFwd").checked,
                topic_pinned_index: document.getElementById("tgTopIdx").checked,
                sequential_indexing: document.getElementById("tgSeqIdx").checked,
                api_id: document.getElementById("tgApiId").value.trim(),
                api_hash: document.getElementById("tgApiHash").value.trim(),
                global_upload_mode: document.getElementById("tgMode").value,
                master_backup_channel_id: document.getElementById("tgMasterCh").value.trim(),
                admin_chat_ids: document.getElementById("tgAdminIds").value.trim()
            }
        });
        RajOS.toast(r.ok ? "✅ Telegram Core Saved!" : (r.data?.message || "Save failed"), r.ok ? "success" : "error");
    }

    function openTgBotModal(botId = "") {
        const b = botId ? (_cache.tgBots[botId] || {}) : {};
        RajOS.openModal(
            botId ? "✏️ Edit Telegram Bot" : "🤖 Add Telegram Bot",
            `<input id="tbId" type="hidden" value="${E()(b.bot_id || "")}">
             <div><label class="font-bold">Bot Label</label><input id="tbLabel" class="inp mt-1" value="${E()(b.label || "")}" placeholder="Worker-Bot-1"></div>
             <div><label class="font-bold">Bot Token (Blank = Keep Existing)</label><input id="tbToken" class="inp mt-1 font-mono" placeholder="123456:ABC-DEF..."></div>
             <div><label class="font-bold">Priority Order</label><input id="tbOrder" type="number" class="inp mt-1" value="${E()(b.order ?? 1)}"></div>
             <div class="switch-row"><span class="font-black text-xs">Active in Rotation</span><input id="tbActive" type="checkbox" class="w-5 h-5 accent-blue-600" ${b.active !== false ? "checked" : ""}></div>`,
            `<button onclick="RajOS.closeModal()" class="btn-sec px-4 py-2 text-xs">Cancel</button>
             <button onclick="RajDash.saveTgBot()" class="btn-p px-4 py-2 text-xs">💾 Save Bot</button>`,
            "max-w-sm"
        );
    }

    async function saveTgBot() {
        const r = await RajOS.api("/api/v1/admin/tg-bots", "POST", {
            bot_id: document.getElementById("tbId").value.trim(),
            label: document.getElementById("tbLabel").value.trim(),
            token: document.getElementById("tbToken").value.trim(),
            order: parseInt(document.getElementById("tbOrder").value, 10) || 1,
            active: document.getElementById("tbActive").checked
        });
        if (r.ok) { RajOS.closeModal(); RajOS.toast("✅ Bot Saved!", "success"); RajOS.refreshCurrent(); }
        else RajOS.toast(r.data?.message || "Save failed", "error");
    }

    async function deleteTgBot(botId) {
        const c = await RajOS.confirmAction({ title: "Delete Bot?", msg: "Remove this Telegram Bot from rotation?", okLabel: "Delete" });
        if (!c.ok) return;
        const r = await RajOS.api("/api/v1/admin/tg-bots", "DELETE", { bot_id: botId });
        if (r.ok) { RajOS.toast("🗑 Bot Deleted", "info"); RajOS.refreshCurrent(); }
    }

    async function saveCaptionsAndButtons() {
        let buttons = [];
        try {
            buttons = JSON.parse(document.getElementById("ibJson").value || "[]");
            if (!Array.isArray(buttons)) throw new Error();
        } catch {
            return RajOS.toast("Inline Buttons valid JSON array hona chahiye!", "error");
        }
        const r = await RajOS.api("/api/v1/admin/settings", "POST", {
            captions: {
                branding_tag: document.getElementById("capBrand").value.trim(),
                channel_link: document.getElementById("capLink").value.trim(),
                video_template: document.getElementById("capVid").value,
                pdf_template: document.getElementById("capPdf").value
            },
            inline_buttons: { enabled: document.getElementById("ibEn").checked, buttons }
        });
        RajOS.toast(r.ok ? "✅ Captions & Buttons Saved!" : "Save failed", r.ok ? "success" : "error");
    }

    async function createRestoreJob() {
        const r = await RajOS.api("/api/v1/admin/restore-jobs", "POST", {
            coaching_slug: document.getElementById("rstSlug").value.trim(),
            course_id: document.getElementById("rstCid").value.trim(),
            target_channel_id: document.getElementById("rstCh").value.trim(),
            target_topic_id: document.getElementById("rstTopic").value.trim()
        });
        RajOS.toast(r.data?.message || "Done", r.ok ? "success" : "error");
        if (r.ok) RajOS.refreshCurrent();
    }

    return {
        toggleCoachingMaint,
        quickToggleEngine,
        ackAllAlerts,
        testAllProxiesQuick,
        openProxyModal,
        saveProxy,
        pingSingleProxy,
        deleteProxy,
        downloadTermuxKit,
        pairDeviceQuick,
        revokeDevice,
        saveTermuxControls,
        saveSizeGuard,
        openYtMetaModal,
        saveYtMeta,
        saveTgCore,
        openTgBotModal,
        saveTgBot,
        deleteTgBot,
        saveCaptionsAndButtons,
        createRestoreJob
    };
})();
