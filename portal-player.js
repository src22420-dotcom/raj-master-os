// =========================================================================
// RAJ PROJECT — MASTER CONTROL OS | FILE 20/22: portal-player.js
// 100% Borderless Dual HD Player (YouTube Error 153 Fix + HLS.js Live)
// + 96% Transparent Auto-Hide Overlay + Floating Quality Menu (1080p-144p)
// + Watch Progress Sync + Edge-to-Edge Borderless PDF Viewer (✖ Only)
// =========================================================================

window.RajPlayer = (function () {
    const YT_QUALITY_MAP = [
        { key: "default", label: "Auto" },
        { key: "hd1080", label: "1080p HD" },
        { key: "hd720", label: "720p HD" },
        { key: "large", label: "480p" },
        { key: "medium", label: "360p" },
        { key: "small", label: "240p" },
        { key: "tiny", label: "144p" }
    ];

    const st = {
        isOpen: false,
        mode: "",              // "youtube" | "hls"
        streamInfo: null,
        cfg: {},
        ytApiPromise: null,
        ytPlayer: null,
        hls: null,
        hlsRetries: 0,
        playing: false,
        duration: 0,
        currentTime: 0,
        speeds: [0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0],
        speedIdx: 2,
        hideTimer: null,
        tickTimer: null,
        lastSyncTs: 0,
        overlayVisible: true,
        resumeKey: ""
    };

    const $ = (id) => document.getElementById(id);

    function fmtTime(sec) {
        const s = Math.max(0, Math.floor(Number(sec) || 0));
        const h = Math.floor(s / 3600);
        const m = Math.floor((s % 3600) / 60);
        const r = s % 60;
        const mm = String(m).padStart(2, "0");
        const rr = String(r).padStart(2, "0");
        return h > 0 ? `${h}:${mm}:${rr}` : `${mm}:${rr}`;
    }

    function setSpinner(show) {
        const el = $("rajPlayerSpinner");
        if (el) el.classList.toggle("hidden", !show);
    }

    // =====================================================================
    // YOUTUBE IFRAME API LOADER (SINGLETON, STRICT REFERRER POLICY)
    // =====================================================================
    function ensureYouTubeApi() {
        if (window.YT && window.YT.Player) return Promise.resolve();
        if (st.ytApiPromise) return st.ytApiPromise;

        st.ytApiPromise = new Promise((resolve, reject) => {
            const prevCb = window.onYouTubeIframeAPIReady;
            window.onYouTubeIframeAPIReady = () => {
                if (typeof prevCb === "function") try { prevCb(); } catch {}
                resolve();
            };
            const tag = document.createElement("script");
            tag.src = "https://www.youtube.com/iframe_api";
            tag.async = true;
            tag.referrerPolicy = "strict-origin-when-cross-origin";
            tag.onerror = () => reject(new Error("YouTube IFrame API load failed"));
            document.head.appendChild(tag);
            setTimeout(() => {
                if (window.YT && window.YT.Player) resolve();
            }, 6000);
        });
        return st.ytApiPromise;
    }

    function extractYtId(raw) {
        const s = String(raw || "").trim();
        const m = s.match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([A-Za-z0-9_-]{11})/);
        return m ? m[1] : s;
    }

    // =====================================================================
    // OPEN BORDERLESS HD PLAYER (YOUTUBE OR HLS/MP4)
    // =====================================================================
    async function open(streamInfo, playerCfg = {}) {
        if (!streamInfo || !streamInfo.stream_source) {
            return RajPortal.toast("No playable stream source found", "error");
        }

        cleanupEngines();

        st.isOpen = true;
        st.streamInfo = streamInfo;
        st.cfg = playerCfg || {};
        st.mode = streamInfo.stream_type === "youtube" ? "youtube" : "hls";
        st.speeds = Array.isArray(st.cfg.allowed_speeds) && st.cfg.allowed_speeds.length
            ? st.cfg.allowed_speeds
            : [0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0];
        st.speedIdx = Math.max(0, st.speeds.indexOf(1.0));
        st.duration = 0;
        st.currentTime = 0;
        st.playing = false;
        st.hlsRetries = 0;
        st.lastSyncTs = 0;
        st.resumeKey = `raj_resume_${RajPortal.state.coaching?.slug || "def"}_${streamInfo.lecture_id || "vid"}`;

        // Update UI headers & attached PDF buttons
        $("rajPlayerTitle").textContent = streamInfo.title || "HD Class";
        $("rajBtnSpeed").textContent = `${st.speeds[st.speedIdx]}x`;
        $("rajBtnQuality").textContent = "HD";
        $("rajStreamBadge").textContent = st.mode === "youtube" ? "YT HD STREAM" : "LIVE HLS HD";
        $("rajSeekSlider").value = 0;
        $("rajTimeCur").textContent = "00:00";
        $("rajTimeDur").textContent = "00:00";
        $("rajQualityMenu").classList.add("hidden");

        $("rajBtnPdf1").classList.toggle("hidden", !streamInfo.pdf1_url);
        $("rajBtnPdf2").classList.toggle("hidden", !streamInfo.pdf2_url);

        const modal = $("rajBorderlessPlayerModal");
        modal.classList.remove("hidden");
        document.body.style.overflow = "hidden";
        showOverlay(true);
        setSpinner(true);

        const savedPos = parseInt(localStorage.getItem(st.resumeKey) || "0", 10) || 0;

        if (st.mode === "youtube") {
            await mountYouTube(extractYtId(streamInfo.stream_source), savedPos);
        } else {
            mountHlsOrMp4(streamInfo.stream_source, savedPos);
        }

        startTickLoop();
    }

    async function mountYouTube(videoId, startSec) {
        const ytHost = $("rajYtHost");
        const vidEl = $("rajHlsVideo");
        vidEl.classList.add("hidden");
        ytHost.classList.remove("hidden");
        ytHost.innerHTML = `<div id="rajYtInner" class="w-full h-full"></div>`;

        try {
            await ensureYouTubeApi();
        } catch (err) {
            setSpinner(false);
            return RajPortal.toast(err.message || "YouTube engine failed to load", "error");
        }

        const isHttpOrigin = /^https?:$/i.test(window.location.protocol) && window.location.origin && window.location.origin !== "null";
        const playerVars = {
            autoplay: 1,
            controls: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            modestbranding: 1,
            rel: 0,
            playsinline: 1,
            enablejsapi: 1,
            start: startSec > 5 ? startSec : 0
        };
        if (isHttpOrigin) {
            playerVars.origin = window.location.origin;
            playerVars.widget_referrer = window.location.href;
        }

        st.ytPlayer = new window.YT.Player("rajYtInner", {
            width: "100%",
            height: "100%",
            videoId,
            host: "https://www.youtube.com",
            playerVars,
            events: {
                onReady: (ev) => {
                    // Enforce strict referrerPolicy on iframe node to permanently prevent Error 153
                    try {
                        const iframe = ev.target.getIframe();
                        if (iframe) {
                            iframe.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
                            iframe.setAttribute("allow", "autoplay; encrypted-media; picture-in-picture; fullscreen");
                            iframe.style.width = "100%";
                            iframe.style.height = "100%";
                            iframe.style.border = "0";
                        }
                    } catch {}

                    setSpinner(false);
                    const defQ = st.cfg.default_quality || "hd1080";
                    try { ev.target.setPlaybackQuality(defQ); } catch {}
                    try { ev.target.playVideo(); } catch {}
                    renderQualityMenu();
                },
                onStateChange: (ev) => {
                    const YTState = window.YT.PlayerState;
                    if (ev.data === YTState.PLAYING) {
                        st.playing = true;
                        setSpinner(false);
                        $("rajBtnPlayPause").textContent = "⏸";
                        scheduleOverlayHide();
                    } else if (ev.data === YTState.PAUSED) {
                        st.playing = false;
                        $("rajBtnPlayPause").textContent = "▶";
                        showOverlay(false);
                    } else if (ev.data === YTState.BUFFERING) {
                        setSpinner(true);
                    } else if (ev.data === YTState.ENDED) {
                        st.playing = false;
                        $("rajBtnPlayPause").textContent = "↻";
                        localStorage.removeItem(st.resumeKey);
                        syncWatchProgress(true);
                        showOverlay(false);
                    }
                },
                onError: (ev) => {
                    setSpinner(false);
                    const code = ev && ev.data;
                    const msgMap = {
                        100: "Video removed or unavailable.",
                        101: "Owner disabled embedding for this video.",
                        150: "Embedding restricted on this video.",
                        153: "Referrer blocked (Error 153) — open via HTTPS GitHub Pages domain."
                    };
                    RajPortal.toast(msgMap[code] || `Playback error (Code ${code})`, "error");
                }
            }
        });
    }

    function mountHlsOrMp4(streamUrl, startSec) {
        const ytHost = $("rajYtHost");
        const video = $("rajHlsVideo");
        ytHost.classList.add("hidden");
        ytHost.innerHTML = "";
        video.classList.remove("hidden");
        video.controls = false;

        const onReadyPlay = () => {
            setSpinner(false);
            if (startSec > 5 && isFinite(video.duration) && startSec < video.duration - 10) {
                video.currentTime = startSec;
            }
            video.playbackRate = st.speeds[st.speedIdx] || 1.0;
            video.play().catch(() => {
                st.playing = false;
                $("rajBtnPlayPause").textContent = "▶";
                showOverlay(false);
            });
        };

        video.onplay = () => {
            st.playing = true;
            setSpinner(false);
            $("rajBtnPlayPause").textContent = "⏸";
            scheduleOverlayHide();
        };
        video.onpause = () => {
            st.playing = false;
            $("rajBtnPlayPause").textContent = "▶";
            showOverlay(false);
        };
        video.onwaiting = () => setSpinner(true);
        video.onplaying = () => setSpinner(false);
        video.onended = () => {
            st.playing = false;
            $("rajBtnPlayPause").textContent = "↻";
            localStorage.removeItem(st.resumeKey);
            syncWatchProgress(true);
            showOverlay(false);
        };

        const isM3u8 = /\.m3u8(\?|$)/i.test(streamUrl) || streamUrl.includes("/stream?url=");

        if (isM3u8 && window.Hls && window.Hls.isSupported()) {
            const hls = new window.Hls({
                enableWorker: true,
                lowLatencyMode: false,
                backBufferLength: 60,
                maxBufferLength: 30,
                fragLoadingMaxRetry: 4,
                manifestLoadingMaxRetry: 3
            });
            st.hls = hls;
            hls.loadSource(streamUrl);
            hls.attachMedia(video);
            hls.on(window.Hls.Events.MANIFEST_PARSED, () => {
                renderQualityMenu();
                onReadyPlay();
            });
            hls.on(window.Hls.Events.LEVEL_SWITCHED, (_e, data) => {
                const lvl = hls.levels && hls.levels[data.level];
                if (lvl && lvl.height) {
                    $("rajBtnQuality").textContent = hls.autoLevelEnabled ? `Auto (${lvl.height}p)` : `${lvl.height}p`;
                }
            });
            hls.on(window.Hls.Events.ERROR, (_e, data) => {
                if (!data || !data.fatal) return;
                st.hlsRetries += 1;
                if (st.hlsRetries <= 3) {
                    if (data.type === window.Hls.ErrorTypes.NETWORK_ERROR) {
                        hls.startLoad();
                        return;
                    }
                    if (data.type === window.Hls.ErrorTypes.MEDIA_ERROR) {
                        hls.recoverMediaError();
                        return;
                    }
                }
                setSpinner(false);
                RajPortal.toast("HLS stream connection lost. Retry or switch proxy.", "error");
            });
        } else {
            // Native Safari/iOS HLS or direct MP4
            video.src = streamUrl;
            video.onloadedmetadata = () => {
                renderQualityMenu();
                onReadyPlay();
            };
            video.onerror = () => {
                setSpinner(false);
                RajPortal.toast("Video stream failed to load.", "error");
            };
        }
    }

    // =====================================================================
    // PLAYBACK CONTROLS, QUALITY MENU, SPEED, FULLSCREEN & OVERLAY AUTO-HIDE
    // =====================================================================
    function _stopProp(ev) {
        if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
    }

    function showOverlay(autoHideLater = true) {
        st.overlayVisible = true;
        $("rajPlayerOverlay")?.classList.remove("ui-hidden");
        clearTimeout(st.hideTimer);
        if (autoHideLater && st.playing) scheduleOverlayHide();
    }

    function hideOverlay() {
        st.overlayVisible = false;
        $("rajPlayerOverlay")?.classList.add("ui-hidden");
        $("rajQualityMenu")?.classList.add("hidden");
        clearTimeout(st.hideTimer);
    }

    function scheduleOverlayHide() {
        clearTimeout(st.hideTimer);
        const ms = Math.max(1200, Number(st.cfg.transparent_auto_hide_ms) || 3000);
        st.hideTimer = setTimeout(() => {
            if (st.playing) hideOverlay();
        }, ms);
    }

    function toggleOverlay() {
        if (st.overlayVisible) hideOverlay();
        else showOverlay(true);
    }

    function pokeOverlay(ev) {
        if (ev && ev.target && ev.target.id === "rajPlayerOverlay") {
            hideOverlay();
            return;
        }
        showOverlay(true);
    }

    function togglePlay(ev) {
        _stopProp(ev);
        if (st.mode === "youtube" && st.ytPlayer) {
            if (st.playing) st.ytPlayer.pauseVideo();
            else st.ytPlayer.playVideo();
        } else {
            const v = $("rajHlsVideo");
            if (v) {
                if (v.paused) v.play().catch(() => {});
                else v.pause();
            }
        }
        showOverlay(true);
    }

    function seekBy(deltaSec, ev) {
        _stopProp(ev);
        const target = Math.max(0, Math.min(st.duration || 999999, (st.currentTime || 0) + Number(deltaSec)));
        if (st.mode === "youtube" && st.ytPlayer && typeof st.ytPlayer.seekTo === "function") {
            st.ytPlayer.seekTo(target, true);
        } else {
            const v = $("rajHlsVideo");
            if (v) v.currentTime = target;
        }
        st.currentTime = target;
        updateSeekUi();
        showOverlay(true);
    }

    function seekToPercent(pct, ev) {
        _stopProp(ev);
        if (!st.duration || st.duration <= 0) return;
        const sec = (Number(pct) / 100) * st.duration;
        if (st.mode === "youtube" && st.ytPlayer && typeof st.ytPlayer.seekTo === "function") {
            st.ytPlayer.seekTo(sec, true);
        } else {
            const v = $("rajHlsVideo");
            if (v) v.currentTime = sec;
        }
        st.currentTime = sec;
        $("rajTimeCur").textContent = fmtTime(sec);
        showOverlay(true);
    }

    function cycleSpeed(ev) {
        _stopProp(ev);
        st.speedIdx = (st.speedIdx + 1) % st.speeds.length;
        const rate = st.speeds[st.speedIdx];
        $("rajBtnSpeed").textContent = `${rate}x`;
        if (st.mode === "youtube" && st.ytPlayer && typeof st.ytPlayer.setPlaybackRate === "function") {
            try { st.ytPlayer.setPlaybackRate(rate); } catch {}
        } else {
            const v = $("rajHlsVideo");
            if (v) v.playbackRate = rate;
        }
        showOverlay(true);
    }

    function renderQualityMenu() {
        const menu = $("rajQualityMenu");
        if (!menu) return;

        if (st.mode === "hls" && st.hls && Array.isArray(st.hls.levels) && st.hls.levels.length > 0) {
            const curLvl = st.hls.autoLevelEnabled ? -1 : st.hls.currentLevel;
            const items = [{ idx: -1, label: "Auto (Best)" }];
            st.hls.levels.forEach((lvl, idx) => {
                const lbl = lvl.height ? `${lvl.height}p` : `Level ${idx + 1}`;
                items.push({ idx, label: lbl });
            });
            items.sort((a, b) => (a.idx === -1 ? -1 : (b.idx === -1 ? 1 : (st.hls.levels[b.idx].height || 0) - (st.hls.levels[a.idx].height || 0))));

            menu.innerHTML = items.map(it => `
                <button onclick="RajPlayer.setQuality(${it.idx}, event)"
                        class="text-left px-3 py-1.5 rounded-xl text-xs font-black border-0 cursor-pointer ${curLvl === it.idx ? "bg-sky-600 text-white" : "bg-transparent text-white/90 hover:bg-white/15"}">
                    ${it.label}
                </button>`).join("");
            return;
        }

        if (st.mode === "youtube") {
            menu.innerHTML = YT_QUALITY_MAP.map(q => `
                <button onclick="RajPlayer.setQuality('${q.key}', event)"
                        class="text-left px-3 py-1.5 rounded-xl text-xs font-black border-0 cursor-pointer bg-transparent text-white/90 hover:bg-sky-600">
                    ${q.label}
                </button>`).join("");
            return;
        }

        menu.innerHTML = `<div class="px-3 py-1.5 text-[11px] font-bold text-white/80">Auto HD</div>`;
    }

    function toggleQualityMenu(ev) {
        _stopProp(ev);
        renderQualityMenu();
        $("rajQualityMenu")?.classList.toggle("hidden");
        clearTimeout(st.hideTimer);
    }

    function setQuality(val, ev) {
        _stopProp(ev);
        if (st.mode === "hls" && st.hls) {
            const lvlIdx = Number(val);
            st.hls.currentLevel = lvlIdx;
            const lbl = lvlIdx === -1 ? "Auto" : `${st.hls.levels[lvlIdx]?.height || "HD"}p`;
            $("rajBtnQuality").textContent = lbl;
            RajPortal.toast(`Quality: ${lbl}`, "info");
        } else if (st.mode === "youtube" && st.ytPlayer) {
            try {
                if (typeof st.ytPlayer.setPlaybackQualityRange === "function") {
                    st.ytPlayer.setPlaybackQualityRange(val, val);
                }
                if (typeof st.ytPlayer.setPlaybackQuality === "function") {
                    st.ytPlayer.setPlaybackQuality(val);
                }
            } catch {}
            const found = YT_QUALITY_MAP.find(x => x.key === val);
            $("rajBtnQuality").textContent = found ? found.label.replace(" HD", "") : "HD";
            RajPortal.toast(`Quality requested: ${found ? found.label : val}`, "info");
        }
        $("rajQualityMenu")?.classList.add("hidden");
        scheduleOverlayHide();
    }

    async function toggleFullscreen(ev) {
        _stopProp(ev);
        const modal = $("rajBorderlessPlayerModal");
        if (!modal) return;
        try {
            if (!document.fullscreenElement) {
                if (modal.requestFullscreen) await modal.requestFullscreen();
                else if (modal.webkitRequestFullscreen) modal.webkitRequestFullscreen();
                if (screen.orientation && screen.orientation.lock) {
                    screen.orientation.lock("landscape").catch(() => {});
                }
            } else {
                if (document.exitFullscreen) await document.exitFullscreen();
                if (screen.orientation && screen.orientation.unlock) {
                    try { screen.orientation.unlock(); } catch {}
                }
            }
        } catch {}
        showOverlay(true);
    }

    // =====================================================================
    // PROGRESS TICK LOOP & WATCH ANALYTICS SYNC (POINT 64)
    // =====================================================================
    function updateSeekUi() {
        $("rajTimeCur").textContent = fmtTime(st.currentTime);
        $("rajTimeDur").textContent = fmtTime(st.duration);
        if (st.duration > 0) {
            $("rajSeekSlider").value = Math.min(100, (st.currentTime / st.duration) * 100);
        }
    }

    function startTickLoop() {
        clearInterval(st.tickTimer);
        st.tickTimer = setInterval(() => {
            if (!st.isOpen) return;
            if (st.mode === "youtube" && st.ytPlayer && typeof st.ytPlayer.getCurrentTime === "function") {
                st.currentTime = Number(st.ytPlayer.getCurrentTime()) || 0;
                st.duration = Number(st.ytPlayer.getDuration()) || 0;
            } else {
                const v = $("rajHlsVideo");
                if (v) {
                    st.currentTime = Number(v.currentTime) || 0;
                    st.duration = isFinite(v.duration) ? Number(v.duration) : 0;
                }
            }
            updateSeekUi();

            if (st.currentTime > 5 && st.resumeKey) {
                localStorage.setItem(st.resumeKey, String(Math.floor(st.currentTime)));
            }
            const now = Date.now();
            if (st.playing && (now - st.lastSyncTs) >= 15000) {
                st.lastSyncTs = now;
                syncWatchProgress(false);
            }
        }, 500);
    }

    function syncWatchProgress(force = false) {
        if (!st.streamInfo || !RajPortal.state.coaching) return;
        const uid = RajPortal.state.user?.uid;
        if (!uid) return;
        if (!force && st.currentTime < 5) return;

        RajPortal.api(`/api/v1/public/${encodeURIComponent(RajPortal.state.coaching.slug)}/watch-progress`, "POST", {
            user_id: uid,
            lecture_id: st.streamInfo.lecture_id || "",
            course_id: RajPortal.state.selCourse?.course_id || "",
            title: st.streamInfo.title || "",
            position_sec: Math.floor(st.currentTime || 0),
            duration_sec: Math.floor(st.duration || 0)
        }).catch(() => {});
    }

    function cleanupEngines() {
        clearInterval(st.tickTimer);
        clearTimeout(st.hideTimer);
        if (st.hls) {
            try { st.hls.destroy(); } catch {}
            st.hls = null;
        }
        if (st.ytPlayer) {
            try { st.ytPlayer.destroy(); } catch {}
            st.ytPlayer = null;
        }
        const v = $("rajHlsVideo");
        if (v) {
            try { v.pause(); v.removeAttribute("src"); v.load(); } catch {}
        }
        const ytHost = $("rajYtHost");
        if (ytHost) ytHost.innerHTML = "";
    }

    function close() {
        syncWatchProgress(true);
        cleanupEngines();
        st.isOpen = false;
        st.playing = false;
        if (document.fullscreenElement && document.exitFullscreen) {
            document.exitFullscreen().catch(() => {});
        }
        $("rajBorderlessPlayerModal")?.classList.add("hidden");
        document.body.style.overflow = "";
    }

    // =====================================================================
    // 100% BORDERLESS EDGE-TO-EDGE PDF VIEWER (ONLY CLOSE '✖' BUTTON)
    // =====================================================================
    function openAttachedPdf(num) {
        const url = num === 2 ? st.streamInfo?.pdf2_url : st.streamInfo?.pdf1_url;
        if (!url) return RajPortal.toast("PDF not attached", "warning");
        if (st.playing) togglePlay();
        openPdf(url);
    }

    function openPdf(url) {
        if (!url) return;
        let finalUrl = String(url).trim();
        // Convert direct Drive /view links cleanly into /preview for borderless embedding
        const drvM = finalUrl.match(/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]+)/i);
        if (drvM) {
            finalUrl = `https://drive.google.com/file/d/${drvM[1]}/preview`;
        } else if (!finalUrl.includes("drive.google.com") && !finalUrl.includes("docs.google.com") && /\.pdf(\?|$)/i.test(finalUrl)) {
            finalUrl = `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(finalUrl)}`;
        }
        const iframe = $("rajPdfIframe");
        if (iframe) iframe.src = finalUrl;
        $("rajBorderlessPdfModal")?.classList.remove("hidden");
        document.body.style.overflow = "hidden";
    }

    function closePdf() {
        const iframe = $("rajPdfIframe");
        if (iframe) iframe.src = "about:blank";
        $("rajBorderlessPdfModal")?.classList.add("hidden");
        if (!st.isOpen) document.body.style.overflow = "";
    }

    // Block right-click menu on player surface + keyboard shortcuts
    document.addEventListener("contextmenu", (e) => {
        if (st.isOpen && e.target.closest("#rajBorderlessPlayerModal")) e.preventDefault();
    });

    document.addEventListener("keydown", (e) => {
        if (!$("rajBorderlessPdfModal")?.classList.contains("hidden") && e.key === "Escape") {
            return closePdf();
        }
        if (!st.isOpen) return;
        if (e.key === "Escape") close();
        else if (e.key === " " || e.key.toLowerCase() === "k") { e.preventDefault(); togglePlay(); }
        else if (e.key === "ArrowLeft") { e.preventDefault(); seekBy(-10); }
        else if (e.key === "ArrowRight") { e.preventDefault(); seekBy(10); }
        else if (e.key.toLowerCase() === "f") { e.preventDefault(); toggleFullscreen(); }
    });

    return {
        open,
        close,
        toggleOverlay,
        pokeOverlay,
        togglePlay,
        seekBy,
        seekToPercent,
        cycleSpeed,
        toggleQualityMenu,
        setQuality,
        toggleFullscreen,
        openAttachedPdf,
        openPdf,
        closePdf
    };
})();
