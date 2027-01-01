"""Prepare the web copies of my photographs for the prototypes.

    python3 design-exploration/scripts/photos.py

Reads design-exploration/images/ (never writes there) and writes design-exploration/public/photos/.
Every copy is rotated as the camera recorded it, resized, and saved without any metadata, so no
location or device information is published. Nothing on the person is repainted or retouched: the
cut-outs only remove the background, following a hand-traced outline. The one other change is a blur
over the projected slide, whose results are not published.

To swap a photograph, change its line in PHOTOS and run the script again.
"""
import heapq
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / 'design-exploration' / 'images'
OUT = ROOT / 'design-exploration' / 'public' / 'photos'

PHONE = 'ImagesPhone/'
ROOM = 'Images_CNRS/PXL_20261021_'

# name: (file, crop as fractions of the frame: left, top, right, bottom, longest edge)
PHOTOS = {
    'speaking':   (ROOM + '150859169.jpg',                  (.06, .02, .96, .74), 1300),
    'gesture':    (ROOM + '150923545.PORTRAIT.ORIGINAL.jpg', (.0, .0, 1.0, .80), 1300),
    'laptop':     (ROOM + '143312780.PORTRAIT.jpg',         (.20, .06, 1.0, .86), 1300),
    'slide':      (ROOM + '151151735.jpg',                  (.08, .04, .84, 1.0), 1500),
    'conference': (PHONE + 'photo_2026-12-31_01-49-17.jpg', (.04, .06, 1.0, .96), 1020),
    'tree-smile': (PHONE + 'DSC_1115.jpg',                  (.30, .12, .92, .90), 1200),
    'tree-open':  (PHONE + 'DSC_1114.jpg',                  (.12, .12, 1.0, .90), 1200),
    'travel':     (PHONE + 'photo_2026-12-31_01-48-51.jpg', (.0, .08, 1.0, .96), 1100),
    'outdoors':   (PHONE + 'photo_2026-12-31_01-48-44.jpg', (.0, .31, 1.0, .91), 1100),
    'shirt':      (PHONE + 'photo_2026-12-22_09-58-43.jpg', (.0, .24, 1.0, .88), 1100),
}
# The projected slide, as fractions of the source frame.
BLUR = {'slide': (.150, .105, .420, .520)}

CUTS = {'suit': (PHONE + 'photo_2026-12-31_01-49-17.jpg', 1.0), 'data': (ROOM + '150749484.PORTRAIT.jpg', .5),
        'research': (ROOM + '150750376.PORTRAIT.jpg', .5), 'smile': (ROOM + '153112661.jpg', .5)}


def load(file, scale=1.0):
    im = ImageOps.exif_transpose(Image.open(SOURCE / file)).convert('RGB')
    if scale != 1:
        im = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)
    return im


def plain(name, file, crop, edge):
    im = load(file)
    if name in BLUR:
        box = tuple(round(v * (im.width if i % 2 == 0 else im.height)) for i, v in enumerate(BLUR[name]))
        im.paste(im.crop(box).filter(ImageFilter.GaussianBlur(im.width / 260)), box)
    l, t, r, b = crop
    im = im.crop((round(l * im.width), round(t * im.height), round(r * im.width), round(b * im.height)))
    im.thumbnail((edge, edge), Image.LANCZOS)
    im.save(OUT / f'{name}.webp', 'WEBP', quality=80, method=6)
    print(name, im.size)


def V(box, z, s): return [(box[0] + x / z, box[1] + y / z) for x, y in (map(float, p.split(',')) for p in s.split())]

