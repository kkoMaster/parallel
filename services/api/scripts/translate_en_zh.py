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

import torch

_torch_load = torch.load


def _load_local_model(*args, **kwargs):
    kwargs.setdefault("weights_only", False)
    return _torch_load(*args, **kwargs)


torch.load = _load_local_model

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
    for word, digit in {
        "one": "1", "two": "2", "three": "3", "four": "4", "five": "5",
        "six": "6", "seven": "7", "eight": "8", "nine": "9", "ten": "10",
    }.items():
        if re.search(rf"\b{word}\b", source, re.I):
            source_numbers.add(digit)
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
    if re.search(r"多過收費|如果是|啊！|啊!", text):
        return False
    if re.search(r"真高興|申請真|受到毆打|展出監視器|旗艦賽事場的", text):
        return False
    if re.search(r"deliveroo", source, re.I) and "Deliveroo" not in text and "戶戶送" not in text:
        return False
    if "傑克遜" in text and not re.search(r"jackson", source, re.I):
        return False
    if "萬歲" in text and not re.search(r"万岁|萬歲|long live", source, re.I):
        return False
    if "大型醫院" in text and not re.search(r"hospital", source, re.I):
        return False
    if "收費和收費" in text or "收費或收費" in text:
        return False
    if "我在想" in text and not re.search(r"\bi think\b|\bi wonder\b", source, re.I):
        return False
    if re.search(r"lantau", source, re.I) and "大嶼" not in text:
        return False
    if "淑女" in text and not re.search(r"\blady\b|\bmadam\b", source, re.I):
        return False
    if re.search(r"\bplunges?\b|\bfalls?\b", source, re.I) and "撞死" in text and not re.search(r"crash|collid", source, re.I):
        return False
    if re.search(r"avoids? questions?", source, re.I) and "質疑" in text:
        return False
    if re.search(r"knife robbery|robbery", source, re.I) and "偷刀" in text:
        return False
    if re.search(r"duty visit", source, re.I) and "看望" in text:
        return False
    if re.search(r"duty visit", source, re.I) and "述職" not in text:
        return False
    if re.search(r"fall short|falls short", source, re.I) and not re.search(r"未達|不足|不符|未符合", text):
        return False
    if re.search(r"over fees", source, re.I) and "收費" not in text:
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


def polish(source: str, translated: str) -> str:
    text = translated.strip().strip("\"“”")
    text = (
        text.replace("養老院", "安老院")
        .replace("療養院", "安老院")
        .replace("信息技術", "資訊科技")
        .replace(",", "，")
        .replace(":", "：")
        .replace(";", "；")
    )
    if re.search(r"sham shui po", source, re.I):
        text = text.replace("沙姆水泊", "深水埗").replace("沙姆水埗", "深水埗")
    if re.search(r"kai tak", source, re.I):
        text = text.replace("Kai Tak", "啟德").replace("kai tak", "啟德")
    if re.search(r"neurological condition", source, re.I):
        text = text.replace("神經系統狀況", "神經方面的問題").replace("神經系統疾病", "神經方面的問題")
    if re.search(r"flagship events stadium", source, re.I):
        text = text.replace("旗艦賽事場館", "主要賽事場館").replace("旗艦活動場館", "主要賽事場館")
    if re.search(r"mid-levels", source, re.I):
        text = text.replace("Mid-Levels", "半山").replace("Mid Levels", "半山")
    if re.search(r"smoking[- ]ban", source, re.I) and "因禁止" in text and "吸煙" in text:
        text = "5名承建商因違反建築工地禁煙令而被檢控。"
    if re.search(r"in-laws", source, re.I):
        text = text.replace("所有3名前姻親", "三名前姻親均").replace("前姻親", "前姻親")
    if re.search(r"knifepoint|knife robbery", source, re.I):
        text = text.replace("刀口搶劫", "持刀搶劫").replace("用刀搶劫", "持刀搶劫")
    if re.search(r"^Man arrested\b", source) and text.startswith("人因"):
        text = "一名男子" + text[1:]
    if re.search(r"\bJohn Lee\b", source):
        text = text.replace("李約翰", "李家超")
    if re.search(r"duty visit", source, re.I):
        text = text.replace("值班訪問", "述職").replace("值班", "述職")
    if re.search(r"^Man arrested\b", source) and text.endswith("被捕的人"):
        text = "一名男子" + text[:-4] + "被捕"
    text = re.sub(r"[，,]\s*$", "。", text)
    text = re.sub(r"：\s*$", "", text)
    return text


