"""Render receipt-like fixtures with KNOWN values for the extraction spike.

Requires Pillow (build machine only):  pip install pillow
Run:  python3 scripts/make-fixtures.py
Outputs: fixtures/receipts/gtb-20000.png, opay-15000.png, failed-20000.png
Expected values are listed in scripts/README.md
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parent.parent / "fixtures" / "receipts"
OUT.mkdir(parents=True, exist_ok=True)

W, H = 720, 1000
INK = (18, 22, 20)
MUTED = (90, 96, 90)
LINE = (210, 205, 195)


def font(size: int, bold: bool = False):
    candidates = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
    ]
    for c in candidates:
        if Path(c).exists():
            return ImageFont.truetype(c, size)
    return ImageFont.load_default(size)


def receipt(name: str, bank: str, amount: str, sender: str, recipient: str, date: str, ref: str, status: str, status_color):
    img = Image.new("RGB", (W, H), (250, 249, 245))
    d = ImageDraw.Draw(img)
    d.rectangle([24, 24, W - 24, H - 24], outline=LINE, width=2)
    y = 70
    d.text((48, y), bank, font=font(34, True), fill=INK); y += 60
    d.text((48, y), "Transaction Receipt", font=font(22), fill=MUTED); y += 50
    d.line([48, y, W - 48, y], fill=LINE, width=2); y += 40
    d.text((48, y), "AMOUNT", font=font(20), fill=MUTED); y += 30
    d.text((48, y), amount, font=font(52, True), fill=INK); y += 80
    d.line([48, y, W - 48, y], fill=LINE, width=1); y += 32
    rows = [
        ("Status", status),
        ("Sender", sender),
        ("Recipient", recipient),
        ("Date", date),
        ("Reference", ref),
        ("Channel", "Mobile transfer"),
    ]
    for k, v in rows:
        d.text((48, y), k, font=font(20), fill=MUTED)
        d.text((250, y), v, font=font(22, True), fill=status_color if k == "Status" else INK)
        y += 46
    d.line([48, y, W - 48, y], fill=LINE, width=1); y += 32
    d.text((48, y), "Keep this receipt. Iwe demo fixture - not a real transaction.", font=font(17), fill=MUTED)
    img.save(OUT / name)


receipt(
    "gtb-20000.png", "GTBank", "N20,000.00", "TUNDE ADEYEMI", "AMINA BELLO",
    "04 Oct 2026 14:31", "GTB-884120-0410", "Successful", (30, 110, 60),
)
receipt(
    "opay-15000.png", "OPay", "N15,000.00", "AMINA BELLO", "MUSA IBRAHIM",
    "05 Oct 2026 09:08", "OPY-551093-0505", "Successful", (30, 110, 60),
)
receipt(
    "failed-20000.png", "OPay", "N20,000.00", "MUSA IBRAHIM", "TUNDE ADEYEMI",
    "06 Oct 2026 17:44", "OPY-771204-0606", "FAILED", (170, 30, 30),
)
print("wrote", sorted(p.name for p in OUT.glob("*.png")))
