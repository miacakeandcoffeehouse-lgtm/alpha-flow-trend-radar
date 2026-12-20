// Builds an OpenUI Lang program from Monid data. In live AI mode a model
// (OpenUI free model via THESYS_API_KEY) can emit this same language; the
// Renderer does not care who wrote it. Angles below are data-derived rules,
// not AI, until a Thesys key is configured.
const s = (v) => JSON.stringify(String(v ?? ""));
const n = (v) => Number(v || 0);

export function engagement(p) {
  return n(p.views) + n(p.likes) * 10 + n(p.comments) * 25 + n(p.shares) * 15;
}

export function videoAngles(posts, topic) {
  if (!posts.length) return [];
  const top = [...posts].sort((a, b) => engagement(b) - engagement(a))[0];
  const bySource = {};
  for (const p of posts) bySource[p.source] = (bySource[p.source] || 0) + engagement(p);
  const hotSource = Object.entries(bySource).sort((a, b) => b[1] - a[1])[0][0];
  const free = posts.filter((p) => /free|unlimited/i.test(`${p.title} ${p.text}`)).length;
  const angles = [
    `Lead with the proven hook: the top ${top.source} post by ${top.author} pulled ${new Intl.NumberFormat("en", { notation: "compact" }).format(top.views)} views — open by testing its claim on camera.`,
    `${hotSource} is where "${topic}" engagement concentrates right now; cut the first version for that audience, then repost.`,
  ];
  if (free) angles.push(`${free} of ${posts.length} posts promise "free / unlimited" — a fact-check angle ("really free?") stands out against the hype.`);
  angles.push(`Comparison angle: rank the tools named across X, TikTok and YouTube by real engagement, not by vendor claims.`);
  return angles;
}

export function buildLang({ topic, modeLabel, posts, angles: suppliedAngles, anglesLabel }) {
  const lines = [];
  const childRefs = [];
  if (!posts.length) {
    lines.push(`empty = EmptyState(${s("Monid returned no posts for this topic/filter. Try another topic or source.")})`);
    childRefs.push("empty");
  } else {
    const sources = ["X", "TikTok", "YouTube"].filter((src) => posts.some((p) => p.source === src));
    const values = sources.map((src) => posts.filter((p) => p.source === src).reduce((sum, p) => sum + engagement(p), 0));
    lines.push(
      `chart = SourceChart(${s("Engagement by source (Monid data)")}, [${sources.map(s).join(", ")}], [${values.join(", ")}])`
    );
    childRefs.push("chart");
    const angles = suppliedAngles?.length ? suppliedAngles : videoAngles(posts, topic);
    const label = anglesLabel || "Rule-based from the fetched posts. Plug in THESYS_API_KEY to let an OpenUI free model write these instead.";
    lines.push(
      `angles = AngleBlock(${s("Video angles from this data")}, ${s(label)}, [${angles.map(s).join(", ")}])`
    );
    childRefs.push("angles");
    posts.forEach((p, i) => {
      const ref = `card${i}`;
      lines.push(
        `${ref} = PostCard(${s(p.source)}, ${s(p.author)}, ${s(p.title)}, ${s(p.text)}, ${s(p.url)}, ${n(p.views)}, ${n(p.likes)}, ${n(p.comments)}, ${s(p.postedAt)})`
      );
      childRefs.push(ref);
    });
  }
  lines.unshift(`root = RadarScreen(${s(topic)}, ${s(modeLabel)}, [${childRefs.join(", ")}])`);
  return lines.join("\n");
}
