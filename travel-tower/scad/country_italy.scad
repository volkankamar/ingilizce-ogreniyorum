// İtalya: Kolezyum, eğik kule, Toskana servileri
include <country_common.scad>
tt_file = "country_italy";
italy_color = "#1D3A2C"; italy_text = [["İTALYA",80,8.6]];
module cypress(u,v,w,h) translate([u,v+h/2]) scale([w/h,1]) circle(h/2,$fn=32);
module italy_far() { peak(-26,18,46,30); peak(30,18,60,36); for(i=[0:3]) wave(-52,60,6+i*3,0.5,22,1); }
module italy_mid() {
    translate([41,15]) rotate(-5) { box(0,0,8,38); box(0,38,6,5); half(0,43,3,0.7); }
    for(p=[[-44,4,17],[33,4,20],[50,4.4,23],[56,3.6,17]]) cypress(p[0],14,p[1],p[2]);
    plane(28,65,0.85); trail(-8,60,23,64,-3);
}
module italy_main() {
    // Kolezyum: sol tam yükseklik, sağda yıkık dış halka
    polygon([[-39,13],[-40,50],[-31,53],[-16,54.5],[-4,54],[-2,50],[2,49.6],[4,44.5],[9,44],[11,40],[17,39.6],[22,38.8],[26,37],[26,13]]);
    polygon([[-48,4],[-48,14],[58,16],[58,4]]);
}
module italy_cut() {
    for(r=[0:2]) for(i=[0:8]) let(u=-35.4+i*7.0) if(r<2 || u<2) archw(u,16+r*11.4,3.6,8);
    for(i=[0:4]) box(-35.4+i*7.0,48.3,1.6,2.2);
    for(h=[25.4,36.8,46.6]) box(-7,h,68,0.8);
}
if (tt_file == "country_italy") art_preview() { italy_far(); italy_mid(); italy_main(); italy_cut(); }
