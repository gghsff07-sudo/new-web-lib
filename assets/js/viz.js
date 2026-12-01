/* Study Hub 2027 — viz.js: all 21 interactive visualizations (vanilla).
   Uses window.PlayerSteps / window.TreeDiagram / window.TreeLayout from the
   ported modules. Each renderer: (mountEl) -> void. */
(function () {
  "use strict";
  var PS = window.PlayerSteps || {};
  var TD = window.TreeDiagram;
  var TL = window.TreeLayout;

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html !== undefined) e.innerHTML = html;
    return e;
  }
  function btn(label, cls) {
    var b = el("button", cls || "btn btn-ghost btn-sm", label);
    b.type = "button";
    return b;
  }
  function controls() {
    var c = el("div", "viz-controls");
    return c;
  }

  /* ---------- SVG tree render (BST/AVL nodes) ---------- */
  function svgTree(root, opts) {
    opts = opts || {};
    var nodes = [], edges = [];
    (function walk(n, depth, x0, x1, parent) {
      if (!n) return;
      var x = (x0 + x1) / 2, y = 40 + depth * (opts.gy || 68);
      nodes.push({ x: x, y: y, label: String(n.key), note: n.note || (n.bf !== undefined ? "bf " + n.bf : ""), hl: n.hl });
      if (parent) edges.push([parent, { x: x, y: y }]);
      var self = { x: x, y: y };
      walk(n.left, depth + 1, x0, (x0 + x1) / 2, self);
      walk(n.right, depth + 1, (x0 + x1) / 2, x1, self);
    })(root, 0, 0, opts.w || 640, null);
    var W = opts.w || 640;
    var H = 40 + (opts.depth || 4) * (opts.gy || 68) + 40;
    var s = '<svg viewBox="0 0 ' + W + " " + H + '" style="width:100%;height:auto" role="img" aria-label="Binary tree">';
    edges.forEach(function (e) {
      s += '<line x1="' + e[0].x + '" y1="' + e[0].y + '" x2="' + e[1].x + '" y2="' + e[1].y + '" style="stroke:var(--fig-axis)" stroke-width="2"/>';
    });
    nodes.forEach(function (n) {
      var fill = n.hl ? "var(--accent)" : "var(--node-fill)";
      var stroke = n.hl ? "var(--accent)" : "var(--node-stroke)";
      var txt = n.hl ? "#fff" : "var(--ink)";
      s += '<circle cx="' + n.x + '" cy="' + n.y + '" r="21" style="fill:' + fill + ";stroke:" + stroke + '" stroke-width="2.2"/>';
      s += '<text x="' + n.x + '" y="' + (n.y + 5) + '" text-anchor="middle" style="fill:' + txt + '" font-weight="700" font-size="14" font-family="Poppins,system-ui">' + n.label + "</text>";
      if (n.note) s += '<text x="' + n.x + '" y="' + (n.y + 36) + '" text-anchor="middle" style="fill:var(--ink-muted)" font-size="10.5">' + n.note + "</text>";
    });
    return s + "</svg>";
  }

  /* ---------- StepPlayer: play through recorded frames ---------- */
  function stepPlayer(mount, steps, renderStep, opts) {
    opts = opts || {};
    var i = 0, timer = null, speed = 900;
    var status = el("p", "viz-status", "");
    var stage = el("div", "viz-stage");
    var c = controls();
    var first = btn("⏮"), prev = btn("◀"), play = btn("▶ Play", "btn btn-primary btn-sm"), next = btn("▶"), last = btn("⏭");
    var scrub = el("input", "viz-scrub");
    scrub.type = "range"; scrub.min = 0; scrub.max = Math.max(0, steps.length - 1); scrub.value = 0;
    scrub.setAttribute("aria-label", "Step");
    [first, prev, play, next, last].forEach(function (b) { c.appendChild(b); });
    c.appendChild(scrub);
    if (opts.extra) c.appendChild(opts.extra);
    var wrap = el("div", "viz-player");
    wrap.appendChild(c); wrap.appendChild(status); wrap.appendChild(stage);
    mount.appendChild(wrap);

    function show(n) {
      i = Math.max(0, Math.min(steps.length - 1, n));
      var st = steps[i] || {};
      renderStep(stage, st, i);
      status.innerHTML = (st.desc || st.label || "") + ' <span class="mono-caption" style="margin-left:.5rem">' + (i + 1) + " / " + steps.length + "</span>";
      scrub.value = i;
    }
    function playPause() {
      if (timer) { stop(); return; }
      play.innerHTML = "⏸ Pause";
      timer = setInterval(function () {
        if (i >= steps.length - 1) { stop(); return; }
        show(i + 1);
      }, speed);
    }
    function stop() {
      clearInterval(timer); timer = null; play.innerHTML = "▶ Play";
    }
    first.addEventListener("click", function () { stop(); show(0); });
    prev.addEventListener("click", function () { stop(); show(i - 1); });
    next.addEventListener("click", function () { stop(); show(i + 1); });
    last.addEventListener("click", function () { stop(); show(steps.length - 1); });
    play.addEventListener("click", playPause);
    scrub.addEventListener("input", function () { stop(); show(+scrub.value); });
    show(0);
    return { show: show };
  }

  /* ---------- generic control form ---------- */
  function form(mount) {
    var f = el("div", "viz-form");
    mount.appendChild(f);
    return f;
  }
  function inputRow(f, label, attrs) {
    var row = el("label", "viz-row");
    var span = el("span", "viz-lbl", label);
    var input = el("input", "viz-input");
    for (var k in attrs) input.setAttribute(k, attrs[k]);
    row.appendChild(span); row.appendChild(input);
    f.appendChild(row);
    return input;
  }

  /* ---------- BST/AVL model ---------- */
  function bstInsert(root, key, avl) {
    function height(n) { return n ? n.h : 0; }
    function upd(n) { n.h = 1 + Math.max(height(n.left), height(n.right)); n.bf = height(n.left) - height(n.right); return n; }
    function rotR(y) { var x = y.left; y.left = x.right; x.right = y; upd(y); upd(x); return x; }
    function rotL(x) { var y = x.right; x.right = y.left; y.left = x; upd(x); upd(y); return y; }
    function ins(n, k) {
      if (!n) return { key: k, h: 1, left: null, right: null };
      if (k < n.key) n.left = ins(n.left, k);
      else if (k > n.key) n.right = ins(n.right, k);
      else return n;
      if (!avl) return n;
      upd(n);
      if (n.bf > 1 && k < n.left.key) return rotR(n);
      if (n.bf < -1 && k > n.right.key) return rotL(n);
      if (n.bf > 1 && k > n.left.key) { n.left = rotL(n.left); return rotR(n); }
      if (n.bf < -1 && k < n.right.key) { n.right = rotR(n.right); return rotL(n); }
      return n;
    }
    return ins(root, key);
  }
  function bstFind(root, key) {
    var n = root;
    while (n) { if (key === n.key) return n; n = key < n.key ? n.left : n.right; }
    return null;
  }
  function bstRender(stage, root, depth, highlight) {
    if (highlight) { var f = bstFind(root, highlight); if (f) f.hl = true; }
    stage.innerHTML = svgTree(root, { depth: depth });
  }

  /* ================= RENDERERS ================= */
  var R = {};

  R.stack = function (m) {
    var items = [3, 7, 12];
    var f = form(m);
    var inp = inputRow(f, "Value", { type: "text", value: "42", "aria-label": "Value to push" });
    var push = btn("Push", "btn btn-primary btn-sm"), pop = btn("Pop");
    push.addEventListener("click", function () { var v = inp.value.trim(); if (!v) return; items.push(v); draw(); });
    pop.addEventListener("click", function () { if (!items.length) return; items.pop(); draw(); });
    f.appendChild(push); f.appendChild(pop);
    var stage = el("div", "viz-stage");
    m.appendChild(stage);
    function draw(msg) {
      var s = '<div class="ds-stack">';
      for (var i = items.length - 1; i >= 0; i--) {
        s += '<div class="ds-cell"' + (i === items.length - 1 ? ' data-top="1"' : "") + ">" + String(items[i]).replace(/[<>&]/g, "") + "</div>";
      }
      if (!items.length) s += '<p class="mono-caption" style="text-align:center">Stack is empty — push a value</p>';
      s += '</div><p class="mono-caption" style="text-align:center">top → LIFO · size ' + items.length + (msg ? " · " + msg : "") + "</p>";
      stage.innerHTML = s;
    }
    draw();
  };

  R.queue = function (m) {
    var items = ["A", "B", "C"];
    var f = form(m);
    var inp = inputRow(f, "Value", { type: "text", value: "D", "aria-label": "Value to enqueue" });
    var enq = btn("Enqueue", "btn btn-primary btn-sm"), deq = btn("Dequeue");
    enq.addEventListener("click", function () { var v = inp.value.trim(); if (!v) return; items.push(v); draw(); });
    deq.addEventListener("click", function () { if (!items.length) return; items.shift(); draw(); });
    f.appendChild(enq); f.appendChild(deq);
    var stage = el("div", "viz-stage"); m.appendChild(stage);
    function draw() {
      var s = '<div class="ds-queue">' + (items.length ? items.map(function (v) { return '<div class="ds-cell">' + String(v).replace(/[<>&]/g, "") + "</div>"; }).join("") : '<p class="mono-caption">Queue is empty — enqueue a value</p>') + "</div>";
      s += '<p class="mono-caption" style="text-align:center">front → FIFO · size ' + items.length + "</p>";
      stage.innerHTML = s;
    }
    draw();
  };

  R.circularQueue = function (m) {
    var size = 6, q = ["A", "B", "C"], head = 0;
    var f = form(m);
    var enq = btn("Enqueue X", "btn btn-primary btn-sm"), deq = btn("Dequeue"), wrap = btn("Wrap-around demo");
    f.appendChild(enq); f.appendChild(deq); f.appendChild(wrap);
    var stage = el("div", "viz-stage"); m.appendChild(stage);
    function draw(msg) {
      var cells = "";
      for (var i = 0; i < size; i++) {
        var idx = head + i;
        var v = idx < q.length ? q[idx] : "";
        cells += '<div class="ds-cell' + (v ? "" : " ds-empty") + '"' + (i === 0 ? ' data-top="1"' : "") + ">" + (v || "·") + "</div>";
      }
      stage.innerHTML = '<div class="ds-queue">' + cells + "</div>" +
        '<p class="mono-caption" style="text-align:center">head → …tail · ' + q.length + " / " + size + " used" + (msg ? " · " + msg : "") + "</p>";
    }
    enq.addEventListener("click", function () {
      if (q.length - head >= size) { draw("full — dequeue first (index " + head + " frees on wrap)"); return; }
      q.push(String.fromCharCode(88 + q.length)); draw();
    });
    deq.addEventListener("click", function () { if (q.length - head <= 0) { draw("empty"); return; } head++; draw(); });
    wrap.addEventListener("click", function () { q = ["A", "B", "C"]; head = 3; q.push("X"); draw("head wrapped to index 0 — slots reuse without shifting"); });
    draw();
  };

  R.linkedList = function (m) {
    var nodes = [{ v: 12 }, { v: 99 }, { v: 37 }];
    var f = form(m);
    var inp = inputRow(f, "Value", { type: "text", value: "5", "aria-label": "Value" });
    var sel = el("select", "viz-input");
    sel.innerHTML = '<option value="head">insert at head</option><option value="tail">insert at tail</option><option value="del">delete value</option>';
    var go = btn("Run", "btn btn-primary btn-sm");
    f.appendChild(sel); f.appendChild(go);
    var stage = el("div", "viz-stage"); m.appendChild(stage);
    function draw(msg) {
      var s = nodes.length ? "" : '<p class="mono-caption" style="text-align:center">List is empty</p>';
      s += '<div class="ds-ll">';
      if (nodes.length) {
        s += '<span class="ds-null">head →</span> ';
        nodes.forEach(function (n, i) {
          s += '<span class="ds-cell" data-top="' + (i === 0 ? 1 : 0) + '">' + n.v + "</span> <span class='ds-arrow'>→</span> ";
        });
        s += '<span class="ds-null">NULL</span>';
      }
      s += "</div>";
      s += '<p class="mono-caption" style="text-align:center">singly linked · ' + nodes.length + " nodes" + (msg ? " · " + msg : "") + "</p>";
      stage.innerHTML = s;
    }
    go.addEventListener("click", function () {
      var v = inp.value.trim();
      if (sel.value === "del") {
        var i = nodes.findIndex(function (n) { return String(n.v) === v; });
        if (i >= 0) { nodes.splice(i, 1); draw("deleted " + v); } else draw(v + " not found");
        return;
      }
      if (!v) return;
      if (sel.value === "head") nodes.unshift({ v: v }); else nodes.push({ v: v });
      draw("inserted " + v);
    });
    draw();
  };

  R.terminology = function (m) {
    var tree = { key: "A", left: { key: "B", left: { key: "D" }, right: { key: "E" } }, right: { key: "C", right: { key: "F", left: { key: "G" } } } };
    var stage = el("div", "viz-stage"); m.appendChild(stage);
    var info = el("p", "viz-status", "Tap a node: root / leaf / internal, parent / child / sibling, levels & height.");
    m.appendChild(info);
    stage.innerHTML = svgTree(tree, { depth: 4, gy: 70, w: 560 });
    var terms = {
      A: "<b>Root</b> — the topmost node (no parent). Level 1.",
      B: "<b>Internal node</b> — has children. It is the <b>left child</b> of A and <b>parent</b> of D and E. Sibling of C.",
      C: "<b>Internal node</b> — right child of A. Sibling of B.",
      D: "<b>Leaf</b> — a node with no children. Left child of B, at level 3.",
      E: "<b>Leaf</b> — right child of B, <b>sibling</b> of D.",
      F: "<b>Internal node</b> — right child of C at level 3.",
      G: "<b>Leaf</b> — deepest node: the tree’s <b>height</b> is 4 (levels).",
    };
    stage.addEventListener("click", function (e) {
      var t = e.target.closest("g[data-node], circle");
      if (!t) return;
      var circle = t.tagName === "circle" ? t : t.querySelector("circle");
      var label = circle && circle.nextElementSibling ? circle.nextElementSibling.textContent : null;
      if (label && terms[label]) info.innerHTML = terms[label];
    });
  };

  R.bstTraversal = function (m) {
    var tree = PS.TRACE_TREE || { key: "F", left: { key: "B", left: { key: "A" }, right: { key: "D", left: { key: "C" }, right: { key: "E" } } }, right: { key: "G", right: { key: "I", left: { key: "H" } } } };
    var f = form(m);
    var sel = el("select", "viz-input");
    sel.innerHTML = '<option value="pre">Pre-order (node first)</option><option value="in" selected>In-order (node between)</option><option value="post">Post-order (node last)</option>';
    f.appendChild(sel);
    var stage = el("div", "viz-stage"); m.appendChild(stage);
    function run() {
      m.querySelector(".viz-player") && m.querySelector(".viz-player").remove();
      var steps = PS.recordTraversal(tree, sel.value);
      stepPlayer(m, steps, function (stageEl, st) {
        stageEl.innerHTML = svgTree(st.current ? mark(tree, st.callStack.concat([st.current])) : tree, { depth: 5, w: 560 }) +
          '<p class="mono-caption" style="text-align:center">output: ' + (st.output.join(" ")) + "</p>";
      });
    }
    function mark(t, active) {
      (function w(n) {
        if (!n) return;
        n.hl = active.indexOf(String(n.key)) >= 0;
        w(n.left); w(n.right);
      })(t);
      return t;
    }
    sel.addEventListener("change", run);
    run();
  };

  R.traversalPlayer = R.bstTraversal;

  R.notationPlayer = function (m) {
    var steps = PS.recordNotations ? PS.recordNotations(PS.EXPR_TREE || PS.TRACE_TREE) : [];
    stepPlayer(m, steps, function (stage, st) {
      stage.innerHTML = (st.svg || svgTree(PS.EXPR_TREE || PS.TRACE_TREE, { depth: 5, w: 560 })) +
        '<div class="viz-out"><span class="tag">prefix</span> ' + (st.prefix || st.notation || "") +
        ' <span class="tag">infix</span> ' + (st.infix || "") + ' <span class="tag">postfix</span> ' + (st.postfix || "") + "</div>";
    });
  };

  R.postfixEval = function (m) {
    var f = form(m);
    var inp = inputRow(f, "Postfix expr", { type: "text", value: "5 3 + 8 2 - *", "aria-label": "Postfix expression" });
    var go = btn("Evaluate", "btn btn-primary btn-sm"); f.appendChild(go);
    function run() {
      m.querySelector(".viz-player") && m.querySelector(".viz-player").remove();
      var tokens = PS.tokenizePostfix ? PS.tokenizePostfix(inp.value) : inp.value.split(/\s+/);
      var frames;
      try { frames = PS.recordPostfixEval(tokens); }
      catch (err) { m.appendChild(el("p", "callout exam", "<p class='callout-label'>Error</p>" + err.message)); return; }
      stepPlayer(m, frames, function (stage, st) {
        var s = '<div class="ds-stack">';
        (st.stack || []).slice().reverse().forEach(function (v) { s += '<div class="ds-cell">' + v + "</div>"; });
        s += "</div>";
        if (st.output !== undefined) s += '<p class="mono-caption" style="text-align:center">result: ' + st.output + "</p>";
        stage.innerHTML = s;
      });
    }
    go.addEventListener("click", run);
    run();
  };

  R.infixPostfix = function (m) {
    var f = form(m);
    var inp = inputRow(f, "Infix expr", { type: "text", value: "A + B * C - ( D / E )", "aria-label": "Infix expression" });
    var go = btn("Convert", "btn btn-primary btn-sm"); f.appendChild(go);
    function run() {
      m.querySelector(".viz-player") && m.querySelector(".viz-player").remove();
      var steps = PS.recordInfixToPostfix(PS.tokenizeInfix(inp.value));
      stepPlayer(m, steps, function (stage, st) {
        var s = '<div class="ds-queue">';
        (st.output || []).forEach(function (t) { s += '<div class="ds-cell">' + t + "</div>"; });
        s += "</div><div class='ds-queue'>";
        (st.stack || []).slice().reverse().forEach(function (t) { s += '<div class="ds-cell" data-top="1">' + t + "</div>"; });
        s += "</div>";
        s += '<p class="mono-caption" style="text-align:center">top row: output · bottom row: operator stack (top on left)</p>';
        stage.innerHTML = s;
      });
    }
    go.addEventListener("click", run);
    run();
  };

  R.bst = function (m) {
    var root = null, count = 0;
    var f = form(m);
    var inp = inputRow(f, "Key", { type: "number", value: "50", "aria-label": "Key to insert" });
    var ins = btn("Insert", "btn btn-primary btn-sm"), clr = btn("Clear");
    f.appendChild(ins); f.appendChild(clr);
    var stage = el("div", "viz-stage"); m.appendChild(stage);
    function draw(msg) {
      stage.innerHTML = root ? svgTree(root, { depth: Math.min(6, count), w: 640 }) : '<p class="mono-caption" style="text-align:center">Insert keys to build a BST — left &lt; node &lt; right</p>';
      if (msg) stage.insertAdjacentHTML("beforeend", '<p class="mono-caption" style="text-align:center">' + msg + "</p>");
    }
    ins.addEventListener("click", function () {
      var v = parseInt(inp.value, 10);
      if (isNaN(v)) return;
      root = bstInsert(root, v, false); count++;
      draw();
    });
    clr.addEventListener("click", function () { root = null; count = 0; draw(); });
    [50, 30, 70, 20, 40, 60, 80].forEach(function (v) { root = bstInsert(root, v, false); count++; });
    draw();
  };

  R.bstDelete = function (m) {
    var root = null;
    [50, 30, 70, 20, 40, 60, 80, 65].forEach(function (v) { root = bstInsert(root, v, false); });
    var f = form(m);
    var inp = inputRow(f, "Key", { type: "number", value: "30", "aria-label": "Key to delete" });
    var del = btn("Delete", "btn btn-primary btn-sm"); f.appendChild(del);
    var stage = el("div", "viz-stage"); m.appendChild(stage);
    function delNode(n, k) {
      if (!n) return null;
      if (k < n.key) { n.left = delNode(n.left, k); return n; }
      if (k > n.key) { n.right = delNode(n.right, k); return n; }
      if (!n.left) return n.right;
      if (!n.right) return n.left;
      var s = n.right; while (s.left) s = s.left;
      n.key = s.key; n.right = delNode(n.right, s.key);
      return n;
    }
    del.addEventListener("click", function () {
      var v = parseInt(inp.value, 10);
      root = delNode(root, v);
      stage.innerHTML = root ? svgTree(root, { depth: 5, w: 640 }) : '<p class="mono-caption" style="text-align:center">Tree is empty</p>';
      stage.insertAdjacentHTML("beforeend", '<p class="mono-caption" style="text-align:center">deleted ' + v + " — two-child case swaps in the in-order successor</p>");
    });
    stage.innerHTML = svgTree(root, { depth: 5, w: 640 });
  };

  R.avlTree = function (m) {
    var root = null;
    var f = form(m);
    var inp = inputRow(f, "Key", { type: "number", value: "10", "aria-label": "Key" });
    var ins = btn("Insert", "btn btn-primary btn-sm"), clr = btn("Clear");
    f.appendChild(ins); f.appendChild(clr);
    var stage = el("div", "viz-stage"); m.appendChild(stage);
    function depth(n) { return n ? 1 + Math.max(depth(n.left), depth(n.right)) : 0; }
    function draw() { stage.innerHTML = root ? svgTree(root, { depth: Math.min(6, depth(root)), w: 640, gy: 76 }) : '<p class="mono-caption" style="text-align:center">Insert keys — watch the balance factors rebalance via rotations</p>'; }
    ins.addEventListener("click", function () { var v = parseInt(inp.value, 10); if (!isNaN(v)) { root = bstInsert(root, v, true); draw(); } });
    clr.addEventListener("click", function () { root = null; draw(); });
    [10, 20, 30].forEach(function (v) { root = bstInsert(root, v, true); });
    draw();
  };

  R.avlRotations = function (m) {
    var cases = [
      ["LL — right rotation", { key: 30, left: { key: 20, left: { key: 10 } } }, "bf(+2) at 30, left-heavy chain → rotate right around 30."],
      ["RR — left rotation", { key: 10, right: { key: 20, right: { key: 30 } } }, "bf(−2) at 10, right-heavy chain → rotate left around 10."],
      ["LR — double rotation", { key: 30, left: { key: 10, right: { key: 20 } } }, "Left child is right-heavy → rotate left at 10 first, then right at 30."],
      ["RL — double rotation", { key: 10, right: { key: 30, left: { key: 20 } } }, "Right child is left-heavy → rotate right at 30 first, then left at 10."],
    ];
    var f = form(m);
    cases.forEach(function (c, i) {
      var b = btn(c[0], "chip");
      b.style.marginRight = ".4rem";
      b.addEventListener("click", function () { draw(i); });
      f.appendChild(b);
    });
    var stage = el("div", "viz-stage"); m.appendChild(stage);
    var info = el("p", "viz-status", ""); m.appendChild(info);
    function draw(i) {
      var c = cases[i];
      var fixed = i === 0 ? { key: 20, left: { key: 10 }, right: { key: 30 } } : i === 1 ? { key: 20, left: { key: 10 }, right: { key: 30 } } : { key: 20, left: { key: 10 }, right: { key: 30 } };
      stage.innerHTML = '<div class="viz-two"><div><p class="mono-caption" style="text-align:center">before</p>' + svgTree(c[1], { depth: 3, w: 260 }) + "</div><div><p class='mono-caption' style='text-align:center'>after</p>" + svgTree(fixed, { depth: 3, w: 260 }) + "</div></div>";
      info.innerHTML = c[2];
    }
    draw(0);
  };

  R.avlCases = R.avlRotations;
  R.avlInsert = function (m) {
    var seq = [10, 20, 30, 40, 50, 25];
    var root = null, frames = [];
    seq.forEach(function (v) {
      root = bstInsert(root, v, true);
      frames.push({ tree: JSON.parse(JSON.stringify(root)), desc: "Inserted " + v + " — subtree heights rebalanced where |bf| > 1" });
    });
    stepPlayer(m, frames, function (stage, st) { stage.innerHTML = svgTree(st.tree, { depth: 4, w: 640, gy: 76 }); });
  };
  R.avlCompare = function (m) {
    var seq = [10, 20, 30, 40, 50, 25];
    var plain = null, avl = null;
    seq.forEach(function (v) { plain = bstInsert(plain, v, false); avl = bstInsert(avl, v, true); });
    m.appendChild(el("p", "viz-status", "Same keys inserted in the same order: plain BST degenerates toward a list; AVL stays balanced."));
    m.appendChild(el("div", "viz-two", '<div><p class="mono-caption" style="text-align:center">Plain BST</p>' + svgTree(plain, { depth: 6, w: 300, gy: 52 }) + "</div><div><p class='mono-caption' style='text-align:center'>AVL</p>" + svgTree(avl, { depth: 4, w: 300, gy: 76 }) + "</div>"));
  };

  R.sorting = function (m) {
    var f = form(m);
    var sel = el("select", "viz-input");
    sel.innerHTML = '<option value="bubble">Bubble sort</option><option value="selection">Selection sort</option><option value="insertion">Insertion sort</option>';
    var inp = inputRow(f, "Values", { type: "text", value: "38, 27, 43, 10, 82", "aria-label": "Values to sort" });
    var go = btn("Sort", "btn btn-primary btn-sm");
    f.appendChild(sel); f.appendChild(go);
    function run() {
      m.querySelector(".viz-player") && m.querySelector(".viz-player").remove();
      var a = inp.value.split(/[,\s]+/).filter(Boolean).map(Number).filter(function (v) { return !isNaN(v); });
      var steps = [{ a: a.slice(), i: -1, j: -1, desc: "Start" }];
      function snap(i, j, desc) { steps.push({ a: a.slice(), i: i, j: j, desc: desc }); }
      if (sel.value === "bubble") {
        for (var i = 0; i < a.length - 1; i++)
          for (var j = 0; j < a.length - 1 - i; j++) {
            if (a[j] > a[j + 1]) { var t = a[j]; a[j] = a[j + 1]; a[j + 1] = t; snap(j, j + 1, "swap " + a[j + 1] + " ↔ " + a[j]); }
            else snap(j, j + 1, "compare " + a[j] + " ≤ " + a[j + 1] + " — keep");
          }
      } else if (sel.value === "selection") {
        for (var i2 = 0; i2 < a.length - 1; i2++) {
          var min = i2;
          for (var j2 = i2 + 1; j2 < a.length; j2++) { if (a[j2] < a[min]) min = j2; snap(i2, j2, "min so far: " + a[min]); }
          if (min !== i2) { var t2 = a[i2]; a[i2] = a[min]; a[min] = t2; snap(i2, min, "swap to front"); }
        }
      } else {
        for (var k = 1; k < a.length; k++) {
          var v = a[k], j3 = k - 1;
          while (j3 >= 0 && a[j3] > v) { a[j3 + 1] = a[j3]; snap(k, j3, "shift " + a[j3] + " right"); j3--; }
          a[j3 + 1] = v; snap(k, j3 + 1, "insert " + v);
        }
      }
      stepPlayer(m, steps, function (stage, st) {
        var bars = st.a.map(function (v, idx) {
          var h = 20 + (v / Math.max.apply(null, st.a)) * 100;
          var active = idx === st.i || idx === st.j;
          return '<div class="sort-bar" data-active="' + (active ? 1 : 0) + '"><span>' + v + '</span><div style="height:' + h + 'px"></div></div>';
        }).join("");
        stage.innerHTML = '<div class="sort-stage">' + bars + "</div>";
      });
    }
    go.addEventListener("click", run);
    run();
  };

  R.hash = function (m) {
    var size = 7, table = Array.from({ length: size }, function () { return []; });
    var f = form(m);
    var inp = inputRow(f, "Key", { type: "text", value: "42", "aria-label": "Key to hash" });
    var ins = btn("Insert", "btn btn-primary btn-sm"), clr = btn("Clear");
    f.appendChild(ins); f.appendChild(clr);
    var stage = el("div", "viz-stage"); m.appendChild(stage);
    function draw(msg) {
      var rows = "";
      table.forEach(function (bucket, i) {
        rows += '<div class="hash-row"><span class="hash-i">' + i + "</span>";
        rows += (bucket.length ? bucket.map(function (v) { return '<span class="ds-cell">' + v + "</span>"; }).join("") : '<span class="ds-null">—</span>') + "</div>";
      });
      stage.innerHTML = '<div class="hash-table">' + rows + "</div>" + (msg ? '<p class="mono-caption" style="text-align:center">' + msg + "</p>" : "");
    }
    ins.addEventListener("click", function () {
      var v = inp.value.trim(); if (!v) return;
      var h = 0; for (var i = 0; i < v.length; i++) h = (h * 31 + v.charCodeAt(i)) >>> 0;
      var idx = h % size;
      table[idx].push(v);
      draw("hash(\"" + v + "\") mod " + size + " = " + idx + (table[idx].length > 1 ? " — collision, chained" : ""));
    });
    clr.addEventListener("click", function () { table = Array.from({ length: size }, function () { return []; }); draw(); });
    ["15", "28", "17"].forEach(function (v) {
      var h = 0; for (var i = 0; i < v.length; i++) h = (h * 31 + v.charCodeAt(i)) >>> 0;
      table[h % size].push(v);
    });
    draw();
  };

  R.ppc = function (m) {
    var pts = [{ x: 0, y: 20, l: "A" }, { x: 5, y: 19, l: "B" }, { x: 10, y: 17, l: "C" }, { x: 15, y: 13, l: "D" }, { x: 18, y: 7, l: "E" }, { x: 20, y: 0, l: "F" }];
    var inside = [{ x: 8, y: 10, l: "U" }, { x: 12, y: 16, l: "X" }];
    var f = form(m);
    var out = btn("Show attainable points", "chip"); f.appendChild(out);
    var stage = el("div", "viz-stage"); m.appendChild(stage);
    var info = el("p", "viz-status", "Points on the curve use all resources efficiently (A–F). Inside = attainable but inefficient. Outside = unattainable today.");
    m.appendChild(info);
    var showIn = false;
    function draw() {
      var s = '<svg viewBox="0 0 460 340" style="width:100%;height:auto" role="img" aria-label="Production possibility curve">';
      s += '<line x1="50" y1="300" x2="440" y2="300" class="axisln" style="stroke:var(--fig-axis)" stroke-width="2"/><line x1="50" y1="300" x2="50" y2="20" class="axisln" style="stroke:var(--fig-axis)" stroke-width="2"/>';
      s += '<path d="M' + pts.map(function (p) { return 50 + p.x * 19.5 + "," + (300 - p.y * 14); }).join(" L") + '" style="fill:none;stroke:var(--fig-primary)" stroke-width="3" stroke-linecap="round"/>';
      pts.forEach(function (p) {
        s += '<circle cx="' + (50 + p.x * 19.5) + '" cy="' + (300 - p.y * 14) + '" r="6" style="fill:var(--node-fill);stroke:var(--node-stroke)" stroke-width="2.4"/>';
        s += '<text x="' + (60 + p.x * 19.5) + '" y="' + (296 - p.y * 14) + '" style="fill:var(--ink)" font-weight="700" font-size="13">' + p.l + "</text>";
      });
      if (showIn) inside.forEach(function (p) {
        var ok = p.l === "U";
        s += '<circle cx="' + (50 + p.x * 19.5) + '" cy="' + (300 - p.y * 14) + '" r="6" style="fill:' + (ok ? "var(--ok)" : "var(--danger)") + '"/>';
        s += '<text x="' + (60 + p.x * 19.5) + '" y="' + (296 - p.y * 14) + '" style="fill:' + (ok ? "var(--ok)" : "var(--danger)") + '" font-weight="700" font-size="13">' + p.l + (ok ? " (inefficient)" : " (unattainable)") + "</text>";
      });
      s += '<text x="410" y="322" style="fill:var(--ink-muted)" font-size="13" font-style="italic">Good X</text><text x="18" y="30" style="fill:var(--ink-muted)" font-size="13" font-style="italic">Good Y</text>';
      stage.innerHTML = s + "</svg>";
    }
    out.addEventListener("click", function () { showIn = !showIn; out.setAttribute("aria-pressed", String(showIn)); draw(); });
    draw();
  };

  R.parabola = function (m) {
    var f = form(m);
    function slider(lbl, val) {
      var row = el("label", "viz-row");
      row.innerHTML = '<span class="viz-lbl">' + lbl + "</span>";
      var s = el("input", "viz-input"); s.type = "range"; s.min = -5; s.max = 5; s.step = 0.5; s.value = val;
      row.appendChild(s); f.appendChild(row);
      return s;
    }
    var a = slider("a", 1), b = slider("b", 0), c = slider("c", 0);
    var stage = el("div", "viz-stage"); m.appendChild(stage);
    var info = el("p", "viz-status"); m.appendChild(info);
    function draw() {
      var A = +a.value, B = +b.value, C = +c.value;
      var vx = A ? -B / (2 * A) : 0, vy = A * vx * vx + B * vx + C;
      var s = '<svg viewBox="0 0 460 340" style="width:100%;height:auto" role="img" aria-label="Parabola">';
      s += '<line x1="20" y1="170" x2="440" y2="170" style="stroke:var(--fig-axis)" stroke-width="1.6"/><line x1="230" y1="15" x2="230" y2="325" style="stroke:var(--fig-axis)" stroke-width="1.6"/>';
      var d = "";
      for (var x = -10; x <= 10; x += 0.25) {
        var y = A * x * x + B * x + C;
        var px = 230 + x * 20, py = 170 - y * 18;
        if (py > -80 && py < 420) d += (d ? " L" : "M") + px + "," + py;
      }
      s += '<path d="' + d + '" style="fill:none;stroke:var(--fig-primary)" stroke-width="3"/>';
      s += '<circle cx="' + (230 + vx * 20) + '" cy="' + (170 - vy * 18) + '" r="5" style="fill:var(--accent)"/>';
      s += "</svg>";
      stage.innerHTML = s;
      var disc = B * B - 4 * A * C;
      var roots = disc > 0 && A ? "x = " + ((-B - Math.sqrt(disc)) / (2 * A)).toFixed(2) + " and " + ((-B + Math.sqrt(disc)) / (2 * A)).toFixed(2) : disc === 0 && A ? "double root x = " + vx.toFixed(2) : "no real roots";
      info.innerHTML = "y = " + A + "x² + " + B + "x + " + C + " · vertex (" + vx.toFixed(2) + ", " + vy.toFixed(2) + ") · opens " + (A >= 0 ? "up" : "down") + " · " + roots;
    }
    [a, b, c].forEach(function (s) { s.addEventListener("input", draw); });
    draw();
  };

  /* ---------- mount all viz blocks on the page ---------- */
  function mountAll() {
    document.querySelectorAll("[data-viz-kind]").forEach(function (elx) {
      var kind = elx.getAttribute("data-viz-kind");
      var fn = R[kind];
      if (fn) {
        try { fn(elx); }
        catch (e) {
          elx.innerHTML = '<p class="callout warn"><p class="callout-label">Visualizer unavailable</p>' + kind + ": " + e.message + "</p>";
        }
      } else {
        elx.innerHTML = '<p class="mono-caption">Visualizer coming soon: ' + kind + "</p>";
      }
    });
  }
  if (document.readyState !== "loading") mountAll();
  else document.addEventListener("DOMContentLoaded", mountAll);
})();