SUIT = V((330,270), 2.4, '205,68 235,72 262,90 278,120 280,155 290,165 288,195 278,205 274,235 268,255 283,262 300,275 355,300 415,322 440,340 455,390 470,455 490,515 512,585 512,600 500,640 470,700 450,750 440,815 408,805 400,820 395,835 385,900 388,960 392,1050 395,1130 400,1220 398,1320 392,1390 395,1420 402,1450 410,1490 408,1520 392,1530 378,1560 375,1605 350,1605 325,1570 322,1500 330,1430 335,1405 322,1330 305,1240 290,1150 285,1080 275,1050 262,1080 258,1150 255,1250 252,1310 262,1350 268,1385 250,1410 190,1435 110,1460 65,1450 55,1420 62,1395 110,1370 150,1340 175,1330 180,1290 172,1200 158,1110 140,1000 120,930 110,930 95,940 65,925 50,900 50,860 55,835 45,830 40,780 38,700 45,620 48,520 55,440 68,355 90,335 120,318 160,300 175,285 172,265 158,245 145,215 138,190 135,160 128,135 132,110 145,90 170,72')

DATA = (V((250,240), 1.3, '345,25 370,5 420,0 470,8 510,30 540,60 553,100 550,150 540,160 548,185 540,215 525,232 512,232 500,270 495,300 492,335 510,352 560,375 620,395 665,420 700,465 730,540 760,610 788,650 815,620 830,575 822,540 825,515 808,480 810,465 800,440 770,400 775,388 795,392 830,445 850,455 860,430 885,425 893,395 888,370 900,362 915,385 920,420 915,435 928,445 925,460 915,475 925,490 928,520 920,540 900,560 892,590 880,640 870,700 855,750 830,790 805,825 775,840 745,820 720,795 690,760 678,800 675,860 680,950 690,1100')
  + V((280,1050), 1.3, '664,90 668,150 676,250 672,330 660,440 645,520 636,590 640,650 630,720 620,820 608,940 603,1005 625,1005 630,1030 660,1060 676,1085 676,1160 660,1180 600,1180 540,1150 460,1135 455,1110 470,1095 475,1010 437,975 440,900 450,830 458,760 470,700 475,640 478,590 465,540 458,460 455,400 448,360 432,300 425,330 418,420 408,500 395,590 385,640 378,700 380,760 380,840 378,920 380,1000 370,1040 368,1055 375,1100 382,1140 380,1180 385,1230 370,1256 250,1256 238,1230 245,1180 262,1140 270,1100 272,1060 278,1040 265,1030 250,960 232,860 230,780 224,700 228,620 238,560 240,520 236,440 222,380 212,320 205,250 198,200 190,125 152,100 148,85')
  + V((250,240), 1.3, '200,1000 200,880 196,780 180,790 150,830 110,850 80,840 62,800 60,740 55,715 68,670 90,600 120,520 150,450 180,420 215,400 260,365 300,330 330,330 338,305 322,255 315,215 312,170 318,110 312,90 325,55'))

RESEARCH = (V((150,300), 1.3, '420,45 450,20 490,10 540,15 585,35 615,65 632,100 637,150 636,190 625,225 610,245 598,255 580,300 570,330 570,362 605,370 625,390 680,415 730,440 765,470 780,510 790,560 797,600 800,650 812,715 820,760 825,800 815,815 800,815 805,840 795,870 775,890 755,890 740,880 715,860 710,900 715,960 722,1000 728,1040 735,1100')
  + V((220,1150), 1.3, '648,90 660,150 678,210 665,260 650,320 645,400 638,500 628,580 630,640 625,700 618,760 608,860 603,940 598,990 628,1000 632,1025 660,1050 680,1075 715,1100 750,1126 590,1126 540,1120 470,1100 465,1080 478,1030 478,985 450,960 448,900 455,830 460,740 470,690 470,620 465,560 455,500 440,430 432,350 425,280 410,235 398,260 390,320 383,420 378,520 368,560 362,600 362,680 368,760 370,850 375,930 378,975 362,1000 358,1020 365,1050 372,1090 376,1126 262,1126 265,1080 270,1045 258,1025 250,950 235,880 225,800 212,720 205,650 210,590 205,520 200,440 185,380 172,300 162,220 155,120 142,80')
  + V((150,300), 1.3, '228,1100 226,1050 232,900 236,820 236,760 215,770 190,780 150,805 140,830 115,850 80,855 45,835 22,790 12,740 14,680 25,640 22,620 28,590 50,560 80,540 120,520 165,510 170,490 195,470 215,455 235,430 270,420 300,400 350,385 370,370 385,355 368,340 372,300 378,280 372,245 372,200 380,170 378,120 395,75'))

