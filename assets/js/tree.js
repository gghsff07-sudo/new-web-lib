/*!
 * TreeLayout + TreeDiagram — dependency-free browser port of the
 * study-notes static tree figure.
 *
 * Ported line by line from:
 *   src/components/book/tree-layout.ts   — pure tidy-tree layout that
 *     computes node positions from a nested TreeDiagramTreeNode
 *     (side-aware left/right children, min gaps, contour packing).
 *   src/components/book/tree-diagram.tsx — renders a static SVG tree figure
 *     from either a nested `tree` (auto layout) or explicit `nodes` +
 *     `edges` (+ optional free-floating panel labels, per-node radius /
 *     note, maxWidth).
 *
 * Plain browser JavaScript (ES2018): no imports, no build step, no deps.
 * Colors go through CSS variables via inline style attributes — CSS
 * variables do NOT resolve in SVG presentation attributes in Chromium
 * (crbug.com/359528), while style="fill:var(--x)" works everywhere.
 * Theme variables used: --ink, --ink-muted, --node-fill, --node-stroke,
 * --node-edge.
 *
 * API:
 *   window.TreeLayout.compute(tree[, opts])
 *     tree  nested TreeDiagramTreeNode: { id, label, side?, note?, r?,
 *            children? } — tidy layout, returns positioned nodes and edges.
 *     opts  { levelHeight? (default 78), siblingGap? (default 24),
 *             loneOffset? (default 1.5 x root radius) }
 *     -> { nodes: [{ id, label, x, y, r, note? }], edges: [[fromId, toId]],
 *          width, height }
 *
 *   window.TreeDiagram.mount(container, opts) -> { destroy() }
 *     container  DOM element; cleared first, then the figure is rendered
 *     opts       { tree } XOR { nodes, edges }, plus:
 *                alt (required, accessibility label), caption?,
 *                maxWidth? (default 560), labels? [{ text, x, y }]
 *     Renders <figure class="tree-diagram card"> with a responsive SVG
 *     (viewBox computed from the actual node positions + radii + padding)
 *     and an optional <figcaption class="fig-cap">.
 */
