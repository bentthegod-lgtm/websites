#!/usr/bin/env python3
"""Optional: turn a clip's speech into caption items for a config.

    pip install faster-whisper
    python3 scripts/transcribe.py public/media/clip.mp4 > captions.json

Prints {"items": [...]} with short uppercase phrases timed in SOURCE seconds.
Paste the items into your config under "captions", then fix any misheard
words, add "speaker" and *highlights*. Needs ffmpeg on your PATH.
"""
import argparse
import json
import subprocess
import sys

import numpy as np
from faster_whisper import WhisperModel


def load_audio(path: str) -> np.ndarray:
    pcm = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", path, "-vn", "-ac", "1", "-ar", "16000",
         "-f", "s16le", "-"],
        capture_output=True, check=True,
    ).stdout
    return np.frombuffer(pcm, dtype=np.int16).astype(np.float32) / 32768.0


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("media")
    ap.add_argument("--model", default="small.en", help="tiny.en / base.en / small.en / medium.en")
    ap.add_argument("--max-words", type=int, default=5, help="max words per caption")
    ap.add_argument("--max-gap", type=float, default=0.6, help="start a new caption after a pause this long")
    ap.add_argument("--keep-case", action="store_true", help="don't uppercase")
    a = ap.parse_args()

    model = WhisperModel(a.model, device="cpu", compute_type="int8")
    segments, _ = model.transcribe(load_audio(a.media), word_timestamps=True)

    words = [w for s in segments for w in (s.words or [])]
    items, cur = [], []

    def flush() -> None:
        if not cur:
            return
        text = " ".join(w.word.strip() for w in cur)
        items.append({
            "start": round(cur[0].start, 2),
            "end": round(cur[-1].end + 0.15, 2),
            "text": text if a.keep_case else text.upper(),
        })
        cur.clear()

    for w in words:
        if cur and (len(cur) >= a.max_words or w.start - cur[-1].end > a.max_gap):
            flush()
        cur.append(w)
        if w.word.strip().endswith((".", "?", "!")):
            flush()
    flush()

    # Don't let a caption run into the next one.
    for prev, nxt in zip(items, items[1:]):
        prev["end"] = min(prev["end"], nxt["start"])

    json.dump({"items": items}, sys.stdout, indent=2)
    print()


if __name__ == "__main__":
    main()
