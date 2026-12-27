/* RxLogix Unified Safety Platform — Interactive Client Runtime
 * Implements NAV-01..03, HOM-02, PLA-01..02, SOL-01, PVO-02..03,
 * VAL-04..05, RES-01/03/05, COM-02..06, DEM-01..04, UTI-01..04, DEL-11, USA-04..15
 */
(function () {
  "use strict";

  var BASE = document.documentElement.getAttribute("data-base") || "";
  var LANG = document.documentElement.getAttribute("lang") || "en";

  /* ==================== CONSENTS & ANALYTICS (UTI-03, DEL-11) ==================== */
  var CONSENT_KEY = "rxlogix_cookie_consent_v1";
  var EVENTS_KEY = "rxlogix_analytics_log_v1";

  function getConsent() {
    try {
      return localStorage.getItem(CONSENT_KEY) || "undecided";
    } catch (e) {
      return "undecided";
    }
  }

  function setConsent(state) {
    try {
      localStorage.setItem(CONSENT_KEY, state);
    } catch (e) {}
    updateConsentDisplays();
  }

  function trackEvent(eventName, meta) {
    if (getConsent() !== "accepted") return;
    // Never include personal field values in tracking payloads (DEL-11)
    var safeMeta = {};
    if (meta) {
      ["product", "source", "format", "lang"].forEach(function (k) {
        if (meta[k]) safeMeta[k] = String(meta[k]);
      });
    }
    try {
      var list = JSON.parse(sessionStorage.getItem(EVENTS_KEY) || "[]");
      list.push({ event: eventName, ts: new Date().toISOString(), meta: safeMeta });
      sessionStorage.setItem(EVENTS_KEY, JSON.stringify(list.slice(-30)));
    } catch (e) {}
  }

  function updateConsentDisplays() {
    var state = getConsent();
    var labelMap = {
      accepted: LANG === "ja" ? "任意Cookie：許可済み" : "Optional analytics: Accepted",
      rejected: LANG === "ja" ? "任意Cookie：拒否済み" : "Optional analytics: Rejected (Essential only)",
      withdrawn: LANG === "ja" ? "任意Cookie：同意撤回済み" : "Optional analytics: Consent withdrawn",
      undecided: LANG === "ja" ? "任意Cookie：未設定（デフォルト無効）" : "Optional analytics: Inactive until accepted",
    };
    document.querySelectorAll("[data-consent-status]").forEach(function (el) {
      el.textContent = labelMap[state] || labelMap.undecided;
    });
  }

  /* ==================== SINGLE-LEVEL DROPDOWN MENUS (NAV-03, USA-03) ==================== */
  var lastTrigger = null;

  function closeAllMenus(restoreFocus) {
    document.querySelectorAll(".nav-trigger[aria-expanded='true']").forEach(function (btn) {
      btn.setAttribute("aria-expanded", "false");
      var panelId = btn.getAttribute("aria-controls");
      var panel = panelId && document.getElementById(panelId);
      if (panel) panel.hidden = true;
    });
    if (restoreFocus && lastTrigger) {
      lastTrigger.focus();
      lastTrigger = null;
    }
  }

  document.querySelectorAll(".nav-trigger[aria-controls]").forEach(function (btn) {
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var expanded = btn.getAttribute("aria-expanded") === "true";
      closeAllMenus(false);
      if (!expanded) {
        btn.setAttribute("aria-expanded", "true");
        var panel = document.getElementById(btn.getAttribute("aria-controls"));
        if (panel) panel.hidden = false;
        lastTrigger = btn;
      }
    });
  });

  document.addEventListener("click", function (e) {
    if (!e.target.closest(".site-header")) {
      closeAllMenus(false);
    }
  });

  /* ==================== MOBILE DRAWER (NAV-02, USA-04) ==================== */
  var mobileToggle = document.getElementById("mobile-menu-toggle");
  var mobileDrawer = document.getElementById("mobile-drawer");
  if (mobileToggle && mobileDrawer) {
    mobileToggle.addEventListener("click", function () {
      var open = mobileToggle.getAttribute("aria-expanded") === "true";
      mobileToggle.setAttribute("aria-expanded", String(!open));
      mobileDrawer.hidden = open;
      document.body.style.overflow = open ? "" : "hidden";
    });
  }

  /* ==================== MODALS & BRAND FILM (HOM-02, COM-02, RES-03) ==================== */
  var modalReturnFocus = null;
  var filmTimer = null;
  var filmPlaying = false;
  var filmSeconds = 0;
  var filmCaptions = [
    "[00:00] Every new medicine brings hope — and global regulatory responsibility.",
    "[00:12] Legacy safety tools fragment case intake, aggregate reports, and signal detection.",
    "[00:24] RxLogix unifies 3 Core Products and 14 Connected Modules on one PV DataHub.",
    "[00:38] PVOne.AI accelerates coding and signal synthesis while qualified experts make every decision.",
    "[00:52] You discover medicines. We power drug safety."
  ];

  function openModal(id, triggerEl) {
    var modal = document.getElementById(id);
    if (!modal) return;
    modalReturnFocus = triggerEl || document.activeElement;
    modal.hidden = false;
    var closeBtn = modal.querySelector("[data-close-modal]");
    if (closeBtn) closeBtn.focus();
  }

  function closeAllModals() {
    if (filmTimer) {
      clearInterval(filmTimer);
      filmTimer = null;
      filmPlaying = false;
    }
    var closedAny = false;
    document.querySelectorAll(".modal-backdrop:not([hidden])").forEach(function (m) {
      m.hidden = true;
      closedAny = true;
    });
    if (closedAny && modalReturnFocus) {
      modalReturnFocus.focus();
      modalReturnFocus = null;
    }
  }

  document.querySelectorAll("[data-open-modal]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      openModal(btn.getAttribute("data-open-modal"), btn);
    });
  });

  document.querySelectorAll("[data-close-modal]").forEach(function (btn) {
    btn.addEventListener("click", closeAllModals);
  });

  document.querySelectorAll(".modal-backdrop").forEach(function (bd) {
    bd.addEventListener("click", function (e) {
      if (e.target === bd) closeAllModals();
    });
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      closeAllMenus(true);
      closeAllModals();
      if (mobileDrawer && !mobileDrawer.hidden && mobileToggle) {
        mobileDrawer.hidden = true;
        mobileToggle.setAttribute("aria-expanded", "false");
        document.body.style.overflow = "";
        mobileToggle.focus();
      }
    }
  });

  // Brand Film interactive player (no autoplay; captions + transcript always available)
  var filmToggleBtn = document.getElementById("film-play-toggle");
  var filmCaptionBtn = document.getElementById("film-caption-toggle");
  var filmCaptionEl = document.getElementById("film-caption-bar");
  var filmTimeEl = document.getElementById("film-time");
  if (filmToggleBtn && filmCaptionEl) {
    filmToggleBtn.addEventListener("click", function () {
      if (filmPlaying) {
        clearInterval(filmTimer);
        filmTimer = null;
        filmPlaying = false;
        filmToggleBtn.textContent = LANG === "ja" ? "再生" : "Play film";
      } else {
        filmPlaying = true;
        if (filmSeconds === 0) trackEvent("film_start", { source: "homepage" });
        filmToggleBtn.textContent = LANG === "ja" ? "一時停止" : "Pause film";
        filmTimer = setInterval(function () {
          filmSeconds += 3;
          if (filmSeconds >= 60) {
            clearInterval(filmTimer);
            filmTimer = null;
            filmPlaying = false;
            filmSeconds = 60;
            filmToggleBtn.textContent = LANG === "ja" ? "もう一度再生" : "Replay film";
            trackEvent("film_complete", { source: "homepage" });
          }
          var idx = Math.min(filmCaptions.length - 1, Math.floor(filmSeconds / 12));
          if (filmTimeEl) filmTimeEl.textContent = "00:" + String(filmSeconds).padStart(2, "0") + " / 01:00";
          filmCaptionEl.textContent = filmCaptions[idx];
        }, 1200);
      }
    });
    if (filmCaptionBtn) {
      filmCaptionBtn.addEventListener("click", function () {
        var hidden = filmCaptionEl.hidden;
        filmCaptionEl.hidden = !hidden;
        filmCaptionBtn.setAttribute("aria-pressed", String(hidden));
      });
    }
  }

  /* ==================== PLATFORM 14-MODULE EXPLORER (PLA-01) ==================== */
  var modFilterBtns = document.querySelectorAll("[data-module-filter]");
  var modCards = document.querySelectorAll("[data-module-group]");
  var modCountEl = document.getElementById("module-count-status");
  if (modFilterBtns.length && modCards.length) {
    modFilterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var filter = btn.getAttribute("data-module-filter");
        modFilterBtns.forEach(function (b) { b.setAttribute("aria-pressed", String(b === btn)); });
        var visible = 0;
        modCards.forEach(function (card) {
          var match = filter === "all" || card.getAttribute("data-module-group") === filter;
          card.hidden = !match;
          if (match) visible++;
        });
        if (modCountEl) {
          modCountEl.textContent = visible + " of 14 modules shown";
        }
      });
    });
  }

  /* ==================== ARCHITECTURE EXPLORER (PLA-02) ==================== */
  var archBtns = document.querySelectorAll("[data-arch-group]");
  var archCards = document.querySelectorAll("[data-arch-member]");
  if (archBtns.length && archCards.length) {
    archBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var grp = btn.getAttribute("data-arch-group");
        archBtns.forEach(function (b) { b.setAttribute("aria-pressed", String(b === btn)); });
        archCards.forEach(function (c) {
          var g = c.getAttribute("data-arch-member");
          c.style.opacity = (grp === "all" || g === grp || g === "shared-data") ? "1" : "0.35";
          c.style.borderColor = (grp !== "all" && g === grp) ? "var(--rx-orange)" : "";
        });
      });
    });
  }

  /* ==================== SOLUTIONS DOMAIN DIRECTORY FILTER (SOL-01) ==================== */
  var domSelect = document.getElementById("domain-module-filter");
  var domReset = document.getElementById("domain-filter-reset");
  var domCards = document.querySelectorAll("[data-domain-modules]");
  var domStatus = document.getElementById("domain-count-status");
  function applyDomainFilter() {
    if (!domSelect) return;
    var val = domSelect.value;
    var shown = 0;
    domCards.forEach(function (c) {
      var list = (c.getAttribute("data-domain-modules") || "").split(",");
      var ok = !val || list.indexOf(val) !== -1;
      c.hidden = !ok;
      if (ok) shown++;
    });
    if (domStatus) domStatus.textContent = shown + " of 8 domains shown";
  }
  if (domSelect) {
    domSelect.addEventListener("change", applyDomainFilter);
    if (domReset) {
      domReset.addEventListener("click", function () {
        domSelect.value = "";
        applyDomainFilter();
      });
    }
  }

  /* ==================== MODULE INTERACTIVE WIDGETS (MOD-04, MOD-05) ==================== */
  document.querySelectorAll("[data-report-mode]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var mode = btn.getAttribute("data-report-mode");
      document.querySelectorAll("[data-report-mode]").forEach(function (b) {
        b.setAttribute("aria-pressed", String(b === btn));
      });
      document.querySelectorAll("[data-report-pane]").forEach(function (p) {
        p.hidden = p.getAttribute("data-report-pane") !== mode;
      });
    });
  });

  var portalDemoForm = document.getElementById("mod04-portal-form");
  if (portalDemoForm) {
    portalDemoForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var lot = (document.getElementById("syn-lot") || {}).value || "LOT-2026-B4";
      var dt = (document.getElementById("syn-date") || {}).value || "2026-12-12";
      var out = document.getElementById("mod04-return-status");
      if (out) {
        out.hidden = false;
        out.textContent = "Returned to Case #SYN-2026-4102 Review Queue: Batch " + lot + ", Outcome Date " + dt + " verified.";
      }
    });
  }

  /* ==================== PVONE.AI AGENTS FILTER (PVO-02) ==================== */
  var agentFilterBtns = document.querySelectorAll("[data-agent-filter]");
  var agentCards = document.querySelectorAll("[data-agent-workflow]");
  if (agentFilterBtns.length) {
    agentFilterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var wf = btn.getAttribute("data-agent-filter");
        agentFilterBtns.forEach(function (b) { b.setAttribute("aria-pressed", String(b === btn)); });
        agentCards.forEach(function (c) {
          c.hidden = wf !== "all" && c.getAttribute("data-agent-workflow") !== wf;
        });
      });
    });
  }

  /* ==================== OWNERSHIP TCO CALCULATOR (VAL-04) ==================== */
  var tcoForm = document.getElementById("tco-calculator");
  if (tcoForm) {
    var calcTco = function () {
      var years = Number((document.querySelector("input[name='tco-years']:checked") || { value: 3 }).value);
      var bInit = Number(document.getElementById("build-init").value);
      var bAnn = Number(document.getElementById("build-annual").value);
      var sInit = Number(document.getElementById("sub-init").value);
      var sAnn = Number(document.getElementById("sub-annual").value);
      var errEl = document.getElementById("tco-error");
      var resEl = document.getElementById("tco-results");
      if ([bInit, bAnn, sInit, sAnn].some(function (v) { return isNaN(v) || v < 0; })) {
        errEl.hidden = false;
        errEl.textContent = "All cost inputs must be zero or positive USD amounts.";
        resEl.hidden = true;
        return;
      }
      errEl.hidden = true;
      resEl.hidden = false;
      var buildTotal = bInit + bAnn * years;
      var subTotal = sInit + sAnn * years;
      var diff = buildTotal - subTotal;
      var fmt = function (n) { return "$" + Math.round(n).toLocaleString("en-US"); };
      document.getElementById("tco-period-label").textContent = years + "-Year Total (USD)";
      document.getElementById("tco-build-annual-out").textContent = fmt(buildTotal / years) + " / yr";
      document.getElementById("tco-build-total-out").textContent = fmt(buildTotal);
      document.getElementById("tco-sub-annual-out").textContent = fmt(subTotal / years) + " / yr";
      document.getElementById("tco-sub-total-out").textContent = fmt(subTotal);
      document.getElementById("tco-diff-out").textContent = diff === 0 ? "$0 (Equal total cost)" : (diff > 0 ? fmt(diff) + " saved with subscription" : fmt(Math.abs(diff)) + " lower with build");
    };
    tcoForm.addEventListener("input", calcTco);
    tcoForm.addEventListener("change", calcTco);
    calcTco();
  }

  /* ==================== ROI CALCULATOR (VAL-05) ==================== */
  var roiForm = document.getElementById("roi-calculator");
  if (roiForm) {
    var calcRoi = function () {
      var benefit = Number(document.getElementById("roi-benefit").value);
      var cost = Number(document.getElementById("roi-cost").value);
      var out = document.getElementById("roi-output");
      if (isNaN(benefit) || isNaN(cost) || cost <= 0) {
        out.textContent = "Unavailable (cost must be greater than zero)";
      } else {
        var pct = ((benefit - cost) / cost) * 100;
        out.textContent = Math.round(pct * 10) / 10 + "% ROI";
      }
    };
    roiForm.addEventListener("input", calcRoi);
    calcRoi();
  }

  /* ==================== INTERACT URL-PERSISTED FILTERS (RES-01, USA-09) ==================== */
  var interactWrap = document.getElementById("interact-directory");
  if (interactWrap) {
    var fFormat = document.getElementById("int-format");
    var fProduct = document.getElementById("int-product");
    var fDomain = document.getElementById("int-domain");
    var fReset = document.getElementById("int-reset");
    var intCards = document.querySelectorAll("[data-int-format]");
    var intEmpty = document.getElementById("int-empty");
    var intStatus = document.getElementById("int-status");

    var params = new URLSearchParams(window.location.search);
    if (params.get("format") && fFormat) fFormat.value = params.get("format");
    if (params.get("product") && fProduct) fProduct.value = params.get("product");
    if (params.get("domain") && fDomain) fDomain.value = params.get("domain");

    var applyInteract = function (pushUrl) {
      var fv = fFormat ? fFormat.value : "";
      var pv = fProduct ? fProduct.value : "";
      var dv = fDomain ? fDomain.value : "";
      var shown = 0;
      intCards.forEach(function (c) {
        var okF = !fv || c.getAttribute("data-int-format") === fv;
        var okP = !pv || (c.getAttribute("data-int-products") || "").split(",").indexOf(pv) !== -1;
        var okD = !dv || (c.getAttribute("data-int-domains") || "").split(",").indexOf(dv) !== -1;
        var show = okF && okP && okD;
        c.hidden = !show;
        if (show) shown++;
      });
      if (intEmpty) intEmpty.hidden = shown > 0;
      if (intStatus) intStatus.textContent = shown + " resources found";
      if (pushUrl) {
        var next = new URLSearchParams();
        if (fv) next.set("format", fv);
        if (pv) next.set("product", pv);
        if (dv) next.set("domain", dv);
        var qs = next.toString();
        history.replaceState(null, "", qs ? "?" + qs : window.location.pathname);
      }
    };

    [fFormat, fProduct, fDomain].forEach(function (el) {
      if (el) el.addEventListener("change", function () { applyInteract(true); });
    });
    if (fReset) {
      fReset.addEventListener("click", function () {
        if (fFormat) fFormat.value = "";
        if (fProduct) fProduct.value = "";
        if (fDomain) fDomain.value = "";
        applyInteract(true);
      });
    }
    applyInteract(false);
  }

  /* ==================== INNOVATION, LOCATIONS, CAREERS FILTERS ==================== */
  var simpleFilters = [
    { sel: "release-module-filter", attr: "data-release-module", reset: "release-reset" },
    { sel: "office-region-filter", attr: "data-office-region", reset: "office-reset" },
    { sel: "career-loc-filter", attr: "data-career-loc", reset: "career-reset", sel2: "career-team-filter", attr2: "data-career-team", empty: "career-empty" },
  ];
  simpleFilters.forEach(function (cfg) {
    var s1 = document.getElementById(cfg.sel);
    if (!s1) return;
    var s2 = cfg.sel2 ? document.getElementById(cfg.sel2) : null;
    var items = document.querySelectorAll("[" + cfg.attr + "]");
    var emptyEl = cfg.empty ? document.getElementById(cfg.empty) : null;
    var run = function () {
      var v1 = s1.value;
      var v2 = s2 ? s2.value : "";
      var count = 0;
      items.forEach(function (it) {
        var ok1 = !v1 || it.getAttribute(cfg.attr) === v1;
        var ok2 = !v2 || it.getAttribute(cfg.attr2) === v2;
        it.hidden = !(ok1 && ok2);
        if (ok1 && ok2) count++;
      });
      if (emptyEl) emptyEl.hidden = count > 0;
    };
    s1.addEventListener("change", run);
    if (s2) s2.addEventListener("change", run);
    var rBtn = document.getElementById(cfg.reset);
    if (rBtn) rBtn.addEventListener("click", function () { s1.value = ""; if (s2) s2.value = ""; run(); });
  });

  /* ==================== REQUEST A DEMO FORM (DEM-01..04, USA-10, USA-15) ==================== */
  var demoForm = document.getElementById("request-demo-form");
  if (demoForm) {
    var q = new URLSearchParams(window.location.search);
    var prodSel = document.getElementById("demo-product");
    var domInput = document.getElementById("demo-domain");
    var srcInput = document.getElementById("demo-source");
    if (q.get("product") && prodSel) {
      var target = q.get("product");
      for (var i = 0; i < prodSel.options.length; i++) {
        if (prodSel.options[i].value === target) prodSel.value = target;
      }
    }
    if (q.get("domain") && domInput) domInput.value = q.get("domain");
    if (q.get("source") && srcInput) srcInput.value = q.get("source");

    var started = false;
    demoForm.addEventListener("focusin", function () {
      if (!started) {
        started = true;
        trackEvent("demo_start", { product: prodSel ? prodSel.value : "", source: srcInput ? srcInput.value : "" });
      }
    });

    var submitting = false;
    demoForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (submitting) return;

      var fields = [
        { id: "demo-name", check: function (v) { return v.trim().length >= 2; } },
        { id: "demo-email", check: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); } },
        { id: "demo-org", check: function (v) { return v.trim().length >= 2; } },
        { id: "demo-country", check: function (v) { return v.trim().length > 0; } },
      ];
      var firstInvalid = null;
      fields.forEach(function (f) {
        var el = document.getElementById(f.id);
        var err = document.getElementById(f.id + "-error");
        var ok = el && f.check(el.value);
        if (el) el.setAttribute("aria-invalid", String(!ok));
        if (err) err.hidden = ok;
        if (!ok && !firstInvalid) firstInvalid = el;
      });
      if (firstInvalid) {
        firstInvalid.focus();
        return;
      }

      // Idempotent duplicate protection (DEM-03)
      submitting = true;
      var emailVal = document.getElementById("demo-email").value.trim().toLowerCase();
      var productVal = prodSel ? prodSel.value : "Platform Overview";
      var countryVal = document.getElementById("demo-country").value;
      var dedupKey = "rx_demo_dedup_" + emailVal + "_" + productVal;
      var existingRef = sessionStorage.getItem(dedupKey);
      var refId = existingRef || ("RXL-" + Date.now().toString(36).toUpperCase().slice(-6));
      if (!existingRef) {
        sessionStorage.setItem(dedupKey, refId);
        trackEvent("demo_submit", { product: productVal, source: srcInput ? srcInput.value : "direct", lang: LANG });
      }
      var territory = countryVal === "Japan" ? "Japan Enterprise Team (Tokyo)" :
                      countryVal === "United States" ? "North America Sales (Princeton)" :
                      countryVal === "India" ? "India & APAC Team (Noida)" : "Global Enterprise Routing Queue";
      // Store receipt in sessionStorage — zero personal data in URL (DEM-04)
      sessionStorage.setItem("rx_last_receipt", JSON.stringify({
        ref: refId,
        product: productVal,
        domain: domInput ? domInput.value : "",
        territory: territory,
        consent: !!(document.getElementById("demo-consent") && document.getElementById("demo-consent").checked),
        ts: new Date().toISOString(),
      }));
      var confUrl = demoForm.getAttribute("data-confirmation-url") || (BASE + "/confirmation/");
      window.location.href = confUrl;
    });
  }

  // Confirmation Page Hydration (DEM-04)
  var receiptBox = document.getElementById("confirmation-receipt");
  if (receiptBox) {
    try {
      var data = JSON.parse(sessionStorage.getItem("rx_last_receipt") || "null");
      if (data && data.ref) {
        document.getElementById("receipt-ref").textContent = data.ref;
        document.getElementById("receipt-product").textContent = data.product;
        document.getElementById("receipt-territory").textContent = data.territory;
        document.getElementById("receipt-consent").textContent = data.consent ? "Opted in" : "Demo follow-up only (marketing declined)";
      }
    } catch (e) {}
  }

  /* ==================== PARTNER & SAFETY HANDOFF FORMS (COM-05, UTI-04) ==================== */
  var partnerForm = document.getElementById("partner-inquiry-form");
  if (partnerForm) {
    partnerForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var out = document.getElementById("partner-confirm");
      if (out) {
        out.hidden = false;
        out.textContent = "Partner inquiry routed to Partner Alliances Queue (Ref: PRT-" + Date.now().toString(36).toUpperCase().slice(-5) + "). No sales demo lead was created.";
      }
    });
  }

  var safetyForm = document.getElementById("safety-handoff-form");
  if (safetyForm) {
    safetyForm.addEventListener("submit", function (e) {
      e.preventDefault();
      // Strictly bypasses marketing analytics (UTI-04)
      var out = document.getElementById("safety-confirm");
      if (out) {
        out.hidden = false;
        out.textContent = "Restricted Safety Handoff logged at " + new Date().toISOString() + " — Ref: SAF-" + Date.now().toString(36).toUpperCase().slice(-6) + ". Transferred directly to trained Pharmacovigilance intake staff; zero case details emitted to marketing analytics.";
      }
    });
  }

  /* ==================== SITE SEARCH WITH ABBREVIATIONS & SPELLING (UTI-01, USA-08) ==================== */
  var searchForm = document.getElementById("site-search-form");
  var searchInput = document.getElementById("site-search-input");
  var searchResultsEl = document.getElementById("site-search-results");
  var searchSpellEl = document.getElementById("site-search-spell");
  var searchEmptyEl = document.getElementById("site-search-empty");
  var searchIndexScript = document.getElementById("rxlogix-search-index");

  function levenshtein(a, b) {
    a = a.toLowerCase(); b = b.toLowerCase();
    var m = a.length, n = b.length;
    var dp = Array.from({ length: m + 1 }, function () { return new Array(n + 1).fill(0); });
    for (var i = 0; i <= m; i++) dp[i][0] = i;
    for (var j = 0; j <= n; j++) dp[0][j] = j;
    for (i = 1; i <= m; i++) {
      for (j = 1; j <= n; j++) {
        var cost = a[i - 1] === b[j - 1] ? 0 : 1;
        dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      }
    }
    return dp[m][n];
  }

  if (searchForm && searchInput && searchIndexScript) {
    var index = JSON.parse(searchIndexScript.textContent || "[]");
    var runSearch = function (rawQuery) {
      var q = (rawQuery || "").trim();
      searchResultsEl.innerHTML = "";
      if (searchSpellEl) searchSpellEl.hidden = true;
      if (searchEmptyEl) searchEmptyEl.hidden = true;
      if (!q) return;

      var ql = q.toLowerCase();
      var tokens = ql.split(/\s+/).filter(Boolean);
      var scored = index.map(function (item) {
        var titleL = item.title.toLowerCase();
        var kwL = (item.keywords || "").toLowerCase();
        var descL = (item.desc || "").toLowerCase();
        var score = 0;
        if (titleL === ql) score += 120;
        if (kwL.split(",").map(function (s) { return s.trim(); }).indexOf(ql) !== -1) score += 110;
        if (titleL.indexOf(ql) !== -1) score += 60;
        if (kwL.indexOf(ql) !== -1) score += 50;
        if (descL.indexOf(ql) !== -1) score += 25;
        tokens.forEach(function (t) {
          if (titleL.indexOf(t) !== -1) score += 18;
          if (kwL.indexOf(t) !== -1) score += 14;
          if (descL.indexOf(t) !== -1) score += 6;
        });
        return { item: item, score: score };
      }).filter(function (x) { return x.score > 0; })
        .sort(function (a, b) { return b.score - a.score; });

      // Spelling correction for near matches e.g. "PV Reprots" -> "PV Reports" (USA-08)
      if (scored.length === 0 || scored[0].score < 45) {
        var best = null;
        var bestDist = 99;
        index.forEach(function (item) {
          var d = levenshtein(ql, item.title.toLowerCase());
          if (d > 0 && d <= 3 && d < bestDist) {
            bestDist = d;
            best = item;
          }
        });
        if (best && searchSpellEl) {
          searchSpellEl.hidden = false;
          searchSpellEl.innerHTML = (LANG === "ja" ? "もしかして：" : "Did you mean ") +
            '<a href="' + best.url + '" style="font-weight:800">' + best.title + '</a>?';
        }
      }

      if (scored.length === 0) {
        if (searchEmptyEl) searchEmptyEl.hidden = false;
        return;
      }

      scored.slice(0, 12).forEach(function (s) {
        var li = document.createElement("article");
        li.className = "card";
        li.innerHTML =
          '<span class="tag-chip">' + s.item.category + '</span>' +
          '<h3><a href="' + s.item.url + '">' + s.item.title + '</a></h3>' +
          '<p style="margin-bottom:0">' + s.item.desc + '</p>';
        searchResultsEl.appendChild(li);
      });
    };

    searchForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var val = searchInput.value.trim();
      history.replaceState(null, "", val ? "?q=" + encodeURIComponent(val) : window.location.pathname);
      runSearch(val);
    });
    document.querySelectorAll("[data-search-preset]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        searchInput.value = btn.getAttribute("data-search-preset");
        runSearch(searchInput.value);
      });
    });
    var initQ = new URLSearchParams(window.location.search).get("q");
    if (initQ) {
      searchInput.value = initQ;
      runSearch(initQ);
    }
  }

  /* ==================== PRIVACY PREFERENCE ACTIONS (UTI-03) ==================== */
  document.querySelectorAll("[data-set-consent]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      setConsent(btn.getAttribute("data-set-consent"));
    });
  });
  updateConsentDisplays();

  // Emit consented product_view on module pages (DEL-11)
  var pageProduct = document.body.getAttribute("data-product-slug");
  if (pageProduct) {
    trackEvent("product_view", { product: pageProduct, lang: LANG });
  }
})();
