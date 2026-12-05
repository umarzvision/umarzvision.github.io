#!/usr/bin/env python3
"""uMarz icon factory — единая система иконок программ uMarz.

Правило системы: скруглённый оранжевый квадрат, по центру — крупная заглавная буква программы
(Inter Black), слева внизу — жёлтая «монетка» с коричневой «u», которая касается буквы.
Пары с одинаковой буквой различаются маленькой второй буквой (Rb, Rz), как в таблице Менделеева.

Выход (папка brand/):
  <id>/<id>-master.svg     — редактируемый исходник (живой текст, слои: background / letter / u-badge)
  <id>/<id>.svg            — то же, буквы переведены в кривые (для сайтов и программ)
  <id>/<id>-maskable.svg   — во весь квадрат, для PWA (maskable) и iOS
  <id>/png/…               — PNG нужных размеров
  <id>/<id>.ico, <id>.icns — для Windows и macOS
"""
import io, json, math, os, subprocess, sys
import numpy as np
from PIL import Image
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

FONT_FILE = "/usr/share/fonts/opentype/inter/Inter-Black.otf"
O, Y, D, W = "#F24E0C", "#FFB800", "#561600", "#FFFFFF"   # оранжевый, жёлтый, коричневый, белый
CX, CY, R_COIN, R_RING = 244, 800, 112, 134                # монетка с «u»
BASE_FS, BASELINE = 720, 770                                # кегль и базовая линия главной буквы
SMALL = 0.34                                                # маленькая вторая буква (Rb, Rz)

APPS = [
    # id,        имя,       буквы,   описание
    ("umarz",   "uMarz",   "M",  "",  "платформа студии: сайт и профиль GitHub"),
    ("ugard",   "uGard",   "G",  "",  "восстановление кадров при низком FPS"),
    ("ubur",    "uBur",    "B",  "",  "автомонтаж подкастов и рилс"),
    ("ukilk",   "uKilk",   "K",  "",  "умная раскладка"),
    ("urub",    "uRub",    "R",  "b", "чистка полос и мерцания LED-экранов"),
    ("uvoz",    "uVoz",    "V",  "",  "простая работа с аудио"),
    ("uzer",    "uZer",    "Z",  "",  "генератор субтитров"),
    ("uruz",    "uRuz",    "R",  "z", "план работы"),
    ("ushumor", "uShumor", "S",  "",  "личный учёт расходов"),
]

font = TTFont(FONT_FILE)
gs = font.getGlyphSet()
cmap = font.getBestCmap()
UPM = font["head"].unitsPerEm
hmtx = font["hmtx"]


def glyph(ch):
    return cmap[ord(ch)]


def gbounds(ch):
    bp = BoundsPen(gs)
    gs[glyph(ch)].draw(bp)
    return bp.bounds  # xMin, yMin, xMax, yMax (font units, y up)


def gpath(ch, x, y, fs):
    """SVG path of a glyph whose origin is at (x, y) (y = baseline), font size fs."""
    s = fs / UPM
    sp = SVGPathPen(gs, ntos=lambda v: ("%.2f" % v).rstrip("0").rstrip("."))
    tp = TransformPen(sp, (s, 0, 0, -s, x, y))
    gs[glyph(ch)].draw(tp)
    return sp.getCommands()


def layout(cap, small, fs):
    """Позиции глифов (x0 каждой буквы) при x=0 и общий bbox в пикселях (y вниз от базовой линии 0)."""
    s = fs / UPM
    items = [(cap, 0.0, fs)]
    if small:
        fs2 = round(fs * SMALL)
        adv = hmtx[glyph(cap)][0] * s
        items.append((small, adv - 10 + 8, fs2))
    xs0, xs1, ys0, ys1 = [], [], [], []
    for ch, x, f in items:
        b = gbounds(ch); k = f / UPM
        xs0.append(x + b[0] * k); xs1.append(x + b[2] * k)
        ys0.append(-b[3] * k); ys1.append(-b[1] * k)
    return items, (min(xs0), max(xs1), min(ys0), max(ys1))


# ширина «B» — эталон: широкие буквы не шире 1.3 × B
_, (bx0, bx1, _, _) = layout("B", "", BASE_FS)
WB = bx1 - bx0


def place(app):
    _id, name, cap, small, _d = app
    fs = 820 if cap == "S" else BASE_FS
    items, (x0, x1, y0, y1) = layout(cap, small, fs)
    if (x1 - x0) > 1.3 * WB:                           # слишком широкая буква (или пара) — чуть меньше
        fs = round(fs * 1.3 * WB / (x1 - x0))
        items, (x0, x1, y0, y1) = layout(cap, small, fs)
    dx = 512 - (x0 + x1) / 2
    if cap == "S":
        dy = 512 - (y0 + y1) / 2                        # S — по центру по высоте
    else:
        cap_b = gbounds(cap); dy = BASELINE + cap_b[1] * fs / UPM   # низ буквы на одной линии у всех
    glyphs = [(ch, x + dx, dy, f) for ch, x, f in items]
    if cap == "S":                                      # S чуть заходит под кружок с «u»
        while min_dist(glyphs) > R_RING - 14:
            glyphs = [(ch, x - 4, y, f) for ch, x, y, f in glyphs]
    return glyphs


def letters_svg(glyphs, fill):
    return "".join(f'<path d="{gpath(ch, x, y, f)}" fill="{fill}"/>' for ch, x, y, f in glyphs)


def letters_text(glyphs, fill):
    out = []
    for ch, x, y, f in glyphs:
        out.append(f'<text x="{x:.1f}" y="{y:.1f}" font-family="Inter, \'SF Pro Display\', Arial, sans-serif" '
                   f'font-size="{f}" font-weight="900" fill="{fill}">{ch}</text>')
    return "".join(out)