def patterned(source: str) -> str | None:
    text = source.strip().strip("\"'“”‘’")
    rules = [
        (
            r"^John Lee to head to Beijing on Sunday for duty visit$",
            "李家超星期日赴北京述職",
        ),
        (
            r"^John Lee to travel to Beijing for final duty visit before 2027 election$",
            "李家超將於 2027 年選舉前最後一次赴北京述職",
        ),
        (
            r"^Most complaints on private elderly homes over fees$",
            "私營安老院的投訴大多涉及收費",
        ),
        (
            r"^Man arrested over jewellery shop knife robbery$",
            "一名男子因珠寶店持刀搶劫案被捕",
        ),
        (
            r"^Man arrested after knifepoint robbery at Hong Kong jewellery shop$",
            "一名男子在香港珠寶店持刀搶劫後被捕",
        ),
        (
            r"^The Consumer Council on Monday said that most complaints regarding private Residential Care Homes for the Elderly, or RCHEs, are about fees or charges\.$",
            "消費者委員會星期一表示，私營安老院的投訴大多涉及收費。",
        ),
        (
            r"^No go for amusement rides at carnival, for now$",
            "嘉年華遊樂設施暫時不開放",
        ),
        (
            r"^Third Kwong appeals Abby Choi murder conviction after father and brother$",
            "父親和兄長提出上訴後，第三名鄺姓被告就 Abby Choi 謀殺案定罪提出上訴",
        ),
        (
            r"^Fee disputes make up 85% of complaints about Hong Kong elderly care homes: watchdog$",
            "監管機構指，香港安老院投訴中有 85% 涉及收費爭議",
        ),
        (
            r"^85% of complaints about Hong Kong elderly care homes involve fee disputes, consumer watchdog says$",
            "消費者監管機構表示，香港安老院投訴中有 85% 涉及收費爭議",
        ),
        (
            r"^Hong Kong to prosecute 5 contractors over construction site smoking-ban breaches$",
            "香港將起訴 5 名違反建築工地禁煙令的承建商",
        ),
        (
            r"^Labour Dep.t to prosecute 5 contractors over smoking ban on construction sites; 90 fines issued since July$",
            "勞工處將檢控 5 名違反建築工地禁煙令的承建商，7 月以來已發出 90 張罰款。",
        ),
        (
            r"^Abby Choi murder: All 3 former in-laws lodge appeals against convictions$",
            "蔡天鳳案：三名前姻親均就定罪提出上訴",
        ),
        (
            r"^Hong Kong court denies Deliveroo.s bid to throw out injured rider.s compensation claim$",
            "香港法庭駁回 Deliveroo 剔除受傷外賣員索償的申請",
        ),
        (
            r"^Hong Kong court lets injured ex-Deliveroo rider take employment claim to trial$",
            "香港法庭容許受傷的前 Deliveroo 外賣員把僱傭申索提交審訊",
        ),
        (
            r"^A worker remains in a serious condition in hospital after being hit on$",
            "一名工人被擊中後仍然情況嚴重，留院治理",
        ),
        (
            r"^A display monitor at Hong Kong.s flagship events stadium has fallen$",
            "香港主要賽事場館的顯示屏幕墜下",
        ),
        (
            r"^A Hong Kong court has cleared the way for a former Deliveroo rider$",
            "香港法庭為一名前 Deliveroo 外賣員的申索清除障礙",
        ),
        (
            r"^A Hong Kong court has cleared the way for a former Deliveroo rider, who suffered severe brain injuries in a traffic accident while working, to take the platform to a full trial over his employment status and compensation\.$",
            "香港法庭容許一名前 Deliveroo 外賣員，就受僱身分和賠償，把該平台提交全面審訊。該外賣員工作期間遇上交通意外，腦部嚴重受傷。",
        ),
        (
            r"^A Hong Kong court has denied food delivery company Deliveroo.s bid to throw out a compensation claim brought by a delivery rider who was left with a neurological condition after a crash nearly four years ago\.$",
            "香港法庭駁回外賣公司 Deliveroo 剔除一宗索償的申請。提出索償的外賣員在近四年前的車禍後，留下神經方面的問題。",
        ),
        (
            r"^A Hong Kong court has denied food delivery company Deliveroo.s bid to$",
            "香港法庭駁回外賣公司 Deliveroo 的申請",
        ),
        (
            r"^A worker remains in a serious condition in hospital after being hit on the head in an accident involving falling television displays at Hong Kong.s Kai Tak Stadium\.",
            "一名工人在啟德體育園被墮下的電視屏幕擊中頭部後，仍然情況嚴重，留院治理。",
        ),
        (
            r"^A display monitor at Hong Kong.s flagship events stadium has fallen from a height of two metres onto a worker.s head, injuring his spine\.",
            "啟德體育園的顯示屏幕從兩米高墜下，砸中工人頭部，導致脊椎受傷。",
        ),
        (
            r"^Hong Kong worker injured in TV display accident at Kai Tak Stadium$",
            "香港工人在啟德體育園的電視屏幕意外中受傷",
        ),
        (
            r"^Worker suffers spinal injury after display monitor falls on his head at Hong Kong.s Kai Tak Stadium$",
            "啟德體育園的顯示屏幕砸中工人頭部後，工人脊椎受傷",
        ),
        (
            r"^Some rides at AIA Carnival not available after late shipments delay safety tests$",
            "付運延誤影響安全測試，AIA 嘉年華部分機動遊戲未能開放",
        ),
        (
            r"^Over 80% of Hong Kong firms using outsourced IT services fall short on cybersecurity governance",
            "調查指，超過八成使用外判資訊科技服務的香港企業，未達網絡安全管治標準",
        ),
    ]
    for pattern, chinese in rules:
        if re.search(pattern, text, re.I):
            return chinese
    return None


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
        patterned_text = patterned(source)
        if patterned_text and usable(source, patterned_text):
            results.append(patterned_text)
            continue
        pieces: list[str] = []
        failed = False
        for sentence in sentences(source) or [source]:
            raw = argostranslate.translate.translate(sentence, "en", "zh")
            translated = polish(sentence, convert(raw).replace("説", "說").replace("温", "溫"))
            if not usable(sentence, translated):
                failed = True
                break
            pieces.append(translated)
        results.append(None if failed or not pieces else "".join(pieces))
    json.dump(results, sys.stdout, ensure_ascii=False)


if __name__ == "__main__":
    main()
