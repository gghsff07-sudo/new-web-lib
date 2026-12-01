/* ============================================================
   Study Hub 2027 — core.js
   Theme manager · shell wiring · progress storage · toasts
   Loaded on every page (defer). No dependencies.
   ============================================================ */
(function () {
  "use strict";

  var SH = (window.SH = window.SH || {});

  /* ---------------- Icons (lucide-style inline SVG paths) ---------------- */
  var P = {
    home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
    library: '<path d="m16 6 4 14"/><path d="M12 6v14"/><path d="M8 8v12"/><path d="M4 4v16"/>',
    quiz: '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>',
    cards: '<rect width="8" height="12" x="14" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2v10c0 1.1-.9 2-2 2"/>',
    tools: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    palette: '<path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z"/><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/>',
    menu: '<line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/>',
    close: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    chevronL: '<path d="m15 18-6-6 6-6"/>',
    chevronR: '<path d="m9 18 6-6-6-6"/>',
    chevronD: '<path d="m6 9 6 6 6-6"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    clipboard: '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>',
    scroll: '<path d="M8 21h12a2 2 0 0 0 2-2v-2H10v2a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v3h4"/><path d="M19 17V5a2 2 0 0 0-2-2H4"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    bulb: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
    warn: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    rotate: '<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>',
    sparkles: '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    arrowUp: '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
    play: '<polygon points="6 3 20 12 6 21 6 3"/>',
    pause: '<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/>',
    skipB: '<polygon points="19 20 9 12 19 4 19 20"/><line x1="5" x2="5" y1="19" y2="5"/>',
    skipF: '<polygon points="5 4 15 12 5 20 5 4"/><line x1="19" x2="19" y1="5" y2="19"/>',
    expand: '<path d="M21 21v-6h-6"/><path d="M3 21v-6h6"/><path d="M21 3v6h-6"/><path d="M3 3v6h6"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
    book: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>',
    file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>',
    pdf: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M9 15h1.5a1.5 1.5 0 0 0 0-3H9v6"/>',
    star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    calc: '<rect width="16" height="20" x="4" y="2" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><line x1="16" x2="16" y1="14" y2="18"/><path d="M16 10h.01"/><path d="M12 10h.01"/><path d="M8 10h.01"/><path d="M12 14h.01"/><path d="M8 14h.01"/><path d="M12 18h.01"/><path d="M8 18h.01"/>',
    cake: '<path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8"/><path d="M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1"/><path d="M2 21h20"/><path d="M7 8v3"/><path d="M12 8v3"/><path d="M17 8v3"/><path d="M7 4h.01"/><path d="M12 4h.01"/><path d="M17 4h.01"/>',
    vote: '<path d="M9 12l2 2 4-4"/><rect width="16" height="16" x="4" y="4" rx="2"/>',
    grad: '<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>',
    grid: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/><path d="M9 3v18"/><path d="M15 3v18"/>',
  };

  /** Build an inline SVG icon. name -> <svg class="ic ..." viewBox="0 0 24 24"> */
  SH.icon = function (name, cls) {
    return (
      '<svg class="' + (cls || "ic") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (P[name] || "") +
      "</svg>"
    );
  };
  SH.iconPath = P;

  /* ---------------- Theme manager ---------------- */
  var THEMES = ["light", "dark"];
  var ACCENTS = ["indigo", "emerald", "amber", "rose", "cyan"];

  function applyTheme(mode, accent) {
    document.documentElement.setAttribute("data-theme", mode);
    document.documentElement.setAttribute("data-accent", accent);
  }

  SH.theme = {
    init: function () {
      var savedMode = null,
        savedAccent = null;
      try {
        savedMode = localStorage.getItem("sh:theme");
        savedAccent = localStorage.getItem("sh:accent");
      } catch (e) {}
      var mode =
        savedMode === "light" || savedMode === "dark"
          ? savedMode
          : window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light";
      var accent = ACCENTS.indexOf(savedAccent) >= 0 ? savedAccent : "indigo";
      applyTheme(mode, accent);
      this._syncPopovers(mode, accent);
      var mql = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)");
      if (mql) {
        var self = this;
        mql.addEventListener
          ? mql.addEventListener("change", function (e) {
              try {
                if (!localStorage.getItem("sh:theme")) {
                  var acc = localStorage.getItem("sh:accent") || "indigo";
                  applyTheme(e.matches ? "dark" : "light", acc);
                  self._syncPopovers(e.matches ? "dark" : "light", acc);
                }
              } catch (err) {}
            })
          : (mql.onchange = null);
      }
    },
    setMode: function (mode) {
      if (THEMES.indexOf(mode) < 0) return;
      try {
        localStorage.setItem("sh:theme", mode);
      } catch (e) {}
      applyTheme(mode, document.documentElement.getAttribute("data-accent") || "indigo");
      this._syncPopovers(mode, document.documentElement.getAttribute("data-accent") || "indigo");
    },
    setAccent: function (accent) {
      if (ACCENTS.indexOf(accent) < 0) return;
      try {
        localStorage.setItem("sh:accent", accent);
      } catch (e) {}
      applyTheme(document.documentElement.getAttribute("data-theme") || "light", accent);
      this._syncPopovers(document.documentElement.getAttribute("data-theme") || "light", accent);
      document.dispatchEvent(new CustomEvent("sh:accentchange"));
    },
    mode: function () {
      return document.documentElement.getAttribute("data-theme") || "light";
    },
    accent: function () {
      return document.documentElement.getAttribute("data-accent") || "indigo";
    },
    _syncPopovers: function (mode, accent) {
      document.querySelectorAll("[data-theme-pop]").forEach(function (pop) {
        pop.querySelectorAll(".mode-btn").forEach(function (b) {
          b.setAttribute("aria-pressed", String(b.getAttribute("data-mode") === mode));
        });
        pop.querySelectorAll(".swatch").forEach(function (s) {
          s.setAttribute("aria-pressed", String(s.getAttribute("data-accent") === accent));
        });
      });
    },
  };

  /* ---------------- Toasts ---------------- */
  var toastRegion = null;
  SH.toast = function (msg, ms) {
    if (!toastRegion) {
      toastRegion = document.createElement("div");
      toastRegion.className = "toast-region";
      toastRegion.setAttribute("role", "status");
      toastRegion.setAttribute("aria-live", "polite");
      document.body.appendChild(toastRegion);
    }
    var t = document.createElement("div");
    t.className = "toast";
    t.textContent = msg;
    toastRegion.appendChild(t);
    setTimeout(function () {
      t.style.transition = "opacity .3s ease";
      t.style.opacity = "0";
      setTimeout(function () {
        t.remove();
      }, 320);
    }, ms || 2400);
  };

  /* ---------------- Progress store (books + quizzes) ----------------
     Keys (all namespaced under "sh:"):
       progress:<bookSlug>            -> JSON array of completed chapter slugs
       notequiz:<book>:<chapter>      -> quiz answers per chapter (reader)
       quizbank:<bankId>:<quizId>     -> quiz-center attempt {score,total,at}
  ------------------------------------------------------------------ */
  function readJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var v = JSON.parse(raw);
      return v === null || v === undefined ? fallback : v;
    } catch (e) {
      return fallback;
    }
  }
  function writeJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  SH.store = {
    get: readJSON,
    set: writeJSON,
    completed: function (bookSlug) {
      var arr = readJSON("sh:progress:" + bookSlug, []);
      return Array.isArray(arr) ? arr : [];
    },
    isCompleted: function (bookSlug, chapterSlug) {
      return SH.store.completed(bookSlug).indexOf(chapterSlug) >= 0;
    },
    toggleChapter: function (bookSlug, chapterSlug) {
      var list = SH.store.completed(bookSlug);
      var i = list.indexOf(chapterSlug);
      var nowDone;
      if (i >= 0) {
        list.splice(i, 1);
        nowDone = false;
      } else {
        list.push(chapterSlug);
        nowDone = true;
      }
      writeJSON("sh:progress:" + bookSlug, list);
      document.dispatchEvent(
        new CustomEvent("sh:progress", { detail: { book: bookSlug, chapter: chapterSlug, done: nowDone } })
      );
      return nowDone;
    },
  };

  /* ---------------- Shell wiring ----------------
     The generator emits the shell markup; this wires it up.        */
  SH.wireShell = function () {
    // Theme popover toggles
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        var pop = document.querySelector("[data-theme-pop]");
        if (!pop) return;
        var open = pop.classList.toggle("open");
        pop.setAttribute("aria-hidden", String(!open));
        btn.setAttribute("aria-expanded", String(open));
      });
    });
    document.addEventListener("click", function (e) {
      document.querySelectorAll("[data-theme-pop].open").forEach(function (pop) {
        if (!pop.contains(e.target)) {
          pop.classList.remove("open");
          pop.setAttribute("aria-hidden", "true");
          var btn = document.querySelector("[data-theme-toggle]");
          if (btn) btn.setAttribute("aria-expanded", "false");
        }
      });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        document.querySelectorAll("[data-theme-pop].open").forEach(function (pop) {
          pop.classList.remove("open");
          pop.setAttribute("aria-hidden", "true");
        });
        SH.drawer && SH.drawer.close();
      }
    });
    // Mode buttons + swatches
    document.querySelectorAll(".mode-btn").forEach(function (b) {
      b.addEventListener("click", function () {
        SH.theme.setMode(b.getAttribute("data-mode"));
      });
    });
    document.querySelectorAll(".swatch").forEach(function (s) {
      s.addEventListener("click", function () {
        SH.theme.setAccent(s.getAttribute("data-accent"));
      });
    });

    // Mobile drawer (chapter nav) if present
    var drawer = document.querySelector("[data-drawer]");
    var openBtn = document.querySelector("[data-drawer-open]");
    var scrim = document.querySelector("[data-scrim]");
    if (drawer) {
      var close = function () {
        drawer.classList.remove("open");
        if (scrim) scrim.classList.remove("open");
        document.body.style.overflow = "";
        drawer.setAttribute("aria-hidden", "true");
      };
      SH.drawer = {
        open: function () {
          drawer.classList.add("open");
          if (scrim) scrim.classList.add("open");
          document.body.style.overflow = "hidden";
          drawer.setAttribute("aria-hidden", "false");
        },
        close: close,
      };
      if (openBtn) openBtn.addEventListener("click", function () { SH.drawer.open(); });
      if (scrim) scrim.addEventListener("click", close);
      drawer.querySelectorAll("[data-drawer-close]").forEach(function (b) {
        b.addEventListener("click", close);
      });
      // swipe-to-close
      var sx = null;
      drawer.addEventListener(
        "touchstart",
        function (e) { sx = e.touches[0].clientX; },
        { passive: true }
      );
      drawer.addEventListener("touchend", function (e) {
        if (sx !== null && e.changedTouches[0].clientX - sx < -50) close();
        sx = null;
      });
    }
  };

  /* ---------------- Relative asset helper ---------------- */
  SH.asset = function (path) {
    return (document.body.getAttribute("data-asset-root") || "") + path;
  };

  /* ---------------- Boot ---------------- */
  function boot() {
    SH.theme.init();
    SH.wireShell();
    document.dispatchEvent(new CustomEvent("sh:ready"));
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
