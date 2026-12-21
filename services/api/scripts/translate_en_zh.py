#!/usr/bin/env python3
"""Translate received English text to Traditional Chinese with a local model.

Reads a JSON array of strings on stdin. Writes a JSON array of strings or null.
A null means this text could not be translated without dropping the source.
"""

from __future__ import annotations

import json
import os
import re
import sys

os.environ.setdefault("ARGOS_CHUNK_TYPE", "MINISBD")

HAN = re.compile(r"[\u3400-\u9fff]")
LATIN = re.compile(r"[A-Za-z]")


def usable(source: str, translated: str) -> bool:
    text = translated.strip()
    if not text or text == source.strip():
        return False
    han = len(HAN.findall(text))
    latin = len(LATIN.findall(text))
    if han < 2:
        return False
    if latin > 18 and latin > han * 3:
        return False
    if re.search(r"\\[A-Za-z]|:{3,}|波波", text):
        return False
    if len(source) > 90 and han < 8:
        return False
    if len(source) <= 90 and han < 4:
        return False
    if re.match(r"^(是呀|50\.|\d+\.)", text):
        return False
    for word in re.findall(r"[A-Za-z]{4,}", text):
        if word.lower() not in source.lower():
            return False
    source_numbers = set(re.findall(r"\d+", source))
    if any(number not in source_numbers for number in re.findall(r"\d+", text)):
        return False
    if re.search(r"arrest", source, re.I) and not re.search(r"捕|拘", text):
        return False
    if "媽媽" in text and not re.search(r"mother|mum|mom", source, re.I):
        return False
    if re.search(r"在我看管|我們有|第三權|五分穩固|瀉藥|協助發展中國家", text):
        return False
    if "岳母" in text and not re.search(r"mother-in-law", source, re.I):
        return False
    if re.search(r"你能不能|你不會|你能", text) and not re.search(r"\byou\b", source, re.I):
        return False
    if "誕辰" in text and not re.search(r"birthday|born", source, re.I):
        return False
    if re.search(r"這是你的努力|我還以為|商幫|暴徒", text) and not re.search(r"riot", source, re.I):
        return False
    if source.rstrip().endswith((".", "!", "?")) and text.rstrip().endswith((",", "，")):
        return False
    if re.search(r"(.)\1{3,}", text):
        return False
    if re.search(r"(.{2,4})\1{2,}", text):
        return False
    if len(text) > max(40, len(source) * 3):
        return False
    if unsupported_claim(source, text):
        return False
    if inverted_victim(source, text):
        return False
    return True


def inverted_victim(source: str, translated: str) -> bool:
    if not re.search(r"\b(slain|murdered|killed|murder)\b", source, re.I):
        return False
    for name in re.findall(r"\b[A-Z][a-z]{2,}\b", source):
        if re.search(re.escape(name) + r"\s*(殺害|殺死)", translated):
            return True
        if re.search(r"被\s*" + re.escape(name) + r".{0,4}(殺害|殺死|謀殺)", translated):
            return True
    return False


def names_kept(source: str, translated: str) -> bool:
    skip = {
        "The", "This", "That", "Hong", "Kong", "China", "Chinese", "Monday", "Tuesday",
        "Wednesday", "Thursday", "Friday", "Saturday", "Sunday", "January", "February",
        "March", "April", "June", "July", "August", "September", "October", "November",
        "December", "News", "After", "From", "With", "Over", "Into",
    }
    words = re.findall(r"\b[A-Z][a-z]{2,}\b", source)
    first = source.strip().split(" ", 1)[0].strip("\"'“”‘’")
    for name in words:
        if name in skip or name == first:
            continue
        if name not in translated:
            return False
    return True


def unsupported_claim(source: str, translated: str) -> bool:
    checks = [
        (r"lawyer|attorney|counsel", r"律師"),
        (r"police", r"警方|警察"),
        (r"guideline", r"指導方針"),
        (r"riot", r"暴徒|暴動"),
        (r"in-laws?", r"律師"),
    ]
    for english, chinese in checks:
        if re.search(chinese, translated) and not re.search(english, source, re.I):
            return True
    return False


def sentences(text: str) -> list[str]:
    parts = re.split(r"(?<=[.!?])\s+", text.strip())
    return [part for part in parts if part]


def main() -> None:
    payload = json.load(sys.stdin)
    if not isinstance(payload, list):
        raise SystemExit("expected a JSON array")
    import argostranslate.translate
    from opencc import OpenCC

    convert = OpenCC("s2hk").convert
    results: list[str | None] = []
    for item in payload:
        source = item if isinstance(item, str) else ""
        if not source.strip() or not LATIN.search(source):
            results.append(None)
            continue
        pieces: list[str] = []
        failed = False
        for sentence in sentences(source) or [source]:
            raw = argostranslate.translate.translate(sentence, "en", "zh")
            translated = convert(raw).replace("説", "說").replace("温", "溫").strip()
            if translated[:1] in "\"“" and translated[-1:] in "\"”" and sentence[:1] not in "\"“'‘":
                translated = translated[1:-1].strip()
            if not usable(sentence, translated):
                failed = True
                break
            pieces.append(translated)
        results.append(None if failed or not pieces else "".join(pieces))
    json.dump(results, sys.stdout, ensure_ascii=False)


if __name__ == "__main__":
    main()
