# Alpha Flow Trend Radar

Type a topic. **Monid** fetches real posts from X, TikTok and YouTube, and
**OpenUI** answers with a working screen — post cards, an engagement chart,
source filters and video-angle suggestions — instead of a wall of chat text.

Built for the OpenUI **Burn The Chat** buildathon (Application track,
Best Use of Monid).

**Demo:** [burn-the-chat-demo.mp4](burn-the-chat-demo.mp4) (48 seconds, real app screens; sample data labelled in the UI).

## How it works

1. The backend (`app/api/search/route.js`) calls Monid's free Simple Free
   Tools endpoints — `/free/x/search`, `/free/tiktok/search`,
   `/free/youtube/search` — at **$0 per call**. Before every live run it
   inspects the endpoint price and refuses to run if it is no longer free.
2. The data layer (`lib/lang.js`) turns the posts into an **OpenUI Lang**
   program (`root = RadarScreen(...)` with `SourceChart`, `AngleBlock` and
   `PostCard` statements). Use the "Show OpenUI Lang" button in the UI to
   see the exact program being rendered.
3. `@openuidev/react-lang`'s `Renderer` parses that program and draws the
   component library defined in `lib/library.js`. A model can emit the same
   language — that is the OpenUI free-model slot (`THESYS_API_KEY`).

Video angles are rule-based by default. When `THESYS_API_KEY` is set, the
server asks an OpenUI Gateway **free** model (`google/gemini-3.6-flash-free`
unless `OPENUI_MODEL` overrides it; non-`-free` models are refused) to write
the angles from the fetched posts, and the UI labels them with the model name.
Any Gateway failure falls back to the rule-based angles.

## Run locally (sample data, no keys)

```bash
npm install
npm run dev   # http://localhost:3210
```

Without keys the app serves **sample data**: 15 real posts about
"AI video tools" fetched through Monid on 2026-12-15 (5 per source, $0),
stored in `lib/sample-data.json` with run IDs and timestamps. The UI
labels this clearly as sample data.

## Live mode

Keys live only in the server environment — never in this repo or the
browser. Secret names: `MONID_API_KEY`, `THESYS_API_KEY`.

With Doppler (project `alpha-flow`), Doppler injects the secrets at run
time:

```bash
doppler run -- npm run dev
```

Or copy `.env.example` to `.env.local` and fill in the values yourself:

```bash
cp .env.example .env.local
npm run dev
```

With `MONID_API_KEY` set, every topic search calls Monid live (free
endpoints only, price-gated). With `THESYS_API_KEY` set (create a free key in
the Thesys Console, or `npx @openuidev/cli@latest generate-api-key --file
.env.local`), an OpenUI Gateway free model writes the video angles.
