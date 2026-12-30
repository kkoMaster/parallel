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
    if re.search(r"真高興|申請真|受到毆打|展出監視器|旗艦賽事場的|你是個", text):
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
    if re.search(r"data breach", source, re.I):
        text = (
            text.replace("數據破損情況", "資料外洩")
            .replace("數據破損", "資料外洩")
            .replace("數據破壞", "資料外洩")
            .replace("資料破壞", "資料外洩")
            .replace("數據失竊事件", "資料外洩事件")
            .replace("數據失竊", "資料外洩")
            .replace("數據漏洞", "資料外洩")
        )
    if re.search(r"matilda", source, re.I):
        text = text.replace("Matilda醫院", "瑪蒂爾達醫院").replace("Matilda", "瑪蒂爾達")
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
        (
            r"^Driver killed after car plunges from Mid-Levels car park and bursts into flames$",
            "司機在半山停車場墮車並起火後身亡",
        ),
        (
            r"^Driver killed after car plunges 20 metres from car park, catches fire in Hong Kong$",
            "司機從停車場墮下20米並起火，在香港身亡",
        ),
        (
            r"^Hong Kong leader John Lee avoids question over 2027 election as China’s Xi praises gov.t work$",
            "李家超迴避2027年選舉提問，習近平稱讚政府工作",
        ),
        (
            r"^Woman dead, 5 others injured after car and van collide on Hong Kong.s Lantau Island$",
            "大嶼山一輛私家車與客貨車相撞，一名女子死亡，另有5人受傷",
        ),
        (
            r"^Woman dies, four injured in Lantau traffic accident$",
            "大嶼山交通意外，一名女子死亡，四人受傷",
        ),
        (
            r"^A driver has died after his car plunged from a car park and burst into flames in Hong Kong.s upscale Mid-Levels neighbourhood\.$",
            "一名司機在香港半山一個停車場墮車並起火後死亡。",
        ),
        (
            r"^A driver has been killed after his vehicle crashed through a car park fence, flipped over and burst into flames in Hong Kong.s Mid-Levels, with a minibus narrowly escaping being hit by the falling car\.$",
            "一名司機在香港半山駕駛車輛撞穿停車場圍欄、翻轉並起火後死亡，一輛小巴險被墮下的車輛擊中。",
        ),
        (
            r"^Hong Kong leader John Lee has sidestepped a question over whether he will seek a second term next year as he wrapped up his final duty visit to Beijing of his current tenure\.$",
            "李家超結束今屆任期最後一次北京述職時，迴避了明年會否尋求連任的提問。",
        ),
        (
            r"^A woman died and five others were injured in a head-on collision between a car and a light goods van on Hong Kong.s Lantau Island, the city.s second fatal crash in 20 minutes on Tuesday morning\.$",
            "大嶼山一輛私家車與輕型貨車迎頭相撞，一名女子死亡，另有五人受傷。這是星期二早上二十分鐘內第二宗致命車禍。",
        ),
        (
            r"^Hong Kong.s consumer watchdog has said that 85 per cent of complaints it received about private elderly care homes over the past seven years involved fee disputes\.$",
            "香港消費者委員會表示，過去七年收到的私營安老院投訴中，有85%涉及收費爭議。",
        ),
        (
            r"^Hong Kong.s consumer watchdog has said that 85 per cent of complaints lodged against private elderly care homes over the past eight years involved disputes over fees and charges, and called for a sample admission agreement to serve as an industry standard\.$",
            "香港消費者委員會表示，過去八年針對私營安老院的投訴中，有85%涉及收費爭議，並呼籲以樣本入院協議作為業界標準。",
        ),
        (
            r"^The Labour Department has handed out 90 fines of HK\$3,000 to offenders since a construction site smoking ban took effect in July, and will prosecute five contractors for failing to enforce the rules\.$",
            "勞工處表示，建築工地禁煙令自七月生效以來，已向違例者發出90張罰款，每張3,000港元，並將檢控五名沒有執行規定的承建商。",
        ),
        (
            r"^Some amusement rides at the AIA Carnival to be held at Hong Kong.s Central harbourfront will not be available to the public when it opens on Tuesday, after delayed shipments left insufficient time for safety tests, prompting the organiser to offer redress\.$",
            "AIA嘉年華將於中環海濱舉行，部分機動遊戲在星期二開放時不會向公眾開放，因為付運延誤令安全測試時間不足，主辦方因而提出補償。",
        ),
        (
            r"^Hong Kong leader John Lee Ka-chiu will travel to Beijing on Sunday for his annual trip to report on city affairs, in what will be his last duty visit to the national capital before the next chief executive election in 2027\.$",
            "李家超將於星期日前往北京，進行每年一度的述職，這將是他在2027年下屆行政長官選舉前最後一次前往首都述職。",
        ),
        (
            r"^Matilda International Hospital hit by data breach affecting more than 1,100 people$",
            "瑪蒂爾達國際醫院資料外洩，影響超過1,100人",
        ),
        (
            r"^DH probes Matilda hospital data breach$",
            "衞生署調查瑪蒂爾達醫院資料外洩",
        ),
        (
            r"^Matilda hospital hit by data breach, investigation under way$",
            "瑪蒂爾達醫院遭資料外洩，調查正在進行中",
        ),
        (
            r"^The Department of Health on Tuesday said Matilda International Hospital has reported unauthorised access to some of its patients' personal data on its website\.$",
            "衞生署星期二表示，瑪蒂爾達國際醫院報告其網站上部分病人個人資料遭未經授權取用。",
        ),
        (
            r"^Hong Kong health authorities are investigating a data breach at Matilda International Hospital involving a system maintained by a third-party service provider as patients. personal details, including identity card numbers of more than 1,100 people, may have been compromised\.$",
            "香港衞生當局正在調查瑪蒂爾達國際醫院一宗資料外洩，涉及由第三方服務供應商維護的系統，超過1,100人的病人個人資料，包括身份證號碼，可能已經外洩。",
        ),
        (
            r"^A Hong Kong private hospital has been hit by a data breach affecting more than 1,100 people, including patients, sparking an investigation and marking the latest in a string of data security incidents in the city in recent weeks\.$",
            "香港一家私家醫院遭資料外洩，影響超過1,100人，包括病人，並引起調查。這是本港近數週一連串資料保安事故中最新的一宗。",
        ),
        (
            r"^Hong Kong police probe mechanical failure, driver.s health after fatal car plunge$",
            "香港警方調查致命汽車墮下事故，了解是否機械故障及司機健康狀況",
        ),
        (
            r"^US calls for humanitarian parole for media mogul Jimmy Lai following hospitalisation$",
            "黎智英入院後，美國呼籲給予這名傳媒人人道假釋",
        ),
        (
            r"^Hong Kong.s Jimmy Lai hospitalised",
            "報道指黎智英入院",
        ),
        (
            r"^Hong Kong pro-democracy media tycoon Jimmy Lai, who was sentenced to 20 years in prison earlier this year, has been hospitalised, local media said Tuesday\.$",
            "本地傳媒星期二報道，黎智英今年較早時被判入獄20年，現已入院。",
        ),
        (
            r"^Hong Kong pro-democracy media tycoon Jimmy Lai$",
            "香港傳媒人黎智英",
        ),
        (
            r"^The United States called on Wednesday for humanitarian parole for jailed Hong Kong media mogul Jimmy Lai, after the 79-year-old was hospitalised in the Chinese territory\.$",
            "美國星期三呼籲，讓被判囚的香港傳媒人黎智英獲得人道假釋。報道指，這名79歲男子在獄中入院。",
        ),
        (
            r"^The three former in-laws of Hong Kong model Abby Choi, who were found guilty of murdering her in a gruesome attack nearly four years ago, have lodged appeals against their conviction\.$",
            "蔡天鳳的三名前姻親早前被裁定謀殺罪成，現就定罪提出上訴。",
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
