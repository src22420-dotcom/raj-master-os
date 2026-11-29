// =========================================================================
// RAJ PROJECT — MASTER CONTROL OS | FILE 16/22: assets/raj-ops.js
// Registers Final 7 Core Modules (Completes Phase 3 Master OS):
// 1. observability      -> Health, Metrics, Traces, 12-Cat Logs, Incidents, Cost
// 2. automation_rules   -> No-Code IF-THEN Rules & HMAC Webhooks
// 3. db_secrets         -> Multi-Shard DB Control, Schema Viewer & Secret Vault
// 4. staging_deploy     -> Staging/Prod Diff, Drift, Approvals, Versions, Safe Config
// 5. backup_dr          -> JSON Backup, Telegram Export, Dry-Run Restore & DR Drill
// 6. localization_legal -> Translations, Domains/SSL, Custom Fields, Legal, Dict
// 7. emergency_center   -> RED EMERGENCY CENTER (All 16 Audited Kill-Switches)
// =========================================================================

window.RajOps = (function () {
    const E = () => RajOS.esc;
    const P = () => RajOS.statusPill;

    const _c = {
        tabs: {
            obs: "summary",
            auto: "rules",
            db: "overview",
            stg: "staging",
            loc: "translations"
        },
        logCat: "audit",
        logQuery: "",
        rules: {},
        webhooks: {},
        incidents: {},
        pendingImportPayload: null
    };

    function _subTabs(group, items) {
        const cur = _c.tabs[group];
        return `<div class="flex gap-2 overflow-x-auto pb-1">${items.map(([id, lbl]) =>
            `<button onclick="RajOps.setTab('${group}','${id}')" class="subtab-btn ${cur === id ? "active" : ""}">${lbl}</button>`
        ).join("")}</div>`;
    }

    function setTab(group, tabId) {
        _c.tabs[group] = tabId;
        RajOS.refreshCurrent();
    }

    // =====================================================================
    // 1. OBSERVABILITY, TRACES, 12-CATEGORY LOGS, INCIDENTS & COST PLANNER
    // =====================================================================
    RajOS.registerModule("observability", async (ws) => {
        const tab = _c.tabs.obs;
        RajOS.setHeader(
            "Raj Master OS / Operations / Observability Center",
            "📊 Observability, Distributed Traces, Logs, Incidents & Cost",
            `<button onclick="RajOps.openIncidentModal()" class="btn-p px-3.5 py-2 text-xs">+ Log Incident</button>`
        );

        const nav = _subTabs("obs", [
            ["summary", "📡 Health & Metrics"],
            ["logs", "📜 Logs, Errors & Traces"],
            ["incidents", "🚒 Incidents & SLA"],
            ["cost", "💰 Cost & Quota Planner"]
        ]);

        if (tab === "summary") {
            const [sRes, hRes] = await Promise.all([
                RajOS.api("/api/v1/admin/obs/summary"),
                RajOS.api("/api/v1/admin/health/global")
            ]);
            const s = sRes.data || {};
            const h = hRes.data || {};
            const m = s.metrics || {};
            const dep = h.dependencies || s.dependency_check || {};
            const cbs = s.circuit_breakers || {};

            ws.innerHTML = `${nav}
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                    <div class="glass rounded-2xl p-5 space-y-3">
                        <h3 class="font-black text-sm border-b border-sky-200 pb-2">🩺 Global Component Health</h3>
                        <div class="space-y-2">
                            ${(h.components || []).map(cp => `
                                <div class="p-2.5 rounded-xl bg-white border border-sky-200 flex justify-between items-center gap-2">
                                    <div><div class="font-black">${E()(cp.name)}</div><div class="text-[10px] font-bold text-slate-500">${E()(cp.detail)}</div></div>
                                    ${P()(cp.status)}
                                </div>`).join("")}
                        </div>
                    </div>

                    <div class="glass rounded-2xl p-5 space-y-3">
                        <h3 class="font-black text-sm border-b border-sky-200 pb-2">🔗 Dependency Check &amp; Service Catalog</h3>
                        ${(dep.blockers || []).map(b => `<div class="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-black">🚨 Blocker: ${E()(b)}</div>`).join("")}
                        ${(dep.warnings || []).map(w => `<div class="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 font-bold">⚠️ Warning: ${E()(w)}</div>`).join("")}
                        ${!(dep.blockers?.length || dep.warnings?.length) ? `<div class="p-3 rounded-xl bg-emerald-50 text-emerald-800 font-black">✅ All cross-module dependencies healthy!</div>` : ""}
                        <div class="space-y-1.5 pt-2">
                            <div class="text-[10px] font-black uppercase text-sky-800">Service Catalog (${(s.services || []).length})</div>
                            ${(s.services || []).map(sv => `
                                <div class="p-2 rounded-xl bg-sky-50 flex justify-between items-center font-bold">
                                    <span>${E()(sv.name)} <span class="text-[10px] text-slate-500">(${E()(sv.version)})</span></span>
                                    ${P()(sv.criticality || "MEDIUM")}
                                </div>`).join("")}
                        </div>
                    </div>
                </div>

                <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                    <div class="glass rounded-2xl p-5 space-y-2.5">
                        <h3 class="font-black text-sm border-b border-sky-200 pb-2">⚡ Top &amp; Slow Endpoints (Avg ${m.avg_latency_ms || 0} ms • Err ${m.error_rate_pct || 0}%)</h3>
                        <div class="space-y-1.5 max-h-64 overflow-y-auto">
                            ${(m.top_endpoints || []).map(ep => `
                                <div class="p-2 rounded-xl bg-white border border-sky-100 flex justify-between font-mono text-[11px]">
                                    <span class="font-black truncate">${E()(ep.endpoint)}</span>
                                    <span class="shrink-0">Req:${ep.count} • Err:${ep.errors} • <b>${ep.avg_ms}ms</b></span>
                                </div>`).join("") || `<div class="text-slate-500 font-bold">No requests recorded since boot.</div>`}
                        </div>
                    </div>

                    <div class="glass rounded-2xl p-5 space-y-2.5">
                        <h3 class="font-black text-sm border-b border-sky-200 pb-2">🔌 Active Circuit Breakers (${Object.keys(cbs).length})</h3>
                        <div class="space-y-1.5 max-h-64 overflow-y-auto">
                            ${Object.entries(cbs).map(([k, v]) => `
                                <div class="p-2.5 rounded-xl bg-white border border-sky-100 flex justify-between items-center gap-2">
                                    <div class="min-w-0"><div class="font-mono font-black truncate">${E()(k)}</div><div class="text-[10px] text-slate-500">Fails: ${v.failures} • ${E()(v.last_err || "OK")}</div></div>
                                    ${P()(v.state === "CLOSED" ? "HEALTHY" : (v.state === "OPEN" ? "DOWN" : "WARNING"))}
                                </div>`).join("") || `<div class="p-3 rounded-xl bg-emerald-50 text-emerald-800 font-bold">All upstream circuits CLOSED (healthy).</div>`}
                        </div>
                    </div>
                </div>`;
            return;
        }

        if (tab === "logs") {
            const cats = ["audit", "error", "traces", "security", "api", "app", "worker", "deployment", "payment", "notification", "alerts", "webhooks"];
            const r = await RajOS.api(`/api/v1/admin/obs/logs?category=${encodeURIComponent(_c.logCat)}&limit=60&q=${encodeURIComponent(_c.logQuery)}`);
            const logs = r.data?.logs || [];

            ws.innerHTML = `${nav}
                <div class="glass rounded-2xl p-5 space-y-3 text-xs">
                    <div class="flex flex-wrap gap-2 items-center">
                        <select id="obsLogCat" onchange="RajOps.changeLogFilter()" class="inp w-auto font-black uppercase">
                            ${cats.map(ct => `<option value="${ct}" ${_c.logCat === ct ? "selected" : ""}>${ct.toUpperCase()} LOGS</option>`).join("")}
                        </select>
                        <input id="obsLogQ" class="inp flex-1 min-w-[180px]" value="${E()(_c.logQuery)}" placeholder="Search action, actor, service, endpoint, message..." onkeydown="if(event.key==='Enter') RajOps.changeLogFilter()">
                        <button onclick="RajOps.changeLogFilter()" class="btn-p px-4 py-2 text-xs">🔍 Load</button>
                    </div>

                    <div class="space-y-2 max-h-[62vh] overflow-y-auto">
                        ${logs.map(row => {
                            if (_c.logCat === "error") {
                                return `
                                <div class="p-3 rounded-xl bg-white border-2 ${row.status === "OPEN" ? "border-rose-200" : "border-emerald-200"} space-y-1.5">
                                    <div class="flex flex-wrap justify-between items-center gap-2">
                                        <span class="font-mono font-black text-rose-700">${E()(row.error_id)} • ${E()(row.service)} (${E()(row.endpoint)})</span>
                                        <div class="flex items-center gap-1.5">
                                            <span class="pill bg-amber-100 text-amber-900">x${row.frequency || 1}</span>
                                            ${P()(row.status || "OPEN")}
                                            ${row.status !== "RESOLVED" ? `<button onclick="RajOps.resolveError('${E()(row.error_id)}')" class="btn-p px-2 py-0.5 text-[10px]">✓ Resolve</button>` : ""}
                                        </div>
                                    </div>
                                    <div class="font-bold text-slate-800">${E()(row.message)}</div>
                                    <div class="text-[10px] text-slate-500">First: ${E()(row.first_seen)} • Last: ${E()(row.last_seen)} • Trace: <code>${E()(row.last_trace_id || "--")}</code></div>
                                </div>`;
                            }
                            if (_c.logCat === "traces") {
                                return `
                                <div class="p-3 rounded-xl bg-white border border-sky-200 flex flex-wrap justify-between items-center gap-2">
                                    <div>
                                        <span class="font-mono font-black text-blue-700">${E()(row.trace_id)}</span>
                                        <span class="ml-2 font-black">${E()(row.method)} ${E()(row.path)}</span>
                                        <div class="text-[10px] text-slate-500">${E()(row.created_at)} • Actor: ${E()(row.actor || "public")}</div>
                                    </div>
                                    <div class="flex items-center gap-1.5">
                                        <span class="pill bg-sky-100 text-sky-900">${row.duration_ms} ms</span>
                                        ${P()(row.status_code >= 400 ? "ERROR" : "SUCCESS")}
                                    </div>
                                </div>`;
                            }
                            return `
                                <div class="p-3 rounded-xl bg-white border border-sky-200 space-y-1">
                                    <div class="flex flex-wrap justify-between items-center gap-2">
                                        <span class="font-black">${E()(row.action || row.title || row.service || row.event || "LOG")} <span class="font-mono text-[10px] text-blue-700">${E()(row.module || row.target_id || "")}</span></span>
                                        <span class="text-[10px] font-bold text-slate-500">${E()(row.actor || row.level || "")} • ${E()(row.created_at || "")}</span>
                                    </div>
                                    ${row.message || row.reason ? `<div class="font-bold text-slate-700">${E()(row.message || row.reason)}</div>` : ""}
                                    ${(row.new_value || row.meta) ? `<pre class="code-box max-h-24 text-[10px]">${E()(RajOS.fmtJson(row.new_value || row.meta))}</pre>` : ""}
                                </div>`;
                        }).join("") || `<div class="text-center text-slate-500 font-bold py-8">Is category mein koi logs nahi mile.</div>`}
                    </div>
                </div>`;
            return;
        }

        if (tab === "incidents") {
            const ir = await RajOS.api("/api/v1/admin/obs/incidents");
            const incs = ir.data?.incidents || [];
            _c.incidents = {};
            incs.forEach(i => { _c.incidents[i.incident_id] = i; });
            ws.innerHTML = `${nav}
                <div class="glass rounded-2xl p-5 space-y-3 text-xs">
                    ${incs.map(i => `
                        <div class="p-4 rounded-2xl bg-white border border-sky-200 space-y-1.5">
                            <div class="flex flex-wrap justify-between items-center gap-2">
                                <div class="font-black text-sm">${E()(i.title)} <span class="font-mono text-[10px] text-slate-500">(${E()(i.incident_id)})</span></div>
                                <div class="flex items-center gap-1.5">${P()(i.severity)} ${P()(i.status)} <button onclick="RajOps.openIncidentModal('${E()(i.incident_id)}')" class="btn-sec px-2 py-0.5 text-[10px]">✏️</button></div>
                            </div>
                            <div class="text-[11px] font-bold text-slate-600">Service: ${E()(i.affected_service)} • Owner: ${E()(i.owner)} • Updated: ${E()(i.updated_at)}</div>
                            ${i.notes ? `<div class="p-2 rounded-xl bg-sky-50 font-bold">${E()(i.notes)}</div>` : ""}
                        </div>`).join("") || `<div class="text-center text-slate-500 font-bold py-6">Zero incidents logged — system operational!</div>`}
                </div>`;
            return;
        }

        // tab === "cost"
        const cr = await RajOS.api("/api/v1/admin/obs/cost-quota");
        const pl = cr.data?.planner || {};
        ws.innerHTML = `${nav}
            <div class="glass rounded-2xl p-5 space-y-3 text-xs">
                <div class="flex justify-between items-center border-b border-sky-200 pb-2">
                    <h3 class="font-black text-sm">💰 Infrastructure Cost Monitor &amp; Resource Quotas</h3>
                    <span class="pill bg-emerald-100 text-emerald-800">Monthly Budget: ₹${pl.monthly_budget_inr || 0}</span>
                </div>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                    ${(pl.items || []).map(it => `
                        <div class="p-3.5 rounded-xl bg-white border border-sky-200 flex justify-between items-center">
                            <div><div class="font-black">${E()(it.category)}</div><div class="text-[10px] font-bold text-slate-500">${E()(it.limit)}</div></div>
                            <span class="pill bg-sky-100 text-sky-900">₹${it.monthly_inr || 0}/mo</span>
                        </div>`).join("")}
                </div>
                <pre class="code-box">${E()(RajOS.fmtJson({ configured_quotas: pl.quotas, live_bandwidth: cr.data?.live_bandwidth }))}</pre>
            </div>`;
    });

    function changeLogFilter() {
        _c.logCat = document.getElementById("obsLogCat")?.value || "audit";
        _c.logQuery = document.getElementById("obsLogQ")?.value.trim() || "";
        RajOS.refreshCurrent();
    }

    async function resolveError(eid) {
        const note = prompt("Resolution note (optional):", "Fixed");
        if (note === null) return;
        const r = await RajOS.api("/api/v1/admin/obs/errors/update", "POST", { error_id: eid, status: "RESOLVED", resolution_note: note });
        RajOS.toast(r.data?.message || "Resolved", r.ok ? "success" : "error");
        RajOS.refreshCurrent();
    }

    function openIncidentModal(iid = "") {
        const inc = iid ? (_c.incidents[iid] || {}) : {};
        RajOS.openModal(
            iid ? `🚒 Update Incident: ${iid}` : "🚒 Create Incident Record",
            `<input id="incId" type="hidden" value="${E()(inc.incident_id || "")}">
             <div class="grid grid-cols-2 gap-2">
                <div class="col-span-2"><label class="font-bold">Incident Title *</label><input id="incTitle" class="inp mt-1" value="${E()(inc.title || "")}"></div>
                <div><label class="font-bold">Severity</label><select id="incSev" class="inp mt-1">${["LOW", "MEDIUM", "HIGH", "CRITICAL"].map(s => `<option value="${s}" ${(inc.severity || "MEDIUM") === s ? "selected" : ""}>${s}</option>`).join("")}</select></div>
                <div><label class="font-bold">Status</label><select id="incSt" class="inp mt-1">${["INVESTIGATING", "IDENTIFIED", "MONITORING", "RESOLVED"].map(s => `<option value="${s}" ${(inc.status || "INVESTIGATING") === s ? "selected" : ""}>${s}</option>`).join("")}</select></div>
                <div class="col-span-2"><label class="font-bold">Affected Service</label><input id="incSvc" class="inp mt-1" value="${E()(inc.affected_service || "api")}"></div>
                <div class="col-span-2"><label class="font-bold">Notes / Root Cause</label><textarea id="incNotes" rows="3" class="inp mt-1">${E()(inc.notes || "")}</textarea></div>
                <div class="col-span-2"><label class="font-bold">Post-Incident Report</label><textarea id="incPost" rows="2" class="inp mt-1">${E()(inc.post_mortem || "")}</textarea></div>
             </div>`,
            `<button onclick="RajOS.closeModal()" class="btn-sec px-4 py-2 text-xs">Cancel</button>
             <button onclick="RajOps.saveIncident()" class="btn-p px-4 py-2 text-xs">💾 Save Incident</button>`,
            "max-w-md"
        );
    }

    async function saveIncident() {
        const r = await RajOS.api("/api/v1/admin/obs/incidents", "POST", {
            incident_id: document.getElementById("incId").value.trim(),
            title: document.getElementById("incTitle").value.trim(),
            severity: document.getElementById("incSev").value,
            status: document.getElementById("incSt").value,
            affected_service: document.getElementById("incSvc").value.trim(),
            notes: document.getElementById("incNotes").value.trim(),
            post_mortem: document.getElementById("incPost").value.trim()
        });
        if (r.ok) { RajOS.closeModal(); RajOS.toast("✅ Incident saved", "success"); RajOS.refreshCurrent(); }
    }

    // =====================================================================
    // 2. NO-CODE IF-THEN AUTOMATION ENGINE & HMAC WEBHOOKS
    // =====================================================================
    RajOS.registerModule("automation_rules", async (ws) => {
        const tab = _c.tabs.auto;
        RajOS.setHeader(
            "Raj Master OS / Operations / Automation & Webhooks",
            "⚡ IF-THEN Automation Rule Builder & Webhook Center",
            `<button onclick="RajOps.openRuleModal()" class="btn-p px-3.5 py-2 text-xs">+ New IF-THEN Rule</button>
             <button onclick="RajOps.openWebhookModal()" class="btn-sec px-3 py-2 text-xs">+ Add Webhook</button>`
        );

        const nav = _subTabs("auto", [["rules", "⚡ IF-THEN Rules"], ["webhooks", "🔗 Webhooks & Events"]]);

        if (tab === "rules") {
            const r = await RajOS.api("/api/v1/admin/automation/rules");
            const rules = r.data?.rules || [];
            _c.rules = {};
            rules.forEach(x => { _c.rules[x.rule_id] = x; });

            ws.innerHTML = `${nav}
                <div class="glass rounded-2xl p-5 space-y-3 text-xs">
                    <p class="font-bold text-slate-600">No-code automation: jaise hi koi trigger event fire ho (e.g. <code>proxy.failure</code>, <code>worker.offline</code>, <code>payment.success</code>), conditions check hokar actions (Telegram Alert, Pause Termux, Flush Cache, Maintenance) automatically chalenge.</p>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                        ${rules.map(rl => `
                            <div class="p-4 rounded-2xl bg-white border border-sky-200 space-y-2">
                                <div class="flex justify-between items-center"><span class="font-black text-sm">${E()(rl.name)}</span>${P()(rl.enabled ? "ACTIVE" : "DISABLED")}</div>
                                <div class="font-mono text-[11px] text-blue-700">IF Trigger == <b>${E()(rl.trigger)}</b> (Cooldown ${rl.cooldown_sec}s)</div>
                                <div class="text-[10px] font-bold text-slate-600">Conditions: ${(rl.conditions || []).length} • Actions: ${(rl.actions || []).map(a => a.type).join(", ")}</div>
                                <div class="flex gap-1.5 pt-1">
                                    <button onclick="RajOps.openRuleModal('${E()(rl.rule_id)}')" class="btn-sec flex-1 py-1 text-[11px]">✏️ Edit</button>
                                    <button onclick="RajOps.deleteRule('${E()(rl.rule_id)}')" class="btn-danger px-2.5 py-1 text-[11px]">🗑</button>
                                </div>
                            </div>`).join("") || `<div class="col-span-full text-center text-slate-500 font-bold py-6">No automation rules yet. "+ New IF-THEN Rule" dabakar pehla rule banayein.</div>`}
                    </div>
                </div>`;
            return;
        }

        const wr = await RajOS.api("/api/v1/admin/automation/webhooks");
        const hooks = wr.data?.webhooks || [];
        const catalog = wr.data?.event_catalog || [];
        ws.innerHTML = `${nav}
            <div class="glass rounded-2xl p-5 space-y-3 text-xs">
                <div class="flex flex-wrap justify-between items-center gap-2">
                    <div class="font-black text-sm">🔗 Registered Webhooks (${hooks.length})</div>
                    <button onclick="RajOps.testWebhookDispatch()" class="btn-sec px-3 py-1.5 text-xs">🧪 Dispatch Test Event</button>
                </div>
                <div class="p-2.5 rounded-xl bg-sky-50 font-mono text-[10px]"><b>Event Catalog:</b> ${E()(catalog.join(" • "))}</div>
                <div class="space-y-2">
                    ${hooks.map(h => `
                        <div class="p-3 rounded-xl bg-white border border-sky-200 flex flex-wrap justify-between items-center gap-2">
                            <div>
                                <div class="font-black">${E()(h.name)} <span class="font-mono text-[10px] text-blue-700">${E()(h.url)}</span></div>
                                <div class="text-[10px] font-bold text-slate-500">Events: ${E()((h.events || []).join(", "))} • Retries: ${h.retries} • Timeout: ${h.timeout_sec}s</div>
                            </div>
                            ${P()(h.enabled ? "ACTIVE" : "DISABLED")}
                        </div>`).join("") || `<div class="text-slate-500 font-bold text-center py-6">No webhooks registered.</div>`}
                </div>
            </div>`;
    });

    function openRuleModal(rid = "") {
        const rl = rid ? (_c.rules[rid] || {}) : {};
        RajOS.openModal(
            rid ? `✏️ Edit Automation Rule` : "⚡ Create IF-THEN Automation Rule",
            `<input id="arId" type="hidden" value="${E()(rl.rule_id || "")}">
             <div class="grid grid-cols-2 gap-2">
                <div class="col-span-2"><label class="font-bold">Rule Name *</label><input id="arName" class="inp mt-1" value="${E()(rl.name || "")}" placeholder="Alert on Proxy Failure"></div>
                <div><label class="font-bold">IF Trigger Event</label>
                    <select id="arTrig" class="inp mt-1 font-mono">
                        ${["proxy.failure", "worker.offline", "course.published", "payment.success", "user.created", "exam.submitted", "emergency.triggered", "system.settings.updated"].map(t => `<option value="${t}" ${rl.trigger === t ? "selected" : ""}>${t}</option>`).join("")}
                    </select>
                </div>
                <div><label class="font-bold">Cooldown (Seconds)</label><input id="arCool" type="number" class="inp mt-1" value="${E()(rl.cooldown_sec ?? 300)}"></div>
             </div>
             <div><label class="font-bold">Conditions JSON (<code>[{"field":"status","op":"equals","value":"403"}]</code>)</label>
                <textarea id="arConds" rows="3" class="inp mt-1 font-mono">${E()(JSON.stringify(rl.conditions || [], null, 2))}</textarea>
             </div>
             <div><label class="font-bold">THEN Actions JSON (<code>alert | flush_cache | pause_termux | resume_termux | maintenance</code>)</label>
                <textarea id="arActs" rows="4" class="inp mt-1 font-mono">${E()(JSON.stringify(rl.actions || [{ type: "alert", params: { severity: "WARNING", message: "Automated rule matched!" } }], null, 2))}</textarea>
             </div>
             <div class="switch-row"><span>Enabled</span><input id="arEn" type="checkbox" class="w-4 h-4 accent-blue-600" ${rl.enabled !== false ? "checked" : ""}></div>`,
            `<button onclick="RajOS.closeModal()" class="btn-sec px-4 py-2 text-xs">Cancel</button>
             <button onclick="RajOps.saveRule()" class="btn-p px-5 py-2 text-xs">💾 Save Rule</button>`
        );
    }

    async function saveRule() {
        let conditions = [], actions = [];
        try {
            conditions = JSON.parse(document.getElementById("arConds").value || "[]");
            actions = JSON.parse(document.getElementById("arActs").value || "[]");
        } catch { return RajOS.toast("Conditions & Actions valid JSON hona chahiye", "error"); }
        const r = await RajOS.api("/api/v1/admin/automation/rules", "POST", {
            rule_id: document.getElementById("arId").value.trim(),
            name: document.getElementById("arName").value.trim(),
            trigger: document.getElementById("arTrig").value,
            cooldown_sec: parseInt(document.getElementById("arCool").value, 10) || 300,
            conditions, actions, enabled: document.getElementById("arEn").checked
        });
        if (r.ok) { RajOS.closeModal(); RajOS.toast("✅ Automation rule saved", "success"); RajOS.refreshCurrent(); }
    }

    async function deleteRule(rid) {
        const r = await RajOS.api(`/api/v1/admin/automation/rules/${encodeURIComponent(rid)}`, "DELETE");
        if (r.ok) { RajOS.toast("🗑 Rule deleted", "info"); RajOS.refreshCurrent(); }
    }

    function openWebhookModal() {
        RajOS.openModal("🔗 Add HMAC Webhook",
            `<div class="space-y-2">
                <div><label class="font-bold">Name</label><input id="whName" class="inp mt-1" placeholder="External Alert Hook"></div>
                <div><label class="font-bold">Destination URL *</label><input id="whUrl" type="url" class="inp mt-1 font-mono" placeholder="https://..."></div>
                <div><label class="font-bold">Events (Comma-separated or *)</label><input id="whEvs" class="inp mt-1 font-mono" value="*"></div>
                <div><label class="font-bold">HMAC Signing Secret (Optional)</label><input id="whSec" type="password" class="inp mt-1 font-mono"></div>
             </div>`,
            `<button onclick="RajOS.closeModal()" class="btn-sec px-4 py-2 text-xs">Cancel</button>
             <button onclick="RajOps.saveWebhook()" class="btn-p px-4 py-2 text-xs">💾 Save Webhook</button>`, "max-w-md");
    }

    async function saveWebhook() {
        const r = await RajOS.api("/api/v1/admin/automation/webhooks", "POST", {
            name: document.getElementById("whName").value.trim(),
            url: document.getElementById("whUrl").value.trim(),
            events: document.getElementById("whEvs").value.split(",").map(x => x.trim()).filter(Boolean),
            secret: document.getElementById("whSec").value.trim(),
            enabled: true
        });
        if (r.ok) { RajOS.closeModal(); RajOS.toast("✅ Webhook saved", "success"); RajOS.refreshCurrent(); }
        else RajOS.toast(r.data?.message || "Failed", "error");
    }

    async function testWebhookDispatch() {
        const r = await RajOS.api("/api/v1/admin/automation/webhooks/test", "POST", { event: "system.test" });
        RajOS.toast(r.data?.message || "Dispatched", r.ok ? "success" : "error");
    }

    // =====================================================================
    // 3. DATABASE CONTROL CENTER & ENCRYPTED SECRET VAULT
    // =====================================================================
    RajOS.registerModule("db_secrets", async (ws) => {
        const tab = _c.tabs.db;
        RajOS.setHeader(
            "Raj Master OS / Infrastructure / Database & Secret Vault",
            "🗄️ Multi-Shard Database Control Center & Encrypted Secret Vault",
            `<button onclick="RajOps.runDbCleanup()" class="btn-sec px-3 py-2 text-xs">🧹 Safe Retention Cleanup</button>
             <button onclick="RajOps.openSecretModal()" class="btn-p px-3.5 py-2 text-xs">🔐 + Add Secret</button>`
        );

        const nav = _subTabs("db", [["overview", "🗄️ DB Shards & Schema Viewer"], ["secrets", "🔐 Encrypted Secret Vault"]]);

        if (tab === "overview") {
            const r = await RajOS.api("/api/v1/admin/db/overview");
            const ov = r.data?.overview || {};
            const an = r.data?.anomalies || {};

            ws.innerHTML = `${nav}
                <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 text-xs">
                    ${(ov.databases || []).map(db => `
                        <div class="glass rounded-2xl p-4 space-y-2">
                            <div class="flex justify-between items-center"><span class="font-black">${E()(db.label)}</span>${P()(db.status)}</div>
                            <div class="font-mono text-[10px] text-slate-500">${E()(db.db_name)} • ${db.latency_ms} ms</div>
                            <div class="flex justify-between font-black"><span>${db.size_mb} / ${db.max_mb} MB</span><span>${db.usage_pct}%</span></div>
                            <div class="w-full h-2 bg-slate-200 rounded-full overflow-hidden"><div class="h-full ${db.status === "FULL_LOCKED" ? "bg-rose-600" : "bg-blue-600"}" style="width:${db.usage_pct || 0}%"></div></div>
                            <div class="text-[10px] font-bold text-slate-600">${db.collections_count} collections • ${db.documents_total} docs</div>
                        </div>`).join("")}
                </div>

                <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                    <div class="glass rounded-2xl p-5 space-y-3">
                        <h3 class="font-black text-sm border-b border-sky-200 pb-2">🔎 Collection Schema &amp; Index Inspector</h3>
                        <div class="flex flex-wrap gap-2">
                            <select id="dbInspKey" class="inp w-auto">
                                <option value="core">CORE-CONFIG-DB</option>
                                <option value="course">COURSE-DB-1</option>
                                <option value="users">USERS-CBT-DB</option>
                                <option value="logs">LOGS-OBS-DB</option>
                            </select>
                            <input id="dbInspColl" class="inp flex-1 font-mono" value="coachings" placeholder="Collection name">
                            <button onclick="RajOps.inspectSchema()" class="btn-p px-4 py-2 text-xs">Inspect</button>
                        </div>
                        <div id="dbSchemaResult"><div class="text-slate-500 font-bold">Select DB + Collection and click Inspect to view live field types &amp; indexes.</div></div>
                    </div>

                    <div class="glass rounded-2xl p-5 space-y-3">
                        <h3 class="font-black text-sm border-b border-sky-200 pb-2">🩺 Orphan &amp; Duplicate Anomaly Detector</h3>
                        <div class="grid grid-cols-3 gap-2 text-center font-black">
                            <div class="p-3 rounded-xl bg-sky-50"><div class="text-lg text-blue-700">${(an.orphan_custom_routes || []).length}</div><div class="text-[10px]">Orphan URLs</div></div>
                            <div class="p-3 rounded-xl bg-amber-50"><div class="text-lg text-amber-800">${an.orphan_courses_count || 0}</div><div class="text-[10px]">Orphan Courses</div></div>
                            <div class="p-3 rounded-xl bg-rose-50"><div class="text-lg text-rose-700">${an.cross_shard_duplicate_lectures || 0}</div><div class="text-[10px]">Dup Lectures</div></div>
                        </div>
                        <div class="text-[11px] font-bold text-slate-600">Checked at: ${E()(an.checked_at || "--")} • 450 MB per-shard cap actively enforced.</div>
                    </div>
                </div>`;
            return;
        }

        const sr = await RajOS.api("/api/v1/admin/secrets");
        const secs = sr.data?.secrets || [];
        ws.innerHTML = `${nav}
            <div class="glass rounded-2xl p-5 space-y-3 text-xs">
                <p class="font-bold text-slate-600">Saari API keys, AES secrets aur sensitive tokens Fernet AES-encrypted store hote hain aur kabhi UI ya logs mein plaintext expose nahi hote. Kisi bhi Coaching Header, Cookie ya Crypto Key mein <code>{{SECRET:NAME}}</code> likh kar use karein.</p>
                <div class="space-y-2">
                    ${secs.map(s => `
                        <div class="p-3.5 rounded-xl bg-white border border-sky-200 flex flex-wrap justify-between items-center gap-2">
                            <div>
                                <div class="font-mono font-black text-blue-800">{{SECRET:${E()(s.name)}}} <span class="text-[10px] text-slate-500">(${E()(s.env)})</span></div>
                                <div class="text-[10px] font-bold text-slate-500">Fingerprint: <code>${E()(s.fingerprint)}</code> • Rotations: ${s.rotation_count || 1} • Uses: ${s.usage_count || 0} • Exp: ${E()(s.expires_at || "Never")}</div>
                            </div>
                            <div class="flex items-center gap-1.5">
                                ${P()(s.revoked ? "REVOKED" : "ACTIVE")}
                                <button onclick='RajOS.copy("{{SECRET:" + ${JSON.stringify(s.name)} + "}}", "Placeholder copied!")' class="btn-sec px-2 py-1 text-[10px]">📋</button>
                                ${!s.revoked ? `<button onclick="RajOps.revokeSecret('${E()(s.name)}','${E()(s.env)}')" class="btn-danger px-2.5 py-1 text-[10px]">🚫 Revoke</button>` : ""}
                            </div>
                        </div>`).join("") || `<div class="text-center text-slate-500 font-bold py-6">Secret Vault khali hai. "🔐 + Add Secret" par click karein.</div>`}
                </div>
            </div>`;
    });

    async function inspectSchema() {
        const db = document.getElementById("dbInspKey").value;
        const col = document.getElementById("dbInspColl").value.trim();
        const r = await RajOS.api(`/api/v1/admin/db/schema?db=${encodeURIComponent(db)}&collection=${encodeURIComponent(col)}`);
        const box = document.getElementById("dbSchemaResult");
        if (box) box.innerHTML = `<pre class="code-box">${E()(RajOS.fmtJson(r.data?.inspection || r.data))}</pre>`;
    }

    async function runDbCleanup() {
        const c = await RajOS.confirmAction({ title: "Run Safe Retention Cleanup?", msg: "Expired old logs (based on retention days policy) will be deleted to keep MongoDB M0 fast.", okLabel: "Clean Now" });
        if (!c.ok) return;
        const r = await RajOS.api("/api/v1/admin/db/cleanup", "POST", {});
        RajOS.toast(r.data?.message || "Done", r.ok ? "success" : "error");
        RajOS.refreshCurrent();
    }

    function openSecretModal() {
        RajOS.openModal("🔐 Store / Rotate Encrypted Secret",
            `<div class="space-y-2.5">
                <div><label class="font-bold">Secret Name *</label><input id="scName" class="inp mt-1 font-mono" placeholder="RWA_AES_SECRET_KEY"></div>
                <div><label class="font-bold">Secret Value * (Encrypted Immediately)</label><input id="scVal" type="password" class="inp mt-1 font-mono"></div>
                <div class="grid grid-cols-2 gap-2">
                    <div><label class="font-bold">Allowed Modules (Comma or *)</label><input id="scMods" class="inp mt-1 font-mono" value="*"></div>
                    <div><label class="font-bold">Optional Expiry Date</label><input id="scExp" type="date" class="inp mt-1"></div>
                </div>
             </div>`,
            `<button onclick="RajOS.closeModal()" class="btn-sec px-4 py-2 text-xs">Cancel</button>
             <button onclick="RajOps.saveSecret()" class="btn-p px-5 py-2 text-xs">🔐 Encrypt &amp; Save</button>`, "max-w-md");
    }

    async function saveSecret() {
        const r = await RajOS.api("/api/v1/admin/secrets", "POST", {
            name: document.getElementById("scName").value.trim(),
            value: document.getElementById("scVal").value,
            allowed_modules: document.getElementById("scMods").value.split(",").map(x => x.trim()).filter(Boolean),
            expires_at: document.getElementById("scExp").value.trim()
        });
        if (r.ok) { RajOS.closeModal(); RajOS.toast(r.data.message || "Saved", "success"); RajOS.refreshCurrent(); }
        else RajOS.toast(r.data?.message || "Failed", "error");
    }

    async function revokeSecret(name, env) {
        const c = await RajOS.confirmAction({ title: `Revoke Secret '${name}'?`, msg: "Services using this secret will immediately lose access.", okLabel: "Revoke", requireReason: true });
        if (!c.ok) return;
        const r = await RajOS.api("/api/v1/admin/secrets/revoke", "POST", { name, env });
        RajOS.toast(r.data?.message || "Revoked", r.ok ? "info" : "error");
        RajOS.refreshCurrent();
    }

    // =====================================================================
    // 4. STAGING, CONFIG DIFF, DRIFT, APPROVALS, VERSIONS & SAFE CONFIG
    // =====================================================================
    RajOS.registerModule("staging_deploy", async (ws) => {
        const tab = _c.tabs.stg;
        RajOS.setHeader(
            "Raj Master OS / Operations / Staging, Diff & Rollback",
            "🚀 Staging vs Prod Diff, Drift Detector, Approvals & Rollback"
        );
        const nav = _subTabs("stg", [
            ["staging", "🚀 Staging, Drift & Approvals"],
            ["versions", "⏪ Version History & Rollback"],
            ["safe_cfg", "🛡️ Safe Config & Policies"]
        ]);

        if (tab === "staging") {
            const r = await RajOS.api("/api/v1/admin/ops/staging");
            const d = r.data || {};
            const drift = d.drift || {};
            const diff = d.staging_vs_prod_diff || {};

            ws.innerHTML = `${nav}
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                    <div class="glass rounded-2xl p-5 space-y-3">
                        <div class="flex justify-between items-center border-b border-sky-200 pb-2">
                            <h3 class="font-black text-sm">🧭 Config Drift &amp; Staging Promotion</h3>
                            ${P()(drift.drifted ? "WARNING" : "HEALTHY")}
                        </div>
                        <div class="p-3 rounded-xl ${drift.drifted ? "bg-amber-50 border border-amber-200 text-amber-900" : "bg-emerald-50 text-emerald-800"} font-bold">
                            ${drift.baseline_exists ? (drift.drifted ? `⚠️ Production config has drifted from locked baseline (${drift.baseline_updated_at})!` : `✅ Zero config drift (Baseline locked ${drift.baseline_updated_at})`) : E()(drift.message || "No baseline locked yet.")}
                        </div>
                        <div class="flex flex-wrap gap-2">
                            <button onclick="RajOps.stagingAction('lock_baseline')" class="btn-sec px-3 py-2 text-xs">🔒 Lock Current Prod as Baseline</button>
                            <button onclick="RajOps.stagingAction('promote_to_production')" class="btn-p px-3 py-2 text-xs" ${!d.staging_exists ? "disabled" : ""}>🚀 Promote Staging → Production</button>
                        </div>
                        <div class="font-black pt-1">Staging vs Production Diff:</div>
                        <pre class="code-box max-h-56">${E()(RajOS.fmtJson(diff))}</pre>
                    </div>

                    <div class="glass rounded-2xl p-5 space-y-3">
                        <div class="flex justify-between items-center border-b border-sky-200 pb-2">
                            <h3 class="font-black text-sm">✅ Multi-Admin Approval Queue (${(d.approvals || []).length})</h3>
                            <button onclick="RajOps.openApprovalReqModal()" class="btn-sec px-2.5 py-1 text-[10px]">+ Request Approval</button>
                        </div>
                        <div class="space-y-2 max-h-72 overflow-y-auto">
                            ${(d.approvals || []).map(a => `
                                <div class="p-3 rounded-xl bg-white border border-sky-200 space-y-1.5">
                                    <div class="flex justify-between items-center"><span class="font-black">${E()(a.action_type)} → ${E()(a.target_id)}</span>${P()(a.status)}</div>
                                    <div class="text-[10px] font-bold text-slate-500">By: ${E()(a.requested_by)} • ${E()(a.created_at)} • ${E()(a.reason)}</div>
                                    ${a.status === "PENDING" ? `
                                    <div class="flex gap-1.5">
                                        <button onclick="RajOps.reviewApproval('${E()(a.approval_id)}','approve')" class="btn-p px-3 py-1 text-[10px]">✓ Approve</button>
                                        <button onclick="RajOps.reviewApproval('${E()(a.approval_id)}','reject')" class="btn-danger px-3 py-1 text-[10px]">✕ Reject</button>
                                    </div>` : ""}
                                </div>`).join("") || `<div class="text-slate-500 font-bold">No approval requests.</div>`}
                        </div>
                    </div>
                </div>`;
            return;
        }

        if (tab === "versions") {
            const vr = await RajOS.api("/api/v1/admin/versions?limit=40");
            const vers = vr.data?.versions || [];
            ws.innerHTML = `${nav}
                <div class="glass rounded-2xl p-5 space-y-2.5 text-xs">
                    <h3 class="font-black text-sm border-b border-sky-200 pb-2">⏪ Configuration Version History &amp; 1-Click Rollback (${vers.length})</h3>
                    ${vers.map(v => `
                        <div class="p-3 rounded-xl bg-white border border-sky-200 flex flex-wrap justify-between items-center gap-2">
                            <div class="min-w-0">
                                <div class="font-black"><span class="font-mono text-blue-700">${E()(v.version_id)}</span> • ${E()(v.scope)}:${E()(v.target_id)}</div>
                                <div class="text-[10px] font-bold text-slate-500">By ${E()(v.actor)} at ${E()(v.created_at)} • Reason: ${E()(v.reason || "Update")}</div>
                            </div>
                            <button onclick="RajOps.rollbackVersion('${E()(v.version_id)}')" class="btn-sec px-3 py-1.5 text-[11px]">⏪ Rollback</button>
                        </div>`).join("") || `<div class="text-slate-500 font-bold text-center py-6">No version snapshots yet.</div>`}
                </div>`;
            return;
        }

        // tab === "safe_cfg"
        const sr = await RajOS.api("/api/v1/admin/settings");
        const stg = sr.data?.settings || {};
        ws.innerHTML = `${nav}
            <div class="glass rounded-2xl p-5 space-y-3 text-xs">
                <div class="flex flex-wrap justify-between items-center gap-2 border-b border-sky-200 pb-2">
                    <div>
                        <h3 class="font-black text-sm">🛡️ Safe Configuration Editor (Preview Diff → Validate → Apply or Save Staging)</h3>
                        <div class="text-[10px] font-bold text-slate-500">Current Version Lock: v${stg._version || 1} • Edit Security, Circuit Breaker, Retries, Timeouts, Retention, Bandwidth Guard</div>
                    </div>
                    <div class="flex gap-1.5">
                        <button onclick="RajOps.safeConfigApply('dry_run')" class="btn-sec px-3 py-1.5 text-xs">👁 Dry-Run Diff</button>
                        <button onclick="RajOps.safeConfigApply('staging')" class="btn-sec px-3 py-1.5 text-xs">🧪 Save To Staging</button>
                        <button onclick="RajOps.safeConfigApply('apply')" class="btn-p px-4 py-1.5 text-xs">💾 Apply Live</button>
                    </div>
                </div>
                <input id="scExpectedVer" type="hidden" value="${stg._version || 1}">
                <textarea id="scRawJson" rows="16" class="inp font-mono text-[11px]">${E()(JSON.stringify({ system: stg.system, security: stg.security, policies: stg.policies, bandwidth_guard: stg.bandwidth_guard }, null, 2))}</textarea>
                <div id="scDiffPreview"></div>
            </div>`;
    });

    async function stagingAction(action) {
        const r = await RajOS.api("/api/v1/admin/ops/staging", "POST", { action });
        RajOS.toast(r.data?.message || "Done", r.ok ? "success" : "error");
        RajOS.refreshCurrent();
    }

    function openApprovalReqModal() {
        RajOS.openModal("✅ Create Approval Request",
            `<div class="space-y-2">
                <div><label class="font-bold">Action Type</label><input id="apReqType" class="inp mt-1 font-mono" value="PRODUCTION_PROMOTE"></div>
                <div><label class="font-bold">Target ID</label><input id="apReqTgt" class="inp mt-1" value="master_config"></div>
                <div><label class="font-bold">Reason *</label><input id="apReqRsn" class="inp mt-1" placeholder="Why is this change needed?"></div>
             </div>`,
            `<button onclick="RajOS.closeModal()" class="btn-sec px-4 py-2 text-xs">Cancel</button>
             <button onclick="RajOps.submitApprovalReq()" class="btn-p px-4 py-2 text-xs">Submit</button>`, "max-w-sm");
    }

    async function submitApprovalReq() {
        const r = await RajOS.api("/api/v1/admin/ops/approvals", "POST", {
            op: "create",
            action_type: document.getElementById("apReqType").value.trim(),
            target_id: document.getElementById("apReqTgt").value.trim(),
            reason: document.getElementById("apReqRsn").value.trim()
        });
        if (r.ok) { RajOS.closeModal(); RajOS.toast("✅ Submitted for approval", "success"); RajOS.refreshCurrent(); }
    }

    async function reviewApproval(aid, op) {
        const r = await RajOS.api("/api/v1/admin/ops/approvals", "POST", { op, approval_id: aid });
        RajOS.toast(r.data?.message || "Updated", r.ok ? "success" : "error");
        RajOS.refreshCurrent();
    }

    async function rollbackVersion(vid) {
        const c = await RajOS.confirmAction({ icon: "⏪", title: "Rollback Configuration?", msg: `Restore snapshot ${vid}?`, okLabel: "Rollback Now", requireReason: true });
        if (!c.ok) return;
        const r = await RajOS.api("/api/v1/admin/versions/rollback", "POST", { version_id: vid, reason: c.reason });
        RajOS.toast(r.data?.message || "Rolled back", r.ok ? "success" : "error");
        RajOS.refreshCurrent();
    }

    async function safeConfigApply(mode) {
        let parsed = {};
        try { parsed = JSON.parse(document.getElementById("scRawJson").value); }
        catch { return RajOS.toast("Invalid JSON syntax!", "error"); }

        if (mode === "staging") {
            const r = await RajOS.api("/api/v1/admin/ops/staging", "POST", { action: "save_staging", config: parsed });
            if (r.ok) {
                RajOS.toast("🧪 Saved to Staging draft!", "success");
                document.getElementById("scDiffPreview").innerHTML = `<pre class="code-box">${E()(RajOS.fmtJson(r.data.diff))}</pre>`;
            }
            return;
        }
        if (mode === "dry_run") {
            const r = await RajOS.api("/api/v1/admin/settings", "POST", { ...parsed, dry_run: true });
            document.getElementById("scDiffPreview").innerHTML = `<pre class="code-box">${E()(RajOS.fmtJson(r.data))}</pre>`;
            RajOS.toast("👁 Dry-Run Diff Preview Ready", "info");
            return;
        }
        const c = await RajOS.confirmAction({ title: "Apply Live Config?", msg: "Apply validated settings to live production?", okLabel: "Apply", requireReason: true });
        if (!c.ok) return;
        const expVer = parseInt(document.getElementById("scExpectedVer").value, 10) || undefined;
        const r = await RajOS.api("/api/v1/admin/settings", "POST", { ...parsed, expected_version: expVer, reason: c.reason });
        RajOS.toast(r.data?.message || "Applied", r.ok ? "success" : "error");
        if (r.ok) RajOS.refreshCurrent();
    }

    // =====================================================================
    // 5. BACKUP, DRY-RUN RESTORE, TELEGRAM EXPORT & DR DRILL
    // =====================================================================
    RajOS.registerModule("backup_dr", async (ws) => {
        const r = await RajOS.api("/api/v1/admin/backup/status");
        const d = r.data || {};
        RajOS.setHeader(
            "Raj Master OS / Operations / Backup & Disaster Recovery",
            "♻️ Full Ecosystem Backup, Dry-Run Restore & DR Drill",
            `<button onclick="RajOps.downloadBackup()" class="btn-p px-3.5 py-2 text-xs">⬇ Download Full JSON</button>
             <button onclick="RajOps.sendBackupTg()" class="btn-sec px-3 py-2 text-xs">✈️ Send To Telegram</button>
             <button onclick="RajOps.runDrDrill()" class="btn-sec px-3 py-2 text-xs">🧪 Run DR Drill</button>`
        );

        ws.innerHTML = `
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                <div class="glass rounded-2xl p-5 space-y-3">
                    <h3 class="font-black text-sm border-b border-sky-200 pb-2">📤 Selective / Full Export</h3>
                    <div class="flex flex-wrap gap-1.5">
                        ${(d.supported_modules || []).map(m => `
                            <label class="px-2.5 py-1 rounded-lg bg-sky-50 border border-sky-200 flex items-center gap-1.5 font-bold cursor-pointer">
                                <input type="checkbox" class="bk-mod-chk accent-blue-600" value="${E()(m)}" checked>
                                <span>${E()(m)}</span>
                            </label>`).join("")}
                    </div>
                    <div class="flex flex-wrap gap-2 pt-1">
                        <button onclick="RajOps.downloadBackup(true)" class="btn-p px-4 py-2 text-xs">⬇ Export Selected Modules</button>
                        <button onclick="RajOps.sendBackupTg()" class="btn-sec px-4 py-2 text-xs">✈️ Push Full Backup to Admin Telegram</button>
                    </div>
                    <div class="p-3 rounded-xl bg-indigo-50 border border-indigo-200 font-bold text-indigo-900">
                        <b>DR Recovery Sequence:</b> ${(d.dr_sequence || []).join(" → ")}
                    </div>
                </div>

                <div class="glass rounded-2xl p-5 space-y-3">
                    <h3 class="font-black text-sm border-b border-sky-200 pb-2">📥 Validated JSON Restore (With Checksum Dry-Run Preview)</h3>
                    <input id="bkFileInput" type="file" accept=".json,application/json" onchange="RajOps.handleBackupFile(event)" class="inp">
                    <div id="bkDryRunBox" class="text-slate-500 font-bold">Upload a Raj Backup JSON file to verify SHA-256 checksum &amp; preview module counts before restoring.</div>
                    <div id="bkConfirmRow" class="hidden flex gap-2">
                        <button onclick="RajOps.executeRestore()" class="btn-danger px-4 py-2 text-xs">♻️ Execute Verified Restore</button>
                    </div>
                </div>
            </div>

            <div class="glass rounded-2xl p-5 space-y-2 text-xs">
                <h3 class="font-black text-sm border-b border-sky-200 pb-2">📜 Backup &amp; DR Drill History</h3>
                ${(d.history || []).map(h => `
                    <div class="p-2.5 rounded-xl bg-sky-50 flex flex-wrap justify-between items-center gap-2 font-bold">
                        <span>${E()(h.event)} • Actor: ${E()(h.actor || "system")} • SHA256: <code>${E()(h.checksum || "--")}</code></span>
                        <span class="text-[10px] text-slate-500">${E()(h.created_at)}</span>
                    </div>`).join("") || `<div class="text-slate-500 font-bold">No backup events yet.</div>`}
            </div>`;
    });

    function downloadBackup(selectedOnly = false) {
        let qs = "?redact=1";
        if (selectedOnly) {
            const mods = [];
            document.querySelectorAll(".bk-mod-chk:checked").forEach(el => mods.push(el.value));
            if (mods.length) qs += `&modules=${encodeURIComponent(mods.join(","))}`;
        }
        RajOS.downloadFile(`/api/v1/admin/backup/export${qs}`, `Raj_MasterOS_Backup.json`);
    }

    async function sendBackupTg() {
        RajOS.toast("✈️ Sending backup to Telegram...", "info");
        const r = await RajOS.api("/api/v1/admin/backup/send-tg", "POST", {});
        RajOS.toast(r.data?.message || "Done", r.ok ? "success" : "error");
        RajOS.refreshCurrent();
    }

    async function runDrDrill() {
        const r = await RajOS.api("/api/v1/admin/backup/dr-drill", "POST", {});
        RajOS.toast(r.data?.message || "DR Drill finished", r.ok ? "success" : "error");
        RajOS.refreshCurrent();
    }

    function handleBackupFile(ev) {
        const file = ev.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async () => {
            try {
                const payload = JSON.parse(String(reader.result || "{}"));
                _c.pendingImportPayload = payload;
                const r = await RajOS.api("/api/v1/admin/backup/import?dry_run=1", "POST", { ...payload, _dry_run: true });
                const box = document.getElementById("bkDryRunBox");
                const row = document.getElementById("bkConfirmRow");
                if (r.ok) {
                    box.innerHTML = `<div class="p-2.5 rounded-xl bg-emerald-50 text-emerald-800 font-black mb-2">✅ Checksum Verified! Dry-Run Preview:</div><pre class="code-box max-h-48">${E()(RajOS.fmtJson(r.data.report))}</pre>`;
                    row?.classList.remove("hidden");
                } else {
                    box.innerHTML = `<div class="p-2.5 rounded-xl bg-rose-50 text-rose-800 font-black">❌ ${E()(r.data?.message || "Invalid backup")}</div>`;
                    row?.classList.add("hidden");
                }
            } catch {
                RajOS.toast("Invalid JSON file", "error");
            }
        };
        reader.readAsText(file);
    }

    async function executeRestore() {
        if (!_c.pendingImportPayload) return;
        const c = await RajOS.confirmAction({ icon: "♻️", title: "Confirm Ecosystem Restore?", msg: "Verified JSON data will be merged/restored into live MongoDB collections.", okLabel: "Restore Now", requireReason: true });
        if (!c.ok) return;
        const r = await RajOS.api("/api/v1/admin/backup/import", "POST", _c.pendingImportPayload);
        RajOS.toast(r.data?.message || "Restored", r.ok ? "success" : "error");
        if (r.ok) { _c.pendingImportPayload = null; RajOS.refreshCurrent(); }
    }

    // =====================================================================
    // 6. LOCALIZATION, DOMAINS/SSL, CUSTOM FIELDS, LEGAL & DATA DICTIONARY
    // =====================================================================
    RajOS.registerModule("localization_legal", async (ws) => {
        const tab = _c.tabs.loc;
        const r = await RajOS.api("/api/v1/admin/system/localization");
        const d = r.data || {};
        RajOS.setHeader("Raj Master OS / System / Localization, Legal & Domains", "🌐 Translations, Domains/SSL, Legal Policies & Data Dictionary");

        const nav = _subTabs("loc", [
            ["translations", "🗣️ Translations"],
            ["domains", "🌐 Domains & SSL"],
            ["legal", "⚖️ Legal & Privacy"],
            ["dict", "📖 Data Dictionary & Custom Fields"]
        ]);

        if (tab === "translations") {
            ws.innerHTML = `${nav}
                <div class="glass rounded-2xl p-5 space-y-3 text-xs">
                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <div><label class="font-bold">Language Code</label><input id="trLang" class="inp mt-1 font-mono" value="hi" placeholder="hi / en"></div>
                        <div><label class="font-bold">Label</label><input id="trLbl" class="inp mt-1" value="Hindi"></div>
                        <div class="flex items-end"><button onclick="RajOps.saveTranslation()" class="btn-p w-full py-2 text-xs">💾 Save Language Pack</button></div>
                    </div>
                    <div><label class="font-bold">Strings JSON</label><textarea id="trJson" rows="5" class="inp mt-1 font-mono">${E()(JSON.stringify({ login: "लॉगिन करें", batches: "मेरे बैच", tests: "मॉक टेस्ट" }, null, 2))}</textarea></div>
                    <div class="space-y-1.5">
                        ${(d.translations || []).map(t => `<div class="p-3 rounded-xl bg-sky-50 font-bold flex justify-between"><span>🗣️ ${E()(t.label)} (<code>${E()(t.lang)}</code> • v${t.version || 1})</span><span>${Object.keys(t.strings || {}).length} keys</span></div>`).join("")}
                    </div>
                </div>`;
            return;
        }

        if (tab === "domains") {
            ws.innerHTML = `${nav}
                <div class="glass rounded-2xl p-5 space-y-3 text-xs">
                    <div class="grid grid-cols-1 sm:grid-cols-4 gap-2 items-end">
                        <div><label class="font-bold">Domain / Subdomain *</label><input id="dmName" class="inp mt-1 font-mono" placeholder="portal.example.com"></div>
                        <div><label class="font-bold">Coaching Scope</label><input id="dmSlug" class="inp mt-1" value="${E()(RajOS.state.activeCoaching || "global")}"></div>
                        <div><label class="font-bold">Expiry Date</label><input id="dmExp" type="date" class="inp mt-1"></div>
                        <div><button onclick="RajOps.saveDomain()" class="btn-p w-full py-2 text-xs">+ Save Domain</button></div>
                    </div>
                    <div class="space-y-1.5">
                        ${(d.domains || []).map(dm => `<div class="p-3 rounded-xl bg-white border border-sky-200 flex justify-between items-center font-bold"><span>🌐 ${E()(dm.domain)} → ${E()(dm.coaching_slug)} (Exp: ${E()(dm.expires_at || "--")})</span><div>${P()(dm.ssl_status)} ${P()(dm.dns_status)}</div></div>`).join("") || `<div class="text-slate-500 font-bold">No custom domains registered.</div>`}
                    </div>
                </div>`;
            return;
        }

        if (tab === "legal") {
            const lg = d.legal || {};
            ws.innerHTML = `${nav}
                <div class="glass rounded-2xl p-5 space-y-3 text-xs">
                    <div class="flex justify-between items-center"><h3 class="font-black text-sm">⚖️ Legal &amp; Privacy Policies (v${E()(lg.policy_version || "1.0")})</h3><button onclick="RajOps.saveLegal()" class="btn-p px-4 py-2 text-xs">💾 Save Legal</button></div>
                    <div><label class="font-bold">Privacy Policy</label><textarea id="lgPriv" rows="3" class="inp mt-1">${E()(lg.privacy_policy || "")}</textarea></div>
                    <div><label class="font-bold">Terms &amp; Conditions</label><textarea id="lgTerms" rows="3" class="inp mt-1">${E()(lg.terms_conditions || "")}</textarea></div>
                    <div><label class="font-bold">Refund / Cancellation Policy</label><textarea id="lgRef" rows="2" class="inp mt-1">${E()(lg.refund_policy || "")}</textarea></div>
                    <div class="switch-row"><span>🍪 Show Cookie Notice Banner</span><input id="lgCook" type="checkbox" class="w-4 h-4 accent-blue-600" ${lg.cookie_notice_enabled ? "checked" : ""}></div>
                </div>`;
            return;
        }

        ws.innerHTML = `${nav}
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                <div class="glass rounded-2xl p-5 space-y-2.5">
                    <h3 class="font-black text-sm border-b border-sky-200 pb-2">📖 Central Data Dictionary (${(d.data_dictionary || []).length})</h3>
                    ${(d.data_dictionary || []).map(x => `<div class="p-2.5 rounded-xl bg-sky-50 font-mono text-[11px]"><b>${E()(x.field)}</b> (${E()(x.type)}) • Source: ${E()(x.source)} • Used by: ${E()((x.used_by || []).join(", "))}</div>`).join("")}
                </div>
                <div class="glass rounded-2xl p-5 space-y-2.5">
                    <h3 class="font-black text-sm border-b border-sky-200 pb-2">🧩 Entity Custom Fields (${(d.custom_fields_schema || []).length})</h3>
                    <div class="grid grid-cols-3 gap-2">
                        <select id="cfEnt" class="inp"><option value="user">User</option><option value="course">Course</option><option value="batch">Batch</option><option value="teacher">Teacher</option></select>
                        <input id="cfKey" class="inp font-mono" placeholder="student_city">
                        <button onclick="RajOps.saveCustomField()" class="btn-p text-xs">+ Add Field</button>
                    </div>
                    ${(d.custom_fields_schema || []).map(f => `<div class="p-2.5 rounded-xl bg-white border border-sky-200 font-bold">${E()(f.entity)}.<code>${E()(f.field_key)}</code> (${E()(f.field_type)})</div>`).join("")}
                </div>
            </div>`;
    });

    async function saveTranslation() {
        let strings = {};
        try { strings = JSON.parse(document.getElementById("trJson").value || "{}"); } catch { return RajOS.toast("Invalid JSON", "error"); }
        const r = await RajOS.api("/api/v1/admin/system/localization", "POST", { section: "translation", lang: document.getElementById("trLang").value.trim(), label: document.getElementById("trLbl").value.trim(), strings });
        RajOS.toast(r.data?.message || "Saved", r.ok ? "success" : "error");
        if (r.ok) RajOS.refreshCurrent();
    }
    async function saveDomain() {
        const r = await RajOS.api("/api/v1/admin/system/localization", "POST", { section: "domain", domain: document.getElementById("dmName").value.trim(), coaching_slug: document.getElementById("dmSlug").value.trim(), expires_at: document.getElementById("dmExp").value });
        RajOS.toast(r.data?.message || "Saved", r.ok ? "success" : "error");
        if (r.ok) RajOS.refreshCurrent();
    }
    async function saveLegal() {
        const r = await RajOS.api("/api/v1/admin/system/localization", "POST", {
            section: "legal",
            legal: {
                privacy_policy: document.getElementById("lgPriv").value.trim(),
                terms_conditions: document.getElementById("lgTerms").value.trim(),
                refund_policy: document.getElementById("lgRef").value.trim(),
                cookie_notice_enabled: document.getElementById("lgCook").checked
            }
        });
        RajOS.toast(r.data?.message || "Saved", r.ok ? "success" : "error");
    }
    async function saveCustomField() {
        const r = await RajOS.api("/api/v1/admin/system/localization", "POST", { section: "custom_field", entity: document.getElementById("cfEnt").value, field_key: document.getElementById("cfKey").value.trim() });
        RajOS.toast(r.data?.message || "Saved", r.ok ? "success" : "error");
        if (r.ok) RajOS.refreshCurrent();
    }

    // =====================================================================
    // 7. RED EMERGENCY CONTROL CENTER (POINT 34 — ALL 16 KILL-SWITCHES)
    // =====================================================================
    RajOS.registerModule("emergency_center", async (ws) => {
        const r = await RajOS.api("/api/v1/admin/emergency");
        const emg = r.data?.emergency || {};
        const sys = r.data?.system || {};

        RajOS.setHeader("Raj Master OS / Security / RED EMERGENCY PANEL", "🚨 RED EMERGENCY CONTROL CENTER (Audited Kill-Switches)");

        const toggles = [
            { act: "STOP_ALL", lbl: "🛑 STOP ALL SYSTEMS (LOCKDOWN)", on: Boolean(emg.stop_all), desc: "Halts public API, login, scanner, uploads, Termux & enables maintenance." },
            { act: "GLOBAL_MAINTENANCE", lbl: "🚧 GLOBAL MAINTENANCE MODE", on: Boolean(sys.maintenance_mode), desc: "Shows maintenance screen on Student Portal & Android Apps." },
            { act: "GLOBAL_READ_ONLY", lbl: "📖 GLOBAL READ-ONLY MODE", on: Boolean(sys.read_only_mode), desc: "Students can watch content, but non-root writes are blocked." },
            { act: "STOP_API", lbl: "🔌 STOP PUBLIC API", on: Boolean(emg.stop_api), desc: "Blocks all public portal API requests immediately." },
            { act: "STOP_LOGIN", lbl: "🔐 STOP ALL USER LOGINS", on: Boolean(emg.stop_login), desc: "Blocks OTP & password login passthrough." },
            { act: "STOP_UPLOAD", lbl: "⏸ STOP ALL UPLOADS", on: Boolean(emg.stop_upload), desc: "Pauses Termux upload engines." },
            { act: "STOP_SCANNER", lbl: "⏹ STOP SCANNER", on: Boolean(emg.stop_scanner), desc: "Blocks new background scans." },
            { act: "STOP_TERMUX", lbl: "📱 STOP TERMUX FLEET", on: Boolean(emg.stop_termux), desc: "Pauses all paired Android Termux phones." },
            { act: "STOP_TELEGRAM", lbl: "✈️ STOP TELEGRAM ENGINE", on: Boolean(emg.stop_telegram), desc: "Disables Telegram uploads globally." },
            { act: "STOP_YOUTUBE", lbl: "▶️ STOP YOUTUBE JOBS", on: Boolean(emg.stop_youtube), desc: "Disables YouTube uploads globally." },
            { act: "DISABLE_REGISTRATION", lbl: "🚫 DISABLE REGISTRATION", on: Boolean(emg.disable_registration), desc: "Blocks new student signups." },
            { act: "DISABLE_PAYMENTS", lbl: "💳 DISABLE PAYMENTS", on: Boolean(emg.disable_payments), desc: "Halts payment webhooks & checkouts." }
        ];

        const oneShots = [
            { act: "GLOBAL_LOGOUT", lbl: "🚪 FORCE LOGOUT ALL STUDENTS", desc: "Revokes every active student session token." },
            { act: "REVOKE_ALL_WORKER_TOKENS", lbl: "🔑 REVOKE ALL TERMUX TOKENS", desc: "Immediately disconnects all paired Termux phones." },
            { act: "FLUSH_ALL_CACHE", lbl: "⚡ FLUSH ALL CACHES & BREAKERS", desc: "Clears RAM LRU cache & resets circuit breakers." }
        ];

        ws.innerHTML = `
            <div class="glass rounded-2xl p-5 border-2 border-rose-400 bg-rose-50/70 space-y-4 text-xs">
                <div class="flex flex-wrap justify-between items-center gap-2 border-b border-rose-200 pb-3">
                    <div>
                        <h3 class="font-black text-base text-rose-800">🚨 Emergency Master Switches</h3>
                        <p class="font-bold text-rose-700/80">Har emergency action double-confirmation, mandatory Audit Reason, aur instant Telegram Alert ke saath execute hota hai.</p>
                    </div>
                    ${emg.last_emergency_note ? `<span class="pill bg-rose-600 text-white">Last: ${E()(emg.last_emergency_note)}</span>` : ""}
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                    ${toggles.map(t => `
                        <div class="p-4 rounded-2xl bg-white border-2 ${t.on ? "border-rose-500 shadow-md" : "border-rose-200"} flex flex-col justify-between gap-2.5">
                            <div>
                                <div class="flex justify-between items-start gap-2">
                                    <div class="font-black text-xs text-rose-900">${t.lbl}</div>
                                    ${P()(t.on ? "CRITICAL" : "NORMAL")}
                                </div>
                                <div class="text-[11px] font-bold text-slate-600 mt-1">${t.desc}</div>
                            </div>
                            <button onclick="RajOps.triggerEmergency('${t.act}', ${!t.on})"
                                    class="w-full py-2 rounded-xl font-black text-xs border-0 cursor-pointer ${t.on ? "bg-emerald-600 text-white" : "btn-danger"}">
                                ${t.on ? "✅ CLEAR / RESTORE NORMAL" : "🚨 ACTIVATE KILL-SWITCH"}
                            </button>
                        </div>`).join("")}
                </div>

                <div class="pt-2 border-t border-rose-200 space-y-2">
                    <div class="font-black text-rose-900 uppercase text-[11px]">⚡ Immediate One-Shot Emergency Actions</div>
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
                        ${oneShots.map(o => `
                            <div class="p-3.5 rounded-2xl bg-white border border-rose-300 space-y-2">
                                <div class="font-black text-rose-900">${o.lbl}</div>
                                <div class="text-[11px] font-bold text-slate-600">${o.desc}</div>
                                <button onclick="RajOps.triggerEmergency('${o.act}', true)" class="btn-danger w-full py-2 text-xs">Execute Now</button>
                            </div>`).join("")}
                    </div>
                </div>
            </div>`;
    });

    async function triggerEmergency(action, enable) {
        const c = await RajOS.confirmAction({
            icon: "🚨",
            title: `${enable ? "ACTIVATE" : "CLEAR"}: ${action}?`,
            msg: "This emergency command will apply immediately, write to Audit Logs, and alert Admin Telegram.",
            okLabel: enable ? "EXECUTE EMERGENCY" : "RESTORE",
            requireReason: true
        });
        if (!c.ok) return;
        const r = await RajOS.api("/api/v1/admin/emergency", "POST", {
            confirm: true, action, enable, reason: c.reason
        });
        RajOS.toast(r.data?.message || "Executed", r.ok ? "warning" : "error");
        RajOS.refreshCurrent();
    }

    return {
        setTab, changeLogFilter, resolveError, openIncidentModal, saveIncident,
        openRuleModal, saveRule, deleteRule, openWebhookModal, saveWebhook, testWebhookDispatch,
        inspectSchema, runDbCleanup, openSecretModal, saveSecret, revokeSecret,
        stagingAction, openApprovalReqModal, submitApprovalReq, reviewApproval, rollbackVersion, safeConfigApply,
        downloadBackup, sendBackupTg, runDrDrill, handleBackupFile, executeRestore,
        saveTranslation, saveDomain, saveLegal, saveCustomField,
        triggerEmergency
    };
})();
