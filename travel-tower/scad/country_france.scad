// Fransa: Eyfel Kulesi ve Paris silüeti (Zafer Takı, Sacré-Coeur, mansart çatılar)
include <country_common.scad>
tt_file = "country_france";
france_color = "#1B3458"; france_text = [["FRANSA",83,7.6]];
module france_far() { water(6,3); cloud(-25,52,4.4); cloud(39,60,3.8); }
module mansard(u,w,h) { box(u,14,w,h); trap(u,14+h-0.01,w+1,w-2.4,5); box(u+w/4,14+h+4,1.6,3); }
module france_mid() {
    mansard(-41,9,11); mansard(-31,10,15); mansard(-13,8,12);
    mansard(28,9,13); mansard(53,9,13);
    // tepedeki beyaz bazilika
    box(40,14,15,18); dome(40,34,5.2,1.35); box(40,31,8,4); dome(33.6,31.5,2.4,1.4); dome(46.4,31.5,2.4,1.4);
}
module eiffel_side() polygon([[-15,14],[-9.2,14],[-6.6,25],[-4.6,31],[-3.6,31],[-2.0,46],[-0.8,62],[0.01,62],[0.01,71],[-0.7,71],[-1.0,63],[-2.4,56],[-4.6,42],[-7.6,31],[-11,22]]);
module france_main() {
    translate([UC,0]) { mir() eiffel_side(); box(0,30,16.6,2.6); box(0,43,10,2.2); box(0,61.4,4.2,1.6);
        difference() { box(0,22,19,8.5); translate([0,14]) scale([1,1.05]) circle(9.2,$fn=60); }
        polygon([[-4.8,32],[4.8,32],[2.2,44],[-2.2,44]]); polygon([[-2.5,45],[2.5,45],[0.9,62],[-0.9,62]]); }
    // Zafer Takı
    difference() { box(-24,14,15,18); archw(-24,13,5.4,12); }
    polygon([[-48,4],[-48,13],[-10,15],[58,15],[58,11],[20,9.5],[-20,9],[-36,4]]);
}
module france_cut() translate([UC,0]) {
    for(s=[-1,1]) for(i=[0:3]) translate([s*(12.1-i*1.35),16.5+i*3.4]) rotate(s*45) square([3.4,0.65],center=true);
    polygon([[-2.1,34],[2.1,34],[0,41.4]]); 
    for(i=[0:3]) box(0,47+i*3.2,2.6-i*0.4,0.7);
    translate([-24-UC,0]) { box(0,27.5,15.6,0.7); box(0,30,15.6,0.6); }
}
if (tt_file == "country_france") art_preview() { france_far(); france_mid(); france_main(); france_cut(); }
