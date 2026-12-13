import { Audio } from "@remotion/media";
import { parseSrt } from "@remotion/captions";
import { ALL_FORMATS, Input, UrlSource } from "mediabunny";
import React, { useMemo } from "react";
import {
  AbsoluteFill,
  type CalculateMetadataFunction,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Caption } from "./components/Caption";
import { CroppedVideo } from "./components/CroppedVideo";
import { TitleStack } from "./components/TitleStack";
import {
  type CaptionItem,
  configSchema,
  type EditConfigInput,
  type ResolvedProps,
} from "./schema";
import {
  buildSegments,
  duckedVolume,
  mergeRanges,
  placeRange,
  placeZooms,
  totalFrames,
  zoomAt,
} from "./timeline";

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;

const resolveSrc = (src: string) =>
  /^(https?:|blob:|data:)/.test(src) ? src : staticFile(src);

/** "DEALER: It's nice" -> speaker DEALER (only if DEALER is a configured speaker). */
const srtToItems = (srt: string, speakers: string[]): CaptionItem[] =>
  parseSrt({ input: srt }).captions.map((c) => {
    const text = c.text.replace(/\s*\n\s*/g, " ").trim();
    const m = text.match(/^([A-Za-z0-9 _-]{1,24}):\s+(.*)$/);
    const speaker = m && speakers.includes(m[1].trim()) ? m[1].trim() : undefined;
    return {
      start: c.startMs / 1000,
      end: c.endMs / 1000,
      text: speaker && m ? m[2] : text,
      speaker,
    };
  });

export const calculateMetadata: CalculateMetadataFunction<
  EditConfigInput | ResolvedProps
> = async ({ props, abortSignal }) => {
  const cfg = configSchema.parse(props);

  const input = new Input({
    formats: ALL_FORMATS,
    source: new UrlSource(resolveSrc(cfg.video.src)),
  });
  const [duration, track] = await Promise.all([
    input.computeDuration(),
    input.getPrimaryVideoTrack(),
  ]);
  if (!track) throw new Error(`No video track in ${cfg.video.src}`);

  let items = cfg.captions.items;
  if (cfg.captions.srt) {
    const res = await fetch(resolveSrc(cfg.captions.srt), {
      signal: abortSignal,
    });
    if (!res.ok) throw new Error(`Could not load ${cfg.captions.srt}`);
    items = [
      ...items,
      ...srtToItems(await res.text(), Object.keys(cfg.captions.speakers)),
    ];
  }

  const segments = buildSegments(cfg.edit.cuts, duration, FPS);
  const frames = totalFrames(segments);
  if (frames <= 0) throw new Error("edit.cuts produced an empty video");

  const resolved: ResolvedProps = {
    ...cfg,
    captions: { ...cfg.captions, items },
    meta: {
      width: track.displayWidth,
      height: track.displayHeight,
      duration,
    },
  };
  return { durationInFrames: frames, props: resolved };
};

