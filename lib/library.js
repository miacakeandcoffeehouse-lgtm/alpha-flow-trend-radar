"use client";
// OpenUI component library: the model (or our data layer) emits OpenUI Lang,
// @openuidev/react-lang's Renderer parses it and draws these components.
import { defineComponent, createLibrary } from "@openuidev/react-lang";
import { z } from "zod/v4";

const fmt = (n) => new Intl.NumberFormat("en", { notation: "compact" }).format(n || 0);
const SOURCE_CLASS = { X: "src-x", TikTok: "src-tiktok", YouTube: "src-youtube" };

const PostCard = defineComponent({
  name: "PostCard",
  description: "One real social post fetched via Monid, linking to the original.",
  props: z.object({
    source: z.string(),
    author: z.string(),
    title: z.string(),
    text: z.string(),
    url: z.string(),
    views: z.number(),
    likes: z.number(),
    comments: z.number(),
    postedAt: z.string(),
  }),
  component: ({ props }) => (
    <a className="card" href={props.url} target="_blank" rel="noreferrer">
      <div className="card-top">
        <span className={`badge ${SOURCE_CLASS[props.source] || ""}`}>{props.source}</span>
        <span className="author">{props.author}</span>
        <span className="date">{props.postedAt ? props.postedAt.slice(0, 10) : ""}</span>
      </div>
      {props.title ? <h3>{props.title}</h3> : null}
      <p>{props.text}</p>
      <div className="stats">
        <span>▶ {fmt(props.views)} views</span>
        <span>♥ {fmt(props.likes)}</span>
        <span>💬 {fmt(props.comments)}</span>
      </div>
    </a>
  ),
});

const SourceChart = defineComponent({
  name: "SourceChart",
  description: "Bar chart comparing total engagement per source.",
  props: z.object({
    title: z.string(),
    labels: z.array(z.string()),
    values: z.array(z.number()),
  }),
  component: ({ props }) => {
    const max = Math.max(1, ...props.values);
    return (
      <section className="panel chart">
        <h2>{props.title}</h2>
        {props.labels.map((label, i) => (
          <div className="bar-row" key={label}>
            <span className={`badge ${SOURCE_CLASS[label] || ""}`}>{label}</span>
            <div className="bar-track">
              <div className="bar-fill" style={{ width: `${Math.max(2, (props.values[i] / max) * 100)}%` }} />
            </div>
            <strong>{fmt(props.values[i])}</strong>
          </div>
        ))}
      </section>
    );
  },
});

const AngleBlock = defineComponent({
  name: "AngleBlock",
  description: "Video angle suggestions derived from the fetched posts.",
  props: z.object({
    title: z.string(),
    note: z.string(),
    items: z.array(z.string()),
  }),
  component: ({ props }) => (
    <section className="panel angles">
      <h2>{props.title}</h2>
      <ul>
        {props.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <p className="note">{props.note}</p>
    </section>
  ),
});

const EmptyState = defineComponent({
  name: "EmptyState",
  description: "Shown when no posts match.",
  props: z.object({ message: z.string() }),
  component: ({ props }) => (
    <section className="panel empty">
      <h2>No posts to show</h2>
      <p>{props.message}</p>
    </section>
  ),
});

const RadarScreen = defineComponent({
  name: "RadarScreen",
  description: "Root screen: chart, video angles and post cards for one topic.",
  props: z.object({
    topic: z.string(),
    modeLabel: z.string(),
    children: z.array(z.union([SourceChart.ref, AngleBlock.ref, PostCard.ref, EmptyState.ref])),
  }),
  component: ({ props, renderNode }) => (
    <div className="screen">
      <div className="screen-head">
        <h2>“{props.topic}”</h2>
        <span className="mode">{props.modeLabel}</span>
      </div>
      {renderNode(props.children)}
    </div>
  ),
});

export const radarLibrary = createLibrary({
  root: "RadarScreen",
  components: [RadarScreen, SourceChart, AngleBlock, PostCard, EmptyState],
});
