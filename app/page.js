"use client";
import { useEffect, useMemo, useState } from "react";
import { Renderer } from "@openuidev/react-lang";
import { radarLibrary } from "../lib/library";
import { buildLang, engagement } from "../lib/lang";

const SOURCES = ["All", "X", "TikTok", "YouTube"];

export default function Home() {
  const [topic, setTopic] = useState("AI video tools");
  const [data, setData] = useState(null);
  const [source, setSource] = useState("All");
  const [sort, setSort] = useState("engagement");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showLang, setShowLang] = useState(false);

  async function search(q) {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setData(await res.json());
    } catch (e) {
      setError(`Search failed: ${e.message}. Sample data stays on screen if it was loaded.`);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    search("AI video tools");
  }, []);

  const posts = useMemo(() => {
    let list = data?.posts || [];
    if (source !== "All") list = list.filter((p) => p.source === source);
    const key = sort === "views" ? (p) => p.views : engagement;
    return [...list].sort((a, b) => key(b) - key(a));
  }, [data, source, sort]);

  const modeLabel = data
    ? data.live
      ? `LIVE via Monid · cost $0 · ${data.fetchedAt?.slice(0, 16).replace("T", " ")} UTC`
      : `SAMPLE DATA (real posts fetched via Monid ${data.fetchedAt?.slice(0, 10)}) · cost $0 · live mode needs MONID_API_KEY`
    : "";

  const lang = useMemo(
    () => (data ? buildLang({ topic: data.topic || data.query, modeLabel, posts, angles: data.angles, anglesLabel: data.anglesLabel }) : ""),
    [data, posts, modeLabel]
  );

  return (
    <main>
      <header>
        <h1>Alpha Flow Trend Radar</h1>
        <p className="sub">
          Ask for a topic. <strong>Monid</strong> fetches real posts from X, TikTok and YouTube;{" "}
          <strong>OpenUI</strong> answers with a working screen — cards, chart, angles — not a wall of chat text.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            search(topic);
          }}
        >
          <input value={topic} onChange={(e) => setTopic(e.target.value)} aria-label="Topic" />
          <button type="submit" disabled={loading}>
            {loading ? "Scanning…" : "Scan topic"}
          </button>
        </form>
        <div className="controls">
          {SOURCES.map((src) => (
            <button key={src} className={source === src ? "chip active" : "chip"} onClick={() => setSource(src)}>
              {src}
            </button>
          ))}
          <label>
            Sort{" "}
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="engagement">Engagement</option>
              <option value="views">Views</option>
            </select>
          </label>
          <button className="chip" onClick={() => setShowLang(!showLang)}>
            {showLang ? "Hide" : "Show"} OpenUI Lang
          </button>
        </div>
        <p className="provenance">
          Data source: Monid Simple Free Tools (<code>/free/x/search</code>, <code>/free/tiktok/search</code>,{" "}
          <code>/free/youtube/search</code>) · price $0 per call · {posts.length} posts on screen
        </p>
        {error ? <p className="error">{error}</p> : null}
      </header>

      {showLang && lang ? <pre className="lang">{lang}</pre> : null}

      {data ? (
        <Renderer library={radarLibrary} response={lang} isStreaming={false} />
      ) : (
        <p className="loading">{loading ? "Loading real posts…" : "No data yet."}</p>
      )}

      <footer>
        Built for the OpenUI Burn The Chat buildathon · Application track · Best Use of Monid
      </footer>
    </main>
  );
}
