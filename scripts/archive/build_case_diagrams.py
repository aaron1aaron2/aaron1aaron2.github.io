"""Render bilingual case diagrams as standalone, accessible SVGs for GitHub Pages."""
from html import escape
from pathlib import Path
import re
import unicodedata

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "docs/diagrams/cases.txt"
DEST = ROOT / "public/assets/projects/diagrams"
WIDTH = 720
PAPER = "#fffdf8"
INK = "#242b29"
MUTED = "#58615c"
RULE = "#cfd4cc"
ACCENT = "#155b55"
TINT = "#dceae4"
LANE = "#f6f4ee"
FONT = 'Noto Sans TC, Microsoft JhengHei, PingFang TC, Segoe UI, sans-serif'
TITLES = (
    ("核心架構", "Core architecture"),
    ("作業流程", "Workflow"),
    ("演算法與判斷", "Algorithm and decisions"),
    ("關鍵互動時序", "Interaction sequence"),
)
KINDS = ("architecture", "workflow", "decision", "sequence")


def read_sections(source, counts):
    text = source.read_text(encoding="utf-8")
    sections = re.split(r"^\[([a-z0-9-]+)\]$", text, flags=re.M)
    cases = {}
    for name, body in zip(sections[1::2], sections[2::2], strict=True):
        rows = []
        for line in body.strip().splitlines():
            pairs = [tuple(part.strip().split("@")) for part in line.split("|")]
            if any(len(pair) != 2 or not all(pair) for pair in pairs):
                raise ValueError(f"{name}: missing diagram translation")
            rows.append(pairs)
        if [len(row) for row in rows] != counts or name in cases:
            raise ValueError(f"{name}: unexpected diagram data")
        cases[name] = rows
    return cases


def measure(label, size):
    def advance(char):
        if unicodedata.east_asian_width(char) in ("F", "W"):
            return 1.02
        if char in " .,:;!’iltI|":
            return .33
        if char in "MWQ@%":
            return .9
        return .64 if char.isupper() else .58
    return sum(map(advance, label)) * size


def wrap(label, size, width):
    tokens = re.findall(r"[A-Za-z0-9][A-Za-z0-9./–-]*|[^\s]|\s+", label)
    lines = [""]
    for token in tokens:
        if measure(lines[-1] + token, size) > width and lines[-1].strip():
            lines[-1] = lines[-1].rstrip()
            lines.append(token.lstrip())
        else:
            lines[-1] += token
    return [line.strip() for line in lines if line.strip()]


def words(label, x, y, width, size=21, *, align="middle", color=INK, weight=650, max_lines=2):
    while size >= 15:
        lines = wrap(label, size, width)
        if len(lines) <= max_lines and max(measure(line, size) for line in lines) <= width:
            break
        size -= 1
    else:
        raise ValueError(f"Label exceeds its diagram container: {label}")
    line_height = size + 5
    first = y - (len(lines) - 1) * line_height / 2
    spans = "".join(f'<tspan x="{x}" y="{first + i * line_height:g}">{escape(s)}</tspan>' for i, s in enumerate(lines))
    return (f'<text text-anchor="{align}" dominant-baseline="central" fill="{color}" '
            f'font-size="{size}" font-weight="{weight}">{spans}</text>')


def rect(x, y, width, height, fill, stroke="none", rx=6):
    return f'<rect x="{x}" y="{y}" width="{width}" height="{height}" rx="{rx}" fill="{fill}" stroke="{stroke}"/>'


def box(label, x, y, width, height, focus=False):
    return (rect(x, y, width, height, TINT if focus else PAPER, ACCENT if focus else RULE)
            + words(label, x + width / 2, y + height / 2, width - 28, color=ACCENT if focus else INK))


