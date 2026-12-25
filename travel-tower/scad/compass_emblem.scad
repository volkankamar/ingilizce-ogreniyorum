// compass_emblem.scad - Madalyon, altın halka ve pusula yıldızı (özgün geometri)
include <parameters.scad>
tt_file = "compass_emblem";

medallion_pegs = [30,150,270];
R_medal = 29;
module star2d(n, r1, r2) polygon([for (i=[0:2*n-1]) let(a=90+i*180/n, r=i%2==0?r1:r2) [r*cos(a), r*sin(a)]]);

module medallion() translate([0,0,z_cap_top]) difference() {
    union() {
        cylinder(r=R_medal, h=medallion_t);
        for (a=medallion_pegs) translate([20*cos(a),20*sin(a),-2.6]) {
            cylinder(d=4.05, h=2.7, $fn=32);
        }
    }
    translate([0,0,medallion_t-0.4]) linear_extrude(1) ring2d(25.6, 26.4);
    // pusula konumlama yuvası
    translate([0,0,medallion_t-0.6]) cylinder(r=3.1, h=1, $fn=6);
}
module medallion_ring() translate([0,0,z_cap_top]) difference() {
    cylinder(r=R_medal+1.7, h=medallion_t+0.5);
    translate([0,0,-1]) cylinder(r=R_medal+0.1, h=5);
}
module compass_emblem() translate([0,0,z_cap_top+medallion_t]) {
    linear_extrude(0.6) { star2d(4, 23.5, 6.5); rotate(45) star2d(4, 15.5, 6.5); }
    translate([0,0,0.6-eps]) {
        linear_extrude(compass_h-0.6, scale=0.02) star2d(4, 23.5, 6.5);
        rotate(45) linear_extrude(compass_h-1.1, scale=0.02) star2d(4, 15.5, 6.5);
    }
}
// Pusula düz tabanla basılır; konumlama için ayrı altıgen pim gerekmez, yuva yapıştırıcı cebidir.
if (tt_file == "compass_emblem") { color(c_navy) medallion(); color(c_gold) { medallion_ring(); compass_emblem(); } }
