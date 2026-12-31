"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { Component, useState, type ReactNode } from "react";

const Viewer = dynamic(() => import("./product-viewer"), { ssr: false, loading: () => <p role="status">Loading model…</p> });

class ViewerBoundary extends Component<{children: ReactNode; fallback: ReactNode}> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

export function ProductMedia({ slug, name }: { slug: string; name: string }) {
  const [view, setView] = useState("Overview");
  const [supported, setSupported] = useState(true);
  const alternate = slug === "desk-tray" ? "Stacked" : "Side";
  const poster = <Image width={1200} height={1000} sizes="(min-width: 768px) 50vw, 100vw"
    className="h-auto w-full" alt={view === "Stacked" ? "Two desk trays stacked with the lower front opening accessible" : name + (view === "Side" ? " from above and to the left" : " in three-quarter view")}
    src={`/images/${slug}${view === alternate ? "-side" : ""}.webp`} />;
  return <figure>
    <div className="relative grid aspect-[6/5] place-items-center">
      {poster}
      {view === "Rotate" &&
        <ViewerBoundary fallback={<p role="status">Model unavailable. Showing the overview.</p>}>
          <Viewer slug={slug} />
        </ViewerBoundary>}
    </div>
    <figcaption className="mt-4 flex flex-wrap items-center gap-2">
      {["Overview", alternate, "Rotate"].map(label => <button type="button" key={label}
        aria-pressed={label === view} className="min-h-11 cursor-pointer border border-aluminum px-4 text-bone aria-pressed:bg-bone aria-pressed:text-void"
        onClick={() => {
          if (label === "Rotate" && !document.createElement("canvas").getContext("webgl2")) {
            setSupported(false);
            setView("Overview");
            return;
          }
          setSupported(true);
          setView(label);
        }}>{label}</button>)}
      <span role="status" className="w-full py-2">{!supported ? "3D unavailable on this device. Both still views are available." :
        view === "Rotate" ? "Drag to rotate. Select Overview to reset." : "CAD preview · Colours may vary"}</span>
    </figcaption>
  </figure>;
}
