// =========================================================================
// RAJ PROJECT — MASTER CONTROL OS | FILE 15/22: assets/raj-enterprise.js
// Registers 9 Core Enterprise Modules:
// 1. cbt_exams       -> Exam Builder, Question Bank, Duplicate Check & CSV
// 2. users_crm       -> CRM, Segmentation, Profile, Tickets & Growth
// 3. roles_rbac      -> RBAC Roles, Multi-Admin Accounts, Sessions & 2FA/MFA
// 4. ui_page_builder -> Global UI/PWA/Player, Pages/SEO & Banners/Popups/FAQs
// 5. android_apk     -> APK Releases/Rollback, Feature Flags & Deep Links
// 6. payments_plans  -> Plans, Coupons, Orders, Manual Approve & Refund
// 7. faculty_ops     -> Faculty, Timetable Conflict Check, Attendance & Certs
// 8. forms_surveys   -> Forms/Surveys Builder, Submissions, Feedback & Reviews
// 9. notifications   -> Targeted Announcements, History & Email/SMS OTP Config
// =========================================================================

window.RajEnt = (function () {
    const E = () => RajOS.esc;
    const P = () => RajOS.statusPill;

    const _c = {
        exams: {}, questions: {}, users: {}, tickets: {}, roles: {}, admins: {},
        pages: {}, releases: {}, flags: {}, plans: {}, orders: {}, faculty: {}, forms: {},
        tabs: {
            cbt: "exams",
            users: "list",
            rbac: "roles",
            ui: "global",
            apk: "releases",
            pay: "orders",
            acad: "faculty",
            eng: "forms",
            notif: "announcements"
        },
        userQuery: { page: 1, segment: "all", q: "" }
    };

    const _scope = () => RajOS.state.activeCoaching || "";
    const _qsScope = (prefix = "?") => _scope() ? `${prefix}coaching_slug=${encodeURIComponent(_scope())}` : "";

    function _subTabs(group, items) {
        const cur = _c.tabs[group];
        return `<div class="flex gap-2 overflow-x-auto pb-1">${items.map(([id, lbl]) =>
            `<button onclick="RajEnt.setTab('${group}','${id}')" class="subtab-btn ${cur === id ? "active" : ""}">${lbl}</button>`
        ).join("")}</div>`;
    }

    function setTab(group, tabId) {
        _c.tabs[group] = tabId;
        RajOS.refreshCurrent();
    }

    // =====================================================================
    // 1. ADVANCED CBT EXAM SYSTEM & QUESTION BANK
    // =====================================================================
    RajOS.registerModule("cbt_exams", async (ws) => {
        const tab = _c.tabs.cbt;
        RajOS.setHeader(
            `Raj Master OS / Content / CBT & Question Bank${_scope() ? ` (${_scope()})` : ""}`,
            "📝 Advanced TCS CBT Exam System & Question Bank",
            `<button onclick="RajEnt.runQuestionQualityCheck()" class="btn-sec px-3 py-2 text-xs">🔎 Duplicate &amp; QA Check</button>
             <button onclick="RajEnt.openExamModal()" class="btn-p px-3.5 py-2 text-xs">+ New Exam</button>
             <button onclick="RajEnt.openQuestionModal()" class="btn-sec px-3 py-2 text-xs">+ Add Question</button>`
        );

        const nav = _subTabs("cbt", [["exams", "📝 CBT Exams"], ["questions", "🗂️ Question Bank"]]);

        if (tab === "exams") {
            const r = await RajOS.api(`/api/v1/admin/cbt/exams${_qsScope()}`);
            const list = r.data?.exams || [];
            _c.exams = {};
            list.forEach(x => { _c.exams[x.exam_id] = x; });

            ws.innerHTML = `${nav}
                <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 text-xs">
                    ${list.map(ex => `
                        <div class="glass rounded-2xl p-4 space-y-2.5">
                            <div class="flex justify-between items-start gap-2">
                                <div class="min-w-0">
                                    <div class="font-black text-sm truncate">${E()(ex.title)}</div>
                                    <div class="font-mono text-[10px] text-slate-500">${E()(ex.exam_id)} • ${E()(ex.coaching_slug)}</div>
                                </div>
                                ${P()(ex.publish_status || "published")}
                            </div>
                            <div class="grid grid-cols-3 gap-1.5 text-center font-black text-[10px]">
                                <div class="p-1.5 rounded-xl bg-sky-50">⏱ ${ex.duration_mins}m</div>
                                <div class="p-1.5 rounded-xl bg-emerald-50">+${ex.marks_pos}/-${ex.marks_neg}</div>
                                <div class="p-1.5 rounded-xl bg-indigo-50">👥 ${ex.attempts_count || 0}</div>
                            </div>
                            <div class="text-[10px] font-bold text-slate-600">
                                Sections: ${(ex.sections || []).length} • Inline Qs: ${(ex.inline_questions || []).length} • ${ex.is_paid ? "💎 Paid" : "🆓 Free"}
                            </div>
                            <div class="flex gap-1.5 pt-1 border-t border-sky-100">
                                <button onclick="RajEnt.openExamMonitor('${E()(ex.exam_id)}')" class="btn-p flex-1 py-1.5 text-[11px]">📊 Monitor &amp; Rank</button>
                                <button onclick="RajEnt.exportExamCsv('${E()(ex.exam_id)}')" class="btn-sec px-2.5 py-1.5 text-[11px]" title="Download CSV">⬇ CSV</button>
                                <button onclick="RajEnt.openExamModal('${E()(ex.exam_id)}')" class="btn-sec px-2.5 py-1.5 text-[11px]">✏️</button>
                            </div>
                        </div>`).join("") || `<div class="col-span-full glass rounded-2xl p-6 text-center font-bold text-slate-500">Koi CBT exam nahi hai. "+ New Exam" par click karein.</div>`}
                </div>`;
            return;
        }

        const qr = await RajOS.api(`/api/v1/admin/cbt/questions${_qsScope()}`);
        const qs = qr.data?.questions || [];
        _c.questions = {};
        qs.forEach(q => { _c.questions[q.q_id] = q; });

        ws.innerHTML = `${nav}
            <div class="glass rounded-2xl p-5 space-y-3 text-xs">
                <div class="flex justify-between items-center">
                    <div class="font-black text-sm">🗂️ Reusable Question Bank (${qr.data?.total || qs.length})</div>
                    <button onclick="RajEnt.openQuestionModal()" class="btn-p px-3.5 py-1.5 text-xs">+ Add Bilingual Question</button>
                </div>
                <div class="space-y-2">
                    ${qs.map(q => `
                        <div class="p-3 rounded-xl bg-white border border-sky-200 flex justify-between items-start gap-2">
                            <div class="min-w-0 flex-1">
                                <div class="flex flex-wrap gap-1.5 items-center mb-1">
                                    <span class="font-mono text-[10px] font-black text-blue-700">${E()(q.q_id)}</span>
                                    <span class="pill bg-sky-100 text-sky-900">${E()(q.subject)}</span>
                                    <span class="pill bg-indigo-100 text-indigo-800">${E()(q.difficulty)}</span>
                                </div>
                                <div class="font-bold text-slate-900">${E()(q.question_en || q.question_hi)}</div>
                                ${q.question_hi && q.question_en ? `<div class="text-[11px] text-slate-600 mt-0.5">${E()(q.question_hi)}</div>` : ""}
                            </div>
                            <button onclick="RajEnt.openQuestionModal('${E()(q.q_id)}')" class="btn-sec px-2.5 py-1 text-[10px] shrink-0">✏️</button>
                        </div>`).join("") || `<div class="text-slate-500 font-bold text-center py-6">Question Bank abhi khali hai.</div>`}
                </div>
            </div>`;
    });

    function openExamModal(examId = "") {
        const ex = examId ? (_c.exams[examId] || {}) : {};
        RajOS.openModal(
            examId ? `✏️ Edit CBT Exam: ${examId}` : "📝 Create TCS CBT Exam",
            `<input id="exId" type="hidden" value="${E()(ex.exam_id || "")}">
             <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div><label class="font-bold">Coaching Slug</label><input id="exSlug" class="inp mt-1" value="${E()(ex.coaching_slug || _scope() || "default")}"></div>
                <div><label class="font-bold">Publish Status</label>
                    <select id="exPub" class="inp mt-1">${["published", "draft", "archived"].map(s => `<option value="${s}" ${(ex.publish_status || "published") === s ? "selected" : ""}>${s.toUpperCase()}</option>`).join("")}</select>
                </div>
                <div class="sm:col-span-2"><label class="font-bold">Exam Title *</label><input id="exTitle" class="inp mt-1" value="${E()(ex.title || "")}" placeholder="e.g. SSC GD Full Mock Test #1"></div>
                <div><label class="font-bold">Duration (Minutes)</label><input id="exDur" type="number" class="inp mt-1" value="${E()(ex.duration_mins ?? 60)}"></div>
                <div><label class="font-bold">Attempt Limit (0 = Unlimited)</label><input id="exLim" type="number" class="inp mt-1" value="${E()(ex.attempt_limit ?? 0)}"></div>
                <div><label class="font-bold">Positive Marks (+)</label><input id="exPos" type="number" step="0.25" class="inp mt-1" value="${E()(ex.marks_pos ?? 2.0)}"></div>
                <div><label class="font-bold">Negative Marks (-)</label><input id="exNeg" type="number" step="0.05" class="inp mt-1" value="${E()(ex.marks_neg ?? 0.25)}"></div>
             </div>
             <div class="grid grid-cols-2 gap-2">
                <div class="switch-row"><span>💎 Paid Exam</span><input id="exPaid" type="checkbox" class="w-4 h-4 accent-blue-600" ${ex.is_paid ? "checked" : ""}></div>
                <div class="switch-row"><span>🔀 Randomize Qs</span><input id="exRandQ" type="checkbox" class="w-4 h-4 accent-blue-600" ${ex.randomize_questions ? "checked" : ""}></div>
                <div class="switch-row"><span>🎲 Randomize Options</span><input id="exRandO" type="checkbox" class="w-4 h-4 accent-blue-600" ${ex.randomize_options ? "checked" : ""}></div>
                <div class="switch-row"><span>⏱ Auto Submit</span><input id="exAutoSub" type="checkbox" class="w-4 h-4 accent-blue-600" ${ex.auto_submit_on_timeout !== false ? "checked" : ""}></div>
             </div>
             <div><label class="font-bold">Sections JSON (<code>[{"name":"GK","timer_mins":20,"question_ids":["q_1"]}]</code>)</label>
                <textarea id="exSections" rows="4" class="inp mt-1 font-mono">${E()(JSON.stringify(ex.sections || [], null, 2))}</textarea>
             </div>`,
            `<button onclick="RajOS.closeModal()" class="btn-sec px-4 py-2 text-xs">Cancel</button>
             <button onclick="RajEnt.saveExam()" class="btn-p px-5 py-2 text-xs">💾 Save Exam</button>`
        );
    }

    async function saveExam() {
        let sections = [];
        try { sections = JSON.parse(document.getElementById("exSections").value || "[]"); }
        catch { return RajOS.toast("Sections valid JSON array hona chahiye", "error"); }
        const r = await RajOS.api("/api/v1/admin/cbt/exams", "POST", {
            exam_id: document.getElementById("exId").value.trim(),
            coaching_slug: document.getElementById("exSlug").value.trim(),
            title: document.getElementById("exTitle").value.trim(),
            publish_status: document.getElementById("exPub").value,
            duration_mins: parseInt(document.getElementById("exDur").value, 10) || 60,
            attempt_limit: parseInt(document.getElementById("exLim").value, 10) || 0,
            marks_pos: parseFloat(document.getElementById("exPos").value) || 2.0,
            marks_neg: parseFloat(document.getElementById("exNeg").value) || 0.25,
            is_paid: document.getElementById("exPaid").checked,
            randomize_questions: document.getElementById("exRandQ").checked,
            randomize_options: document.getElementById("exRandO").checked,
            auto_submit_on_timeout: document.getElementById("exAutoSub").checked,
            sections
        });
        if (r.ok) { RajOS.closeModal(); RajOS.toast("✅ CBT Exam Saved!", "success"); RajOS.refreshCurrent(); }
        else RajOS.toast(r.data?.message || "Failed", "error");
    }

    function openQuestionModal(qid = "") {
        const q = qid ? (_c.questions[qid] || {}) : {};
        const oe = q.options_en || ["", "", "", ""];
        const oh = q.options_hi || ["", "", "", ""];
        RajOS.openModal(
            qid ? `✏️ Edit Question: ${qid}` : "🗂️ Add Bilingual Question",
            `<input id="qbId" type="hidden" value="${E()(q.q_id || "")}">
             <div class="grid grid-cols-3 gap-2">
                <div><label class="font-bold">Subject</label><input id="qbSub" class="inp mt-1" value="${E()(q.subject || "General")}"></div>
                <div><label class="font-bold">Topic</label><input id="qbTop" class="inp mt-1" value="${E()(q.topic || "Mixed")}"></div>
                <div><label class="font-bold">Difficulty</label><select id="qbDiff" class="inp mt-1">${["EASY", "MEDIUM", "HARD"].map(d => `<option value="${d}" ${(q.difficulty || "MEDIUM") === d ? "selected" : ""}>${d}</option>`).join("")}</select></div>
             </div>
             <div><label class="font-bold">Question (English)</label><textarea id="qbEn" rows="2" class="inp mt-1">${E()(q.question_en || "")}</textarea></div>
             <div><label class="font-bold">Question (Hindi — Optional)</label><textarea id="qbHi" rows="2" class="inp mt-1">${E()(q.question_hi || "")}</textarea></div>
             <div class="grid grid-cols-2 gap-2">
                ${[0, 1, 2, 3].map(i => `<div><label class="font-bold">Option ${String.fromCharCode(65 + i)} (EN)</label><input id="qbOe${i}" class="inp mt-1" value="${E()(oe[i] || "")}"></div>`).join("")}
                ${[0, 1, 2, 3].map(i => `<div><label class="font-bold">Option ${String.fromCharCode(65 + i)} (HI)</label><input id="qbOh${i}" class="inp mt-1" value="${E()(oh[i] || "")}"></div>`).join("")}
             </div>
             <div class="grid grid-cols-3 gap-2">
                <div><label class="font-bold">Correct Option</label>
                    <select id="qbCorr" class="inp mt-1">${[0, 1, 2, 3].map(i => `<option value="${i}" ${Number(q.correct_index || 0) === i ? "selected" : ""}>Option ${String.fromCharCode(65 + i)}</option>`).join("")}</select>
                </div>
                <div><label class="font-bold">+ Marks</label><input id="qbPos" type="number" step="0.25" class="inp mt-1" value="${E()(q.marks_pos ?? 2.0)}"></div>
                <div><label class="font-bold">- Marks</label><input id="qbNeg" type="number" step="0.05" class="inp mt-1" value="${E()(q.marks_neg ?? 0.25)}"></div>
             </div>
             <div><label class="font-bold">Detailed Solution / Explanation</label><textarea id="qbSol" rows="2" class="inp mt-1">${E()(q.solution_en || q.solution_hi || "")}</textarea></div>`,
            `<button onclick="RajOS.closeModal()" class="btn-sec px-4 py-2 text-xs">Cancel</button>
             <button onclick="RajEnt.saveQuestion()" class="btn-p px-5 py-2 text-xs">💾 Save Question</button>`
        );
    }

    async function saveQuestion() {
        const r = await RajOS.api("/api/v1/admin/cbt/questions", "POST", {
            q_id: document.getElementById("qbId").value.trim(),
            coaching_slug: _scope() || "global",
            subject: document.getElementById("qbSub").value.trim(),
            topic: document.getElementById("qbTop").value.trim(),
            difficulty: document.getElementById("qbDiff").value,
            question_en: document.getElementById("qbEn").value.trim(),
            question_hi: document.getElementById("qbHi").value.trim(),
            options_en: [0, 1, 2, 3].map(i => document.getElementById(`qbOe${i}`).value.trim()),
            options_hi: [0, 1, 2, 3].map(i => document.getElementById(`qbOh${i}`).value.trim()),
            correct_index: parseInt(document.getElementById("qbCorr").value, 10) || 0,
            marks_pos: parseFloat(document.getElementById("qbPos").value) || 2.0,
            marks_neg: parseFloat(document.getElementById("qbNeg").value) || 0.25,
            solution_en: document.getElementById("qbSol").value.trim()
        });
        if (r.ok) { RajOS.closeModal(); RajOS.toast("✅ Question saved!", "success"); RajOS.refreshCurrent(); }
        else RajOS.toast(r.data?.message || "Failed", "error");
    }

    async function runQuestionQualityCheck() {
        const r = await RajOS.api("/api/v1/admin/cbt/questions/quality-check");
        if (!r.ok) return RajOS.toast("Check failed", "error");
        const d = r.data;
        RajOS.openModal(
            "🔎 Question Bank Quality & Duplicate Detector",
            `<div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                <div class="p-3 rounded-xl bg-sky-50"><div class="text-xl font-black text-blue-700">${d.scanned}</div><div class="text-[10px] font-bold">Scanned</div></div>
                <div class="p-3 rounded-xl bg-rose-50"><div class="text-xl font-black text-rose-700">${d.duplicates_count}</div><div class="text-[10px] font-bold">Duplicates</div></div>
                <div class="p-3 rounded-xl bg-amber-50"><div class="text-xl font-black text-amber-700">${d.incomplete_count}</div><div class="text-[10px] font-bold">Incomplete</div></div>
                <div class="p-3 rounded-xl bg-indigo-50"><div class="text-xl font-black text-indigo-700">${d.missing_solution_count}</div><div class="text-[10px] font-bold">No Solution</div></div>
             </div>
             <pre class="code-box">${E()(RajOS.fmtJson(d.duplicates || []))}</pre>`
        );
    }

    async function openExamMonitor(examId) {
        const r = await RajOS.api(`/api/v1/admin/cbt/exams/${encodeURIComponent(examId)}/monitor`);
        if (!r.ok) return RajOS.toast("Monitor load failed", "error");
        const d = r.data;
        RajOS.openModal(
            `📊 Live Exam Monitor: ${examId}`,
            `<div class="grid grid-cols-4 gap-2 text-center">
                <div class="p-2.5 rounded-xl bg-sky-50"><div class="text-lg font-black text-blue-700">${d.total_submissions}</div><div class="text-[10px] font-bold">Attempts</div></div>
                <div class="p-2.5 rounded-xl bg-emerald-50"><div class="text-lg font-black text-emerald-700">${d.top_score}</div><div class="text-[10px] font-bold">Top Score</div></div>
                <div class="p-2.5 rounded-xl bg-indigo-50"><div class="text-lg font-black text-indigo-700">${d.avg_score}</div><div class="text-[10px] font-bold">Avg Score</div></div>
                <div class="p-2.5 rounded-xl bg-amber-50"><div class="text-lg font-black text-amber-700">${d.avg_accuracy_pct}%</div><div class="text-[10px] font-bold">Avg Accuracy</div></div>
             </div>
             <div class="font-black text-xs pt-2">🏆 Top Leaderboard</div>
             <div class="space-y-1 max-h-56 overflow-y-auto">
                ${(d.leaderboard || []).map((row, i) => `
                    <div class="p-2 rounded-xl bg-sky-50 flex justify-between font-bold text-[11px]">
                        <span>#${i + 1} ${E()(row.student_name)} (${E()(row.user_id)})</span>
                        <span class="text-blue-700 font-black">${row.score}/${row.max_marks} • ${row.accuracy_pct}%</span>
                    </div>`).join("") || `<div class="text-slate-500">No submissions yet.</div>`}
             </div>`,
            `<button onclick="RajEnt.exportExamCsv('${E()(examId)}')" class="btn-p px-4 py-2 text-xs">⬇ Export CSV</button>
             <button onclick="RajOS.closeModal()" class="btn-sec px-4 py-2 text-xs">Close</button>`
        );
    }

    function exportExamCsv(examId) {
        RajOS.downloadFile(`/api/v1/admin/cbt/exams/${encodeURIComponent(examId)}/monitor?format=csv`, `CBT_${examId}_Results.csv`);
    }

    // =====================================================================
    // 2. STUDENT CRM, SEGMENTATION, TICKETS & REFERRALS/BADGES
    // =====================================================================
    RajOS.registerModule("users_crm", async (ws) => {
        const tab = _c.tabs.users;
        RajOS.setHeader(
            `Raj Master OS / Users / Student CRM${_scope() ? ` (${_scope()})` : ""}`,
            "👥 Student CRM, Access Engine, Tickets & Growth",
            `<button onclick="RajEnt.openUserModal()" class="btn-p px-4 py-2 text-xs">+ Add Student</button>`
        );

        const nav = _subTabs("users", [
            ["list", "👥 Students & Segments"],
            ["tickets", "🎫 Support Tickets"],
            ["growth", "🏆 Referrals & Badges"]
        ]);

        if (tab === "list") {
            const uq = _c.userQuery;
            const qs = `?page=${uq.page}&limit=25&segment=${encodeURIComponent(uq.segment)}&q=${encodeURIComponent(uq.q)}${_qsScope("&")}`;
            const r = await RajOS.api(`/api/v1/admin/users${qs}`);
            const users = r.data?.users || [];
            const pg = r.data?.pagination || { page: 1, pages: 1, total: 0 };
            _c.users = {};
            users.forEach(u => { _c.users[u.user_id] = u; });

            ws.innerHTML = `${nav}
                <div class="glass rounded-2xl p-5 space-y-4 text-xs">
                    <div class="flex flex-wrap gap-2 items-center">
                        <input id="usrSearchInp" class="inp flex-1 min-w-[180px]" value="${E()(uq.q)}" placeholder="Search name, phone, email, user_id..." onkeydown="if(event.key==='Enter') RajEnt.searchUsers()">
                        <select id="usrSegSel" onchange="RajEnt.searchUsers()" class="inp w-auto">
                            ${[["all", "All Students"], ["new", "New (7d)"], ["active", "Active (7d)"], ["inactive", "Inactive (14d+)"], ["premium", "Premium"], ["expired", "Expired"]].map(([v, l]) =>
                                `<option value="${v}" ${uq.segment === v ? "selected" : ""}>${l}</option>`
                            ).join("")}
                        </select>
                        <button onclick="RajEnt.searchUsers()" class="btn-p px-4 py-2 text-xs">🔍 Filter</button>
                    </div>

                    <div class="overflow-x-auto">
                        <table class="w-full text-left border-collapse">
                            <thead>
                                <tr class="border-b-2 border-sky-200 text-[10px] uppercase text-sky-900">
                                    <th class="p-2">Student</th>
                                    <th class="p-2">Coaching / Courses</th>
                                    <th class="p-2">Status</th>
                                    <th class="p-2">Devices / Expiry</th>
                                    <th class="p-2 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${users.map(u => `
                                    <tr class="border-b border-sky-100 hover:bg-sky-50/70">
                                        <td class="p-2">
                                            <div class="font-black">${E()(u.name)} ${u.is_premium ? "💎" : ""}</div>
                                            <div class="font-mono text-[10px] text-slate-500">${E()(u.user_id)} • ${E()(u.phone || u.email || "--")}</div>
                                        </td>
                                        <td class="p-2 font-bold">${E()(u.coaching_slug)} <span class="text-blue-700">(${(u.course_ids || []).length} courses)</span></td>
                                        <td class="p-2">${P()(u.status || "ACTIVE")}</td>
                                        <td class="p-2 text-[11px] font-bold">Max ${u.device_limit || 2} dev<br><span class="text-[10px] text-slate-500">${E()(u.access_expires_at || "No expiry")}</span></td>
                                        <td class="p-2 text-right space-x-1 whitespace-nowrap">
                                            <button onclick="RajEnt.openUserProfile('${E()(u.user_id)}')" class="btn-p px-2 py-1 text-[10px]">👁 Profile</button>
                                            <button onclick="RajEnt.openUserModal('${E()(u.user_id)}')" class="btn-sec px-2 py-1 text-[10px]">✏️</button>
                                            <button onclick="RajEnt.userAction('${E()(u.user_id)}','${u.status === "BLOCKED" ? "unblock" : "block"}')" class="px-2 py-1 rounded-lg font-black text-[10px] border-0 cursor-pointer ${u.status === "BLOCKED" ? "bg-emerald-600 text-white" : "bg-rose-600 text-white"}">${u.status === "BLOCKED" ? "Unblock" : "Block"}</button>
                                        </td>
                                    </tr>`).join("") || `<tr><td colspan="5" class="p-6 text-center text-slate-500 font-bold">No students found.</td></tr>`}
                            </tbody>
                        </table>
                    </div>

                    <div class="flex justify-between items-center pt-2 border-t border-sky-100 font-bold">
                        <span>Total: ${pg.total} • Page ${pg.page}/${pg.pages}</span>
                        <div class="flex gap-1.5">
                            <button onclick="RajEnt.pageUsers(${Math.max(1, pg.page - 1)})" class="btn-sec px-3 py-1 text-xs">← Prev</button>
                            <button onclick="RajEnt.pageUsers(${Math.min(pg.pages, pg.page + 1)})" class="btn-sec px-3 py-1 text-xs">Next →</button>
                        </div>
                    </div>
                </div>`;
            return;
        }

        if (tab === "tickets") {
            const tr = await RajOS.api("/api/v1/admin/support/tickets");
            const tickets = tr.data?.tickets || [];
            _c.tickets = {};
            tickets.forEach(t => { _c.tickets[t.ticket_id] = t; });

            ws.innerHTML = `${nav}
                <div class="glass rounded-2xl p-5 space-y-3 text-xs">
                    <div class="flex justify-between items-center">
                        <div class="font-black text-sm">🎫 Support Tickets (${tickets.length})</div>
                        <button onclick="RajEnt.openNewTicketModal()" class="btn-p px-3.5 py-1.5 text-xs">+ Create Ticket</button>
                    </div>
                    <div class="space-y-2">
                        ${tickets.map(t => `
                            <div class="p-3.5 rounded-xl bg-white border border-sky-200 flex flex-wrap justify-between items-center gap-2">
                                <div class="min-w-0">
                                    <div class="font-black">${E()(t.subject)} <span class="font-mono text-[10px] text-slate-500">(${E()(t.ticket_id)})</span></div>
                                    <div class="text-[10px] font-bold text-slate-600">User: ${E()(t.user_id || "guest")} • Priority: ${E()(t.priority)} • Msgs: ${(t.messages || []).length}</div>
                                </div>
                                <div class="flex items-center gap-1.5">
                                    ${P()(t.status)}
                                    <button onclick="RajEnt.openTicketReplyModal('${E()(t.ticket_id)}')" class="btn-p px-3 py-1 text-[11px]">💬 Reply</button>
                                </div>
                            </div>`).join("") || `<div class="text-slate-500 font-bold text-center py-6">No support tickets.</div>`}
                    </div>
                </div>`;
            return;
        }

        // tab === "growth"
        const gr = await RajOS.api("/api/v1/admin/growth/referrals-badges");
        const rc = gr.data?.referral_config || {};
        const badges = gr.data?.badges || [];
        ws.innerHTML = `${nav}
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                <div class="glass rounded-2xl p-5 space-y-3">
                    <h3 class="font-black text-sm border-b border-sky-200 pb-2">🤝 Referral System Settings</h3>
                    <div class="switch-row"><span class="font-black">Enable Referrals</span><input id="grRefEn" type="checkbox" class="w-5 h-5 accent-blue-600" ${rc.enabled ? "checked" : ""}></div>
                    <div class="switch-row"><span class="font-black">Block Same-IP Self Referral Fraud</span><input id="grRefFraud" type="checkbox" class="w-4 h-4 accent-blue-600" ${rc.fraud_block_same_ip !== false ? "checked" : ""}></div>
                    <div class="grid grid-cols-2 gap-2">
                        <div><label class="font-bold">Reward Points</label><input id="grRefPts" type="number" class="inp mt-1" value="${E()(rc.reward_points ?? 50)}"></div>
                        <div><label class="font-bold">Max Referrals / User</label><input id="grRefMax" type="number" class="inp mt-1" value="${E()(rc.max_per_user ?? 20)}"></div>
                    </div>
                    <button onclick="RajEnt.saveReferralConfig()" class="btn-p w-full py-2 text-xs">💾 Save Referral Rules</button>
                </div>
                <div class="glass rounded-2xl p-5 space-y-3">
                    <div class="flex justify-between items-center border-b border-sky-200 pb-2">
                        <h3 class="font-black text-sm">🏅 Achievement Badges (${badges.length})</h3>
                        <button onclick="RajEnt.openBadgeModal()" class="btn-sec px-3 py-1 text-[11px]">+ Add Badge</button>
                    </div>
                    <div class="space-y-2">
                        ${badges.map(b => `
                            <div class="p-2.5 rounded-xl bg-sky-50 flex justify-between items-center font-bold">
                                <span>${E()(b.icon || "🏅")} ${E()(b.title)} <span class="text-[10px] text-slate-500">(${E()(b.trigger_rule)} ≥ ${b.threshold})</span></span>
                                ${P()(b.enabled ? "ACTIVE" : "DISABLED")}
                            </div>`).join("") || `<div class="text-slate-500 font-bold">No badges defined yet.</div>`}
                    </div>
                </div>
            </div>`;
    });

    function searchUsers() {
        _c.userQuery.q = document.getElementById("usrSearchInp")?.value.trim() || "";
        _c.userQuery.segment = document.getElementById("usrSegSel")?.value || "all";
        _c.userQuery.page = 1;
        RajOS.refreshCurrent();
    }
    function pageUsers(p) { _c.userQuery.page = p; RajOS.refreshCurrent(); }

    function openUserModal(uid = "") {
        const u = uid ? (_c.users[uid] || {}) : {};
        RajOS.openModal(
            uid ? `✏️ Edit Student: ${uid}` : "👤 Add Student",
            `<input id="umId" type="hidden" value="${E()(u.user_id || "")}">
             <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div><label class="font-bold">Full Name *</label><input id="umName" class="inp mt-1" value="${E()(u.name || "")}"></div>
                <div><label class="font-bold">Coaching Slug</label><input id="umCoach" class="inp mt-1" value="${E()(u.coaching_slug || _scope() || "default")}"></div>
                <div><label class="font-bold">Phone</label><input id="umPhone" class="inp mt-1" value="${E()(u.phone || "")}"></div>
                <div><label class="font-bold">Email</label><input id="umEmail" class="inp mt-1" value="${E()(u.email || "")}"></div>
                <div><label class="font-bold">Status</label><select id="umStatus" class="inp mt-1">${["ACTIVE", "INACTIVE", "BLOCKED"].map(s => `<option value="${s}" ${(u.status || "ACTIVE") === s ? "selected" : ""}>${s}</option>`).join("")}</select></div>
                <div><label class="font-bold">Device Limit</label><input id="umDevLim" type="number" class="inp mt-1" value="${E()(u.device_limit ?? 2)}"></div>
                <div><label class="font-bold">Access Expires (YYYY-MM-DD)</label><input id="umExp" type="date" class="inp mt-1" value="${E()((u.access_expires_at || "").slice(0, 10))}"></div>
                <div><label class="font-bold">Password (Optional / Reset)</label><input id="umPass" type="password" class="inp mt-1" placeholder="Leave blank to keep"></div>
                <div class="sm:col-span-2"><label class="font-bold">Assigned Course IDs (Comma-separated)</label><input id="umCourses" class="inp mt-1 font-mono" value="${E()((u.course_ids || []).join(", "))}"></div>
                <div class="sm:col-span-2"><label class="font-bold">Internal Admin Remarks</label><input id="umRem" class="inp mt-1" value="${E()(u.admin_remarks || "")}"></div>
             </div>
             <div class="switch-row"><span>💎 Premium Student</span><input id="umPrem" type="checkbox" class="w-4 h-4 accent-blue-600" ${u.is_premium ? "checked" : ""}></div>`,
            `<button onclick="RajOS.closeModal()" class="btn-sec px-4 py-2 text-xs">Cancel</button>
             <button onclick="RajEnt.saveUser()" class="btn-p px-5 py-2 text-xs">💾 Save Student</button>`
        );
    }

    async function saveUser() {
        const r = await RajOS.api("/api/v1/admin/users", "POST", {
            user_id: document.getElementById("umId").value.trim(),
            name: document.getElementById("umName").value.trim(),
            coaching_slug: document.getElementById("umCoach").value.trim(),
            phone: document.getElementById("umPhone").value.trim(),
            email: document.getElementById("umEmail").value.trim(),
            status: document.getElementById("umStatus").value,
            device_limit: parseInt(document.getElementById("umDevLim").value, 10) || 2,
            access_expires_at: document.getElementById("umExp").value.trim(),
            password: document.getElementById("umPass").value.trim(),
            course_ids: document.getElementById("umCourses").value.split(",").map(x => x.trim()).filter(Boolean),
            admin_remarks: document.getElementById("umRem").value.trim(),
            is_premium: document.getElementById("umPrem").checked
        });
        if (r.ok) { RajOS.closeModal(); RajOS.toast("✅ Student saved!", "success"); RajOS.refreshCurrent(); }
        else RajOS.toast(r.data?.message || "Failed", "error");
    }

    async function openUserProfile(uid) {
        const r = await RajOS.api(`/api/v1/admin/users/${encodeURIComponent(uid)}`);
        if (!r.ok) return RajOS.toast("Profile load failed", "error");
        const { user, sessions, watch_history, test_history, orders } = r.data;
        RajOS.openModal(
            `👤 Student Profile: ${user.name} (${uid})`,
            `<div class="grid grid-cols-2 gap-2 p-3 rounded-xl bg-sky-50 font-bold">
                <div>Phone: ${E()(user.phone || "--")}</div><div>Status: ${P()(user.status)}</div>
                <div>Courses: ${E()((user.course_ids || []).join(", ") || "None")}</div><div>Referral: <code>${E()(user.referral_code || "--")}</code></div>
             </div>
             <div class="flex flex-wrap gap-1.5">
                <button onclick="RajEnt.userAction('${E()(uid)}','force_logout')" class="btn-danger px-3 py-1.5 text-[11px]">🚪 Force Logout All</button>
                <button onclick="RajEnt.promptGrantCourse('${E()(uid)}')" class="btn-p px-3 py-1.5 text-[11px]">➕ Grant Course Access</button>
             </div>
             <div class="font-black">🎬 Watch History (${(watch_history || []).length}) • 📝 Tests (${(test_history || []).length}) • 💳 Orders (${(orders || []).length}) • 💻 Sessions (${(sessions || []).length})</div>
             <pre class="code-box">${E()(RajOS.fmtJson({ sessions: (sessions || []).slice(0, 5), watch: (watch_history || []).slice(0, 5), tests: (test_history || []).slice(0, 5) }))}</pre>`
        );
    }

    async function userAction(uid, action, extra = {}) {
        const r = await RajOS.api(`/api/v1/admin/users/${encodeURIComponent(uid)}/action`, "POST", { action, ...extra });
        RajOS.toast(r.data?.message || "Done", r.ok ? "success" : "error");
        RajOS.refreshCurrent();
    }

    async function promptGrantCourse(uid) {
        const cid = prompt("Course ID to grant:");
        if (!cid) return;
        await userAction(uid, "grant_course", { course_id: cid.trim() });
    }

    function openNewTicketModal() {
        RajOS.openModal(
            "🎫 Create Support Ticket",
            `<div class="grid grid-cols-2 gap-2">
                <div><label class="font-bold">User ID</label><input id="tkUid" class="inp mt-1" placeholder="usr_..."></div>
                <div><label class="font-bold">Priority</label><select id="tkPri" class="inp mt-1"><option>NORMAL</option><option>HIGH</option><option>URGENT</option><option>LOW</option></select></div>
             </div>
             <div><label class="font-bold">Subject *</label><input id="tkSub" class="inp mt-1"></div>
             <div><label class="font-bold">Message</label><textarea id="tkMsg" rows="3" class="inp mt-1"></textarea></div>`,
            `<button onclick="RajOS.closeModal()" class="btn-sec px-4 py-2 text-xs">Cancel</button>
             <button onclick="RajEnt.saveNewTicket()" class="btn-p px-4 py-2 text-xs">Create</button>`,
            "max-w-md"
        );
    }

    async function saveNewTicket() {
        const r = await RajOS.api("/api/v1/admin/support/tickets", "POST", {
            op: "upsert",
            coaching_slug: _scope() || "default",
            user_id: document.getElementById("tkUid").value.trim(),
            priority: document.getElementById("tkPri").value,
            subject: document.getElementById("tkSub").value.trim(),
            message: document.getElementById("tkMsg").value.trim()
        });
        if (r.ok) { RajOS.closeModal(); RajOS.toast("Ticket created", "success"); RajOS.refreshCurrent(); }
    }

    function openTicketReplyModal(tid) {
        const t = _c.tickets[tid] || {};
        RajOS.openModal(
            `💬 Ticket: ${t.subject || tid}`,
            `<div class="space-y-1.5 max-h-48 overflow-y-auto">
                ${(t.messages || []).map(m => `<div class="p-2 rounded-xl ${m.is_internal ? "bg-amber-50 border border-amber-200" : "bg-sky-50"}"><div class="text-[10px] font-black">${E()(m.sender)} ${m.is_internal ? "(INTERNAL)" : ""} • ${E()(m.at)}</div><div class="font-bold">${E()(m.text)}</div></div>`).join("")}
             </div>
             <div><label class="font-bold">Reply</label><textarea id="tkrMsg" rows="3" class="inp mt-1"></textarea></div>
             <div class="grid grid-cols-2 gap-2">
                <select id="tkrSt" class="inp">${["OPEN", "PENDING", "RESOLVED", "CLOSED"].map(s => `<option value="${s}" ${t.status === s ? "selected" : ""}>${s}</option>`).join("")}</select>
                <div class="switch-row"><span>Internal Note</span><input id="tkrInt" type="checkbox" class="w-4 h-4 accent-amber-600"></div>
             </div>`,
            `<button onclick="RajOS.closeModal()" class="btn-sec px-4 py-2 text-xs">Close</button>
             <button onclick="RajEnt.sendTicketReply('${E()(tid)}')" class="btn-p px-4 py-2 text-xs">Send Reply</button>`,
            "max-w-md"
        );
    }

    async function sendTicketReply(tid) {
        const r = await RajOS.api("/api/v1/admin/support/tickets", "POST", {
            op: "reply", ticket_id: tid,
            message: document.getElementById("tkrMsg").value.trim(),
            status: document.getElementById("tkrSt").value,
            is_internal: document.getElementById("tkrInt").checked
        });
        if (r.ok) { RajOS.closeModal(); RajOS.toast("Reply sent", "success"); RajOS.refreshCurrent(); }
    }

    async function saveReferralConfig() {
        const r = await RajOS.api("/api/v1/admin/growth/referrals-badges", "POST", {
            referral_config: {
                enabled: document.getElementById("grRefEn").checked,
                fraud_block_same_ip: document.getElementById("grRefFraud").checked,
                reward_points: parseInt(document.getElementById("grRefPts").value, 10) || 50,
                max_per_user: parseInt(document.getElementById("grRefMax").value, 10) || 20
            }
        });
        RajOS.toast(r.ok ? "✅ Referral rules saved" : "Failed", r.ok ? "success" : "error");
    }

    function openBadgeModal() {
        RajOS.openModal(
            "🏅 Add Achievement Badge",
            `<div class="grid grid-cols-2 gap-2">
                <div><label class="font-bold">Title</label><input id="bgTitle" class="inp mt-1" placeholder="7-Day Streak"></div>
                <div><label class="font-bold">Icon</label><input id="bgIcon" class="inp mt-1" value="🔥"></div>
                <div><label class="font-bold">Rule</label><select id="bgRule" class="inp mt-1"><option value="course_completed">Course Completed</option><option value="test_completed">Test Completed</option><option value="streak_days">Learning Streak</option></select></div>
                <div><label class="font-bold">Threshold</label><input id="bgThr" type="number" class="inp mt-1" value="1"></div>
             </div>`,
            `<button onclick="RajOS.closeModal()" class="btn-sec px-4 py-2 text-xs">Cancel</button>
             <button onclick="RajEnt.saveBadge()" class="btn-p px-4 py-2 text-xs">Save</button>`,
            "max-w-sm"
        );
    }

    async function saveBadge() {
        const r = await RajOS.api("/api/v1/admin/growth/referrals-badges", "POST", {
            badge: {
                title: document.getElementById("bgTitle").value.trim(),
                icon: document.getElementById("bgIcon").value.trim(),
                trigger_rule: document.getElementById("bgRule").value,
                threshold: parseInt(document.getElementById("bgThr").value, 10) || 1,
                enabled: true
            }
        });
        if (r.ok) { RajOS.closeModal(); RajOS.toast("🏅 Badge added", "success"); RajOS.refreshCurrent(); }
    }

    // =====================================================================
    // 3. RBAC ROLES, MULTI-ADMIN ACCOUNTS, SESSIONS & 2FA/MFA
    // =====================================================================
    RajOS.registerModule("roles_rbac", async (ws) => {
        const tab = _c.tabs.rbac;
        RajOS.setHeader(
            "Raj Master OS / Security / Roles & Admin Accounts",
            "🛡️ RBAC Permissions, Multi-Admin Accounts & 2FA/MFA",
            `<button onclick="RajEnt.openRoleModal()" class="btn-sec px-3 py-2 text-xs">+ Custom Role</button>
             <button onclick="RajEnt.openAdminAcctModal()" class="btn-p px-3.5 py-2 text-xs">+ Add Admin User</button>`
        );

        const nav = _subTabs("rbac", [["roles", "🛡️ Roles & Admins"], ["sessions", "🔑 Sessions & 2FA"]]);
        const r = await RajOS.api("/api/v1/admin/roles");
        const roles = r.data?.roles || [];
        const admins = r.data?.admins || [];
        _c.roles = {};
        roles.forEach(x => { _c.roles[x.role_id] = x; });
        _c.admins = {};
        admins.forEach(x => { _c.admins[x.username] = x; });

        if (tab === "roles") {
            ws.innerHTML = `${nav}
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                    <div class="glass rounded-2xl p-5 space-y-2.5">
                        <h3 class="font-black text-sm border-b border-sky-200 pb-2">🛡️ RBAC Roles (${roles.length})</h3>
                        ${roles.map(rl => `
                            <div class="p-3 rounded-xl bg-white border border-sky-200 flex justify-between items-center gap-2">
                                <div>
                                    <div class="font-black">${E()(rl.label)} <span class="font-mono text-[10px] text-slate-500">(${E()(rl.role_id)} • Lv ${rl.level})</span></div>
                                    <div class="text-[10px] font-bold text-slate-500">Modules: ${E()((rl.modules || []).slice(0, 5).join(", "))} • Actions: ${(rl.actions || []).length}</div>
                                </div>
                                ${rl.role_id !== "super_admin" ? `<button onclick="RajEnt.openRoleModal('${E()(rl.role_id)}')" class="btn-sec px-2.5 py-1 text-[10px]">✏️</button>` : `<span class="pill bg-indigo-100 text-indigo-800">ROOT</span>`}
                            </div>`).join("")}
                    </div>
                    <div class="glass rounded-2xl p-5 space-y-2.5">
                        <h3 class="font-black text-sm border-b border-sky-200 pb-2">👤 Admin Accounts (${admins.length})</h3>
                        ${admins.map(a => `
                            <div class="p-3 rounded-xl bg-white border border-sky-200 flex justify-between items-center gap-2">
                                <div>
                                    <div class="font-black">${E()(a.display_name || a.username)} <span class="font-mono text-[10px] text-blue-700">@${E()(a.username)}</span></div>
                                    <div class="text-[10px] font-bold text-slate-500">Role: ${E()(a.role_id)} • MFA: ${a.mfa_enabled ? "🔐 ON" : "OFF"} • Last: ${E()(a.last_login || "Never")}</div>
                                </div>
                                <div class="flex items-center gap-1.5">
                                    ${P()(a.status)}
                                    <button onclick="RajEnt.openAdminAcctModal('${E()(a.username)}')" class="btn-sec px-2.5 py-1 text-[10px]">✏️</button>
                                </div>
                            </div>`).join("")}
                    </div>
                </div>`;
            return;
        }

        const sr = await RajOS.api("/api/v1/admin/auth/sessions");
        const sess = sr.data?.sessions || [];
        ws.innerHTML = `${nav}
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                <div class="glass rounded-2xl p-5 space-y-3">
                    <h3 class="font-black text-sm border-b border-sky-200 pb-2">🔐 Admin 2FA / TOTP Setup</h3>
                    <p class="font-bold text-slate-600">Google Authenticator / Authy ke saath apne current admin account par 6-digit MFA lagayein.</p>
                    <button onclick="RajEnt.setupMfa()" class="btn-p px-4 py-2 text-xs">🔑 Generate MFA Secret &amp; Recovery Codes</button>
                    <div id="mfaSetupBox" class="space-y-2"></div>
                </div>
                <div class="glass rounded-2xl p-5 space-y-3">
                    <div class="flex justify-between items-center border-b border-sky-200 pb-2">
                        <h3 class="font-black text-sm">💻 Active Admin Sessions (${sess.length})</h3>
                        <button onclick="RajEnt.revokeAdminSess('', true)" class="btn-danger px-3 py-1 text-[10px]">🚪 Logout All Admins</button>
                    </div>
                    <div class="space-y-1.5 max-h-80 overflow-y-auto">
                        ${sess.map(s => `
                            <div class="p-2.5 rounded-xl bg-sky-50 flex justify-between items-center gap-2">
                                <div class="min-w-0">
                                    <div class="font-black">${E()(s.username)} (${E()(s.role)}) • ${E()(s.ip)}</div>
                                    <div class="text-[10px] text-slate-500 truncate">${E()(s.created_at)}</div>
                                </div>
                                ${s.revoked ? P()("REVOKED") : `<button onclick="RajEnt.revokeAdminSess('${E()(s.jti)}', false)" class="btn-danger px-2 py-1 text-[10px]">Revoke</button>`}
                            </div>`).join("")}
                    </div>
                </div>
            </div>`;
    });

    function openRoleModal(rid = "") {
        const rl = rid ? (_c.roles[rid] || {}) : {};
        RajOS.openModal(
            rid ? `✏️ Edit Role: ${rid}` : "🛡️ Create Custom RBAC Role",
            `<div class="grid grid-cols-2 gap-2">
                <div><label class="font-bold">Role ID</label><input id="rlId" class="inp mt-1 font-mono" value="${E()(rl.role_id || "")}" ${rid ? "readonly" : ""} placeholder="e.g. batch_lead"></div>
                <div><label class="font-bold">Label</label><input id="rlLbl" class="inp mt-1" value="${E()(rl.label || "")}"></div>
             </div>
             <div><label class="font-bold">Allowed Modules (Comma-separated or *)</label><input id="rlMods" class="inp mt-1 font-mono" value="${E()((rl.modules || ["global_dashboard", "cms_content"]).join(", "))}"></div>
             <div><label class="font-bold">Allowed Actions (Comma-separated or *)</label><input id="rlActs" class="inp mt-1 font-mono" value="${E()((rl.actions || ["VIEW", "CREATE", "EDIT"]).join(", "))}"></div>`,
            `<button onclick="RajOS.closeModal()" class="btn-sec px-4 py-2 text-xs">Cancel</button>
             <button onclick="RajEnt.saveRole()" class="btn-p px-4 py-2 text-xs">💾 Save Role</button>`,
            "max-w-md"
        );
    }

    async function saveRole() {
        const r = await RajOS.api("/api/v1/admin/roles", "POST", {
            role_id: document.getElementById("rlId").value.trim(),
            label: document.getElementById("rlLbl").value.trim(),
            modules: document.getElementById("rlMods").value.split(",").map(x => x.trim()).filter(Boolean),
            actions: document.getElementById("rlActs").value.split(",").map(x => x.trim().toUpperCase()).filter(Boolean)
        });
        if (r.ok) { RajOS.closeModal(); RajOS.toast("✅ Role saved", "success"); RajOS.refreshCurrent(); }
        else RajOS.toast(r.data?.message || "Failed", "error");
    }

    function openAdminAcctModal(uname = "") {
        const a = uname ? (_c.admins[uname] || {}) : {};
        const roleOpts = Object.keys(_c.roles).map(rid => `<option value="${E()(rid)}" ${a.role_id === rid ? "selected" : ""}>${E()(_c.roles[rid].label || rid)}</option>`).join("");
        RajOS.openModal(
            uname ? `✏️ Edit Admin: @${uname}` : "👤 Add Admin User",
            `<div class="grid grid-cols-2 gap-2">
                <div><label class="font-bold">Username *</label><input id="adUser" class="inp mt-1 font-mono" value="${E()(a.username || "")}" ${uname ? "readonly" : ""}></div>
                <div><label class="font-bold">Display Name</label><input id="adName" class="inp mt-1" value="${E()(a.display_name || "")}"></div>
                <div><label class="font-bold">Role</label><select id="adRole" class="inp mt-1">${roleOpts}</select></div>
                <div><label class="font-bold">Status</label><select id="adStat" class="inp mt-1"><option value="ACTIVE" ${a.status !== "FROZEN" ? "selected" : ""}>ACTIVE</option><option value="FROZEN" ${a.status === "FROZEN" ? "selected" : ""}>FROZEN</option></select></div>
                <div class="col-span-2"><label class="font-bold">Password (Blank = Keep Existing)</label><input id="adPass" type="password" class="inp mt-1"></div>
             </div>`,
            `<button onclick="RajOS.closeModal()" class="btn-sec px-4 py-2 text-xs">Cancel</button>
             <button onclick="RajEnt.saveAdminAcct()" class="btn-p px-4 py-2 text-xs">💾 Save Admin</button>`,
            "max-w-md"
        );
    }

    async function saveAdminAcct() {
        const r = await RajOS.api("/api/v1/admin/admins", "POST", {
            username: document.getElementById("adUser").value.trim(),
            display_name: document.getElementById("adName").value.trim(),
            role_id: document.getElementById("adRole").value,
            status: document.getElementById("adStat").value,
            password: document.getElementById("adPass").value.trim()
        });
        if (r.ok) { RajOS.closeModal(); RajOS.toast("✅ Admin saved", "success"); RajOS.refreshCurrent(); }
        else RajOS.toast(r.data?.message || "Failed", "error");
    }

    async function setupMfa() {
        const r = await RajOS.api("/api/v1/admin/auth/mfa/setup", "POST", {});
        if (!r.ok) return RajOS.toast("MFA setup failed", "error");
        const box = document.getElementById("mfaSetupBox");
        if (box) {
            box.innerHTML = `
                <div class="p-3 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
                    <div><b>Secret Key:</b> <code class="font-mono text-blue-700">${E()(r.data.secret)}</code></div>
                    <div class="text-[10px]"><b>Recovery Codes:</b> ${E()((r.data.recovery_codes || []).join(" | "))}</div>
                    <div class="flex gap-2">
                        <input id="mfaVerifyInp" class="inp font-mono" maxlength="6" placeholder="Enter 6-digit app code">
                        <button onclick="RajEnt.enableMfa()" class="btn-p px-4 py-1.5 text-xs shrink-0">Verify &amp; Enable</button>
                    </div>
                </div>`;
        }
    }

    async function enableMfa() {
        const r = await RajOS.api("/api/v1/admin/auth/mfa/enable", "POST", { code: document.getElementById("mfaVerifyInp").value.trim() });
        RajOS.toast(r.data?.message || "Done", r.ok ? "success" : "error");
    }

    async function revokeAdminSess(jti, all) {
        const r = await RajOS.api("/api/v1/admin/auth/sessions/revoke", "POST", all ? { revoke_all: true } : { jti });
        RajOS.toast(r.data?.message || "Revoked", r.ok ? "info" : "error");
        RajOS.refreshCurrent();
    }

    // =====================================================================
    // 4. WEBSITE UI, PAGES, BANNERS, POPUPS, FAQS, SEO & PWA BUILDER
    // =====================================================================
    RajOS.registerModule("ui_page_builder", async (ws) => {
        const tab = _c.tabs.ui;
        RajOS.setHeader(
            `Raj Master OS / Frontend / UI, Pages & SEO${_scope() ? ` (${_scope()})` : ""}`,
            "🎨 Website UI, Page Builder, Banners, FAQs, PWA & SEO",
            `<button onclick="RajEnt.openPageModal()" class="btn-p px-3.5 py-2 text-xs">+ New Page</button>
             <button onclick="RajEnt.openCompModal('banner')" class="btn-sec px-3 py-2 text-xs">+ Banner / FAQ</button>`
        );

        const nav = _subTabs("ui", [
            ["global", "🎨 Global Theme, Player & PWA"],
            ["pages", "📄 Pages & SEO"],
            ["components", "🖼️ Banners, Popups & FAQs"]
        ]);

        if (tab === "global") {
            const sr = await RajOS.api("/api/v1/admin/settings");
            const ui = sr.data?.settings?.ui_global || {};
            const pwa = sr.data?.settings?.pwa_offline || {};
            const pl = sr.data?.settings?.player_pdf_global || {};
            const cols = ui.colors || {};

            ws.innerHTML = `${nav}
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                    <div class="glass rounded-2xl p-5 space-y-3">
                        <div class="flex justify-between items-center border-b border-sky-200 pb-2">
                            <h3 class="font-black text-sm">🎨 Global Branding, Colors &amp; CSS</h3>
                            <button onclick="RajEnt.saveGlobalUiPwa()" class="btn-p px-4 py-1.5 text-xs">💾 Save All</button>
                        </div>
                        <div class="grid grid-cols-2 gap-2">
                            <div><label class="font-bold">Site Title</label><input id="uiTitle" class="inp mt-1" value="${E()(ui.site_title || "")}"></div>
                            <div><label class="font-bold">Default Theme</label><select id="uiTheme" class="inp mt-1">${["sky_light", "dark_pro", "auto"].map(t => `<option value="${t}" ${ui.theme_default === t ? "selected" : ""}>${t}</option>`).join("")}</select></div>
                            <div><label class="font-bold">Primary Color</label><input id="uiPriCol" class="inp mt-1 font-mono" value="${E()(cols.primary || "#0284c7")}"></div>
                            <div><label class="font-bold">Secondary Color</label><input id="uiSecCol" class="inp mt-1 font-mono" value="${E()(cols.secondary || "#2563eb")}"></div>
                            <div class="col-span-2"><label class="font-bold">Header Logo URL</label><input id="uiLogo" class="inp mt-1" value="${E()(ui.header_logo_url || "")}"></div>
                            <div class="col-span-2"><label class="font-bold">Favicon URL</label><input id="uiFav" class="inp mt-1" value="${E()(ui.favicon_url || "")}"></div>
                            <div class="col-span-2"><label class="font-bold">Global Custom CSS</label><textarea id="uiCss" rows="3" class="inp mt-1 font-mono">${E()(ui.custom_css || "")}</textarea></div>
                        </div>
                    </div>

                    <div class="glass rounded-2xl p-5 space-y-3">
                        <h3 class="font-black text-sm border-b border-sky-200 pb-2">🎬 Borderless Player, PDF &amp; PWA Offline</h3>
                        <div class="grid grid-cols-2 gap-2">
                            <div class="switch-row"><span>Borderless Player</span><input id="plBPlay" type="checkbox" class="w-4 h-4 accent-blue-600" ${pl.borderless_player !== false ? "checked" : ""}></div>
                            <div class="switch-row"><span>Borderless PDF (✖ Only)</span><input id="plBPdf" type="checkbox" class="w-4 h-4 accent-blue-600" ${pl.borderless_pdf !== false ? "checked" : ""}></div>
                            <div class="switch-row"><span>Stream-Only (No TG)</span><input id="plNoTg" type="checkbox" class="w-4 h-4 accent-blue-600" ${pl.stream_only_no_tg !== false ? "checked" : ""}></div>
                            <div class="switch-row"><span>Error 153 Fix Strict</span><input id="plE153" type="checkbox" class="w-4 h-4 accent-blue-600" ${pl.error_153_strict_referrer !== false ? "checked" : ""}></div>
                            <div class="switch-row"><span>📲 PWA Installable</span><input id="pwaEn" type="checkbox" class="w-4 h-4 accent-blue-600" ${pwa.pwa_enabled !== false ? "checked" : ""}></div>
                            <div class="switch-row"><span>📡 Offline Mode</span><input id="pwaOff" type="checkbox" class="w-4 h-4 accent-blue-600" ${pwa.offline_mode_enabled !== false ? "checked" : ""}></div>
                        </div>
                        <div class="grid grid-cols-2 gap-2">
                            <div><label class="font-bold">Overlay Auto-Hide (ms)</label><input id="plHide" type="number" class="inp mt-1" value="${E()(pl.transparent_auto_hide_ms ?? 3000)}"></div>
                            <div><label class="font-bold">PWA App Name</label><input id="pwaName" class="inp mt-1" value="${E()(pwa.app_name || "Raj Study Pro")}"></div>
                            <div class="col-span-2"><label class="font-bold">Offline Fallback Message</label><input id="pwaMsg" class="inp mt-1" value="${E()(pwa.offline_message || "")}"></div>
                        </div>
                        <div class="p-2.5 rounded-xl bg-sky-50 font-mono text-[10px]">
                            Sitemap XML: <a href="${E()(RajOS.state.apiBase)}/api/v1/public/sitemap.xml" target="_blank" class="text-blue-700 underline">Open Auto Sitemap ↗</a> •
                            PWA Manifest: <a href="${E()(RajOS.state.apiBase)}/api/v1/public/manifest.json" target="_blank" class="text-blue-700 underline">manifest.json ↗</a>
                        </div>
                    </div>
                </div>`;
            return;
        }

        const pr = await RajOS.api(`/api/v1/admin/ui/pages${_qsScope()}`);
        const d = pr.data || {};
        _c.pages = {};
        (d.pages || []).forEach(p => { _c.pages[p.page_id] = p; });

        if (tab === "pages") {
            ws.innerHTML = `${nav}
                <div class="glass rounded-2xl p-5 space-y-3 text-xs">
                    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        ${(d.pages || []).map(p => `
                            <div class="p-4 rounded-2xl bg-white border border-sky-200 space-y-2">
                                <div class="flex justify-between items-center"><span class="font-black">${E()(p.title)}</span>${P()(p.published ? "ACTIVE" : "DISABLED")}</div>
                                <div class="font-mono text-[10px] text-slate-500">/${E()(p.slug)} • Type: ${E()(p.page_type)} • ${E()(p.coaching_slug)}</div>
                                <div class="text-[10px] text-slate-600 truncate">SEO: ${E()(p.seo?.meta_description || "Not set")}</div>
                                <div class="flex gap-1.5">
                                    <button onclick="RajEnt.openPageModal('${E()(p.page_id)}')" class="btn-p flex-1 py-1 text-[11px]">✏️ Edit</button>
                                    <button onclick="RajEnt.deletePage('${E()(p.page_id)}')" class="btn-danger px-2.5 py-1 text-[11px]">🗑</button>
                                </div>
                            </div>`).join("") || `<div class="col-span-full text-center text-slate-500 font-bold py-6">No custom pages yet (About, Contact, Terms, Privacy, Refund, Home...).</div>`}
                    </div>
                </div>`;
            return;
        }

        ws.innerHTML = `${nav}
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
                ${[["banner", "🖼️ Banners", d.banners || []], ["popup", "🪟 Popups", d.popups || []], ["faq", "❓ FAQs", d.faqs || []]].map(([type, title, items]) => `
                    <div class="glass rounded-2xl p-4 space-y-2.5">
                        <div class="flex justify-between items-center border-b border-sky-200 pb-2">
                            <h3 class="font-black text-sm">${title} (${items.length})</h3>
                            <button onclick="RajEnt.openCompModal('${type}')" class="btn-sec px-2.5 py-1 text-[10px]">+ Add</button>
                        </div>
                        <div class="space-y-2">
                            ${items.map(it => {
                                const id = it[`${type}_id`] || it.id || "";
                                return `<div class="p-2.5 rounded-xl bg-white border border-sky-100 flex justify-between items-center gap-2">
                                    <div class="min-w-0"><div class="font-black truncate">${E()(it.title || it.question || id)}</div><div class="text-[10px] text-slate-500 truncate">${E()(it.subtitle || it.answer || it.target_url || "")}</div></div>
                                    <button onclick="RajEnt.deleteComp('${type}','${E()(id)}')" class="btn-danger px-2 py-1 text-[10px]">🗑</button>
                                </div>`;
                            }).join("") || `<div class="text-slate-500 font-bold">Empty</div>`}
                        </div>
                    </div>`).join("")}
            </div>`;
    });

    async function saveGlobalUiPwa() {
        const r = await RajOS.api("/api/v1/admin/settings", "POST", {
            ui_global: {
                site_title: document.getElementById("uiTitle").value.trim(),
                theme_default: document.getElementById("uiTheme").value,
                header_logo_url: document.getElementById("uiLogo").value.trim(),
                favicon_url: document.getElementById("uiFav").value.trim(),
                custom_css: document.getElementById("uiCss").value,
                colors: { primary: document.getElementById("uiPriCol").value.trim(), secondary: document.getElementById("uiSecCol").value.trim() }
            },
            player_pdf_global: {
                borderless_player: document.getElementById("plBPlay").checked,
                borderless_pdf: document.getElementById("plBPdf").checked,
                stream_only_no_tg: document.getElementById("plNoTg").checked,
                error_153_strict_referrer: document.getElementById("plE153").checked,
                transparent_auto_hide_ms: parseInt(document.getElementById("plHide").value, 10) || 3000
            },
            pwa_offline: {
                pwa_enabled: document.getElementById("pwaEn").checked,
                offline_mode_enabled: document.getElementById("pwaOff").checked,
                app_name: document.getElementById("pwaName").value.trim(),
                offline_message: document.getElementById("pwaMsg").value.trim()
            }
        });
        RajOS.toast(r.ok ? "✅ UI, Player & PWA Saved!" : "Failed", r.ok ? "success" : "error");
    }

    function openPageModal(pid = "") {
        const p = pid ? (_c.pages[pid] || {}) : {};
        RajOS.openModal(
            pid ? `✏️ Edit Page: ${p.slug}` : "📄 Create Page + SEO",
            `<input id="pgId" type="hidden" value="${E()(p.page_id || "")}">
             <div class="grid grid-cols-2 gap-2">
                <div><label class="font-bold">Page Title *</label><input id="pgTitle" class="inp mt-1" value="${E()(p.title || "")}"></div>
                <div><label class="font-bold">Slug *</label><input id="pgSlug" class="inp mt-1 font-mono" value="${E()(p.slug || "")}" placeholder="about / terms / privacy"></div>
                <div><label class="font-bold">Page Type</label><select id="pgType" class="inp mt-1">${["custom", "home", "about", "contact", "terms", "privacy", "refund", "maintenance", "404"].map(t => `<option value="${t}" ${p.page_type === t ? "selected" : ""}>${t}</option>`).join("")}</select></div>
                <div><label class="font-bold">SEO Robots</label><input id="pgRob" class="inp mt-1 font-mono" value="${E()(p.seo?.robots || "index,follow")}"></div>
                <div class="col-span-2"><label class="font-bold">SEO Meta Description</label><input id="pgDesc" class="inp mt-1" value="${E()(p.seo?.meta_description || "")}"></div>
                <div class="col-span-2"><label class="font-bold">Page Content (HTML / Text)</label><textarea id="pgHtml" rows="5" class="inp mt-1 font-mono">${E()(p.html_content || "")}</textarea></div>
             </div>
             <div class="switch-row"><span>Published</span><input id="pgPub" type="checkbox" class="w-4 h-4 accent-blue-600" ${p.published !== false ? "checked" : ""}></div>`,
            `<button onclick="RajOS.closeModal()" class="btn-sec px-4 py-2 text-xs">Cancel</button>
             <button onclick="RajEnt.savePage()" class="btn-p px-4 py-2 text-xs">💾 Save Page</button>`
        );
    }

    async function savePage() {
        const r = await RajOS.api("/api/v1/admin/ui/pages", "POST", {
            page_id: document.getElementById("pgId").value.trim(),
            coaching_slug: _scope() || "global",
            title: document.getElementById("pgTitle").value.trim(),
            slug: document.getElementById("pgSlug").value.trim(),
            page_type: document.getElementById("pgType").value,
            html_content: document.getElementById("pgHtml").value,
            published: document.getElementById("pgPub").checked,
            seo: { meta_description: document.getElementById("pgDesc").value.trim(), robots: document.getElementById("pgRob").value.trim() }
        });
        if (r.ok) { RajOS.closeModal(); RajOS.toast("✅ Page saved", "success"); RajOS.refreshCurrent(); }
    }

    async function deletePage(pid) {
        const r = await RajOS.api(`/api/v1/admin/ui/pages/${encodeURIComponent(pid)}`, "DELETE");
        if (r.ok) { RajOS.toast("🗑 Page deleted", "info"); RajOS.refreshCurrent(); }
    }

    function openCompModal(compType) {
        const isFaq = compType === "faq";
        RajOS.openModal(
            `+ Add ${compType.toUpperCase()}`,
            `<input id="cpType" type="hidden" value="${E()(compType)}">
             <div><label class="font-bold">${isFaq ? "Question *" : "Title *"}</label><input id="cpTitle" class="inp mt-1"></div>
             <div><label class="font-bold">${isFaq ? "Answer *" : "Subtitle / Body"}</label><textarea id="cpBody" rows="3" class="inp mt-1"></textarea></div>
             ${!isFaq ? `<div><label class="font-bold">Image URL</label><input id="cpImg" class="inp mt-1"></div>
             <div><label class="font-bold">Target URL</label><input id="cpUrl" class="inp mt-1"></div>` : ""}`,
            `<button onclick="RajOS.closeModal()" class="btn-sec px-4 py-2 text-xs">Cancel</button>
             <button onclick="RajEnt.saveComp()" class="btn-p px-4 py-2 text-xs">💾 Save</button>`,
            "max-w-md"
        );
    }

    async function saveComp() {
        const comp = document.getElementById("cpType").value;
        const payload = { component: comp, coaching_slug: _scope() || "global", enabled: true };
        if (comp === "faq") {
            payload.question = document.getElementById("cpTitle").value.trim();
            payload.answer = document.getElementById("cpBody").value.trim();
        } else {
            payload.title = document.getElementById("cpTitle").value.trim();
            payload.subtitle = document.getElementById("cpBody").value.trim();
            payload.image_url = document.getElementById("cpImg")?.value.trim() || "";
            payload.target_url = document.getElementById("cpUrl")?.value.trim() || "";
        }
        const r = await RajOS.api("/api/v1/admin/ui/components", "POST", payload);
        if (r.ok) { RajOS.closeModal(); RajOS.toast("✅ Saved", "success"); RajOS.refreshCurrent(); }
    }

    async function deleteComp(comp, id) {
        const r = await RajOS.api("/api/v1/admin/ui/components", "DELETE", { component: comp, id });
        if (r.ok) { RajOS.toast("🗑 Deleted", "info"); RajOS.refreshCurrent(); }
    }

    // =====================================================================
    // 5. ANDROID APK RELEASES, FEATURE FLAGS & DEEP LINKS
    // =====================================================================
    RajOS.registerModule("android_apk", async (ws) => {
        const tab = _c.tabs.apk;
        RajOS.setHeader(
            "Raj Master OS / Frontend / Android APK & Feature Flags",
            "🤖 Android APK Releases, Feature Flags & Deep Links",
            `<button onclick="RajEnt.openApkModal()" class="btn-p px-3.5 py-2 text-xs">+ Publish APK</button>
             <button onclick="RajEnt.openFlagModal()" class="btn-sec px-3 py-2 text-xs">+ Feature Flag</button>
             <button onclick="RajEnt.openDeepLinkModal()" class="btn-sec px-3 py-2 text-xs">+ Deep Link</button>`
        );

        const r = await RajOS.api("/api/v1/admin/apps/releases");
        const rels = r.data?.releases || [];
        const flags = r.data?.feature_flags || [];
        const links = r.data?.deep_links || [];
        _c.releases = {};
        rels.forEach(x => { _c.releases[x.release_id] = x; });
        _c.flags = {};
        flags.forEach(x => { _c.flags[x.flag_id] = x; });

        const nav = _subTabs("apk", [
            ["releases", `🤖 APK Releases (${rels.length})`],
            ["flags", `🚩 Feature Flags (${flags.length})`],
            ["deeplinks", `🔗 Deep Links (${links.length})`]
        ]);

        if (tab === "releases") {
            ws.innerHTML = `${nav}
                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                    ${rels.map(rel => `
                        <div class="glass rounded-2xl p-4 space-y-2">
                            <div class="flex justify-between items-center"><span class="font-black">v${E()(rel.version_name)} (code ${rel.version_code})</span>${P()(rel.is_active ? "ACTIVE" : "INACTIVE")}</div>
                            <div class="font-mono text-[10px] text-slate-500">${E()(rel.coaching_slug)} • ${E()(rel.channel.toUpperCase())} • ${E()(rel.package_name)}</div>
                            <div class="text-[11px] font-bold">Force: ${rel.force_update ? "YES" : "NO"} • VPN Block: ${rel.vpn_block_enabled ? "ON" : "OFF"} • Screen Block: ${rel.screenshot_block_enabled ? "ON" : "OFF"}</div>
                            <div class="flex gap-1.5 pt-1">
                                ${!rel.is_active ? `<button onclick="RajEnt.rollbackApk('${E()(rel.release_id)}')" class="btn-p flex-1 py-1 text-[11px]">↩️ Rollback To This</button>` : `<span class="flex-1 text-center py-1 rounded-xl bg-emerald-50 text-emerald-800 font-black text-[10px]">LIVE RELEASE</span>`}
                                <button onclick="RajEnt.openApkModal('${E()(rel.release_id)}')" class="btn-sec px-2.5 py-1 text-[11px]">✏️</button>
                            </div>
                        </div>`).join("") || `<div class="col-span-full glass rounded-2xl p-6 text-center font-bold text-slate-500">No APK releases yet.</div>`}
                </div>`;
            return;
        }

        if (tab === "flags") {
            ws.innerHTML = `${nav}
                <div class="glass rounded-2xl p-5 space-y-2.5 text-xs">
                    ${flags.map(f => `
                        <div class="p-3 rounded-xl bg-white border border-sky-200 flex flex-wrap justify-between items-center gap-2">
                            <div>
                                <div class="font-black font-mono">${E()(f.flag_id)} <span class="font-sans text-slate-600 font-bold">— ${E()(f.label)}</span></div>
                                <div class="text-[10px] font-bold text-slate-500">Stage: ${E()(f.rollout_stage)} (${f.rollout_pct}%) • Depends: ${E()((f.depends_on || []).join(", ") || "None")}</div>
                            </div>
                            <div class="flex items-center gap-1.5">
                                ${P()(f.enabled ? "ACTIVE" : "DISABLED")}
                                <button onclick="RajEnt.openFlagModal('${E()(f.flag_id)}')" class="btn-sec px-2.5 py-1 text-[10px]">✏️</button>
                                <button onclick="RajEnt.deleteFlag('${E()(f.flag_id)}')" class="btn-danger px-2 py-1 text-[10px]">🗑</button>
                            </div>
                        </div>`).join("") || `<div class="text-center text-slate-500 font-bold py-6">No feature flags created yet.</div>`}
                </div>`;
            return;
        }

        ws.innerHTML = `${nav}
            <div class="glass rounded-2xl p-5 space-y-2.5 text-xs">
                ${links.map(dl => `
                    <div class="p-3 rounded-xl bg-white border border-sky-200 flex justify-between items-center gap-2">
                        <div><span class="font-mono font-black text-blue-700">?dl=${E()(dl.code)}</span> → ${E()(dl.coaching_slug)} / ${E()(dl.target_type)} (Hits: ${dl.hits || 0})</div>
                        <button onclick="RajEnt.deleteDeepLink('${E()(dl.code)}')" class="btn-danger px-2 py-1 text-[10px]">🗑</button>
                    </div>`).join("") || `<div class="text-center text-slate-500 font-bold py-6">No deep links yet.</div>`}
            </div>`;
    });

    function openApkModal(rid = "") {
        const rel = rid ? (_c.releases[rid] || {}) : {};
        RajOS.openModal(
            rid ? `✏️ Edit APK Release` : "🤖 Publish New Android APK Release",
            `<input id="apId" type="hidden" value="${E()(rel.release_id || "")}">
             <div class="grid grid-cols-2 gap-2">
                <div><label class="font-bold">Coaching Scope</label><input id="apSlug" class="inp mt-1" value="${E()(rel.coaching_slug || _scope() || "global")}"></div>
                <div><label class="font-bold">Channel</label><select id="apCh" class="inp mt-1"><option value="stable" ${rel.channel !== "beta" ? "selected" : ""}>STABLE</option><option value="beta" ${rel.channel === "beta" ? "selected" : ""}>BETA</option></select></div>
                <div><label class="font-bold">Version Code</label><input id="apVc" type="number" class="inp mt-1" value="${E()(rel.version_code ?? 1)}"></div>
                <div><label class="font-bold">Version Name</label><input id="apVn" class="inp mt-1" value="${E()(rel.version_name || "1.0.0")}"></div>
                <div><label class="font-bold">Min Supported Code</label><input id="apMin" type="number" class="inp mt-1" value="${E()(rel.min_supported_version_code ?? 1)}"></div>
                <div><label class="font-bold">Package Name</label><input id="apPkg" class="inp mt-1 font-mono" value="${E()(rel.package_name || "com.raj.studypro")}"></div>
                <div class="col-span-2"><label class="font-bold">APK Download URL</label><input id="apUrl" class="inp mt-1 font-mono" value="${E()(rel.apk_url || "")}"></div>
                <div class="col-span-2"><label class="font-bold">SHA-256 Checksum</label><input id="apSha" class="inp mt-1 font-mono" value="${E()(rel.checksum_sha256 || "")}"></div>
                <div class="col-span-2"><label class="font-bold">Release Notes</label><input id="apNotes" class="inp mt-1" value="${E()(rel.release_notes || "")}"></div>
             </div>
             <div class="grid grid-cols-2 gap-2">
                <div class="switch-row"><span>Force Update</span><input id="apForce" type="checkbox" class="w-4 h-4 accent-rose-600" ${rel.force_update ? "checked" : ""}></div>
                <div class="switch-row"><span>🛡️ VPN Block</span><input id="apVpn" type="checkbox" class="w-4 h-4 accent-blue-600" ${rel.vpn_block_enabled !== false ? "checked" : ""}></div>
                <div class="switch-row"><span>📵 Screenshot Block</span><input id="apShot" type="checkbox" class="w-4 h-4 accent-blue-600" ${rel.screenshot_block_enabled !== false ? "checked" : ""}></div>
                <div class="switch-row"><span>Set Active Live</span><input id="apAct" type="checkbox" class="w-4 h-4 accent-emerald-600" ${rel.is_active !== false ? "checked" : ""}></div>
             </div>`,
            `<button onclick="RajOS.closeModal()" class="btn-sec px-4 py-2 text-xs">Cancel</button>
             <button onclick="RajEnt.saveApk()" class="btn-p px-5 py-2 text-xs">🚀 Publish</button>`
        );
    }

    async function saveApk() {
        const r = await RajOS.api("/api/v1/admin/apps/releases", "POST", {
            release_id: document.getElementById("apId").value.trim(),
            coaching_slug: document.getElementById("apSlug").value.trim(),
            channel: document.getElementById("apCh").value,
            version_code: parseInt(document.getElementById("apVc").value, 10) || 1,
            version_name: document.getElementById("apVn").value.trim(),
            min_supported_version_code: parseInt(document.getElementById("apMin").value, 10) || 1,
            package_name: document.getElementById("apPkg").value.trim(),
            apk_url: document.getElementById("apUrl").value.trim(),
            checksum_sha256: document.getElementById("apSha").value.trim(),
            release_notes: document.getElementById("apNotes").value.trim(),
            force_update: document.getElementById("apForce").checked,
            vpn_block_enabled: document.getElementById("apVpn").checked,
            screenshot_block_enabled: document.getElementById("apShot").checked,
            is_active: document.getElementById("apAct").checked
        });
        if (r.ok) { RajOS.closeModal(); RajOS.toast("✅ APK Release saved!", "success"); RajOS.refreshCurrent(); }
    }

    async function rollbackApk(rid) {
        const r = await RajOS.api("/api/v1/admin/apps/releases", "POST", { op: "rollback", release_id: rid });
        RajOS.toast(r.data?.message || "Rolled back", r.ok ? "success" : "error");
        RajOS.refreshCurrent();
    }

    function openFlagModal(fid = "") {
        const f = fid ? (_c.flags[fid] || {}) : {};
        RajOS.openModal(
            fid ? `🚩 Edit Flag: ${fid}` : "🚩 Create Feature Flag",
            `<div class="grid grid-cols-2 gap-2">
                <div><label class="font-bold">Flag ID *</label><input id="ffId" class="inp mt-1 font-mono" value="${E()(f.flag_id || "")}" placeholder="NEW_PLAYER_V2" ${fid ? "readonly" : ""}></div>
                <div><label class="font-bold">Label</label><input id="ffLbl" class="inp mt-1" value="${E()(f.label || "")}"></div>
                <div><label class="font-bold">Rollout Stage</label><select id="ffStage" class="inp mt-1">${["full", "percentage", "coaching", "beta", "internal"].map(s => `<option value="${s}" ${(f.rollout_stage || "full") === s ? "selected" : ""}>${s.toUpperCase()}</option>`).join("")}</select></div>
                <div><label class="font-bold">Rollout % (0-100)</label><input id="ffPct" type="number" class="inp mt-1" value="${E()(f.rollout_pct ?? 100)}"></div>
                <div class="col-span-2"><label class="font-bold">Depends On Flags (Comma-separated)</label><input id="ffDep" class="inp mt-1 font-mono" value="${E()((f.depends_on || []).join(", "))}"></div>
             </div>
             <div class="switch-row"><span>Enabled</span><input id="ffEn" type="checkbox" class="w-4 h-4 accent-blue-600" ${f.enabled !== false ? "checked" : ""}></div>`,
            `<button onclick="RajOS.closeModal()" class="btn-sec px-4 py-2 text-xs">Cancel</button>
             <button onclick="RajEnt.saveFlag()" class="btn-p px-4 py-2 text-xs">💾 Save Flag</button>`,
            "max-w-md"
        );
    }

    async function saveFlag() {
        const r = await RajOS.api("/api/v1/admin/apps/feature-flags", "POST", {
            flag_id: document.getElementById("ffId").value.trim(),
            label: document.getElementById("ffLbl").value.trim(),
            rollout_stage: document.getElementById("ffStage").value,
            rollout_pct: parseInt(document.getElementById("ffPct").value, 10) || 100,
            depends_on: document.getElementById("ffDep").value.split(",").map(x => x.trim()).filter(Boolean),
            enabled: document.getElementById("ffEn").checked
        });
        if (r.ok) {
            RajOS.closeModal();
            RajOS.toast("✅ Feature flag saved!", "success");
            if (r.data?.dependency_warnings?.length) RajOS.toast(`⚠️ ${r.data.dependency_warnings[0]}`, "warning");
            RajOS.refreshCurrent();
        }
    }

    async function deleteFlag(fid) {
        const r = await RajOS.api("/api/v1/admin/apps/feature-flags", "DELETE", { flag_id: fid });
        if (r.ok) { RajOS.toast("🗑 Flag deleted", "info"); RajOS.refreshCurrent(); }
    }

    function openDeepLinkModal() {
        RajOS.openModal(
            "🔗 Create Deep Link",
            `<div class="grid grid-cols-2 gap-2">
                <div><label class="font-bold">Short Code</label><input id="dlCode" class="inp mt-1 font-mono" placeholder="math-lec-1"></div>
                <div><label class="font-bold">Target Type</label><select id="dlType" class="inp mt-1"><option value="lecture">Lecture</option><option value="course">Course</option><option value="exam">CBT Exam</option><option value="page">Page</option></select></div>
                <div><label class="font-bold">Course ID</label><input id="dlCid" class="inp mt-1 font-mono"></div>
                <div><label class="font-bold">Lecture / Exam ID</label><input id="dlLid" class="inp mt-1 font-mono"></div>
             </div>`,
            `<button onclick="RajOS.closeModal()" class="btn-sec px-4 py-2 text-xs">Cancel</button>
             <button onclick="RajEnt.saveDeepLink()" class="btn-p px-4 py-2 text-xs">💾 Create</button>`,
            "max-w-md"
        );
    }

    async function saveDeepLink() {
        const type = document.getElementById("dlType").value;
        const targetId = document.getElementById("dlLid").value.trim();
        const r = await RajOS.api("/api/v1/admin/apps/deep-links", "POST", {
            code: document.getElementById("dlCode").value.trim(),
            coaching_slug: _scope() || "global",
            target_type: type,
            course_id: document.getElementById("dlCid").value.trim(),
            lecture_id: type === "lecture" ? targetId : "",
            exam_id: type === "exam" ? targetId : ""
        });
        if (r.ok) { RajOS.closeModal(); RajOS.toast("✅ Deep link created", "success"); RajOS.refreshCurrent(); }
    }

    async function deleteDeepLink(code) {
        const r = await RajOS.api("/api/v1/admin/apps/deep-links", "DELETE", { code });
        if (r.ok) { RajOS.toast("🗑 Deleted", "info"); RajOS.refreshCurrent(); }
    }

    // =====================================================================
    // 6. PAYMENTS, PLANS, COUPONS & ORDERS
    // =====================================================================
    RajOS.registerModule("payments_plans", async (ws) => {
        const tab = _c.tabs.pay;
        RajOS.setHeader(
            "Raj Master OS / Business / Payments & Plans",
            "💳 Subscription Plans, Coupons, Orders & Refunds",
            `<button onclick="RajEnt.openPlanModal()" class="btn-sec px-3 py-2 text-xs">+ Plan</button>
             <button onclick="RajEnt.openCouponModal()" class="btn-sec px-3 py-2 text-xs">+ Coupon</button>
             <button onclick="RajEnt.openOrderModal()" class="btn-p px-3.5 py-2 text-xs">+ Manual Order</button>`
        );

        const nav = _subTabs("pay", [["orders", "🧾 Orders & Invoices"], ["plans", "📦 Plans & Coupons"]]);

        if (tab === "orders") {
            const r = await RajOS.api("/api/v1/admin/payments/orders");
            const orders = r.data?.orders || [];
            ws.innerHTML = `${nav}
                <div class="glass rounded-2xl p-5 space-y-2.5 text-xs">
                    ${orders.map(o => `
                        <div class="p-3.5 rounded-xl bg-white border border-sky-200 flex flex-wrap justify-between items-center gap-2">
                            <div>
                                <div class="font-black">${E()(o.invoice_no)} • ₹${o.amount_inr || 0} <span class="font-mono text-[10px] text-slate-500">(${E()(o.order_id)})</span></div>
                                <div class="text-[10px] font-bold text-slate-500">User: ${E()(o.user_id)} • TXN: ${E()(o.transaction_id)} • ${E()(o.created_at)}</div>
                            </div>
                            <div class="flex items-center gap-1.5">
                                ${P()(o.payment_status)}
                                ${o.payment_status === "PENDING" ? `<button onclick="RajEnt.orderOp('${E()(o.order_id)}','approve')" class="btn-p px-2.5 py-1 text-[10px]">✅ Approve</button>` : ""}
                                ${o.payment_status === "SUCCESS" ? `<button onclick="RajEnt.orderOp('${E()(o.order_id)}','refund')" class="btn-danger px-2.5 py-1 text-[10px]">↩️ Refund</button>` : ""}
                            </div>
                        </div>`).join("") || `<div class="text-center text-slate-500 font-bold py-6">No orders yet.</div>`}
                </div>`;
            return;
        }

        const pr = await RajOS.api("/api/v1/admin/payments/plans");
        const plans = pr.data?.plans || [];
        const coupons = pr.data?.coupons || [];
        ws.innerHTML = `${nav}
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                <div class="glass rounded-2xl p-5 space-y-2.5">
                    <h3 class="font-black text-sm border-b border-sky-200 pb-2">📦 Subscription Plans (${plans.length})</h3>
                    ${plans.map(pl => `<div class="p-3 rounded-xl bg-white border border-sky-200 flex justify-between items-center font-bold"><span>${E()(pl.name)} — ₹${pl.price_inr} (${pl.duration_days}d)</span>${P()(pl.active ? "ACTIVE" : "DISABLED")}</div>`).join("") || `<div class="text-slate-500 font-bold">No plans yet.</div>`}
                </div>
                <div class="glass rounded-2xl p-5 space-y-2.5">
                    <h3 class="font-black text-sm border-b border-sky-200 pb-2">🎟️ Coupons (${coupons.length})</h3>
                    ${coupons.map(cp => `<div class="p-3 rounded-xl bg-white border border-sky-200 flex justify-between items-center font-bold"><span class="font-mono">${E()(cp.code)} (${cp.discount_value}${cp.discount_type === "percent" ? "%" : "₹"} OFF • Exp: ${E()(cp.expires_at || "None")})</span>${P()(cp.active ? "ACTIVE" : "DISABLED")}</div>`).join("") || `<div class="text-slate-500 font-bold">No coupons yet.</div>`}
                </div>
            </div>`;
    });

    function openPlanModal() {
        RajOS.openModal("📦 Create Subscription Plan",
            `<div class="grid grid-cols-2 gap-2">
                <div class="col-span-2"><label class="font-bold">Plan Name</label><input id="plName" class="inp mt-1" placeholder="All Batches 1 Year Pass"></div>
                <div><label class="font-bold">Price (INR)</label><input id="plPrice" type="number" class="inp mt-1" value="499"></div>
                <div><label class="font-bold">Duration (Days)</label><input id="plDays" type="number" class="inp mt-1" value="365"></div>
             </div>`,
            `<button onclick="RajOS.closeModal()" class="btn-sec px-4 py-2 text-xs">Cancel</button>
             <button onclick="RajEnt.savePlan()" class="btn-p px-4 py-2 text-xs">Save</button>`, "max-w-sm");
    }
    async function savePlan() {
        const r = await RajOS.api("/api/v1/admin/payments/plans", "POST", {
            coaching_slug: _scope() || "all", name: document.getElementById("plName").value.trim(),
            price_inr: parseFloat(document.getElementById("plPrice").value) || 0,
            duration_days: parseInt(document.getElementById("plDays").value, 10) || 30
        });
        if (r.ok) { RajOS.closeModal(); RajOS.toast("✅ Plan saved", "success"); RajOS.refreshCurrent(); }
    }

    function openCouponModal() {
        RajOS.openModal("🎟️ Create Discount Coupon",
            `<div class="grid grid-cols-2 gap-2">
                <div><label class="font-bold">Code</label><input id="cpCode" class="inp mt-1 font-mono" placeholder="RAJ50"></div>
                <div><label class="font-bold">Type</label><select id="cpDT" class="inp mt-1"><option value="percent">% Percent</option><option value="flat">₹ Flat</option></select></div>
                <div><label class="font-bold">Value</label><input id="cpVal" type="number" class="inp mt-1" value="20"></div>
                <div><label class="font-bold">Expiry</label><input id="cpExp" type="date" class="inp mt-1"></div>
             </div>`,
            `<button onclick="RajOS.closeModal()" class="btn-sec px-4 py-2 text-xs">Cancel</button>
             <button onclick="RajEnt.saveCoupon()" class="btn-p px-4 py-2 text-xs">Save</button>`, "max-w-sm");
    }
    async function saveCoupon() {
        const r = await RajOS.api("/api/v1/admin/payments/coupons", "POST", {
            coaching_slug: _scope() || "all", code: document.getElementById("cpCode").value.trim(),
            discount_type: document.getElementById("cpDT").value,
            discount_value: parseFloat(document.getElementById("cpVal").value) || 10,
            expires_at: document.getElementById("cpExp").value.trim()
        });
        if (r.ok) { RajOS.closeModal(); RajOS.toast("✅ Coupon saved", "success"); RajOS.refreshCurrent(); }
    }

    function openOrderModal() {
        RajOS.openModal("🧾 Create Manual Order",
            `<div class="grid grid-cols-2 gap-2">
                <div><label class="font-bold">User ID *</label><input id="orUid" class="inp mt-1 font-mono"></div>
                <div><label class="font-bold">Amount (INR)</label><input id="orAmt" type="number" class="inp mt-1" value="499"></div>
                <div><label class="font-bold">Course IDs (Comma)</label><input id="orCids" class="inp mt-1 font-mono"></div>
                <div><label class="font-bold">Status</label><select id="orSt" class="inp mt-1"><option>PENDING</option><option>SUCCESS</option></select></div>
             </div>`,
            `<button onclick="RajOS.closeModal()" class="btn-sec px-4 py-2 text-xs">Cancel</button>
             <button onclick="RajEnt.saveOrder()" class="btn-p px-4 py-2 text-xs">Create</button>`, "max-w-sm");
    }
    async function saveOrder() {
        const r = await RajOS.api("/api/v1/admin/payments/orders", "POST", {
            coaching_slug: _scope() || "default", user_id: document.getElementById("orUid").value.trim(),
            amount_inr: parseFloat(document.getElementById("orAmt").value) || 0,
            course_ids: document.getElementById("orCids").value.split(",").map(x => x.trim()).filter(Boolean),
            payment_status: document.getElementById("orSt").value
        });
        if (r.ok) { RajOS.closeModal(); RajOS.toast("✅ Order recorded", "success"); RajOS.refreshCurrent(); }
    }
    async function orderOp(oid, op) {
        const r = await RajOS.api("/api/v1/admin/payments/orders", "POST", { op, order_id: oid });
        RajOS.toast(r.data?.message || "Done", r.ok ? "success" : "error");
        RajOS.refreshCurrent();
    }

    // =====================================================================
    // 7. FACULTY, TIMETABLE (CONFLICT DETECTOR), ATTENDANCE & CERTIFICATES
    // =====================================================================
    RajOS.registerModule("faculty_ops", async (ws) => {
        const tab = _c.tabs.acad;
        RajOS.setHeader(
            `Raj Master OS / Academic / Faculty & Timetable${_scope() ? ` (${_scope()})` : ""}`,
            "🎓 Faculty, Timetable Conflict Engine, Attendance & Certificates"
        );
        const nav = _subTabs("acad", [
            ["faculty", "👨‍🏫 Faculty"],
            ["timetable", "📅 Timetable (Conflict Check)"],
            ["attendance", "✅ Attendance"],
            ["certs", "🏅 Certificates"]
        ]);

        if (tab === "faculty") {
            const r = await RajOS.api(`/api/v1/admin/academic/faculty${_qsScope()}`);
            const list = r.data?.faculty || [];
            ws.innerHTML = `${nav}
                <div class="glass rounded-2xl p-5 space-y-3 text-xs">
                    <div class="grid grid-cols-1 sm:grid-cols-4 gap-2 items-end">
                        <div><label class="font-bold">Teacher Name *</label><input id="fcName" class="inp mt-1"></div>
                        <div><label class="font-bold">Phone</label><input id="fcPhone" class="inp mt-1"></div>
                        <div><label class="font-bold">Subjects (Comma)</label><input id="fcSubs" class="inp mt-1" placeholder="Maths, Reasoning"></div>
                        <div><button onclick="RajEnt.saveFaculty()" class="btn-p w-full py-2 text-xs">+ Add Faculty</button></div>
                    </div>
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
                        ${list.map(f => `<div class="p-3.5 rounded-xl bg-white border border-sky-200"><div class="font-black">${E()(f.name)}</div><div class="font-mono text-[10px] text-slate-500">${E()(f.teacher_id)} • ${E()(f.phone)}</div><div class="text-[11px] font-bold text-blue-700 mt-1">${E()((f.subjects || []).join(", "))}</div></div>`).join("") || `<div class="col-span-full text-slate-500 font-bold">No faculty added yet.</div>`}
                    </div>
                </div>`;
            return;
        }

        if (tab === "timetable") {
            const r = await RajOS.api(`/api/v1/admin/academic/timetable${_qsScope()}`);
            const evs = r.data?.events || [];
            ws.innerHTML = `${nav}
                <div class="glass rounded-2xl p-5 space-y-3 text-xs">
                    <div class="grid grid-cols-2 sm:grid-cols-6 gap-2 items-end">
                        <div class="col-span-2"><label class="font-bold">Class / Event Title</label><input id="ttTitle" class="inp mt-1" placeholder="Maths Live Class"></div>
                        <div><label class="font-bold">Teacher ID</label><input id="ttTch" class="inp mt-1 font-mono" placeholder="tch_..."></div>
                        <div><label class="font-bold">Date</label><input id="ttDate" type="date" class="inp mt-1"></div>
                        <div><label class="font-bold">Time (Start-End)</label><div class="flex gap-1 mt-1"><input id="ttSt" type="time" class="inp" value="09:00"><input id="ttEn" type="time" class="inp" value="10:00"></div></div>
                        <div><button onclick="RajEnt.saveTimetable()" class="btn-p w-full py-2 text-xs">+ Schedule</button></div>
                    </div>
                    <div class="space-y-1.5">
                        ${evs.map(e => `<div class="p-3 rounded-xl bg-white border border-sky-200 flex justify-between font-bold"><span>📅 ${E()(e.date)} (${E()(e.start_time)}–${E()(e.end_time)}) • ${E()(e.title)}</span><span class="font-mono text-[10px] text-slate-500">Teacher: ${E()(e.teacher_id || "--")}</span></div>`).join("") || `<div class="text-slate-500 font-bold">No timetable slots yet.</div>`}
                    </div>
                </div>`;
            return;
        }

        if (tab === "attendance") {
            const r = await RajOS.api(`/api/v1/admin/academic/attendance${_qsScope()}`);
            const recs = r.data?.records || [];
            const sm = r.data?.summary || {};
            ws.innerHTML = `${nav}
                <div class="glass rounded-2xl p-5 space-y-3 text-xs">
                    <div class="flex gap-2 font-black">
                        <span class="pill bg-emerald-100 text-emerald-800">Present: ${sm.present || 0}</span>
                        <span class="pill bg-rose-100 text-rose-800">Absent: ${sm.absent || 0}</span>
                        <span class="pill bg-amber-100 text-amber-800">Late: ${sm.late || 0}</span>
                    </div>
                    <div class="grid grid-cols-2 sm:grid-cols-5 gap-2 items-end">
                        <div><label class="font-bold">User ID</label><input id="atUid" class="inp mt-1 font-mono"></div>
                        <div><label class="font-bold">Course ID</label><input id="atCid" class="inp mt-1 font-mono" value="general"></div>
                        <div><label class="font-bold">Date</label><input id="atDate" type="date" class="inp mt-1"></div>
                        <div><label class="font-bold">Status</label><select id="atSt" class="inp mt-1"><option>PRESENT</option><option>ABSENT</option><option>LATE</option></select></div>
                        <div><button onclick="RajEnt.markAttendance()" class="btn-p w-full py-2 text-xs">✓ Mark</button></div>
                    </div>
                    <div class="space-y-1">
                        ${recs.slice(0, 30).map(x => `<div class="p-2 rounded-xl bg-sky-50 flex justify-between font-bold"><span>${E()(x.date)} • ${E()(x.user_id)} (${E()(x.course_id)})</span>${P()(x.status)}</div>`).join("")}
                    </div>
                </div>`;
            return;
        }

        const cr = await RajOS.api("/api/v1/admin/academic/certificates");
        const issued = cr.data?.issued || [];
        ws.innerHTML = `${nav}
            <div class="glass rounded-2xl p-5 space-y-3 text-xs">
                <div class="grid grid-cols-2 sm:grid-cols-5 gap-2 items-end">
                    <div><label class="font-bold">Student Name *</label><input id="ctName" class="inp mt-1"></div>
                    <div><label class="font-bold">User ID</label><input id="ctUid" class="inp mt-1 font-mono"></div>
                    <div><label class="font-bold">Course Name</label><input id="ctCrs" class="inp mt-1"></div>
                    <div><label class="font-bold">Grade</label><input id="ctGrd" class="inp mt-1" value="A+"></div>
                    <div><button onclick="RajEnt.issueCertificate()" class="btn-p w-full py-2 text-xs">🏅 Issue Cert</button></div>
                </div>
                <div class="space-y-1.5">
                    ${issued.map(c => `<div class="p-3 rounded-xl bg-white border border-sky-200 flex justify-between font-bold"><span>🏅 <code>${E()(c.certificate_id)}</code> — ${E()(c.student_name)} (${E()(c.course_name)} • ${E()(c.grade)})</span><span class="text-[10px] text-slate-500">${E()(c.issued_at)}</span></div>`).join("") || `<div class="text-slate-500 font-bold">No certificates issued yet.</div>`}
                </div>
            </div>`;
    });

    async function saveFaculty() {
        const r = await RajOS.api("/api/v1/admin/academic/faculty", "POST", {
            coaching_slug: _scope() || "default", name: document.getElementById("fcName").value.trim(),
            phone: document.getElementById("fcPhone").value.trim(),
            subjects: document.getElementById("fcSubs").value.split(",").map(x => x.trim()).filter(Boolean)
        });
        if (r.ok) { RajOS.toast("✅ Faculty added", "success"); RajOS.refreshCurrent(); }
    }

    async function saveTimetable(force = false) {
        const r = await RajOS.api("/api/v1/admin/academic/timetable", "POST", {
            coaching_slug: _scope() || "default", title: document.getElementById("ttTitle").value.trim(),
            teacher_id: document.getElementById("ttTch").value.trim(), date: document.getElementById("ttDate").value,
            start_time: document.getElementById("ttSt").value, end_time: document.getElementById("ttEn").value,
            force_override: force
        });
        if (r.status === 409) {
            const c = await RajOS.confirmAction({
                icon: "⚠️", title: "Teacher Scheduling Conflict!",
                msg: `${r.data.message} Override anyway?`, okLabel: "Force Override"
            });
            if (c.ok) return saveTimetable(true);
            return;
        }
        if (r.ok) { RajOS.toast("✅ Scheduled!", "success"); RajOS.refreshCurrent(); }
    }

    async function markAttendance() {
        const r = await RajOS.api("/api/v1/admin/academic/attendance", "POST", {
            coaching_slug: _scope() || "default", user_id: document.getElementById("atUid").value.trim(),
            course_id: document.getElementById("atCid").value.trim(), date: document.getElementById("atDate").value,
            status: document.getElementById("atSt").value
        });
        if (r.ok) { RajOS.toast("✅ Attendance saved", "success"); RajOS.refreshCurrent(); }
    }

    async function issueCertificate() {
        const r = await RajOS.api("/api/v1/admin/academic/certificates", "POST", {
            op: "issue", coaching_slug: _scope() || "default",
            student_name: document.getElementById("ctName").value.trim(),
            user_id: document.getElementById("ctUid").value.trim(),
            course_name: document.getElementById("ctCrs").value.trim(),
            grade: document.getElementById("ctGrd").value.trim()
        });
        if (r.ok) { RajOS.toast(r.data.message || "Issued!", "success"); RajOS.refreshCurrent(); }
    }

    // =====================================================================
    // 8. CUSTOM FORMS, SURVEYS, FEEDBACK & REVIEW MODERATION
    // =====================================================================
    RajOS.registerModule("forms_surveys", async (ws) => {
        const r = await RajOS.api("/api/v1/admin/engagement/forms");
        const d = r.data || {};
        RajOS.setHeader(
            "Raj Master OS / Engagement / Forms, Surveys & Reviews",
            "📋 Custom Forms, Surveys, Student Feedback & Review Moderation",
            `<button onclick="RajEnt.openFormModal()" class="btn-p px-4 py-2 text-xs">+ Create Form / Survey</button>`
        );

        ws.innerHTML = `
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                <div class="glass rounded-2xl p-5 space-y-2.5">
                    <h3 class="font-black text-sm border-b border-sky-200 pb-2">📋 Forms &amp; Surveys (${(d.forms || []).length}) • Submissions (${(d.submissions || []).length})</h3>
                    ${(d.forms || []).map(f => `<div class="p-3 rounded-xl bg-white border border-sky-200 flex justify-between items-center font-bold"><span>${E()(f.title)} <span class="font-mono text-[10px] text-blue-700">(${E()(f.form_id)} • ${E()(f.kind)})</span></span>${P()(f.active ? "ACTIVE" : "DISABLED")}</div>`).join("") || `<div class="text-slate-500 font-bold">No forms yet.</div>`}
                </div>
                <div class="glass rounded-2xl p-5 space-y-2.5">
                    <h3 class="font-black text-sm border-b border-sky-200 pb-2">⭐ Reviews Moderation (${(d.reviews || []).length})</h3>
                    ${(d.reviews || []).map(rv => `
                        <div class="p-3 rounded-xl bg-white border border-sky-200 space-y-1.5">
                            <div class="flex justify-between font-black"><span>${E()(rv.student_name)} — ${"⭐".repeat(rv.rating || 5)}</span>${P()(rv.status)}</div>
                            <div class="text-slate-600 font-bold">${E()(rv.comment)}</div>
                            <div class="flex gap-1.5">
                                <button onclick="RajEnt.moderateReview('${E()(rv.review_id)}','APPROVED')" class="btn-p px-2.5 py-1 text-[10px]">✓ Approve</button>
                                <button onclick="RajEnt.moderateReview('${E()(rv.review_id)}','HIDDEN')" class="btn-sec px-2.5 py-1 text-[10px]">Hide</button>
                                <button onclick="RajEnt.moderateReview('${E()(rv.review_id)}','REJECTED')" class="btn-danger px-2.5 py-1 text-[10px]">Reject</button>
                            </div>
                        </div>`).join("") || `<div class="text-slate-500 font-bold">No reviews to moderate.</div>`}
                </div>
            </div>`;
    });

    function openFormModal() {
        RajOS.openModal("📋 Create Custom Form / Survey",
            `<div class="grid grid-cols-2 gap-2">
                <div><label class="font-bold">Title *</label><input id="fmTitle" class="inp mt-1" placeholder="Admission Enquiry Form"></div>
                <div><label class="font-bold">Kind</label><select id="fmKind" class="inp mt-1"><option value="form">Form</option><option value="survey">Survey</option></select></div>
             </div>
             <div><label class="font-bold">Fields JSON</label><textarea id="fmFields" rows="5" class="inp mt-1 font-mono">${E()(JSON.stringify([{ key: "name", label: "Full Name", type: "text", required: true }, { key: "phone", label: "Mobile", type: "text", required: true }], null, 2))}</textarea></div>`,
            `<button onclick="RajOS.closeModal()" class="btn-sec px-4 py-2 text-xs">Cancel</button>
             <button onclick="RajEnt.saveForm()" class="btn-p px-4 py-2 text-xs">💾 Publish</button>`, "max-w-md");
    }
    async function saveForm() {
        let fields = [];
        try { fields = JSON.parse(document.getElementById("fmFields").value || "[]"); }
        catch { return RajOS.toast("Invalid JSON", "error"); }
        const r = await RajOS.api("/api/v1/admin/engagement/forms", "POST", {
            coaching_slug: _scope() || "global", title: document.getElementById("fmTitle").value.trim(),
            kind: document.getElementById("fmKind").value, fields
        });
        if (r.ok) { RajOS.closeModal(); RajOS.toast("✅ Form saved", "success"); RajOS.refreshCurrent(); }
    }
    async function moderateReview(rid, status) {
        const r = await RajOS.api("/api/v1/admin/engagement/reviews/moderate", "POST", { review_id: rid, status });
        RajOS.toast(r.data?.message || "Updated", r.ok ? "success" : "error");
        RajOS.refreshCurrent();
    }

    // =====================================================================
    // 9. TARGETED ANNOUNCEMENTS & EMAIL / SMS OTP CONFIG
    // =====================================================================
    RajOS.registerModule("notifications", async (ws) => {
        const [nr, sr] = await Promise.all([RajOS.api("/api/v1/admin/notifications"), RajOS.api("/api/v1/admin/settings")]);
        const anns = nr.data?.announcements || [];
        const em = sr.data?.settings?.email_sms || {};

        RajOS.setHeader("Raj Master OS / Engagement / Notifications", "🔔 Announcements, Telegram Broadcasts & Email/SMS OTP");

        ws.innerHTML = `
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                <div class="glass rounded-2xl p-5 space-y-3">
                    <h3 class="font-black text-sm border-b border-sky-200 pb-2">📢 Publish Announcement</h3>
                    <div class="grid grid-cols-2 gap-2">
                        <div><label class="font-bold">Scope</label><select id="anScope" class="inp mt-1"><option value="global">Global</option><option value="coaching">Coaching</option><option value="course">Course</option><option value="batch">Batch</option><option value="student">Student</option></select></div>
                        <div><label class="font-bold">Channel</label><select id="anChan" class="inp mt-1"><option value="in_app">Website / In-App</option><option value="telegram">Telegram Alert</option><option value="all">Both (App + Telegram)</option></select></div>
                        <div><label class="font-bold">Title *</label><input id="anTitle" class="inp mt-1" placeholder="New Batch Live!"></div>
                        <div><label class="font-bold">Priority</label><select id="anPri" class="inp mt-1"><option>NORMAL</option><option>IMPORTANT</option><option>CRITICAL</option></select></div>
                        <div class="col-span-2"><label class="font-bold">Message *</label><textarea id="anMsg" rows="3" class="inp mt-1"></textarea></div>
                    </div>
                    <button onclick="RajEnt.publishAnnouncement()" class="btn-p w-full py-2 text-xs">🚀 Publish Now</button>
                    <div class="space-y-1.5 pt-2 max-h-56 overflow-y-auto">
                        ${anns.map(a => `<div class="p-2.5 rounded-xl bg-sky-50 border border-sky-200"><div class="flex justify-between font-black"><span>${E()(a.title)} (${E()(a.scope)})</span>${P()(a.priority)}</div><div class="text-slate-600 font-bold">${E()(a.message)}</div></div>`).join("")}
                    </div>
                </div>

                <div class="glass rounded-2xl p-5 space-y-3">
                    <h3 class="font-black text-sm border-b border-sky-200 pb-2">📧 Email SMTP &amp; SMS/OTP Controls</h3>
                    <div class="switch-row"><span class="font-black">Enable Outgoing SMTP Emails</span><input id="emEn" type="checkbox" class="w-5 h-5 accent-blue-600" ${em.smtp_enabled ? "checked" : ""}></div>
                    <div class="grid grid-cols-2 gap-2">
                        <div><label class="font-bold">SMTP Host</label><input id="emHost" class="inp mt-1" value="${E()(em.smtp_host || "")}"></div>
                        <div><label class="font-bold">SMTP Port</label><input id="emPort" type="number" class="inp mt-1" value="${E()(em.smtp_port ?? 587)}"></div>
                        <div><label class="font-bold">Sender Name</label><input id="emSName" class="inp mt-1" value="${E()(em.sender_name || "Raj Master OS")}"></div>
                        <div><label class="font-bold">Sender Email</label><input id="emSEmail" class="inp mt-1" value="${E()(em.sender_email || "")}"></div>
                        <div><label class="font-bold">OTP Provider</label><input id="emOtpP" class="inp mt-1" value="${E()(em.otp_provider || "coaching_upstream")}"></div>
                        <div><label class="font-bold">OTP Expiry (Sec)</label><input id="emOtpExp" type="number" class="inp mt-1" value="${E()(em.otp_expiry_sec ?? 300)}"></div>
                    </div>
                    <button onclick="RajEnt.saveEmailSms()" class="btn-p w-full py-2 text-xs">💾 Save Email &amp; OTP Config</button>
                </div>
            </div>`;
    });

    async function publishAnnouncement() {
        const r = await RajOS.api("/api/v1/admin/notifications", "POST", {
            scope: document.getElementById("anScope").value,
            coaching_slug: _scope() || "all",
            channel: document.getElementById("anChan").value,
            priority: document.getElementById("anPri").value,
            title: document.getElementById("anTitle").value.trim(),
            message: document.getElementById("anMsg").value.trim()
        });
        RajOS.toast(r.data?.message || "Published", r.ok ? "success" : "error");
        if (r.ok) RajOS.refreshCurrent();
    }

    async function saveEmailSms() {
        const r = await RajOS.api("/api/v1/admin/settings", "POST", {
            email_sms: {
                smtp_enabled: document.getElementById("emEn").checked,
                smtp_host: document.getElementById("emHost").value.trim(),
                smtp_port: parseInt(document.getElementById("emPort").value, 10) || 587,
                sender_name: document.getElementById("emSName").value.trim(),
                sender_email: document.getElementById("emSEmail").value.trim(),
                otp_provider: document.getElementById("emOtpP").value.trim(),
                otp_expiry_sec: parseInt(document.getElementById("emOtpExp").value, 10) || 300
            }
        });
        RajOS.toast(r.ok ? "✅ Email & OTP config saved" : "Failed", r.ok ? "success" : "error");
    }

    return {
        setTab, openExamModal, saveExam, openQuestionModal, saveQuestion,
        runQuestionQualityCheck, openExamMonitor, exportExamCsv,
        searchUsers, pageUsers, openUserModal, saveUser, openUserProfile,
        userAction, promptGrantCourse, openNewTicketModal, saveNewTicket,
        openTicketReplyModal, sendTicketReply, saveReferralConfig, openBadgeModal, saveBadge,
        openRoleModal, saveRole, openAdminAcctModal, saveAdminAcct, setupMfa, enableMfa, revokeAdminSess,
        saveGlobalUiPwa, openPageModal, savePage, deletePage, openCompModal, saveComp, deleteComp,
        openApkModal, saveApk, rollbackApk, openFlagModal, saveFlag, deleteFlag, openDeepLinkModal, saveDeepLink, deleteDeepLink,
        openPlanModal, savePlan, openCouponModal, saveCoupon, openOrderModal, saveOrder, orderOp,
        saveFaculty, saveTimetable, markAttendance, issueCertificate,
        openFormModal, saveForm, moderateReview, publishAnnouncement, saveEmailSms
    };
})();