(function (global) {
  "use strict";

  /** `a ?? b` — nullish default, ES2018-safe. */
  function nn(v, d) {
    return v == null ? d : v;
  }

  /** Escape text content. */
  function esc(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  /** Escape an attribute value (also quotes). */
  function escAttr(s) {
    return esc(s).replace(/"/g, "&quot;");
  }

  /* ------------------------------------------------------------------ */
  /* Tidy tree layout (ported from src/components/book/tree-layout.ts)   */
  /*                                                                      */
  /* Shared tidy-tree layout for STATIC tree figures (<TreeDiagram />).  */
  /*                                                                      */
  /* Mirrors the rules of the interactive renderer (viz/tree-graph.tsx)   */
  /* but is a pure function with per-node radii and annotations:         */
  /*                                                                      */
  /*   - in-order x slots via contour packing (Reingold–Tilford style):   */
  /*     each subtree returns its per-depth [min, max] extent and         */
  /*     siblings are packed with a minimum edge-to-edge horizontal gap; */
  /*   - a parent with two children is centred above them;               */
  /*   - a lone child is ALWAYS offset sideways — left child down-left,   */
  /*     right child down-right (≥ 1.5 × node radius) — so a             */
  /*     single-child edge is never a perfectly vertical line and        */
  /*     left/right is readable;                                         */
  /*   - nodes never overlap: same-depth nodes keep ≥ siblingGap px       */
  /*     between their edges, and contour packing prevents cross-depth    */
  /*     collisions.                                                     */
  /*                                                                      */
  /* The caller (TreeDiagram) computes the viewBox from the returned      */
  /* geometry, so nothing can ever be cropped.                           */
  /* ------------------------------------------------------------------ */

  /**
   * TreeLayoutOptions: { levelHeight? (default 78),
   *   siblingGap? (min edge-to-edge horizontal gap, default 24),
   *   loneOffset? (sideways offset for a lone child,
   *   default 1.5 × parent radius) }
   *
   * LaidOutNode: TreeDiagramNodeData + { x, y, r, note? } where
   *   TreeDiagramNodeData = { id, label, x, y, r?, note? } (explicit mode).
   * LaidOutTree: { nodes, edges: [[fromId, childId]], width, height } —
   *   width/height are the bounding box of the laid-out geometry (node
   *   circles included).
   */

  function radiusOf(n) {
    return nn(n.r, 21);
  }

  /** Per-depth horizontal extent of a subtree, relative to its root (x=0):
   *  an array of [min, max] pairs, one per depth level. */
  function mergeInto(target, src, shift) {
    for (let k = 0; k < src.length; k++) {
      const lo = src[k][0] + shift;
      const hi = src[k][1] + shift;
      if (k < target.length) {
        if (lo < target[k][0]) target[k][0] = lo;
        if (hi > target[k][1]) target[k][1] = hi;
      } else {
        target.push([lo, hi]);
      }
    }
  }

  function place(node, depth, ctx) {
    const r = radiusOf(node);
    const kids = nn(node.children, []);
    const own = [[-r, r]];

    if (kids.length === 0) {
      return own;
    }

    if (kids.length === 1) {
      /* Lone child: offset sideways in its slot direction so the edge is
         never vertical. Children without an explicit side default to the
         right (general trees keep a readable diagonal either way). */
      const kid = kids[0];
      const dir = kid.side === "left" ? -1 : 1;
      const rk = radiusOf(kid);
      const offset =
        dir * Math.max(nn(ctx.loneOffset, r * 1.5), r + rk + ctx.siblingGap / 2);
      const childExtent = place(kid, depth + 1, ctx);
      ctx.rel.set(kid, offset);
      mergeInto(own, childExtent, offset);
      return own;
    }

    /* Two or more children: pack each child's contour against the previous
       one with the minimum edge-to-edge gap, then centre the parent above
       the children span (in-order x slots emerge from the packing). */
    const extents = kids.map((kid) => place(kid, depth + 1, ctx));
    const positions = [0];
    for (let i = 1; i < kids.length; i++) {
      let need = -Infinity;
      const common = Math.min(extents[i - 1].length, extents[i].length);
      for (let k = 0; k < common; k++) {
        need = Math.max(need, extents[i - 1][k][1] - extents[i][k][0]);
      }
      positions[i] = positions[i - 1] + need + ctx.siblingGap;
    }
    const mid = (positions[0] + positions[positions.length - 1]) / 2;
    for (let i = 0; i < kids.length; i++) {
      ctx.rel.set(kids[i], positions[i] - mid);
      mergeInto(own, extents[i], positions[i] - mid);
    }
    return own;
  }

  /** Lay out a tree; returns positioned nodes and [parentId, childId] edges. */
  function layoutTreeDiagram(root, opts) {
    opts = opts || {};
    const ctx = {
      levelHeight: nn(opts.levelHeight, 78),
      siblingGap: nn(opts.siblingGap, 24),
      loneOffset: nn(opts.loneOffset, radiusOf(root) * 1.5),
      rel: new Map(),
      nodes: [],
      edges: [],
    };

    place(root, 0, ctx);

    /* Pre-order pass: relative offsets -> absolute coordinates. */
    let minX = Infinity;
    let maxX = -Infinity;
    let maxDepth = 0;
    const abs = (node, depth, ax) => {
      const x = ax + nn(ctx.rel.get(node), 0);
      const r = radiusOf(node);
      maxDepth = Math.max(maxDepth, depth);
      ctx.nodes.push({
        id: node.id,
        label: node.label,
        x,
        y: depth * ctx.levelHeight,
        r,
        note: node.note,
      });
      minX = Math.min(minX, x - r);
      maxX = Math.max(maxX, x + r);
      for (const kid of nn(node.children, [])) {
        ctx.edges.push([node.id, kid.id]);
        abs(kid, depth + 1, x);
      }
    };
    abs(root, 0, 0);

    /* Normalise so the geometry starts at x = 0 (TreeDiagram adds its own
       viewBox padding; nothing is cropped either way). */
    if (Number.isFinite(minX) && minX !== 0) {
      const shift = -minX;
      for (const n of ctx.nodes) n.x += shift;
      maxX += shift;
    }

    const last = ctx.nodes[ctx.nodes.length - 1];
    const height = last ? last.y + last.r : 0;
    return {
      nodes: ctx.nodes,
      edges: ctx.edges,
      width: Number.isFinite(maxX) ? maxX : 0,
      height,
    };
  }

  /* ------------------------------------------------------------------ */
  /* Static SVG tree figure (ported from tree-diagram.tsx)               */
  /*                                                                      */
  /* Reusable static tree figure.                                         */
  /*                                                                      */
  /* Renders nodes + edges as an SVG whose viewBox is COMPUTED from the   */
  /* actual node positions, radii and a padding — never hardcoded — so no */
  /* node can be clipped, at any container width. Responsive by          */
  /* construction:                                                        */
  /*                                                                      */
  /*   - width: 100% (up to `maxWidth`), height: auto → aspect preserved  */
  /*   - preserveAspectRatio default "xMidYMid meet" + mx-auto → always   */
  /*     centred                                                          */
  /*   - edges are trimmed border-to-border so they never poke past nodes */
  /*                                                                      */
  /* Two authoring modes, ONE renderer:                                  */
  /*   - `tree`: nested structure — positions computed by the shared      */
  /*     side-aware tidy layout (tree-layout): lone left/right children   */
  /*     offset sideways (never a vertical edge), siblings keep a minimum */
  /*     edge-to-edge gap, subtrees never overlap.                        */
  /*   - `nodes` + `edges`: explicit positions (dual-panel figures etc.). */
  /* ------------------------------------------------------------------ */

  function round(v) {
    return Math.round(v * 10) / 10;
  }

  function mount(container, opts) {
    if (!container || typeof container.appendChild !== "function") {
      throw new Error("TreeDiagram.mount: container must be a DOM element");
    }
    opts = opts || {};

    const tree = opts.tree;
    const maxWidth = nn(opts.maxWidth, 560);
    const labels = opts.labels;

    let nodes = nn(opts.nodes, []);
    let edges = nn(opts.edges, []);
    if (tree) {
      const laid = layoutTreeDiagram(tree);
      nodes = laid.nodes;
      edges = laid.edges;
    } else if (nodes.length === 0) {
      /* The React component renders null (nothing) — mirror that. */
      container.innerHTML = "";
      return { destroy: function () {} };
    }
    const byId = new Map(nodes.map((n) => [n.id, n]));

    /* ---- viewBox from actual geometry (min/max x, y, plus radius + padding) ---- */
    const PAD = 12;
    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity;
    const consider = (x, y, w, h) => {
      minX = Math.min(minX, x - w);
      maxX = Math.max(maxX, x + w);
      minY = Math.min(minY, y - h);
      maxY = Math.max(maxY, y + h);
    };
    for (const n of nodes) {
      const r = nn(n.r, 21);
      consider(n.x, n.y, r, r);
      if (n.note) maxY = Math.max(maxY, n.y + r + 16); // note line under the node
    }
    for (const l of nn(labels, [])) consider(l.x, l.y + 4, 24, 14);
    if (!Number.isFinite(minX)) {
      minX = 0;
      minY = 0;
      maxX = 100;
      maxY = 100;
    }
    const vbX = minX - PAD;
    const vbY = minY - PAD;
    const vbW = maxX - minX + 2 * PAD;
    const vbH = maxY - minY + 2 * PAD;

    /* ---- edges trimmed border-to-border (circle geometry, never overlap nodes) ----
       (the React version used edges.flatMap; this is the same loop without
       the flatMap dependency) */
    let edgeMarkup = "";
    for (const edge of edges) {
      const from = edge[0];
      const to = edge[1];
      const a = byId.get(from);
      const b = byId.get(to);
      if (!a || !b) continue;
      const ra = nn(a.r, 21);
      const rb = nn(b.r, 21);
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const x1 = a.x + ux * ra;
      const y1 = a.y + uy * ra;
      const x2 = b.x - ux * rb;
      const y2 = b.y - uy * rb;
      edgeMarkup +=
        '<line class="td-edge" x1="' + round(x1) + '" y1="' + round(y1) +
        '" x2="' + round(x2) + '" y2="' + round(y2) +
        '" stroke-width="2" style="stroke:var(--node-edge)"></line>';
    }

    /* ---- nodes: circle + label (+ note under the label) ---- */
    let nodeMarkup = "";
    for (const n of nodes) {
      const r = nn(n.r, 21);
      nodeMarkup += "<g>";
      nodeMarkup +=
        '<circle class="td-node" cx="' + n.x + '" cy="' + n.y + '" r="' + r +
        '" stroke-width="2.2" style="fill:var(--node-fill);stroke:var(--node-stroke)"></circle>';
      nodeMarkup +=
        '<text class="td-label" x="' + n.x + '" y="' + n.y +
        '" text-anchor="middle" dominant-baseline="central" font-size="14" font-weight="700"' +
        ' style="fill:var(--ink)">' + esc(n.label) + "</text>";
      if (n.note) {
        nodeMarkup +=
          '<text class="td-note" x="' + n.x + '" y="' + (n.y + r + 12) +
          '" text-anchor="middle" font-size="10.5"' +
          ' style="fill:var(--ink-muted)">' + esc(n.note) + "</text>";
      }
      nodeMarkup += "</g>";
    }

    /* ---- free-floating panel labels (e.g. dual-panel heap figures) ---- */
    let labelMarkup = "";
    for (const l of nn(labels, [])) {
      labelMarkup +=
        '<text class="td-panel" x="' + l.x + '" y="' + l.y +
        '" text-anchor="middle" font-size="12" font-weight="800" letter-spacing="0.08em"' +
        ' style="fill:var(--ink-muted)">' + esc(l.text) + "</text>";
    }

    const svgMarkup =
      '<svg class="tree-diagram" viewBox="' + round(vbX) + " " + round(vbY) + " " +
      round(vbW) + " " + round(vbH) +
      '" role="img" aria-label="' + escAttr(nn(opts.alt, "")) +
      '" style="width:100%;max-width:' + maxWidth + "px;height:auto;display:block;margin:0 auto;" +
      "font-family:'Poppins',system-ui,sans-serif\">" +
      edgeMarkup +
      nodeMarkup +
      labelMarkup +
      "</svg>";

    const captionMarkup = opts.caption
      ? '<figcaption class="fig-cap" style="margin:.625rem 0 0;text-align:center;font-size:.8125rem;line-height:1.5;color:var(--ink-muted)">' +
        esc(opts.caption) +
        "</figcaption>"
      : "";

    container.innerHTML =
      '<figure class="tree-diagram card" style="margin:1.5rem 0;padding:1rem">' +
      svgMarkup +
      captionMarkup +
      "</figure>";

    const figure = container.querySelector("figure.tree-diagram");

    function destroy() {
      if (figure && figure.parentNode) figure.parentNode.removeChild(figure);
    }

    return { destroy: destroy };
  }

  /* ------------------------------------------------------------------ */
  /* Global exports                                                      */
  /* ------------------------------------------------------------------ */

  const TreeLayout = {
    /** Tidy tree layout (tree-layout.ts). Same node position semantics:
     *  compute(tree) -> { nodes, edges, width, height }. */
    compute: layoutTreeDiagram,
  };

  const TreeDiagram = {
    /** Static SVG tree figure (tree-diagram.tsx). */
    mount: mount,
  };

  if (typeof global !== "undefined") {
    global.TreeLayout = TreeLayout;
    global.TreeDiagram = TreeDiagram;
  } else if (typeof window !== "undefined") {
    window.TreeLayout = TreeLayout;
    window.TreeDiagram = TreeDiagram;
  }
})(typeof window !== "undefined" ? window : this);
