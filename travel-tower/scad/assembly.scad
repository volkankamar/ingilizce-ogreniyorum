// assembly.scad - Birleşik ürün (açık/kapalı). Parça konumlarının TEK kaynağı.
include <parameters.scad>
include <base.scad>
include <closing_mechanism.scad>
include <center_shaft.scad>
include <rotating_platform.scad>
include <photo_frame.scad>
include <drawer_housing.scad>
include <drawer.scad>
include <outer_shell.scad>
include <top_cap.scad>
include <compass_emblem.scad>
include <decorative_trim.scad>
include <country_panels.scad>
tt_file = "assembly";

// Patlatma ofsetleri [düşey, yatay]
module ex(z=0,y=0) translate([0,y*explode,z*explode]) children();
module rotor_group(i) translate([0,0,z_deck+bushing_flange+i*pitch]) rotate(floor_angles[i]) {
    color(c_ivory) rotor_part();
    ex(-9) color(c_gold) platform_ring();
    for (a=[0,120,240]) rotate(a) translate([0,-26*explode,0]) {
        color(c_ivory) photo_frame();
        color("#7FB2D6") translate([-explode*0,10*explode,0]) photo_dummy();
    }
}
module name_plate_curved() intersection() {
    ring3d(R_fix_o-plate_t+0.03, R_fix_o-0.02, plate_z+0.2, plate_z+plate_h-0.2, 180-plate_hphi+0.4, 180+plate_hphi-0.4);
    translate([0,0,plate_z+plate_h/2]) rotate([90,0,180]) linear_extrude(60) difference() {
        square([80,30],center=true);
        translate([0,3.2]) text(personal_name, size=5.6, font="Liberation Serif:style=Bold", halign="center", valign="center", spacing=1.12);
        translate([0,-4.4]) text(travel_date, size=4.4, font="Liberation Sans:style=Bold", halign="center", valign="center", spacing=1.15);
    }
}
module cover_group(fast=false) rotate(cover_angle) {
    color(c_ivory) cover_shell();
    if (decorated) {
        ex(0,-22) if (fast) { color(c_panel) panel_body_curved(); }
        else { color(c_panel) panel_body_curved(); color(c_ivory) country_panel_curved(body=false,txt=false); color(c_gold) country_panel_curved(body=false,relief=false); }
        ex(0,-40) color(c_gold) trim_swirl();
    }
}
module assembly(fast=false) {
    dz = -drawer_open_ratio*drawer_travel;
    ex(-70) color(c_navy) base_part();
    ex(-52) color(c_gold) translate([0,0,z_groove]) trim_ring();
    if (cover_mechanism=="rotary_detent") ex(-58) color(c_petg) for(s=[1,-1]) scale([s,1,1]) latch_spring();
    ex(-20) color(c_ivory) drawer_housing();
    ex(-36,-62) translate([0,dz,0]) { color(c_ivory) drawer_part(); ex(0,-14) color(c_gold) drawer_handle(); }
    ex(0,70) { color(c_ivory) rear_wall(); if (decorated) ex(0,16) color(c_gold) name_plate_curved(); }
    ex(-4) color(c_petg) center_shaft();
    for (i=[0:floor_count-1]) {
        ex(18+i*62) color(c_petg) translate([0,0,z_deck+i*pitch]) bearing_bushing();
        ex(48+i*62) rotor_group(i);
    }
    if (cover_mechanism!="none") ex(0,-105) cover_group(fast);
    zc = 48+floor_count*62;
    ex(zc+2) color(c_gold) translate([0,0,z_cap]) trim_ring();
    ex(zc+14) color(c_ivory) top_cap();
    if (decorated) { ex(zc+30) color(c_navy) medallion(); ex(zc+38) color(c_gold) medallion_ring(); ex(zc+46) color(c_gold) compass_emblem(); }
}
if (tt_file == "assembly") assembly();