def badge(ring, coin, u, cx=CX, cy=CY):
    return (f'<g id="u-badge"><circle cx="{cx}" cy="{cy}" r="{R_RING}" fill="{ring}"/>'
            f'<circle cx="{cx}" cy="{cy}" r="{R_COIN}" fill="{coin}"/>'
            f'<path id="u" d="M{cx-40} {cy-100} V{cy+8} A40 40 0 0 0 {cx+40} {cy+8} V{cy-45} M{cx+40} {cy-45} V{cy+52}" '
            f'fill="none" stroke="{u}" stroke-width="34"/></g>')


def svg_doc(body, title):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">'
            f'<title>{title}</title>{body}</svg>\n')


def compose(glyphs, title, outlined=True, full_bleed=False, palette=None):
    bg, fg, ring, coin, u = palette or (O, W, O, Y, D)
    letters = letters_svg(glyphs, fg) if outlined else letters_text(glyphs, fg)
    content = f'<g id="letter">{letters}</g>{badge(ring if not full_bleed else bg, coin, u)}'
    if full_bleed:
        # во весь квадрат; содержимое уменьшено в «безопасную зону» маски (круг 80 %)
        k = 0.74
        t = f'translate({512 - 512 * k:.1f} {512 - 512 * k:.1f}) scale({k})'
        return svg_doc(f'<g id="background"><rect width="1024" height="1024" fill="{bg}"/></g>'
                       f'<g transform="{t}">{content}</g>', title)
    return svg_doc(f'<g id="background"><rect x="32" y="32" width="960" height="960" rx="228" fill="{bg}"/></g>{content}', title)


def render(svg_text, size):
    p = subprocess.run(["rsvg-convert", "-w", str(size), "-h", str(size)], input=svg_text.encode(),
                       capture_output=True, check=True)
    return Image.open(io.BytesIO(p.stdout)).convert("RGBA")


def min_dist(glyphs):
    svg = svg_doc(f'<rect width="1024" height="1024" fill="#000"/>' + letters_svg(glyphs, "#fff"), "m")
    a = np.array(render(svg, 1024).convert("L"))
    ys, xs = np.where(a > 128)
    return float(np.sqrt((xs - CX) ** 2 + (ys - CY) ** 2).min())


def full_bleed_ios(glyphs, title):
    """Для apple-touch-icon: плитка на весь квадрат (iOS сам скругляет углы), без прозрачности."""
    k = 1024 / 960
    t = f'translate({512 - 512 * k:.2f} {512 - 512 * k:.2f}) scale({k:.5f})'
    content = f'<g id="letter">{letters_svg(glyphs, W)}</g>{badge(O, Y, D)}'
    return svg_doc(f'<rect width="1024" height="1024" fill="{O}"/><g transform="{t}">{content}</g>', title)


def mac_icon(svg_text):
    """macOS: тело иконки 824 из 1024 (сетка Apple), без тени."""
    im = render(svg_text, 1024)                         # плитка 960 с полями 32
    body = im.crop((32, 32, 992, 992)).resize((824, 824), Image.LANCZOS)
    out = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    out.paste(body, (100, 100), body)
    return out


def main(out_root):
    os.makedirs(out_root, exist_ok=True)
    index = []
    for app in APPS:
        _id, name, cap, small, desc = app
        g = place(app)
        d = os.path.join(out_root, _id); png = os.path.join(d, "png")
        os.makedirs(png, exist_ok=True)
        title = f"{name} — {desc}"
        master = compose(g, title, outlined=False)
        icon = compose(g, title)
        mask = compose(g, title, full_bleed=True)
        ios = full_bleed_ios(g, title)
        open(f"{d}/{_id}-master.svg", "w").write(master)
        open(f"{d}/{_id}.svg", "w").write(icon)
        open(f"{d}/{_id}-maskable.svg", "w").write(mask)
        for s in (16, 32, 48, 64, 128, 192, 256, 512, 1024):
            render(icon, s).save(f"{png}/{_id}-{s}.png")
        for s in (192, 512):
            render(mask, s).convert("RGB").save(f"{png}/{_id}-maskable-{s}.png")
        render(ios, 180).convert("RGB").save(f"{png}/{_id}-apple-touch-180.png")
        # Windows .ico (16…256)
        big = render(icon, 256)
        big.save(f"{d}/{_id}.ico", sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
        # macOS .icns
        mac = mac_icon(icon)
        mac.save(f"{png}/{_id}-mac-1024.png")
        mac.save(f"{d}/{_id}.icns")
        # favicon.ico (16/32/48)
        render(icon, 48).save(f"{d}/{_id}-favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
        index.append({"id": _id, "name": name, "letters": cap + small, "desc": desc})
        print("ok", _id, [(ch, round(x), round(y), f) for ch, x, y, f in g])
    json.dump(index, open(os.path.join(out_root, "apps.json"), "w"), ensure_ascii=False, indent=1)

    # Трей uKilk: обычный / вспышка (переключил раскладку) / пауза
    g = place(APPS[3])
    tray = {
        "tray": (O, W, O, Y, D),
        "tray-flash": (Y, D, Y, O, W),
        "tray-paused": ("#3A3A44", "#9A9AA6", "#3A3A44", "#595965", "#3A3A44"),
    }
    tdir = os.path.join(out_root, "ukilk", "tray"); os.makedirs(tdir, exist_ok=True)
    for n, pal in tray.items():
        render(compose(g, "uKilk", palette=pal), 64).save(f"{tdir}/{n}.png")
        open(f"{tdir}/{n}.svg", "w").write(compose(g, "uKilk", palette=pal))


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "brand")
