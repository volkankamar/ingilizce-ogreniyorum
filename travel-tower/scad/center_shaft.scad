// center_shaft.scad - Altıgen merkez mili + kat başına bir yatak burcu
include <parameters.scad>
tt_file = "center_shaft";

// Mil YATIK basılır: katman çizgileri mil ekseni boyunca uzanır.
module center_shaft() difference() {
    translate([0,0,z_core0+0.2]) linear_extrude(z_core1-z_core0-0.4) hexagon(core_af);
    translate([0,0,z_core0]) cylinder(d=m4_pilot, h=16, $fn=32);
    translate([0,0,z_core1-16]) cylinder(d=m4_pilot, h=17, $fn=32);
}
// Burç sabittir (altıgen kilitler); kat bunun üzerinde döner.
module bearing_bushing() difference() {
    union() {
        if (use_ball_bearing) {
            cylinder(r=R_flange, h=bushing_flange-0.5);
            cylinder(r=9.6, h=bushing_flange);      // yalnız iç bileziğe basar
        } else cylinder(r=R_flange, h=bushing_flange);
        cylinder(r=R_journal, h=pitch-0.6);
        cylinder(r=R_journal-0.6, h=pitch);          // üst pah
    }
    translate([0,0,-1]) linear_extrude(pitch+2) hexagon(core_af+2*core_fit);
}
if (tt_file == "center_shaft") { center_shaft(); translate([0,0,z_deck]) bearing_bushing(); }
