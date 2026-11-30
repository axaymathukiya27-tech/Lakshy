"""
Lakshya 3.0 runtime asset optimiser (Pillow + numpy, no Blender needed).

Reads the source-quality assets already in client/public/assets (left untouched) and writes
device-tiered runtime copies to client/public/assets/l3/:
  tex/hi/*.jpg   1024px PBR maps (desktop / capable devices)
  tex/lo/*.jpg   512px PBR maps (phones / low tier)
  env/cape_hill_512.hdr|_256.hdr 512x256 / 256x128 Radiance HDR for PMREM lighting (from cape_hill_1k.hdr)
  env/backdrop_hi.jpg|_lo.jpg    2048 / 1024 sky-dome backdrop (from cape_hill_backdrop.jpg)
  models/*.glb                   cliff + fern GLBs with right-sized embedded textures

Run from client/:  python scripts/assets/optimize_l3_assets.py
Re-running overwrites only files under public/assets/l3/.
"""
import io
import json
import struct
from pathlib import Path

import numpy as np
from PIL import Image

CLIENT = Path(__file__).resolve().parents[2]
SRC = CLIENT / "public" / "assets"
OUT = SRC / "l3"
RAW = CLIENT / "assets_src" / "raw"


def save_jpg(img, path, size, quality):
    path.parent.mkdir(parents=True, exist_ok=True)
    im = img.convert("RGB")
    if im.width != size:
        im = im.resize((size, round(im.height * size / im.width)), Image.LANCZOS)
    im.save(path, "JPEG", quality=quality, optimize=True, progressive=True)
    return path.stat().st_size


# ---- PBR textures -----------------------------------------------------------------------------
PBR = [
    # (source path, output name, hi size, lo size, quality)
    ("textures/concrete/Concrete034_1K-JPG_Color.jpg", "concrete_color", 1024, 512, 80),
    ("textures/concrete/Concrete034_1K-JPG_NormalGL.jpg", "concrete_normal", 1024, 512, 82),
    ("textures/concrete/Concrete034_1K-JPG_Roughness.jpg", "concrete_rough", 512, 256, 78),
    ("textures/stone/Travertine001_1K-JPG_Color.jpg", "travertine_color", 1024, 512, 80),
    ("textures/stone/Travertine001_1K-JPG_NormalGL.jpg", "travertine_normal", 1024, 512, 82),
    ("textures/stone/Travertine001_1K-JPG_Roughness.jpg", "travertine_rough", 512, 256, 78),
    ("textures/marble/marble_01_diffuse_1k.jpg", "marble_color", 1024, 512, 82),
    ("textures/marble/marble_01_nor_gl_1k.jpg", "marble_normal", 512, 256, 82),
    ("textures/marble/marble_01_rough_1k.jpg", "marble_rough", 512, 256, 78),
    ("textures/metal/Metal049A_1K-JPG_NormalGL.jpg", "titanium_normal", 512, 256, 82),
    ("textures/metal/Metal049A_1K-JPG_Roughness.jpg", "titanium_rough", 512, 256, 78),
    ("textures/metal/Metal008_1K-JPG_NormalGL.jpg", "bronze_normal", 512, 256, 82),
    ("textures/metal/Metal008_1K-JPG_Roughness.jpg", "bronze_rough", 512, 256, 78),
    ("textures/water/waternormals.jpg", "waternormals", 512, 512, 86),
    # Below (Checkpoint B): loaded lazily, never on the Above startup path.
    ("textures/submerged/stone_wall_diffuse_1k.jpg", "seastone_color", 1024, 512, 80),
    ("textures/submerged/stone_wall_nor_gl_1k.jpg", "seastone_normal", 1024, 512, 82),
    ("textures/submerged/stone_wall_rough_1k.jpg", "seastone_rough", 512, 256, 78),
]


def build_limestone(report):
    """V1: neutral limestone from the travertine scan: desaturated, low-contrast, warm white."""
    img = Image.open(SRC / "textures/stone/Travertine001_1K-JPG_Color.jpg").convert("L")
    a = np.asarray(img, dtype=np.float32) / 255.0
    a = 0.78 + (a - a.mean()) * 0.62
    rgb = np.clip(np.stack([a * 0.94, a * 0.91, a * 0.86], axis=-1) * 255, 0, 255).astype(np.uint8)
    lime = Image.fromarray(rgb)
    for tier, size in (("hi", 1024), ("lo", 512)):
        report[f"tex/{tier}/limestone_color.jpg"] = save_jpg(lime, OUT / "tex" / tier / "limestone_color.jpg", size, 82)


