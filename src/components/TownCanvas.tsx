"use client";

import { useEffect, useRef, useState } from "react";
import type { Application, Container, Graphics } from "pixi.js";
import { tierFor } from "@/lib/homes";
import type { TownCitizen } from "@/lib/types";

type Pixi = typeof import("pixi.js");

const PLOT = 130; // px per plot, including the road around it
const ROAD = 22;
const MARGIN = 30;

type Props = {
  citizens: TownCitizen[];
  selectedId: number | null;
  onSelect: (citizenId: number) => void;
};

export default function TownCanvas({ citizens, selectedId, onSelect }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<{ app: Application; pixi: Pixi; world: Container } | null>(null);
  const onSelectRef = useRef(onSelect);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  // Create the Pixi app once. Pixi is imported lazily so it never runs on the server.
  useEffect(() => {
    const host = hostRef.current!;
    let cancelled = false;
    let observer: ResizeObserver | undefined;

    (async () => {
      const pixi = await import("pixi.js");
      const app = new pixi.Application();
      await app.init({ resizeTo: host, background: "#8fcf72", antialias: true });
      if (cancelled) {
        app.destroy(true, { children: true });
        return;
      }
      host.appendChild(app.canvas);
      const world = new pixi.Container();
      app.stage.addChild(world);
      appRef.current = { app, pixi, world };
      observer = new ResizeObserver(() => fitWorld(appRef.current));
      observer.observe(host);
      setReady(true);
    })();

    return () => {
      cancelled = true;
      observer?.disconnect();
      appRef.current?.app.destroy(true, { children: true });
      appRef.current = null;
      setReady(false);
    };
  }, []);

  // Redraw whenever the data or selection changes.
  useEffect(() => {
    const ctx = appRef.current;
    if (!ready || !ctx) return;
    drawTown(ctx.pixi, ctx.world, citizens, selectedId, (id) => onSelectRef.current(id));
    fitWorld(ctx);
  }, [ready, citizens, selectedId]);

  return <div ref={hostRef} className="h-full w-full overflow-hidden" aria-label="Town map" />;
}

/** Scale the world to fit the canvas and center it. */
function fitWorld(ctx: { app: Application; world: Container } | null) {
  if (!ctx) return;
  const { app, world } = ctx;
  const bounds = world.getLocalBounds();
  if (bounds.width === 0) return;
  const scale = Math.min(app.screen.width / bounds.width, app.screen.height / bounds.height, 1.4);
  world.scale.set(scale);
  world.position.set(
    (app.screen.width - bounds.width * scale) / 2 - bounds.x * scale,
    (app.screen.height - bounds.height * scale) / 2 - bounds.y * scale,
  );
}

function drawTown(
  pixi: Pixi,
  world: Container,
  citizens: TownCitizen[],
  selectedId: number | null,
  onSelect: (id: number) => void,
) {
  for (const child of world.removeChildren()) child.destroy({ children: true });

  const cols = Math.max(1, ...citizens.map((c) => c.home.plotX + 1));
  const rows = Math.max(1, ...citizens.map((c) => c.home.plotY + 1));

  // Roads: a grid of paths between plots.
  const roads = new pixi.Graphics();
  const w = cols * PLOT;
  const h = rows * PLOT;
  roads.rect(MARGIN - ROAD, MARGIN - ROAD, w + ROAD, h + ROAD).fill("#7dbb62");
  for (let x = 0; x <= cols; x++) roads.rect(MARGIN + x * PLOT - ROAD, MARGIN - ROAD, ROAD, h + ROAD).fill("#d8c79a");
  for (let y = 0; y <= rows; y++) roads.rect(MARGIN - ROAD, MARGIN + y * PLOT - ROAD, w + ROAD, ROAD).fill("#d8c79a");
  world.addChild(roads);

  for (const citizen of citizens) {
    const plot = new pixi.Container();
    plot.position.set(MARGIN + citizen.home.plotX * PLOT, MARGIN + citizen.home.plotY * PLOT);
    const inner = PLOT - ROAD;

    const g = new pixi.Graphics();
    if (citizen.id === selectedId) {
      g.roundRect(-4, -4, inner + 8, inner + 8, 10).fill({ color: "#ffe066", alpha: 0.9 });
    }
    drawHome(g, citizen, inner);
    plot.addChild(g);

    const label = new pixi.Text({
      text: truncate(citizen.displayName, 14),
      style: { fontFamily: "system-ui, sans-serif", fontSize: 12, fill: "#203018", fontWeight: "600" },
    });
    label.anchor.set(0.5, 1);
    label.position.set(inner / 2, inner - 2);
    plot.addChild(label);

    plot.eventMode = "static";
    plot.cursor = "pointer";
    plot.hitArea = new pixi.Rectangle(0, 0, inner, inner);
    plot.on("pointertap", () => onSelect(citizen.id));
    world.addChild(plot);
  }
}

