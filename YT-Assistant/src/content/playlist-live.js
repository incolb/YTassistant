// YT Assistant v9.0 — Mini-Timeline Most Replayed Heatmap, Playlist/Course Batch Extractor & Live Chat Collector
// Pure DOM/data extractors + Trusted-Types-safe SVG heatmap overlay (zero innerHTML).
(() => {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  /**
   * Parse YouTube's `.ytp-heat-map-path` SVG path `d` attribute into normalized [{ x: 0..1, y: 0..1 }] points.
   * In YouTube's heatmap SVG (viewBox "0 0 1000 100"), lower SVG Y = higher replay intensity!
   */
  function parseSvgHeatPath(d) {
    const raw = String(d || "").trim();
    if (!raw) return [];
    const tokens = raw.match(/[MLCQSHVZmlcqshvz]|-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi);
    if (!tokens || tokens.length < 4) return [];

    const pts = [];
    let cmd = "";
    let cx = 0, cy = 0;
    let i = 0;
    while (i < tokens.length) {
      const tok = tokens[i];
      if (/^[A-Za-z]$/.test(tok)) {
        cmd = tok;
        i++;
        continue;
      }
      if (cmd === "M" || cmd === "L") {
        const x = Number(tokens[i]);
        const y = Number(tokens[i + 1]);
        if (isFinite(x) && isFinite(y)) { cx = x; cy = y; pts.push({ x: cx, y: cy }); }
        i += 2;
      } else if (cmd === "m" || cmd === "l") {
        const dx = Number(tokens[i]);
        const dy = Number(tokens[i + 1]);
        if (isFinite(dx) && isFinite(dy)) { cx += dx; cy += dy; pts.push({ x: cx, y: cy }); }
        i += 2;
      } else if (cmd === "H") {
        const x = Number(tokens[i]);
        if (isFinite(x)) { cx = x; pts.push({ x: cx, y: cy }); }
        i += 1;
      } else if (cmd === "h") {
        const dx = Number(tokens[i]);
        if (isFinite(dx)) { cx += dx; pts.push({ x: cx, y: cy }); }
        i += 1;
      } else if (cmd === "V") {
        const y = Number(tokens[i]);
        if (isFinite(y)) { cy = y; pts.push({ x: cx, y: cy }); }
        i += 1;
      } else if (cmd === "v") {
        const dy = Number(tokens[i]);
        if (isFinite(dy)) { cy += dy; pts.push({ x: cx, y: cy }); }
        i += 1;
      } else if (cmd === "C") {
        const x = Number(tokens[i + 4]);
        const y = Number(tokens[i + 5]);
        if (isFinite(x) && isFinite(y)) { cx = x; cy = y; pts.push({ x: cx, y: cy }); }
        i += 6;
      } else if (cmd === "c") {
        const dx = Number(tokens[i + 4]);
        const dy = Number(tokens[i + 5]);
        if (isFinite(dx) && isFinite(dy)) { cx += dx; cy += dy; pts.push({ x: cx, y: cy }); }
        i += 6;
      } else if (cmd === "Q" || cmd === "S") {
        const x = Number(tokens[i + 2]);
        const y = Number(tokens[i + 3]);
        if (isFinite(x) && isFinite(y)) { cx = x; cy = y; pts.push({ x: cx, y: cy }); }
        i += 4;
      } else if (cmd === "q" || cmd === "s") {
        const dx = Number(tokens[i + 2]);
        const dy = Number(tokens[i + 3]);
        if (isFinite(dx) && isFinite(dy)) { cx += dx; cy += dy; pts.push({ x: cx, y: cy }); }
        i += 4;
      } else {
        i++;
      }
    }
    if (pts.length < 3) return [];

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const p of pts) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    const spanX = Math.max(1, maxX - minX);
    const spanY = Math.max(1, maxY - minY);

    // Strip closing polygon return-baseline vertices (e.g., L 1000,100 L 0,100 Z) while keeping real curve endpoints
    let maxSeenX = -Infinity;
    const nonClosing = [];
    for (let k = 0; k < pts.length; k++) {
      const p = pts[k];
      const isReturnCorner = p.y === maxY && p.x < maxSeenX - 1e-6;
      const isDupCorner = nonClosing.length > 0 && p.y === maxY && p.x === nonClosing[nonClosing.length - 1].x;
      if (isReturnCorner || isDupCorner) continue;
      if (p.x > maxSeenX) maxSeenX = p.x;
      nonClosing.push(p);
    }
    const usePts = nonClosing.length >= 3 ? nonClosing : pts;

    const clean = usePts
      .map((p) => ({
        x: clamp((p.x - minX) / spanX, 0, 1),
        y: clamp(1 - (p.y - minY) / spanY, 0, 1), // invert: 1.0 = peak replayed
      }))
      .sort((a, b) => a.x - b.x);

    // Downsample smoothly to <= 80 points for ultra-crisp lightweight SVG
    if (clean.length <= 80) return clean;
    const out = [];
    const step = (clean.length - 1) / 79;
    for (let k = 0; k < 80; k++) {
      out.push(clean[Math.round(k * step)]);
    }
    return out;
  }

  /**
   * Extract Most Replayed heatmap points from ALL chapter `.ytp-heat-map-path` elements across the full video!
   */
  function extractHeatmapFromDoc(doc = document) {
    if (!doc) return [];
    const pathEls = [...doc.querySelectorAll(".ytp-heat-map-path, path.ytp-heat-map-path")];
    if (!pathEls.length) return [];
    if (pathEls.length === 1) {
      const pts = parseSvgHeatPath(pathEls[0].getAttribute("d"));
      return pts.length >= 4 ? pts : [];
    }
    // Multi-chapter YouTube videos render one SVG path per chapter; stitch them proportionally!
    const segs = [];
    let totalW = 0;
    for (const pe of pathEls) {
      const pts = parseSvgHeatPath(pe.getAttribute("d"));
      if (pts.length < 2) continue;
      const chEl = pe.closest(".ytp-heat-map-chapter, .ytp-chapter-hover-container") || pe.parentElement;
      const w = (chEl && chEl.getBoundingClientRect ? chEl.getBoundingClientRect().width : 0) || 1;
      segs.push({ pts, w });
      totalW += w;
    }
    if (!segs.length || totalW <= 0) return [];
    const combined = [];
    let offset = 0;
    for (const s of segs) {
      const frac = s.w / totalW;
      for (const p of s.pts) {
        combined.push({ x: clamp(offset + p.x * frac, 0, 1), y: p.y });
      }
      offset += frac;
    }
    if (combined.length <= 80) return combined;
    const out = [];
    const step = (combined.length - 1) / 79;
    for (let k = 0; k < 80; k++) out.push(combined[Math.round(k * step)]);
    return out;
  }

  /**
   * Find top peak timestamp fractions from normalized heatmap points.
   */
  function findHeatmapPeaks(points, count = 3) {
    if (!Array.isArray(points) || points.length < 3) return [];
    const peaks = [];
    for (let i = 1; i < points.length - 1; i++) {
      const cur = points[i];
      if (cur.y >= 0.45 && cur.y >= points[i - 1].y && cur.y >= points[i + 1].y) {
        peaks.push(cur);
      }
    }
    peaks.sort((a, b) => b.y - a.y);
    const chosen = [];
    for (const p of peaks) {
      if (chosen.every((c) => Math.abs(c.x - p.x) >= 0.08)) {
        chosen.push(p);
        if (chosen.length >= count) break;
      }
    }
    return chosen;
  }

  /**
   * Build an inline SVG sparkline area overlay for `.yta-minitl` (zero innerHTML).
   */
  function renderHeatmapSvg(points) {
    if (!Array.isArray(points) || points.length < 3) return null;
    const W = 200;
    const H = 18;
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("class", "yta-mtlheat");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("aria-hidden", "true");

    const coords = points.map((p) => `${(p.x * W).toFixed(1)},${(H - p.y * (H - 2) - 1).toFixed(1)}`);
    const linePath = `M ${coords.join(" L ")}`;
    const areaPath = `M 0,${H} L ${coords.join(" L ")} L ${W},${H} Z`;

    const area = document.createElementNS(SVG_NS, "path");
    area.setAttribute("class", "yta-mtlheat-area");
    area.setAttribute("d", areaPath);

    const line = document.createElementNS(SVG_NS, "path");
    line.setAttribute("class", "yta-mtlheat-line");
    line.setAttribute("d", linePath);

    svg.append(area, line);
    return svg;
  }

  // ---- YouTube Playlist / Course Batch Extractor ----
  function extractPlaylistInfo(doc = document, urlStr = (typeof location !== "undefined" ? location.href : "")) {
    let listId = "";
    try {
      const u = new URL(urlStr || "https://www.youtube.com/");
      listId = u.searchParams.get("list") || "";
    } catch (_) {}

    const rawPanel = doc && (doc.querySelector("ytd-playlist-panel-renderer:not([hidden])") || doc.querySelector("ytd-playlist-video-list-renderer"));
    // Ignore stale CSS-hidden playlist panels lingering in DOM after navigating away from a playlist
    const panel = rawPanel && (rawPanel.offsetParent !== null || listId) ? rawPanel : null;
    if (!panel && !listId) return null;

    const titleNode =
      (panel && panel.querySelector("h3 .title, yt-formatted-string.title, #header-description h3 a")) ||
      (doc && doc.querySelector("ytd-playlist-header-renderer h1, .metadata-wrapper h1"));
    const title = ((titleNode && titleNode.textContent) || "YouTube Playlist").replace(/\s+/g, " ").trim();

    const rowSel = "ytd-playlist-panel-video-renderer, ytd-playlist-video-renderer, yt-lockup-view-model";
    const rows = panel ? [...panel.querySelectorAll(rowSel)] : [...(doc ? doc.querySelectorAll(rowSel) : [])];
    const items = [];
    const seen = new Set();

    rows.forEach((row) => {
      if (items.length >= 60) return;
      const link = row.querySelector("a#wc-endpoint, a#video-title, a[href*='watch?v=']");
      const href = (link && link.getAttribute("href")) || "";
      const vm = href.match(/[?&]v=([A-Za-z0-9_-]{11})/);
      const videoId = vm ? vm[1] : "";
      const tNode = row.querySelector("#video-title, span#video-title, h3");
      const vTitle = ((tNode && tNode.textContent) || (link && link.getAttribute("title")) || "").replace(/\s+/g, " ").trim();
      if (!vTitle) return;
      const dedupKey = videoId || vTitle;
      if (seen.has(dedupKey)) return;
      seen.add(dedupKey);
      const durNodes = [...row.querySelectorAll("span.ytd-thumbnail-overlay-time-status-renderer, #text.ytd-thumbnail-overlay-time-status-renderer, badge-shape")];
      const durTxt = durNodes
        .map((n) => (n.textContent || "").replace(/\s+/g, " ").trim())
        .find((txt) => /^\d{1,2}:\d{2}(?::\d{2})?$/.test(txt)) || "";
      const chNode = row.querySelector("#byline, #channel-name");
      items.push({
        index: items.length + 1,
        videoId,
        title: vTitle,
        duration: durTxt,
        channel: ((chNode && chNode.textContent) || "").replace(/\s+/g, " ").trim(),
        active: row.hasAttribute("selected") || row.getAttribute("aria-current") === "true",
      });
    });

    if (!items.length) return null;
    return { listId, title, count: items.length, items };
  }

  function buildPlaylistPrompt(playlist, lang = "uz") {
    const langName = { uz: "Uzbek (Latin script)", ru: "Russian", en: "English" }[lang] || "Uzbek (Latin script)";
    const listText = (playlist.items || [])
      .map((it) => `${it.index}. ${it.title}${it.duration ? ` (${it.duration})` : ""}${it.active ? " [CURRENT]" : ""}`)
      .join("\n");
    return {
      system:
        `You are YT Assistant Course Architect. Analyze the YouTube playlist syllabus below and produce a clear, practical course roadmap ONLY in ${langName}.\n` +
        `Structure:\n## Course Overview & Goal\n## Learning Roadmap (grouped modules with lesson numbers)\n## Must-Watch Key Videos\n## Study Plan & Practice Tips`,
      user: `Playlist: "${playlist.title}" (${playlist.count} videos)\n\nLessons:\n${listText}`,
    };
  }

  // ---- YouTube Live Stream Chat Collector ----
  function isLiveStream(doc = document) {
    if (!doc) return false;
    const badge = doc.querySelector(".ytp-live-badge");
    if (badge && getComputedStyle(badge).display !== "none" && badge.offsetWidth > 0) return true;
    const chatHost = doc.querySelector("ytd-live-chat-frame:not([collapsed])");
    const chatFrame = chatHost && chatHost.querySelector("iframe#chatframe");
    return !!(chatFrame && chatFrame.offsetWidth > 0 && chatFrame.offsetHeight > 0);
  }

  function extractLiveChatMessages(doc = document, limit = 80) {
    const msgs = [];
    const readMsgText = (msgNode) => {
      if (!msgNode) return "";
      const parts = [];
      msgNode.childNodes.forEach((cn) => {
        if (cn.nodeType === 3) parts.push(cn.textContent || "");
        else if (cn.nodeType === 1) {
          if (cn.tagName === "IMG" && cn.getAttribute("alt")) parts.push(cn.getAttribute("alt"));
          else parts.push(cn.textContent || "");
        }
      });
      return parts.join("").replace(/\s+/g, " ").trim();
    };
    const collectFromRoot = (root) => {
      if (!root) return;
      const nodes = root.querySelectorAll("yt-live-chat-text-message-renderer, yt-live-chat-paid-message-renderer");
      nodes.forEach((n) => {
        const author = ((n.querySelector("#author-name") || {}).textContent || "").trim();
        const amt = ((n.querySelector("#purchase-amount, #purchase-amount-chip") || {}).textContent || "").trim();
        const text = readMsgText(n.querySelector("#message"));
        const time = ((n.querySelector("#timestamp") || {}).textContent || "").trim();
        const full = amt ? `[${amt}] ${text}`.trim() : text;
        if (full) msgs.push({ author: author || "Viewer", text: full.slice(0, 260), time });
      });
    };

    try {
      const frame = doc && doc.querySelector("iframe#chatframe");
      if (frame && frame.contentDocument) collectFromRoot(frame.contentDocument);
    } catch (_) {}
    if (!msgs.length && doc) collectFromRoot(doc);

    return msgs.slice(-Math.max(10, Math.min(200, Number(limit) || 80)));
  }

  function buildLiveChatPrompt(messages, videoTitle = "", lang = "uz") {
    const langName = { uz: "Uzbek (Latin script)", ru: "Russian", en: "English" }[lang] || "Uzbek (Latin script)";
    const transcript = (messages || [])
      .map((m) => `${m.time ? `[${m.time}] ` : ""}${m.author}: ${m.text}`)
      .join("\n");
    return {
      system:
        `You are YT Assistant Live Chat Analyst. Summarize the YouTube Live Stream chat messages below ONLY in ${langName}.\n` +
        `Structure:\n## Audience Mood & Sentiment\n## Top Questions Asked by Viewers\n## Main Discussion Topics & Reactions\n## Notable Highlights / Requests`,
      user: `Live Stream: "${videoTitle || "YouTube Live"}" (${messages.length} recent chat messages)\n\n${transcript}`,
    };
  }

  globalThis.__YTA_PLAYLIST_LIVE = Object.freeze({
    parseSvgHeatPath,
    extractHeatmapFromDoc,
    findHeatmapPeaks,
    renderHeatmapSvg,
    extractPlaylistInfo,
    buildPlaylistPrompt,
    isLiveStream,
    extractLiveChatMessages,
    buildLiveChatPrompt,
  });
})();
