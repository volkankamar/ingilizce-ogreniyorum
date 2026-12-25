// Karadağ: Kotor Körfezi - fiyort dağları, adadaki kilise, surlar
include <country_common.scad>
tt_file = "country_montenegro";
montenegro_color = "#3B1F2E"; montenegro_text = [["KARADAĞ",82,7.2]];
module montenegro_far() {
    difference() { union() { peak(-24,20,62,48); peak(34,20,66,45); }
        snow(-24,19.6,66,45); snow(34,19.6,70,42); }
}
module montenegro_mid() {
    polygon([[-52,20],[-42,34],[-34,31],[-26,38],[-18,30],[-8,26],[2,20]]);
    polygon([[60,20],[54,38],[46,33],[38,41],[30,31],[20,25],[12,20]]);
    water(5,5,3.1);
}
module montenegro_main() {
    // körfez adası ve kilise
    polygon([[-22,12],[-18,17],[34,17],[38,12],[30,9.5],[-14,9.5]]);
    box(2,16.5,17,12); translate([2,28.4]) polygon([[-9.6,0],[9.6,0],[7,4],[-7,4]]); dome(2,33.6,5.6,1); box(2,31.5,9,3);
    box(17,16.5,8,28); box(17,44,9.4,1.6); half(17,45.5,3.6,1.15); box(17,49,0.9,5); box(17,51,3,0.8);
    house(-11.5,16.5,8,7.5,3.6); house(26.6,16.5,8.4,8,3.6);
    // kıyıdaki sur
    translate([-41,9]) { polygon([[-6,-4],[-6,19],[4,15],[10,8],[14,-1],[12,-4]]); }
}
module montenegro_cut() {
    archw(2,18,3.6,7); for(s=[-1,1]) archw(2+s*5.6,20.4,1.7,4.4); box(2,28,18,0.7); 
    archw(15.3,37,1.9,5); archw(18.7,37,1.9,5); archw(17,27,1.7,5); box(17,35,8.4,0.7); archw(17,17.6,2.4,5);
    archw(-11.5,17.6,2,4); archw(26.6,17.6,2,4);
    for(i=[0:2]) translate([-46+i*0.2,13+i*4]) square([10-i*2.4,0.8]);
}
if (tt_file == "country_montenegro") art_preview() { montenegro_far(); montenegro_mid(); montenegro_main(); montenegro_cut(); }
