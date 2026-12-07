# The three looks' sheets of one pair skill from one facing, side by side, as a gif (30 frames a second).
import sys
from PIL import Image, ImageDraw
ty, d, n = sys.argv[1], sys.argv[2], int(sys.argv[3])
CW = int(sys.argv[4]) if len(sys.argv) > 4 else 400; CH = int(sys.argv[5]) if len(sys.argv) > 5 else 300; WR, L = 4000 // CW, 18
jobs = [('base', 'BASE'), ('gloam', 'GLOAMBLADE'), ('mourn', 'MOURNCALLER')]
sheets = [Image.open(f'tools/film/pair/{ty}-{j}-{d}.png').convert('RGB') for j, _ in jobs]
frames = []
for i in range(n):
    out = Image.new('RGB', (3 * CW, CH + 20), (11, 14, 26)); dr = ImageDraw.Draw(out)
    for c, (im, (_, name)) in enumerate(zip(sheets, jobs)):
        dr.text((c * CW + 6, 4), name, fill=(207, 224, 255))
        x0, y0 = (i % WR) * CW, L + (i // WR) * CH
        out.paste(im.crop((x0, y0, x0 + CW, y0 + CH)), (c * CW, 20))
    frames.append(out)
frames += [frames[-1]] * 10
frames[0].save(f'tools/film/pair/{ty}-{d}.gif', save_all=True, append_images=frames[1:], duration=33, loop=0, optimize=True)
print(ty, d, 'gif', len(frames))