SMILE = (V((660,380), 2.0, '238,480 238,400 245,330 270,270 300,215 350,170 400,125 450,105 490,92 560,95 620,110 680,135 740,165 790,210 805,260 820,320 822,400 815,480')
  + V((520,520), 1.3, '705,180 695,260 690,300 680,340 720,370 770,390 798,400 798,900 765,960 735,1000 725,1050 700,1150 690,1220 680,1350 170,1350 170,1200 190,1090 200,1040 180,1000 140,950 110,900 70,840 45,760 45,710 50,650 75,580 90,520 110,480 135,450 190,420 250,390 320,350 350,315 380,300 378,270 360,240 340,190'))


# The cut-outs. Coordinates were read off an enlarged view: V(view origin, zoom, points).
def cut(name, poly, band, out_h, grow=True, holes=()):
    f, k = CUTS[name]
    im = load(f, k); W, H = im.size
    m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).polygon(poly, fill=255)
    for h in holes: ImageDraw.Draw(m).polygon(h, fill=0)
    fg = m.filter(ImageFilter.MinFilter(band*2+1)); bg = m.filter(ImageFilter.MaxFilter(band*2+1))
    px = im.filter(ImageFilter.GaussianBlur(0.8)).load()
    F, B = fg.load(), bg.load()
    lab = bytearray(W*H)            # 1 person, 2 background, 0 undecided
    for y in range(H):
        for x in range(W):
            if F[x,y] > 127: lab[y*W+x] = 1
            elif B[x,y] < 128: lab[y*W+x] = 2
    heap = []
    def push(x, y, l):
        r,g,b = px[x,y]
        for nx, ny in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
            if 0 <= nx < W and 0 <= ny < H and not lab[ny*W+nx]:
                R,G,Bl = px[nx,ny]
                heapq.heappush(heap, (abs(R-r)+abs(G-g)+abs(Bl-b), nx, ny, l))
    for y in range(H):
        for x in range(W):
            l = lab[y*W+x]
            if l and ((x+1<W and not lab[y*W+x+1]) or (x and not lab[y*W+x-1]) or (y+1<H and not lab[(y+1)*W+x]) or (y and not lab[(y-1)*W+x])):
                push(x, y, l)
    while heap:
        _, x, y, l = heapq.heappop(heap)
        if lab[y*W+x]: continue
        lab[y*W+x] = l; push(x, y, l)
    a = Image.frombytes('L', (W, H), bytes(255 if v == 1 else 0 for v in lab))
    if not grow: a = m
    a = a.filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.9))
    rgba = im.convert('RGBA'); rgba.putalpha(a)
    rgba = rgba.crop(a.point(lambda v: 255 if v > 20 else 0).getbbox())
    if rgba.height > out_h: rgba = rgba.resize((round(rgba.width*out_h/rgba.height), out_h), Image.LANCZOS)
    rgba.save(OUT / f'cut-{name}.webp', 'WEBP', quality=86, method=6)
    print(name, rgba.size)
    return rgba


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    for name, (file, crop, edge) in PHOTOS.items():
        plain(name, file, crop, edge)
    cut('suit', SUIT, 4, 1200, holes=[V((330,270), 2.4, '396,585 428,598 420,655 404,692 388,645'), V((330,270), 2.4, '258,1040 280,1040 288,1095 272,1125 252,1095')])
    cut('data', DATA, 7, 1200)
    cut('research', RESEARCH, 7, 1200)
    cut('smile', SMILE, 7, 1300)
