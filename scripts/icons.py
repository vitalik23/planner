from PIL import Image, ImageDraw
import sys
def make(size, path, pad=0.0):
    img = Image.new("RGB", (size, size), (79, 70, 229))
    d = ImageDraw.Draw(img)
    s = size
    # white rounded card
    m = s*(0.22+pad)
    d.rounded_rectangle([m, m, s-m, s-m], radius=s*0.08, fill=(255,255,255))
    # check mark
    w = max(2, int(s*0.06))
    d.line([(s*0.36, s*0.52), (s*0.46, s*0.62), (s*0.65, s*0.40)], fill=(79,70,229), width=w, joint="curve")
    img.save(path)
out = sys.argv[1]
make(180, f"{out}/apple-touch-icon.png")
make(192, f"{out}/icon-192.png")
make(512, f"{out}/icon-512.png")
make(512, f"{out}/icon-maskable-512.png", pad=0.06)
