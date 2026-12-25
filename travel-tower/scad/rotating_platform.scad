// rotating_platform.scad - Döner kat: disk + üç yüzlü tambur (tek parça)
// Bütün katlar AYNI parçadır; her biri kendi sabit burcuna oturur.
include <parameters.scad>
include <photo_frame.scad>
tt_file = "rotating_platform";

R_disc = R_sweep - 2.0;          // altın kenar halkasının iç ölçüsü
hub_h  = rotor_h - floor_gap - bushing_flange - 0.4;

module drum2d(d=0) intersection() {
    circle(r=(frame_back-d)*2, $fn=3);
    circle(r=norm([frame_w/2, frame_back])-d);
}
// Üçgenin düz yüzleri phi = 0, 120, 240'a bakar
module rotor_part() difference() {
    union() {
        cylinder(r=R_disc, h=disc_t);
        linear_extrude(rotor_h, convexity=8) difference() {
            rotate(-30) drum2d(); rotate(-30) drum2d(drum_wall);
        }
        cylinder(r=use_ball_bearing ? bearing_od/2+2.2 : R_journal+3, h=hub_h);
        for (a=[60,180,300]) rotate(a) translate([-1,-(R_disc-3),0]) cube([2, R_disc-3-R_journal-1, hub_h-6]);
    }
    translate([0,0,-1]) cylinder(r=R_journal+mech_tolerance, h=rotor_h+2);
    translate([0,0,-eps]) cylinder(r1=R_journal+mech_tolerance+0.6, r2=R_journal+mech_tolerance, h=0.6);
    if (use_ball_bearing) {
        translate([0,0,-eps]) cylinder(d=bearing_od+0.15, h=bearing_w);
        translate([0,0,bearing_w-2*eps]) cylinder(r1=bearing_od/2, r2=R_journal+mech_tolerance, h=bearing_od/2-R_journal);
    }
    for (a=[0,120,240]) rotate(a) {
        frame_tongues(0.25);
        frame_hooks(0.3);
    }
}
module platform_ring() difference() {
    cylinder(r=R_sweep, h=disc_t);
    translate([0,0,-1]) cylinder(r=R_disc+0.1, h=disc_t+2);
}
if (tt_file == "rotating_platform") { color(c_ivory) rotor_part(); color(c_gold) platform_ring(); }
