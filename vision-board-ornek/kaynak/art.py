import math
T,B,C,S,G,M,N,W='#C8553D','#F2C6B4','#FBF1E4','#8FAE93','#2F4A3F','#E3A73F','#26364D','#fff'
def P(d,f='none',s=None,w=0,x=''):return f'<path d="{d}" fill="{f}" '+(f'stroke="{s}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" ' if s else '')+x+'/>'
def R(x,y,w,h,r,f,e=''):return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{f}" {e}/>'
def O(x,y,r,f,e=''):return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{f}" {e}/>'
def X(x,y,t,z,f,c,e=''):return f'<text x="{x}" y="{y}" font-family="{f}" font-size="{z}" fill="{c}" text-anchor="middle" {e}>{t}</text>'
def heart(x,y,k,f):return f'<path transform="translate({x} {y}) scale({k})" d="M0 9C-13 0-10-9-5-9C-2-9 0-7 0-5C0-7 2-9 5-9C10-9 13 0 0 9Z" fill="{f}"/>'
def star(x,y,k,f):return f'<path transform="translate({x} {y}) scale({k})" d="M0-5Q.8-.8 5 0Q.8.8 0 5Q-.8.8-5 0Q-.8-.8 0-5Z" fill="{f}"/>'
def leaf(x,y,a,l,w,f,v):return f'<g transform="translate({x} {y}) rotate({a})">'+P(f'M0 0C{-w} {-l*.35} {-w*.8} {-l*.75} 0 {-l}C{w*.8} {-l*.75} {w} {-l*.35} 0 0Z',f)+P(f'M0 -1V{-l*.8}','none',v,.45)+'</g>'
def clip(i,shape,body):return f'<clipPath id="{i}">{shape}</clipPath><g clip-path="url(#{i})">{body}</g>'
A=[]
def add(n,x,y,s):A.append((n,x,y,s))
# dünya
g=O(0,2,18,'#8DB8C4')+clip('gl',O(0,2,18,W),
 P('M-20-8C-12-16-4-15-3-9C-2-4-8-4-7 1C-6 5-11 7-14 4C-17 2-20 2-22 0Z',S)+P('M3-17C10-17 17-12 19-6C14-3 11-7 8-4C5-2 8 2 12 3C15 5 13 12 9 15C5 16 5 10 3 7C0 4 1-2 3-5C5-9 1-12 3-17Z',S)+P('M-12 12C-7 9-3 12-4 16C-5 20-12 20-14 17Z',S)+P('M8-16A19 19 0 0 1 4 20A24 24 0 0 0 20 2Z',N,x='opacity=".12"'))
