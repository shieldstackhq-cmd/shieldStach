#!/usr/bin/env python3
"""Add `code: <status>` to c.json({ error: ... }, <status>) objects that lack it."""
import glob
import re


def find_matching_brace(s, start):
    depth = 0
    in_str = None
    esc = False
    i = start
    while i < len(s):
        ch = s[i]
        if in_str:
            if esc:
                esc = False
            elif ch == "\\":
                esc = True
            elif ch == in_str:
                in_str = None
        else:
            if ch in ('"', "'", "`"):
                in_str = ch
            elif ch == "{":
                depth += 1
            elif ch == "}":
                depth -= 1
                if depth == 0:
                    return i
        i += 1
    return -1


def process(text):
    out = []
    i = 0
    changed = 0
    needle = "c.json({"
    while True:
        idx = text.find(needle, i)
        if idx == -1:
            out.append(text[i:])
            break
        obj_start = idx + len("c.json(")
        end = find_matching_brace(text, obj_start)
        if end == -1:
            out.append(text[i: idx + len(needle)])
            i = idx + len(needle)
            continue
        obj = text[obj_start: end + 1]
        # status after the closing brace: , 400  (may have extra header arg after)
        rest = text[end + 1: end + 40]
        m = re.match(r"\s*,\s*(\d{3})\b", rest)
        if m and "error:" in obj and "code:" not in obj:
            status = m.group(1)
            inner = obj[1:-1].rstrip()
            if inner.endswith(","):
                new_obj = "{" + inner + " code: " + status + " }"
            else:
                new_obj = "{" + inner + ", code: " + status + " }"
            out.append(text[i:obj_start])
            out.append(new_obj)
            i = end + 1
            changed += 1
            continue
        out.append(text[i: end + 1])
        i = end + 1
    return "".join(out), changed


total = 0
for path in sorted(glob.glob("src/routes/**/*.ts", recursive=True)):
    with open(path) as f:
        src = f.read()
    new, n = process(src)
    if n:
        with open(path, "w") as f:
            f.write(new)
        print(f"{path}: {n} fixed")
        total += n
print(f"TOTAL_FIXED: {total}")
