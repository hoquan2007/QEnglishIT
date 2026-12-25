"""Ground and wall textures (Poly Haven, CC0) → webp, plus a tiling ocean normal map made here.
Usage: python scripts/game/build-textures.py <dir with <name>_d.jpg and <name>_n.jpg>"""
import sys, numpy as np
from PIL import Image
NAMES = {"aerial_beach_01": "sand", "cobblestone_floor_08": "cobble", "herringbone_parquet": "parquet", "granite_tile": "granite", "marble_01": "tiles", "rubberized_track": "track",
         "white_sandstone_bricks_03": "sandstone", "clay_roof_tiles_02": "rooftile", "weathered_brown_planks": "planks", "palm_tree_bark": "palmbark", "concrete_floor_01": "concrete", "terrazzo_tiles": "terrazzo"}
for src, dst in NAMES.items():
    if dst != "track": Image.open(f"{sys.argv[1]}/{src}_d.jpg").convert("RGB").resize((1024, 1024), Image.LANCZOS).save(f"public/game/tex/{dst}_d.webp", quality=76)
    Image.open(f"{sys.argv[1]}/{src}_n.jpg").convert("RGB").resize((512, 512), Image.LANCZOS).save(f"public/game/tex/{dst}_n.webp", quality=74)
# Phillips spectrum: wind-driven waves whose period is the texture size, so the tile never shows a seam.
N, L, wind = 512, 60.0, np.array([0.8, 0.6]) * 9.0
rng = np.random.default_rng(7)
k = np.fft.fftfreq(N, L / N) * 2 * np.pi
kx, ky = np.meshgrid(k, k); kk = np.hypot(kx, ky); kk[0, 0] = 1
V2 = wind @ wind; Lw = V2 / 9.81
P = np.exp(-1 / (kk * Lw) ** 2) / kk ** 4 * ((kx * wind[0] + ky * wind[1]) / (kk * np.sqrt(V2))) ** 2 * np.exp(-(kk * 0.12) ** 2); P[0, 0] = 0
H = np.sqrt(P) * (rng.normal(size=(N, N)) + 1j * rng.normal(size=(N, N)))
gx, gy = np.fft.ifft2(1j * kx * H).real, np.fft.ifft2(1j * ky * H).real
s = 0.42 / np.sqrt((gx ** 2 + gy ** 2).mean())
n = np.dstack([-gx * s, gy * s, np.ones((N, N))]); n /= np.linalg.norm(n, axis=2, keepdims=True)
Image.fromarray(((n * 0.5 + 0.5) * 255).round().astype("uint8")).save("public/game/tex/water_n.webp", quality=88)
