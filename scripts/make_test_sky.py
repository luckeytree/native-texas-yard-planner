"""Writes web/test-sky.png: a synthetic upward sky photo (blue sky, white cloud,
dark tree blob on the left = east when the top points north, roof edge bottom right).
Standard library only."""
import math, struct, zlib, pathlib

W, H = 1000, 750
out = pathlib.Path(__file__).resolve().parent.parent / "web" / "test-sky.png"

def px(x, y):
    cx, cy = W / 2, H / 2
    r = math.hypot(x - cx, y - cy) / math.hypot(cx, cy)
    # sky: deeper blue overhead, paler toward the edges
    col = (int(70 + 80 * r), int(130 + 70 * r), int(225 + 20 * r))
    # white cloud, upper right
    if ((x - 720) / 110) ** 2 + ((y - 170) / 55) ** 2 < 1:
        col = (236, 238, 242)
    # tree canopy: lumpy dark blob on the left
    blob = min(((x - 120) / 260) ** 2 + ((y - 360) / 300) ** 2,
               ((x - 300) / 150) ** 2 + ((y - 250) / 130) ** 2,
               ((x - 260) / 140) ** 2 + ((y - 520) / 120) ** 2)
    if blob < 1:
        shade = 0.85 + 0.15 * math.sin(x * 0.11) * math.cos(y * 0.13)
        col = (int(34 * shade), int(70 * shade), int(30 * shade))
    # roof edge along the bottom right
    if y > 640 - (x - 600) * 0.25 and x > 560:
        col = (92, 72, 58)
    return col

rows = []
for y in range(H):
    row = bytearray([0])
    for x in range(W):
        row.extend(px(x, y))
    rows.append(bytes(row))
raw = b"".join(rows)

def chunk(t, d):
    c = struct.pack(">I", len(d)) + t + d
    return c + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)

png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", W, H, 8, 2, 0, 0, 0)) \
    + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
out.write_bytes(png)
print("wrote", out, len(png), "bytes")