/** Draw a home inside a square of side `inner`, ground line near the bottom. */
function drawHome(g: Graphics, citizen: TownCitizen, inner: number) {
  const tier = tierFor(citizen.subMonths);
  const { wallColor, roofColor, decoration } = citizen.home;
  const outline = { width: 2, color: "#3b2f2a" };
  const ground = inner - 20;
  const cx = inner / 2;
  const s = 54 * tier.size; // base width

  if (tier.key === "tent") {
    g.poly([cx - s / 2, ground, cx, ground - s * 0.8, cx + s / 2, ground]).fill(wallColor).stroke(outline);
    g.poly([cx - 6, ground, cx, ground - 18, cx + 6, ground]).fill("#3b2f2a");
    return;
  }

  const stories = tier.key === "townhouse" || tier.key === "manor" ? 2 : tier.key === "castle" ? 2 : 1;
  const width = tier.key === "manor" || tier.key === "castle" ? s * 1.2 : s;
  const wallH = s * 0.5 * stories;
  const left = cx - width / 2;
  const top = ground - wallH;

  // Castle towers behind the main block.
  if (tier.key === "castle") {
    for (const tx of [left - 10, left + width - 10]) {
      g.rect(tx, top - 22, 20, wallH + 22).fill(wallColor).stroke(outline);
      for (let i = 0; i < 3; i++) g.rect(tx + i * 7, top - 28, 5, 6).fill(wallColor).stroke({ width: 1, color: "#3b2f2a" });
    }
  }

  // Chimney for manors.
  if (tier.key === "manor") g.rect(left + width * 0.7, top - s * 0.42, 9, 20).fill("#8a5a44").stroke(outline);

  g.rect(left, top, width, wallH).fill(wallColor).stroke(outline);
  g.poly([left - 6, top, cx, top - s * 0.45, left + width + 6, top]).fill(roofColor).stroke(outline);

  // Door and windows.
  g.rect(cx - 6, ground - 18, 12, 18).fill("#6b4430").stroke({ width: 1.5, color: "#3b2f2a" });
  const win = (x: number, y: number) => g.rect(x, y, 10, 10).fill("#bfe3ff").stroke({ width: 1.5, color: "#3b2f2a" });
  win(left + 6, ground - 22);
  win(left + width - 16, ground - 22);
  if (stories > 1) {
    win(left + 6, top + 6);
    win(cx - 5, top + 6);
    win(left + width - 16, top + 6);
  }

  drawDecoration(g, decoration, left, width, ground, inner);
}

function drawDecoration(g: Graphics, decoration: string, left: number, width: number, ground: number, inner: number) {
  // Keep side decorations inside the plot, even next to wide homes.
  const right = Math.min(left + width, inner - 30);
  switch (decoration) {
    case "flowers":
      for (let i = 0; i < 4; i++) g.circle(left + 4 + i * 6, ground + 3, 2.5).fill(["#ff6b8b", "#ffd23f", "#b388ff", "#ff9f40"][i]);
      break;
    case "lamp":
      g.rect(right + 8, ground - 26, 3, 26).fill("#333");
      g.circle(right + 9.5, ground - 28, 5).fill("#ffe680").stroke({ width: 1, color: "#333" });
      break;
    case "flag":
      g.rect(right + 6, ground - 44, 2, 44).fill("#555");
      g.poly([right + 8, ground - 44, right + 24, ground - 38, right + 8, ground - 32]).fill("#9146ff");
      break;
    case "garden":
      g.roundRect(left - 14, ground - 2, width + 28, 8, 4).fill("#3f8f3a");
      g.circle(left - 10, ground - 6, 6).fill("#4fa34a");
      g.circle(right + 10, ground - 6, 6).fill("#4fa34a");
      break;
    case "fountain":
      g.ellipse(right + 18, ground, 12, 5).fill("#7fc8f8").stroke({ width: 1.5, color: "#3b6f8f" });
      g.rect(right + 16.5, ground - 14, 3, 12).fill("#a0a0a0");
      break;
  }
}

function truncate(text: string, max: number) {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}
