"""
Test PDF Generator
Generates a diverse set of PDFs for DPI checking, fixing, and edit-tool testing.

Requires:
  pip install reportlab pillow PyPDF2

Outputs to:
  ./output_pdfs/
"""

import os
from math import ceil
from typing import Tuple, Optional

from PIL import Image, ImageDraw, ImageFont
from reportlab.lib.pagesizes import A4, LETTER, A3
from reportlab.lib.units import inch
from reportlab.pdfgen import canvas
from reportlab.lib.utils import ImageReader
from PyPDF2 import PdfReader, PdfWriter


# -----------------------------
# Utilities
# -----------------------------

OUT_DIR = os.path.join(os.getcwd(), "output_pdfs")
IMG_DIR = os.path.join(OUT_DIR, "temp_images")
os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(IMG_DIR, exist_ok=True)


def px_for_print_size(target_dpi: int, inches: float) -> int:
    """Pixels = DPI * inches (rounded up)."""
    return ceil(target_dpi * inches)


def draw_size_points(img_px: int, target_effective_dpi: int) -> float:
    """
    Given an image width/height in pixels and a desired effective DPI on the page,
    return the drawn size in PDF points (1pt = 1/72 inch).
    Drawn inches = px / target_effective_dpi; points = inches * 72
    """
    inches = img_px / float(target_effective_dpi)
    return inches * 72.0


