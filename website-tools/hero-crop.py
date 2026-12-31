# Crops a stage shot to 16:10 from the top (pads the bottom with the page colour if short).
# python hero-crop.py <in.raw.png> <out.png>
import sys
from PIL import Image, ImageChops
im = Image.open(sys.argv[1]).convert('RGB')
h = round(im.width * 10 / 16)
if im.height < h:
    pad = Image.new('RGB', (im.width, h), im.getpixel((2, im.height - 2))); pad.paste(im, (0, 0)); im = pad
im.crop((0, 0, im.width, h)).save(sys.argv[2])
print(sys.argv[2], im.width, h)