g+=P('M-13 12C-6 13.5 10 8 19-11','none',W,1.1,'stroke-dasharray="2.2 2.4"')
g+='<g transform="translate(20 -14) rotate(32) scale(1.15)">'+P('M0-9C1.6-9 2-6 2-4L10 2V4.5L2 2.5L1.4 7L4 9V10.5L0 9.6L-4 10.5V9L-1.4 7L-2 2.5L-10 4.5V2L-2-4C-2-6-1.6-9 0-9Z',T)+O(0,-5.6,.8,C)+'</g>'
add('dunya',38,36,g)
# 2027
g=R(-26,-19,52,38,8,T)+R(-24,-17,48,34,6.5,'none',f'stroke="{B}" stroke-width=".5"')+X(0,1.5,'2027','19.5','dms',C)+X(0,11.5,'benim yılım','8.6','pac',M)
add('2027',105,36,g)
# ev
g=R(8,-19,5,11,.6,T)+R(-16,-5,32,23,1,C)+R(-16,-5,32,3,0,B)+P('M-21-3L0-21L21-3Z',T,T,1.6)+O(0,-10,3,C)+P('M0-13V-7M-3-10H3','none',T,.6)
g+=P('M-4 18V7A4 4 0 0 1 4 7V18Z',G)+O(2.3,12,.6,M)
for x in(-13,7):g+=R(x,2,6,8,.7,'#8DB8C4')+P(f'M{x+3} 2V10M{x} 6H{x+6}','none',W,.7)+R(x-.7,10,7.4,1.6,.4,T)
g+=''.join(O(x,y,r,c) for x,y,r,c in[(-19,15,4.2,S),(-15,16.5,3,G),(19,15,4.2,S),(15,16.5,3,G)])+R(-24,18,48,2,1,G)
add('ev',172,36,g)
# hayal et
g=P('M-25 24V-3A25 23 0 0 1 25-3V24Z',G)+P('M-23 22V-3A23 21 0 0 1 23-3V22Z','none',M,.5)
g+=X(0,-6,'Hayal et','9.6','pac',C)+X(0,5.5,'inan','9.6','pac',M)+X(0,17,'başar','9.6','pac',B)+star(0,-19,.8,M)
add('hayal',38,96,g)
# fotoğraf makinesi
g=P('M-9-13L-6.5-18H6.5L9-13Z',N)+R(-17,-15.5,6,4,1,T)+R(-23,-13,46,30,4.5,N)+R(-23,-5,46,15,0,B)+O(0,2,12.5,C)+O(0,2,10.5,N)+O(0,2,7.5,'#3F5F7A')+O(0,2,4,N)+O(-3,-1.5,1.8,W,'opacity=".85"')+R(13,-10.5,7,3.6,.9,C)+O(-18,-9,1.3,M)+heart(17.5,2.5,.25,T)
add('kamera',105,96,g)
# para bitkisi
g=P('M0 4V-14','none',G,1.3)+leaf(0,-1,-62,14,5,S,G)+leaf(0,-1,62,14,5,S,G)+leaf(0,-7,-38,13,4.6,G,S)+leaf(0,-7,38,13,4.6,G,S)
g+=O(0,-18,6,M)+O(0,-18,4.6,'none','stroke="#fff" stroke-width=".5"')+X(0,-15,'₺','8','pop',W)
g+=P('M-12 6H12L9 22H-9Z',T)+R(-14,2.5,28,5,1.2,'#B24731')+P('M-10.7 13H10.7M-10 16.5H10','none',B,.7)
for i in range(3):g+=R(13,19-3*i,11,2.6,1.2,M,'stroke="#B9801F" stroke-width=".35"')
g+=R(-23,19.4,9,2.6,1.2,M,'stroke="#B9801F" stroke-width=".35"')
add('para',172,96,g)
# lotus
g=O(0,-3,20,B)+O(0,-6,8.5,M)+''.join(P(f'M0-16.5V-19.5','none',M,.9,f'transform="rotate({a} 0 -6)"') for a in range(-80,81,20))
g+=''.join(leaf(0,14,a,l,w,f,C) for a,l,w,f in[(-72,22,7,'#DD8068'),(72,22,7,'#DD8068'),(-40,22,7.5,T),(40,22,7.5,T),(0,23,8,'#DD8068')])+P('M-17 17.5Q0 13 17 17.5M-10 20.5Q0 18 10 20.5','none',S,1.1)
add('lotus',38,156,g)
# bolluk
g=O(0,0,23,M)+''.join(O(23*math.cos(a*math.pi/12),23*math.sin(a*math.pi/12),3.1,M) for a in range(24))+O(0,0,21.5,C)+O(0,0,20.3,'none',f'stroke="{T}" stroke-width=".45" stroke-dasharray=".1 1.3" stroke-linecap="round"')
g+=X(0,-2.2,'Bolluk','11','dms',G)+X(0,9.3,'bereket','9.4','pac',T)
g+=leaf(0,-11.3,-55,6,2.4,S,G)+leaf(0,-11.3,55,6,2.4,S,G)+leaf(0,-11.3,0,6,2.4,S,G)+heart(0,15.2,.24,T)
add('bolluk',105,156,g)
# kitap kahve
g=R(-21,14,42,7,1.4,N)+R(-19,15.5,40,4,.4,C)+R(-18,7,38,7,1.4,T)+R(-16,8.5,36,4,.4,C)+R(-20,0,37,7,1.4,S)+R(-18,1.5,35,4,.4,C)
g+=P('M9-13H12A4.5 4.5 0 0 1 12-4H8','none',M,2)+P('M-11-15H10V-8A8 8 0 0 1 2 0H-3A8 8 0 0 1-11-8Z',M)+f'<ellipse cx="-.5" cy="-15" rx="10.5" ry="2" fill="#6B3F2A"/>'+heart(-.5,-7,.36,C)
g+=P('M-4-19Q-6-21-4-23M2-19Q0-21 2-23','none',B,1.3)
add('kitap',172,156,g)
# önce ben
g=heart(0,0,2.45,T)+X(0,-1.5,'önce','11.5','pac',C)+X(0,10,'ben','11.5','pac',C)
g+=star(19,-19,.65,M)
add('onceben',38,216,g)
# bavul
g=P('M-7-14V-21H7V-14','none',N,2)+R(-21,-14,42,33,4.5,S)+R(-14,-14,4,33,0,G)+R(10,-14,4,33,0,G)+R(-14.6,-4,5.2,3.6,.7,M)+R(9.4,-4,5.2,3.6,.7,M)+R(-17,19,6,2.6,1,N)+R(11,19,6,2.6,1,N)
g+=f'<g transform="rotate(-8)">'+R(-8,-8,16,10,1.2,C)+X(0,-1.2,'PARİS','4.6','pop',T)+'</g>'+O(3,10,5,B)+heart(3,10,.32,T)
add('bavul',105,216,g)
# gökkuşağı
g=''.join(P(f'M{-r} 12A{r} {r} 0 0 1 {r} 12','none',c,4.3) for r,c in[(19,T),(14.8,M),(10.6,B),(6.4,S)])
for x in(-13,13):g+=''.join(O(x+a,12+b,r,'#DCEAEE') for a,b,r in[(-5,2,4.2),(0,-1,5.4),(5,2,4.2)])+R(x-8.5,12,17,6.2,3.1,'#DCEAEE')
add('gokkusagi',172,214,g)
# kelimeler
w=[('aşk',T,C,27),('sağlık',S,G,33),('huzur',N,C,33),('şükür',M,N,33),('başarı',B,T,33)]
x=11
for t,b,c,l in w:
 add('k_'+t,x+l/2,257,R(-l/2,-7,l,14,7,b)+X(0,2.7,t,'8.6','pac',c));x+=l+7.3
w=[('yeni ev',G,C),('seyahat',B,N),('hayalimdeki iş',T,C),('mutlu aile',M,N)]
for (t,b,c),x,l in zip(w,(27,69,118,170),(34,36,48,42)):add('e_'+t,x,280,R(-l/2,-5,l,10,1.5,b)+X(0,1.7,t.replace('i','İ').replace('ı','I').upper(),'4.6','pop',c))
