// Hırvatistan: Dubrovnik surları, kırmızı çatılar, Adriyatik
include <country_common.scad>
tt_file = "country_croatia";
croatia_color = "#18365A"; croatia_text = [["HIRVATİSTAN",80,5.7]];
module croatia_far() { water(6,5,2.8); peak(-14,24,64,33); peak(40,24,60,28); }
module croatia_mid() {
    for(p=[[-30,8,33],[-20,8,36],[-10,9,38],[14,9,37],[24,8,35],[34,9,33]]) house(p[0],16,p[1],p[2]-16,4.4);
    box(2,16,5.4,38); half(2,54,2.7,1); box(2,56,0.8,3.4);          // çan kulesi
    dome(-15,40.5,4,0.9);
    // yelkenli
    polygon([[43,14],[56,14],[54,10.6],[45,10.6]]); polygon([[49.2,15],[49.2,31],[55.4,15.6]]); polygon([[48.2,15.6],[48.2,28],[43.4,15.6]]);
}
module battlement(u0,u1,v) for(u=[u0:3.4:u1]) translate([u,v]) square([1.9,1.9]);
module croatia_main() {
    // Minčeta tipi yuvarlak kule
    trap(-31,12,15,13,28); box(-31,39.5,16,5); battlement(-39,-25,44.4); box(-31,44,8,7); battlement(-35,-28,50.9);
    // sur duvarı ve köşe burçları
    box(3,6,66,23); battlement(-22,32,28.9);
    trap(12,10,12,10,24); battlement(6.6,16.4,33.9); trap(35,10,14,12,22); battlement(28.8,40,31.9);
    polygon([[-48,5],[-46,13],[-36,15],[-20,12],[0,14],[20,14],[36,14],[43,9],[40,5]]);
}
module croatia_cut() {
    box(-31,38.6,17,0.8); for(u=[-36,-32.7,-29.3,-26]) archw(u,40.4,1.4,2.8); archw(-31,26,1.6,5);
    box(-2,25.4,48,0.7); for(u=[-18,-11,-4,3,22]) archw(u,18.4,1.6,4.4); archw(12,22,1.6,5); archw(35,20,1.6,5);
    box(12,30.4,12,0.7); box(35,28.6,14,0.7);
}
if (tt_file == "country_croatia") art_preview() { croatia_far(); croatia_mid(); croatia_main(); croatia_cut(); }
