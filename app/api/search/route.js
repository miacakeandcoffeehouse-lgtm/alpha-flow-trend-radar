import { NextResponse } from "next/server";
import sample from "../../../lib/sample-data.json";

// Monid free endpoints only (Simple Free Tools, $0/call). Live mode reads
// MONID_API_KEY from the server environment — inject it with Doppler
// (`doppler run -- npm run dev`, project alpha-flow) or .env.local.
// The key never reaches the browser or this repo.
const ENDPOINTS = [
  { source: "X", endpoint: "/free/x/search", key: "posts" },
  { source: "TikTok", endpoint: "/free/tiktok/search", key: "videos" },
  { source: "YouTube", endpoint: "/free/youtube/search", key: "videos" },
];

function normalize(source, items) {
  return (items || []).map((it) => ({
    id: String(it.id || it.url),
    source,
    url: it.url || "",
    author: it.author?.displayName || it.author?.handle || "Unknown",
    handle: it.author?.handle || "",
    title: it.title || "",
    text: String(it.text || "").replace(/\s+/g, " ").trim().slice(0, 280),
    views: it.views || 0,
    likes: it.likes || 0,
    comments: it.comments || 0,
    shares: it.shares || it.reposts || 0,
    postedAt: it.postedAt || "",
  }));
}

async function monidCall(path, body, apiKey) {
  const res = await fetch(`https://api.monid.ai${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    redirect: "error",
  });
  if (!res.ok) throw new Error(`Monid ${path} HTTP ${res.status}`);
  return res.json();
}


// Optional OpenUI Gateway (Thesys) free-model angles. Server-side only:
// THESYS_API_KEY never reaches the browser or repo. Cost gate: only models
// whose id ends in "-free" are allowed, so this can never bill model tokens.
// Any failure falls back to the rule-based angles in lib/lang.js.
async function thesysAngles(posts, topic) {
  const apiKey = process.env.THESYS_API_KEY;
  if (!apiKey || !posts.length) return null;
  const model = process.env.OPENUI_MODEL || "google/gemini-3.6-flash-free";
  if (!model.endsWith("-free")) return null;
  const brief = posts.slice(0, 15).map((p) => ({
    source: p.source, author: p.author, title: p.title,
    text: String(p.text || "").slice(0, 180),
    views: p.views || 0, likes: p.likes || 0, comments: p.comments || 0,
  }));
  try {
    const res = await fetch("https://api.thesys.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        temperature: 0.4,
        messages: [
          { role: "system", content: "You write short, concrete video angles from social post data. Reply with ONLY a JSON array of exactly 3 strings, each under 240 characters, grounded only in the supplied posts. No markdown, no extra keys." },
          { role: "user", content: `Topic: ${topic}\nPosts: ${JSON.stringify(brief)}` },
        ],
      }),
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content || "";
    const parsed = JSON.parse(text.replace(/^```(?:json)?|```$/g, "").trim());
    if (!Array.isArray(parsed)) return null;
    const angles = parsed.filter((a) => typeof a === "string" && a.trim()).map((a) => a.trim().slice(0, 280)).slice(0, 3);
    if (!angles.length) return null;
    return { angles, anglesLabel: `Written by OpenUI Gateway free model ${model} from the Monid posts above.`, anglesModel: model };
  } catch {
    return null;
  }
}

export async function GET(request) {
  const topic = (new URL(request.url).searchParams.get("q") || "AI video tools").slice(0, 120);
  const apiKey = process.env.MONID_API_KEY;
  if (!apiKey) {
    const ai = await thesysAngles(sample.posts || [], topic);
    return NextResponse.json({ ...sample, topic, live: false, ...(ai || {}) });
  }
  const posts = [];
  const sources = {};
  for (const { source, endpoint, key } of ENDPOINTS) {
    // Price gate: inspect first, run only if the endpoint is still $0.
    const inspected = await monidCall("/v1/inspect", { provider: "sft", endpoint }, apiKey);
    const price = inspected?.price?.amount?.value;
    if (price !== 0) throw new Error(`${endpoint} is no longer free (price=${price}); refusing to run`);
    const run = await monidCall(
      "/v1/run",
      { provider: "sft", endpoint, input: { body: { query: topic, limit: 5 } } },
      apiKey
    );
    sources[source] = { endpoint, runId: run.runId, costUsd: 0, status: run.status };
    posts.push(...normalize(source, run.output?.[key]));
  }
  const ai = await thesysAngles(posts, topic);
  return NextResponse.json({
    ...(ai || {}),
    query: topic,
    topic,
    fetchedAt: new Date().toISOString(),
    mode: "live",
    live: true,
    costUsd: 0,
    sources,
    posts,
  });
}
