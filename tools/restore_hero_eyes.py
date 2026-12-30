"""Restore only the original eye pixels lost in the earlier edge cleanup.
Usage from v4 root: python tools/restore_hero_eyes.py /path/to/ECHO-source.zip
The original v1 archive is an input for this maintenance operation, not bundled.
"""
from pathlib import Path
from PIL import Image
from scipy.ndimage import binary_fill_holes, distance_transform_edt
import io, sys, zipfile
import numpy as np

boxes = {
    'hero': (96,54,134,77),
    'step0': (114,54,152,77),
    'step1': (94,54,133,76),
    'step2': (134,54,169,78),
    'step3': (96,54,134,77),
}
with zipfile.ZipFile(sys.argv[1]) as archive:
    for name,(x1,y1,x2,y2) in boxes.items():
        path=Path('echo/art')/(name+'.webp')
        original=np.array(Image.open(io.BytesIO(archive.read('ECHO/echo/art/'+name+'.webp'))).convert('RGBA'))
        current=np.array(Image.open(path).convert('RGBA'))
        assert original.shape==current.shape
        # Exterior transparency is not an eye. Fill enclosed holes solely
        # to locate the interior; keep a 3-source-pixel margin from the real
        # outer contour so the removed pale fringe cannot return.
        solid=binary_fill_holes(original[:,:,3]>0)
        inside=distance_transform_edt(solid)>=3.0
        region=np.zeros(inside.shape,bool);region[y1:y2,x1:x2]=True
        mask=inside&region
        changed=int(np.count_nonzero(np.any(current[mask]!=original[mask],axis=1)))
        before=current.copy();current[mask]=original[mask]
        Image.fromarray(current,'RGBA').save(path,'WEBP',lossless=True,quality=100,method=5,exact=True)
        check=np.array(Image.open(path).convert('RGBA'))
        assert np.array_equal(check[:,:,3],current[:,:,3]); visible=current[:,:,3]>0; assert np.array_equal(check[visible],current[visible]); assert np.array_equal(current[~mask],before[~mask]); print(name,changed,'exact original pixels restored; exterior unchanged')
