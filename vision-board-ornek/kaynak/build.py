import subprocess,cv2,numpy as np,json
from shapely.geometry import Polygon
from shapely.ops import unary_union
from art import A
K=12
css='<style>@page{size:210mm 297mm;margin:0}*{margin:0}svg{display:block}'+''.join(f'@font-face{{font-family:{n};src:url(f/{n}.ttf)}}' for n in('dms','pac','pop'))+'</style>'
def html(fn,body):
 open(fn,'w').write(f'<!doctype html><meta charset=utf-8>{css}<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 210 297">{body}</svg>')
art=[f'<g transform="translate({x} {y})">{s}</g>' for _,x,y,s in A]
html('raw.html',''.join(art))
def shot():subprocess.run(['node','r.js'],check=True)
open('r.js','w').write('''const{chromium}=require('playwright'),fs=require('fs');(async()=>{const b=await chromium.launch();
for(const f of ['raw','sayfa','kesimli','kesim']){if(!fs.existsSync(f+'.html'))continue;
const p=await b.newPage({viewport:{width:794,height:1123},deviceScaleFactor:3.125});await p.goto('file://'+process.cwd()+'/'+f+'.html');await p.evaluate(()=>document.fonts.ready);
await p.screenshot({path:f+'.png',omitBackground:true});await p.pdf({path:f+'.pdf',preferCSSPageSize:true,printBackground:true,pageRanges:'1'})}
await b.close()})()''')
shot()
a=cv2.imread('raw.png',-1)[:,:,3];sc=a.shape[1]/(794*25.4/96)
cs,_=cv2.findContours((a>100).astype('uint8'),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
u=unary_union([Polygon(c[:,0]/sc).buffer(0) for c in cs if len(c)>8])
hi=[p for p in u.geoms if p.centroid.y<245];lo=[p for p in u.geoms if p.centroid.y>=245]
g=unary_union([unary_union(hi).buffer(4).buffer(-1.8).buffer(-1).buffer(1),unary_union(lo).buffer(2.2)])
ps=[Polygon(p.exterior).simplify(.03) for p in g.geoms]
print(len(A),'sticker',len(ps),'kontur; min aralik',min(p.distance(q) for i,p in enumerate(ps) for q in ps[:i]),'sinir',unary_union(ps).bounds)
d=''.join('M'+'L'.join(f'{x:.2f} {y:.2f}' for x,y in p.exterior.coords[:-1])+'Z' for p in ps)
wh=f'<path d="{d}" fill="#fff"/>';cut=lambda c,w:f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}"/>'
html('sayfa.html',wh+''.join(art));html('kesimli.html',wh+''.join(art)+cut('#B8B8B8',.2));html('kesim.html',cut('#FF00FF',.25))
open('kesim.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 210 297">{cut("#FF00FF",.25)}</svg>')
shot()
im=cv2.imread('kesimli.png',-1).astype(float);al=im[:,:,3:]/255
cv2.imwrite('onizleme.png',(im[:,:,:3]*al+np.array([226,232,236])*(1-al)).astype('uint8'))
print(im.shape)
