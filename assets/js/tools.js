/* Study Hub 2027 — tools.js: birthday studio, calculator, elections. */
(function () {
  "use strict";
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function el(t, c, h) { var e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; }
  function btn(l, c) { var b = el("button", c || "btn btn-ghost btn-sm", l); b.type = "button"; return b; }

  /* =================== Birthday Post Studio =================== */
  function birthday() {
    var root = $("#bd-root");
    if (!root) return;
    var TPL = [
      { id: "t1", name: "Evening Glow", bg: "bg/1.png", accent: "#f59e0b", glow: "rgba(245,158,11,.35)" },
      { id: "t2", name: "Lake Calm", bg: "bg/2.png", accent: "#38bdf8", glow: "rgba(56,189,248,.35)" },
      { id: "t3", name: "Where We Learn", bg: "bg/3.png", accent: "#a78bfa", glow: "rgba(167,139,250,.35)" },
      { id: "t4", name: "Frontier Nature", bg: "bg/4.png", accent: "#34d399", glow: "rgba(52,211,153,.35)" },
    ];
    var A = "../assets/bd/";
    var state = {
      name: "", batch: "9th Batch", faculty: "Faculty of Technology",
      university: "University of Ruhuna", message: "", tpl: TPL[0], img: null, tx: 0, ty: 0, scale: 1.15,
    };

    var form = el("div", "bd-form");
    var preview = el("div", "bd-preview");
    var wrap = el("div", "bd-studio");
    var h = el("h1", null, "Birthday Post Studio");
    var sub = el("p", "hero-sub", "Design a 1080×1350 birthday post — photo, templates, message — then download an HD PNG. Everything runs offline in your browser.");
    root.append(el("header", "page-hero", "<p class='mono-caption'>Tool</p>"));
    root.lastChild.appendChild(h); root.lastChild.appendChild(sub);
    wrap.appendChild(form); wrap.appendChild(preview);
    root.appendChild(wrap);

    function field(label, key, ph) {
      var l = el("label", "bd-field");
      l.innerHTML = "<span>" + label + "</span>";
      var i = el("input", "viz-input");
      i.type = "text"; i.placeholder = ph || "";
      i.value = state[key];
      i.addEventListener("input", function () { state[key] = i.value; render(); });
      l.appendChild(i); form.appendChild(l);
      return i;
    }
    var nameI = field("Name", "name", "Sandakelum");
    field("Batch", "batch", "9th Batch");
    field("Faculty", "faculty", "Faculty of Technology");
    field("University", "university", "University of Ruhuna");
    var msgL = el("label", "bd-field"); msgL.innerHTML = "<span>Message</span>";
    var msgT = el("textarea", "viz-input"); msgT.rows = 4;
    msgT.placeholder = "May this birthday mark the start of an amazing year…";
    msgT.addEventListener("input", function () { state.message = msgT.value; render(); });
    msgL.appendChild(msgT); form.appendChild(msgL);

    var tplRow = el("div", "bd-tpls"); tplRow.innerHTML = "<span class='viz-lbl' style='display:block;margin-bottom:.4rem'>Template</span>";
    TPL.forEach(function (t) {
      var b = el("button", "bd-tpl" + (t === state.tpl ? " active" : ""));
      b.type = "button";
      b.style.background = "url('" + A + t.bg + "') center/cover";
      b.title = t.name; b.setAttribute("aria-label", t.name);
      b.addEventListener("click", function () {
        state.tpl = t;
        tplRow.querySelectorAll(".bd-tpl").forEach(function (x) { x.classList.remove("active"); });
        b.classList.add("active"); render();
      });
      tplRow.appendChild(b);
    });
    form.appendChild(tplRow);

    var imgL = el("div", "bd-field");
    imgL.innerHTML = "<span>Profile photo</span>";
    var imgI = el("input"); imgI.type = "file"; imgI.accept = "image/*";
    var zoomL = el("label", "viz-row"); zoomL.innerHTML = "<span class='viz-lbl'>Zoom</span>";
    var zoom = el("input", "viz-input"); zoom.type = "range"; zoom.min = 100; zoom.max = 220; zoom.value = 115;
    zoomL.appendChild(zoom);
    imgI.addEventListener("change", function () {
      var f = imgI.files && imgI.files[0];
      if (!f) return;
      var rd = new FileReader();
      rd.onload = function () { state.img = rd.result; render(); };
      rd.readAsDataURL(f);
    });
    imgL.appendChild(imgI); imgL.appendChild(zoomL); form.appendChild(imgL);
    zoom.addEventListener("input", function () { state.scale = zoom.value / 100; render(); });

    var dl = btn("Download HD PNG", "btn btn-primary");
    dl.style.marginTop = ".75rem";
    form.appendChild(dl);

    /* preview post */
    var post = el("div", "bd-post");
    var scaleWrap = el("div", "bd-scale");
    preview.appendChild(el("p", "mono-caption", "Live preview · 1080 × 1350"));
    scaleWrap.appendChild(post); preview.appendChild(scaleWrap);

    function nameFont(n) { var l = n.trim().length; return l <= 10 ? 62 : l <= 14 ? 54 : l <= 18 ? 46 : l <= 22 ? 38 : l <= 26 ? 32 : 26; }
    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
    function render() {
      var t = state.tpl;
      var name = state.name || "YOUR NAME";
      post.style.background = "url('" + A + t.bg + "') center/cover";
      post.innerHTML =
        '<div class="bd-shade"></div>' +
        '<img class="bd-hb" alt="" src="' + A + "happy-birthday.png" + '">' +
        '<div class="bd-photo">' + (state.img ? '<img src="' + state.img + '" alt="Profile photo" style="transform:scale(' + state.scale + ')">' : '<span>📷 add a photo</span>') + "</div>" +
        '<div class="bd-bottom">' +
        '<div class="bd-divider" style="background:' + t.accent + ';box-shadow:0 0 12px ' + t.glow + '"></div>' +
        '<div class="bd-name" style="font-size:' + nameFont(name) + 'px">' + esc(name) + "</div>" +
        '<img class="bd-sep" alt="" src="' + A + 'saparater.png">' +
        '<p class="bd-msg">' + esc(state.message || "May this birthday mark the start of an amazing year filled with joy and laughter, thinking of all the great memories we’ve shared as batchmates and looking forward to many more 🎂 💛") + "</p></div>" +
        (state.batch ? '<div class="bd-foot"><p class="bd-batch" style="color:' + t.accent + '">── ' + esc(state.batch) + " ──</p><p class='bd-fac'>" + esc(state.faculty) + "</p><p class='bd-uni'>" + esc(state.university) + "</p></div>" : "");
    }
    render();
    function fit() {
      var w = scaleWrap.clientWidth || 360;
      var sc = w / 1080;
      post.style.transform = "scale(" + sc + ")";
      scaleWrap.style.height = Math.round(1350 * sc) + "px";
    }
    fit();
    window.addEventListener("resize", fit);

    dl.addEventListener("click", function () {
      var cv = document.createElement("canvas");
      cv.width = 1080; cv.height = 1350;
      var x = cv.getContext("2d");
      var t = state.tpl;
      function load(src) {
        return new Promise(function (res, rej) {
          if (!src) return res(null);
          var im = new Image();
          im.onload = function () { res(im); };
          im.onerror = function () { res(null); };
          im.src = src;
        });
      }
      Promise.all([load(A + t.bg), load(A + "happy-birthday.png"), load(A + "saparater.png"), load(state.img)]).then(function (ims) {
        var bg = ims[0], hb = ims[1], sep = ims[2], photo = ims[3];
        if (bg) x.drawImage(bg, 0, 0, 1080, 1350);
        var g = x.createLinearGradient(0, 0, 0, 1350);
        g.addColorStop(0, "rgba(0,0,0,.25)"); g.addColorStop(0.3, "rgba(0,0,0,0)");
        g.addColorStop(0.65, "rgba(0,0,0,.55)"); g.addColorStop(1, "rgba(0,0,0,.85)");
        x.fillStyle = g; x.fillRect(0, 0, 1080, 1350);
        if (hb) x.drawImage(hb, (1080 - 820) / 2, 40, 820, 220);
        x.save();
        x.beginPath(); x.arc(540, 560, 300, 0, Math.PI * 2); x.clip();
        if (photo) {
          var s = 600 * state.scale / Math.max(photo.width, photo.height);
          x.drawImage(photo, 540 - (photo.width * s) / 2, 560 - (photo.height * s) / 2, photo.width * s, photo.height * s);
        } else { x.fillStyle = "rgba(255,255,255,.08)"; x.fillRect(0, 0, 1080, 1350); }
        x.restore();
        x.strokeStyle = t.accent; x.lineWidth = 6;
        x.beginPath(); x.arc(540, 560, 304, 0, Math.PI * 2); x.stroke();
        function centerText(txt, y, font, color) {
          x.font = font; x.fillStyle = color; x.textAlign = "center";
          x.fillText(txt, 540, y);
        }
        centerText("", 0, "26px Poppins", "#fff");
        var name = (state.name || "YOUR NAME").toUpperCase();
        var fs2 = nameFont(name);
        centerText(name, 950, "900 " + fs2 + "px Poppins, sans-serif", "#111");
        if (sep) x.drawImage(sep, (1080 - 1200 * 0.9) / 2, 980, 1080, 58);
        var msg = state.message || "May this birthday mark the start of an amazing year filled with joy and laughter, thinking of all the great memories we’ve shared as batchmates and looking forward to many more 🎂 💛";
        x.font = "26px Poppins, sans-serif"; x.fillStyle = "rgba(255,255,255,.9)";
        x.textAlign = "center";
        var words = msg.split(/\s+/), line = "", lines = [];
        words.forEach(function (wd) {
          var test = line ? line + " " + wd : wd;
          if (x.measureText(test).width > 860 && line) { lines.push(line); line = wd; }
          else line = test;
        });
        if (line) lines.push(line);
        lines.slice(0, 6).forEach(function (ln, i) { x.fillText(ln, 540, 1040 + i * 46); });
        if (state.batch) {
          centerText("── " + state.batch + " ──", 1286, "600 28px Poppins, sans-serif", t.accent);
          centerText(state.faculty, 1320, "24px Poppins, sans-serif", "rgba(255,255,255,.75)");
        }
        cv.toBlob(function (blob) {
          var a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = "birthday-" + (state.name || "post").toLowerCase().replace(/\s+/g, "-") + ".png";
          a.click();
          setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
        }, "image/png");
      });
    });
  }

  /* =================== Calculator =================== */
  function calculator() {
    var root = $("#calc-root");
    if (!root) return;
    var disp = "0", prev = null, op = null, fresh = true, hist = [];
    root.appendChild(el("header", "page-hero", "<p class='mono-caption'>Tool</p><h1>Calculator</h1>"));
    var box = el("div", "calc");
    var screen = el("div", "calc-screen");
    var expr = el("div", "calc-expr", "");
    var out = el("div", "calc-out", "0");
    screen.append(expr, out);
    var pad = el("div", "calc-pad");
    var keys = ["C", "±", "%", "÷", "7", "8", "9", "×", "4", "5", "6", "−", "1", "2", "3", "+", "0", ".", "⌫", "="];
    box.append(screen, pad);
    root.appendChild(box);
    var histEl = el("div", "calc-hist");
    root.appendChild(histEl);
    function upd() {
      out.textContent = disp;
      expr.textContent = prev !== null ? prev + " " + (op || "") + " " : "";
    }
    function calc(a, b, o) {
      if (o === "+") return a + b; if (o === "−") return a - b;
      if (o === "×") return a * b; if (o === "÷") return b === 0 ? NaN : a / b;
      return b;
    }
    function press(k) {
      if (/[0-9]/.test(k)) { disp = fresh || disp === "0" ? k : disp + k; fresh = false; }
      else if (k === ".") { if (fresh) { disp = "0."; fresh = false; } else if (disp.indexOf(".") < 0) disp += "."; }
      else if (k === "C") { disp = "0"; prev = null; op = null; fresh = true; }
      else if (k === "⌫") { disp = disp.length > 1 ? disp.slice(0, -1) : "0"; }
      else if (k === "±") { disp = disp.charAt(0) === "-" ? disp.slice(1) : "-" + disp; }
      else if (k === "%") { disp = String(parseFloat(disp) / 100); }
      else if ("+−×÷".indexOf(k) >= 0) {
        if (prev !== null && op && !fresh) {
          var r = calc(prev, parseFloat(disp), op);
          disp = String(+r.toFixed(10)); prev = parseFloat(disp);
        } else prev = parseFloat(disp);
        op = k; fresh = true;
      } else if (k === "=") {
        if (prev !== null && op) {
          var b = parseFloat(disp), a = prev;
          var r2 = calc(a, b, op);
          if (isNaN(r2)) { disp = "Error"; } else {
            hist.unshift(a + " " + op + " " + b + " = " + +r2.toFixed(10));
            hist = hist.slice(0, 8);
            disp = String(+r2.toFixed(10));
          }
          prev = null; op = null; fresh = true;
          histEl.innerHTML = "<p class='mono-caption' style='margin:.8rem 0 .4rem'>History</p>" + (hist.map(function (h) { return "<p class='calc-hline'>" + h + "</p>"; }).join("") || "<p class='mono-caption'>No calculations yet</p>");
        }
      }
      upd();
    }
    keys.forEach(function (k) {
      var b = el("button", "calc-key" + ("+−×÷=".indexOf(k) >= 0 ? (k === "=" ? " primary" : " op") : ""), k);
      b.type = "button";
      b.addEventListener("click", function () { press(k); });
      pad.appendChild(b);
    });
    document.addEventListener("keydown", function (e) {
      if (!document.body.contains(pad) || document.activeElement.tagName === "INPUT" || document.activeElement.tagName === "TEXTAREA") return;
      var map = { "/": "÷", "*": "×", "-": "−", "+": "+", "Enter": "=", "=": "=", "Backspace": "⌫", "Escape": "C", "c": "C", "%": "%", ".": "." };
      if (/[0-9]/.test(e.key)) { press(e.key); e.preventDefault(); }
      else if (map[e.key]) { press(map[e.key]); e.preventDefault(); }
    });
  }

  /* =================== Elections =================== */
  function elections() {
    var root = $("#vote-root");
    if (!root) return;
    var students = [
      { id: 1, name: "Alex Johnson", tg: "TG2001", gender: "male", votes: 0, nom: true },
      { id: 2, name: "Maria Garcia", tg: "TG2015", gender: "female", votes: 0, nom: true },
      { id: 3, name: "James Chen", tg: "TG2023", gender: "male", votes: 0, nom: true },
      { id: 4, name: "Sarah Williams", tg: "TG2042", gender: "female", votes: 0, nom: true },
      { id: 5, name: "David Kumar", tg: "TG2058", gender: "male", votes: 0, nom: true },
      { id: 6, name: "Emma Brown", tg: "TG2067", gender: "female", votes: 0, nom: true },
      { id: 7, name: "Michael Lee", tg: "TG2089", gender: "male", votes: 0, nom: true },
      { id: 8, name: "Olivia Davis", tg: "TG2103", gender: "female", votes: 0, nom: true },
    ];
    var voted = JSON.parse(localStorage.getItem("sh:vote:voted") || "[]");
    var enabled = localStorage.getItem("sh:vote:enabled") === "1";
    root.appendChild(el("header", "page-hero", "<p class='mono-caption'>Tool · simulation</p><h1>Class Rep Voting</h1><p class='hero-sub'>A simulated class-rep election — verify with any registered TG number, nominate candidates, vote for a boy and girl rep, watch live results. All local, nothing leaves your browser.</p>"));
    var app = el("div", "vote-app");
    root.appendChild(app);
    function save() { localStorage.setItem("sh:vote:voted", JSON.stringify(voted)); }
    function results() {
      var boys = students.filter(function (s) { return s.gender === "male"; }).sort(function (a, b) { return b.votes - a.votes; });
      var girls = students.filter(function (s) { return s.gender === "female"; }).sort(function (a, b) { return b.votes - a.votes; });
      function col(list, title) {
        return "<div class='vote-col'><h3>" + title + " rep</h3>" + list.map(function (s, i) {
          return "<div class='vote-row'><span>" + (i === 0 ? "🏆 " : "") + s.name + "</span><b>" + s.votes + "</b></div>";
        }).join("") + "</div>";
      }
      app.innerHTML = "<h2 class='h-section'>Live results</h2><div class='vote-results'>" + col(boys, "Boy") + col(girls, "Girl") + "</div>";
      var b = btn("Back to voting", "btn btn-ghost btn-sm"); b.style.marginTop = "1rem";
      b.addEventListener("click", function () { render(); });
      app.appendChild(b);
    }
    function render(verifyMsg) {
      var nom = students.filter(function (s) { return s.nom; });
      var boys = nom.filter(function (s) { return s.gender === "male" && voted.indexOf(s.id) < 0; });
      var girls = nom.filter(function (s) { return s.gender === "female" && voted.indexOf(s.id) < 0; });
      app.innerHTML =
        "<div class='vote-verify card'><h3>1 · Verify you’re a class member</h3>" +
        "<p class='mono-caption'>Enter any TG number from the demo roster (e.g. " + students[0].tg + ") — the 6-digit code shows in the code box (simulated WhatsApp).</p>" +
        "<div class='vote-row-inline'><input class='viz-input' id='v-tg' placeholder='TG number' value='" + students[0].tg + "'><input class='viz-input' id='v-code' placeholder='—— ——' maxlength='6'><button class='btn btn-primary btn-sm' id='v-send'>Send code</button></div>" +
        "<p id='v-msg' class='viz-status'>" + (verifyMsg || "") + "</p></div>" +
        "<div class='card' style='margin-top:1rem;padding:1rem'><h3>2 · Vote — " + (enabled ? "open" : "closed") + "</h3>" +
        "<p class='mono-caption'>One vote per candidate. " + voted.length + " vote(s) cast.</p>" +
        "<div class='vote-cols'><div class='vote-col'><h4>Boy rep</h4>" + boys.map(function (s) { return "<button type='button' class='vote-btn' data-id='" + s.id + "'" + (enabled ? "" : " disabled") + ">" + s.name + "</button>"; }).join("") + "</div>" +
        "<div class='vote-col'><h4>Girl rep</h4>" + girls.map(function (s) { return "<button type='button' class='vote-btn' data-id='" + s.id + "'" + (enabled ? "" : " disabled") + ">" + s.name + "</button>"; }).join("") + "</div></div>" +
        "<div class='qp-actions'><button class='btn btn-primary btn-sm' id='v-open'" + (enabled ? " disabled" : "") + ">Open voting (admin)</button><button class='btn btn-ghost btn-sm' id='v-results'>Results</button><button class='btn btn-ghost btn-sm' id='v-reset'>Reset</button></div></div>";
      var code = "";
      $("#v-send").addEventListener("click", function () {
        var tg = $("#v-tg").value.trim();
        var s = students.find(function (st) { return st.tg === tg; });
        if (!s) { $("#v-msg").textContent = "Not on the demo roster — try " + students[0].tg; return; }
        code = String(Math.floor(100000 + Math.random() * 900000));
        $("#v-msg").innerHTML = "Code sent (simulated): <b>" + code + "</b> — click Send again or type it in the box and press the field’s Enter to verify.";
        if ($("#v-code").value === code) enable();
      });
      $("#v-code").addEventListener("input", function () { if ($("#v-code").value === code) enable(); });
      function enable() {
        enabled = true; localStorage.setItem("sh:vote:enabled", "1");
        $("#v-msg").innerHTML = "<b style='color:var(--ok)'>Verified — voting open</b>";
        render("Verified ✔ — voting is open");
      }
      $("#v-open").addEventListener("click", function () { enabled = true; localStorage.setItem("sh:vote:enabled", "1"); render("Voting opened by admin"); });
      $("#v-results").addEventListener("click", results);
      $("#v-reset").addEventListener("click", function () {
        students.forEach(function (s) { s.votes = 0; });
        voted = []; enabled = false;
        localStorage.removeItem("sh:vote:voted"); localStorage.removeItem("sh:vote:enabled");
        render("Election reset");
      });
      $$(".vote-btn").forEach(function (b2) {
        b2.addEventListener("click", function () {
          var id = +b2.getAttribute("data-id");
          var s = students.find(function (x) { return x.id === id; });
          if (!s || voted.indexOf(id) >= 0) return;
          s.votes++; voted.push(id); save();
          b2.disabled = true;
          b2.textContent = s.name + " ✓ voted";
          render();
        });
      });
    }
    render();
  }

  function boot() { birthday(); calculator(); elections(); }
  if (document.readyState !== "loading") boot();
  else document.addEventListener("DOMContentLoaded", boot);
})();
