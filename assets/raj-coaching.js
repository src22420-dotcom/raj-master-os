// =========================================================================
// RAJ PROJECT — MASTER CONTROL OS | FILE 14/22: assets/raj-coaching.js
// Registers 4 Core Modules:
// 1. coachings      -> Per-Coaching Separate A-to-Z Folders + 1-Click Clone
// 2. custom_urls    -> Unlimited Custom URLs (Active/Disable/Redirect/PIN)
// 3. api_workbench  -> Built-In Mini-Postman Live API & Proxy Tester
// 4. cms_content    -> Course/Subject/Topic/Lecture CMS, QA & Dual Scanner
// =========================================================================

window.RajCoach = (function () {
    const E = () => RajOS.esc;
    const P = () => RajOS.statusPill;

    const _st = {
        coachingList: [],
        defaultTemplate: null,
        proxies: [],
        editingDoc: null,        // full coaching document being edited in memory
        editingTokens: [],
        editingRoutes: [],
        folderTab: "identity",   // identity | api | endpoints | proxies | portal_app | tokens
        activeEpKey: "my_courses",
        routesMap: {},
        wbResult: null,
        wbTab: "normalized",
        cms: {
            level: "courses",    // courses | subjects | topics | lectures
            coachingSlug: "",
            course: null,
            subject: null,
            topic: null,
            coursesMap: {},
            subjectsMap: {},
            topicsMap: {},
            lecturesMap: {}
        },
        scanPollTimer: null
    };

    function _stopScanPoll() {
        if (_st.scanPollTimer) {
            clearInterval(_st.scanPollTimer);
            _st.scanPollTimer = null;
        }
    }

    async function _ensureProxiesLoaded() {
        const r = await RajOS.api("/api/v1/admin/proxies");
        if (r.ok && Array.isArray(r.data.proxies)) _st.proxies = r.data.proxies;
        return _st.proxies;
    }

    function _cloneObj(o) {
        return JSON.parse(JSON.stringify(o || {}));
    }

    function _portalUrlForSlug(slug) {
        const base = window.location.href.split("?")[0].replace(/[^/]*$/, "");
        return `${base}portal.html?u=${encodeURIComponent(slug)}`;
    }

    // =====================================================================
    // MODULE 1: PER-COACHING SEPARATE FOLDERS (LIST + 6-TAB A-TO-Z EDITOR)
    // =====================================================================
    RajOS.registerModule("coachings", async (ws, opts = {}) => {
        _stopScanPoll();
        await _ensureProxiesLoaded();

        if (opts.createNew) {
            const listRes = await RajOS.api("/api/v1/admin/coachings");
            _st.defaultTemplate = (listRes.data && listRes.data.default_template) || {};
            _st.editingDoc = _cloneObj(_st.defaultTemplate);
            _st.editingDoc._isNew = true;
            _st.editingTokens = [];
            _st.editingRoutes = [];
            _st.folderTab = "identity";
            _st.activeEpKey = "my_courses";
            renderCoachingFolderEditor(ws);
            return;
        }

        if (opts.slug) {
            const r = await RajOS.api(`/api/v1/admin/coachings/${encodeURIComponent(opts.slug)}`);
            if (!r.ok || !r.data.coaching) {
                RajOS.toast(r.data?.message || "Coaching not found", "error");
                return RajOS.openModule("coachings");
            }
            _st.editingDoc = _cloneObj(r.data.coaching);
            _st.editingTokens = r.data.scanner_tokens || [];
            _st.editingRoutes = r.data.custom_routes || [];
            _st.folderTab = opts.tab || _st.folderTab || "identity";
            const eps = Object.keys(_st.editingDoc.endpoints || {});
            if (!eps.includes(_st.activeEpKey)) _st.activeEpKey = eps[0] || "my_courses";
            renderCoachingFolderEditor(ws);
            return;
        }

        // List all Coaching Folders
        const r = await RajOS.api("/api/v1/admin/coachings");
        if (!r.ok) {
            ws.innerHTML = `<div class="glass rounded-2xl p-6 text-rose-700 text-xs font-bold">${E()(r.data?.message || "Failed to load coachings")}</div>`;
            return;
        }
        _st.coachingList = r.data.coachings || [];
        _st.defaultTemplate = r.data.default_template || {};

        RajOS.setHeader(
            "Raj Master OS / Core / Coaching Folders",
            "🏫 Coaching Folders (Isolated A-to-Z Controls Per Coaching)",
            `<button onclick="RajOS.openModule('coachings',{createNew:true})" class="btn-p px-4 py-2 text-xs">+ Add New Coaching</button>`
        );

        ws.innerHTML = `
            <div class="glass rounded-2xl p-5 space-y-4">
                <p class="text-xs font-bold text-slate-600">
                    Har coaching ka apna alag isolated folder hai — API URL, Headers, Cookies, Crypto Keys, Endpoints, Cloudflare Proxy, Custom URLs, Token Vault, Portal UI aur Android APK Remote Policy sab yahan se live edit hota hai.
                </p>
                <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    ${_st.coachingList.map(c => {
                        const st = c.stats || {};
                        return `
                        <div class="p-4 rounded-2xl bg-white border-2 border-sky-200 hover:border-blue-500 transition space-y-3 text-xs">
                            <div class="flex items-start justify-between gap-2">
                                <div class="flex items-center gap-3 min-w-0 cursor-pointer" onclick="RajOS.openModule('coachings',{slug:'${E()(c.slug)}'})">
                                    <img src="${E()(c.logo_url || 'https://placehold.co/64x64/0284c7/ffffff?text=' + encodeURIComponent((c.name || 'C').slice(0, 2)))}"
                                         onerror="this.src='https://placehold.co/64x64/0284c7/ffffff?text=C'"
                                         class="w-12 h-12 rounded-xl object-cover shrink-0 border border-sky-200">
                                    <div class="min-w-0">
                                        <div class="font-black text-sm truncate">${E()(c.name)}</div>
                                        <div class="font-mono text-[10px] text-slate-500 truncate">${E()(c.slug)} • ${E()(c.api_config?.adapter_type || "custom")}</div>
                                    </div>
                                </div>
                                ${P()(c.status)}
                            </div>

                            <div class="font-mono text-[10px] p-2 rounded-xl bg-slate-50 text-slate-700 truncate">
                                🌐 ${E()(c.api_config?.api_base_url || "API Base URL not set")}
                            </div>

                            <div class="grid grid-cols-4 gap-1 text-center font-black text-[10px]">
                                <div class="p-1.5 rounded-lg bg-sky-50">🔗 ${st.custom_urls_active || 0}</div>
                                <div class="p-1.5 rounded-lg bg-indigo-50">👥 ${st.users_count || 0}</div>
                                <div class="p-1.5 rounded-lg bg-emerald-50">📚 ${st.courses_count || 0}</div>
                                <div class="p-1.5 rounded-lg bg-amber-50">🎬 ${st.lectures_count || 0}</div>
                            </div>

                            <div class="flex flex-wrap gap-1.5 pt-1 border-t border-sky-100">
                                <button onclick="RajOS.openModule('coachings',{slug:'${E()(c.slug)}'})" class="btn-p flex-1 py-1.5 text-[11px]">📂 Open Folder</button>
                                <button onclick="RajCoach.openCloneModal('${E()(c.slug)}')" class="btn-sec px-2.5 py-1.5 text-[11px]" title="1-Click Clone Coaching">📋 Clone</button>
                                <button onclick="RajOS.setActiveCoaching('${E()(c.slug)}');RajOS.openModule('api_workbench')" class="btn-sec px-2.5 py-1.5 text-[11px]" title="Test API">🧪</button>
                                <button onclick="RajCoach.deleteCoaching('${E()(c.slug)}')" class="btn-danger px-2.5 py-1.5 text-[11px]" title="Delete Coaching">🗑</button>
                            </div>
                        </div>`;
                    }).join("") || `<div class="col-span-full p-8 rounded-2xl bg-sky-50 text-center text-xs font-bold text-slate-600">Koi coaching nahi mili. "+ Add New Coaching" par click karke start karein!</div>`}
                </div>
            </div>`;
    });

    // Collects active tab inputs into _st.editingDoc before switching sub-tabs or saving
    function _syncCurrentFolderTabToMemory() {
        const doc = _st.editingDoc;
        if (!doc) return;
        const tab = _st.folderTab;

        if (tab === "identity") {
            const g = (id) => document.getElementById(id);
            if (!g("cfName")) return;
            doc.name = g("cfName").value.trim();
            if (doc._isNew) doc.slug = g("cfSlug").value.trim().toLowerCase();
            doc.category = g("cfCategory").value.trim();
            doc.status = g("cfStatus").value;
            doc.maintenance_message = g("cfMaintMsg").value.trim();
            doc.logo_url = g("cfLogo").value.trim();
            doc.accent_color = g("cfAccent").value.trim() || "#0284c7";
            doc.notice_bar = {
                enabled: g("cfNoticeEn").checked,
                text: g("cfNoticeTxt").value.trim(),
                priority: g("cfNoticePri").value
            };
            doc.archiver_config = {
                ...(doc.archiver_config || {}),
                upload_mode: g("cfArcMode").value,
                priority: g("cfArcPri").value,
                playback_mode: g("cfArcPlay").value,
                yt_enabled: g("cfArcYt").checked,
                tg_enabled: g("cfArcTg").checked,
                tg_group_id: g("cfArcTgGrp").value.trim(),
                tg_public_link: g("cfArcTgLink").value.trim(),
                topic_pinned_index: g("cfArcTopIdx").checked,
                download_threads: parseInt(g("cfArcThreads").value, 10) || 12,
                alt_link_fallback_chain: g("cfArcChain").value.split(",").map(x => x.trim()).filter(Boolean)
            };
        } else if (tab === "api") {
            const g = (id) => document.getElementById(id);
            if (!g("cfApiBase")) return;
            const hdrs = [];
            document.querySelectorAll(".cf-hdr-row").forEach(row => {
                const k = row.querySelector(".hdr-k")?.value.trim();
                const v = row.querySelector(".hdr-v")?.value ?? "";
                const en = row.querySelector(".hdr-en")?.checked !== false;
                if (k) hdrs.push({ key: k, value: v, enabled: en });
            });
            const cpairs = [];
            document.querySelectorAll(".cf-ck-row").forEach(row => {
                const k = row.querySelector(".ck-k")?.value.trim();
                const v = row.querySelector(".ck-v")?.value ?? "";
                const en = row.querySelector(".ck-en")?.checked !== false;
                if (k) cpairs.push({ key: k, value: v, enabled: en });
            });

            doc.api_config = {
                ...(doc.api_config || {}),
                adapter_type: g("cfAdapter").value,
                api_base_url: g("cfApiBase").value.trim(),
                web_origin_url: g("cfWebOrigin").value.trim(),
                cdn_base_url: g("cfCdnBase").value.trim(),
                test_series_base_url: g("cfTsBase").value.trim(),
                auth_header_key: g("cfAuthKey").value.trim() || "Authorization",
                auth_header_prefix: g("cfAuthPrefix").value,
                uid_header_key: g("cfUidKey").value.trim(),
                timeout_sec: parseInt(g("cfTimeout").value, 10) || 12,
                max_retries: parseInt(g("cfRetries").value, 10) || 2,
                default_headers: hdrs,
                cookie_mode: g("cfCookieMode").value,
                cookie_template: g("cfCookieTpl").value,
                cookie_pairs: cpairs
            };

            doc.crypto_config = {
                mode: g("cfCryptoMode").value,
                secret_key: g("cfCryptoKey").value,
                fixed_iv: g("cfCryptoIv").value,
                padding: g("cfCryptoPad").value,
                auto_decrypt_fields: g("cfCryptoFields").value.split(",").map(x => x.trim()).filter(Boolean),
                carry_forward_query_params: g("cfCarryParams").value.split(",").map(x => x.trim()).filter(Boolean)
            };
        } else if (tab === "endpoints") {
            _syncActiveEndpointFields();
        } else if (tab === "proxies") {
            const g = (id) => document.getElementById(id);
            if (!g("cfPrMode")) return;
            const backups = [];
            document.querySelectorAll(".cf-bpx-chk:checked").forEach(el => backups.push(el.value));
            const tmProxies = [];
            document.querySelectorAll(".cf-tmpx-chk:checked").forEach(el => tmProxies.push(el.value));

            doc.proxy_routing = {
                api_proxy_id: g("cfApiProxy").value,
                stream_proxy_id: g("cfStreamProxy").value,
                segment_proxy_id: g("cfSegProxy").value,
                default_proxy_mode: g("cfPrMode").value,
                backup_proxy_ids: backups,
                termux_proxy_mode: g("cfTmPrMode").value,
                termux_proxy_ids: tmProxies
            };
        } else if (tab === "portal_app") {
            const g = (id) => document.getElementById(id);
            if (!g("cfUiTitle")) return;
            doc.portal_ui = {
                ...(doc.portal_ui || {}),
                title: g("cfUiTitle").value.trim(),
                favicon_url: g("cfUiFav").value.trim(),
                theme: g("cfUiTheme").value,
                primary_color: g("cfUiColor").value.trim() || "#0284c7",
                borderless_player: g("cfUiBPlayer").checked,
                borderless_pdf: g("cfUiBPdf").checked,
                stream_only_mode: g("cfUiStreamOnly").checked,
                home_sections: g("cfUiSections").value.split(",").map(x => x.trim()).filter(Boolean),
                custom_css: g("cfUiCss").value,
                seo: {
                    meta_description: g("cfSeoDesc").value.trim(),
                    canonical_url: g("cfSeoCanon").value.trim(),
                    robots: g("cfSeoRobots").value.trim() || "index,follow",
                    og_image: g("cfSeoOg").value.trim()
                }
            };
            doc.app_remote_config = {
                latest_version_code: parseInt(g("cfApkVerCode").value, 10) || 1,
                latest_version_name: g("cfApkVerName").value.trim() || "1.0.0",
                min_supported_version_code: parseInt(g("cfApkMinVer").value, 10) || 1,
                force_update: g("cfApkForce").checked,
                soft_update: g("cfApkSoft").checked,
                apk_download_url: g("cfApkUrl").value.trim(),
                apk_checksum_sha256: g("cfApkSha").value.trim(),
                release_notes: g("cfApkNotes").value.trim(),
                vpn_block_enabled: g("cfApkVpn").checked,
                screenshot_block_enabled: g("cfApkShot").checked,
                offline_fallback_enabled: g("cfApkOff").checked,
                emergency_disable: g("cfApkEmg").checked
            };
            doc.feature_flags = {
                enable_otp_login: g("cfFfOtp").checked,
                enable_pass_login: g("cfFfPass").checked,
                enable_token_login: g("cfFfTok").checked,
                enable_cbt_tests: g("cfFfCbt").checked,
                enable_referrals: g("cfFfRef").checked,
                enable_certificates: g("cfFfCert").checked,
                enable_attendance: g("cfFfAtt").checked,
                enable_payments: g("cfFfPay").checked
            };
        }
    }

    function _syncActiveEndpointFields() {
        const doc = _st.editingDoc;
        const epKey = _st.activeEpKey;
        const g = (id) => document.getElementById(id);
        if (!doc || !epKey || !g("epMethod")) return;
        doc.endpoints = doc.endpoints || {};

        let fieldMap = {};
        let extraHeaders = [];
        try { fieldMap = JSON.parse(g("epFieldMap").value || "{}"); } catch { fieldMap = (doc.endpoints[epKey]?.field_map) || {}; }
        try { extraHeaders = JSON.parse(g("epExtraHdrs").value || "[]"); } catch { extraHeaders = (doc.endpoints[epKey]?.extra_headers) || []; }

        doc.endpoints[epKey] = {
            method: g("epMethod").value,
            path: g("epPath").value.trim(),
            proxy_mode: g("epProxyMode").value,
            data_path: g("epDataPath").value.trim(),
            body_type: g("epBodyType").value,
            body_template: g("epBodyTpl").value,
            cookie_override: g("epCookieOv").value.trim(),
            field_map: fieldMap,
            extra_headers: extraHeaders
        };
    }

    function switchFolderTab(tab) {
        _syncCurrentFolderTabToMemory();
        _st.folderTab = tab;
        const ws = document.getElementById("rajWorkspace");
        if (ws) renderCoachingFolderEditor(ws);
    }

    function selectEndpointKey(epKey) {
        _syncActiveEndpointFields();
        _st.activeEpKey = epKey;
        const ws = document.getElementById("rajWorkspace");
        if (ws) renderCoachingFolderEditor(ws);
    }

    function addCustomEndpointKey() {
        _syncActiveEndpointFields();
        const raw = prompt("New Endpoint Key (e.g. live_classes, notes_list, custom_feed):");
        if (!raw) return;
        const k = raw.trim().toLowerCase().replace(/[^a-z0-9_]+/g, "_");
        if (!k) return;
        _st.editingDoc.endpoints = _st.editingDoc.endpoints || {};
        if (!_st.editingDoc.endpoints[k]) {
            _st.editingDoc.endpoints[k] = {
                method: "GET", path: "/", proxy_mode: "inherit", data_path: "data",
                body_type: "none", body_template: "", cookie_override: "", extra_headers: [], field_map: {}
            };
        }
        _st.activeEpKey = k;
        renderCoachingFolderEditor(document.getElementById("rajWorkspace"));
    }

    function addHeaderRow() {
        const box = document.getElementById("cfHeadersList");
        if (!box) return;
        const div = document.createElement("div");
        div.className = "cf-hdr-row grid grid-cols-12 gap-1.5 items-center";
        div.innerHTML = `
            <div class="col-span-1 text-center"><input type="checkbox" class="hdr-en w-4 h-4 accent-blue-600" checked></div>
            <div class="col-span-4"><input class="inp hdr-k font-mono" placeholder="Header Key"></div>
            <div class="col-span-6"><input class="inp hdr-v font-mono" placeholder="Value (supports {token}, {uid}, {{SECRET:KEY}})"></div>
            <div class="col-span-1 text-right"><button type="button" onclick="this.closest('.cf-hdr-row').remove()" class="btn-danger px-2 py-1 text-[10px]">✕</button></div>`;
        box.appendChild(div);
    }

    function addCookiePairRow() {
        const box = document.getElementById("cfCookiePairsList");
        if (!box) return;
        const div = document.createElement("div");
        div.className = "cf-ck-row grid grid-cols-12 gap-1.5 items-center";
        div.innerHTML = `
            <div class="col-span-1 text-center"><input type="checkbox" class="ck-en w-4 h-4 accent-blue-600" checked></div>
            <div class="col-span-4"><input class="inp ck-k font-mono" placeholder="Cookie Name"></div>
            <div class="col-span-6"><input class="inp ck-v font-mono" placeholder="Value ({token}, {uid}, {base_url_enc})"></div>
            <div class="col-span-1 text-right"><button type="button" onclick="this.closest('.cf-ck-row').remove()" class="btn-danger px-2 py-1 text-[10px]">✕</button></div>`;
        box.appendChild(div);
    }

    function renderCoachingFolderEditor(ws) {
        const doc = _st.editingDoc;
        if (!doc) return;
        const isNew = Boolean(doc._isNew);
        const tab = _st.folderTab;

        RajOS.setHeader(
            `Raj Master OS / Coachings / ${isNew ? "New Coaching" : doc.slug}`,
            `📂 ${isNew ? "Add New Coaching Folder" : `${doc.name} (${doc.slug})`}`,
            `<button onclick="RajOS.openModule('coachings')" class="btn-sec px-3 py-2 text-xs">← All Folders</button>
             ${!isNew ? `<button onclick="RajOS.setActiveCoaching('${E()(doc.slug)}');RajOS.openModule('api_workbench')" class="btn-sec px-3 py-2 text-xs">🧪 Live Test</button>` : ""}
             ${!isNew ? `<button onclick="RajCoach.openCloneModal('${E()(doc.slug)}')" class="btn-sec px-3 py-2 text-xs">📋 Clone</button>` : ""}
             <button onclick="RajCoach.saveCoachingFolder()" class="btn-p px-4 py-2 text-xs">💾 Save Folder</button>`
        );

        const subTabs = [
            { id: "identity", lbl: "1️⃣ Identity & Archiver" },
            { id: "api", lbl: "2️⃣ API, Headers, Cookies & Crypto" },
            { id: "endpoints", lbl: "3️⃣ Endpoints & Field Map" },
            { id: "proxies", lbl: "4️⃣ Cloudflare Proxy Routing" },
            { id: "portal_app", lbl: "5️⃣ Portal UI, SEO & APK" },
            { id: "tokens", lbl: `6️⃣ Token Vault (${_st.editingTokens.length})` }
        ];

        const tabNav = `
            <div class="flex gap-2 overflow-x-auto pb-1">
                ${subTabs.map(t => `<button onclick="RajCoach.switchFolderTab('${t.id}')" class="subtab-btn ${tab === t.id ? "active" : ""}">${t.lbl}</button>`).join("")}
            </div>`;

        let content = "";

        if (tab === "identity") {
            const nb = doc.notice_bar || {};
            const ac = doc.archiver_config || {};
            const chainStr = Array.isArray(ac.alt_link_fallback_chain) ? ac.alt_link_fallback_chain.join(", ") : "1080p, 720p, 480p, download_links, file_link, alt_proxy";
            content = `
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div class="glass rounded-2xl p-5 space-y-3 text-xs">
                        <h3 class="font-black text-sm border-b border-sky-200 pb-2">🏫 Coaching Identity, Branding &amp; Status</h3>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div><label class="font-bold">Coaching Display Name *</label><input id="cfName" class="inp mt-1" value="${E()(doc.name || "")}" placeholder="e.g. RWA — Rojgar With Ankit"></div>
                            <div><label class="font-bold">Unique Folder Slug *</label><input id="cfSlug" class="inp mt-1 font-mono" value="${E()(doc.slug || "")}" placeholder="e.g. rwa" ${isNew ? "" : "readonly"}></div>
                            <div><label class="font-bold">Category</label><input id="cfCategory" class="inp mt-1" value="${E()(doc.category || "Competitive Exams")}"></div>
                            <div><label class="font-bold">Live Status</label>
                                <select id="cfStatus" class="inp mt-1">
                                    ${["LIVE", "MAINTENANCE", "DISABLED"].map(s => `<option value="${s}" ${(doc.status || "LIVE") === s ? "selected" : ""}>${s}</option>`).join("")}
                                </select>
                            </div>
                            <div class="sm:col-span-2"><label class="font-bold">Logo URL</label><input id="cfLogo" type="url" class="inp mt-1" value="${E()(doc.logo_url || "")}" placeholder="https://..."></div>
                            <div><label class="font-bold">Accent Color</label><input id="cfAccent" class="inp mt-1 font-mono" value="${E()(doc.accent_color || "#0284c7")}"></div>
                            <div><label class="font-bold">Version Lock</label><input class="inp mt-1 bg-slate-100" readonly value="v${doc._version || 1}"></div>
                            <div class="sm:col-span-2"><label class="font-bold">Custom Maintenance Message</label><input id="cfMaintMsg" class="inp mt-1" value="${E()(doc.maintenance_message || "")}"></div>
                        </div>
                        <div class="p-3 rounded-xl bg-sky-50 border border-sky-200 space-y-2">
                            <div class="switch-row"><span class="font-black">📢 Portal Home Notice Banner</span><input id="cfNoticeEn" type="checkbox" class="w-4 h-4 accent-blue-600" ${nb.enabled ? "checked" : ""}></div>
                            <div class="grid grid-cols-3 gap-2">
                                <input id="cfNoticeTxt" class="inp col-span-2" value="${E()(nb.text || "")}" placeholder="Live flash notice...">
                                <select id="cfNoticePri" class="inp">
                                    ${["normal", "important", "critical"].map(p => `<option value="${p}" ${(nb.priority || "normal") === p ? "selected" : ""}>${p.toUpperCase()}</option>`).join("")}
                                </select>
                            </div>
                        </div>
                    </div>

                    <div class="glass rounded-2xl p-5 space-y-3 text-xs">
                        <h3 class="font-black text-sm border-b border-sky-200 pb-2">⚙️ Per-Coaching Archiver, Player &amp; Telegram Defaults</h3>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div class="switch-row"><span class="font-black text-red-700">▶️ YT Archiver ON</span><input id="cfArcYt" type="checkbox" class="w-5 h-5 accent-red-600" ${ac.yt_enabled !== false ? "checked" : ""}></div>
                            <div class="switch-row"><span class="font-black text-sky-800">✈️ TG Archiver ON</span><input id="cfArcTg" type="checkbox" class="w-5 h-5 accent-blue-600" ${ac.tg_enabled !== false ? "checked" : ""}></div>
                            <div><label class="font-bold">Default Upload Mode</label>
                                <select id="cfArcMode" class="inp mt-1">
                                    <option value="both" ${(ac.upload_mode || "both") === "both" ? "selected" : ""}>Both (YT + TG)</option>
                                    <option value="only_yt" ${ac.upload_mode === "only_yt" ? "selected" : ""}>Only YouTube</option>
                                    <option value="only_tg" ${ac.upload_mode === "only_tg" ? "selected" : ""}>Only Telegram</option>
                                </select>
                            </div>
                            <div><label class="font-bold">Queue Priority</label>
                                <select id="cfArcPri" class="inp mt-1">
                                    <option value="normal" ${(ac.priority || "normal") === "normal" ? "selected" : ""}>Normal</option>
                                    <option value="high" ${ac.priority === "high" ? "selected" : ""}>🔥 High Priority</option>
                                </select>
                            </div>
                            <div><label class="font-bold">Portal Playback Mode</label>
                                <select id="cfArcPlay" class="inp mt-1">
                                    <option value="vault_first" ${(ac.playback_mode || "vault_first") === "vault_first" ? "selected" : ""}>☁️ YT HD Vault First</option>
                                    <option value="hls_live" ${ac.playback_mode === "hls_live" ? "selected" : ""}>📡 Live Proxy HLS</option>
                                </select>
                            </div>
                            <div><label class="font-bold">Segment Threads (2–32)</label><input id="cfArcThreads" type="number" min="2" max="32" class="inp mt-1" value="${E()(ac.download_threads ?? 12)}"></div>
                            <div><label class="font-bold">Default TG Channel/Group ID</label><input id="cfArcTgGrp" class="inp mt-1 font-mono" value="${E()(ac.tg_group_id || "")}" placeholder="-100..."></div>
                            <div><label class="font-bold">Public TG Invite Link</label><input id="cfArcTgLink" class="inp mt-1" value="${E()(ac.tg_public_link || "")}" placeholder="https://t.me/..."></div>
                        </div>
                        <div class="switch-row"><span class="font-black">📌 Topic-Wise Pinned Index (No Watermark)</span><input id="cfArcTopIdx" type="checkbox" class="w-4 h-4 accent-blue-600" ${ac.topic_pinned_index !== false ? "checked" : ""}></div>
                        <div><label class="font-bold">Alt-Link Fallback Chain</label><input id="cfArcChain" class="inp mt-1 font-mono" value="${E()(chainStr)}"></div>
                    </div>
                </div>`;
        } else if (tab === "api") {
            const api = doc.api_config || {};
            const cr = doc.crypto_config || {};
            const hdrs = api.default_headers || [];
            const cpairs = api.cookie_pairs || [];

            content = `
                <div class="glass rounded-2xl p-5 space-y-4 text-xs">
                    <h3 class="font-black text-sm border-b border-sky-200 pb-2">🌐 Base URLs, Auth Format &amp; Dynamic Placeholders</h3>
                    <div class="p-2.5 rounded-xl bg-indigo-50 border border-indigo-200 font-mono text-[10px] text-indigo-900">
                        Available Placeholders: <b>{base_url} {base_url_enc} {web_url} {token} {token_enc} {uid} {course_id} {subject_id} {topic_id} {lecture_id} {phone} {otp} {pass}</b> &amp; Encrypted Vault: <b>{{SECRET:NAME}}</b>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        <div><label class="font-bold">API Adapter Preset</label>
                            <select id="cfAdapter" class="inp mt-1">
                                ${["teachx_appx", "classplus", "custom_rest", "static_json"].map(a => `<option value="${a}" ${(api.adapter_type || "teachx_appx") === a ? "selected" : ""}>${a}</option>`).join("")}
                            </select>
                        </div>
                        <div class="sm:col-span-2"><label class="font-bold">API Base URL</label><input id="cfApiBase" type="url" class="inp mt-1 font-mono" value="${E()(api.api_base_url || "")}" placeholder="https://rozgarapinew.teachx.in"></div>
                        <div><label class="font-bold">Web Origin / Referer URL</label><input id="cfWebOrigin" type="url" class="inp mt-1 font-mono" value="${E()(api.web_origin_url || "")}" placeholder="https://rozgarwithankit.co.in"></div>
                        <div><label class="font-bold">CDN / Media Base URL</label><input id="cfCdnBase" type="url" class="inp mt-1 font-mono" value="${E()(api.cdn_base_url || "")}"></div>
                        <div><label class="font-bold">Test Series Base URL</label><input id="cfTsBase" type="url" class="inp mt-1 font-mono" value="${E()(api.test_series_base_url || "")}"></div>
                        <div><label class="font-bold">Auth Header Key</label><input id="cfAuthKey" class="inp mt-1 font-mono" value="${E()(api.auth_header_key || "Authorization")}"></div>
                        <div><label class="font-bold">Auth Prefix (e.g. blank, "Bearer ", "JWT ")</label><input id="cfAuthPrefix" class="inp mt-1 font-mono" value="${E()(api.auth_header_prefix || "")}" placeholder="Leave blank for raw {token}"></div>
                        <div><label class="font-bold">User-ID Header Key</label><input id="cfUidKey" class="inp mt-1 font-mono" value="${E()(api.uid_header_key || "User-ID")}"></div>
                        <div><label class="font-bold">Timeout (Sec)</label><input id="cfTimeout" type="number" min="3" max="25" class="inp mt-1" value="${E()(api.timeout_sec ?? 12)}"></div>
                        <div><label class="font-bold">Max Retries</label><input id="cfRetries" type="number" min="0" max="5" class="inp mt-1" value="${E()(api.max_retries ?? 2)}"></div>
                    </div>
                </div>

                <!-- VISUAL CUSTOM HEADERS KEY-VALUE EDITOR -->
                <div class="glass rounded-2xl p-5 space-y-3 text-xs">
                    <div class="flex justify-between items-center border-b border-sky-200 pb-2">
                        <h3 class="font-black text-sm">📨 Custom Request Headers (Exact Format Sent With Every API Call)</h3>
                        <button type="button" onclick="RajCoach.addHeaderRow()" class="btn-sec px-3 py-1 text-[11px]">+ Add Header</button>
                    </div>
                    <div id="cfHeadersList" class="space-y-2">
                        ${hdrs.map(h => `
                            <div class="cf-hdr-row grid grid-cols-12 gap-1.5 items-center">
                                <div class="col-span-1 text-center"><input type="checkbox" class="hdr-en w-4 h-4 accent-blue-600" ${h.enabled !== false ? "checked" : ""}></div>
                                <div class="col-span-4"><input class="inp hdr-k font-mono" value="${E()(h.key || "")}"></div>
                                <div class="col-span-6"><input class="inp hdr-v font-mono" value="${E()(h.value || "")}"></div>
                                <div class="col-span-1 text-right"><button type="button" onclick="this.closest('.cf-hdr-row').remove()" class="btn-danger px-2 py-1 text-[10px]">✕</button></div>
                            </div>`).join("")}
                    </div>
                </div>

                <!-- CUSTOM COOKIE BUILDER & CRYPTO DECRYPTION ENGINE -->
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                    <div class="glass rounded-2xl p-5 space-y-3">
                        <div class="flex justify-between items-center border-b border-sky-200 pb-2">
                            <h3 class="font-black text-sm">🍪 Custom Cookie Format Builder</h3>
                            <button type="button" onclick="RajCoach.addCookiePairRow()" class="btn-sec px-2.5 py-1 text-[10px]">+ Pair</button>
                        </div>
                        <div><label class="font-bold">Cookie Mode</label>
                            <select id="cfCookieMode" class="inp mt-1">
                                <option value="template" ${(api.cookie_mode || "template") === "template" ? "selected" : ""}>Template String Mode</option>
                                <option value="pairs" ${api.cookie_mode === "pairs" ? "selected" : ""}>Key-Value Pairs Mode</option>
                                <option value="none" ${api.cookie_mode === "none" ? "selected" : ""}>No Cookies</option>
                            </select>
                        </div>
                        <div><label class="font-bold">Exact Cookie Template String</label>
                            <textarea id="cfCookieTpl" rows="3" class="inp mt-1 font-mono">${E()(api.cookie_template || "")}</textarea>
                        </div>
                        <div id="cfCookiePairsList" class="space-y-1.5">
                            ${cpairs.map(p => `
                                <div class="cf-ck-row grid grid-cols-12 gap-1.5 items-center">
                                    <div class="col-span-1 text-center"><input type="checkbox" class="ck-en w-4 h-4 accent-blue-600" ${p.enabled !== false ? "checked" : ""}></div>
                                    <div class="col-span-4"><input class="inp ck-k font-mono" value="${E()(p.key || "")}"></div>
                                    <div class="col-span-6"><input class="inp ck-v font-mono" value="${E()(p.value || "")}"></div>
                                    <div class="col-span-1 text-right"><button type="button" onclick="this.closest('.cf-ck-row').remove()" class="btn-danger px-2 py-1 text-[10px]">✕</button></div>
                                </div>`).join("")}
                        </div>
                    </div>

                    <div class="glass rounded-2xl p-5 space-y-3">
                        <h3 class="font-black text-sm border-b border-sky-200 pb-2">🔐 Crypto &amp; Auto-Decryption Rule Engine</h3>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div><label class="font-bold">Decryption Profile</label>
                                <select id="cfCryptoMode" class="inp mt-1">
                                    <option value="none" ${cr.mode === "none" ? "selected" : ""}>NONE (Plain JSON)</option>
                                    <option value="aes_128_cbc_colon_iv" ${(cr.mode || "aes_128_cbc_colon_iv") === "aes_128_cbc_colon_iv" ? "selected" : ""}>AES-128-CBC (cipher:iv)</option>
                                    <option value="aes_256_cbc" ${cr.mode === "aes_256_cbc" ? "selected" : ""}>AES-256-CBC</option>
                                    <option value="base64" ${cr.mode === "base64" ? "selected" : ""}>Base64 Decode</option>
                                    <option value="url_decode" ${cr.mode === "url_decode" ? "selected" : ""}>URL Decode</option>
                                </select>
                            </div>
                            <div><label class="font-bold">Padding</label>
                                <select id="cfCryptoPad" class="inp mt-1">
                                    <option value="pkcs7" ${(cr.padding || "pkcs7") === "pkcs7" ? "selected" : ""}>PKCS7</option>
                                    <option value="none" ${cr.padding === "none" ? "selected" : ""}>None</option>
                                </select>
                            </div>
                            <div><label class="font-bold">Secret Key (or {{SECRET:NAME}})</label><input id="cfCryptoKey" class="inp mt-1 font-mono" value="${E()(cr.secret_key || "")}"></div>
                            <div><label class="font-bold">Fixed IV (If No ':' Split)</label><input id="cfCryptoIv" class="inp mt-1 font-mono" value="${E()(cr.fixed_iv || "")}"></div>
                            <div class="sm:col-span-2"><label class="font-bold">Auto-Decrypt JSON Fields (Comma-separated)</label><input id="cfCryptoFields" class="inp mt-1 font-mono" value="${E()((cr.auto_decrypt_fields || []).join(", "))}"></div>
                            <div class="sm:col-span-2"><label class="font-bold">Signed Query Params Carry-Forward</label><input id="cfCarryParams" class="inp mt-1 font-mono" value="${E()((cr.carry_forward_query_params || []).join(", "))}"></div>
                        </div>
                    </div>
                </div>`;
        } else if (tab === "endpoints") {
            const eps = doc.endpoints || {};
            const keys = Object.keys(eps);
            const curKey = _st.activeEpKey || keys[0] || "my_courses";
            const ep = eps[curKey] || { method: "GET", path: "", proxy_mode: "inherit", data_path: "data", body_type: "none", body_template: "", cookie_override: "", extra_headers: [], field_map: {} };

            content = `
                <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
                    <div class="lg:col-span-4 glass rounded-2xl p-4 space-y-2">
                        <div class="flex justify-between items-center border-b border-sky-200 pb-2">
                            <h3 class="font-black text-sm">📡 Endpoints (${keys.length})</h3>
                            <button onclick="RajCoach.addCustomEndpointKey()" class="btn-sec px-2.5 py-1 text-[10px]">+ New</button>
                        </div>
                        <div class="space-y-1 max-h-[460px] overflow-y-auto">
                            ${keys.map(k => `
                                <button onclick="RajCoach.selectEndpointKey('${E()(k)}')"
                                        class="w-full text-left px-3 py-2 rounded-xl font-bold flex justify-between items-center border cursor-pointer ${curKey === k ? "bg-blue-600 text-white border-blue-700" : "bg-sky-50 text-slate-800 border-sky-100 hover:bg-sky-100"}">
                                    <span class="font-mono truncate">${E()(k)}</span>
                                    <span class="text-[10px] font-black opacity-85">${E()(eps[k]?.method || "GET")}</span>
                                </button>`).join("")}
                        </div>
                    </div>

                    <div class="lg:col-span-8 glass rounded-2xl p-5 space-y-3">
                        <div class="flex justify-between items-center border-b border-sky-200 pb-2">
                            <h3 class="font-black text-sm font-mono">⚙️ Endpoint Editor: ${E()(curKey)}</h3>
                            <span class="pill bg-sky-100 text-sky-900">Per-Endpoint Override</span>
                        </div>
                        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <div><label class="font-bold">HTTP Method</label>
                                <select id="epMethod" class="inp mt-1">
                                    ${["GET", "POST", "PUT", "PATCH", "DELETE"].map(m => `<option value="${m}" ${(ep.method || "GET") === m ? "selected" : ""}>${m}</option>`).join("")}
                                </select>
                            </div>
                            <div><label class="font-bold">Proxy Routing Override</label>
                                <select id="epProxyMode" class="inp mt-1">
                                    <option value="inherit" ${(ep.proxy_mode || "inherit") === "inherit" ? "selected" : ""}>Inherit Coaching Default</option>
                                    <option value="direct_only" ${ep.proxy_mode === "direct_only" ? "selected" : ""}>Direct Only</option>
                                    <option value="proxy_only" ${ep.proxy_mode === "proxy_only" ? "selected" : ""}>Proxy Only</option>
                                    <option value="direct_then_proxy" ${ep.proxy_mode === "direct_then_proxy" ? "selected" : ""}>Direct → Proxy Failover</option>
                                </select>
                            </div>
                            <div><label class="font-bold">Response JSON Data Path</label><input id="epDataPath" class="inp mt-1 font-mono" value="${E()(ep.data_path || "")}" placeholder="e.g. data or data.courses"></div>
                            <div class="sm:col-span-3"><label class="font-bold">Path Template (or Full URL)</label><input id="epPath" class="inp mt-1 font-mono" value="${E()(ep.path || "")}" placeholder="/get/allsubjectfrmlivecourseclass?courseid={course_id}"></div>
                            <div><label class="font-bold">POST Body Format</label>
                                <select id="epBodyType" class="inp mt-1">
                                    ${["none", "json", "form", "raw"].map(b => `<option value="${b}" ${(ep.body_type || "none") === b ? "selected" : ""}>${b.toUpperCase()}</option>`).join("")}
                                </select>
                            </div>
                            <div class="sm:col-span-2"><label class="font-bold">Endpoint Cookie Override (Optional)</label><input id="epCookieOv" class="inp mt-1 font-mono" value="${E()(ep.cookie_override || "")}" placeholder="Leave blank to use Coaching Cookie"></div>
                            <div class="sm:col-span-3"><label class="font-bold">POST Body Template</label><textarea id="epBodyTpl" rows="2" class="inp mt-1 font-mono">${E()(ep.body_template || "")}</textarea></div>
                            <div class="sm:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div>
                                    <label class="font-bold">Field Normalizer Map JSON (<code>{"id":"subjectid","title":"subject_name"}</code>)</label>
                                    <textarea id="epFieldMap" rows="5" class="inp mt-1 font-mono">${E()(JSON.stringify(ep.field_map || {}, null, 2))}</textarea>
                                </div>
                                <div>
                                    <label class="font-bold">Endpoint Extra Headers JSON (<code>[{"key":"X-Test","value":"1","enabled":true}]</code>)</label>
                                    <textarea id="epExtraHdrs" rows="5" class="inp mt-1 font-mono">${E()(JSON.stringify(ep.extra_headers || [], null, 2))}</textarea>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>`;
        } else if (tab === "proxies") {
            const pr = doc.proxy_routing || {};
            const bSet = new Set(pr.backup_proxy_ids || []);
            const tmSet = new Set(pr.termux_proxy_ids || []);
            const pxOpts = (selectedId) =>
                `<option value="">-- Auto Pick Best Enabled Proxy --</option>` +
                _st.proxies.map(p => `<option value="${E()(p.proxy_id)}" ${selectedId === p.proxy_id ? "selected" : ""}>#${p.priority} ${E()(p.name)} (${E()(p.proxy_type)})</option>`).join("");

            content = `
                <div class="glass rounded-2xl p-5 space-y-4 text-xs">
                    <div class="flex justify-between items-center border-b border-sky-200 pb-2">
                        <h3 class="font-black text-sm">☁️ Coaching-to-Cloudflare Proxy Assignment &amp; Failover</h3>
                        <button onclick="RajOS.openModule('proxies')" class="btn-sec px-3 py-1 text-[11px]">Manage Proxy Pool →</button>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div><label class="font-bold">Default API Routing Strategy</label>
                            <select id="cfPrMode" class="inp mt-1">
                                <option value="direct_then_proxy" ${(pr.default_proxy_mode || "direct_then_proxy") === "direct_then_proxy" ? "selected" : ""}>Direct First → Auto Failover to Cloudflare Proxy</option>
                                <option value="proxy_only" ${pr.default_proxy_mode === "proxy_only" ? "selected" : ""}>Always Cloudflare Proxy Only</option>
                                <option value="direct_only" ${pr.default_proxy_mode === "direct_only" ? "selected" : ""}>Direct Only (No Proxy)</option>
                            </select>
                        </div>
                        <div><label class="font-bold">Primary API Proxy</label><select id="cfApiProxy" class="inp mt-1">${pxOpts(pr.api_proxy_id || "")}</select></div>
                        <div><label class="font-bold">Primary HLS Stream (.m3u8) Proxy</label><select id="cfStreamProxy" class="inp mt-1">${pxOpts(pr.stream_proxy_id || "")}</select></div>
                        <div><label class="font-bold">Primary Segment (.ts) Proxy</label><select id="cfSegProxy" class="inp mt-1">${pxOpts(pr.segment_proxy_id || "")}</select></div>
                    </div>

                    <div class="p-3.5 rounded-2xl bg-sky-50 border border-sky-200 space-y-2">
                        <div class="font-black text-sky-900">🛡️ Backup Failover Proxies (403 / 429 / 502 / Timeout par Auto-Switch)</div>
                        <div class="flex flex-wrap gap-2">
                            ${_st.proxies.map(p => `
                                <label class="px-3 py-1.5 rounded-xl bg-white border border-sky-200 flex items-center gap-2 cursor-pointer font-bold">
                                    <input type="checkbox" class="cf-bpx-chk accent-blue-600" value="${E()(p.proxy_id)}" ${bSet.has(p.proxy_id) ? "checked" : ""}>
                                    <span>#${p.priority} ${E()(p.name)}</span>
                                </label>`).join("") || `<span class="text-slate-500 font-bold">Koi proxy pool mein nahi hai.</span>`}
                        </div>
                    </div>

                    <div class="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
                        <div class="flex flex-wrap justify-between items-center gap-2">
                            <span class="font-black text-emerald-900">📱 Termux Parallel Download Proxy Override For This Coaching</span>
                            <select id="cfTmPrMode" class="inp w-auto py-1">
                                <option value="round_robin" ${(pr.termux_proxy_mode || "round_robin") === "round_robin" ? "selected" : ""}>Round-Robin Parallel</option>
                                <option value="failover" ${pr.termux_proxy_mode === "failover" ? "selected" : ""}>Strict Failover</option>
                                <option value="single" ${pr.termux_proxy_mode === "single" ? "selected" : ""}>Single Proxy</option>
                            </select>
                        </div>
                        <div class="flex flex-wrap gap-2">
                            ${_st.proxies.map(p => `
                                <label class="px-3 py-1.5 rounded-xl bg-white border border-emerald-200 flex items-center gap-2 cursor-pointer font-bold">
                                    <input type="checkbox" class="cf-tmpx-chk accent-emerald-600" value="${E()(p.proxy_id)}" ${tmSet.has(p.proxy_id) ? "checked" : ""}>
                                    <span>#${p.priority} ${E()(p.name)}</span>
                                </label>`).join("")}
                        </div>
                    </div>
                </div>`;
        } else if (tab === "portal_app") {
            const ui = doc.portal_ui || {};
            const seo = ui.seo || {};
            const app = doc.app_remote_config || {};
            const ff = doc.feature_flags || {};

            content = `
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                    <div class="glass rounded-2xl p-5 space-y-3">
                        <h3 class="font-black text-sm border-b border-sky-200 pb-2">🎨 Portal UI, Borderless Player &amp; SEO</h3>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div><label class="font-bold">Browser Tab Title</label><input id="cfUiTitle" class="inp mt-1" value="${E()(ui.title || "")}"></div>
                            <div><label class="font-bold">Favicon URL</label><input id="cfUiFav" class="inp mt-1" value="${E()(ui.favicon_url || "")}"></div>
                            <div><label class="font-bold">Theme</label>
                                <select id="cfUiTheme" class="inp mt-1">
                                    ${["sky_light", "dark_pro", "auto"].map(t => `<option value="${t}" ${(ui.theme || "sky_light") === t ? "selected" : ""}>${t}</option>`).join("")}
                                </select>
                            </div>
                            <div><label class="font-bold">Primary Color</label><input id="cfUiColor" class="inp mt-1 font-mono" value="${E()(ui.primary_color || "#0284c7")}"></div>
                            <div class="sm:col-span-2"><label class="font-bold">Home Page Sections Order (Comma-separated)</label><input id="cfUiSections" class="inp mt-1 font-mono" value="${E()((ui.home_sections || []).join(", "))}"></div>
                        </div>
                        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <div class="switch-row"><span class="font-bold">Borderless Player</span><input id="cfUiBPlayer" type="checkbox" class="w-4 h-4 accent-blue-600" ${ui.borderless_player !== false ? "checked" : ""}></div>
                            <div class="switch-row"><span class="font-bold">Borderless PDF</span><input id="cfUiBPdf" type="checkbox" class="w-4 h-4 accent-blue-600" ${ui.borderless_pdf !== false ? "checked" : ""}></div>
                            <div class="switch-row"><span class="font-bold">Stream-Only Lock</span><input id="cfUiStreamOnly" type="checkbox" class="w-4 h-4 accent-blue-600" ${ui.stream_only_mode !== false ? "checked" : ""}></div>
                        </div>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-sky-100">
                            <div class="sm:col-span-2"><label class="font-bold">SEO Meta Description</label><input id="cfSeoDesc" class="inp mt-1" value="${E()(seo.meta_description || "")}"></div>
                            <div><label class="font-bold">Canonical URL</label><input id="cfSeoCanon" class="inp mt-1" value="${E()(seo.canonical_url || "")}"></div>
                            <div><label class="font-bold">Robots</label><input id="cfSeoRobots" class="inp mt-1 font-mono" value="${E()(seo.robots || "index,follow")}"></div>
                            <div class="sm:col-span-2"><label class="font-bold">Open Graph Social Image URL</label><input id="cfSeoOg" class="inp mt-1" value="${E()(seo.og_image || "")}"></div>
                            <div class="sm:col-span-2"><label class="font-bold">Per-Coaching Custom CSS</label><textarea id="cfUiCss" rows="3" class="inp mt-1 font-mono">${E()(ui.custom_css || "")}</textarea></div>
                        </div>
                    </div>

                    <div class="glass rounded-2xl p-5 space-y-3">
                        <h3 class="font-black text-sm border-b border-sky-200 pb-2">🤖 Android APK Remote Policy &amp; Feature Flags</h3>
                        <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
                            <div><label class="font-bold">Latest Ver Code</label><input id="cfApkVerCode" type="number" class="inp mt-1" value="${E()(app.latest_version_code ?? 1)}"></div>
                            <div><label class="font-bold">Ver Name</label><input id="cfApkVerName" class="inp mt-1" value="${E()(app.latest_version_name || "1.0.0")}"></div>
                            <div><label class="font-bold">Min Supported</label><input id="cfApkMinVer" type="number" class="inp mt-1" value="${E()(app.min_supported_version_code ?? 1)}"></div>
                            <div class="col-span-2 sm:col-span-3"><label class="font-bold">APK Download URL</label><input id="cfApkUrl" class="inp mt-1 font-mono" value="${E()(app.apk_download_url || "")}"></div>
                            <div class="col-span-2 sm:col-span-3"><label class="font-bold">APK SHA-256 Checksum</label><input id="cfApkSha" class="inp mt-1 font-mono" value="${E()(app.apk_checksum_sha256 || "")}"></div>
                            <div class="col-span-2 sm:col-span-3"><label class="font-bold">Release Notes</label><input id="cfApkNotes" class="inp mt-1" value="${E()(app.release_notes || "")}"></div>
                        </div>
                        <div class="grid grid-cols-2 gap-2">
                            <div class="switch-row"><span class="font-bold">Force Update</span><input id="cfApkForce" type="checkbox" class="w-4 h-4 accent-rose-600" ${app.force_update ? "checked" : ""}></div>
                            <div class="switch-row"><span class="font-bold">Soft Update</span><input id="cfApkSoft" type="checkbox" class="w-4 h-4 accent-blue-600" ${app.soft_update ? "checked" : ""}></div>
                            <div class="switch-row"><span class="font-bold">🛡️ VPN Block</span><input id="cfApkVpn" type="checkbox" class="w-4 h-4 accent-blue-600" ${app.vpn_block_enabled !== false ? "checked" : ""}></div>
                            <div class="switch-row"><span class="font-bold">📵 Screenshot Block</span><input id="cfApkShot" type="checkbox" class="w-4 h-4 accent-blue-600" ${app.screenshot_block_enabled !== false ? "checked" : ""}></div>
                            <div class="switch-row"><span class="font-bold">📡 Offline Screen</span><input id="cfApkOff" type="checkbox" class="w-4 h-4 accent-blue-600" ${app.offline_fallback_enabled !== false ? "checked" : ""}></div>
                            <div class="switch-row border-rose-200 bg-rose-50"><span class="font-bold text-rose-700">🚨 Disable App</span><input id="cfApkEmg" type="checkbox" class="w-4 h-4 accent-rose-600" ${app.emergency_disable ? "checked" : ""}></div>
                        </div>
                        <div class="pt-2 border-t border-sky-200">
                            <div class="font-black text-sky-900 mb-2">🚩 Per-Coaching Feature Toggles</div>
                            <div class="grid grid-cols-2 gap-1.5">
                                <div class="switch-row"><span>OTP Login</span><input id="cfFfOtp" type="checkbox" class="w-4 h-4 accent-blue-600" ${ff.enable_otp_login !== false ? "checked" : ""}></div>
                                <div class="switch-row"><span>Password Login</span><input id="cfFfPass" type="checkbox" class="w-4 h-4 accent-blue-600" ${ff.enable_pass_login !== false ? "checked" : ""}></div>
                                <div class="switch-row"><span>Token Login</span><input id="cfFfTok" type="checkbox" class="w-4 h-4 accent-blue-600" ${ff.enable_token_login !== false ? "checked" : ""}></div>
                                <div class="switch-row"><span>CBT Mock Tests</span><input id="cfFfCbt" type="checkbox" class="w-4 h-4 accent-blue-600" ${ff.enable_cbt_tests !== false ? "checked" : ""}></div>
                                <div class="switch-row"><span>Referrals</span><input id="cfFfRef" type="checkbox" class="w-4 h-4 accent-blue-600" ${ff.enable_referrals ? "checked" : ""}></div>
                                <div class="switch-row"><span>Certificates</span><input id="cfFfCert" type="checkbox" class="w-4 h-4 accent-blue-600" ${ff.enable_certificates !== false ? "checked" : ""}></div>
                                <div class="switch-row"><span>Attendance</span><input id="cfFfAtt" type="checkbox" class="w-4 h-4 accent-blue-600" ${ff.enable_attendance ? "checked" : ""}></div>
                                <div class="switch-row"><span>Paid Payments</span><input id="cfFfPay" type="checkbox" class="w-4 h-4 accent-blue-600" ${ff.enable_payments ? "checked" : ""}></div>
                            </div>
                        </div>
                    </div>
                </div>`;
        } else if (tab === "tokens") {
            content = `
                <div class="glass rounded-2xl p-5 space-y-4 text-xs">
                    <h3 class="font-black text-sm border-b border-sky-200 pb-2">🔑 Per-Coaching Scanner &amp; Playback Token Vault</h3>
                    ${isNew ? `<div class="p-4 rounded-xl bg-amber-50 font-bold text-amber-900">Pehle is coaching folder ko Save karein, phir scanner JWT tokens add kar sakenge.</div>` : `
                    <div class="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                        <div class="sm:col-span-3"><label class="font-bold">Account Label</label><input id="tvLabel" class="inp mt-1" placeholder="e.g. Paid Account #1"></div>
                        <div class="sm:col-span-2"><label class="font-bold">User-ID (Auto JWT)</label><input id="tvUid" class="inp mt-1 font-mono" placeholder="Auto"></div>
                        <div class="sm:col-span-5"><label class="font-bold">JWT / Auth Token</label><input id="tvToken" class="inp mt-1 font-mono" placeholder="eyJ0eXAiOiJKV1Qi..."></div>
                        <div class="sm:col-span-2"><button onclick="RajCoach.saveTokenVault('${E()(doc.slug)}')" class="btn-p w-full py-2.5 text-xs">💾 Verify &amp; Save</button></div>
                    </div>
                    <div id="tvVerifyPreview"></div>
                    <div class="space-y-2">
                        ${_st.editingTokens.map(t => `
                            <div class="p-3 rounded-xl bg-sky-50 border border-sky-200 flex flex-wrap justify-between items-center gap-2">
                                <div>
                                    <div class="font-black">${E()(t.label || "Account")} <span class="font-mono text-[10px] text-slate-500">(UID: ${E()(t.user_id)})</span></div>
                                    <div class="font-mono text-[10px] text-slate-600">${E()(t.token_masked)} • Courses: <b>${t.courses_count || 0}</b></div>
                                </div>
                                <div class="flex items-center gap-2">
                                    ${P()(t.verified ? "ACTIVE" : "PENDING")}
                                    <button onclick="RajCoach.deleteTokenVault('${E()(doc.slug)}','${E()(t.user_id)}')" class="btn-danger px-2.5 py-1 text-[10px]">🗑</button>
                                </div>
                            </div>`).join("") || `<div class="text-slate-500 font-bold">Abhi koi token save nahi hai.</div>`}
                    </div>`}
                </div>`;
        }

        ws.innerHTML = `${tabNav}${content}`;
    }

    async function saveCoachingFolder() {
        _syncCurrentFolderTabToMemory();
        const doc = _cloneObj(_st.editingDoc);
        const isNew = Boolean(doc._isNew);
        delete doc._isNew;
        delete doc._id;
        delete doc.stats;

        if (!isNew && doc._version) doc.expected_version = doc._version;

        const r = await RajOS.api("/api/v1/admin/coachings", "POST", doc);
        if (!r.ok) {
            return RajOS.toast(r.data?.errors?.join(", ") || r.data?.message || "Save failed", "error");
        }
        RajOS.toast(r.data.message || "✅ Coaching Folder Saved!", "success");
        if (r.data.warnings && r.data.warnings.length) {
            RajOS.toast(`⚠️ ${r.data.warnings[0]}`, "warning");
        }
        await RajOS.loadRegistryAndCoachings();
        RajOS.openModule("coachings", { slug: r.data.coaching.slug, tab: _st.folderTab });
    }

    function openCloneModal(srcSlug) {
        RajOS.openModal(
            `📋 1-Click Clone Coaching: ${srcSlug}`,
            `<p class="font-bold text-slate-600">Saare Headers, Cookies, Crypto rules, Endpoints aur Portal defaults 1 click mein copy ho jayenge:</p>
             <input id="clSrc" type="hidden" value="${E()(srcSlug)}">
             <div><label class="font-bold">New Coaching Name *</label><input id="clName" class="inp mt-1" placeholder="e.g. Utkarsh Classes"></div>
             <div><label class="font-bold">New Unique Slug *</label><input id="clSlug" class="inp mt-1 font-mono" placeholder="e.g. utkarsh"></div>
             <div><label class="font-bold">New API Base URL (Optional Override)</label><input id="clApi" class="inp mt-1 font-mono" placeholder="https://api.newcoaching.in"></div>
             <div><label class="font-bold">New Logo URL (Optional)</label><input id="clLogo" class="inp mt-1" placeholder="https://..."></div>
             <div><label class="font-bold">New Telegram Channel/Group ID (Optional)</label><input id="clTg" class="inp mt-1 font-mono" placeholder="-100..."></div>`,
            `<button onclick="RajOS.closeModal()" class="btn-sec px-4 py-2 text-xs">Cancel</button>
             <button onclick="RajCoach.runCloneCoaching()" class="btn-p px-5 py-2 text-xs">🚀 Clone Now</button>`,
            "max-w-md"
        );
    }

    async function runCloneCoaching() {
        const src = document.getElementById("clSrc").value;
        const r = await RajOS.api(`/api/v1/admin/coachings/${encodeURIComponent(src)}/clone`, "POST", {
            name: document.getElementById("clName").value.trim(),
            slug: document.getElementById("clSlug").value.trim(),
            api_base_url: document.getElementById("clApi").value.trim(),
            logo_url: document.getElementById("clLogo").value.trim(),
            tg_group_id: document.getElementById("clTg").value.trim()
        });
        if (!r.ok) return RajOS.toast(r.data?.message || "Clone failed", "error");
        RajOS.closeModal();
        RajOS.toast(r.data.message || "Cloned!", "success");
        await RajOS.loadRegistryAndCoachings();
        RajOS.openModule("coachings", { slug: r.data.coaching.slug });
    }

    async function deleteCoaching(slug) {
        const c = await RajOS.confirmAction({
            icon: "🗑️",
            title: `Delete Coaching '${slug}'?`,
            msg: "Is coaching ka config aur uske saare Custom URLs delete ho jayenge.",
            okLabel: "Delete Coaching",
            requireReason: true
        });
        if (!c.ok) return;
        const r = await RajOS.api(`/api/v1/admin/coachings/${encodeURIComponent(slug)}`, "DELETE");
        if (r.ok) {
            RajOS.toast("🗑 Coaching deleted", "info");
            await RajOS.loadRegistryAndCoachings();
            RajOS.openModule("coachings");
        }
    }

    async function saveTokenVault(slug) {
        const tok = document.getElementById("tvToken").value.trim();
        if (!tok) return RajOS.toast("JWT Token dalein", "warning");
        RajOS.toast("🔄 Verifying & saving token...", "info");
        const r = await RajOS.api("/api/v1/admin/tokens", "POST", {
            coaching_slug: slug,
            label: document.getElementById("tvLabel").value.trim(),
            user_id: document.getElementById("tvUid").value.trim(),
            token: tok,
            verify: true
        });
        RajOS.toast(r.data?.message || "Saved", r.ok ? "success" : "error");
        if (r.ok) RajOS.openModule("coachings", { slug, tab: "tokens" });
    }

    async function deleteTokenVault(slug, uid) {
        const r = await RajOS.api("/api/v1/admin/tokens", "DELETE", { coaching_slug: slug, user_id: uid });
        if (r.ok) { RajOS.toast("🗑 Token deleted", "info"); RajOS.openModule("coachings", { slug, tab: "tokens" }); }
    }

    // =====================================================================
    // MODULE 2: UNLIMITED CUSTOM URL MANAGER (PER COACHING)
    // =====================================================================
    RajOS.registerModule("custom_urls", async (ws) => {
        _stopScanPoll();
        const cFilter = RajOS.state.activeCoaching;
        const qs = cFilter ? `?coaching_slug=${encodeURIComponent(cFilter)}` : "";
        const r = await RajOS.api(`/api/v1/admin/custom-routes${qs}`);
        const routes = (r.data && r.data.routes) || [];
        _st.routesMap = {};
        routes.forEach(rt => { _st.routesMap[rt.slug] = rt; });

        RajOS.setHeader(
            `Raj Master OS / Core / Custom URLs${cFilter ? ` (${cFilter})` : ""}`,
            "🔗 Unlimited Custom Portal URLs (Create / Disable / Redirect / PIN)",
            `<button onclick="RajCoach.openRouteModal()" class="btn-p px-4 py-2 text-xs">+ Create Custom URL</button>`
        );

        ws.innerHTML = `
            <div class="glass rounded-2xl p-5 space-y-4 text-xs">
                <p class="font-bold text-slate-600">
                    Har coaching ke liye jitni chahein nayi custom links (<code>portal.html?u=custom-name</code>) banayein aur purani links ko 1 click mein <b>DISABLE</b> ya naye link par <b>REDIRECT</b> karein — bina GitHub ya Render redeploy kiye!
                </p>
                <div class="overflow-x-auto">
                    <table class="w-full text-left border-collapse">
                        <thead>
                            <tr class="border-b-2 border-sky-200 text-[10px] uppercase text-sky-900">
                                <th class="p-2">Custom Slug</th>
                                <th class="p-2">Coaching</th>
                                <th class="p-2">Status</th>
                                <th class="p-2">Rules (PIN / Expiry / Redirect)</th>
                                <th class="p-2">Hits</th>
                                <th class="p-2 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${routes.map(rt => {
                                const fullUrl = _portalUrlForSlug(rt.slug);
                                return `
                                <tr class="border-b border-sky-100 hover:bg-sky-50/70">
                                    <td class="p-2">
                                        <div class="font-mono font-black text-blue-700">?u=${E()(rt.slug)}</div>
                                        <div class="text-[10px] text-slate-500">${E()(rt.label || "")}</div>
                                    </td>
                                    <td class="p-2 font-black">${E()(rt.coaching_slug)}</td>
                                    <td class="p-2">${P()(rt.status)}</td>
                                    <td class="p-2 text-[11px] font-bold">
                                        ${rt.status === "REDIRECT" ? `↪️ → <code>${E()(rt.redirect_to)}</code><br>` : ""}
                                        ${rt.access_pin ? `🔐 PIN Protected ` : ""}
                                        ${rt.expires_at ? `📅 Exp: ${E()(rt.expires_at)} ` : ""}
                                        ${(rt.allowed_course_ids && rt.allowed_course_ids.length) ? `📚 Only ${rt.allowed_course_ids.length} batch(es)` : "All Batches"}
                                    </td>
                                    <td class="p-2 font-black text-indigo-700">${rt.hits || 0}</td>
                                    <td class="p-2 text-right space-x-1 whitespace-nowrap">
                                        <button onclick='RajOS.copy(${JSON.stringify(fullUrl)}, "Portal URL copied!")' class="btn-sec px-2 py-1 text-[10px]" title="Copy Link">📋</button>
                                        <button onclick="RajCoach.quickToggleRoute('${E()(rt.slug)}', '${rt.status === "ACTIVE" ? "DISABLED" : "ACTIVE"}')" class="px-2 py-1 rounded-lg font-black text-[10px] border-0 cursor-pointer ${rt.status === "ACTIVE" ? "bg-amber-500 text-white" : "bg-emerald-600 text-white"}">${rt.status === "ACTIVE" ? "🚫 Stop" : "▶ Enable"}</button>
                                        <button onclick="RajCoach.openRouteModal('${E()(rt.slug)}')" class="btn-p px-2 py-1 text-[10px]">✏️</button>
                                        <button onclick="RajCoach.deleteRoute('${E()(rt.slug)}')" class="btn-danger px-2 py-1 text-[10px]">🗑</button>
                                    </td>
                                </tr>`;
                            }).join("") || `<tr><td colspan="6" class="p-6 text-center text-slate-500 font-bold">Abhi koi custom URL nahi hai. "+ Create Custom URL" par click karein.</td></tr>`}
                        </tbody>
                    </table>
                </div>
            </div>`;
    });

    function openRouteModal(slug = "") {
        const rt = slug ? (_st.routesMap[slug] || {}) : {};
        const coachOpts = (RajOS.state.coachings || []).map(c =>
            `<option value="${E()(c.slug)}" ${(rt.coaching_slug || RajOS.state.activeCoaching) === c.slug ? "selected" : ""}>${E()(c.name)} (${E()(c.slug)})</option>`
        ).join("");

        RajOS.openModal(
            slug ? `✏️ Edit Custom URL: ?u=${slug}` : "🔗 Create New Custom Portal URL",
            `<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div><label class="font-bold">Target Coaching *</label><select id="rtCoach" class="inp mt-1">${coachOpts || `<option value="">Add a coaching first</option>`}</select></div>
                <div><label class="font-bold">Custom URL Slug * (e.g. rwa-ssc-2026)</label><input id="rtSlug" class="inp mt-1 font-mono" value="${E()(rt.slug || "")}" ${slug ? "readonly" : ""}></div>
                <div><label class="font-bold">Label</label><input id="rtLabel" class="inp mt-1" value="${E()(rt.label || "")}" placeholder="e.g. VIP Batch Link"></div>
                <div><label class="font-bold">Link Status</label>
                    <select id="rtStatus" class="inp mt-1">
                        ${["ACTIVE", "DISABLED", "REDIRECT"].map(s => `<option value="${s}" ${(rt.status || "ACTIVE") === s ? "selected" : ""}>${s}</option>`).join("")}
                    </select>
                </div>
                <div class="sm:col-span-2"><label class="font-bold">Redirect Target URL / New Slug (If Status = REDIRECT)</label><input id="rtRedir" class="inp mt-1 font-mono" value="${E()(rt.redirect_to || "")}" placeholder="https://... or ?u=new-slug"></div>
                <div><label class="font-bold">Optional Expiry Date (YYYY-MM-DD)</label><input id="rtExp" type="date" class="inp mt-1" value="${E()((rt.expires_at || "").slice(0, 10))}"></div>
                <div><label class="font-bold">Optional Access PIN</label><input id="rtPin" class="inp mt-1 font-mono" value="${E()(rt.access_pin || "")}" placeholder="Blank = Open"></div>
                <div class="sm:col-span-2"><label class="font-bold">Allowed Batch/Course IDs Whitelist (Comma-separated, Blank = All)</label><input id="rtBatches" class="inp mt-1 font-mono" value="${E()((rt.allowed_course_ids || []).join(", "))}"></div>
                <div class="sm:col-span-2"><label class="font-bold">Custom Disabled Message</label><input id="rtDisMsg" class="inp mt-1" value="${E()(rt.disabled_message || "")}" placeholder="Yeh link band kar diya gaya hai..."></div>
            </div>`,
            `<button onclick="RajOS.closeModal()" class="btn-sec px-4 py-2 text-xs">Cancel</button>
             <button onclick="RajCoach.saveRoute()" class="btn-p px-5 py-2 text-xs">💾 Save Custom URL</button>`
        );
    }

    async function saveRoute() {
        const r = await RajOS.api("/api/v1/admin/custom-routes", "POST", {
            coaching_slug: document.getElementById("rtCoach").value,
            slug: document.getElementById("rtSlug").value.trim(),
            label: document.getElementById("rtLabel").value.trim(),
            status: document.getElementById("rtStatus").value,
            redirect_to: document.getElementById("rtRedir").value.trim(),
            expires_at: document.getElementById("rtExp").value.trim(),
            access_pin: document.getElementById("rtPin").value.trim(),
            allowed_course_ids: document.getElementById("rtBatches").value.split(",").map(x => x.trim()).filter(Boolean),
            disabled_message: document.getElementById("rtDisMsg").value.trim()
        });
        if (r.ok) { RajOS.closeModal(); RajOS.toast(r.data.message || "Saved!", "success"); RajOS.refreshCurrent(); }
        else RajOS.toast(r.data?.message || "Save failed", "error");
    }

    async function quickToggleRoute(slug, nextStatus) {
        const rt = _st.routesMap[slug];
        if (!rt) return;
        const r = await RajOS.api("/api/v1/admin/custom-routes", "POST", { ...rt, status: nextStatus });
        RajOS.toast(r.ok ? `Link ?u=${slug} set to ${nextStatus}` : "Update failed", r.ok ? "success" : "error");
        RajOS.refreshCurrent();
    }

    async function deleteRoute(slug) {
        const c = await RajOS.confirmAction({ title: "Delete Custom URL?", msg: `Delete '?u=${slug}' permanently?`, okLabel: "Delete" });
        if (!c.ok) return;
        const r = await RajOS.api(`/api/v1/admin/custom-routes/${encodeURIComponent(slug)}`, "DELETE");
        if (r.ok) { RajOS.toast("🗑 Deleted", "info"); RajOS.refreshCurrent(); }
    }

    // =====================================================================
    // MODULE 3: BUILT-IN LIVE API WORKBENCH (MINI-POSTMAN)
    // =====================================================================
    RajOS.registerModule("api_workbench", async (ws) => {
        _stopScanPoll();
        await _ensureProxiesLoaded();
        const coachings = RajOS.state.coachings || [];
        const selSlug = RajOS.state.activeCoaching || (coachings[0]?.slug || "");

        RajOS.setHeader(
            "Raj Master OS / Core / Live API Workbench",
            "🧪 Live API Workbench (Test Headers, Cookies, Crypto & Cloudflare Proxies)"
        );

        const defaultEps = ["my_courses", "free_courses", "subjects", "topics", "lectures", "video_details", "user_profile", "send_otp", "verify_otp", "login_pass", "test_series", "test_questions"];

        ws.innerHTML = `
            <div class="glass rounded-2xl p-5 space-y-4 text-xs">
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                        <label class="font-bold">Coaching</label>
                        <select id="wbCoach" class="inp mt-1">
                            ${coachings.map(c => `<option value="${E()(c.slug)}" ${selSlug === c.slug ? "selected" : ""}>${E()(c.name)} (${E()(c.slug)})</option>`).join("") || `<option value="">Add a coaching first</option>`}
                        </select>
                    </div>
                    <div>
                        <label class="font-bold">Endpoint Key</label>
                        <select id="wbEp" class="inp mt-1 font-mono">
                            ${defaultEps.map(ep => `<option value="${ep}">${ep}</option>`).join("")}
                        </select>
                    </div>
                    <div>
                        <label class="font-bold">Proxy Override</label>
                        <select id="wbProxy" class="inp mt-1">
                            <option value="">Auto (Coaching Routing Policy)</option>
                            <option value="__DIRECT__">Force DIRECT (No Proxy)</option>
                            ${_st.proxies.map(p => `<option value="${E()(p.proxy_id)}">Force: #${p.priority} ${E()(p.name)}</option>`).join("")}
                        </select>
                    </div>
                    <div class="flex items-end">
                        <button id="wbRunBtn" onclick="RajCoach.runWorkbench()" class="btn-p w-full py-2.5 text-xs">🚀 Run Live Test</button>
                    </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    <div><label class="font-bold">Optional Token (Blank = Auto Vault)</label><input id="wbTok" class="inp mt-1 font-mono" placeholder="Auto from Coaching Token Vault"></div>
                    <div><label class="font-bold">Optional UID</label><input id="wbUid" class="inp mt-1 font-mono" placeholder="Auto from JWT"></div>
                    <div><label class="font-bold">{course_id}</label><input id="wbCid" class="inp mt-1 font-mono" placeholder="e.g. 542"></div>
                    <div><label class="font-bold">{subject_id}</label><input id="wbSid" class="inp mt-1 font-mono" placeholder="e.g. 12"></div>
                    <div><label class="font-bold">{topic_id}</label><input id="wbTid" class="inp mt-1 font-mono" placeholder="e.g. 44"></div>
                    <div><label class="font-bold">{lecture_id}</label><input id="wbLid" class="inp mt-1 font-mono" placeholder="e.g. 380188"></div>
                    <div><label class="font-bold">{phone}</label><input id="wbPhone" class="inp mt-1 font-mono" placeholder="10-digit mobile"></div>
                    <div><label class="font-bold">{otp} / {test_id}</label><input id="wbExtra" class="inp mt-1 font-mono" placeholder="Optional"></div>
                </div>
            </div>

            <div id="wbOutputArea" class="glass rounded-2xl p-5 text-xs">
                <div class="text-center text-slate-500 font-bold py-6">Upar Coaching aur Endpoint select karke <b>🚀 Run Live Test</b> dabayein — final URL, sent headers, proxy route, latency aur decrypted JSON yahin live dikhega.</div>
            </div>`;
    });

    async function runWorkbench() {
        const slug = document.getElementById("wbCoach")?.value;
        if (!slug) return RajOS.toast("Pehle ek coaching add karein", "warning");
        const btn = document.getElementById("wbRunBtn");
        btn.disabled = true;
        btn.textContent = "⏳ Running Live Request...";

        const extraVal = document.getElementById("wbExtra").value.trim();
        const r = await RajOS.api("/api/v1/admin/workbench/test", "POST", {
            coaching_slug: slug,
            endpoint_key: document.getElementById("wbEp").value,
            override_proxy_id: document.getElementById("wbProxy").value,
            token: document.getElementById("wbTok").value.trim(),
            uid: document.getElementById("wbUid").value.trim(),
            params: {
                course_id: document.getElementById("wbCid").value.trim(),
                subject_id: document.getElementById("wbSid").value.trim(),
                topic_id: document.getElementById("wbTid").value.trim(),
                lecture_id: document.getElementById("wbLid").value.trim(),
                phone: document.getElementById("wbPhone").value.trim(),
                otp: extraVal,
                test_id: extraVal
            }
        });
        btn.disabled = false;
        btn.textContent = "🚀 Run Live Test";

        _st.wbResult = r.data?.workbench || r.data;
        renderWorkbenchOutput();
    }

    function switchWbTab(tab) {
        _st.wbTab = tab;
        renderWorkbenchOutput();
    }

    function renderWorkbenchOutput() {
        const box = document.getElementById("wbOutputArea");
        const w = _st.wbResult;
        if (!box || !w) return;

        const tab = _st.wbTab || "normalized";
        let viewObj = w.normalized ?? w.data ?? w;
        if (tab === "decrypted") viewObj = w.decrypted ?? w.data ?? w;
        else if (tab === "raw") viewObj = w.raw ?? w;
        else if (tab === "headers") viewObj = { target_url: w.target_url, sent_headers_redacted: w.sent_headers_redacted, attempts: w.attempts };
        else if (tab === "media") viewObj = w.media_links || { note: "Run endpoint 'video_details' to inspect extracted HD streams & PDFs." };

        box.innerHTML = `
            <div class="space-y-3">
                <div class="flex flex-wrap items-center justify-between gap-2 border-b border-sky-200 pb-2.5">
                    <div class="flex flex-wrap items-center gap-2">
                        ${P()(w.ok ? "SUCCESS" : "ERROR")}
                        <span class="pill bg-indigo-100 text-indigo-800">HTTP ${w.status_code || 0}</span>
                        <span class="pill bg-sky-100 text-sky-900">⏱ ${w.latency_ms || 0} ms</span>
                        <span class="pill bg-emerald-100 text-emerald-800">Route: ${E()(w.route_used || "N/A")}</span>
                        <span class="pill bg-slate-100 text-slate-700">Cookie: ${w.cookie_applied ? "YES" : "NO"}</span>
                    </div>
                    <button onclick='RajOS.copy(${JSON.stringify(RajOS.fmtJson(viewObj))}, "JSON copied!")' class="btn-sec px-3 py-1 text-[11px]">📋 Copy JSON</button>
                </div>
                <div class="font-mono text-[11px] p-2.5 rounded-xl bg-sky-50 border border-sky-200 break-all">
                    <b>Target URL:</b> ${E()(w.target_url || "--")}
                    ${w.error ? `<div class="text-rose-600 font-black mt-1">❌ ${E()(w.error)}</div>` : ""}
                </div>
                <div class="flex gap-1.5 flex-wrap">
                    ${[
                        ["normalized", "✨ Normalized"],
                        ["decrypted", "🔓 Decrypted"],
                        ["raw", "📦 Raw JSON"],
                        ["headers", "📨 Headers & Trace"],
                        ["media", "🎬 HD Media Links"]
                    ].map(([k, lbl]) => `<button onclick="RajCoach.switchWbTab('${k}')" class="subtab-btn ${tab === k ? "active" : ""}">${lbl}</button>`).join("")}
                </div>
                <pre class="code-box">${E()(RajOS.fmtJson(viewObj))}</pre>
            </div>`;
    }

    // =====================================================================
    // MODULE 4: FULL COURSE CMS, QA AUDIT & DUAL YT/TG SCANNER
    // =====================================================================
    RajOS.registerModule("cms_content", async (ws, opts = {}) => {
        if (opts.level) _st.cms.level = opts.level;
        const cSlug = RajOS.state.activeCoaching || (RajOS.state.coachings[0]?.slug || "");
        _st.cms.coachingSlug = cSlug;

        RajOS.setHeader(
            `Raj Master OS / Content / Course CMS & Scanner${cSlug ? ` (${cSlug})` : ""}`,
            "📚 Course CMS, Dual YT/TG Scanner & Manual Link Override",
            `<button onclick="RajCoach.runCmsQaAudit()" class="btn-sec px-3 py-2 text-xs">🔎 QA Health Audit</button>
             <button onclick="RajCoach.openCourseModal()" class="btn-p px-3.5 py-2 text-xs">+ New Course</button>`
        );

        await renderCmsWorkspace(ws);
    });

    async function renderCmsWorkspace(ws) {
        const cSlug = _st.cms.coachingSlug;
        const scanRes = await RajOS.api("/api/v1/admin/scanner/status");
        const sc = scanRes.data?.scan || {};

        const scannerBar = `
            <div class="glass rounded-2xl p-4 space-y-3 text-xs">
                <div class="flex flex-wrap justify-between items-center gap-2">
                    <div>
                        <div class="font-black text-sm">🚀 Multi-Coaching Dual Scanner &amp; Queue Controls (${E()(cSlug || "Select Coaching")})</div>
                        <div id="cmsScanPhase" class="text-[11px] font-bold text-slate-600">${E()(sc.current_phase || "Ready")} • New: ${sc.new_lectures_queued || 0} • Re-queued: ${sc.requeued_missing || 0}</div>
                    </div>
                    <div class="flex flex-wrap gap-1.5">
                        <button onclick="RajCoach.startScan('both')" class="btn-p px-3 py-1.5 text-[11px]">🚀 Scan Both</button>
                        <button onclick="RajCoach.startScan('only_yt')" class="px-3 py-1.5 rounded-xl bg-red-600 text-white font-black text-[11px] border-0 cursor-pointer">▶️ Scan YT Only</button>
                        <button onclick="RajCoach.startScan('only_tg')" class="px-3 py-1.5 rounded-xl bg-sky-600 text-white font-black text-[11px] border-0 cursor-pointer">✈️ Scan TG Only</button>
                        ${sc.running ? `<button onclick="RajCoach.stopScan()" class="btn-danger px-3 py-1.5 text-[11px]">⏹ Stop</button>` : ""}
                    </div>
                </div>
                ${(sc.running || (sc.logs && sc.logs.length)) ? `
                    <div class="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                        <div class="h-full bg-blue-600 transition-all" style="width:${sc.progress_percent || 0}%"></div>
                    </div>
                    <pre class="code-box max-h-36">${E()((sc.logs || []).slice(-18).join("\n"))}</pre>` : ""}
                <div class="flex flex-wrap gap-1.5 pt-1 border-t border-sky-100">
                    <button onclick="RajCoach.queueAction('retry_failed','both')" class="btn-sec px-2.5 py-1 text-[10px]">🔁 Retry Failed (Both)</button>
                    <button onclick="RajCoach.queueAction('retry_failed','yt')" class="btn-sec px-2.5 py-1 text-[10px]">▶️ Retry Failed YT</button>
                    <button onclick="RajCoach.queueAction('retry_failed','tg')" class="btn-sec px-2.5 py-1 text-[10px]">✈️ Retry Failed TG</button>
                    <button onclick="RajCoach.queueAction('clear_pending_failed','both')" class="btn-danger px-2.5 py-1 text-[10px]">🧹 Clear Incomplete Queue</button>
                </div>
            </div>`;

        if (sc.running && !_st.scanPollTimer) {
            _st.scanPollTimer = setInterval(() => {
                if (RajOS.state.activeModule === "cms_content") renderCmsWorkspace(document.getElementById("rajWorkspace"));
                else _stopScanPoll();
            }, 3500);
        } else if (!sc.running) {
            _stopScanPoll();
        }

        const lvl = _st.cms.level;
        let body = "";

        if (lvl === "courses") {
            const qs = cSlug ? `?coaching_slug=${encodeURIComponent(cSlug)}` : "";
            const r = await RajOS.api(`/api/v1/admin/cms/courses${qs}`);
            const list = r.data?.courses || [];
            _st.cms.coursesMap = {};
            list.forEach(c => { _st.cms.coursesMap[`${c.coaching_slug}::${c.course_id}`] = c; });

            body = `
                <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    ${list.map(c => {
                        const key = `${c.coaching_slug}::${c.course_id}`;
                        const yt = c.yt_stats || {};
                        const tg = c.tg_stats || {};
                        return `
                        <div class="glass rounded-2xl p-4 space-y-3 text-xs">
                            <div class="flex justify-between items-start gap-2">
                                <div class="min-w-0">
                                    <div class="font-black text-sm truncate">${E()(c.course_name)}</div>
                                    <div class="font-mono text-[10px] text-slate-500">${E()(c.coaching_slug)} • ID #${E()(c.course_id)} • 💾 ${c.storage_gb || 0} GB</div>
                                </div>
                                ${P()(c.publish_status || "published")}
                            </div>
                            <div class="space-y-1.5">
                                <div class="flex justify-between text-[10px] font-black text-red-700"><span>▶️ YouTube: ${yt.completed || 0}/${c.total_lectures || 0} (F:${yt.failed || 0})</span><span>${yt.progress_pct || 0}%</span></div>
                                <div class="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden"><div class="h-full bg-red-600" style="width:${yt.progress_pct || 0}%"></div></div>
                                <div class="flex justify-between text-[10px] font-black text-sky-800"><span>✈️ Telegram: ${tg.completed || 0}/${c.total_lectures || 0} (F:${tg.failed || 0})</span><span>${tg.progress_pct || 0}%</span></div>
                                <div class="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden"><div class="h-full bg-sky-600" style="width:${tg.progress_pct || 0}%"></div></div>
                            </div>
                            <div class="flex flex-wrap gap-1.5 pt-1 border-t border-sky-100">
                                <button onclick="RajCoach.openCmsSubjects('${E()(key)}')" class="btn-p flex-1 py-1.5 text-[11px]">📂 Subjects →</button>
                                <button onclick="RajCoach.openCourseModal('${E()(key)}')" class="btn-sec px-2.5 py-1.5 text-[11px]">✏️</button>
                                <button onclick="RajCoach.recheckScope({coaching_slug:'${E()(c.coaching_slug)}',course_id:'${E()(c.course_id)}'})" class="btn-sec px-2.5 py-1.5 text-[11px]" title="Recheck Course">🔁</button>
                                <button onclick="RajCoach.deleteCourse('${E()(c.coaching_slug)}','${E()(c.course_id)}')" class="btn-danger px-2.5 py-1.5 text-[11px]">🗑</button>
                            </div>
                        </div>`;
                    }).join("") || `<div class="col-span-full glass rounded-2xl p-6 text-center text-xs font-bold text-slate-500">Koi course nahi mila. Scanner chalayein ya "+ New Course" add karein.</div>`}
                </div>`;
        } else if (lvl === "subjects") {
            const crs = _st.cms.course;
            const r = await RajOS.api(`/api/v1/admin/cms/subjects?coaching_slug=${encodeURIComponent(crs.coaching_slug)}&course_id=${encodeURIComponent(crs.course_id)}`);
            const subs = r.data?.subjects || [];
            _st.cms.subjectsMap = {};
            subs.forEach(s => { _st.cms.subjectsMap[s.subject_id] = s; });

            body = `
                <div class="glass rounded-2xl p-5 space-y-4 text-xs">
                    <div class="flex flex-wrap justify-between items-center gap-2 border-b border-sky-200 pb-2.5">
                        <div class="font-black text-sm">📚 ${E()(crs.course_name)} → Subjects (${subs.length})</div>
                        <div class="flex gap-1.5">
                            <button onclick="RajCoach.cmsBack('courses')" class="btn-sec px-3 py-1.5 text-xs">← Courses</button>
                            <button onclick="RajCoach.openSubjectModal()" class="btn-p px-3 py-1.5 text-xs">+ Add Subject</button>
                        </div>
                    </div>
                    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        ${subs.map(s => `
                            <div class="p-3.5 rounded-2xl bg-white border border-sky-200 space-y-2">
                                <div class="font-black text-sm">${E()(s.subject_name)}</div>
                                <div class="font-mono text-[10px] text-slate-500">ID: ${E()(s.subject_id)} • TG Topic: ${E()(s.tg_topic_id || "Default")}</div>
                                <div class="flex gap-1.5">
                                    <button onclick="RajCoach.openCmsTopics('${E()(s.subject_id)}')" class="btn-p flex-1 py-1.5 text-[11px]">📂 Topics →</button>
                                    <button onclick="RajCoach.openSubjectModal('${E()(s.subject_id)}')" class="btn-sec px-2.5 py-1.5 text-[11px]">✏️ TG Topic</button>
                                </div>
                            </div>`).join("") || `<div class="col-span-full text-slate-500 font-bold">No subjects yet.</div>`}
                    </div>
                </div>`;
        } else if (lvl === "topics") {
            const crs = _st.cms.course;
            const sub = _st.cms.subject;
            const r = await RajOS.api(`/api/v1/admin/cms/topics?coaching_slug=${encodeURIComponent(crs.coaching_slug)}&course_id=${encodeURIComponent(crs.course_id)}&subject_id=${encodeURIComponent(sub.subject_id)}`);
            const tops = r.data?.topics || [];
            _st.cms.topicsMap = {};
            tops.forEach(t => { _st.cms.topicsMap[t.topic_id] = t; });

            body = `
                <div class="glass rounded-2xl p-5 space-y-4 text-xs">
                    <div class="flex flex-wrap justify-between items-center gap-2 border-b border-sky-200 pb-2.5">
                        <div class="font-black text-sm">📂 ${E()(sub.subject_name)} → Topics (${tops.length})</div>
                        <div class="flex gap-1.5">
                            <button onclick="RajCoach.cmsBack('subjects')" class="btn-sec px-3 py-1.5 text-xs">← Subjects</button>
                            <button onclick="RajCoach.openTopicModal()" class="btn-p px-3 py-1.5 text-xs">+ Add Topic</button>
                        </div>
                    </div>
                    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        ${tops.map(t => `
                            <div class="p-3.5 rounded-2xl bg-white border border-sky-200 flex justify-between items-center gap-2">
                                <div class="min-w-0">
                                    <div class="font-black truncate">${E()(t.topic_name)}</div>
                                    <div class="text-[10px] text-slate-500 font-mono">${E()(t.chapter_name || "Chapter")} • #${E()(t.topic_id)}</div>
                                </div>
                                <button onclick="RajCoach.openCmsLectures('${E()(t.topic_id)}')" class="btn-p px-3 py-1.5 text-[11px] shrink-0">🎬 Classes →</button>
                            </div>`).join("") || `<div class="col-span-full text-slate-500 font-bold">No topics yet.</div>`}
                    </div>
                </div>`;
        } else if (lvl === "lectures") {
            const crs = _st.cms.course;
            const sub = _st.cms.subject;
            const top = _st.cms.topic;
            const r = await RajOS.api(`/api/v1/admin/cms/lectures?coaching_slug=${encodeURIComponent(crs.coaching_slug)}&course_id=${encodeURIComponent(crs.course_id)}&subject_id=${encodeURIComponent(sub.subject_id)}&topic_id=${encodeURIComponent(top.topic_id)}`);
            const lecs = r.data?.lectures || [];
            _st.cms.lecturesMap = {};
            lecs.forEach(l => { _st.cms.lecturesMap[l.lecture_id] = l; });

            body = `
                <div class="glass rounded-2xl p-5 space-y-4 text-xs">
                    <div class="flex flex-wrap justify-between items-center gap-2 border-b border-sky-200 pb-2.5">
                        <div class="font-black text-sm">🎬 ${E()(top.topic_name)} → Classes (${lecs.length})</div>
                        <div class="flex flex-wrap gap-1.5">
                            <button onclick="RajCoach.cmsBack('topics')" class="btn-sec px-3 py-1.5 text-xs">← Topics</button>
                            <button onclick="RajCoach.bulkActionSelected('pending')" class="btn-sec px-3 py-1.5 text-xs">🔁 Bulk Re-Queue</button>
                            <button onclick="RajCoach.openLectureOverrideModal()" class="btn-p px-3 py-1.5 text-xs">+ Add Class</button>
                        </div>
                    </div>
                    <div class="space-y-2">
                        ${lecs.map(l => `
                            <div class="p-3 rounded-xl bg-white border border-sky-200 flex flex-wrap justify-between items-center gap-2">
                                <div class="flex items-center gap-2.5 min-w-0 flex-1">
                                    <input type="checkbox" class="cms-lec-chk w-4 h-4 accent-blue-600" value="${E()(l.lecture_id)}">
                                    <div class="min-w-0">
                                        <div class="font-black truncate">#${E()(l.seq_code || "000")} ${E()(l.title)}</div>
                                        <div class="text-[10px] font-bold text-slate-500 flex flex-wrap gap-2 mt-0.5">
                                            <span>ID: ${E()(l.lecture_id)}</span>
                                            <span>YT: <b class="${l.yt_video_id ? "text-emerald-700" : "text-amber-700"}">${E()(l.yt_video_id || l.yt_status || "pending")}</b></span>
                                            <span>TG: <b class="${l.tg_video_msg_id ? "text-sky-700" : "text-amber-700"}">${E()(l.tg_video_msg_id || l.tg_status || "pending")}</b></span>
                                            <span>PDF: <b>${l.drive_pdf1_id ? "✅ Drive" : (l.source_pdf1_url ? "⏳ Src" : "--")}</b></span>
                                        </div>
                                    </div>
                                </div>
                                <div class="flex items-center gap-1.5">
                                    ${P()(l.status || "pending")}
                                    <button onclick="RajCoach.openLectureOverrideModal('${E()(l.lecture_id)}')" class="btn-p px-2.5 py-1 text-[10px]">✏️ Override</button>
                                    <button onclick="RajCoach.recheckScope({coaching_slug:'${E()(crs.coaching_slug)}',lecture_id:'${E()(l.lecture_id)}'})" class="btn-sec px-2 py-1 text-[10px]">🔁</button>
                                </div>
                            </div>`).join("") || `<div class="text-slate-500 font-bold">No lectures in this topic.</div>`}
                    </div>
                </div>`;
        }

        ws.innerHTML = `${scannerBar}${body}`;
    }

    async function startScan(target) {
        const slug = _st.cms.coachingSlug;
        if (!slug) return RajOS.toast("Sidebar mein pehle Active Coaching select karein!", "warning");
        const r = await RajOS.api("/api/v1/admin/scanner/start", "POST", { coaching_slug: slug, scan_target: target });
        RajOS.toast(r.data?.message || "Scan triggered", r.ok ? "success" : "error");
        if (r.ok) renderCmsWorkspace(document.getElementById("rajWorkspace"));
    }

    async function stopScan() {
        await RajOS.api("/api/v1/admin/scanner/stop", "POST", {});
        RajOS.toast("⏹ Stop signal sent", "warning");
    }

    async function queueAction(action, target) {
        if (action === "clear_pending_failed") {
            const c = await RajOS.confirmAction({ title: "Clear Incomplete Queue?", msg: "Delete un-uploaded pending/failed items?", okLabel: "Clear" });
            if (!c.ok) return;
        }
        const r = await RajOS.api("/api/v1/admin/queue/action", "POST", {
            action, target, coaching_slug: _st.cms.coachingSlug
        });
        RajOS.toast(r.data?.message || "Done", r.ok ? "success" : "error");
        renderCmsWorkspace(document.getElementById("rajWorkspace"));
    }

    async function recheckScope(scopeObj) {
        const tgt = prompt("Recheck Target: type 'both', 'yt', or 'tg':", "both");
        if (!tgt) return;
        const r = await RajOS.api("/api/v1/admin/queue/action", "POST", { action: "recheck", target: tgt.trim().toLowerCase(), ...scopeObj });
        RajOS.toast(r.data?.message || "Re-queued", r.ok ? "success" : "error");
        renderCmsWorkspace(document.getElementById("rajWorkspace"));
    }

    async function runCmsQaAudit() {
        const qs = _st.cms.coachingSlug ? `?coaching_slug=${encodeURIComponent(_st.cms.coachingSlug)}` : "";
        const r = await RajOS.api(`/api/v1/admin/cms/qa-audit${qs}`);
        if (!r.ok) return RajOS.toast("QA Audit failed", "error");
        const d = r.data;
        RajOS.openModal(
            "🔎 Content Quality & Health Score Audit",
            `<div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                <div class="p-3 rounded-xl bg-emerald-50"><div class="text-xl font-black text-emerald-700">${d.course_health_score_pct}%</div><div class="text-[10px] font-bold">Health Score</div></div>
                <div class="p-3 rounded-xl bg-rose-50"><div class="text-xl font-black text-rose-700">${d.missing_video_count}</div><div class="text-[10px] font-bold">Missing Video</div></div>
                <div class="p-3 rounded-xl bg-amber-50"><div class="text-xl font-black text-amber-700">${d.missing_thumb_count}</div><div class="text-[10px] font-bold">Missing Thumb</div></div>
                <div class="p-3 rounded-xl bg-indigo-50"><div class="text-xl font-black text-indigo-700">${d.duplicate_lectures_count}</div><div class="text-[10px] font-bold">Duplicates</div></div>
             </div>
             <pre class="code-box">${E()(RajOS.fmtJson(d.samples))}</pre>`
        );
    }

    function openCmsSubjects(courseKey) {
        _st.cms.course = _st.cms.coursesMap[courseKey];
        _st.cms.level = "subjects";
        renderCmsWorkspace(document.getElementById("rajWorkspace"));
    }
    function openCmsTopics(subId) {
        _st.cms.subject = _st.cms.subjectsMap[subId];
        _st.cms.level = "topics";
        renderCmsWorkspace(document.getElementById("rajWorkspace"));
    }
    function openCmsLectures(topId) {
        _st.cms.topic = _st.cms.topicsMap[topId];
        _st.cms.level = "lectures";
        renderCmsWorkspace(document.getElementById("rajWorkspace"));
    }
    function cmsBack(lvl) {
        _st.cms.level = lvl;
        renderCmsWorkspace(document.getElementById("rajWorkspace"));
    }

    function openCourseModal(courseKey = "") {
        const c = courseKey ? (_st.cms.coursesMap[courseKey] || {}) : {};
        RajOS.openModal(
            courseKey ? `✏️ Edit Course #${c.course_id}` : "📚 Create New Course",
            `<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div><label class="font-bold">Coaching Slug *</label><input id="cmCrsSlug" class="inp mt-1" value="${E()(c.coaching_slug || _st.cms.coachingSlug || "")}"></div>
                <div><label class="font-bold">Course ID (Auto if blank)</label><input id="cmCrsId" class="inp mt-1 font-mono" value="${E()(c.course_id || "")}" ${courseKey ? "readonly" : ""}></div>
                <div class="sm:col-span-2"><label class="font-bold">Course Title *</label><input id="cmCrsName" class="inp mt-1" value="${E()(c.course_name || "")}"></div>
                <div><label class="font-bold">Publish Status</label>
                    <select id="cmCrsPub" class="inp mt-1">
                        ${["published", "draft", "scheduled", "archived"].map(s => `<option value="${s}" ${(c.publish_status || "published") === s ? "selected" : ""}>${s.toUpperCase()}</option>`).join("")}
                    </select>
                </div>
                <div><label class="font-bold">Upload Mode</label>
                    <select id="cmCrsUp" class="inp mt-1">
                        ${["both", "only_yt", "only_tg"].map(s => `<option value="${s}" ${(c.upload_mode || "both") === s ? "selected" : ""}>${s.toUpperCase()}</option>`).join("")}
                    </select>
                </div>
                <div><label class="font-bold">Playback Mode</label>
                    <select id="cmCrsPlay" class="inp mt-1">
                        <option value="vault_first" ${(c.playback_mode || "vault_first") === "vault_first" ? "selected" : ""}>☁️ YT HD Vault First</option>
                        <option value="hls_live" ${c.playback_mode === "hls_live" ? "selected" : ""}>📡 Live HLS Proxy</option>
                    </select>
                </div>
                <div><label class="font-bold">Priority</label>
                    <select id="cmCrsPri" class="inp mt-1">
                        <option value="normal" ${(c.priority || "normal") === "normal" ? "selected" : ""}>Normal</option>
                        <option value="high" ${c.priority === "high" ? "selected" : ""}>🔥 High</option>
                    </select>
                </div>
                <div><label class="font-bold">Telegram Channel/Group ID</label><input id="cmCrsTg" class="inp mt-1 font-mono" value="${E()(c.tg_channel_id || "")}" placeholder="-100..."></div>
                <div><label class="font-bold">Price (INR, 0 = Free)</label><input id="cmCrsPrice" type="number" class="inp mt-1" value="${E()(c.price_inr ?? 0)}"></div>
                <div class="sm:col-span-2"><label class="font-bold">Thumbnail / Logo URL</label><input id="cmCrsLogo" class="inp mt-1" value="${E()(c.exam_logo || "")}"></div>
            </div>`,
            `<button onclick="RajOS.closeModal()" class="btn-sec px-4 py-2 text-xs">Cancel</button>
             <button onclick="RajCoach.saveCourse()" class="btn-p px-5 py-2 text-xs">💾 Save Course</button>`
        );
    }

    async function saveCourse() {
        const price = parseFloat(document.getElementById("cmCrsPrice").value) || 0;
        const r = await RajOS.api("/api/v1/admin/cms/courses", "POST", {
            coaching_slug: document.getElementById("cmCrsSlug").value.trim(),
            course_id: document.getElementById("cmCrsId").value.trim(),
            course_name: document.getElementById("cmCrsName").value.trim(),
            publish_status: document.getElementById("cmCrsPub").value,
            upload_mode: document.getElementById("cmCrsUp").value,
            playback_mode: document.getElementById("cmCrsPlay").value,
            priority: document.getElementById("cmCrsPri").value,
            tg_channel_id: document.getElementById("cmCrsTg").value.trim(),
            price_inr: price,
            is_paid: price > 0,
            exam_logo: document.getElementById("cmCrsLogo").value.trim()
        });
        if (r.ok) { RajOS.closeModal(); RajOS.toast("✅ Course Saved!", "success"); renderCmsWorkspace(document.getElementById("rajWorkspace")); }
        else RajOS.toast(r.data?.message || "Failed", "error");
    }

    async function deleteCourse(slug, cid) {
        const c = await RajOS.confirmAction({ title: `Archive / Delete Course #${cid}?`, msg: "Safe archive recommended; type 'HARD' in reason for permanent delete.", okLabel: "Confirm" });
        if (!c.ok) return;
        const hard = c.reason.toUpperCase() === "HARD";
        const r = await RajOS.api("/api/v1/admin/cms/courses/delete", "POST", { coaching_slug: slug, course_id: cid, hard_delete: hard });
        RajOS.toast(r.data?.message || "Done", r.ok ? "info" : "error");
        renderCmsWorkspace(document.getElementById("rajWorkspace"));
    }

    function openSubjectModal(subId = "") {
        const s = subId ? (_st.cms.subjectsMap[subId] || {}) : {};
        RajOS.openModal(
            subId ? `✏️ Subject & Topic-Wise TG Settings` : "+ Add Subject",
            `<input id="subId" type="hidden" value="${E()(s.subject_id || "")}">
             <div><label class="font-bold">Subject Name</label><input id="subName" class="inp mt-1" value="${E()(s.subject_name || "")}"></div>
             <div><label class="font-bold">Override TG Channel ID (Optional)</label><input id="subTgCh" class="inp mt-1 font-mono" value="${E()(s.tg_channel_id || "")}" placeholder="-100..."></div>
             <div><label class="font-bold">Forum Topic / Thread ID (Topic-Wise Index)</label><input id="subTgTop" class="inp mt-1 font-mono" value="${E()(s.tg_topic_id || "")}" placeholder="e.g. 14"></div>`,
            `<button onclick="RajOS.closeModal()" class="btn-sec px-4 py-2 text-xs">Cancel</button>
             <button onclick="RajCoach.saveSubject()" class="btn-p px-4 py-2 text-xs">💾 Save Subject</button>`,
            "max-w-sm"
        );
    }

    async function saveSubject() {
        const crs = _st.cms.course;
        const r = await RajOS.api("/api/v1/admin/cms/subjects", "POST", {
            coaching_slug: crs.coaching_slug,
            course_id: crs.course_id,
            subject_id: document.getElementById("subId").value.trim(),
            subject_name: document.getElementById("subName").value.trim(),
            tg_channel_id: document.getElementById("subTgCh").value.trim(),
            tg_topic_id: document.getElementById("subTgTop").value.trim()
        });
        if (r.ok) { RajOS.closeModal(); RajOS.toast("✅ Subject saved", "success"); renderCmsWorkspace(document.getElementById("rajWorkspace")); }
    }

    function openTopicModal() {
        RajOS.openModal(
            "+ Add Topic / Chapter",
            `<div><label class="font-bold">Topic Name</label><input id="tpName" class="inp mt-1"></div>
             <div><label class="font-bold">Chapter / Section Name</label><input id="tpChap" class="inp mt-1" placeholder="Chapter 1"></div>`,
            `<button onclick="RajOS.closeModal()" class="btn-sec px-4 py-2 text-xs">Cancel</button>
             <button onclick="RajCoach.saveTopic()" class="btn-p px-4 py-2 text-xs">💾 Save</button>`,
            "max-w-sm"
        );
    }

    async function saveTopic() {
        const r = await RajOS.api("/api/v1/admin/cms/topics", "POST", {
            coaching_slug: _st.cms.course.coaching_slug,
            course_id: _st.cms.course.course_id,
            subject_id: _st.cms.subject.subject_id,
            topic_name: document.getElementById("tpName").value.trim(),
            chapter_name: document.getElementById("tpChap").value.trim()
        });
        if (r.ok) { RajOS.closeModal(); RajOS.toast("✅ Topic saved", "success"); renderCmsWorkspace(document.getElementById("rajWorkspace")); }
    }

    function openLectureOverrideModal(lid = "") {
        const l = lid ? (_st.cms.lecturesMap[lid] || {}) : {};
        RajOS.openModal(
            lid ? `✏️ Override Links: #${lid}` : "+ Add New Class / Lecture",
            `<input id="ovLid" type="hidden" value="${E()(l.lecture_id || "")}">
             <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div class="sm:col-span-2"><label class="font-bold">Class Title</label><input id="ovTitle" class="inp mt-1" value="${E()(l.title || "")}"></div>
                <div class="sm:col-span-2"><label class="font-bold">YouTube ID or Full Link (Auto-supports /live/, /shorts/, youtu.be/)</label><input id="ovYt" class="inp mt-1 font-mono" value="${E()(l.yt_video_id || "")}" placeholder="e.g. https://youtube.com/live/dQw4w9WgXcQ"></div>
                <div><label class="font-bold">Google Drive PDF 1 ID / Link</label><input id="ovPdf1" class="inp mt-1 font-mono" value="${E()(l.drive_pdf1_id || "")}"></div>
                <div><label class="font-bold">Google Drive PDF 2 ID / Link</label><input id="ovPdf2" class="inp mt-1 font-mono" value="${E()(l.drive_pdf2_id || "")}"></div>
                <div><label class="font-bold">Drive Thumbnail ID</label><input id="ovThumb" class="inp mt-1 font-mono" value="${E()(l.drive_thumb_id || "")}"></div>
                <div><label class="font-bold">TG Video Message ID</label><input id="ovTgVid" class="inp mt-1 font-mono" value="${E()(l.tg_video_msg_id || "")}"></div>
                <div class="sm:col-span-2"><label class="font-bold">Direct HLS / MP4 Source Video URL (Optional)</label><input id="ovSrcVid" class="inp mt-1 font-mono" value="${E()(l.source_video_url || "")}"></div>
             </div>`,
            `<button onclick="RajOS.closeModal()" class="btn-sec px-4 py-2 text-xs">Cancel</button>
             <button onclick="RajCoach.saveLectureOverride()" class="btn-p px-5 py-2 text-xs">💾 Save &amp; Activate</button>`
        );
    }

    async function saveLectureOverride() {
        const crs = _st.cms.course;
        const sub = _st.cms.subject;
        const top = _st.cms.topic;
        const r = await RajOS.api("/api/v1/admin/cms/lectures", "POST", {
            coaching_slug: crs.coaching_slug,
            course_id: crs.course_id,
            course_name: crs.course_name,
            subject_id: sub.subject_id,
            subject_name: sub.subject_name,
            topic_id: top.topic_id,
            topic_name: top.topic_name,
            lecture_id: document.getElementById("ovLid").value.trim(),
            title: document.getElementById("ovTitle").value.trim(),
            yt_video_id: document.getElementById("ovYt").value.trim(),
            drive_pdf1_id: document.getElementById("ovPdf1").value.trim(),
            drive_pdf2_id: document.getElementById("ovPdf2").value.trim(),
            drive_thumb_id: document.getElementById("ovThumb").value.trim(),
            tg_video_msg_id: document.getElementById("ovTgVid").value.trim(),
            source_video_url: document.getElementById("ovSrcVid").value.trim()
        });
        if (r.ok) { RajOS.closeModal(); RajOS.toast("✅ Lecture updated!", "success"); renderCmsWorkspace(document.getElementById("rajWorkspace")); }
        else RajOS.toast(r.data?.message || "Failed", "error");
    }

    async function bulkActionSelected(statusVal) {
        const ids = [];
        document.querySelectorAll(".cms-lec-chk:checked").forEach(el => ids.push(el.value));
        if (!ids.length) return RajOS.toast("Kam se kam 1 lecture select karein", "warning");
        const r = await RajOS.api("/api/v1/admin/cms/bulk-edit", "POST", {
            coaching_slug: _st.cms.course.coaching_slug,
            lecture_ids: ids,
            patch: { status: statusVal, yt_status: statusVal, tg_status: statusVal }
        });
        RajOS.toast(r.data?.message || "Updated", r.ok ? "success" : "error");
        renderCmsWorkspace(document.getElementById("rajWorkspace"));
    }

    return {
        switchFolderTab,
        selectEndpointKey,
        addCustomEndpointKey,
        addHeaderRow,
        addCookiePairRow,
        saveCoachingFolder,
        openCloneModal,
        runCloneCoaching,
        deleteCoaching,
        saveTokenVault,
        deleteTokenVault,
        openRouteModal,
        saveRoute,
        quickToggleRoute,
        deleteRoute,
        runWorkbench,
        switchWbTab,
        startScan,
        stopScan,
        queueAction,
        recheckScope,
        runCmsQaAudit,
        openCmsSubjects,
        openCmsTopics,
        openCmsLectures,
        cmsBack,
        openCourseModal,
        saveCourse,
        deleteCourse,
        openSubjectModal,
        saveSubject,
        openTopicModal,
        saveTopic,
        openLectureOverrideModal,
        saveLectureOverride,
        bulkActionSelected
    };
})();
