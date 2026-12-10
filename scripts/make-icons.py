"""Renders the identity PNGs (apple-touch-icon, OG card) from the same stamp mark.

Requires Pillow (build machine only):  pip install pillow
Run:  python3 scripts/make-icons.py
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

PUBLIC = Path(__file__).resolve().parent.parent / 'public'
PUBLIC.mkdir(exist_ok=True)

PAPER = (246, 241, 230)
INK = (21, 32, 25)
STAMP = (198, 64, 42)
MUTED = (95, 102, 92)


def font(size, family='DejaVuSans.ttf'):
    path = Path('/usr/share/fonts/truetype/dejavu') / family
    return ImageFont.truetype(str(path), size) if path.exists() else ImageFont.load_default(size)


def stamp(d, cx, cy, r, width):
    """Imperfect ring with a gap at the top, plus a check inside."""
    d.arc([cx - r, cy - r, cx + r, cy + r], start=-60, end=240, fill=STAMP, width=width)
    d.line(
        [cx - r * 0.45, cy + r * 0.05, cx - r * 0.05, cy + r * 0.45, cx + r * 0.55, cy - r * 0.35],
        fill=INK, width=width, joint='curve',
    )


# apple-touch-icon (180, no transparency, full bleed)
img = Image.new('RGB', (180, 180), PAPER)
d = ImageDraw.Draw(img)
stamp(d, 90, 92, 62, 12)
img.save(PUBLIC / 'apple-touch-icon.png')

# OG card 1200x630
og = Image.new('RGB', (1200, 630), PAPER)
d = ImageDraw.Draw(og)
d.rectangle([40, 40, 1160, 590], outline=INK, width=2)
stamp(d, 1040, 160, 92, 16)
d.text((100, 120), 'Iwe.', font=font(96, 'DejaVuSerif.ttf'), fill=INK)
d.text((100, 250), 'The ajo book that', font=font(56, 'DejaVuSerif.ttf'), fill=INK)
d.text((100, 315), "can't be quietly edited.", font=font(56, 'DejaVuSerif.ttf'), fill=INK)
d.text((100, 430), 'Receipts read. Both sides confirm. The record is sealed.', font=font(26), fill=MUTED)
d.text((100, 520), 'ZURA HACK: BETA EDITION  ·  FINTECH & PAYMENTS', font=font(20, 'DejaVuSansMono.ttf'), fill=MUTED)
og.save(PUBLIC / 'og.png')

print('wrote', PUBLIC / 'apple-touch-icon.png', PUBLIC / 'og.png')
