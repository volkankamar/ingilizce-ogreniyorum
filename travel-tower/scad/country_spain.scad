// İspanya: Barselona - kule demeti, mozaik teras, palmiyeler (özgün yorum)
include <country_common.scad>
tt_file = "country_spain";
spain_color = "#5A2A18"; spain_text = [["İSPANYA",82.5,7]];
module spire(u,v,w,h) { translate([u,v]) polygon(concat([for(i=[0:12]) let(t=i/12) [-w/2*pow(1-t*t,0.75)-0.45,h*t]],[for(i=[12:-1:0]) let(t=i/12) [w/2*pow(1-t*t,0.75)+0.45,h*t]])); disc(u,v+h+0.6,1.5); translate([u,v+h+0.6]) for(a=[0,45,90,135]) rotate(a) square([4.4,0.8],center=true); }
module palm(u,v,h) { translate([u,v]) { polygon([[-1,0],[1,0],[0.6,h],[-0.6,h]]); translate([0,h]) for(a=[-20,25,65,115,155,200]) rotate(a) polygon([[0,-0.6],[5,1.2],[8,-0.6],[4.6,0],[0,0.6]]); } }
module spain_far() { peak(-30,16,44,26); peak(44,16,46,30); disc(-24,62,5); water(5,4,3); }
module spain_mid() {
    spire(-3,20,7,40); spire(16,20,7,40); spire(6.5,30,9,40);
    palm(-37,14,20); palm(45,14,24); palm(53,14,17);
    house(33,14,10,16,4);
}
module spain_main() {
    spire(-10,14,7.4,42); spire(1.6,14,7.4,46); spire(11.6,14,7.4,46); spire(23,14,7.4,42);
    box(6.5,9,40.4,18); translate([6.5,26.9]) polygon([[-11,0],[11,0],[0,13]]);
    // dalgalı mozaik teras
    polygon(concat([[-48,4]],[for(i=[0:36]) let(u=-48+i*106/36) [u,14.5+1.9*sin(u*360/17)]],[[58,4]]));
}
module spain_cut() {
    for(p=[[-10,34],[1.6,38],[11.6,38],[23,34]]) for(j=[0:3]) for(s=[-1,1]) box(p[0]+s*1.35,p[1]-8+j*4.4,1.1,2.8);
    for(u=[-5,6.5,18]) gothic(u,17.4,5,9.5); translate([6.5,31.4]) circle(2.2,$fn=32);
    wave(-52,60,10.2,1.7,17,0.8);
    for(i=[0:11]) translate([-42+i*8.5,7.1+(i%2)*0.6]) rotate(45) square(1.9,center=true);
}
if (tt_file == "country_spain") art_preview() { spain_far(); spain_mid(); spain_main(); spain_cut(); }