export const ShortFormEdit: React.FC<EditConfigInput | ResolvedProps> = (
  rawProps,
) => {
  const props = rawProps as ResolvedProps; // normalized by calculateMetadata
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { video, layout, title, captions, edit, music, meta } = props;

  const src = resolveSrc(video.src);
  const crop = video.crop ?? {
    x: 0,
    y: 0,
    width: meta.width,
    height: meta.height,
  };

  const plan = useMemo(() => {
    const segments = buildSegments(edit.cuts, meta.duration, fps);
    const cutaways = edit.cutaways.flatMap((c) =>
      placeRange(segments, c.at, c.at + c.duration, fps).map((p) => ({
        ...p,
        brollStart: c.from + (p.srcStart - c.at),
      })),
    );
    const captionPlacements = captions.items.flatMap((item) =>
      placeRange(segments, item.start, item.end, fps).map((p) => ({
        ...p,
        item,
      })),
    );
    const talk = mergeRanges(
      captionPlacements.map((p) => ({
        start: p.outFrame,
        end: p.outFrame + p.frames,
      })),
      Math.round(0.4 * fps),
    );
    return {
      segments,
      cutaways,
      captionPlacements,
      talk,
      zooms: placeZooms(segments, edit.zooms, fps),
    };
  }, [edit, captions.items, meta.duration, fps]);

  const zoom = zoomAt(frame, plan.zooms);
  const fade = edit.audioFadeFrames;
  const box = {
    width: layout.videoWidth,
    height: layout.videoHeight,
    left: (WIDTH - layout.videoWidth) / 2,
    top: layout.videoTop,
  };
  const bg = layout.background;

  // A "shot" = blurred background fill + the framed video, for one source range.
  const shot = (
    key: string,
    outFrame: number,
    frames: number,
    srcStart: number,
    withAudio: boolean,
  ) => (
    <Sequence
      key={key}
      from={outFrame}
      durationInFrames={frames}
      layout="none"
      name={key}
    >
      {bg.type === "blur" ? (
        <AbsoluteFill style={{ overflow: "hidden" }}>
          <CroppedVideo
            src={src}
            trimBefore={Math.round(srcStart * fps)}
            sourceWidth={meta.width}
            sourceHeight={meta.height}
            crop={crop}
            boxWidth={WIDTH}
            boxHeight={HEIGHT}
            muted
            style={{
              filter: `blur(${bg.blur}px) brightness(${1 - bg.darken}) saturate(1.1)`,
              scale: "1.12",
            }}
          />
        </AbsoluteFill>
      ) : null}
      <div
        style={{
          position: "absolute",
          ...box,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            scale: String(zoom.scale),
            transformOrigin: zoom.origin,
          }}
        >
          <CroppedVideo
            src={src}
            trimBefore={Math.round(srcStart * fps)}
            sourceWidth={meta.width}
            sourceHeight={meta.height}
            crop={crop}
            boxWidth={box.width}
            boxHeight={box.height}
            muted={!withAudio}
            volume={
              withAudio
                ? (f) =>
                    video.volume *
                    (fade > 0
                      ? interpolate(
                          f,
                          [0, fade, frames - fade, frames],
                          [0.3, 1, 1, 0.3],
                          { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
                        )
                      : 1)
                : undefined
            }
          />
        </div>
      </div>
    </Sequence>
  );

  return (
    <AbsoluteFill
      style={{
        background:
          bg.type === "gradient"
            ? `linear-gradient(180deg, ${bg.gradient[0]}, ${bg.gradient[1]})`
            : "#000",
      }}
    >
      {/* Main clips (with dialogue audio), in cut order */}
      {plan.segments.map((s, i) =>
        shot(`Clip ${i + 1}`, s.outFrame, s.frames, s.from, true),
      )}

      {/* Cutaways: other footage over the dialogue (video only) */}
      {plan.cutaways.map((c, i) =>
        shot(`Cutaway ${i + 1}`, c.outFrame, c.frames, c.brollStart, false),
      )}

      <TitleStack title={title} />

      {plan.captionPlacements.map((p, i) => (
        <Sequence
          key={`cap-${i}`}
          name={`Caption: ${p.item.text.slice(0, 24)}`}
          from={p.outFrame}
          durationInFrames={p.frames}
          layout="none"
        >
          <Caption
            item={p.item}
            style={captions.style}
            speakers={captions.speakers}
          />
        </Sequence>
      ))}

      {music ? (
        <Audio
          src={resolveSrc(music.src)}
          trimBefore={Math.round(music.startAt * fps)}
          loop={music.loop}
          volume={(f) =>
            duckedVolume(
              f,
              plan.talk,
              music.volume,
              music.duckedVolume,
              Math.round(music.fadeSeconds * fps),
            )
          }
        />
      ) : null}
    </AbsoluteFill>
  );
};
