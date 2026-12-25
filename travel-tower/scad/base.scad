// base.scad - Taban: kapak kanalı, mandal yuvaları, çekmece kayma düzlemi
include <parameters.scad>
include <closing_mechanism.scad>
tt_file = "base";

base_screws = [[33,-12],[-33,-12],[15,30],[-15,30]];

module base_part() difference() {
    union() {
        cylinder(r1=R_out-0.8, r2=R_out, h=0.8);
        translate([0,0,0.8-eps]) cylinder(r=R_out, h=base_floor-0.8+eps);
        cylinder(r=R_gr_i, h=z_base);
    }
    for (p=base_screws) translate([p[0],p[1],-eps]) {
        cylinder(d=m3_clear, h=z_base+1, $fn=32);
        cylinder(d=m3_head, h=3, $fn=48);
    }
    if (cover_mechanism == "rotary_detent")
        for (s=[1,-1]) latch_pocket(s);
}
if (tt_file == "base") base_part();
