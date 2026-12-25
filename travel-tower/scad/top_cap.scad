// top_cap.scad - Üst kapak ve lacivert madalyon
include <parameters.scad>
include <compass_emblem.scad>
tt_file = "top_cap";

module top_cap() difference() {
    union() {
        translate([0,0,z_cap]) cylinder(r=R_gr_i, h=groove_depth+1);
        translate([0,0,z_cap+groove_depth]) cylinder(r=R_out, h=cap_t-1.6);
        translate([0,0,z_cap_top-1.6-eps]) cylinder(r1=R_out, r2=R_out-0.5, h=1.0);
        translate([0,0,z_cap_top-0.6-2*eps]) cylinder(r1=R_out-0.5, r2=R_out-1.1, h=0.6+2*eps);
        translate([0,0,z_cap-bushing_flange+0.2]) cylinder(r=10, h=3);     // burç yığınına basan göbek
    }
    // arka duvarın üst ucunun oturduğu basamak
    ring3d(R_fix_i-0.25, R_gr_i+0.01, z_cap-1, z_wall_top, wall_half-0.6, 360-wall_half+0.6);
    translate([0,0,z_cap-5]) linear_extrude(z_core1-z_cap+5) hexagon(core_af+2*core_fit);
    translate([0,0,z_cap]) cylinder(d=m4_clear, h=20, $fn=32);
    translate([0,0,z_cap_top-2.6]) cylinder(d=m4_head, h=5, $fn=48);
    for (a=medallion_pegs) translate([20*cos(a),20*sin(a),z_cap_top-3]) cylinder(d=4.2, h=5, $fn=32);
    // madalyonu kaldırmak için tırnak oyuğu (arkada)
    translate([-4,26,z_cap_top-0.8]) cube([8,7,2]);
}
if (tt_file == "top_cap") { top_cap(); medallion(); compass_emblem(); }
