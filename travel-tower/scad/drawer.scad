// drawer.scad - Hatıra çekmecesi ve altın tutamak
include <parameters.scad>
tt_file = "drawer";

niche_hw = 13; niche_z = 13; niche_d = 9;
module _front_disc(r) circle(r);
module drawer_body2d(d=0) intersection() {
    translate([-drawer_hw+d,-R_out]) square([2*(drawer_hw-d), R_out+drawer_back-d]);
    circle(R_fix_o - (d>0 ? wall_thickness : 0));
}
// tutamak plan kesiti: ortası yüzeyle aynı hizada, uçları derinin arkasında
module handle2d(c=0) offset(delta=c) {
    intersection() { ring2d(R_fix_o-2.2, R_fix_o, -30, 30); square([2*niche_hw-0.4, 200], center=true); }
    intersection() { ring2d(R_fix_o-3.3, R_fix_o-1.5, -40, 40); square([2*niche_hw+5, 200], center=true); }
}
module drawer_part() {
    zt = z_base + drawer_h;
    difference() {
        union() {
            translate([0,0,z_base]) difference() {
                linear_extrude(drawer_h) drawer_body2d();
                translate([0,0,drawer_floor]) linear_extrude(drawer_h) drawer_body2d(drawer_wall);
            }
            // tutamak nişi gövdesi
            translate([0,0,z_base]) linear_extrude(drawer_h) intersection() {
                translate([-niche_hw-5,-R_out]) square([2*niche_hw+10, R_out-(R_fix_o-niche_d-drawer_wall)]);
                circle(R_fix_o);
            }
            // ray çıkıntıları (yalnız arkada; öndeki kör uca dayanır)
            for (s=[-1,1]) translate([s>0?drawer_hw-1:-drawer_hw-rail_w+mech_tolerance, drawer_back-rail_len, z_base])
                cube([rail_w-mech_tolerance+1, rail_len, rail_h]);
        }
        translate([-niche_hw,-R_out,zt-niche_z]) cube([2*niche_hw, R_out-(R_fix_o-niche_d), niche_z+1]);
        translate([0,0,zt-handle_h-0.1]) linear_extrude(handle_h+1) intersection() {
            handle2d(0.12);
            union() for (s=[-1,1]) translate([s*(niche_hw+4),-R_out/2]) square([8.4, R_out+10], center=true);
        }
    }
}
module drawer_handle() translate([0,0,z_base+drawer_h-handle_h]) linear_extrude(handle_h) handle2d();
if (tt_file == "drawer") { color(c_ivory) drawer_part(); color(c_gold) drawer_handle(); }