def build_rock(report):
    """V1: scanned coastal-cliff rock (Poly Haven, CC0) for triplanar terrain."""
    base = RAW / "coastal_cliff_01" / "textures"
    for name, src, q in (("rock_color", "coastal_cliff_01_diff_1k.jpg", 80), ("rock_normal", "coastal_cliff_01_nor_gl_1k.jpg", 82)):
        img = Image.open(base / src)
        for tier, size in (("hi", 1024), ("lo", 512)):
            report[f"tex/{tier}/{name}.jpg"] = save_jpg(img, OUT / "tex" / tier / f"{name}.jpg", size, q)


def build_textures(report):
    for src, name, hi, lo, q in PBR:
        img = Image.open(SRC / src)
        for tier, size in (("hi", hi), ("lo", lo)):
            n = save_jpg(img, OUT / "tex" / tier / f"{name}.jpg", size, q)
            report[f"tex/{tier}/{name}.jpg"] = n


# ---- Backdrop ---------------------------------------------------------------------------------
def build_backdrop(report):
    img = Image.open(SRC / "hdri" / "cape_hill_backdrop.jpg")
    report["env/backdrop_hi.jpg"] = save_jpg(img, OUT / "env" / "backdrop_hi.jpg", 2048, 80)
    report["env/backdrop_lo.jpg"] = save_jpg(img, OUT / "env" / "backdrop_lo.jpg", 1024, 78)


# ---- Radiance HDR downscale -------------------------------------------------------------------
def read_hdr(path):
    data = path.read_bytes()
    pos = 0
    while True:  # header lines until blank line
        end = data.index(b"\n", pos)
        line = data[pos:end]
        pos = end + 1
        if line.strip() == b"":
            break
    end = data.index(b"\n", pos)
    dims = data[pos:end].split()
    pos = end + 1
    assert dims[0] == b"-Y" and dims[2] == b"+X", dims
    h, w = int(dims[1]), int(dims[3])
    out = np.zeros((h, w, 4), dtype=np.uint8)
    for y in range(h):
        if data[pos] == 2 and data[pos + 1] == 2 and (data[pos + 2] << 8 | data[pos + 3]) == w:
            pos += 4
            for c in range(4):
                x = 0
                while x < w:
                    count = data[pos]
                    pos += 1
                    if count > 128:
                        count -= 128
                        out[y, x:x + count, c] = data[pos]
                        pos += 1
                    else:
                        out[y, x:x + count, c] = np.frombuffer(data, np.uint8, count, pos)
                        pos += count
                    x += count
        else:  # flat scanline
            out[y] = np.frombuffer(data, np.uint8, w * 4, pos).reshape(w, 4)
            pos += w * 4
    e = out[..., 3].astype(np.float32)
    scale = np.where(out[..., 3] > 0, np.ldexp(1.0, (e - 136).astype(np.int32)), 0.0)
    return out[..., :3].astype(np.float32) * scale[..., None]


def write_hdr(path, rgb):
    h, w, _ = rgb.shape
    m = rgb.max(axis=2)
    mant, ex = np.frexp(m)
    valid = m > 1e-32
    sc = np.where(valid, mant * 256.0 / np.where(valid, m, 1), 0)
    rgbe = np.zeros((h, w, 4), dtype=np.uint8)
    rgbe[..., :3] = np.clip(rgb * sc[..., None], 0, 255).astype(np.uint8)
    rgbe[..., 3] = np.where(valid, ex + 128, 0).astype(np.uint8)
    header = f"#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y {h} +X {w}\n".encode()
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(header + rgbe.tobytes())  # flat scanlines (RGBELoader supports both)


