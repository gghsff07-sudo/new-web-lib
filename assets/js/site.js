/* Study Hub 2027 — site.js: reader, quiz, home, flashcards, archive tabs. */
(function () {
  "use strict";
  var SH = (window.SH = window.SH || {});

  function ready(fn) {
    if (document.readyState !== "loading") fn();
    else document.addEventListener("DOMContentLoaded", fn);
  }
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }

  /* ---------------- Reading progress bar ---------------- */
  function wireReadProgress() {
    var bar = $("[data-read-progress]");
    if (!bar) return;
    var inner = bar.firstElementChild;
    var raf = 0;
    function update() {
      raf = 0;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var pct = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      inner.style.transform = "scaleX(" + pct + ")";
    }
    window.addEventListener("scroll", function () { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    update();
  }

  /* ---------------- Mark complete + progress UI ---------------- */
  function refreshProgressUI() {
    window.SH_BOOK_TOTALS = window.SH_BOOK_TOTALS || {};
    $$("[data-progress]").forEach(function (e) {
      var k = e.getAttribute("data-progress");
      var m = /of (\d+)/.exec(e.textContent);
      if (k && m && !window.SH_BOOK_TOTALS[k]) window.SH_BOOK_TOTALS[k] = +m[1];
    });
    $$("[data-progress-label]").forEach(function (e) {
      var k = e.getAttribute("data-progress-label");
      var m = /\/\s*(\d+)/.exec(e.textContent);
      if (k && m && !window.SH_BOOK_TOTALS[k]) window.SH_BOOK_TOTALS[k] = +m[1];
    });
    $$("[data-mark-complete]").forEach(function (btn) {
      var done = SH.store.isCompleted(btn.getAttribute("data-book"), btn.getAttribute("data-chapter"));
      btn.setAttribute("aria-pressed", String(done));
      btn.innerHTML = done
        ? '<svg class="ic ic-16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>Completed'
        : "Mark as complete";
    });
    $$("[data-progress]").forEach(function (el) {
      var book = el.getAttribute("data-progress");
      var list = SH.store.completed(book);
      var total = (window.SH_BOOK_TOTALS && window.SH_BOOK_TOTALS[book]) || 0;
      if (total) el.textContent = list.length + " of " + total + " read";
    });
    $$("[data-progress-fill]").forEach(function (el) {
      var book = el.getAttribute("data-progress-fill");
      var list = SH.store.completed(book);
      var total = (window.SH_BOOK_TOTALS && window.SH_BOOK_TOTALS[book]) || 0;
      el.style.width = (total ? Math.round((list.length / total) * 100) : 0) + "%";
    });
    $$("[data-progress-label]").forEach(function (el) {
      var book = el.getAttribute("data-progress-label");
      var list = SH.store.completed(book);
      var total = (window.SH_BOOK_TOTALS && window.SH_BOOK_TOTALS[book]) || 0;
      if (total) el.textContent = list.length + " / " + total;
    });
    $$(".ch-link").forEach(function (a) {
      var m = a.getAttribute("href");
      var ch = (m || "").replace(".html", "");
      var book = null;
      var sb = a.closest(".book-sidebar") || a.closest(".drawer") || a.closest(".chapter-table");
      if (a.closest(".chapter-table")) return; // book landing rows handled via class only
      var code = null;
      if (sb) {
        var codeEl = $(".bn-code", sb);
        if (codeEl) code = codeEl.textContent.trim();
      }
      if (!window.SH_BOOK_BY_CODE || !code) return;
      book = window.SH_BOOK_BY_CODE[code];
      if (!book) return;
      var done = SH.store.completed(book).indexOf(ch) >= 0;
      a.classList.toggle("done", done);
    });
  }

  /* ---------------- TOC active section ---------------- */
  function wireTOC() {
    var links = $$(".toc-rail a");
    if (!links.length) return;
    var ids = links.map(function (a) { return a.getAttribute("href").slice(1); });
    var sections = ids.map(function (id) { return document.getElementById(id); }).filter(Boolean);
    if (!sections.length) return;
    var raf = 0;
    function update() {
      raf = 0;
      var y = window.scrollY + 120, active = 0;
      sections.forEach(function (s, i) { if (s.offsetTop <= y) active = i; });
      links.forEach(function (a, i) { a.classList.toggle("active", i === active); });
    }
    window.addEventListener("scroll", function () { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    update();
  }

  /* ---------------- Quiz engine (static markup + this behavior) -------- */
  function wireQuiz(root) {
    $$("section.quiz", root || document).forEach(function (quizEl) {
      if (quizEl.dataset.wired) return;
      quizEl.dataset.wired = "1";
      var storageKey = quizEl.getAttribute("data-storage");
      var opts = $$(".q-opt", quizEl);
      var resetBtn = $(".quiz-reset", quizEl);
      var checkBtn = $(".quiz-check", quizEl);
      var badge = $(".score-badge", quizEl);

      function questions() {
        return $$(".quiz-q", quizEl).map(function (q) {
          return {
            el: q,
            answer: $(".q-opt[data-answer]", q) ? +$(".q-opt[data-answer]", q).getAttribute("data-o") : 0,
            picked: null,
          };
        });
      }
      function load() {
        if (!storageKey) return null;
        try {
          var raw = localStorage.getItem("sh:" + storageKey);
          if (!raw) return null;
          var saved = JSON.parse(raw);
          if (!Array.isArray(saved.answers)) return null;
          return saved;
        } catch (e) { return null; }
      }
      function save(answers, checked) {
        if (!storageKey) return;
        try { localStorage.setItem("sh:" + storageKey, JSON.stringify({ answers: answers, checked: checked })); } catch (e) {}
      }
      function state() { return questions().map(function (q) { return q.picked; }); }
      function checked() { return quizEl.dataset.checked === "1"; }

      function select(qi, oi) {
        if (checked()) return;
        $$(".q-opt[data-q='" + qi + "']", quizEl).forEach(function (l) {
          l.classList.toggle("selected", +l.getAttribute("data-o") === oi);
          var input = $("input", l);
          if (input) input.checked = +l.getAttribute("data-o") === oi;
        });
        questions()[qi].picked = oi;
        if (resetBtn) resetBtn.disabled = false;
        save(state(), checked());
      }
      function check() {
        quizEl.dataset.checked = "1";
        var qs = questions();
        var score = 0;
        qs.forEach(function (q, qi) {
          $$(".q-opt[data-q='" + qi + "']", quizEl).forEach(function (l) {
            var oi = +l.getAttribute("data-o");
            var correct = q.answer === oi;
            var wrong = q.picked === oi && !correct;
            l.classList.remove("selected");
            l.classList.toggle("correct", correct);
            l.classList.toggle("wrong", wrong);
            l.classList.toggle("dim", checked() && !correct && !wrong);
            var input = $("input", l);
            if (input) input.disabled = true;
          });
          if (q.picked === null) {
            var un = document.createElement("span");
            un.className = "unanswered-badge";
            un.textContent = "Not answered";
            un.style.marginTop = ".5rem";
            q.el.appendChild(un);
          }
          if (q.picked === q.answer) score++;
          var why = $(".q-why", q.el);
          if (why) why.hidden = false;
        });
        if (badge) {
          badge.hidden = false;
          badge.className = "score-badge " + (score / qs.length >= 0.8 ? "pass" : "fail");
          badge.textContent = "Score " + score + " / " + qs.length;
        }
        if (checkBtn) checkBtn.disabled = true;
        if (resetBtn) resetBtn.disabled = false;
        save(state(), true);
      }
      function reset() {
        quizEl.dataset.checked = "0";
        $$(".q-opt", quizEl).forEach(function (l) {
          l.className = "q-opt";
          l.classList.remove("correct", "wrong", "dim", "selected");
          var input = $("input", l);
          if (input) { input.disabled = false; input.checked = false; }
        });
        $$(".unanswered-badge", quizEl).forEach(function (b) { b.remove(); });
        $$(".q-why", quizEl).forEach(function (w) { w.hidden = true; });
        if (badge) badge.hidden = true;
        if (checkBtn) checkBtn.disabled = false;
        if (resetBtn) resetBtn.disabled = true;
        if (storageKey) { try { localStorage.removeItem("sh:" + storageKey); } catch (e) {} }
      }

      opts.forEach(function (l) {
        l.addEventListener("click", function () { select(+l.getAttribute("data-q"), +l.getAttribute("data-o")); });
        var input = $("input", l);
        if (input) input.addEventListener("click", function (e) { e.preventDefault(); select(+l.getAttribute("data-q"), +l.getAttribute("data-o")); });
      });
      if (checkBtn) checkBtn.addEventListener("click", check);
      if (resetBtn) resetBtn.addEventListener("click", reset);

      var saved = load();
      if (saved) {
        saved.answers.forEach(function (a, qi) {
          if (a === null) return;
          var l = $(".q-opt[data-q='" + qi + "'][data-o='" + a + "']", quizEl);
          if (l) { l.classList.add("selected"); var i = $("input", l); if (i) i.checked = true; }
        });
        questions().forEach(function (q, i) { q.picked = saved.answers[i]; });
        if (resetBtn) resetBtn.disabled = false;
        if (saved.checked) check();
      }
    });
  }

  /* ---------------- Quiz drawer ---------------- */
  function wireQuizDrawer() {
    var drawer = $("[data-quiz-drawer]");
    if (!drawer) return;
    var scrim = $("[data-quiz-scrim]");
    function open() {
      drawer.classList.add("open");
      drawer.setAttribute("aria-hidden", "false");
      if (scrim) { scrim.hidden = false; requestAnimationFrame(function () { scrim.classList.add("open"); }); }
      document.body.style.overflow = "hidden";
    }
    function close() {
      drawer.classList.remove("open");
      drawer.setAttribute("aria-hidden", "true");
      if (scrim) { scrim.classList.remove("open"); setTimeout(function () { scrim.hidden = true; }, 250); }
      document.body.style.overflow = "";
    }
    $$("[data-open-quiz]").forEach(function (b) { b.addEventListener("click", open); });
    $$("[data-quiz-close]").forEach(function (b) { b.addEventListener("click", close); });
    if (scrim) scrim.addEventListener("click", close);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
  }

  /* ---------------- Flashcards ---------------- */
  function wireFlashcards() {
    $$(".flash-card > button").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var flipped = btn.parentElement.classList.toggle("flipped");
        btn.setAttribute("aria-pressed", String(flipped));
      });
    });
    $$(".flash-reset").forEach(function (r) {
      r.addEventListener("click", function () {
        var scope = r.closest(".flash-deck-sec") || r.closest(".fd-body") || document;
        $$(".flash-card", scope).forEach(function (c) { c.classList.remove("flipped"); });
        $$(".flash-card > button", scope).forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
      });
    });
  }

  /* ---------------- Interactive mounts (econ charts, trees) ------------- */
  function wireMounts() {
    var tag = $("#mount-data");
    if (!tag) return;
    var data;
    try { data = JSON.parse(tag.textContent); } catch (e) { return; }
    (data.econ || []).forEach(function (spec, i) {
      var el = $('[data-econ="' + i + '"]');
      if (el && !el.getAttribute("data-mounted") && window.EconChart) {
        el.setAttribute("data-mounted", "1");
        try { window.EconChart.mount(el, spec); } catch (e) { el.innerHTML = "chart error: " + e.message; }
      }
    });
    (data.trees || []).forEach(function (t, i) {
      var el = $('[data-tree="' + i + '"]');
      if (el && !el.getAttribute("data-mounted") && window.TreeDiagram) {
        el.setAttribute("data-mounted", "1");
        try { window.TreeDiagram.mount(el, t); } catch (e) { el.innerHTML = "tree error: " + e.message; }
      }
    });
  }

  /* ---------------- Home page ---------------- */
  function wireHome() {
    var grid = $("#book-grid");
    if (grid) {
      var cards = $$(".book-card", grid);
      var empty = $(".empty-search");
      $$("[data-subject]").forEach(function (pill) {
        pill.addEventListener("click", function () {
          $$("[data-subject]").forEach(function (p) { p.setAttribute("aria-pressed", String(p === pill)); });
          var sub = pill.getAttribute("data-subject");
          var n = 0;
          cards.forEach(function (c) {
            var show = sub === "All" || c.getAttribute("data-subject") === sub;
            c.style.display = show ? "" : "none";
            if (show) n++;
          });
          if (empty) empty.hidden = n > 0;
        });
      });
      var input = $("#home-search");
      if (input) {
        input.addEventListener("input", function () {
          var q = input.value.trim().toLowerCase();
          var n = 0;
          cards.forEach(function (c) {
            var show = !q || c.textContent.toLowerCase().indexOf(q) >= 0;
            c.style.display = show ? "" : "none";
            if (show) n++;
          });
          if (empty) empty.hidden = n > 0;
        });
        document.addEventListener("keydown", function (e) {
          if (e.key === "/" && document.activeElement !== input) { e.preventDefault(); input.focus(); }
        });
      }
    }
  }

  /* ---------------- Quiz center ---------------- */
  function wireQuizCenter() {
    var grid = $("#quiz-grid");
    if (!grid) return;
    var cards = $$(".quiz-card", grid);
    var empty = $(".empty-search");
    var activeCat = "All";
    var q = "";
    function apply() {
      var n = 0;
      cards.forEach(function (c) {
        var okCat = activeCat === "All" || c.getAttribute("data-src") === activeCat;
        var okQ = !q || c.textContent.toLowerCase().indexOf(q) >= 0;
        var show = okCat && okQ;
        c.style.display = show ? "" : "none";
        if (show) n++;
      });
      if (empty) empty.hidden = n > 0;
    }
    $$("[data-cat]").forEach(function (pill) {
      pill.addEventListener("click", function () {
        $$("[data-cat]").forEach(function (p) { p.setAttribute("aria-pressed", String(p === pill)); });
        activeCat = pill.getAttribute("data-cat");
        apply();
      });
    });
    var input = $("#quiz-search");
    if (input) {
      input.addEventListener("input", function () { q = input.value.trim().toLowerCase(); apply(); });
      document.addEventListener("keydown", function (e) {
        if (e.key === "/" && document.activeElement !== input) { e.preventDefault(); input.focus(); }
      });
    }
    var shuffleBtn = $("[data-shuffle]");
    if (shuffleBtn) {
      shuffleBtn.addEventListener("click", function () {
        var on = shuffleBtn.getAttribute("aria-pressed") !== "true";
        shuffleBtn.setAttribute("aria-pressed", String(on));
        if (on) shuffleQuiz();
        else location.reload();
      });
    }
  }

  function shuffleQuiz() {
    $$("section.quiz").forEach(function (quizEl) {
      var qs = $$(".quiz-q", quizEl);
      var parent = qs[0].parentNode;
      var frag = document.createDocumentFragment();
      qs.slice().sort(function () { return Math.random() - 0.5; }).forEach(function (q) { frag.appendChild(q); });
      qs.forEach(function (q) { parent.appendChild(frag); });
    });
  }

  /* ---------------- Flashcards page filter ---------------- */
  function wireFlashFilter() {
    var pills = $$("[data-fbook]");
    if (!pills.length) return;
    pills.forEach(function (pill) {
      pill.addEventListener("click", function () {
        pills.forEach(function (p) { p.setAttribute("aria-pressed", String(p === pill)); });
        var book = pill.getAttribute("data-fbook");
        var n = 0;
        $$(".flash-deck-sec").forEach(function (s) {
          var show = book === "All" || s.getAttribute("data-book") === book;
          s.style.display = show ? "" : "none";
          if (show) n++;
        });
        var empty = $(".empty-search");
        if (empty) empty.hidden = n > 0;
      });
    });
  }

  /* ---------------- Archive tabs ---------------- */
  function wireArchiveTabs() {
    var tabs = $$(".arch-tab");
    if (!tabs.length) return;
    tabs.forEach(function (t) {
      t.addEventListener("click", function () {
        tabs.forEach(function (x) { x.setAttribute("aria-selected", String(x === t)); });
        var sec = t.getAttribute("data-sec");
        $$(".arch-pane").forEach(function (p) { p.hidden = p.getAttribute("data-pane") !== sec; });
        window.scrollTo({ top: 0 });
      });
    });
  }

  /* ---------------- Boot ---------------- */
  ready(function () {
    wireReadProgress();
    wireTOC();
    wireQuiz();
    wireQuizDrawer();
    wireFlashcards();
    wireMounts();
    wireHome();
    wireQuizCenter();
    wireFlashFilter();
    wireArchiveTabs();
    document.addEventListener("sh:progress", refreshProgressUI);
    refreshProgressUI();
    window.addEventListener("load", wireMounts);

    $$("[data-mark-complete]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var done = SH.store.toggleChapter(btn.getAttribute("data-book"), btn.getAttribute("data-chapter"));
        SH.toast(done ? "Marked as complete" : "Marked as unread");
      });
    });

    // drawer content already server-rendered; wire close handled by core
    // shift progress label data for chapter pages
  });

  // book totals for progress labels (kept tiny; page provides SH_BOOKS if needed)
  window.SH_BOOK_COUNTS = window.SH_BOOK_COUNTS || {};
})();