def make_checker_image(
    path: str,
    size_px: Tuple[int, int],
    dpi: Tuple[int, int] = (300, 300),
    label: Optional[str] = None,
    rgba: bool = False,
    transparent: bool = False,
) -> None:
    """
    Create a synthetic checkerboard image with optional label and DPI metadata.
    Supports RGB or RGBA with optional transparent background.
    """
    w, h = size_px
    mode = "RGBA" if rgba else "RGB"
    bg = (255, 255, 255, 0) if (rgba and transparent) else (255, 255, 255, 255 if rgba else None)

    img = Image.new(mode, (w, h), bg if rgba else (255, 255, 255))
    draw = ImageDraw.Draw(img)

    # Checkerboard
    step = max(16, min(w, h) // 20)
    for y in range(0, h, step):
        for x in range(0, w, step):
            c = 220 if ((x // step + y // step) % 2 == 0) else 180
            color = (c, c, c, 255) if rgba else (c, c, c)
            draw.rectangle([x, y, x + step - 1, y + step - 1], fill=color)

    # Crosshair
    draw.line([(0, h // 2), (w, h // 2)], fill=(255, 0, 0, 255) if rgba else (255, 0, 0), width=3)
    draw.line([(w // 2, 0), (w // 2, h)], fill=(0, 0, 255, 255) if rgba else (0, 0, 255), width=3)

    # Label
    if label:
        try:
            # Try a common font; fallback to default
            font = ImageFont.truetype("arial.ttf", size=max(14, min(w, h) // 20))
        except Exception:
            font = ImageFont.load_default()
        draw.rectangle([10, 10, w - 10, 60], fill=(255, 255, 255, 200) if rgba else (255, 255, 255))
        draw.text((20, 20), label, fill=(0, 0, 0, 255) if rgba else (0, 0, 0), font=font)

    # Save with DPI metadata (Pillow writes PNG pHYs / JPEG JFIF density)
    ext = os.path.splitext(path)[1].lower()
    if ext in (".jpg", ".jpeg"):
        img.save(path, format="JPEG", dpi=dpi, quality=95)
    else:
        img.save(path, format="PNG", dpi=dpi)


def add_simple_footer_page_number(c: canvas.Canvas, page_num: int, total: int, page_size) -> None:
    w, h = page_size
    c.setFont("Helvetica", 10)
    c.setFillGray(0.2)
    text = f"{page_num} / {total}"
    c.drawRightString(w - 36, 24, text)


# -----------------------------
# Generators
# -----------------------------

def pdf_single_image_at_effective_dpi(
    out_path: str,
    page_size=A4,
    image_px=(2400, 2400),
    file_dpi=(300, 300),
    drawn_target_dpi=300,
    fmt="PNG",
    label=None,
):
    """
    Places a single image at a size that yields the requested *effective* DPI on page.
    effective_dpi = px / drawn_inches => drawn_points computed from it.
    """
    img_name = os.path.join(IMG_DIR, f"img_{image_px[0]}x{image_px[1]}_{fmt.lower()}.{'png' if fmt=='PNG' else 'jpg'}")
    make_checker_image(
        img_name, image_px, dpi=file_dpi, label=label or f"{image_px} px, file DPI {file_dpi}, target eff {drawn_target_dpi}"
    )

    c = canvas.Canvas(out_path, pagesize=page_size)
    pw, ph = page_size

    # Compute drawn size (keep aspect ratio)
    dw_pt = draw_size_points(image_px[0], drawn_target_dpi)
    dh_pt = draw_size_points(image_px[1], drawn_target_dpi)

    # Center on page
    x = (pw - dw_pt) / 2
    y = (ph - dh_pt) / 2

    c.setFont("Helvetica-Bold", 12)
    c.drawString(36, ph - 36, f"Image drawn to achieve ~{drawn_target_dpi} effective DPI")

    c.drawImage(ImageReader(img_name), x, y, width=dw_pt, height=dh_pt, preserveAspectRatio=True, mask=None)
    add_simple_footer_page_number(c, 1, 1, page_size)
    c.showPage()
    c.save()


def pdf_vector_only(out_path: str, page_size=LETTER):
    c = canvas.Canvas(out_path, pagesize=page_size)
    w, h = page_size

    c.setFont("Helvetica-Bold", 16)
    c.drawString(36, h - 36, "Vector-only Page (no embedded rasters)")

    # Draw vector shapes
    c.setStrokeColorRGB(0.1, 0.4, 0.7)
    c.setLineWidth(3)
    for i in range(10):
        c.rect(50 + i * 15, 100 + i * 10, 300, 200, stroke=1, fill=0)

    c.setFillColorRGB(0.2, 0.2, 0.2)
    c.setFont("Helvetica", 12)
    c.drawString(60, 120, "These are vector rectangles and text—ideal to test 'no raster' handling.")

    add_simple_footer_page_number(c, 1, 1, page_size)
    c.showPage()
    c.save()


def pdf_mixed_pages_varied_dpi(out_path: str, page_size=A4):
    """
    Multi-page PDF with:
    - Page 1: image at ~150 DPI effective
    - Page 2: image at ~300 DPI effective
    - Page 3: image at ~600 DPI effective
    Also includes small vectors on each page.
    """
    c = canvas.Canvas(out_path, pagesize=page_size)
    pw, ph = page_size
    total = 3

    configs = [
        (150, (1800, 1200), (300, 300)),
        (300, (2400, 2400), (300, 300)),
        (600, (3600, 2400), (300, 300)),
    ]
    for i, (eff_dpi, px, file_dpi) in enumerate(configs, start=1):
        img_path = os.path.join(IMG_DIR, f"mixed_{eff_dpi}dpi_{px[0]}x{px[1]}.png")
        make_checker_image(img_path, px, dpi=file_dpi, label=f"{px} px, eff target ~{eff_dpi} DPI")

        dw = draw_size_points(px[0], eff_dpi)
        dh = draw_size_points(px[1], eff_dpi)
        x = (pw - dw) / 2
        y = (ph - dh) / 2

        c.setFont("Helvetica-Bold", 12)
        c.drawString(36, ph - 36, f"Page {i}: Image drawn to ~{eff_dpi} effective DPI")
        c.drawImage(ImageReader(img_path), x, y, width=dw, height=dh)

        # Small vector overlay
        c.setStrokeColorRGB(0.9, 0.2, 0.2)
        c.setLineWidth(2)
        c.circle(pw - 100, ph - 120, 40, stroke=1, fill=0)

        add_simple_footer_page_number(c, i, total, page_size)
        c.showPage()

    c.save()


def pdf_transparent_png(out_path: str, page_size=LETTER):
    # Create RGBA PNG with transparent bg
    img_path = os.path.join(IMG_DIR, "transparent_logo.png")
    make_checker_image(
        img_path,
        (1200, 800),
        dpi=(300, 300),
        label="Transparent RGBA PNG",
        rgba=True,
        transparent=True,
    )

    c = canvas.Canvas(out_path, pagesize=page_size)
    w, h = page_size
    c.setFont("Helvetica-Bold", 14)
    c.drawString(36, h - 36, "Transparent PNG over vector background")

    # Vector background
    c.setFillColorRGB(0.85, 0.85, 0.95)
    c.rect(0, 0, w, h, fill=1, stroke=0)

    # Draw PNG (ReportLab handles PNG alpha)
    dw = draw_size_points(1200, 300)
    dh = draw_size_points(800, 300)
    x = (w - dw) / 2
    y = (h - dh) / 2
    c.drawImage(ImageReader(img_path), x, y, width=dw, height=dh, mask='auto')

    add_simple_footer_page_number(c, 1, 1, page_size)
    c.showPage()
    c.save()


def pdf_large_page_hi_res(out_path: str, page_size=A3):
    """
    A3 page with a very high-res image at ~600 DPI effective.
    Useful to test large canvases & memory.
    """
    px = (4200, 2800)  # big raster
    img_path = os.path.join(IMG_DIR, "big_4200x2800.png")
    make_checker_image(img_path, px, dpi=(600, 600), label="Big 4200x2800 @ file 600 DPI")

    c = canvas.Canvas(out_path, pagesize=page_size)
    pw, ph = page_size
    c.setFont("Helvetica-Bold", 12)
    c.drawString(36, ph - 36, "A3 page, ~600 effective DPI image")

    dw = draw_size_points(px[0], 600)
    dh = draw_size_points(px[1], 600)
    x = (pw - dw) / 2
    y = (ph - dh) / 2
    c.drawImage(ImageReader(img_path), x, y, width=dw, height=dh)

    add_simple_footer_page_number(c, 1, 1, page_size)
    c.showPage()
    c.save()


def pdf_with_page_numbers_and_watermark(out_path: str, page_size=A4):
    """
    Multi-page doc with page numbers and a simple (non-transparent) watermark text.
    """
    total = 4
    c = canvas.Canvas(out_path, pagesize=page_size)
    w, h = page_size

    for i in range(1, total + 1):
        c.setFont("Helvetica", 12)
        c.drawString(36, h - 36, f"Demo content page {i}")

        # Watermark (light gray, large)
        c.setFont("Helvetica-Bold", 72)
        c.setFillGray(0.9)
        c.rotate(30)
        c.drawCentredString(w * 0.7, h * 0.1, "WATERMARK")
        c.rotate(-30)
        c.setFillGray(0.0)

        # Content box
        c.setStrokeColorRGB(0.2, 0.2, 0.2)
        c.rect(72, 120, w - 144, h - 240, stroke=1, fill=0)

        add_simple_footer_page_number(c, i, total, page_size)
        c.showPage()

    c.save()


def rotate_pdf_pages(in_path: str, out_path: str, rotation_deg: int):
    """
    Rotate all pages by rotation_deg using PyPDF2.
    """
    reader = PdfReader(in_path)
    writer = PdfWriter()
    for page in reader.pages:
        page.rotate(rotation_deg)
        writer.add_page(page)
    with open(out_path, "wb") as f:
        writer.write(f)


def set_cropbox_smaller(in_path: str, out_path: str, margin_pt: float = 36.0):
    """
    Set a smaller CropBox than MediaBox to simulate trimmed view.
    """
    reader = PdfReader(in_path)
    writer = PdfWriter()
    for page in reader.pages:
        media = page.mediabox
        # shrink by margin on each side
        left = float(media.left) + margin_pt
        bottom = float(media.bottom) + margin_pt
        right = float(media.right) - margin_pt
        top = float(media.top) - margin_pt

        # Apply CropBox
        page.cropbox.lower_left = (left, bottom)
        page.cropbox.upper_right = (right, top)
        writer.add_page(page)
    with open(out_path, "wb") as f:
        writer.write(f)


def pdf_multiple_images_scaled(out_path: str, page_size=LETTER):
    """
    Page with multiple images at different drawn sizes, yielding different effective DPIs.
    - One image scaled up (lower effective DPI)
    - One at 300 DPI
    - One scaled down (higher effective DPI)
    """
    c = canvas.Canvas(out_path, pagesize=page_size)
    pw, ph = page_size

    # Base image (2400x2400)
    base_px = (2400, 2400)
    base_img = os.path.join(IMG_DIR, "multi_base_2400.png")
    make_checker_image(base_img, base_px, dpi=(300, 300), label="Base 2400x2400")

    c.setFont("Helvetica-Bold", 12)
    c.drawString(36, ph - 36, "Multiple images at different drawn sizes (different effective DPIs)")

    # A) Scaled up → lower effective DPI (e.g., ~150)
    dw_a = draw_size_points(base_px[0], 150)
    dh_a = draw_size_points(base_px[1], 150)
    c.drawString(36, ph - 56, "A) ~150 eff DPI (scaled up)")
    c.drawImage(ImageReader(base_img), 36, ph - 56 - dh_a - 12, width=dw_a, height=dh_a)

    # B) 300 DPI (1:1 for 2400px → 8 inches)
    dw_b = draw_size_points(base_px[0], 300)
    dh_b = draw_size_points(base_px[1], 300)
    c.drawString(36, ph - 56 - dh_a - 24, "B) ~300 eff DPI")
    c.drawImage(ImageReader(base_img), 36, ph - 56 - dh_a - 24 - dh_b - 12, width=dw_b, height=dh_b)

    # C) Scaled down → higher effective DPI (e.g., ~600)
    dw_c = draw_size_points(base_px[0], 600)
    dh_c = draw_size_points(base_px[1], 600)
    c.drawString(36 + dw_b + 24, ph - 56 - dh_a - 24, "C) ~600 eff DPI (scaled down)")
    c.drawImage(ImageReader(base_img), 36 + dw_b + 24, ph - 56 - dh_a - 24 - dh_c - 12, width=dw_c, height=dh_c)

    add_simple_footer_page_number(c, 1, 1, page_size)
    c.showPage()
    c.save()


# -----------------------------
# Main
# -----------------------------

def main():
    print(f"Generating test PDFs in: {OUT_DIR}")

    # 1) Single-image PDFs at specific effective DPIs
    pdf_single_image_at_effective_dpi(
        out_path=os.path.join(OUT_DIR, "single_image_A4_eff150dpi.pdf"),
        page_size=A4,
        image_px=(1800, 1200),
        file_dpi=(300, 300),
        drawn_target_dpi=150,
        fmt="PNG",
        label="A4, 1800x1200px, drawn ~150 DPI",
    )

    pdf_single_image_at_effective_dpi(
        out_path=os.path.join(OUT_DIR, "single_image_Letter_eff300dpi.pdf"),
        page_size=LETTER,
        image_px=(2400, 2400),
        file_dpi=(300, 300),
        drawn_target_dpi=300,
        fmt="PNG",
        label="Letter, 2400x2400px, drawn ~300 DPI",
    )

    # 2) Vector-only page
    pdf_vector_only(os.path.join(OUT_DIR, "vector_only.pdf"), page_size=LETTER)

    # 3) Mixed pages with varied effective DPI
    pdf_mixed_pages_varied_dpi(os.path.join(OUT_DIR, "mixed_varied_dpi.pdf"), page_size=A4)

    # 4) Transparent PNG case
    pdf_transparent_png(os.path.join(OUT_DIR, "transparent_png_over_vector.pdf"), page_size=LETTER)

    # 5) Large page with hi-res image
    pdf_large_page_hi_res(os.path.join(OUT_DIR, "large_A3_hi_res_600dpi.pdf"), page_size=A3)

    # 6) Multi-image different scales on one page
    pdf_multiple_images_scaled(os.path.join(OUT_DIR, "multiple_images_varied_effective_dpi.pdf"), page_size=LETTER)

    # 7) Multi-page with page numbers + watermark
    pdf_with_page_numbers_and_watermark(os.path.join(OUT_DIR, "page_numbers_and_watermark.pdf"), page_size=A4)

    # 8) Rotated pages: take an existing PDF and rotate all pages
    rotate_src = os.path.join(OUT_DIR, "mixed_varied_dpi.pdf")
    rotate_dst = os.path.join(OUT_DIR, "mixed_varied_dpi_rotated_90.pdf")
    rotate_pdf_pages(rotate_src, rotate_dst, rotation_deg=90)

    # 9) CropBox smaller than MediaBox
    crop_src = os.path.join(OUT_DIR, "page_numbers_and_watermark.pdf")
    crop_dst = os.path.join(OUT_DIR, "cropped_view_margin36.pdf")
    set_cropbox_smaller(crop_src, crop_dst, margin_pt=36.0)

    print("Done. Files generated:")
    for name in sorted(os.listdir(OUT_DIR)):
        if name.endswith(".pdf"):
            print(" -", name)


if __name__ == "__main__":
    main()
