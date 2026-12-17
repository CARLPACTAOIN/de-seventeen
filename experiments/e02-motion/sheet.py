from PIL import Image, ImageDraw
import sys
page, variants = sys.argv[1:]
steps = ['before','300','600','end'] if page=='torch' else ['0','0.25','0.5','0.75','1']
sheet = Image.new('RGB',(336*len(steps),240*len(variants)),'#35261e')
draw = ImageDraw.Draw(sheet)
for row,v in enumerate(variants):
    for col,step in enumerate(steps):
        x,y = col*336,row*240
        draw.text((x+6,y+5),f'{page} {v.upper()}   /   {step}',fill='#faf6f0')
        with Image.open(f'shots/{page}-{v}-1440-{step}.png') as frame:
            sheet.paste(frame.resize((336,210),Image.Resampling.LANCZOS),(x,y+24))
sheet.save(f'shots/{page}-sheet.png')
