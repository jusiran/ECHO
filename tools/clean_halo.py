"""Remove light gray matte left at transparency boundaries, not interior art."""
from PIL import Image, ImageFilter
from pathlib import Path
for p in Path('echo/art').glob('*.webp'):
    im = Image.open(p).convert('RGBA')
    alpha = im.getchannel('A')
    if alpha.getextrema() != (0, 255):
        continue
    old = list(im.get_flattened_data())
    n = 0
    # Only pixels currently in a narrow transparent-edge band. Iteratively peel
    # pale, desaturated background residue until actual dark ink is reached.
    for _ in range(3):
        eroded = alpha.filter(ImageFilter.MinFilter(3))
        pixels = list(im.get_flattened_data())
        out = []
        for (r,g,b,a), inner in zip(pixels, eroded.get_flattened_data()):
            lo,hi=min(r,g,b),max(r,g,b)
            if a and not inner and lo >= 148 and hi-lo <= 44:
                out.append((r,g,b,0)); n+=1
            else:
                out.append((r,g,b,a))
        im.putdata(out); alpha = im.getchannel('A')
    if n:
        # Save lossless: no recompression artifacts in the remaining artwork.
        im.save(p, 'WEBP', lossless=True, quality=100, method=6)
        verified = Image.open(p).convert('RGBA')
        assert all(a[:3]==b[:3] for a,b in zip(old,verified.get_flattened_data()) if b[3])
        print(f'{p.name}: {n} edge pixels made transparent')
