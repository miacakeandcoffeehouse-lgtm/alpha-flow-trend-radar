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

export async function GET(request) {
  const topic = (new URL(request.url).searchParams.get("q") || "AI video tools").slice(0, 120);
  const apiKey = process.env.MONID_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ ...sample, topic, live: false });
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
  return NextResponse.json({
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
