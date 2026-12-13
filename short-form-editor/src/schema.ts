import { z } from "zod";

/**
 * Config for one short-form edit. Every time value is in SECONDS of the
 * SOURCE clip, so captions and zooms stay attached to the moment they belong
 * to even when you reorder or trim clips in `edit.cuts`.
 */

const hex = z.string().describe("CSS color, e.g. #FFFFFF");

type PillDefaults = {
  background: string;
  color: string;
  fontSize: number;
  fontWeight: number;
  paddingX: number;
  paddingY: number;
  radius: number;
};

// Each title line gets its own defaults, so overriding one field (say, the
// background color) keeps the rest of that line's look.
const pillStyle = (d: PillDefaults) =>
  z
    .object({
      background: hex.default(d.background),
      color: hex.default(d.color),
      fontSize: z.number().default(d.fontSize),
      fontWeight: z.number().default(d.fontWeight),
      paddingX: z.number().default(d.paddingX),
      paddingY: z.number().default(d.paddingY),
      radius: z.number().default(d.radius),
    })
    .prefault({});

const line1Style = pillStyle({
  background: "#FFFFFF",
  color: "#000000",
  fontSize: 66,
  fontWeight: 700,
  paddingX: 30,
  paddingY: 18,
  radius: 16,
});

const line2Style = pillStyle({
  background: "#D7191F",
  color: "#FFFFFF",
  fontSize: 42,
  fontWeight: 800,
  paddingX: 24,
  paddingY: 15,
  radius: 12,
});

const captionItem = z.object({
  start: z.number().min(0),
  end: z.number().min(0),
  /** Wrap a word in *asterisks* to color it with the highlight color. */
  text: z.string(),
  /** Key into `captions.speakers`, e.g. "DEALER". Shows a tag above the line. */
  speaker: z.string().optional(),
  /** Extra words to highlight: "BADGE" or {"word": "BADGE", "color": "#FFD400"}. */
  highlight: z
    .array(z.union([z.string(), z.object({ word: z.string(), color: hex })]))
    .optional(),
});

const speakerStyle = z.object({
  /** Text in the tag. Defaults to the speaker key. */
  label: z.string().optional(),
  pillColor: hex.default("#E0262B"),
  pillTextColor: hex.default("#FFFFFF"),
  /** true = sentence-case text in a dark box (like the DEALER lines). */
  boxed: z.boolean().default(true),
  uppercase: z.boolean().default(false),
});

export const configSchema = z.object({
  video: z.object({
    /** File inside public/ (e.g. "media/clip.mp4") or an https:// URL. */
    src: z.string(),
    /** Use only this rectangle of the source (source pixels). */
    crop: z
      .object({
        x: z.number().min(0),
        y: z.number().min(0),
        width: z.number().positive(),
        height: z.number().positive(),
      })
      .optional(),
    volume: z.number().min(0).max(2).default(1),
  }),

  layout: z
    .object({
      /** Top edge of the framed video on the 1080x1920 canvas. */
      videoTop: z.number().default(470),
      videoWidth: z.number().default(1080),
      videoHeight: z.number().default(810),
      background: z
        .object({
          type: z.enum(["blur", "gradient"]).default("blur"),
          blur: z.number().default(46),
          /** 0 = no darkening, 1 = black. */
          darken: z.number().min(0).max(1).default(0.45),
          gradient: z.tuple([hex, hex]).default(["#1c1c22", "#050507"]),
        })
        .prefault({}),
    })
    .prefault({}),

  title: z
    .object({
      /** Hook line. Long text wraps; each wrapped line gets its own box. Use \n to force a break. */
      line1: z.string().default(""),
      /** Twist / rule line in the red pill. Leave empty to hide. */
      line2: z.string().default(""),
      top: z.number().default(190),
      maxWidth: z.number().default(820),
      gap: z.number().default(10),
      line1Style,
      line2Style,
    })
    .prefault({}),

  captions: z
    .object({
      items: z.array(captionItem).default([]),
      /** Optional .srt inside public/. Lines like "DEALER: text" set the speaker. */
      srt: z.string().optional(),
      style: z
        .object({
          /** Top edge of the caption block on the canvas. */
          top: z.number().default(1312),
          /** Keep <= 840 so lines clear the TikTok/Reels side buttons. */
          maxWidth: z.number().default(840),
          fontSize: z.number().default(64),
          fontWeight: z.number().default(800),
          color: hex.default("#FFFFFF"),
          highlightColor: hex.default("#FF3B3B"),
          uppercase: z.boolean().default(true),
          strokeColor: hex.default("#000000"),
          strokeWidth: z.number().default(3),
          shadow: z.string().default("0 4px 14px rgba(0,0,0,0.8)"),
          /** < 1 squeezes letters horizontally for a condensed look. */
          condense: z.number().min(0.6).max(1).default(0.85),
          /** Pop-in animation length in frames (0 = none). */
          popFrames: z.number().default(4),
          boxedFontSize: z.number().default(46),
        })
        .prefault({}),
      speakers: z.record(z.string(), speakerStyle).default({}),
    })
    .prefault({}),

  edit: z
    .object({
      /** Source ranges played in this order. Empty = the whole clip. */
      cuts: z
        .array(z.object({ from: z.number().min(0), to: z.number().min(0) }))
        .default([]),
      /**
       * Show another moment of the clip over the dialogue (video only, audio keeps playing).
       * `at` = when in the source dialogue it starts, `from` = where the cutaway footage starts.
       */
      cutaways: z
        .array(
          z.object({
            at: z.number().min(0),
            from: z.number().min(0),
            duration: z.number().positive(),
          }),
        )
        .default([]),
      /** Quick zoom punches on key moments (source time). */
      zooms: z
        .array(
          z.object({
            at: z.number().min(0),
            duration: z.number().positive().default(0.7),
            scale: z.number().min(1).default(1.12),
            /** Zoom focus in % of the video frame. */
            originX: z.number().default(50),
            originY: z.number().default(45),
          }),
        )
        .default([]),
      /** Short fade on the dialogue audio at every cut, to avoid clicks. */
      audioFadeFrames: z.number().min(0).default(1),
    })
    .prefault({}),

  music: z
    .object({
      src: z.string(),
      volume: z.number().min(0).max(1).default(0.3),
      /** Volume while someone is talking (any caption on screen). */
      duckedVolume: z.number().min(0).max(1).default(0.08),
      fadeSeconds: z.number().min(0).default(0.25),
      /** Skip this many seconds of the music file. */
      startAt: z.number().min(0).default(0),
      loop: z.boolean().default(true),
    })
    .optional(),
});

export type EditConfigInput = z.input<typeof configSchema>;
export type EditConfig = z.output<typeof configSchema>;
export type CaptionItem = z.output<typeof captionItem>;
export type SpeakerStyle = z.output<typeof speakerStyle>;
export type PillStyle = z.output<typeof line1Style>;

/** Filled in by calculateMetadata, not by you. */
export type SourceMeta = {
  width: number;
  height: number;
  duration: number;
};

export type ResolvedProps = EditConfig & { meta: SourceMeta };
