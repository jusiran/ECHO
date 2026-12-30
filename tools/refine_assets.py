"""Remove residual light edge matte and sharpen the world art without redrawing faces.
Run on the unmodified v2 assets once; keep the original archive for comparison.
"""
from pathlib import Path
from PIL import Image, ImageFilter
import numpy as np
from scipy.ndimage import distance_transform_edt

ACTORS={'hero','back','navigator','archivist','step0','step1','step2','step3'}
ART=Path('echo/art')
for path in sorted(ART.glob('*.webp')):
    if path.stem in {'menu','hud'}: continue
    im=Image.open(path).convert('RGBA'); a=np.array(im).astype(np.float32)
    rgb=a[:,:,:3]; mask=a[:,:,3]>2
    if not mask.all():
        d=distance_transform_edt(mask)
        lum=rgb[:,:,0]*.2126+rgb[:,:,1]*.7152+rgb[:,:,2]*.0722
        chroma=rgb.max(2)-rgb.min(2)
        # Dark ink nearest to exterior matte, but at least one source pixel
        # inside. Do not erode hair, hands, or any intentional light interior.
        ink=mask & (d>=1.4) & (lum<105)
        if ink.any():
            di,inds=distance_transform_edt(~ink,return_indices=True)
            ink_rgb=rgb[inds[0],inds[1]]
            near=mask & (d<=2.3) & (di<=5.2)
            contam=near & (lum>100) & ((chroma<95) | (lum>162))
            weight=np.where(contam,np.where(d<=1.1,.94,.58),0)
            rgb[:]=rgb*(1-weight[:,:,None])+ink_rgb*weight[:,:,None]
            # Residual pale halo (binary source cutouts) gets a clean
            # anti-aliased exterior. Interior RGB and alpha stay unchanged.
            halo=contam & (d<=1.1) & (lum>154) & (chroma<75)
            a[:,:,3][halo]*=.30
            outer=mask & (d<=1.1) & ~halo
            a[:,:,3][outer]*=.88
            print(path.name,'rematted',int(contam.sum()),'halo',int(halo.sum()))
        # RGB of wholly transparent pixels cannot leak through interpolation.
        a[:,:,:3][a[:,:,3]<2]=0
    im=Image.fromarray(np.uint8(np.clip(a,0,255)),'RGBA')
    if path.stem not in ACTORS:
        scale=1.5 if path.stem!='hall' else 1.35
        im=im.resize((round(im.width*scale),round(im.height*scale)),Image.Resampling.LANCZOS)
        alpha=im.getchannel('A'); base=im.convert('RGB')
        sharper=base.filter(ImageFilter.UnsharpMask(radius=1.05,percent=65,threshold=4))
        # No unsharp ringing on partially transparent silhouette pixels.
        blend=alpha.point(lambda x:255 if x>=245 else 0)
        im=Image.composite(sharper,base,blend).convert('RGBA');im.putalpha(alpha)
    im.save(path,'WEBP',lossless=True,quality=100,method=5)
