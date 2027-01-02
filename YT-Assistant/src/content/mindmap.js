// YT Assistant v9.0 — Interactive Offline SVG Mind-Map Engine
// Zero-dependency Markdown/Chapters -> Hierarchical Tree parser + Trusted-Types-safe SVG renderer + SVG/PNG export.
(() => {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const BRANCH_COLORS = ["#38bdf8", "#a78bfa", "#34d399", "#fbbf24", "#f472b6", "#fb7185", "#22d3ee", "#818cf8"];

  function parseTimestampSec(str) {
    // Only match explicit bracketed timestamps like [01:15] or [1:23:45] so ratios like 16:9 / 10:00 never become bogus jump links
    const m = String(str || "").match(/\[(\d{1,2}):([0-5]\d)(?::([0-5]\d))?\]/);
    if (!m) return null;
    if (m[3] != null) return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
    return Number(m[1]) * 60 + Number(m[2]);
  }

  function hexLuminance(hex) {
    const m = String(hex || "").trim().match(/^#?([0-9a-f]{6})$/i);
    if (!m) return 0.3;
    const n = parseInt(m[1], 16);
    const toLin = (c) => { const v = c / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * toLin((n >> 16) & 255) + 0.7152 * toLin((n >> 8) & 255) + 0.0722 * toLin(n & 255);
  }

  function truncByPx(text, maxPx, fontSize = 12) {
    const s = String(text || "").trim();
    if (!s) return "";
    let acc = 0;
    let out = "";
    for (const ch of s) {
      const w = /[\u3040-\u9fff\uac00-\ud7af]/.test(ch)
        ? fontSize * 1.02
        : /[A-ZА-ЯЁMW]/.test(ch)
        ? fontSize * 0.72
        : fontSize * 0.58;
      if (acc + w > maxPx - fontSize * 0.8) {
        return out.trimEnd() + "…";
      }
      acc += w;
      out += ch;
    }
    return out;
  }

  function fmtSec(sec) {
    if (!Number.isFinite(sec) || sec < 0) return "";
    const s = Math.floor(sec);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    return h > 0
      ? `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`
      : `${m}:${String(r).padStart(2, "0")}`;
  }

  function stripMd(text) {
    return String(text || "")
      .replace(/\[(\d{1,2}:\d{2}(?::\d{2})?)\]/g, "")
      .replace(/[*_`~#>]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function trunc(s, max = 38) {
    const t = String(s || "").trim();
    return t.length > max ? t.slice(0, max - 1).trimEnd() + "…" : t;
  }

  /**
   * Convert AI summary/analysis Markdown and/or chapter list into a structured Mind-Map tree.
   */
  function parseOutlineToTree(rootTitle, markdown, chapters = []) {
    const root = {
      label: trunc(stripMd(rootTitle) || "Video Mind-Map", 44),
      fullLabel: stripMd(rootTitle) || "Video Mind-Map",
      timeSec: 0,
      children: [],
    };

    const lines = String(markdown || "").replace(/\r/g, "").split("\n");
    let curBranch = null;
    let inCode = false;

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (/^```/.test(line)) {
        inCode = !inCode;
        continue;
      }
      if (inCode || !line || /^---+$/.test(line)) continue;

      const tSec = parseTimestampSec(line);
      const hMatch = line.match(/^(#{1,4})\s+(.+)/);
      if (hMatch) {
        const clean = stripMd(hMatch[2]);
        if (!clean) continue;
        curBranch = { label: trunc(clean, 36), fullLabel: clean, timeSec: tSec, children: [] };
        root.children.push(curBranch);
        continue;
      }

      // Bold heading line like **1. Main Idea**
      const boldLead = line.match(/^(?:\d+\.\s*)?\*\*([^*]{3,80})\*\*[:\-–—]?\s*(.*)/);
      if (boldLead && !/^[-*•]\s/.test(line)) {
        const titleTxt = stripMd(boldLead[1]);
        const restTxt = stripMd(boldLead[2]);
        if (titleTxt) {
          curBranch = { label: trunc(titleTxt, 36), fullLabel: titleTxt, timeSec: tSec, children: [] };
          if (restTxt && restTxt.length >= 4) {
            curBranch.children.push({ label: trunc(restTxt, 40), fullLabel: restTxt, timeSec: tSec, children: [] });
          }
          root.children.push(curBranch);
          continue;
        }
      }

      const bMatch = line.match(/^(?:[-*•]|\d+[.)])\s+(.+)/);
      if (bMatch) {
        const clean = stripMd(bMatch[1]);
        if (!clean || clean.length < 3) continue;
        const leaf = { label: trunc(clean, 40), fullLabel: clean, timeSec: tSec, children: [] };
        if (curBranch) {
          if (curBranch.children.length < 6) curBranch.children.push(leaf);
        } else {
          root.children.push(leaf);
        }
      }
    }

    // Fallback to chapters when markdown had no structure
    if (root.children.length < 2 && Array.isArray(chapters) && chapters.length) {
      chapters.slice(0, 12).forEach((ch) => {
        const lbl = stripMd(ch.title || ch.label || "");
        if (!lbl) return;
        root.children.push({
          label: trunc(lbl, 36),
          fullLabel: lbl,
          timeSec: Number.isFinite(Number(ch.t)) ? Number(ch.t) : null,
          children: [],
        });
      });
    }

    // Cap branch count to keep visual layout crisp and scannable
    if (root.children.length > 10) {
      root.children = root.children.slice(0, 10);
    }

    // Propagate earliest child timestamp up to parent branch if branch lacks one
    for (const br of root.children) {
      if (br.timeSec == null && br.children.length) {
        const found = br.children.find((c) => c.timeSec != null);
        if (found) br.timeSec = found.timeSec;
      }
    }

    return root;
  }

  function svgEl(tag, attrs = {}, text = null) {
    const n = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v != null) n.setAttribute(k, String(v));
    }
    if (text != null) n.textContent = String(text);
    return n;
  }

  /**
   * Render an interactive left-to-right SVG Mind-Map using pure SVG DOM calls (zero innerHTML).
   */
  function renderMindMapSvg(tree, opts = {}) {
    const dark = opts.dark !== false;
    const accent = opts.accent || (dark ? "#38bdf8" : "#2563eb");
    const bg = opts.bg || (dark ? "#0d111a" : "#f8fafc");
    const cardBg = dark ? "#161d2b" : "#ffffff";
    const cardFg = dark ? "#f1f5f9" : "#0f172a";
    const mutedFg = dark ? "#94a3b8" : "#475569";
    const lineCol = dark ? "rgba(148,163,184,0.34)" : "rgba(15,23,42,0.22)";
    const onJump = typeof opts.onJump === "function" ? opts.onJump : null;

    const branches = Array.isArray(tree && tree.children) ? tree.children : [];
    const LEAF_H = 34;
    const LEAF_GAP = 8;
    const BRANCH_GAP = 16;

    // Measure vertical slot needed by each branch
    const branchSlots = branches.map((br) => {
      const kids = Array.isArray(br.children) ? br.children : [];
      const h = kids.length ? kids.length * LEAF_H + (kids.length - 1) * LEAF_GAP : 42;
      return { br, kids, h: Math.max(44, h) };
    });

    const totalH = Math.max(
      240,
      branchSlots.reduce((acc, s) => acc + s.h, 0) + Math.max(0, branchSlots.length - 1) * BRANCH_GAP + 48
    );
    const hasLeaves = branchSlots.some((s) => s.kids.length > 0);
    const rootW = 205;
    const brW = 225;
    const leafW = 250;
    const col1X = 24;
    const col2X = col1X + rootW + 58;
    const col3X = col2X + brW + 54;
    const totalW = hasLeaves ? col3X + leafW + 28 : col2X + brW + 32;

    const svg = svgEl("svg", {
      xmlns: SVG_NS,
      viewBox: `0 0 ${totalW} ${totalH}`,
      width: totalW,
      height: totalH,
      class: "yta-mm-svg",
      role: "img",
      "aria-label": (tree && tree.fullLabel) || "Mind-Map",
    });

    // Background rect + defs for per-node text clipPaths (prevents Cyrillic/CJK overflow)
    const defs = svgEl("defs");
    svg.append(defs);
    svg.append(svgEl("rect", { x: 0, y: 0, width: totalW, height: totalH, rx: 12, fill: bg }));

    const linksG = svgEl("g", { fill: "none", "stroke-linecap": "round" });
    const nodesG = svgEl("g", { "font-family": "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" });
    svg.append(linksG, nodesG);
    let clipSeq = 0;

    const drawNode = ({ x, y, w, h, label, fullLabel, timeSec, stroke, fill, textFill, bold, clickable }) => {
      const g = svgEl("g", { class: clickable ? "yta-mm-node click" : "yta-mm-node" });
      if (clickable) g.style.cursor = "pointer";
      const title = svgEl("title", {}, fullLabel + (timeSec != null ? ` [${fmtSec(timeSec)}]` : ""));
      g.append(title);
      g.append(
        svgEl("rect", {
          x,
          y,
          width: w,
          height: h,
          rx: 9,
          fill,
          stroke,
          "stroke-width": bold ? 2 : 1.3,
        })
      );
      const hasTs = timeSec != null && timeSec >= 0;
      const tsTxt = hasTs ? fmtSec(timeSec) : "";
      const bw = hasTs ? Math.max(38, tsTxt.length * 7.2 + 12) : 0;
      const maxTxtW = Math.max(60, hasTs ? w - bw - 22 : w - 20);
      const fs = bold ? 12.5 : 11.5;
      const shown = truncByPx(label, maxTxtW, fs);
      const clipId = `yta-mm-clip-${++clipSeq}`;
      const cp = svgEl("clipPath", { id: clipId });
      cp.append(svgEl("rect", { x: x + 8, y, width: maxTxtW + 4, height: h }));
      defs.append(cp);
      g.append(
        svgEl(
          "text",
          {
            x: x + 11,
            y: y + h / 2 + 4,
            fill: textFill,
            "font-size": fs,
            "font-weight": bold ? 700 : 500,
            "clip-path": `url(#${clipId})`,
          },
          shown
        )
      );
      if (hasTs) {
        const bx = x + w - bw - 7;
        const by = y + (h - 18) / 2;
        g.append(
          svgEl("rect", {
            x: bx,
            y: by,
            width: bw,
            height: 18,
            rx: 5,
            fill: stroke,
            opacity: dark ? 0.22 : 0.14,
          })
        );
        g.append(
          svgEl(
            "text",
            {
              x: bx + bw / 2,
              y: by + 12.5,
              fill: stroke,
              "font-size": 10,
              "font-weight": 700,
              "text-anchor": "middle",
              "font-family": "ui-monospace, Consolas, monospace",
            },
            tsTxt
          )
        );
      }
      if (clickable && onJump) {
        g.addEventListener("click", (e) => {
          e.stopPropagation();
          onJump(timeSec);
        });
      }
      nodesG.append(g);
    };

    const drawCurve = (x1, y1, x2, y2, stroke, width = 1.8) => {
      const mx = (x1 + x2) / 2;
      linksG.append(
        svgEl("path", {
          d: `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`,
          stroke,
          "stroke-width": width,
          opacity: 0.72,
        })
      );
    };

    // Root node centered vertically (auto-contrast textFill against any user accent!)
    const rootH = 48;
    const rootY = Math.round((totalH - rootH) / 2);
    const rootFg = hexLuminance(accent) > 0.36 ? "#07131e" : "#ffffff";
    drawNode({
      x: col1X,
      y: rootY,
      w: rootW,
      h: rootH,
      label: (tree && tree.label) || "Mind-Map",
      fullLabel: (tree && tree.fullLabel) || "Mind-Map",
      timeSec: null,
      stroke: accent,
      fill: accent,
      textFill: rootFg,
      bold: true,
      clickable: false,
    });

    const rootOutX = col1X + rootW;
    const rootOutY = rootY + rootH / 2;

    let curY = 24;
    branchSlots.forEach((slot, idx) => {
      const col = BRANCH_COLORS[idx % BRANCH_COLORS.length];
      const brH = 38;
      const brY = Math.round(curY + (slot.h - brH) / 2);
      drawCurve(rootOutX, rootOutY, col2X, brY + brH / 2, col, 2.2);
      drawNode({
        x: col2X,
        y: brY,
        w: brW,
        h: brH,
        label: slot.br.label,
        fullLabel: slot.br.fullLabel,
        timeSec: slot.br.timeSec,
        stroke: col,
        fill: cardBg,
        textFill: cardFg,
        bold: true,
        clickable: slot.br.timeSec != null,
      });

      let leafY = curY;
      slot.kids.forEach((kid) => {
        drawCurve(col2X + brW, brY + brH / 2, col3X, leafY + LEAF_H / 2, lineCol, 1.5);
        drawNode({
          x: col3X,
          y: leafY,
          w: leafW,
          h: LEAF_H,
          label: kid.label,
          fullLabel: kid.fullLabel,
          timeSec: kid.timeSec,
          stroke: col,
          fill: cardBg,
          textFill: mutedFg,
          bold: false,
          clickable: kid.timeSec != null,
        });
        leafY += LEAF_H + LEAF_GAP;
      });
      curY += slot.h + BRANCH_GAP;
    });

    return svg;
  }

  function serializeSvg(svgEl) {
    if (!svgEl) return "";
    const ser = new XMLSerializer();
    return '<?xml version="1.0" encoding="UTF-8"?>\n' + ser.serializeToString(svgEl);
  }

  function downloadSvg(svgEl, filename = "yt-mindmap.svg") {
    const src = serializeSvg(svgEl);
    if (!src) return false;
    const blob = new Blob([src], { type: "image/svg+xml;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    return true;
  }

  function downloadPng(svgEl, filename = "yt-mindmap.png", bg = "#0d111a") {
    return new Promise((resolve) => {
      if (!svgEl) return resolve(false);
      const w = Number(svgEl.getAttribute("width")) || 800;
      const h = Number(svgEl.getAttribute("height")) || 400;
      const scale = 2;
      const src = serializeSvg(svgEl);
      const blob = new Blob([src], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          canvas.width = w * scale;
          canvas.height = h * scale;
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.scale(scale, scale);
          ctx.drawImage(img, 0, 0, w, h);
          URL.revokeObjectURL(url);
          const finishBlob = (pngBlob) => {
            canvas.width = 0;
            canvas.height = 0;
            if (!pngBlob) return resolve(false);
            const pngUrl = URL.createObjectURL(pngBlob);
            const a = document.createElement("a");
            a.href = pngUrl;
            a.download = filename;
            a.click();
            setTimeout(() => URL.revokeObjectURL(pngUrl), 5000);
            resolve(true);
          };
          if (typeof canvas.toBlob === "function") {
            canvas.toBlob(finishBlob, "image/png");
          } else {
            const a = document.createElement("a");
            a.href = canvas.toDataURL("image/png");
            a.download = filename;
            a.click();
            canvas.width = 0;
            canvas.height = 0;
            resolve(true);
          }
        } catch (_) {
          URL.revokeObjectURL(url);
          resolve(false);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(false);
      };
      img.src = url;
    });
  }

  globalThis.__YTA_MINDMAP = Object.freeze({
    parseTimestampSec,
    parseOutlineToTree,
    renderMindMapSvg,
    serializeSvg,
    downloadSvg,
    downloadPng,
  });
})();
