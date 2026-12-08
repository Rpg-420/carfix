"""Generate Khodroyar's custom app icon and logo assets.

Run from the project root:
    python3 scripts/generate_icons.py
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
AMBER = (244, 166, 42, 255)
WHITE = (246, 246, 242, 255)
DARK = (15, 15, 17, 255)


def rounded(draw, box, radius, fill):
    draw.rounded_rectangle(box, radius=radius, fill=fill)


def draw_mark(size: int, *, mono: bool = False, background: bool = False) -> Image.Image:
    scale = 4
    s = size * scale
    image = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)

    if background:
        top = (25, 25, 29, 255)
        bottom = (10, 10, 12, 255)
        gradient = Image.linear_gradient("L").resize((s, s))
        bg = Image.new("RGBA", (s, s), top)
        bg2 = Image.new("RGBA", (s, s), bottom)
        image = Image.composite(bg, bg2, gradient)
        glow = Image.new("RGBA", (s, s), (0, 0, 0, 0))
        gd = ImageDraw.Draw(glow)
        gd.ellipse([s * 0.42, -s * 0.25, s * 1.15, s * 0.42], fill=(244, 166, 42, 80))
        glow = glow.filter(ImageFilter.GaussianBlur(s // 18))
        image = Image.alpha_composite(image, glow)
        draw = ImageDraw.Draw(image)
        rounded(draw, [0, 0, s, s], int(s * 0.22), None)

    body = (255, 255, 255, 255) if mono else WHITE
    accent = (255, 255, 255, 255) if mono else AMBER
    detail = (255, 255, 255, 0) if mono else DARK

    # Gauge ring, open at the top-right.
    draw.arc(
        [s * 0.15, s * 0.15, s * 0.85, s * 0.85],
        start=28,
        end=332,
        fill=accent,
        width=int(s * 0.052),
    )

    # Car cabin and body.
    draw.polygon(
        [(s * 0.34, s * 0.49), (s * 0.42, s * 0.35), (s * 0.58, s * 0.35), (s * 0.66, s * 0.49)],
        fill=body,
    )
    rounded(draw, [s * 0.27, s * 0.46, s * 0.73, s * 0.70], int(s * 0.075), body)

    if not mono:
        # Windshield, headlights, grille and wheels.
        draw.polygon(
            [(s * 0.40, s * 0.47), (s * 0.445, s * 0.39), (s * 0.555, s * 0.39), (s * 0.60, s * 0.47)],
            fill=detail,
        )
        rounded(draw, [s * 0.36, s * 0.56, s * 0.45, s * 0.61], int(s * 0.018), accent)
        rounded(draw, [s * 0.55, s * 0.56, s * 0.64, s * 0.61], int(s * 0.018), accent)
        rounded(draw, [s * 0.44, s * 0.64, s * 0.56, s * 0.67], int(s * 0.012), detail)
        rounded(draw, [s * 0.24, s * 0.60, s * 0.30, s * 0.72], int(s * 0.018), detail)
        rounded(draw, [s * 0.70, s * 0.60, s * 0.76, s * 0.72], int(s * 0.018), detail)

        # Check badge.
        draw.ellipse([s * 0.62, s * 0.61, s * 0.80, s * 0.79], fill=accent)
        draw.line(
            [(s * 0.67, s * 0.70), (s * 0.71, s * 0.74), (s * 0.77, s * 0.66)],
            fill=detail,
            width=int(s * 0.022),
            joint="curve",
        )
    else:
        # Keep the silhouette readable at small sizes.
        rounded(draw, [s * 0.24, s * 0.60, s * 0.30, s * 0.72], int(s * 0.018), body)
        rounded(draw, [s * 0.70, s * 0.60, s * 0.76, s * 0.72], int(s * 0.018), body)

    return image.resize((size, size), Image.Resampling.LANCZOS)


def main():
    ASSETS.mkdir(exist_ok=True)
    draw_mark(1024, background=True).save(ASSETS / "icon.png")
    draw_mark(1024).save(ASSETS / "android-icon-foreground.png")
    draw_mark(1024, background=True).save(ASSETS / "android-icon-background.png")
    draw_mark(1024, mono=True).save(ASSETS / "android-icon-monochrome.png")
    draw_mark(512).save(ASSETS / "logo.png")
    draw_mark(1024).save(ASSETS / "splash-icon.png")
    draw_mark(96, mono=True).save(ASSETS / "notification-icon.png")
    draw_mark(64, background=True).save(ASSETS / "favicon.png")
    print("Generated icon.png, adaptive icons, logo.png, splash and notification icons.")


if __name__ == "__main__":
    main()
