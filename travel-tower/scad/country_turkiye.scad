// Türkiye: Galata Kulesi, Kapadokya (peribacaları, balonlar), İstanbul silüeti
include <country_common.scad>
tt_file = "country_turkiye";
turkiye_color = "#5E1B1F"; turkiye_text = [["TÜRKİYE",80,8]];
module balloon(u,v,r) { translate([u,v]) { circle(r,$fn=40); polygon([[-r*0.82,-r*0.57],[r*0.82,-r*0.57],[r*0.25,-r*1.45],[-r*0.25,-r*1.45]]); translate([-r*0.28,-r*2]) square([r*0.56,r*0.42]); translate([-r*0.2,-r*1.7]) square([0.6,0.6]); translate([-0.3,-r*1.8]) square([0.6,r*0.5]); } }
module chimney(u,v,w,h) translate([u,v]) difference() {      // peribacası: şişkin gövde, küçük şapka
    union() { polygon([[-w*0.5,0],[-w*0.44,h*0.25],[-w*0.3,h*0.55],[-w*0.17,h*0.8],[w*0.17,h*0.8],[w*0.3,h*0.55],[w*0.44,h*0.25],[w*0.5,0]]);
        translate([0,h*0.79]) scale([w*0.26,h*0.2]) intersection() { circle(1,$fn=32); translate([-1,0]) square([2,1]); } }
    archw(-w*0.12,h*0.3,1.5,3); if (h>21) archw(w*0.13,h*0.48,1.3,2.6);
}
module turkiye_far() { water(6,4); peak(44,18,46,24); peak(-30,18,36,18); }
module turkiye_mid() {
    // Kapadokya sağda, balonlar gökte
    chimney(36,16,9,22); chimney(44,16,10,29); chimney(52,16,9,20);
    difference() { union() { balloon(39,62,5.2); balloon(-24,59,4.4); balloon(52,56,3.4); }
        for(p=[[39,62,5.2],[-24,59,4.4]]) for(s=[-1,1]) translate([p[0]+s*p[2]*0.36-0.35,p[1]-p[2]]) square([0.7,p[2]*2]); }
    for(p=[[-41,7,10],[-1,7,11],[27,6,12]]) house(p[0],16,p[1],p[2],3);
}
module turkiye_main() {
    // Galata Kulesi
    box(17,14,11,33); box(17,46,13.6,3); box(17,49,10.4,5.4); tri(17,54.3,13,12); box(17,65,0.9,3.4);
    // Osmanlı camisi
    box(-20,14,26,10); dome(-20,30,8.4); box(-20,23,18,7.2); half(-31,24,4.4); half(-9,24,4.4);
    half(-27.5,27.4,3.4); half(-12.5,27.4,3.4);
    minaret(-36,14,38); minaret(-4,14,38);
    polygon([[-48,4],[-47,13],[-34,15.5],[58,17],[58,12],[30,13],[10,11],[-10,12],[-30,10],[-38,4]]);
}
module turkiye_cut() {
    for(u=[13.8,17,20.2]) { archw(u,40,1.4,3.6); archw(u,50.3,1.4,3); }
    archw(17,30,1.6,4); archw(17,17,3,6.5); box(17,37.6,11.2,0.7);
    for(u=[-29,-24.5,-20,-15.5,-11]) archw(u,15.4,2,5);
    box(-20,22.6,27,0.7); for(u=[-25,-21.7,-18.3,-15]) archw(u,25.3,1.3,3); box(-20,29.7,17,0.7);
}
if (tt_file == "country_turkiye") art_preview() { turkiye_far(); turkiye_mid(); turkiye_main(); turkiye_cut(); }
