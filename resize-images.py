"""Resizes every image in a folder to the same size (center crop, no stretching).

Usage (from the project root):
    pip install pillow
    python resize-images.py                      # uses assets/restaurants
    python resize-images.py assets/deals         # or any other folder

WARNING: it overwrites the originals and converts everything to .jpg.
Make a backup copy of the folder first.
"""
import sys
from pathlib import Path
from PIL import Image, ImageOps

SIZE = (800, 600)  # width x height (4:3). Change it if you prefer another ratio.
BASE_DIR = Path(__file__).resolve().parent
folder = BASE_DIR / "public" / "assets" / "restaurants"

for file in sorted(folder.iterdir()):
    if file.suffix.lower() not in {".jpg", ".jpeg", ".png", ".webp"}:
        continue  # .avif is skipped: Pillow cannot read it without a plugin
    with Image.open(file) as original:
        image = ImageOps.exif_transpose(original).convert("RGB")  # fix phone rotation
    ImageOps.fit(image, SIZE, Image.LANCZOS).save(file.with_suffix(".jpg"), quality=85)
    if file.suffix.lower() != ".jpg":
        file.unlink()  # remove the old .png / .jpeg / .webp
    print("done:", file.name)