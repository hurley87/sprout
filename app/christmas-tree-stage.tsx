"use client";

import Image from "next/image";
import { useMemo, useState, type CSSProperties } from "react";
import { christmasTreeArrangement, type ChristmasTreeKind } from "@/lib/lesson-runtime/christmas-tree-arrangement";
import { CHRISTMAS_TREE_FIXED, christmasTreePlacements, type ChristmasTreePlacement } from "./christmas-tree-scene";
import type { LessonStageProps } from "./lesson-screen";
import styles from "./christmas-tree-stage.module.css";

const sceneLabel =
  "A decorated Christmas tree in a living room with baubles, candy canes, gingerbread men and presents";
const finaleLabel = "The decorated Christmas tree with a shining star and a snowy living room window";
const background = "living-room";
const snow = "snow";
const fire = "fire";

function artPath(asset: string) {
  return `/christmas-tree/${asset}.png`;
}

function bowAsset(asset: string) {
  return asset.startsWith("present-") ? `${asset}-bow` : undefined;
}

function position({ x, y, width, aspect }: ChristmasTreePlacement): CSSProperties {
  return {
    left: `${x * 100}%`,
    top: `${y * 100}%`,
    width: `${width * 100}%`,
    aspectRatio: 1 / aspect,
  };
}

export function christmasTreeMisses(
  snapshot: LessonStageProps["snapshot"] | undefined,
  node: LessonStageProps["node"],
) {
  const runtime = snapshot?.runtime;
  if (!runtime || !node || runtime.nodeId !== node.id || runtime.pendingRender) return 0;
  return (
    runtime.difficulties?.filter(record => record.kind === "incorrect" && record.source.visitId === runtime.visitId)
      .length ?? 0
  );
}

export function ChristmasTreeStage({
  seed,
  node,
  renderToken,
  snapshot,
  sceneRef,
  motion = "idle",
}: Pick<LessonStageProps, "node" | "renderToken"> &
  Partial<Pick<LessonStageProps, "snapshot" | "sceneRef" | "motion">> & {
    seed: number;
  }) {
  const placements = useMemo(() => christmasTreePlacements(christmasTreeArrangement(seed)), [seed]);
  const misses = christmasTreeMisses(snapshot, node);
  const kind = node?.presentation.kind as ChristmasTreeKind | undefined;
  const assets = [
    background,
    fire,
    snow,
    ...Object.values(CHRISTMAS_TREE_FIXED).map(item => item.asset),
    ...placements.flatMap(({ placement: { asset } }) => [asset, bowAsset(asset)]),
  ];
  const [loaded, setLoaded] = useState<ReadonlySet<string>>(() => new Set());
  const [failed, setFailed] = useState<ReadonlySet<string>>(() => new Set());
  const pending = assets.some(asset => asset !== undefined && !loaded.has(asset));
  const unavailable = assets.some(asset => asset !== undefined && failed.has(asset));
  const events = (asset: string) => ({
    onLoad: () => setLoaded(previous => (previous.has(asset) ? previous : new Set(previous).add(asset))),
    onError: () => setFailed(previous => (previous.has(asset) ? previous : new Set(previous).add(asset))),
  });
  const artwork = (asset: string, width: number, height: number, className?: string, alt = "") => (
    <Image
      src={artPath(asset)}
      alt={alt}
      width={width}
      height={height}
      className={className}
      preload
      {...events(asset)}
    />
  );

  return (
    <div className={styles.frame}>
      <div
        ref={sceneRef}
        className={styles.stage}
        role="img"
        aria-label={node ? sceneLabel : finaleLabel}
        aria-busy={pending}
        data-render-token={renderToken}
        data-node-id={node?.id ?? "complete"}
        data-scene-id={node?.presentation.sceneId ?? "complete"}
        data-motion={motion}
        data-hint={misses >= 1 && motion !== "success" ? "glow" : undefined}
      >
        <div className={styles.background} aria-hidden="true">
          {artwork(background, 1600, 900)}
        </div>
        <div className={styles.fire} aria-hidden="true">
          {artwork(fire, 170, 170)}
          <span className={styles.fireGlow} />
        </div>
        <div className={styles.snow} aria-hidden="true">
          <div className={styles.snowfall}>
            {artwork(snow, 400, 600)}
            {artwork(snow, 400, 600)}
          </div>
        </div>
        <div className={styles.objects} aria-hidden="true">
          {[CHRISTMAS_TREE_FIXED.tree, CHRISTMAS_TREE_FIXED.lights, CHRISTMAS_TREE_FIXED.star].map(placement => (
            <div
              key={placement.asset}
              className={`${styles.object} ${styles[placement.asset]}`}
              style={position(placement)}
            >
              {artwork(placement.asset, 800, Math.round(800 * placement.aspect))}
            </div>
          ))}
          {placements.map(({ kind: itemKind, slot, placement }) => {
            const { asset, aspect } = placement;
            const bow = bowAsset(asset);
            const imageHeight = Math.round(108 * aspect);
            return (
              <div
                key={`${itemKind}-${slot}`}
                className={styles.object}
                data-kind={itemKind}
                data-slot={slot}
                data-asked={itemKind === kind}
                style={position(placement)}
              >
                <div className={styles.item}>
                  {artwork(asset, 108, imageHeight)}
                  {bow && artwork(bow, 108, imageHeight, styles.bow)}
                </div>
              </div>
            );
          })}
        </div>
        {(pending || unavailable) && (
          <div className={styles.loading} aria-hidden="true" data-artwork-state={unavailable ? "error" : "loading"}>
            {unavailable ? "The picture couldn’t load. Ask a grown-up to reload." : "Getting the picture ready…"}
          </div>
        )}
      </div>
    </div>
  );
}