def arrow(points, *, focus=False, reply=False):
    color = ACCENT if focus else MUTED
    dash = ' stroke-dasharray="5 4"' if reply else ""
    marker = "accent" if focus else "arrow"
    if len(points) == 2:
        (x1, y1), (x2, y2) = points
        return (f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{color}" '
                f'stroke-width="1.6" marker-end="url(#{marker})"{dash}/>')
    path = f"M{points[0][0]} {points[0][1]}"
    for previous, corner, following in zip(points, points[1:], points[2:]):
        def approach(neighbor):
            distance = abs(neighbor[0] - corner[0]) + abs(neighbor[1] - corner[1])
            return tuple(coordinate + (other - coordinate) * 8 // distance for coordinate, other in zip(corner, neighbor))
        before, after = approach(previous), approach(following)
        path += f" L{before[0]} {before[1]} Q{corner[0]} {corner[1]} {after[0]} {after[1]}"
    x, y = points[-1]
    return f'<path d="{path} L{x} {y}" fill="none" stroke="{color}" stroke-width="1.6" marker-end="url(#{marker})"{dash}/>'


def architecture(labels, en):
    regions = ("Inputs", "System", "Outputs") if en else ("輸入", "核心", "產出")
    background = rect(244, 60, 232, 224, LANE, RULE)
    for name, x in zip(regions, (120, 360, 600)):
        background += words(name, x, 38, 180, 15, color=MUTED)
    edges = "".join((
        arrow([(216, 116), (232, 116), (232, 144), (264, 144)]),
        arrow([(216, 228), (232, 228), (232, 200), (264, 200)]),
        arrow([(456, 144), (488, 144), (488, 116), (504, 116)], focus=True),
        arrow([(456, 200), (488, 200), (488, 228), (504, 228)]),
    ))
    nodes = "".join((
        box(labels[0], 24, 76, 192, 80), box(labels[1], 24, 188, 192, 80),
        box(labels[2], 264, 120, 192, 104, True),
        box(labels[3], 504, 76, 192, 80), box(labels[4], 504, 188, 192, 80),
    ))
    return 304, background + edges + nodes


def flagship(labels, en):
    headings = ("Sources", "Processing", "Records") if en else ("資料與操作", "系統處理", "可查紀錄")
    headers = "".join(words(name, x, 36, 180, 15, color=MUTED)
                      for name, x in zip(headings, (108, 352, 612)))
    edges = "".join((
        arrow([(196, 104), (244, 104)]),
        arrow([(196, 236), (244, 236)]),
        arrow([(352, 144), (352, 196)], focus=True),
        arrow([(460, 104), (528, 104)]),
        arrow([(460, 236), (528, 236)]),
        arrow([(352, 276), (352, 320)], focus=True),
        arrow([(612, 276), (612, 304), (436, 304), (436, 320)]),
    ))
    boxes = "".join(
        box(label, x, y, width, height, i in (3, 6))
        for i, (label, (x, y, width, height)) in enumerate(zip(labels, (
            (20, 64, 176, 80), (20, 196, 176, 80), (244, 64, 216, 80), (244, 196, 216, 80),
            (528, 64, 168, 80), (528, 196, 168, 80), (216, 320, 288, 64),
        )))
    )
    return 408, rect(224, 56, 256, 232, LANE, RULE) + headers + edges + boxes


def parallel_method(labels, _en):
    source, left, right, output = labels
    edges = "".join((
        arrow([(288, 84), (288, 112), (172, 112), (172, 144)]),
        arrow([(432, 84), (432, 112), (548, 112), (548, 144)]),
        arrow([(172, 216), (172, 248), (288, 248), (288, 276)]),
        arrow([(548, 216), (548, 248), (432, 248), (432, 276)]),
    ))
    return 364, edges + "".join((
        box(source, 192, 20, 336, 64),
        box(left, 32, 144, 280, 72),
        box(right, 408, 144, 280, 72),
        box(output, 192, 276, 336, 64, True),
    ))


def workflow(labels, _en):
    owners, steps = labels[:2], labels[2:]
    background = rect(24, 20, 328, 408, LANE) + rect(368, 20, 328, 408, LANE)
    for x, name in zip((188, 532), owners):
        background += words(name, x, 45, 296, 17, color=MUTED)
    edges = "".join((
        arrow([(188, 124), (188, 144), (532, 144), (532, 160)], focus=True),
        arrow([(532, 216), (532, 252)]),
        arrow([(532, 308), (532, 328), (188, 328), (188, 344)]),
    ))
    return 448, background + edges + "".join(
        box(label, x, y, 288, 56, index == 2)
        for index, (label, x, y) in enumerate(zip(steps, (44, 388, 388, 44), (68, 160, 252, 344)))
    )


def decision(labels, en):
    subject, question, yes, no = labels
    edges = "".join((
        arrow([(200, 88), (200, 116)]),
        arrow([(364, 180), (460, 180)], focus=True),
        arrow([(200, 244), (200, 300)]),
    ))
    guard = (f'<path d="M200 116 L364 180 L200 244 L36 180 Z" fill="{TINT}" stroke="{ACCENT}"/>'
             + words(question, 200, 180, 204, 20, color=ACCENT))
    legends = (words("Yes" if en else "是", 412, 163, 52, 15, color=ACCENT)
               + words("No" if en else "否", 217, 272, 50, 15, align="start", color=MUTED))
    nodes = (box(subject, 36, 24, 328, 64) + box(yes, 460, 144, 236, 72)
             + box(no, 36, 300, 328, 64))
    return 388, edges + guard + legends + nodes


def sequence(labels, _en):
    actors, messages = labels[:3], labels[3:]
    xs = (128, 360, 592)
    life = "".join(f'<line x1="{x}" y1="80" x2="{x}" y2="368" stroke="{RULE}" stroke-dasharray="4 5"/>' for x in xs)
    actions = ""
    for order, (message, (source, target)) in enumerate(zip(messages, ((0, 1), (1, 2), (2, 1), (1, 0)))):
        x1, x2 = xs[source], xs[target]
        y = 136 + order * 68
        actions += arrow([(x1, y), (x2, y)], focus=order == 1, reply=order >= 2)
        actions += words(message, (x1 + x2) / 2, y - 23, 210, 18, color=ACCENT if order == 1 else INK)
    heads = "".join(box(label, x - 104, 20, 208, 60) for label, x in zip(actors, xs))
    return 388, life + actions + heads


def describe(kind, labels, en):
    if kind == "architecture":
        a, b, center, c, d = labels
        return f"{a}、{b} → {center} → {c}、{d}" if not en else f"{a} and {b} → {center} → {c} and {d}"
    if kind == "workflow":
        return " → ".join(f"{labels[owner]} — {step}" for owner, step in zip((0, 1, 1, 0), labels[2:]))
    if kind == "decision":
        a, guard, yes, no = labels
        return f"{a} → {guard} {'Yes' if en else '是'}：{yes}。{'No' if en else '否'}：{no}。"
    actors, messages = labels[:3], labels[3:]
    return " / ".join(f"{actors[a]} → {actors[b]} — {label}" for (a, b), label in zip(((0, 1), (1, 2), (2, 1), (1, 0)), messages))


def make_diagram(slug, kind, title, labels, language, variant=None):
    en = language == "en"
    render = {"architecture": architecture, "workflow": workflow, "decision": decision, "sequence": sequence}[kind]
    height, content = (variant or render)(labels, en)
    stem = f"{slug}-{kind}-{language}"
    if variant is flagship:
        desc = " / ".join(f"{labels[a]} → {labels[b]}" for a, b in ((0, 2), (1, 3), (2, 3), (2, 4), (3, 5), (3, 6), (5, 6)))
    elif variant is parallel_method:
        desc = " / ".join(" → ".join((labels[0], step, labels[3])) for step in labels[1:3])
    else:
        desc = describe(kind, labels, en)
    root = (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{WIDTH}" height="{height}" '
        f'viewBox="0 0 {WIDTH} {height}" role="img" xml:lang="{language}" '
        f'aria-labelledby="{stem}-title {stem}-desc">\n'
        f'<title id="{stem}-title">{escape(title)}</title>\n'
        f'<desc id="{stem}-desc">{escape(desc)}</desc>\n'
        '<defs>'
        f'<marker id="arrow" markerWidth="8" markerHeight="8" refX="8" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 Z" fill="{MUTED}"/></marker>'
        f'<marker id="accent" markerWidth="8" markerHeight="8" refX="8" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 Z" fill="{ACCENT}"/></marker>'
        '</defs>\n'
        f'{rect(0, 0, WIDTH, height, PAPER, rx=0)}\n'
        f'<g font-family="{FONT}">{content}</g>\n</svg>\n'
    )
    return stem, height, desc, root


def generate():
    DEST.mkdir(exist_ok=True)
    records = {}
    flags = read_sections(SOURCE.with_name("flagships.txt"), [7])
    methods = read_sections(SOURCE.with_name("methods.txt"), [4])
    for slug, rows in read_sections(SOURCE, [5, 6, 4, 7]).items():
        for i, language in enumerate(("zh-Hant", "en")):
            diagrams = []
            for kind, title, row in zip(KINDS, TITLES, rows):
                variant = None
                if kind == "architecture" and slug in flags:
                    row, variant = flags[slug][0], flagship
                elif kind == "decision" and slug in methods:
                    row, variant = methods[slug][0], parallel_method
                labels = [pair[i] for pair in row]
                stem, height, desc, markup = make_diagram(slug, kind, title[i], labels, language, variant)
                file = DEST / f"{stem}.svg"
                file.write_text(markup, encoding="utf-8")
                diagrams.append((kind, title[i], height, desc, file.relative_to(ROOT / "public").as_posix()))
            records[slug, language] = diagrams
    return records


if __name__ == "__main__":
    print(f"Generated {sum(map(len, generate().values()))} diagrams.")
