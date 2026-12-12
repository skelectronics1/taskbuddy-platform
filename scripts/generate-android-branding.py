#!/usr/bin/env python3
"""Generate branded Android launcher/adaptive icons after Capacitor sync."""
from pathlib import Path
import sys, xml.etree.ElementTree as ET
from PIL import Image, ImageDraw, ImageFont

app_dir=Path(sys.argv[1])
app_name=sys.argv[2]
res=app_dir/"android/app/src/main/res"
res.mkdir(parents=True,exist_ok=True)
font_path="/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

def font(size):
    try: return ImageFont.truetype(font_path,size)
    except OSError: return ImageFont.load_default()

def make_icon(size, transparent=False):
    scale=4
    s=size*scale
    im=Image.new("RGBA",(s,s),(0,0,0,0))
    if not transparent:
        grad=Image.new("RGBA",(s,s))
        px=grad.load()
        for y in range(s):
            for x in range(s):
                t=min(1,max(0,(x+y)/(2*s)))
                px[x,y]=(int(5+12*t),int(22+49*t),int(43+78*t),255)
        mask=Image.new("L",(s,s),0)
        ImageDraw.Draw(mask).rounded_rectangle((int(.035*s),int(.035*s),int(.965*s),int(.965*s)),radius=int(.25*s),fill=255)
        im.alpha_composite(Image.composite(grad,Image.new("RGBA",(s,s)),mask))
    d=ImageDraw.Draw(im)
    f=font(int(s*.48))
    d.text((int(.13*s),int(.19*s)),"T",font=f,fill=(241,249,255,255))
    f2=font(int(s*.43))
    d.text((int(.49*s),int(.34*s)),"B",font=f2,fill=(255,143,38,255))
    d.arc((int(.17*s),int(.70*s),int(.84*s),int(.93*s)),190,345,fill=(82,201,255,230),width=max(2,int(s*.025)))
    return im.resize((size,size),Image.Resampling.LANCZOS)

for density,size in [("mdpi",48),("hdpi",72),("xhdpi",96),("xxhdpi",144),("xxxhdpi",192)]:
    folder=res/f"mipmap-{density}"
    folder.mkdir(parents=True,exist_ok=True)
    icon=make_icon(size)
    icon.save(folder/"ic_launcher.png")
    icon.save(folder/"ic_launcher_round.png")

fgdir=res/"drawable-nodpi"
fgdir.mkdir(parents=True,exist_ok=True)
make_icon(432,True).save(fgdir/"ic_launcher_foreground.png")
v26=res/"mipmap-anydpi-v26"
v26.mkdir(parents=True,exist_ok=True)
adaptive='''<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/taskbuddy_icon_background"/>
    <foreground android:drawable="@drawable/ic_launcher_foreground"/>
</adaptive-icon>'''
(v26/"ic_launcher.xml").write_text(adaptive,encoding="utf-8")
(v26/"ic_launcher_round.xml").write_text(adaptive,encoding="utf-8")
values=res/"values"
values.mkdir(parents=True,exist_ok=True)
(values/"taskbuddy_icon_colors.xml").write_text('''<?xml version="1.0" encoding="utf-8"?>
<resources><color name="taskbuddy_icon_background">#07172B</color></resources>''',encoding="utf-8")
strings=values/"strings.xml"
if strings.exists():
    tree=ET.parse(strings)
    root=tree.getroot()
    app=next((e for e in root.findall("string") if e.attrib.get("name")=="app_name"),None)
    if app is None: app=ET.SubElement(root,"string",{"name":"app_name"})
    app.text=app_name
    tree.write(strings,encoding="utf-8",xml_declaration=True)
print(f"Branding generated for {app_name}: launcher, round and adaptive icons.")
