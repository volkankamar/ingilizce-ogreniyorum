// Yunanistan: Santorini - mavi kubbeler, basamaklı beyaz evler, yel değirmeni
include <country_common.scad>
tt_file = "country_greece";
greece_color = "#1C3F6B"; greece_text = [["YUNANİSTAN",80,6]];
module greece_far() { water(6,5,3); peak(34,20,70,20); disc(-22,62,5); }
module greece_mid() {
    // yel değirmeni
    trap(-33,24,10,8,17); half(-33,41,4.6,0.9);
    translate([-33,43]) for(a=[20:45:340]) rotate(a) { translate([0,-0.4]) square([10,0.8]); translate([5,0]) polygon([[0,0],[5,0],[4.6,2],[0.4,1.4]]); }
    for(p=[[-6,9,34],[20,10,30],[38,9,33],[52,9,26]]) box(p[0],12,p[1],p[2]);
    dome(38,45,4,0.9);
}
module greece_main() {
    // ana kilise
    box(6,14,20,22); box(6,35,16,4); dome(6,39,8,0.95); box(6,47.5,0.9,5); box(6,49.6,3.2,0.9);
    // çan kulesi
    difference() { box(26,14,11,34); archw(23.4,37,2.6,6.4); archw(28.6,37,2.6,6.4); archw(26,29,2.8,6); }
    half(26,48,3.4,0.8); box(26,50,0.8,4.4); box(26,51.6,2.6,0.8);
    // teraslar
    for(p=[[-14,14,17],[-27,13,12],[42,14,17],[54,9,13],[-40,12,10]]) box(p[0],8,p[1],p[2]);
    half(-14,25,5,0.8); half(42,25,5,0.8);
    polygon([[-48,4],[-47,14],[-30,16],[58,16],[58,9],[30,8],[0,10],[-30,7],[-38,4]]);
}
module greece_cut() {
    archw(6,16.5,4.4,10); for(s=[-1,1]) archw(6+s*7,20,2.2,5.4); box(6,38.4,17,0.8); for(s=[-1,0,1]) box(6+s*5,35.8,1.2,1.8);
    for(u=[-16.6,-11.4,39.4,44.6]) archw(u,17.6,1.8,4.4); for(u=[-29,-25,54]) archw(u,17.2-3,1.6,3.6);
    for(k=[-1,0,1]) translate([6+k*3.6,39.6]) rotate(-k*14) translate([-0.35,0]) square([0.7,6.4]);
    archw(26,17,3,6.4);
}
if (tt_file == "country_greece") art_preview() { greece_far(); greece_mid(); greece_main(); greece_cut(); }
