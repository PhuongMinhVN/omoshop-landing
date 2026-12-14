(function (global) {
  "use strict";

  function normalizeVi(str) {
    return String(str || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .toLowerCase()
      .trim();
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function injectStyles() {
    if (document.getElementById("pmvn-orbit-styles")) return;
    const style = document.createElement("style");
    style.id = "pmvn-orbit-styles";
    style.textContent = [
      ".pmvn-cosmos-search{box-shadow:0 24px 64px -12px rgba(0,0,0,.78),0 0 42px rgba(20,184,166,.18),inset 0 1px 0 rgba(255,255,255,.08)}",
      ".pmvn-cosmos-search:focus-within{box-shadow:0 26px 70px -10px rgba(0,0,0,.85),0 0 54px rgba(45,212,191,.28),inset 0 1px 0 rgba(255,255,255,.14)}",
      ".pmvn-orbit-pill{position:absolute;top:50%;left:50%;will-change:transform,opacity;transition:border-color 180ms ease,box-shadow 180ms ease,background-color 180ms ease}",
      ".pmvn-orbit-pill > span:first-child{transition:transform 240ms cubic-bezier(0.22,1,0.36,1),box-shadow 240ms ease,border-color 240ms ease}",
      ".pmvn-orbit-pill:hover,.pmvn-orbit-pill.is-active{z-index:35;border-color:rgba(245,158,11,.88);background-color:rgba(11,34,40,.96);box-shadow:0 16px 38px rgba(0,0,0,.68),0 0 24px rgba(245,158,11,.28),0 0 12px rgba(45,212,191,.2)}",
      ".pmvn-orbit-pill.is-zooming{z-index:60 !important}",
      ".pmvn-orbit-pill.is-zooming > span:first-child{transform:scale(1.48) !important;border-color:rgba(251,191,36,.95) !important;box-shadow:0 0 28px rgba(45,212,191,.72),0 0 46px rgba(245,158,11,.45) !important}",
      ".pmvn-modal-backdrop{background:rgba(2,8,10,.76);backdrop-filter:blur(8px);transition:opacity 260ms cubic-bezier(0.22,1,0.36,1)}",
      "#pfm-panel{will-change:transform,opacity}",
      "@keyframes pmvnOrbRipple{0%{transform:translate(-50%,-50%) scale(.55);opacity:.9}100%{transform:translate(-50%,-50%) scale(3.1);opacity:0}}",
      ".pmvn-orb-ripple{position:fixed;border-radius:9999px;pointer-events:none;z-index:55;border:2px solid rgba(45,212,191,.85);box-shadow:0 0 22px rgba(45,212,191,.5),inset 0 0 14px rgba(245,158,11,.35);animation:pmvnOrbRipple 440ms cubic-bezier(0.16,1,0.3,1) forwards}",
      "@media (prefers-reduced-motion:reduce){.pmvn-orb-ripple{animation:none !important;opacity:0 !important}.pmvn-orbit-pill > span:first-child,.pmvn-modal-backdrop,#pfm-panel{transition:none !important}}"
    ].join("");
    document.head.appendChild(style);
  }

  global.initPmvnProductOrbit = function (config) {
    injectStyles();

    const heroRoot = document.getElementById(config.heroRootId || "pmvn-orbit-hero-root");
    const matrixRoot = document.getElementById(config.matrixRootId || "pmvn-orbit-matrix-root");
    if (!heroRoot) return;

    const features = Array.isArray(config.features) ? config.features : [];
    const liveCount = features.filter(function (f) { return f.status !== "roadmap"; }).length;
    const roadmapCount = features.filter(function (f) { return f.status === "roadmap"; }).length;
    const featureById = Object.create(null);
    features.forEach(function (f) { featureById[f.id] = f; });

    const ctaButtons = []
      .concat(config.primaryCta ? [Object.assign({ variant: "primary" }, config.primaryCta)] : [])
      .concat(config.secondaryCta ? [Object.assign({ variant: "secondary" }, config.secondaryCta)] : [])
      .concat(config.tertiaryCta ? [Object.assign({ variant: "outline" }, config.tertiaryCta)] : []);

    function renderCtaLink(cta) {
      let cls = "inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold transition-all ";
      if (cta.variant === "primary") {
        cls += "bg-gradient-to-r from-[#0b6b61] to-[#14b8a6] hover:brightness-110 text-white shadow-[0_0_20px_rgba(20,184,166,0.35)]";
      } else if (cta.variant === "secondary") {
        cls += "bg-gradient-to-r from-amber-400 to-[#d4a037] hover:brightness-110 text-slate-950 font-extrabold";
      } else {
        cls += "border border-teal-400/30 bg-[#071a20]/85 hover:border-amber-400/60 text-teal-100";
      }
      const attrs = [
        'href="' + escapeHtml(cta.href || "#contact") + '"',
        cta.external ? 'target="_blank" rel="noopener noreferrer"' : "",
        cta.download ? 'download="' + escapeHtml(cta.download) + '"' : ""
      ].filter(Boolean).join(" ");
      return '<a ' + attrs + ' class="' + cls + '"><i data-lucide="' + escapeHtml(cta.icon || "arrow-right") + '" class="w-3.5 h-3.5 shrink-0"></i><span>' + escapeHtml(cta.label) + "</span></a>";
    }

    heroRoot.innerHTML =
      '<section id="product-hub" class="relative min-h-[100svh] pt-20 pb-6 px-4 sm:px-6 flex flex-col justify-between bg-[#03090b] text-slate-100 overflow-hidden">' +
        '<canvas id="product-cosmos-canvas" aria-hidden="true" class="absolute inset-0 w-full h-full pointer-events-none"></canvas>' +
        '<div aria-hidden="true" class="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#051013] to-transparent"></div>' +
        '<div class="h-1 relative z-10"></div>' +
        '<div class="relative z-20 max-w-6xl w-full mx-auto my-auto flex flex-col items-center">' +
          '<div id="product-orbital-stage" class="relative w-full lg:min-h-[590px] flex flex-col items-center justify-center py-2 lg:py-0">' +
            '<div class="relative z-40 w-full max-w-[560px] flex flex-col items-center text-center">' +
              '<div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#06181c]/85 backdrop-blur-md border border-teal-400/30 text-[10px] sm:text-[11px] font-semibold tracking-wider text-teal-200 uppercase mb-2.5">' +
                '<span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>' +
                '<span>PMS - Lead the future !</span>' +
                '<span class="text-white/25">•</span>' +
                '<span class="font-mono text-amber-300">' + escapeHtml(config.port || "") + "</span>" +
              "</div>" +
              '<h1 class="text-2xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight text-white leading-[1.16] drop-shadow">' +
                escapeHtml(config.productName) +
              "</h1>" +
              '<p class="text-[11px] sm:text-xs font-semibold text-amber-200/90 mt-1.5">' +
                "Dữ liệu nội bộ — Dữ liệu của bạn là của bạn" +
              "</p>" +
              '<p class="text-xs sm:text-[13px] text-slate-300/85 mt-1 max-w-lg leading-relaxed">' +
                escapeHtml(config.subtitle) +
              "</p>" +
              '<div class="relative w-full mt-4">' +
                '<form id="product-search-form" autocomplete="off" class="pmvn-cosmos-search w-full rounded-full bg-[#07181c]/88 backdrop-blur-xl border border-teal-400/30 focus-within:border-teal-300/75 px-3.5 sm:px-5 h-12 sm:h-14 flex items-center gap-2.5 transition-all">' +
                  '<i data-lucide="sparkles" class="w-4 h-4 text-teal-400 shrink-0"></i>' +
                  '<input id="product-feature-search" type="text" placeholder="Tìm tính năng của ' + escapeHtml(config.shortTitle || config.productName) + '..." class="flex-1 min-w-0 bg-transparent text-xs sm:text-sm text-white placeholder-slate-400 outline-none" />' +
                  '<button id="product-search-clear" type="button" class="hidden w-6 h-6 rounded-full hover:bg-white/10 text-slate-400 hover:text-white items-center justify-center shrink-0"><i data-lucide="x" class="w-3.5 h-3.5"></i></button>' +
                  '<button type="submit" class="w-8 h-8 rounded-full bg-gradient-to-r from-[#0b6b61] to-[#14b8a6] text-white flex items-center justify-center shrink-0"><i data-lucide="search" class="w-3.5 h-3.5"></i></button>' +
                "</form>" +
                '<div id="product-search-dropdown" class="hidden absolute left-0 right-0 top-[60px] rounded-2xl bg-[#07171c]/95 backdrop-blur-xl border border-teal-400/25 shadow-2xl shadow-black/80 overflow-hidden text-left z-50">' +
                  '<div id="product-search-results" class="max-h-[300px] overflow-y-auto divide-y divide-white/10"></div>' +
                "</div>" +
              "</div>" +
              '<div id="product-filter-pills" class="mt-3 flex flex-wrap items-center justify-center gap-1.5">' +
                '<button type="button" data-fmode="all" class="pmvn-fmode px-3 py-1 rounded-full text-[11px] font-bold bg-[#0b6b61] text-white border border-teal-400/30 transition-colors">Tất cả (' + features.length + ")</button>" +
                '<button type="button" data-fmode="live" class="pmvn-fmode px-3 py-1 rounded-full text-[11px] font-semibold bg-[#07181c]/80 text-slate-300 border border-white/15 hover:border-teal-400/40 transition-colors">Đã hoàn thiện (' + liveCount + ")</button>" +
                '<button type="button" data-fmode="roadmap" class="pmvn-fmode px-3 py-1 rounded-full text-[11px] font-semibold bg-[#07181c]/80 text-slate-300 border border-white/15 hover:border-amber-400/40 transition-colors">Sắp cập nhật (' + roadmapCount + ")</button>" +
                '<button id="product-orbit-toggle" type="button" class="hidden lg:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#07181c]/80 text-teal-200 border border-teal-400/25 hover:border-amber-400/60 transition-colors"><i data-lucide="pause" class="w-3 h-3"></i><span>Dừng xoay</span></button>' +
              "</div>" +
              '<p id="product-telemetry-strip" class="hidden lg:block mt-2.5 text-xs text-slate-300/85 font-medium min-h-[20px]">Chạm vào các tính năng xoay quanh địa cầu để xem phân tích chi tiết</p>' +
              (ctaButtons.length ? '<div class="mt-3.5 flex flex-wrap items-center justify-center gap-2">' + ctaButtons.map(renderCtaLink).join("") + "</div>" : "") +
            "</div>" +
            '<div id="product-orbit-nodes" class="hidden lg:block absolute inset-0 pointer-events-none z-20"></div>' +
            '<div id="product-mobile-orbit-stage" class="lg:hidden relative w-full max-w-[440px] sm:max-w-[520px] h-[310px] sm:h-[360px] mt-2 select-none z-20">' +
              '<div id="product-mobile-orbit-nodes" class="absolute inset-0"></div>' +
              '<button id="product-mobile-orbit-toggle" type="button" class="absolute bottom-1 right-1 z-30 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#06181c]/85 border border-teal-400/25 text-[10px] font-medium text-teal-200 backdrop-blur-md"><i data-lucide="pause" class="w-2.5 h-2.5"></i><span>Xoay</span></button>' +
            "</div>" +
          "</div>" +
        "</div>" +
        '<div class="relative z-20 max-w-6xl w-full mx-auto pt-2 flex items-center justify-between gap-2 text-[11px] sm:text-xs">' +
          '<div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#06161a]/85 border border-teal-400/20 text-slate-300 backdrop-blur-md">' +
            '<span class="inline-flex items-center gap-1.5 font-semibold text-white"><span class="w-2 h-2 rounded-full bg-emerald-400"></span>' + liveCount + ' tính năng đã có</span>' +
            '<span class="text-white/25">•</span>' +
            '<span class="text-amber-300">' + roadmapCount + ' sắp cập nhật</span>' +
          "</div>" +
          '<a href="#product-matrix" class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#081c21]/90 border border-teal-400/30 hover:border-amber-400/70 text-teal-100 font-semibold transition-colors shrink-0"><span>Chi tiết tính năng</span><i data-lucide="arrow-down" class="w-3.5 h-3.5"></i></a>' +
        "</div>" +
      "</section>";

    if (matrixRoot) {
      matrixRoot.innerHTML =
        '<section id="product-matrix" class="py-14 sm:py-20 bg-[#051013] text-slate-100 border-y border-teal-500/15">' +
          '<div class="max-w-6xl mx-auto px-4 sm:px-6">' +
            '<div class="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">' +
              '<div class="max-w-2xl space-y-2">' +
                '<p class="font-mono text-xs font-semibold uppercase tracking-wider text-teal-400">Khảo sát năng lực hệ thống • Dữ liệu nội bộ</p>' +
                '<h2 class="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">Toàn bộ tính năng đã hoàn thiện &amp; lộ trình nâng cấp</h2>' +
                '<p class="text-xs sm:text-sm text-slate-300/80">Chạm từng thẻ bên dưới hoặc trên vòng xoay 3D để xem mô-đun kỹ thuật thực tế và lợi ích vận hành.</p>' +
              "</div>" +
              '<span class="font-mono text-xs px-3 py-1.5 rounded-full bg-[#08181d] border border-teal-400/20 text-teal-300 self-start md:self-auto shrink-0">' +
                liveCount + " ĐÃ CÓ · " + roadmapCount + " LỘ TRÌNH" +
              "</span>" +
            "</div>" +
            '<div id="product-feature-matrix" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"></div>' +
          "</div>" +
        "</section>";
    }

    // Modal DOM appended once
    let modal = document.getElementById("pmvn-feature-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "pmvn-feature-modal";
      modal.setAttribute("role", "dialog");
      modal.setAttribute("aria-modal", "true");
      modal.className = "hidden fixed inset-0 z-50 pmvn-modal-backdrop flex items-center justify-center p-4";
      modal.innerHTML =
        '<div id="pfm-panel" class="w-full max-w-xl rounded-2xl bg-[#07171b] border border-teal-400/30 shadow-2xl shadow-black/90 overflow-hidden max-h-[90vh] flex flex-col text-slate-100">' +
          '<div class="px-6 py-4 border-b border-white/10 flex items-center justify-between gap-3">' +
            '<div class="flex items-center gap-3 min-w-0">' +
              '<div id="pfm-icon" class="w-10 h-10 rounded-xl bg-teal-500/15 border border-teal-400/25 text-teal-300 flex items-center justify-center shrink-0"></div>' +
              '<div class="min-w-0">' +
                '<div class="flex items-center gap-2">' +
                  '<h3 id="pfm-title" class="text-base sm:text-lg font-extrabold text-white truncate"></h3>' +
                  '<span id="pfm-status" class="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0"></span>' +
                "</div>" +
                '<p id="pfm-module" class="font-mono text-[11px] text-slate-400 truncate mt-0.5"></p>' +
              "</div>" +
            "</div>" +
            '<button id="pfm-close" type="button" class="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white shrink-0"><i data-lucide="x" class="w-4 h-4"></i></button>' +
          "</div>" +
          '<div class="p-6 overflow-y-auto space-y-4">' +
            '<p id="pfm-summary" class="text-sm text-slate-200 leading-relaxed font-medium"></p>' +
            '<div id="pfm-img-wrap" class="hidden rounded-xl border border-white/10 overflow-hidden bg-[#030b0d]">' +
              '<img id="pfm-img" src="" alt="" class="w-full max-h-52 object-cover" />' +
            "</div>" +
            '<ul id="pfm-details" class="space-y-2 text-xs sm:text-[13px] text-slate-200"></ul>' +
          "</div>" +
          '<div class="px-6 py-4 bg-[#051013] border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">' +
            '<div class="flex items-center gap-2 font-bold">' +
              '<a href="https://zalo.me/0941204125" target="_blank" rel="noopener noreferrer" class="px-3 py-1.5 rounded-lg bg-sky-500/15 border border-sky-400/30 text-sky-300 hover:bg-sky-500/25 font-mono">Zalo: 0941.204.125</a>' +
              '<a href="https://www.facebook.com/chu.donald.507/" target="_blank" rel="noopener noreferrer" class="px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-400/30 text-amber-300 hover:bg-amber-500/25">Facebook</a>' +
            "</div>" +
            (config.primaryCta ? renderCtaLink(Object.assign({ variant: "primary" }, config.primaryCta)) : "") +
          "</div>" +
        "</div>";
      document.body.appendChild(modal);
    }

    // State & Refs
    const canvas = document.getElementById("product-cosmos-canvas");
    const heroSection = document.getElementById("product-hub");
    const stageEl = document.getElementById("product-orbital-stage");
    const orbitLayer = document.getElementById("product-orbit-nodes");
    const mobileStageEl = document.getElementById("product-mobile-orbit-stage");
    const mobileOrbitLayer = document.getElementById("product-mobile-orbit-nodes");
    const telemetryEl = document.getElementById("product-telemetry-strip");
    const matrixEl = document.getElementById("product-feature-matrix");
    const desktopToggleBtn = document.getElementById("product-orbit-toggle");
    const mobileToggleBtn = document.getElementById("product-mobile-orbit-toggle");

    const prefersReducedMotion = global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let activeMode = "all";
    let filteredFeatures = features.slice();
    let desktopNodes = [];
    let mobileNodes = [];
    let hoveredIdx = -1;
    let orbitAngleOffset = 0;
    let globeRotY = 0.4;
    let pausedByUser = prefersReducedMotion;
    let pausedByHover = false;
    let pausedBySearch = false;
    let lastTs = 0;

    let pfmCloseTimer = null;
    let lastPfmOriginRect = null;

    function spawnOrbRipple(el, isRoadmap) {
      if (!el || prefersReducedMotion) return;
      const orbEl = el.querySelector("span") || el;
      const r = orbEl.getBoundingClientRect();
      if (!r || !r.width) return;
      const size = Math.max(r.width, r.height, 40);
      const ring = document.createElement("span");
      ring.className = "pmvn-orb-ripple";
      ring.style.left = (r.left + r.width / 2) + "px";
      ring.style.top = (r.top + r.height / 2) + "px";
      ring.style.width = size + "px";
      ring.style.height = size + "px";
      if (isRoadmap) {
        ring.style.borderColor = "rgba(251,191,36,0.9)";
        ring.style.boxShadow = "0 0 22px rgba(251,191,36,0.5), inset 0 0 14px rgba(245,158,11,0.35)";
      }
      document.body.appendChild(ring);
      setTimeout(function () { ring.remove(); }, 460);
    }

    function openFeatureModal(id, sourceEl) {
      const f = featureById[id];
      if (!f || !modal) return;
      const searchDropdown = document.getElementById("product-search-dropdown");
      if (searchDropdown) searchDropdown.classList.add("hidden");
      if (pfmCloseTimer) {
        clearTimeout(pfmCloseTimer);
        pfmCloseTimer = null;
      }

      const isLive = f.status !== "roadmap";
      document.getElementById("pfm-title").textContent = f.name;
      const st = document.getElementById("pfm-status");
      st.textContent = isLive ? "Đã hoàn thiện" : "Sắp cập nhật";
      st.className = "font-mono text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 " +
        (isLive ? "bg-emerald-500/15 text-emerald-300 border border-emerald-400/25" : "bg-amber-500/15 text-amber-300 border border-amber-400/25");
      document.getElementById("pfm-module").textContent = f.moduleTag || config.productName;
      document.getElementById("pfm-summary").textContent = f.summary;
      document.getElementById("pfm-icon").innerHTML = '<i data-lucide="' + escapeHtml(f.icon || "sparkles") + '" class="w-5 h-5"></i>';

      const imgWrap = document.getElementById("pfm-img-wrap");
      const imgEl = document.getElementById("pfm-img");
      if (f.previewImg) {
        imgEl.src = f.previewImg;
        imgEl.alt = f.name;
        imgWrap.classList.remove("hidden");
      } else {
        imgWrap.classList.add("hidden");
      }

      document.getElementById("pfm-details").innerHTML = (f.details || []).map(function (d) {
        return '<li class="flex items-start gap-2 rounded-xl bg-[#040d10] border border-white/10 p-3"><i data-lucide="check-circle-2" class="w-4 h-4 text-teal-400 shrink-0 mt-0.5"></i><span>' + escapeHtml(d) + "</span></li>";
      }).join("");

      const panel = document.getElementById("pfm-panel");
      const srcEl = sourceEl ? (sourceEl.querySelector("span") || sourceEl) : null;
      lastPfmOriginRect = srcEl && typeof srcEl.getBoundingClientRect === "function" ? srcEl.getBoundingClientRect() : null;

      modal.classList.remove("hidden");
      if (global.lucide) global.lucide.createIcons();

      if (panel && !prefersReducedMotion) {
        const dst = panel.getBoundingClientRect();
        let dx = 0;
        let dy = 0;
        let startScale = 0.86;
        if (lastPfmOriginRect && dst.width > 0) {
          dx = (lastPfmOriginRect.left + lastPfmOriginRect.width / 2) - (dst.left + dst.width / 2);
          dy = (lastPfmOriginRect.top + lastPfmOriginRect.height / 2) - (dst.top + dst.height / 2);
          startScale = 0.16;
        }
        modal.style.opacity = "0";
        panel.style.transition = "none";
        panel.style.transform = "translate3d(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px,0) scale(" + startScale + ")";
        panel.style.opacity = "0.12";
        void panel.offsetWidth;
        requestAnimationFrame(function () {
          modal.style.opacity = "1";
          panel.style.transition = "transform 360ms cubic-bezier(0.22,1,0.36,1),opacity 260ms ease";
          panel.style.transform = "translate3d(0,0,0) scale(1)";
          panel.style.opacity = "1";
        });
      } else if (panel) {
        modal.style.opacity = "1";
        panel.style.transition = "";
        panel.style.transform = "";
        panel.style.opacity = "";
      }
    }

    function triggerOrbZoomOpen(el, featureId, isRoadmap) {
      if (!el || prefersReducedMotion) {
        openFeatureModal(featureId, el);
        return;
      }
      el.classList.add("is-zooming");
      spawnOrbRipple(el, isRoadmap);
      setTimeout(function () {
        openFeatureModal(featureId, el);
      }, 115);
      setTimeout(function () {
        el.classList.remove("is-zooming");
      }, 380);
    }

    function closeFeatureModal() {
      if (!modal) return;
      const panel = document.getElementById("pfm-panel");
      if (!panel || prefersReducedMotion) {
        modal.classList.add("hidden");
        return;
      }
      if (pfmCloseTimer) clearTimeout(pfmCloseTimer);
      const dst = panel.getBoundingClientRect();
      let dx = 0;
      let dy = 0;
      let endScale = 0.9;
      if (lastPfmOriginRect && dst.width > 0) {
        dx = (lastPfmOriginRect.left + lastPfmOriginRect.width / 2) - (dst.left + dst.width / 2);
        dy = (lastPfmOriginRect.top + lastPfmOriginRect.height / 2) - (dst.top + dst.height / 2);
        endScale = 0.28;
      }
      modal.style.opacity = "0";
      panel.style.transition = "transform 200ms cubic-bezier(0.4,0,1,1),opacity 180ms ease";
      panel.style.transform = "translate3d(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px,0) scale(" + endScale + ")";
      panel.style.opacity = "0";
      pfmCloseTimer = setTimeout(function () {
        modal.classList.add("hidden");
        modal.style.opacity = "";
        panel.style.transition = "";
        panel.style.transform = "";
        panel.style.opacity = "";
        pfmCloseTimer = null;
      }, 205);
    }

    document.getElementById("pfm-close").addEventListener("click", closeFeatureModal);
    modal.addEventListener("click", function (e) { if (e.target === modal) closeFeatureModal(); });

    function rebuildOrbitAndMatrix() {
      filteredFeatures = features.filter(function (f) {
        if (activeMode === "all") return true;
        if (activeMode === "live") return f.status !== "roadmap";
        return f.status === "roadmap";
      });

      // Desktop Orbit Nodes
      if (orbitLayer) {
        orbitLayer.innerHTML = "";
        desktopNodes = [];
        filteredFeatures.forEach(function (f, idx) {
          const isLive = f.status !== "roadmap";
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "pmvn-orbit-pill pointer-events-auto flex items-center gap-2 px-3 py-2 rounded-full backdrop-blur-md text-left " +
            (isLive ? "bg-[#071b20]/90 border border-teal-400/35 shadow-[0_12px_28px_rgba(0,0,0,0.5)]" : "bg-[#09161a]/82 border border-dashed border-amber-400/40 shadow-[0_10px_24px_rgba(0,0,0,0.45)]");
          btn.innerHTML =
            '<span class="w-6 h-6 rounded-full flex items-center justify-center shrink-0 ' + (isLive ? "bg-teal-500/20 text-teal-300" : "bg-amber-500/15 text-amber-300") + '">' +
              '<i data-lucide="' + escapeHtml(f.icon || "check") + '" class="w-3.5 h-3.5"></i>' +
            "</span>" +
            '<span class="min-w-0">' +
              '<span class="block text-[11px] font-bold leading-tight whitespace-nowrap ' + (isLive ? "text-white" : "text-amber-100") + '">' + escapeHtml(f.shortName || f.name) + "</span>" +
              '<span class="block text-[9px] font-mono leading-tight whitespace-nowrap ' + (isLive ? "text-teal-300/90" : "text-amber-300/85") + '">' + (isLive ? "ĐÃ CÓ" : "SẮP CẬP NHẬT") + "</span>" +
            "</span>";

          btn.addEventListener("mouseenter", function () {
            pausedByHover = true;
            hoveredIdx = idx;
            btn.classList.add("is-active");
            if (telemetryEl) {
              telemetryEl.innerHTML = '<span class="' + (isLive ? "text-teal-300" : "text-amber-300") + ' font-bold">' + escapeHtml(f.name) + '</span> <span class="text-white/30">·</span> <span>' + escapeHtml(f.summary) + "</span>";
            }
          });
          btn.addEventListener("mouseleave", function () {
            pausedByHover = false;
            hoveredIdx = -1;
            btn.classList.remove("is-active");
            if (telemetryEl) telemetryEl.textContent = "Chạm vào các tính năng xoay quanh địa cầu để xem phân tích chi tiết";
          });
          btn.addEventListener("click", function () { triggerOrbZoomOpen(btn, f.id, !isLive); });

          orbitLayer.appendChild(btn);
          desktopNodes.push({
            el: btn,
            feature: f,
            baseAngle: (idx / Math.max(1, filteredFeatures.length)) * Math.PI * 2 - Math.PI / 2,
            sx: 0,
            sy: 0,
            anchorLat: ((idx % 3) - 1) * 0.42,
            anchorLon: (idx / Math.max(1, filteredFeatures.length)) * Math.PI * 2
          });
        });
      }

      // Mobile Circular Satellite Orbs
      if (mobileOrbitLayer) {
        mobileOrbitLayer.innerHTML = "";
        mobileNodes = [];
        filteredFeatures.forEach(function (f, idx) {
          const isLive = f.status !== "roadmap";
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "pmvn-orbit-pill flex flex-col items-center justify-center text-center focus:outline-none";
          btn.innerHTML =
            '<span class="relative w-9 h-9 sm:w-11 sm:h-11 rounded-full backdrop-blur-md flex items-center justify-center ' +
            (isLive ? "bg-[#071f26]/92 border border-teal-400/45 text-teal-300 shadow-[0_8px_20px_rgba(0,0,0,0.55)]" : "bg-[#0a171c]/88 border border-dashed border-amber-400/45 text-amber-300") + '">' +
              '<i data-lucide="' + escapeHtml(f.icon || "check") + '" class="w-4 h-4"></i>' +
              '<span class="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full ' + (isLive ? "bg-emerald-400" : "bg-amber-400") + '"></span>' +
            "</span>" +
            '<span class="mt-1 px-1.5 py-0.5 rounded bg-[#030b0e]/85 border border-white/10 text-[9.5px] sm:text-[10.5px] font-bold leading-none whitespace-nowrap ' + (isLive ? "text-white" : "text-amber-200") + '">' +
              escapeHtml(f.mobileLabel || f.shortName || f.name) +
            "</span>";
          btn.addEventListener("click", function () { triggerOrbZoomOpen(btn, f.id, !isLive); });
          mobileOrbitLayer.appendChild(btn);
          mobileNodes.push({
            el: btn,
            feature: f,
            baseAngle: (idx / Math.max(1, filteredFeatures.length)) * Math.PI * 2 - Math.PI / 2,
            sx: 0,
            sy: 0,
            anchorLat: ((idx % 3) - 1) * 0.42,
            anchorLon: (idx / Math.max(1, filteredFeatures.length)) * Math.PI * 2
          });
        });
      }

      // Synchronized Feature Matrix Below
      if (matrixEl) {
        matrixEl.innerHTML = filteredFeatures.map(function (f) {
          const isLive = f.status !== "roadmap";
          return (
            '<button type="button" data-open-feature="' + escapeHtml(f.id) + '" class="text-left rounded-2xl bg-[#07161a] p-5 flex flex-col justify-between gap-4 transition-colors ' +
            (isLive ? "border border-teal-400/20 hover:border-teal-400/55" : "border border-dashed border-amber-400/35 hover:border-amber-300/70") + '">' +
              '<div class="space-y-3">' +
                '<div class="flex items-start justify-between gap-2">' +
                  '<div class="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ' + (isLive ? "bg-teal-500/15 text-teal-300 border border-teal-400/25" : "bg-amber-500/15 text-amber-300 border border-amber-400/25") + '">' +
                    '<i data-lucide="' + escapeHtml(f.icon || "check") + '" class="w-4 h-4"></i>' +
                  "</div>" +
                  '<span class="font-mono text-[10px] font-bold px-2.5 py-0.5 rounded-full ' + (isLive ? "bg-emerald-500/15 text-emerald-300 border border-emerald-400/25" : "bg-amber-500/15 text-amber-300 border border-amber-400/25") + '">' +
                    (isLive ? "ĐÃ HOÀN THIỆN" : "SẮP CẬP NHẬT") +
                  "</span>" +
                "</div>" +
                '<div>' +
                  '<h3 class="text-sm sm:text-base font-extrabold text-white">' + escapeHtml(f.name) + "</h3>" +
                  '<p class="font-mono text-[10px] text-slate-400 mt-0.5 truncate">' + escapeHtml(f.moduleTag || "") + "</p>" +
                "</div>" +
                '<p class="text-xs text-slate-300/85 leading-relaxed">' + escapeHtml(f.summary) + "</p>" +
              "</div>" +
              '<span class="inline-flex items-center gap-1 text-xs font-bold ' + (isLive ? "text-teal-300" : "text-amber-300") + '">Xem chi tiết tính năng →</span>' +
            "</button>"
          );
        }).join("");
      }

      positionNodes();
      if (global.lucide) global.lucide.createIcons();
    }

    function positionNodes() {
      if (window.innerWidth >= 1024 && stageEl && desktopNodes.length) {
        const rect = stageEl.getBoundingClientRect();
        if (rect.width > 600) {
          const rx = Math.min(445, Math.max(335, rect.width * 0.41));
          const ry = Math.min(242, Math.max(208, rect.height * 0.42));
          const maxHalfW = Math.max(240, rect.width / 2 - 95);
          for (let i = 0; i < desktopNodes.length; i++) {
            const n = desktopNodes[i];
            const theta = n.baseAngle + orbitAngleOffset;
            const rawX = Math.cos(theta) * rx;
            const x = Math.max(-maxHalfW, Math.min(maxHalfW, rawX));
            const y = Math.sin(theta) * ry;
            const depth = Math.sin(theta);
            const scale = 0.94 + (depth + 1) * 0.05;
            n.sx = rect.left + rect.width / 2 + x;
            n.sy = rect.top + rect.height / 2 + y;
            n.el.style.opacity = (0.86 + (depth + 1) * 0.07).toFixed(2);
            n.el.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) translate(-50%,-50%) scale(" + scale.toFixed(3) + ")";
          }
        }
      } else if (mobileStageEl && mobileNodes.length) {
        const rect = mobileStageEl.getBoundingClientRect();
        if (rect.width > 120) {
          const maxHalfW = Math.max(96, rect.width / 2 - 36);
          const rx = Math.min(maxHalfW, Math.max(115, rect.width * 0.39));
          const ry = Math.min(136, Math.max(102, rect.height * 0.37));
          for (let i = 0; i < mobileNodes.length; i++) {
            const n = mobileNodes[i];
            const theta = n.baseAngle + orbitAngleOffset;
            const x = Math.max(-maxHalfW, Math.min(maxHalfW, Math.cos(theta) * rx));
            const y = Math.sin(theta) * ry;
            const depth = Math.sin(theta);
            const scale = 0.90 + (depth + 1) * 0.07;
            n.sx = rect.left + rect.width / 2 + x;
            n.sy = rect.top + rect.height / 2 + y - 9;
            n.el.style.opacity = (0.84 + (depth + 1) * 0.08).toFixed(2);
            n.el.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) translate(-50%,-50%) scale(" + scale.toFixed(3) + ")";
          }
        }
      }
    }

    // 3D Globe & Cosmic Beams Canvas
    const STARS = [];
    for (let s = 0; s < 115; s++) {
      const fx = Math.sin(s * 127.1 + 31.7) * 43758.5453;
      const fy = Math.sin(s * 269.5 + 183.3) * 43758.5453;
      const fz = Math.sin(s * 419.2 + 91.1) * 43758.5453;
      STARS.push({ x: fx - Math.floor(fx), y: fy - Math.floor(fy), size: 0.7 + (fz - Math.floor(fz)) * 1.3, phase: s * 0.7, warm: s % 7 === 0 });
    }
    const GLOBE_PTS = [];
    const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < 300; i++) {
      const y = 1 - (i / 299) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const t = GOLDEN_ANGLE * i;
      const noise = Math.sin(t * 2.1 + y * 3.2) * 0.5 + Math.cos(t * 3.7 - y * 2.4) * 0.35 + Math.sin(y * 5.0) * 0.15;
      GLOBE_PTS.push({ x: Math.cos(t) * r, y: y, z: Math.sin(t) * r, land: noise > 0.08 });
    }

    function proj3D(px, py, pz, ry, tx) {
      const cy = Math.cos(ry), sy = Math.sin(ry);
      const x1 = px * cy - pz * sy, z1 = pz * cy + px * sy;
      const cx = Math.cos(tx), sx = Math.sin(tx);
      return { x: x1, y: py * cx - z1 * sx, z: z1 * cx + py * sx };
    }

    function drawCosmos(timeSec) {
      if (!canvas || !heroSection) return;
      const hRect = heroSection.getBoundingClientRect();
      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      const w = hRect.width, h = hRect.height;
      if (w < 10 || h < 10) return;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      ctx.fillStyle = "#03090b";
      ctx.fillRect(0, 0, w, h);

      const isDesktop = window.innerWidth >= 1024;
      let gx = w / 2, gy = h * 0.52, gr = Math.max(120, Math.min(195, Math.min(w, h) * 0.23));
      if (isDesktop && stageEl) {
        const sRect = stageEl.getBoundingClientRect();
        gy = sRect.top - hRect.top + sRect.height / 2;
      } else if (!isDesktop && mobileStageEl) {
        const mRect = mobileStageEl.getBoundingClientRect();
        if (mRect.width > 120) {
          gx = mRect.left - hRect.left + mRect.width / 2;
          gy = mRect.top - hRect.top + mRect.height / 2;
          gr = Math.max(52, Math.min(80, Math.min(mRect.width, mRect.height) * 0.21));
        }
      }

      const solar = ctx.createRadialGradient(w * 0.82, h * 0.2, 10, w * 0.82, h * 0.2, Math.max(w, h) * 0.44);
      solar.addColorStop(0, "rgba(245,158,11,0.15)");
      solar.addColorStop(1, "rgba(3,9,11,0)");
      ctx.fillStyle = solar;
      ctx.fillRect(0, 0, w, h);

      const neb = ctx.createRadialGradient(gx, gy, 18, gx, gy, Math.max(w, h) * 0.45);
      neb.addColorStop(0, "rgba(20,184,166,0.22)");
      neb.addColorStop(1, "rgba(3,9,11,0)");
      ctx.fillStyle = neb;
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < STARS.length; i++) {
        const st = STARS[i];
        const tw = 0.45 + 0.55 * Math.sin(timeSec * 1.4 + st.phase);
        ctx.fillStyle = st.warm ? "rgba(253,224,150," + (tw * 0.65).toFixed(2) + ")" : "rgba(204,251,241," + (tw * 0.6).toFixed(2) + ")";
        ctx.beginPath();
        ctx.arc(st.x * w, st.y * h, st.size, 0, Math.PI * 2);
        ctx.fill();
      }

      const tx = 0.34;
      const fres = ctx.createRadialGradient(gx, gy, gr * 0.65, gx, gy, gr * 1.38);
      fres.addColorStop(0, "rgba(20,184,166,0.04)");
      fres.addColorStop(0.7, "rgba(45,212,191,0.17)");
      fres.addColorStop(1, "rgba(3,9,11,0)");
      ctx.fillStyle = fres;
      ctx.beginPath();
      ctx.arc(gx, gy, gr * 1.38, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(45,212,191,0.24)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.stroke();

      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate(-0.22);
      ctx.strokeStyle = "rgba(45,212,191,0.2)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(0, 0, gr * 1.32, gr * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.rotate(0.46);
      ctx.strokeStyle = "rgba(245,158,11,0.2)";
      ctx.setLineDash([5, 7]);
      ctx.beginPath();
      ctx.ellipse(0, 0, gr * 1.48, gr * 0.52, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      for (let i = 0; i < GLOBE_PTS.length; i++) {
        const pt = GLOBE_PTS[i];
        const p = proj3D(pt.x, pt.y, pt.z, globeRotY, tx);
        const sx = gx + p.x * gr, sy = gy + p.y * gr;
        const ff = (p.z + 1) * 0.5;
        if (p.z < -0.15) {
          ctx.fillStyle = "rgba(15,118,110,0.14)";
          ctx.beginPath();
          ctx.arc(sx, sy, 0.9, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = pt.land ? "rgba(94,234,212," + (0.28 + ff * 0.65).toFixed(2) + ")" : "rgba(45,212,191," + (0.1 + ff * 0.22).toFixed(2) + ")";
          ctx.beginPath();
          ctx.arc(sx, sy, pt.land ? 1.1 + ff * 1.4 : 0.65 + ff * 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const nodes = isDesktop ? desktopNodes : mobileNodes;
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const nx = n.sx - hRect.left, ny = n.sy - hRect.top;
        const ap = proj3D(Math.cos(n.anchorLon) * Math.sqrt(1 - n.anchorLat * n.anchorLat), n.anchorLat, Math.sin(n.anchorLon) * Math.sqrt(1 - n.anchorLat * n.anchorLat), globeRotY, tx);
        const ax = gx + ap.x * gr, ay = gy + ap.y * gr;
        const isFoc = isDesktop && hoveredIdx === i;
        const alpha = isFoc ? 0.88 : (isDesktop && hoveredIdx !== -1 ? 0.14 : 0.4);
        const gold = n.feature.status === "roadmap" || i % 2 === 1;
        const g = ctx.createLinearGradient(ax, ay, nx, ny);
        if (gold || isFoc) {
          g.addColorStop(0, "rgba(251,146,60," + alpha + ")");
          g.addColorStop(1, "rgba(45,212,191," + (alpha * 0.8).toFixed(2) + ")");
        } else {
          g.addColorStop(0, "rgba(94,234,212," + alpha + ")");
          g.addColorStop(1, "rgba(20,184,166," + (alpha * 0.65).toFixed(2) + ")");
        }
        ctx.strokeStyle = g;
        ctx.lineWidth = isFoc ? 2.1 : 1;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(nx, ny);
        ctx.stroke();

        const ptT = (timeSec * (0.28 + (i % 3) * 0.06) + i * 0.21) % 1;
        const px = ax + (nx - ax) * ptT, py = ay + (ny - ay) * ptT;
        const sg = ctx.createRadialGradient(px, py, 0.5, px, py, isFoc ? 10 : 6);
        sg.addColorStop(0, gold || isFoc ? "rgba(254,240,138,0.95)" : "rgba(153,246,228,0.9)");
        sg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(px, py, isFoc ? 10 : 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function tick(ts) {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.08, (ts - lastTs) / 1000);
      lastTs = ts;
      if (!document.hidden) {
        if (!prefersReducedMotion) globeRotY += dt * 0.16;
        if (!pausedByUser && !pausedByHover && !pausedBySearch) {
          orbitAngleOffset += dt * 0.042;
          positionNodes();
        }
        drawCosmos(ts / 1000);
      }
      if (!prefersReducedMotion) requestAnimationFrame(tick);
    }

    function syncToggles() {
      const icon = pausedByUser ? "play" : "pause";
      if (desktopToggleBtn) desktopToggleBtn.innerHTML = '<i data-lucide="' + icon + '" class="w-3 h-3"></i><span>' + (pausedByUser ? "Tiếp tục" : "Dừng xoay") + "</span>";
      if (mobileToggleBtn) mobileToggleBtn.innerHTML = '<i data-lucide="' + icon + '" class="w-2.5 h-2.5"></i><span>' + (pausedByUser ? "Tiếp tục" : "Xoay") + "</span>";
      if (global.lucide) global.lucide.createIcons();
    }

    function togglePause() {
      pausedByUser = !pausedByUser;
      syncToggles();
    }
    if (desktopToggleBtn) desktopToggleBtn.addEventListener("click", togglePause);
    if (mobileToggleBtn) mobileToggleBtn.addEventListener("click", togglePause);

    // Search & Filters
    const searchForm = document.getElementById("product-search-form");
    const searchInput = document.getElementById("product-feature-search");
    const searchClear = document.getElementById("product-search-clear");
    const searchDrop = document.getElementById("product-search-dropdown");
    const searchResults = document.getElementById("product-search-results");
    let matches = [];
    let highlightIdx = -1;

    function renderSearch(q) {
      if (!searchDrop || !searchResults) return;
      const nq = normalizeVi(q);
      const terms = nq ? nq.split(/\s+/).filter(Boolean) : [];
      matches = !terms.length ? features : features.filter(function (f) {
        const hay = normalizeVi([f.name, f.shortName, f.moduleTag, f.summary, (f.details || []).join(" "), f.keywords || ""].join(" "));
        return terms.every(function (t) { return hay.indexOf(t) !== -1; });
      });
      highlightIdx = matches.length ? 0 : -1;
      if (!matches.length) {
        searchResults.innerHTML = '<div class="p-4 text-xs text-slate-300">Không tìm thấy tính năng khớp với "<strong>' + escapeHtml(q) + '</strong>".</div>';
        searchDrop.classList.remove("hidden");
        return;
      }
      searchResults.innerHTML = matches.map(function (f, i) {
        const isLive = f.status !== "roadmap";
        return (
          '<button type="button" data-open-feature="' + escapeHtml(f.id) + '" class="pfs-row w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left ' + (i === highlightIdx ? "bg-teal-500/15" : "hover:bg-white/5") + '">' +
            '<div class="min-w-0">' +
              '<p class="text-xs font-bold text-white truncate">' + escapeHtml(f.name) + "</p>" +
              '<p class="text-[11px] text-slate-400 truncate">' + escapeHtml(f.summary) + "</p>" +
            "</div>" +
            '<span class="font-mono text-[10px] px-2 py-0.5 rounded shrink-0 ' + (isLive ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-300") + '">' + (isLive ? "Đã có" : "Lộ trình") + "</span>" +
          "</button>"
        );
      }).join("");
      searchDrop.classList.remove("hidden");
    }

    if (searchInput) {
      searchInput.addEventListener("focus", function () { pausedBySearch = true; renderSearch(searchInput.value); });
      searchInput.addEventListener("blur", function () { pausedBySearch = false; });
      searchInput.addEventListener("input", function () {
        if (searchClear) {
          searchClear.classList.toggle("hidden", !searchInput.value);
          searchClear.classList.toggle("flex", Boolean(searchInput.value));
        }
        renderSearch(searchInput.value);
      });
      searchInput.addEventListener("keydown", function (e) {
        if (!matches.length) return;
        if (e.key === "ArrowDown") { e.preventDefault(); highlightIdx = (highlightIdx + 1) % matches.length; renderSearch(searchInput.value); }
        else if (e.key === "ArrowUp") { e.preventDefault(); highlightIdx = (highlightIdx - 1 + matches.length) % matches.length; renderSearch(searchInput.value); }
        else if (e.key === "Escape") { searchDrop.classList.add("hidden"); searchInput.blur(); }
      });
    }
    if (searchClear && searchInput) {
      searchClear.addEventListener("click", function () {
        searchInput.value = "";
        searchClear.classList.add("hidden");
        searchClear.classList.remove("flex");
        searchInput.focus();
        renderSearch("");
      });
    }
    if (searchForm) {
      searchForm.addEventListener("submit", function (e) {
        e.preventDefault();
        const t = matches[highlightIdx >= 0 ? highlightIdx : 0];
        if (t) { searchDrop.classList.add("hidden"); openFeatureModal(t.id); }
      });
    }

    document.querySelectorAll(".pmvn-fmode").forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeMode = btn.getAttribute("data-fmode") || "all";
        document.querySelectorAll(".pmvn-fmode").forEach(function (b) {
          const active = b === btn;
          b.classList.toggle("bg-[#0b6b61]", active);
          b.classList.toggle("text-white", active);
          b.classList.toggle("bg-[#07181c]/80", !active);
          b.classList.toggle("text-slate-300", !active);
        });
        rebuildOrbitAndMatrix();
      });
    });

    document.addEventListener("click", function (e) {
      const fBtn = e.target.closest("[data-open-feature]");
      if (fBtn) {
        if (searchDrop) searchDrop.classList.add("hidden");
        openFeatureModal(fBtn.getAttribute("data-open-feature"));
        return;
      }
      if (searchForm && searchDrop && !searchForm.contains(e.target) && !searchDrop.contains(e.target)) {
        searchDrop.classList.add("hidden");
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        if (searchDrop) searchDrop.classList.add("hidden");
        closeFeatureModal();
      }
    });

    global.addEventListener("resize", function () {
      positionNodes();
      drawCosmos(performance.now() / 1000);
    });

    rebuildOrbitAndMatrix();
    syncToggles();
    drawCosmos(0);
    if (!prefersReducedMotion) requestAnimationFrame(tick);
  };
})(window);
