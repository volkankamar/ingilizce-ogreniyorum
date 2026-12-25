// Bosna-Hersek: Mostar Köprüsü, kuleler, Dinar dağları, Saraybosna mimarisi
include <country_common.scad>
tt_file = "country_bosnia";
bosnia_color = "#17233B"; bosnia_text = [["BOSNA",85,7.6],["HERSEK",74.5,7.6]];

module mostar_tower(u,v,w,h) { trap(u,v,w+1.4,w,h); box(u,v+h-0.01,w+2,2); translate([u,v+h+1.9]) polygon([[-w/2-1.6,0],[w/2+1.6,0],[0,w*0.75]]); }
module bosnia_far() {
    difference() { union() { peak(-20,18,56,44); peak(20,18,50,35); peak(48,18,40,42); }
        snow(-20,17.6,60,41); snow(20,17.6,54,32.5); snow(48,17.6,44,39); }
    water(6,4);
}
module bosnia_mid() {
    // Saraybosna: cami, kubbeler, saat kulesi ve ahşap evler
    minaret(-33,18,36); dome(-24,30,6); box(-24,18,13,12.5); dome(-33.5,22,3.4);
    for(p=[[-39,6,12],[-15.5,6,14],[30,7,14],[38,6,17],[51,7,14]]) house(p[0],18,p[1],p[2],3.6);
    box(45,18,4,28); tri(45,46,5.6,6); minaret(33.8,18,33,2.2);
    plane(39,64,0.95); trail(8,57,34,62.5,-3.4);
}
module bosnia_main() {
    difference() {
        // sırtı kırık tek kemerli köprü
        polygon([[-24,8],[-24,27],[-16,29.5],[UC,37],[26,29.5],[34,27],[34,8]]);
        translate([UC,10]) scale([1,1.16]) circle(15.6,$fn=80);
        translate([-12,0]) square([34,10.1]);
    }
    mostar_tower(-19.5,20,9,21); mostar_tower(-29,9,6.5,19);
    mostar_tower(29.5,20,8.4,17); mostar_tower(38,9,6.4,24);
    // kaya kıyılar
    polygon([[-48,4],[-46,13],[-38,17],[-30,14],[-24,16],[-17,11],[-12,8],[-13,4]]);
    polygon([[58,4],[58,15],[50,17],[42,14],[34,17],[27,11],[23,8],[24,4]]);
}
module bosnia_cut() {
    // korkuluk hattı, kemer taşı çizgisi, pencereler
    for(s=[-1,1]) translate([UC,34.4]) polygon([[0,0],[s*20,-7.2],[s*20,-8],[0,-0.8]]);
    translate([UC,10]) scale([1,1.16]) difference() { circle(18,$fn=80); circle(17.2,$fn=80); translate([-20,-20]) square([40,22]); }
    for(p=[[-19.5,34],[-29,22],[29.5,30],[38,26]]) archw(p[0],p[1],1.6,4);
    for(p=[[-19.5,40.4,10],[29.5,36.4,9.4],[-29,27.4,7.6],[38,32.4,7.4]]) box(p[0],p[1],p[2],0.7);
}
if (tt_file == "country_bosnia") art_preview() { bosnia_far(); bosnia_mid(); bosnia_main(); bosnia_cut(); }
