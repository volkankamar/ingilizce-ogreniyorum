// Japonya: Fuji Dağı, beş katlı pagoda, torii, kiraz çiçekleri
include <country_common.scad>
tt_file = "country_japan";
japan_color = "#33233F"; japan_text = [["JAPONYA",83,7.2]];
module japan_far() {
    difference() { polygon([[-46,18],[-28,33],[-15,49],[-9,56],[-6,55],[-3,56.4],[1,55.4],[4,56],[10,49],[22,33],[44,18]]);
        polygon([[-15.6,48.6],[-11,44],[-8,47],[-4,42],[0,46.6],[4,42.4],[8,46],[10.6,48.4],[10,49.2],[7,47.4],[4,44.6],[0,48.6],[-4,44.4],[-8,49],[-11,46],[-15,49.2]]); }
    disc(-29,62,5.4); for(i=[0:3]) wave(-52,60,5+i*3.2,0.9,12,1);
}
module sakura(u,v,r) translate([u,v]) difference() { for(a=[0:72:288]) rotate(a) translate([r*0.55,0]) circle(r*0.5,$fn=16); circle(r*0.2,$fn=10); }
module japan_mid() {
    // kiraz dalı
    translate([-46,48]) { polygon([[-4,4],[6,1.2],[16,-1],[24,-5.4],[24.4,-4.6],[17,0.6],[7,3],[-4,6.6]]); polygon([[4,1],[9,-7],[10,-6.6],[6.4,2]]); }
    for(p=[[-41,51,3],[-35,47,2.6],[-29,49.6,2.8],[-23,43.6,2.6],[-36.6,40.6,2.6],[-30,43.6,2.0]]) sakura(p[0],p[1],p[2]*1.25);
}
module pagoda_roof(u,v,w,h) translate([u,v]) polygon([[-w/2-1.4,1.5],[-w/2-0.8,-0.2],[-w/2+2,0],[w/2-2,0],[w/2+0.8,-0.2],[w/2+1.4,1.5],[w/2-2.6,h*0.55],[w*0.24,h],[-w*0.24,h],[-w/2+2.6,h*0.55]]);
module japan_main() {
    for(i=[0:4]) { box(30,17+i*9,13-i*1.5,6); pagoda_roof(30,22+i*9,25-i*2.7,4.4); }
    box(30,62.4,1.3,9); for(i=[0:2]) box(30,64.4+i*2,3.2-i*0.6,0.9); box(30,14,19,3.4);
    // torii
    box(-16,12,2.4,20); box(-2,12,2.4,20); box(-9,26,18,2); translate([-9,31]) polygon([[-13,2.8],[-12,0],[12,0],[13,2.8],[0,1.9]]); box(-9,27.5,1.8,4);
    polygon([[-28,4],[-24,12],[-10,13.4],[14,15],[58,15.6],[58,4]]);
}
module japan_cut() for(i=[0:4]) { for(s=[-1,1]) box(30+s*(2.9-i*0.3),17.8+i*9,1.4,3.4); if(i<4) box(30,24.2+i*9,18-i*2.6,0.6); }
if (tt_file == "country_japan") art_preview() { japan_far(); japan_mid(); japan_main(); japan_cut(); }
