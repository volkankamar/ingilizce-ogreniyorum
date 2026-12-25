// Almanya: Brandenburg Kapısı, Berlin silüeti (televizyon kulesi, kubbe)
include <country_common.scad>
tt_file = "country_germany";
germany_color = "#24272C"; germany_text = [["ALMANYA",81,6.8]];
module germany_far() { for(p=[[-44,6,18],[-37,6,26],[-29,8,21],[38,7,24],[46,7,30],[54,7,20]]) box(p[0],12,p[1],p[2]); cloud(-25,54,4.2); }
module germany_mid() {
    box(42,12,2.2,34); disc(42,47,4.2); trap(42,50,2,0.9,14); box(42,44.6,9.6,1.2);     // televizyon kulesi
    box(-35,12,15,20); box(-35,31,10,4); dome(-35,35,5.4,1.15); half(-41.5,32,2,1.3); half(-28.5,32,2,1.3);  // kubbeli katedral
    for(p=[[52,15],[56.6,13]]) { box(p[0],12,1.4,6); disc(p[0],p[1]+7,4); }
}
module quadriga(u,v) translate([u,v]) {
    box(0,0,16,1.8);
    for(i=[-1.5:1:1.5]) translate([i*3.4,1.6]) polygon([[-1.2,0],[-0.5,0],[-0.3,2],[0.5,2],[0.7,0],[1.4,0],[1.2,3.4],[1.5,5.4],[0.6,6],[0,4.4],[-1.2,3.8]]);
    box(0,5,2,6); disc(0,12,1.3); translate([0.9,3]) square([0.9,12.4]); translate([1.35,15.4]) circle(1.5,$fn=20);
    polygon([[-0.6,10],[-5,11.6],[-4,8.4],[-0.6,7.6]]); 
}
module germany_main() {
    for(i=[0:5]) box(-19+i*10,14,4,23);
    box(6,36.6,58,3.4); box(6,39.8,61,1.4); box(6,41,50,5); trap(6,45.9,46,30,3); quadriga(6,48.6);
    box(6,11,60,3.4); for(u=[-22.6,34.6]) box(u,14,3.6,16);
    polygon([[-48,4],[-46,12],[58,12],[58,4]]);
}
module germany_cut() {
    for(i=[0:5]) for(s=[-1,1]) box(-19+i*10+s*0.75,16.4,0.6,17.4); box(6,38.2,59,0.6);
    for(i=[0:7]) box(-15+i*6,42.4,3.4,2.2);
    for(i=[-4:4]) translate([6+i*3.2,3]) polygon([[0,0],[0.8,0],[0.8+i*2.4,8],[i*2.4,8]]);
}
if (tt_file == "country_germany") art_preview() { germany_far(); germany_mid(); germany_main(); germany_cut(); }
