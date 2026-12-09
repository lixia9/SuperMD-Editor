from PIL import Image, ImageDraw
import os
S=1024
img=Image.new("RGBA",(S,S),(0,0,0,0))
d=ImageDraw.Draw(img)
# 圆角背景
r=180
d.rounded_rectangle([40,40,S-40,S-40],radius=r,fill=(46,97,230,255))
# 内部白色“文档”区域
d.rounded_rectangle([180,210,S-180,S-260],radius=60,fill=(255,255,255,255))
# Markdown 风格 M + 下箭头，画在白色区域内，深色
col=(46,97,230,255)
lw=64
# 左竖
d.line([260,720,260,400],fill=col,width=lw)
# 第一个 V
d.line([260,400,410,600],fill=col,width=lw, joint="curve")
d.line([410,600,410,400],fill=col,width=lw)
# 向下箭头
d.line([560,380,560,640],fill=col,width=lw)
d.line([470,560,560,660],fill=col,width=lw, joint="curve")
d.line([650,560,560,660],fill=col,width=lw, joint="curve")
img.save("build/icon.png")
# iconset
os.makedirs("build/icon.iconset",exist_ok=True)
sizes=[(16,"16x16"),(32,"16x16@2x"),(32,"32x32"),(64,"32x32@2x"),(128,"128x128"),(256,"128x128@2x"),(256,"256x256"),(512,"256x256@2x"),(512,"512x512"),(1024,"512x512@2x")]
for px,name in sizes:
    img.resize((px,px),Image.LANCZOS).save(f"build/icon.iconset/icon_{name}.png")
print("icon.png + iconset generated")
