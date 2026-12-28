// YT Assistant Backend Kernel — 08-module-youtube.js
// Decoupled YouTube Domain Module (Adapter #1): SponsorBlock + LRCLIB with session cache & request deduplication.
(() => {
  "use strict";

  const BG =
    typeof __YTA_BG_SCOPE !== "undefined"
      ? __YTA_BG_SCOPE
      : (globalThis.__YTA_BG = globalThis.__YTA_BG || Object.create(null));

  const { friendlyError, kernel, storage, http } = BG;

  const SB_TTL_MS = 60 * 60 * 1000; // 1 hour
  const LRC_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

  function parseLrcLines(lrcText) {
    const out = [];
    String(lrcText || "")
      .split(/\r?\n/)
      .forEach((line) => {
        const tags = [...line.matchAll(/\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g)];
        if (!tags.length) return;
        const text = line.replace(/\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g, "").trim();
        if (!text) return;
        tags.forEach((m) => {
          const mins = parseInt(m[1], 10) || 0;
          const secs = parseInt(m[2], 10) || 0;
          const frac = m[3] ? parseInt(m[3].padEnd(3, "0").slice(0, 3), 10) / 1000 : 0;
          out.push({ t: Math.round((mins * 60 + secs + frac) * 10) / 10, text });
        });
      });
    return out.sort((a, b) => a.t - b.t);
  }

  async function fetchSponsorBlock(vid, categories) {
    if (!vid || !/^[A-Za-z0-9_-]{11}$/.test(vid)) return { segments: [] };
    const cats =
      Array.isArray(categories) && categories.length
        ? categories
        : ["sponsor", "selfpromo", "intro", "outro", "interaction"];
    const key = vid + ":" + cats.slice().sort().join(",");
    const cached = await storage.cacheGet("sb", key);
    if (cached.hit) return { segments: cached.value };

    return http.dedupe("sb:" + key, async () => {
      let handle = null;
      try {
        const u = `https://sponsor.ajay.app/api/skipSegments?videoID=${encodeURIComponent(
          vid
        )}&categories=${encodeURIComponent(JSON.stringify(cats))}`;
        handle = await http.request(u, { cache: "no-store" }, { timeoutMs: 12000, circuitBreaker: true });
        if (!handle.res.ok) {
          if (handle.res.status === 404) await storage.cacheSet("sb", key, [], SB_TTL_MS);
          return { segments: [] };
        }
        const raw = await handle.res.json().catch(() => []);
        const segs = (Array.isArray(raw) ? raw : [])
          .filter((x) => Array.isArray(x.segment) && x.segment.length === 2 && x.segment[1] > x.segment[0])
          .map((x) => ({
            uuid: String(x.UUID || `${x.category}-${x.segment[0]}`),
            category: String(x.category || "sponsor"),
            start: Number(x.segment[0]),
            end: Number(x.segment[1]),
          }))
          .sort((a, b) => a.start - b.start);
        await storage.cacheSet("sb", key, segs, SB_TTL_MS);
        return { segments: segs };
      } catch (_) {
        return { segments: [] };
      } finally {
        if (handle) handle.cleanup();
      }
    });
  }

  async function fetchLrclibLyrics({ track, artist, query, duration } = {}) {
    const tr = String(track || "").trim();
    const ar = String(artist || "").trim();
    const q = String(query || `${ar} ${tr}`).trim();
    if (!q) return { ok: false, error: "empty" };
    const dur = Number(duration) || 0;
    const ck = `${ar.toLowerCase()}|${tr.toLowerCase()}|${q.toLowerCase()}|${Math.round(dur)}`;
    const cached = await storage.cacheGet("lrc", ck);
    if (cached.hit) return cached.value;

    return http.dedupe("lrc:" + ck, async () => {
      const pickBest = (list) => {
        if (!Array.isArray(list) || !list.length) return null;
        const scored = list
          .map((it) => {
            let score = 0;
            if (it.syncedLyrics) score += 100;
            else if (it.plainLyrics) score += 20;
            if (dur && it.duration) {
              const diff = Math.abs(Number(it.duration) - dur);
              if (diff <= 5) score += 40;
              else if (diff <= 14) score += 20;
              else if (diff > 45) score -= 35;
            }
            if (ar && String(it.artistName || "").toLowerCase().includes(ar.toLowerCase())) score += 15;
            if (tr && String(it.trackName || "").toLowerCase().includes(tr.toLowerCase())) score += 15;
            return { it, score };
          })
          .sort((a, b) => b.score - a.score);
        return scored[0] && scored[0].score > 0 ? scored[0].it : null;
      };

      const fetchJson = async (url) => {
        const handle = await http.request(
          url,
          { headers: { Accept: "application/json" } },
          { timeoutMs: 12000, circuitBreaker: true }
        );
        try {
          if (!handle.res.ok) return null;
          return await handle.res.json().catch(() => null);
        } finally {
          handle.cleanup();
        }
      };

      let hit = null;
      try {
        if (ar && tr) {
          const p = new URLSearchParams({ artist_name: ar, track_name: tr });
          if (dur > 10) p.set("duration", String(Math.round(dur)));
          const d = await fetchJson(`https://lrclib.net/api/get?${p.toString()}`);
          if (d && (d.syncedLyrics || d.plainLyrics)) hit = d;
        }
        if (!hit) {
          const p = new URLSearchParams({ q });
          const list = await fetchJson(`https://lrclib.net/api/search?${p.toString()}`);
          hit = pickBest(list);
        }
        if (!hit && tr && tr !== q) {
          const p = new URLSearchParams({ q: tr });
          const list = await fetchJson(`https://lrclib.net/api/search?${p.toString()}`);
          hit = pickBest(list);
        }
      } catch (e) {
        return { ok: false, error: friendlyError(e) };
      }

      let res = { ok: false, error: "not_found" };
      if (hit) {
        const synced = hit.syncedLyrics ? parseLrcLines(hit.syncedLyrics) : [];
        res = {
          ok: true,
          synced: synced.length > 0,
          lines: synced,
          plainLyrics: String(hit.plainLyrics || "").trim(),
          trackName: String(hit.trackName || tr),
          artistName: String(hit.artistName || ar),
          duration: Number(hit.duration) || dur,
        };
      }
      await storage.cacheSet("lrc", ck, res, LRC_TTL_MS);
      return res;
    });
  }

  const youtubeModule = {
    parseLrcLines,
    fetchSponsorBlock,
    fetchLrclibLyrics,
    async health() {
      return { ok: true, adapter: "youtube", features: ["sponsorblock", "lrclib"] };
    },
  };

  kernel.registerService("module.youtube", youtubeModule);
  BG.youtubeModule = youtubeModule;
})();