def build_hdr(report):
    rgb = read_hdr(SRC / "hdri" / "cape_hill_1k.hdr")
    small = rgb.reshape(rgb.shape[0] // 2, 2, rgb.shape[1] // 2, 2, 3).mean(axis=(1, 3))
    out = OUT / "env" / "cape_hill_512.hdr"
    write_hdr(out, small)
    report["env/cape_hill_512.hdr"] = out.stat().st_size
    tiny = small.reshape(small.shape[0] // 2, 2, small.shape[1] // 2, 2, 3).mean(axis=(1, 3))
    write_hdr(OUT / "env" / "cape_hill_256.hdr", tiny)  # low tier (phones)
    report["env/cape_hill_256.hdr"] = (OUT / "env" / "cape_hill_256.hdr").stat().st_size
    # self-check: round trip keeps energy within 2%
    back = read_hdr(out)
    assert abs(back.mean() - small.mean()) / small.mean() < 0.02


# ---- GLB texture rewrite ----------------------------------------------------------------------
def rewrite_glb(src, dst, sizes, report):
    """sizes: {image-name substring: (px, 'jpg'|'png')} — every embedded image must match one."""
    b = src.read_bytes()
    json_len = struct.unpack("<I", b[12:16])[0]
    j = json.loads(b[20:20 + json_len])
    bin_start = 20 + json_len + 8
    binchunk = b[bin_start:]
    views = j["bufferViews"]
    replaced = {}
    for img in j.get("images", []):
        key = next(k for k in sizes if k in img["name"])
        px, fmt = sizes[key]
        bv = views[img["bufferView"]]
        raw = binchunk[bv.get("byteOffset", 0):bv.get("byteOffset", 0) + bv["byteLength"]]
        im = Image.open(io.BytesIO(raw))
        im = im.resize((px, px), Image.LANCZOS)
        buf = io.BytesIO()
        if fmt == "png":
            im.save(buf, "PNG", optimize=True)
            img["mimeType"] = "image/png"
        else:
            im.convert("RGB").save(buf, "JPEG", quality=80, optimize=True, progressive=True)
            img["mimeType"] = "image/jpeg"
        replaced[img["bufferView"]] = buf.getvalue()
    new_bin = bytearray()
    for i, bv in enumerate(views):
        chunk = replaced.get(i)
        if chunk is None:
            off = bv.get("byteOffset", 0)
            chunk = binchunk[off:off + bv["byteLength"]]
        while len(new_bin) % 4:
            new_bin.append(0)
        bv["byteOffset"] = len(new_bin)
        bv["byteLength"] = len(chunk)
        new_bin += chunk
    while len(new_bin) % 4:
        new_bin.append(0)
    j["buffers"][0]["byteLength"] = len(new_bin)
    js = json.dumps(j, separators=(",", ":")).encode()
    js += b" " * ((4 - len(js) % 4) % 4)
    total = 12 + 8 + len(js) + 8 + len(new_bin)
    out = struct.pack("<III", 0x46546C67, 2, total) + struct.pack("<II", len(js), 0x4E4F534A) + js
    out += struct.pack("<II", len(new_bin), 0x004E4942) + bytes(new_bin)
    dst.parent.mkdir(parents=True, exist_ok=True)
    dst.write_bytes(out)
    report[f"models/{dst.name}"] = len(out)
    # self-check: re-parse header
    assert struct.unpack("<I", out[8:12])[0] == len(out)


def build_models(report):
    m = SRC / "models"
    rewrite_glb(m / "coastal_cliff_opt.glb", OUT / "models" / "coastal_cliff.glb",
                {"diff": (512, "jpg"), "nor_gl": (512, "jpg"), "arm": (256, "jpg")}, report)
    rewrite_glb(m / "namaqualand_cliff_opt.glb", OUT / "models" / "namaqualand_cliff.glb",
                {"diff": (512, "jpg"), "nor_gl": (512, "jpg"), "arm": (256, "jpg")}, report)
    # Fern keeps its alpha (PNG) but at a size matching its on-screen footprint.
    rewrite_glb(m / "fern_opt.glb", OUT / "models" / "fern.glb",
                {"diff": (256, "png"), "nor_gl": (256, "jpg"), "arm": (128, "jpg")}, report)


if __name__ == "__main__":
    report = {}
    build_textures(report)
    build_limestone(report)
    build_rock(report)
    build_backdrop(report)
    build_hdr(report)
    build_models(report)
    for k, v in sorted(report.items()):
        print(f"{v:>9}  {k}")
    print(f"{sum(report.values()):>9}  TOTAL")
