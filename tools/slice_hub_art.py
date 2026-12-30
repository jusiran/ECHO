"""Slice original generated architecture and prop atlases into playable art.
Input atlases were generated specifically for the ECHO refresh; not concept board crops.
Usage from project root: python tools/slice_hub_art.py WALL_PNG PROP_PNG
"""
from PIL import Image, ImageFilter
from pathlib import Path
import sys
import numpy as np
from scipy.ndimage import label, binary_dilation
art=Path('echo/art'); wall=Image.open(sys.argv[1]).convert('RGB')
assert wall.size==(1536,1024)
for name,box in [('wall_hall',(0,0,1536,340)),('wall_workshop',(0,342,1536,648)),('wall_library',(0,650,1536,1024))]:
    im=wall.crop(box);im=im.resize((2304,round(im.height*1.5)),Image.Resampling.LANCZOS).filter(ImageFilter.UnsharpMask(radius=1.1,percent=50,threshold=3));im.save(art/(name+'.webp'),'WEBP',quality=93,method=6)
props=Image.open(sys.argv[2]).convert('RGBA');assert props.size==(1536,1024)
boxes={
 'tea':(30,40,355,475),'chair':(385,30,765,480),'stool':(800,105,1100,465),'crate':(1140,80,1515,475),
 'lantern':(35,485,315,1000),'reading':(340,535,735,1000),'cabinet':(760,485,1110,1000),'chandelier':(1115,490,1536,995),
}
for name,box in boxes.items():
    im=props.crop(box);px=np.array(im);a=px[:,:,3]
    # Model returned actual alpha. Suppress isolated low-alpha dust without
    # filling silhouette holes or importing the dark preview background.
    cc,n=label(a>=64);counts=np.bincount(cc.ravel());counts[0]=0
    major=np.isin(cc,np.where(counts>=max(24,int(counts.max()*.001)))[0])
    keep=binary_dilation(major,iterations=3)&(a>=16)
    a[~keep]=0;a[a>=240]=255
    px[:,:,:3][a==0]=0;im=Image.fromarray(px,'RGBA');bbox=im.getchannel('A').getbbox();assert bbox
    im=im.crop(bbox);im=im.resize((round(im.width*1.35),round(im.height*1.35)),Image.Resampling.LANCZOS)
    im.save(art/(name+'.webp'),'WEBP',lossless=True,quality=100,method=5)
    print(name,im.size,bbox)
