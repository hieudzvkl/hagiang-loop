#!/usr/bin/env python3
"""
[DÀNH CHO CHỦ NHÓM / ADMIN]
Tự động quét toàn bộ file nhạc (.mp3/.wav/.ogg/.m4a) trong thư mục `music/`
và ảnh (JPG, JPEG, PNG, WEBP, WEP, JFIF, AVIF, GIF, BMP — không phân biệt hoa/thường)
trong `assets/images/<stop-id>/`, sau đó xuất ra file `js/media-config.js`.
"""
import os, json, re
from urllib.parse import quote

ROOT = os.path.dirname(os.path.abspath(__file__))
MUSIC_DIR = os.path.join(ROOT, "music")
IMG_DIR = os.path.join(ROOT, "assets", "images")
OUT_FILE = os.path.join(ROOT, "js", "media-config.js")

AUDIO_EXTS = {".mp3", ".wav", ".ogg", ".m4a", ".flac"}
IMG_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".wep", ".jfif", ".gif", ".avif", ".bmp"}
IGNORED_FILES = {"thumbs.db", "desktop.ini", ".ds_store"}

def natural_key(s):
    return [int(t) if t.isdigit() else t.lower() for t in re.split(r"(\d+)", s)]

def is_valid_file(filename, allowed_exts):
    if not filename or filename.startswith("."):
        return False
    low = filename.lower()
    if low in IGNORED_FILES:
        return False
    _, ext = os.path.splitext(low)
    return ext in allowed_exts

music_list = []
if os.path.isdir(MUSIC_DIR):
    files = sorted(
        [f for f in os.listdir(MUSIC_DIR) if os.path.isfile(os.path.join(MUSIC_DIR, f)) and is_valid_file(f, AUDIO_EXTS)],
        key=natural_key,
    )
    for f in files:
        title = os.path.splitext(f)[0].replace("_", " ").replace("-", " ").strip()
        music_list.append({
            "title": title,
            "file": f"music/{quote(f)}"
        })

img_map = {}
total_imgs = 0
if os.path.isdir(IMG_DIR):
    for entry in sorted(os.listdir(IMG_DIR)):
        sub = os.path.join(IMG_DIR, entry)
        if os.path.isdir(sub):
            imgs = sorted(
                [f for f in os.listdir(sub) if os.path.isfile(os.path.join(sub, f)) and is_valid_file(f, IMG_EXTS)],
                key=natural_key,
            )
            if imgs:
                img_map[entry] = [f"assets/images/{quote(entry)}/{quote(f)}" for f in imgs]
                total_imgs += len(imgs)

js_out = (
    "// Tự động tạo bởi scan_media.py — CHỈ CHỦ NHÓM QUẢN LÝ ẢNH & NHẠC\n"
    f"window.LOCAL_MUSIC_FILES = {json.dumps(music_list, ensure_ascii=False, indent=2)};\n\n"
    f"window.LOCAL_STOP_IMAGES = {json.dumps(img_map, ensure_ascii=False, indent=2)};\n"
)

with open(OUT_FILE, "w", encoding="utf-8") as fh:
    fh.write(js_out)

print(f"Da cap nhat js/media-config.js: {len(music_list)} bai nhac, {total_imgs} anh tai {len(img_map)} dia diem.")
