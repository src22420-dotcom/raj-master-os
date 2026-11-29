// =========================================================================
// RAJ PROJECT — MASTER CONTROL OS | FILE 21/22: portal-cbt.js
// Universal TCS iON Style CBT Mock Test Engine
// - Instruction Gate + Bilingual EN/HI Toggle + Sectional Timers
// - 5-Color TCS Question Palette + Mobile Drawer + Safe Randomization
// - Auto-Submit on Timeout + Live Rank/Percentile/Top-10 Leaderboard
// - Solution Review Filter + 1-Click Attempt & Mistake-Bank JSON Export
// =========================================================================

window.RajCBT = (function () {
    const E = () => RajPortal.esc;
    const $ = (id) => document.getElementById(id);

    const st = {
        active: false,
        phase: "instructions", // instructions | live | result | review
        exam: null,
        sections: [],          // [{ name, timer_mins, remSec, questions: [...] }]
        curSecIdx: 0,
        curQIdx: 0,
        lang: "en",            // en | hi
        totalRemSec: 0,
        elapsedSec: 0,
        timerHandle: null,
        paletteOpenMobile: false,
        responses: {},         // flatKey ("s_q") -> { selected: null|int, visited: bool, marked: bool }
        summary: null,
        submitServerRes: null,
        reviewFilter: "all"    // all | correct | wrong | unattempted
    };

    function _key(sIdx, qIdx) {
        return `${sIdx}_${qIdx}`;
    }

    function _fmtClock(sec) {
        const s = Math.max(0, Math.floor(Number(sec) || 0));
        const h = Math.floor(s / 3600);
        const m = Math.floor((s % 3600) / 60);
        const r = s % 60;
        const hh = String(h).padStart(2, "0");
        const mm = String(m).padStart(2, "0");
        const rr = String(r).padStart(2, "0");
        return h > 0 ? `${hh}:${mm}:${rr}` : `${mm}:${rr}`;
    }

    function _shuffleArray(arr) {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }

    function _prepareQuestion(rawQ, exam) {
        const q = JSON.parse(JSON.stringify(rawQ || {}));
        const oe = Array.isArray(q.options_en) && q.options_en.length ? q.options_en : ["Option A", "Option B", "Option C", "Option D"];
        const oh = Array.isArray(q.options_hi) && q.options_hi.length ? q.options_hi : oe.slice();
        let corr = Number(q.correct_index ?? 0);

        if (exam.randomize_options && oe.length > 1) {
            const idxs = _shuffleArray(oe.map((_, i) => i));
            q.options_en = idxs.map(i => oe[i]);
            q.options_hi = idxs.map(i => oh[i] ?? oe[i]);
            corr = idxs.indexOf(corr);
        } else {
            q.options_en = oe;
            q.options_hi = oh;
        }
        q.correct_index = corr >= 0 ? corr : 0;
        q.marks_pos = Number(q.marks_pos ?? exam.marks_pos ?? 2.0);
        q.marks_neg = Number(q.marks_neg ?? exam.marks_neg ?? 0.25);
        return q;
    }

    function _buildSections(exam, qMap) {
        const rawSecs = Array.isArray(exam.sections) && exam.sections.length ? exam.sections : [];
        const built = [];

        rawSecs.forEach((sec, idx) => {
            const qids = Array.isArray(sec.question_ids) ? sec.question_ids : [];
            let qs = qids.map(id => qMap[id]).filter(Boolean).map(q => _prepareQuestion(q, exam));
            if (Array.isArray(sec.questions) && sec.questions.length && !qs.length) {
                qs = sec.questions.map(q => _prepareQuestion(q, exam));
            }
            if (exam.randomize_questions && qs.length > 1) qs = _shuffleArray(qs);
            if (qs.length) {
                const tMins = Number(sec.timer_mins || 0);
                built.push({
                    name: sec.name || `Section ${idx + 1}`,
                    timer_mins: tMins,
                    remSec: tMins > 0 ? tMins * 60 : 0,
                    questions: qs
                });
            }
        });

        // Fallback to inline_questions if sections had no mapped bank IDs
        if (!built.length && Array.isArray(exam.inline_questions) && exam.inline_questions.length) {
            let qs = exam.inline_questions.map((q, i) => _prepareQuestion({ q_id: q.q_id || `iq_${i + 1}`, ...q }, exam));
            if (exam.randomize_questions && qs.length > 1) qs = _shuffleArray(qs);
            built.push({ name: "General Section", timer_mins: 0, remSec: 0, questions: qs });
        }

        return built;
    }

    // =====================================================================
    // ENTRYPOINT: LOAD EXAM & OPEN FULLSCREEN TCS CBT MODAL
    // =====================================================================
    async function startExam(examId) {
        const slug = RajPortal.state.coaching?.slug || "default";
        RajPortal.toast("⏳ Loading CBT Mock Test...", "info");
        const r = await RajPortal.api(`/api/v1/public/${encodeURIComponent(slug)}/cbt/exam/${encodeURIComponent(examId)}`);
        if (!r.ok || !r.data.exam) {
            return RajPortal.toast(r.data?.message || "Exam could not be loaded", "error");
        }

        const exam = r.data.exam;
        const qMap = r.data.questions_map || {};
        const sections = _buildSections(exam, qMap);
        if (!sections.length) {
            return RajPortal.toast("Is exam mein abhi koi questions add nahi kiye gaye hain.", "warning");
        }

        clearInterval(st.timerHandle);
        st.active = true;
        st.phase = "instructions";
        st.exam = exam;
        st.sections = sections;
        st.curSecIdx = 0;
        st.curQIdx = 0;
        st.lang = "en";
        st.totalRemSec = Math.max(60, Number(exam.duration_mins || 60) * 60);
        st.elapsedSec = 0;
        st.paletteOpenMobile = false;
        st.responses = {};
        st.summary = null;
        st.submitServerRes = null;
        st.reviewFilter = "all";

        sections.forEach((sec, sIdx) => {
            sec.questions.forEach((_, qIdx) => {
                st.responses[_key(sIdx, qIdx)] = { selected: null, visited: false, marked: false };
            });
        });

        const modal = $("rajCbtModal");
        modal.classList.remove("hidden");
        document.body.style.overflow = "hidden";
        render();
    }

    function beginLiveTest() {
        st.phase = "live";
        st.curSecIdx = 0;
        st.curQIdx = 0;
        st.responses[_key(0, 0)].visited = true;

        clearInterval(st.timerHandle);
        st.timerHandle = setInterval(() => {
            if (st.phase !== "live") return;
            st.elapsedSec += 1;
            st.totalRemSec = Math.max(0, st.totalRemSec - 1);

            const curSec = st.sections[st.curSecIdx];
            if (curSec && curSec.timer_mins > 0 && curSec.remSec > 0) {
                curSec.remSec = Math.max(0, curSec.remSec - 1);
                if (curSec.remSec === 0) {
                    if (st.curSecIdx < st.sections.length - 1) {
                        RajPortal.toast(`⏱ Section "${curSec.name}" time up! Moving to next section.`, "warning");
                        switchSection(st.curSecIdx + 1, true);
                        return;
                    }
                }
            }

            const gClock = $("cbtGlobalTimer");
            if (gClock) {
                gClock.textContent = _fmtClock(st.totalRemSec);
                if (st.totalRemSec <= 300) gClock.classList.add("bg-rose-600", "text-white", "animate-pulse");
            }
            const sClock = $("cbtSecTimer");
            if (sClock && curSec && curSec.timer_mins > 0) {
                sClock.textContent = `Sec: ${_fmtClock(curSec.remSec)}`;
            }

            if (st.totalRemSec <= 0 && st.exam.auto_submit_on_timeout !== false) {
                RajPortal.toast("⏱ Time is up! Auto-submitting exam...", "warning");
                finalizeAndSubmit(true);
            }
        }, 1000);

        render();
    }

    // =====================================================================
    // LIVE EXAM INTERACTIONS (TCS PALETTE, SAVE & NEXT, MARK FOR REVIEW)
    // =====================================================================
    function _getCurState() {
        return st.responses[_key(st.curSecIdx, st.curQIdx)];
    }

    function _paletteStatus(resp) {
        if (!resp || !resp.visited) return "not_visited";
        if (resp.selected !== null && resp.marked) return "ans_marked";
        if (resp.marked) return "marked";
        if (resp.selected !== null) return "answered";
        return "not_answered";
    }

    function _paletteBtnClass(status, isCurrent) {
        const ring = isCurrent ? "ring-2 ring-slate-900 scale-105" : "";
        const map = {
            not_visited: "bg-slate-200 text-slate-700 border-slate-300",
            not_answered: "bg-rose-500 text-white border-rose-600",
            answered: "bg-emerald-600 text-white border-emerald-700",
            marked: "bg-purple-600 text-white border-purple-700 rounded-full",
            ans_marked: "bg-indigo-600 text-white border-emerald-300 rounded-full"
        };
        return `${map[status] || map.not_visited} ${ring}`;
    }

    function selectOption(optIdx) {
        const r = _getCurState();
        if (!r) return;
        r.selected = Number(optIdx);
        r.visited = true;
        render();
    }

    function clearResponse() {
        const r = _getCurState();
        if (!r) return;
        r.selected = null;
        r.marked = false;
        render();
    }

    function saveAndNext(markReview = false) {
        const r = _getCurState();
        if (r) {
            r.visited = true;
            r.marked = Boolean(markReview);
        }
        const curSec = st.sections[st.curSecIdx];
        if (st.curQIdx < curSec.questions.length - 1) {
            st.curQIdx += 1;
        } else if (st.curSecIdx < st.sections.length - 1) {
            const nextSec = st.sections[st.curSecIdx + 1];
            if (!(curSec.timer_mins > 0 && curSec.remSec > 0)) {
                st.curSecIdx += 1;
                st.curQIdx = 0;
            } else {
                RajPortal.toast("Last question of this section reached.", "info");
            }
        }
        st.responses[_key(st.curSecIdx, st.curQIdx)].visited = true;
        render();
    }

    function jumpTo(sIdx, qIdx) {
        const targetSec = st.sections[sIdx];
        if (!targetSec || !targetSec.questions[qIdx]) return;
        st.curSecIdx = sIdx;
        st.curQIdx = qIdx;
        st.responses[_key(sIdx, qIdx)].visited = true;
        st.paletteOpenMobile = false;
        render();
    }

    function switchSection(sIdx, force = false) {
        const curSec = st.sections[st.curSecIdx];
        const target = st.sections[sIdx];
        if (!target) return;
        if (!force && curSec && curSec.timer_mins > 0 && curSec.remSec > 0 && sIdx !== st.curSecIdx) {
            return RajPortal.toast(`Section "${curSec.name}" has a sectional timer. Wait or submit section.`, "warning");
        }
        if (!force && target.timer_mins > 0 && target.remSec <= 0) {
            return RajPortal.toast(`Section "${target.name}" time is already over.`, "warning");
        }
        st.curSecIdx = sIdx;
        st.curQIdx = 0;
        st.responses[_key(sIdx, 0)].visited = true;
        render();
    }

    function toggleLang() {
        st.lang = st.lang === "en" ? "hi" : "en";
        render();
    }

    function toggleMobilePalette() {
        st.paletteOpenMobile = !st.paletteOpenMobile;
        render();
    }

    // =====================================================================
    // EVALUATE SCORE, SUBMIT TO BACKEND & BUILD MISTAKE BANK
    // =====================================================================
    function _computeSummary() {
        let totalScore = 0;
        let maxMarks = 0;
        let correct = 0;
        let incorrect = 0;
        let unattempted = 0;
        const wrongQIds = [];
        const sectionStats = [];
        const detailed = [];

        st.sections.forEach((sec, sIdx) => {
            let sScore = 0, sMax = 0, sCorr = 0, sWrong = 0, sSkip = 0;
            sec.questions.forEach((q, qIdx) => {
                const resp = st.responses[_key(sIdx, qIdx)] || { selected: null };
                const pos = Number(q.marks_pos ?? 2.0);
                const neg = Number(q.marks_neg ?? 0.25);
                sMax += pos;
                maxMarks += pos;

                let outcome = "unattempted";
                if (resp.selected === null || resp.selected === undefined) {
                    unattempted += 1;
                    sSkip += 1;
                } else if (Number(resp.selected) === Number(q.correct_index)) {
                    correct += 1;
                    sCorr += 1;
                    totalScore += pos;
                    sScore += pos;
                    outcome = "correct";
                } else {
                    incorrect += 1;
                    sWrong += 1;
                    totalScore -= neg;
                    sScore -= neg;
                    outcome = "wrong";
                    wrongQIds.push(q.q_id || _key(sIdx, qIdx));
                }

                detailed.push({
                    secIdx: sIdx,
                    secName: sec.name,
                    qIdx,
                    q,
                    selected: resp.selected,
                    outcome
                });
            });

            sectionStats.push({
                name: sec.name,
                score: Number(sScore.toFixed(2)),
                max_marks: Number(sMax.toFixed(2)),
                correct: sCorr,
                incorrect: sWrong,
                unattempted: sSkip
            });
        });

        const attempted = correct + incorrect;
        const accuracy = attempted > 0 ? Number(((correct / attempted) * 100).toFixed(2)) : 0;

        return {
            score: Number(totalScore.toFixed(2)),
            max_marks: Number(maxMarks.toFixed(2)),
            correct,
            incorrect,
            unattempted,
            total_questions: correct + incorrect + unattempted,
            accuracy_pct: accuracy,
            time_taken_sec: st.elapsedSec,
            section_stats: sectionStats,
            wrong_q_ids: wrongQIds,
            detailed
        };
    }

    function promptSubmit() {
        const counts = { answered: 0, not_answered: 0, marked: 0, not_visited: 0 };
        Object.values(st.responses).forEach(r => {
            const k = _paletteStatus(r);
            if (k === "answered" || k === "ans_marked") counts.answered += 1;
            else if (k === "marked") counts.marked += 1;
            else if (k === "not_answered") counts.not_answered += 1;
            else counts.not_visited += 1;
        });

        RajPortal.openModal(
            "📝 Final Submit Exam?",
            `<div class="grid grid-cols-2 gap-2 text-center font-black">
                <div class="p-3 rounded-xl bg-emerald-50 text-emerald-800">Answered: ${counts.answered}</div>
                <div class="p-3 rounded-xl bg-rose-50 text-rose-800">Not Answered: ${counts.not_answered}</div>
                <div class="p-3 rounded-xl bg-purple-50 text-purple-800">Marked Only: ${counts.marked}</div>
                <div class="p-3 rounded-xl bg-slate-100 text-slate-700">Not Visited: ${counts.not_visited}</div>
             </div>
             <p class="font-bold text-slate-600 text-center">Submit karne ke baad aap answers change nahi kar sakenge.</p>
             <div class="flex gap-2 pt-1">
                <button onclick="RajPortal.closeModal()" class="btn-soft flex-1 py-2.5 text-xs">Resume Test</button>
                <button onclick="RajPortal.closeModal();RajCBT.finalizeAndSubmit(false)" class="btn-brand flex-1 py-2.5 text-xs">✅ Submit Now</button>
             </div>`
        );
    }

    async function finalizeAndSubmit(_auto = false) {
        clearInterval(st.timerHandle);
        st.summary = _computeSummary();
        st.phase = "result";
        render();

        const user = RajPortal.state.user || {};
        const r = await RajPortal.api("/api/v1/public/cbt/submit", "POST", {
            exam_id: st.exam.exam_id,
            coaching_slug: RajPortal.state.coaching?.slug || "default",
            user_id: user.uid || `guest_${Date.now() % 100000}`,
            student_name: user.name || "Student",
            score: st.summary.score,
            max_marks: st.summary.max_marks,
            correct: st.summary.correct,
            incorrect: st.summary.incorrect,
            unattempted: st.summary.unattempted,
            time_taken_sec: st.summary.time_taken_sec,
            section_stats: st.summary.section_stats,
            wrong_q_ids: st.summary.wrong_q_ids
        });
        if (r.ok) {
            st.submitServerRes = r.data;
            render();
        }
    }

    function openSolutionReview(filter = "all") {
        st.phase = "review";
        st.reviewFilter = filter;
        render();
    }

    function exportResultJson(mistakesOnly = false) {
        if (!st.summary || !st.exam) return;
        const rows = mistakesOnly
            ? st.summary.detailed.filter(d => d.outcome === "wrong")
            : st.summary.detailed;

        const payload = {
            export_type: mistakesOnly ? "RAJ_CBT_MISTAKE_BANK" : "RAJ_CBT_FULL_REPORT",
            exam_id: st.exam.exam_id,
            exam_title: st.exam.title,
            coaching: RajPortal.state.coaching?.slug || "default",
            exported_at: new Date().toISOString(),
            score: st.summary.score,
            max_marks: st.summary.max_marks,
            accuracy_pct: st.summary.accuracy_pct,
            rank: st.submitServerRes?.rank ?? null,
            percentile: st.submitServerRes?.percentile ?? null,
            section_stats: st.summary.section_stats,
            questions: rows.map(d => ({
                q_id: d.q.q_id,
                section: d.secName,
                question_en: d.q.question_en,
                question_hi: d.q.question_hi,
                options_en: d.q.options_en,
                your_option_index: d.selected,
                correct_option_index: d.q.correct_index,
                outcome: d.outcome,
                solution: d.q.solution_en || d.q.solution_hi || ""
            }))
        };

        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `${mistakesOnly ? "MistakeBank" : "CBT_Report"}_${st.exam.exam_id}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 15000);
        RajPortal.toast(`⬇️ ${mistakesOnly ? "Mistake Bank" : "Full Report"} JSON downloaded!`, "success");
    }

    function close() {
        if (st.phase === "live") {
            if (!confirm("Test chal raha hai. Kya aap bina submit kiye exit karna chahte hain?")) return;
        }
        clearInterval(st.timerHandle);
        st.active = false;
        $("rajCbtModal")?.classList.add("hidden");
        document.body.style.overflow = "";
    }

    // =====================================================================
    // FULL-SCREEN TCS iON UI RENDERER
    // =====================================================================
    function _qText(q) {
        if (st.lang === "hi" && q.question_hi) return q.question_hi;
        return q.question_en || q.question_hi || "";
    }
    function _qOpts(q) {
        if (st.lang === "hi" && Array.isArray(q.options_hi) && q.options_hi.some(x => String(x || "").trim())) {
            return q.options_hi;
        }
        return q.options_en || [];
    }
    function _qSol(q) {
        if (st.lang === "hi" && q.solution_hi) return q.solution_hi;
        return q.solution_en || q.solution_hi || "Detailed solution not attached.";
    }

    function render() {
        const root = $("rajCbtModal");
        if (!root || !st.active || !st.exam) return;

        // 1. INSTRUCTION GATE
        if (st.phase === "instructions") {
            const totalQs = st.sections.reduce((acc, s) => acc + s.questions.length, 0);
            root.innerHTML = `
                <div class="bg-[#0b4f8a] text-white px-4 py-3 flex justify-between items-center shadow shrink-0">
                    <div class="font-black text-sm sm:text-base truncate">📝 ${E()(st.exam.title)}</div>
                    <button onclick="RajCBT.close()" class="px-3 py-1 rounded-lg bg-white/20 text-white font-black text-xs border-0 cursor-pointer">✕ Exit</button>
                </div>
                <div class="flex-1 overflow-y-auto p-4 sm:p-6">
                    <div class="max-w-3xl mx-auto bg-white rounded-3xl p-6 shadow-lg border border-sky-200 space-y-5 text-xs sm:text-sm">
                        <div class="flex flex-wrap justify-between items-center gap-2 border-b border-slate-200 pb-3">
                            <div>
                                <h2 class="text-lg font-black text-slate-900">TCS iON General Instructions</h2>
                                <p class="text-xs font-bold text-slate-500">Kripya test start karne se pehle niyam dhyan se padhein</p>
                            </div>
                            <button onclick="RajCBT.toggleLang()" class="btn-soft px-3 py-1.5 text-xs">🌐 Language: ${st.lang === "en" ? "English" : "हिन्दी"}</button>
                        </div>

                        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center font-black">
                            <div class="p-3 rounded-2xl bg-sky-50 text-sky-900"><div class="text-lg">${totalQs}</div><div class="text-[10px]">Questions</div></div>
                            <div class="p-3 rounded-2xl bg-blue-50 text-blue-900"><div class="text-lg">${st.exam.duration_mins} min</div><div class="text-[10px]">Duration</div></div>
                            <div class="p-3 rounded-2xl bg-emerald-50 text-emerald-800"><div class="text-lg">+${st.exam.marks_pos}</div><div class="text-[10px]">Correct</div></div>
                            <div class="p-3 rounded-2xl bg-rose-50 text-rose-800"><div class="text-lg">-${st.exam.marks_neg}</div><div class="text-[10px]">Negative</div></div>
                        </div>

                        <div class="space-y-2">
                            <div class="font-black text-xs uppercase text-slate-600">Exam Sections (${st.sections.length})</div>
                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                ${st.sections.map((s, i) => `
                                    <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 flex justify-between font-bold text-xs">
                                        <span>${i + 1}. ${E()(s.name)}</span>
                                        <span class="text-blue-700">${s.questions.length} Qs ${s.timer_mins > 0 ? `• ⏱ ${s.timer_mins}m` : ""}</span>
                                    </div>`).join("")}
                            </div>
                        </div>

                        <div class="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px] font-bold pt-1">
                            <div class="flex items-center gap-1.5"><span class="w-5 h-5 rounded bg-slate-200 inline-block"></span> Not Visited</div>
                            <div class="flex items-center gap-1.5"><span class="w-5 h-5 rounded bg-rose-500 inline-block"></span> Not Answered</div>
                            <div class="flex items-center gap-1.5"><span class="w-5 h-5 rounded bg-emerald-600 inline-block"></span> Answered</div>
                            <div class="flex items-center gap-1.5"><span class="w-5 h-5 rounded-full bg-purple-600 inline-block"></span> Marked</div>
                            <div class="flex items-center gap-1.5"><span class="w-5 h-5 rounded-full bg-indigo-600 inline-block"></span> Ans + Marked</div>
                        </div>

                        <button onclick="RajCBT.beginLiveTest()" class="btn-brand w-full py-3.5 text-sm shadow-lg">🚀 I am Ready to Begin Test</button>
                    </div>
                </div>`;
            return;
        }

        // 2. LIVE TCS EXAM SCREEN
        if (st.phase === "live") {
            const curSec = st.sections[st.curSecIdx];
            const curQ = curSec.questions[st.curQIdx];
            const resp = _getCurState();
            const opts = _qOpts(curQ);

            const paletteGrid = curSec.questions.map((_, qIdx) => {
                const r = st.responses[_key(st.curSecIdx, qIdx)];
                const cls = _paletteBtnClass(_paletteStatus(r), qIdx === st.curQIdx);
                return `<button onclick="RajCBT.jumpTo(${st.curSecIdx}, ${qIdx})" class="h-9 font-black text-xs border cursor-pointer rounded-lg transition ${cls}">${qIdx + 1}</button>`;
            }).join("");

            root.innerHTML = `
                <!-- TCS TOP BAR -->
                <div class="bg-[#0b4f8a] text-white px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow shrink-0">
                    <div class="font-black text-xs sm:text-sm truncate max-w-[45%]">📝 ${E()(st.exam.title)}</div>
                    <div class="flex items-center gap-1.5 sm:gap-2">
                        <button onclick="RajCBT.toggleLang()" class="px-2.5 py-1 rounded-lg bg-white/15 text-white font-black text-[11px] border border-white/30 cursor-pointer">${st.lang === "en" ? "EN → हिं" : "हिं → EN"}</button>
                        ${curSec.timer_mins > 0 ? `<span id="cbtSecTimer" class="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-mono font-black text-xs">Sec: ${_fmtClock(curSec.remSec)}</span>` : ""}
                        <span id="cbtGlobalTimer" class="px-2.5 py-1 rounded-lg bg-white text-slate-900 font-mono font-black text-xs">${_fmtClock(st.totalRemSec)}</span>
                        <button onclick="RajCBT.toggleMobilePalette()" class="lg:hidden px-2.5 py-1 rounded-lg bg-sky-400 text-slate-950 font-black text-xs border-0 cursor-pointer">☰ Qs</button>
                        <button onclick="RajCBT.promptSubmit()" class="px-3 py-1 rounded-lg bg-emerald-500 text-white font-black text-xs border-0 cursor-pointer">Submit</button>
                    </div>
                </div>

                <!-- SECTION TABS BAR -->
                <div class="bg-sky-50 border-b border-sky-200 px-3 py-1.5 flex gap-1.5 overflow-x-auto shrink-0">
                    ${st.sections.map((s, idx) => `
                        <button onclick="RajCBT.switchSection(${idx})"
                                class="px-3 py-1.5 rounded-lg text-xs font-black border cursor-pointer whitespace-nowrap ${idx === st.curSecIdx ? "bg-blue-600 text-white border-blue-700" : "bg-white text-slate-700 border-sky-200"}">
                            ${E()(s.name)} (${s.questions.length})
                        </button>`).join("")}
                </div>

                <!-- MAIN SPLIT: QUESTION AREA + TCS PALETTE -->
                <div class="flex-1 flex overflow-hidden relative">
                    <!-- LEFT QUESTION STAGE -->
                    <div class="flex-1 flex flex-col overflow-hidden bg-white">
                        <div class="px-4 py-2 border-b border-slate-200 flex justify-between items-center text-xs font-black bg-slate-50 shrink-0">
                            <span>Question No. ${st.curQIdx + 1} / ${curSec.questions.length}</span>
                            <span class="flex gap-2">
                                <span class="text-emerald-700">+${curQ.marks_pos}</span>
                                <span class="text-rose-600">-${curQ.marks_neg}</span>
                            </span>
                        </div>

                        <div class="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
                            <div class="text-sm sm:text-base font-bold text-slate-900 leading-relaxed whitespace-pre-wrap">${E()(_qText(curQ))}</div>

                            <div class="space-y-2.5 max-w-2xl">
                                ${opts.map((optTxt, i) => {
                                    const picked = resp.selected === i;
                                    return `
                                    <label onclick="RajCBT.selectOption(${i})"
                                           class="flex items-start gap-3 p-3.5 rounded-2xl border-2 cursor-pointer transition ${picked ? "border-blue-600 bg-sky-50 shadow-sm" : "border-slate-200 hover:border-sky-300 bg-white"}">
                                        <span class="w-6 h-6 rounded-full flex items-center justify-center font-black text-xs shrink-0 ${picked ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-700"}">${String.fromCharCode(65 + i)}</span>
                                        <span class="text-xs sm:text-sm font-bold text-slate-800 pt-0.5">${E()(optTxt)}</span>
                                    </label>`;
                                }).join("")}
                            </div>
                        </div>

                        <!-- BOTTOM ACTION BAR -->
                        <div class="px-3 sm:px-4 py-3 border-t border-slate-200 bg-slate-50 flex flex-wrap justify-between items-center gap-2 shrink-0">
                            <div class="flex gap-2">
                                <button onclick="RajCBT.saveAndNext(true)" class="px-3 py-2 rounded-xl bg-purple-600 text-white font-black text-xs border-0 cursor-pointer">Mark for Review &amp; Next</button>
                                <button onclick="RajCBT.clearResponse()" class="px-3 py-2 rounded-xl bg-slate-200 text-slate-800 font-black text-xs border-0 cursor-pointer">Clear</button>
                            </div>
                            <button onclick="RajCBT.saveAndNext(false)" class="btn-brand px-5 py-2 text-xs">Save &amp; Next →</button>
                        </div>
                    </div>

                    <!-- RIGHT QUESTION PALETTE (DESKTOP FIXED / MOBILE DRAWER) -->
                    <aside class="${st.paletteOpenMobile ? "fixed inset-y-0 right-0 z-40 shadow-2xl" : "hidden lg:flex"} w-72 bg-sky-50 border-l border-sky-200 flex-col shrink-0">
                        <div class="p-3 bg-[#0b4f8a] text-white flex justify-between items-center font-black text-xs">
                            <span>📌 ${E()(curSec.name)} Palette</span>
                            <button onclick="RajCBT.toggleMobilePalette()" class="lg:hidden bg-transparent border-0 text-white font-black text-sm cursor-pointer">✕</button>
                        </div>
                        <div class="p-3 grid grid-cols-5 gap-2 overflow-y-auto flex-1 content-start">${paletteGrid}</div>
                        <div class="p-3 border-t border-sky-200 bg-white space-y-2">
                            <button onclick="RajCBT.promptSubmit()" class="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-black text-xs border-0 cursor-pointer">✅ Final Submit Exam</button>
                        </div>
                    </aside>
                </div>`;
            return;
        }

        // 3. SCORE CARD, LIVE RANK & LEADERBOARD
        if (st.phase === "result") {
            const sm = st.summary;
            const srv = st.submitServerRes;
            root.innerHTML = `
                <div class="bg-[#0b4f8a] text-white px-4 py-3 flex justify-between items-center shadow shrink-0">
                    <div class="font-black text-sm truncate">🏆 Result: ${E()(st.exam.title)}</div>
                    <button onclick="RajCBT.close()" class="px-3 py-1 rounded-lg bg-white text-slate-900 font-black text-xs border-0 cursor-pointer">Done ✕</button>
                </div>
                <div class="flex-1 overflow-y-auto p-4 sm:p-6">
                    <div class="max-w-4xl mx-auto space-y-4">
                        <div class="bg-white rounded-3xl p-6 shadow border border-sky-200 space-y-4">
                            <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center font-black">
                                <div class="p-4 rounded-2xl bg-blue-50 text-blue-900"><div class="text-2xl">${sm.score} / ${sm.max_marks}</div><div class="text-[11px]">Final Score</div></div>
                                <div class="p-4 rounded-2xl bg-emerald-50 text-emerald-800"><div class="text-2xl">${sm.accuracy_pct}%</div><div class="text-[11px]">Accuracy</div></div>
                                <div class="p-4 rounded-2xl bg-amber-50 text-amber-900"><div class="text-2xl">${srv ? `#${srv.rank} / ${srv.total_participants}` : "..."}</div><div class="text-[11px]">Live Rank</div></div>
                                <div class="p-4 rounded-2xl bg-indigo-50 text-indigo-800"><div class="text-2xl">${srv ? `${srv.percentile}%` : "..."}</div><div class="text-[11px]">Percentile</div></div>
                            </div>

                            <div class="grid grid-cols-3 gap-2 text-center text-xs font-black">
                                <div class="p-2.5 rounded-xl bg-emerald-100 text-emerald-900">✅ Correct: ${sm.correct}</div>
                                <div class="p-2.5 rounded-xl bg-rose-100 text-rose-900">❌ Wrong: ${sm.incorrect}</div>
                                <div class="p-2.5 rounded-xl bg-slate-100 text-slate-700">⏭ Skipped: ${sm.unattempted}</div>
                            </div>

                            <div class="flex flex-wrap gap-2 pt-1">
                                <button onclick="RajCBT.openSolutionReview('all')" class="btn-brand px-4 py-2.5 text-xs">📖 Review Solutions</button>
                                <button onclick="RajCBT.openSolutionReview('wrong')" class="px-4 py-2.5 rounded-xl bg-rose-600 text-white font-black text-xs border-0 cursor-pointer">❌ Mistake Bank (${sm.incorrect})</button>
                                <button onclick="RajCBT.exportResultJson(false)" class="btn-soft px-4 py-2.5 text-xs">⬇ Export Full JSON</button>
                                <button onclick="RajCBT.exportResultJson(true)" class="btn-soft px-4 py-2.5 text-xs">⬇ Export Mistakes JSON</button>
                            </div>
                        </div>

                        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                            <div class="bg-white rounded-3xl p-5 shadow border border-sky-200 space-y-2.5">
                                <h3 class="font-black text-sm">📊 Section-Wise Performance</h3>
                                ${sm.section_stats.map(ss => `
                                    <div class="p-3 rounded-xl bg-sky-50 border border-sky-100 flex justify-between font-bold">
                                        <span>${E()(ss.name)}</span>
                                        <span class="text-blue-700">${ss.score}/${ss.max_marks} (✓${ss.correct} ✕${ss.incorrect})</span>
                                    </div>`).join("")}
                            </div>

                            <div class="bg-white rounded-3xl p-5 shadow border border-sky-200 space-y-2.5">
                                <h3 class="font-black text-sm">🏆 Top 10 Live Leaderboard</h3>
                                ${(srv && srv.top_10 && srv.top_10.length) ? srv.top_10.map((row, idx) => `
                                    <div class="p-2.5 rounded-xl bg-slate-50 flex justify-between font-bold">
                                        <span>#${idx + 1} ${E()(row.student_name)}</span>
                                        <span class="text-blue-700 font-black">${row.score} (${row.accuracy_pct}%)</span>
                                    </div>`).join("") : `<div class="text-slate-500 font-bold">Syncing live leaderboard...</div>`}
                            </div>
                        </div>
                    </div>
                </div>`;
            return;
        }

        // 4. SOLUTION REVIEW & MISTAKE BANK
        const sm = st.summary;
        const f = st.reviewFilter;
        const rows = sm.detailed.filter(d => f === "all" || d.outcome === f);
        root.innerHTML = `
            <div class="bg-[#0b4f8a] text-white px-4 py-3 flex flex-wrap justify-between items-center gap-2 shadow shrink-0">
                <div class="font-black text-sm">📖 Solutions &amp; Mistake Bank (${rows.length})</div>
                <div class="flex gap-1.5">
                    <button onclick="RajCBT.toggleLang()" class="px-2.5 py-1 rounded-lg bg-white/15 text-white font-black text-xs border border-white/30 cursor-pointer">${st.lang === "en" ? "EN → हिं" : "हिं → EN"}</button>
                    <button onclick="RajCBT.backToResult()" class="px-3 py-1 rounded-lg bg-white text-slate-900 font-black text-xs border-0 cursor-pointer">← Score Card</button>
                </div>
            </div>
            <div class="bg-sky-50 px-4 py-2 border-b border-sky-200 flex gap-1.5 overflow-x-auto shrink-0">
                ${[["all", "All"], ["correct", "✓ Correct"], ["wrong", "✕ Wrong"], ["unattempted", "⏭ Skipped"]].map(([k, l]) =>
                    `<button onclick="RajCBT.openSolutionReview('${k}')" class="px-3 py-1 rounded-lg text-xs font-black border cursor-pointer ${f === k ? "bg-blue-600 text-white border-blue-700" : "bg-white text-slate-700 border-sky-200"}">${l}</button>`
                ).join("")}
            </div>
            <div class="flex-1 overflow-y-auto p-4 sm:p-6">
                <div class="max-w-3xl mx-auto space-y-4">
                    ${rows.map((d, idx) => {
                        const opts = _qOpts(d.q);
                        const badgeCls = d.outcome === "correct" ? "bg-emerald-100 text-emerald-800" : (d.outcome === "wrong" ? "bg-rose-100 text-rose-800" : "bg-slate-200 text-slate-700");
                        return `
                        <div class="bg-white rounded-2xl p-5 shadow-sm border border-sky-200 space-y-3 text-xs sm:text-sm">
                            <div class="flex justify-between items-center">
                                <span class="font-black text-blue-700">Q${idx + 1} • ${E()(d.secName)}</span>
                                <span class="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${badgeCls}">${d.outcome}</span>
                            </div>
                            <div class="font-bold text-slate-900 whitespace-pre-wrap">${E()(_qText(d.q))}</div>
                            <div class="space-y-1.5">
                                ${opts.map((ot, i) => {
                                    const isCorr = i === Number(d.q.correct_index);
                                    const isSel = i === d.selected;
                                    let cls = "bg-slate-50 border-slate-200";
                                    if (isCorr) cls = "bg-emerald-50 border-emerald-500 text-emerald-900";
                                    else if (isSel && !isCorr) cls = "bg-rose-50 border-rose-500 text-rose-900";
                                    return `<div class="p-2.5 rounded-xl border font-bold text-xs flex justify-between">
                                        <span>${String.fromCharCode(65 + i)}. ${E()(ot)}</span>
                                        <span>${isCorr ? "✅ Correct" : (isSel ? "❌ Your Pick" : "")}</span>
                                    </div>`;
                                }).join("")}
                            </div>
                            <div class="p-3 rounded-xl bg-sky-50 border border-sky-200 text-xs">
                                <div class="font-black text-sky-900 mb-1">💡 Solution:</div>
                                <div class="font-semibold text-slate-700 whitespace-pre-wrap">${E()(_qSol(d.q))}</div>
                            </div>
                        </div>`;
                    }).join("") || `<div class="bg-white rounded-2xl p-8 text-center font-bold text-slate-500">No questions in this filter.</div>`}
                </div>
            </div>`;
    }

    function backToResult() {
        st.phase = "result";
        render();
    }

    return {
        startExam,
        beginLiveTest,
        selectOption,
        clearResponse,
        saveAndNext,
        jumpTo,
        switchSection,
        toggleLang,
        toggleMobilePalette,
        promptSubmit,
        finalizeAndSubmit,
        openSolutionReview,
        backToResult,
        exportResultJson,
        close
    };
})();
