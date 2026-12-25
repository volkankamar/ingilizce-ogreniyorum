// drawer_housing.scad - Çekmece gövdesi (tavanı tablaya gelecek şekilde ters basılır)
// Raylar alttan açıktır: çekmece taban takılmadan ÖNCE alttan yerleştirilir,
// öndeki kör uç (rail_stop_y) sert durdurucu görevi görür.
include <parameters.scad>
include <base.scad>
tt_file = "drawer_housing";

wall_tabs  = [100, 140, 180, 220, 260];   // arka duvar tırnaklarının phi açıları
tab_half   = 5;                            // derece
tab_depth  = 3;

module drawer_housing() difference() {
    translate([0,0,z_base]) cylinder(r=R_fix_o, h=z_deck-z_base);
    // çekmece boşluğu
    translate([-pocket_hw,-R_out-5,z_base-1]) cube([2*pocket_hw, R_out+5+pocket_back, pocket_h+1]);
    // raylar
    translate([-pocket_hw-rail_w,rail_stop_y,z_base-1])
        cube([2*(pocket_hw+rail_w), pocket_back-rail_stop_y, 1+rail_h+mech_tolerance]);
    // arka duvar tırnak yuvaları
    for (a=wall_tabs) ring3d(R_fix_i-0.2, R_out, z_deck-tab_depth-0.3, z_deck+1, a-tab_half-0.4, a+tab_half+0.4);
    // mil soketi + havşa başlı M4
    translate([0,0,z_core0]) linear_extrude(5) hexagon(core_af+2*core_fit);
    translate([0,0,z_deck-deck_t-1]) cylinder(d=m4_clear, h=deck_t+2, $fn=32);
    translate([0,0,z_deck-deck_t-eps]) cylinder(d1=m4_head, d2=m4_clear, h=2.1, $fn=48);
    for (p=base_screws) translate([p[0],p[1],z_base-1]) cylinder(d=m3_pilot, h=12, $fn=24);
}
if (tt_file == "drawer_housing") drawer_housing();
