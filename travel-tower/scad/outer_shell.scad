// outer_shell.scad - Sabit arka duvar + döner silindirik kılıf (kapak)
include <parameters.scad>
include <closing_mechanism.scad>
include <drawer_housing.scad>
include <decorative_trim.scad>
tt_file = "outer_shell";

plate_w = 62; plate_h = 18; plate_t = 1.0; plate_z = (z_deck+z_wall_top-plate_h)/2;
plate_hphi = plate_w/2/(R_fix_o-plate_t)*180/PI;

module rear_wall() difference() {
    union() {
        ring3d(R_fix_i, R_fix_o, z_deck, z_wall_top, wall_half, 360-wall_half);
        for (a=wall_tabs) ring3d(R_fix_i, R_fix_o, z_deck-tab_depth, z_deck+1, a-tab_half, a+tab_half);
    }
    if (decorated) ring3d(R_fix_o-plate_t, R_out, plate_z, plate_z+plate_h, 180-plate_hphi, 180+plate_hphi);
}

module cover_shell() difference() {
    union() {
        ring3d(R_tg_i, R_tg_o, z_groove, z_cap+groove_depth-0.6, -door_half, door_half);
        ring3d(R_door_i, R_tg_o, z_door0, z_door1, -door_half, door_half);
        // dış yüz: altta 45 derece pah (desteksiz)
        rotate([0,0,-90-door_half]) rotate_extrude(angle=2*door_half) polygon([
            [R_tg_o-0.5,z_door0],[R_tg_o,z_door0],[R_door_o,z_door0+R_door_o-R_tg_o],
            [R_door_o,z_door1-0.5],[R_door_o-0.5,z_door1],[R_tg_o-0.5,z_door1]]);
    }
    if (cover_mechanism == "rotary_detent") latch_notches();
    if (decorated) outline_slab(R_panel_i, R_out+1, 0);
}
if (tt_file == "outer_shell") { cover_shell(); rear_wall(); }
