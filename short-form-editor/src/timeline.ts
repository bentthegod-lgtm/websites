import { Easing, interpolate } from "remotion";
import type { EditConfig } from "./schema";

/** One played piece of the source clip, placed on the output timeline. */
export type Segment = {
  /** Source seconds (snapped so `to - from` is a whole number of frames). */
  from: number;
  to: number;
  /** First output frame of this segment. */
  outFrame: number;
  frames: number;
};

/** A source-time range that landed on the output timeline. */
export type Placement = {
  outFrame: number;
  frames: number;
  /** Source second where this placement starts. */
  srcStart: number;
};

export const buildSegments = (
  cuts: EditConfig["edit"]["cuts"],
  sourceDuration: number,
  fps: number,
): Segment[] => {
  const list = cuts.length > 0 ? cuts : [{ from: 0, to: sourceDuration }];
  const segments: Segment[] = [];
  let out = 0;
  for (const cut of list) {
    const from = Math.max(0, cut.from);
    const to = Math.min(cut.to, sourceDuration);
    const frames = Math.round((to - from) * fps);
    if (frames <= 0) continue;
    segments.push({ from, to: from + frames / fps, outFrame: out, frames });
    out += frames;
  }
  return segments;
};

export const totalFrames = (segments: Segment[]) =>
  segments.reduce((sum, s) => sum + s.frames, 0);

/**
 * Every place a source range [start, end) plays in the output. A range that
 * is used twice (e.g. a flash-forward) shows up twice.
 */
export const placeRange = (
  segments: Segment[],
  start: number,
  end: number,
  fps: number,
): Placement[] => {
  const out: Placement[] = [];
  for (const seg of segments) {
    const s = Math.max(start, seg.from);
    const e = Math.min(end, seg.to);
    if (e <= s) continue;
    const a = seg.outFrame + Math.round((s - seg.from) * fps);
    const b = seg.outFrame + Math.round((e - seg.from) * fps);
    if (b > a) out.push({ outFrame: a, frames: b - a, srcStart: s });
  }
  return out;
};

export type ZoomPlacement = Placement & {
  scale: number;
  originX: number;
  originY: number;
};

export const placeZooms = (
  segments: Segment[],
  zooms: EditConfig["edit"]["zooms"],
  fps: number,
): ZoomPlacement[] =>
  zooms.flatMap((z) =>
    placeRange(segments, z.at, z.at + z.duration, fps).map((p) => ({
      ...p,
      scale: z.scale,
      originX: z.originX,
      originY: z.originY,
    })),
  );

/** Current zoom: snaps in over 3 frames, holds, eases out over 6. */
export const zoomAt = (frame: number, zooms: ZoomPlacement[]) => {
  for (const z of zooms) {
    const end = z.outFrame + z.frames;
    if (frame < z.outFrame || frame >= end + 6) continue;
    const inEnd = z.outFrame + Math.min(3, z.frames);
    const amount =
      frame < inEnd
        ? interpolate(frame, [z.outFrame, inEnd], [0, 1], {
            easing: Easing.out(Easing.cubic),
          })
        : frame < end
          ? 1
          : interpolate(frame, [end, end + 6], [1, 0], {
              easing: Easing.inOut(Easing.quad),
            });
    return {
      scale: 1 + (z.scale - 1) * amount,
      origin: `${z.originX}% ${z.originY}%`,
    };
  }
  return { scale: 1, origin: "50% 50%" };
};

/** Output frame ranges where any caption is on screen, merged across small gaps. */
export const mergeRanges = (
  ranges: { start: number; end: number }[],
  maxGap: number,
) => {
  const sorted = [...ranges].sort((a, b) => a.start - b.start);
  const merged: { start: number; end: number }[] = [];
  for (const r of sorted) {
    const last = merged[merged.length - 1];
    if (last && r.start - last.end <= maxGap) {
      last.end = Math.max(last.end, r.end);
    } else {
      merged.push({ ...r });
    }
  }
  return merged;
};

/** Music volume at an output frame: ducked inside talk ranges, with fades. */
export const duckedVolume = (
  frame: number,
  talk: { start: number; end: number }[],
  full: number,
  ducked: number,
  fadeFrames: number,
) => {
  let amount = 0; // 0 = full volume, 1 = fully ducked
  for (const r of talk) {
    if (frame >= r.start && frame < r.end) return ducked;
    if (fadeFrames > 0) {
      if (frame < r.start && frame >= r.start - fadeFrames) {
        amount = Math.max(amount, 1 - (r.start - frame) / fadeFrames);
      } else if (frame >= r.end && frame < r.end + fadeFrames) {
        amount = Math.max(amount, 1 - (frame - r.end) / fadeFrames);
      }
    }
  }
  return full + (ducked - full) * amount;
};
