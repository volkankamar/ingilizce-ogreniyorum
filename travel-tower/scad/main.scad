// =====================================================================
//  TRAVEL TOWER - main.scad        (OpenSCAD 2021.01 ve üzeri)
//  Bu dosyayı açın, sağdaki Customizer'dan ayarlayın.
//  STL için: part seçin -> F6 -> F7.  Toplu üretim: scripts/export_stl.*
// =====================================================================
include <assembly.scad>
include <tolerance_test.scad>

/* [Görünüm ve parça seçimi] */
// "assembly": bütün ürün, "exploded": patlatılmış; diğerleri baskı yönünde tek parça
part = "assembly"; // [assembly, exploded, panel_preview, base, latch_spring, drawer_housing, drawer, drawer_handle, rear_wall, center_shaft, bearing_bushing, rotor, platform_ring, photo_frame, cover_shell, top_cap, trim_ring, medallion, medallion_ring, compass_emblem, trim_swirl, name_plate, panel_curved, panel_curved_body, panel_curved_relief, panel_curved_text, panel_flat, tolerance_gauge, tolerance_pin, photo_template]
// Kapak: 0 = kapalı, 180 = açık
cover_angle = 0; // [0:5:360]
// Çekmece açıklığı (kapak açıkken)
drawer_open_ratio = 0; // [0:0.05:1]
// Katların bağımsız dönüş açıları
floor_angles = [0, 0, 0, 0];

/* [Koleksiyon] */
// V1: mekanik prototip, V2/V3: dekoratif
product_version = "V2"; // [V1, V2, V3]
country = "bosnia"; // [bosnia, turkiye, italy, france, greece, croatia, montenegro, japan, spain, germany]
personal_name = "ANILARIMIZ";
travel_date = "2026";

/* [Ana ölçüler (mm)] */
product_diameter = 85; // [80:0.5:130]
product_height = 120; // [80:1:240]
floor_count = 2; // [1:1:4]
photo_width = 45;
photo_height = 30;
wall_thickness = 2.4; // [1.6:0.2:3.2]
drawer_depth = 60.2;
relief_height = 1.0; // [0.6:0.1:1.2]

/* [Mekanizma] */
mech_tolerance = 0.30; // [0.15:0.05:0.5]
cover_mechanism = "rotary_detent"; // [rotary_detent, rotary_friction, none]
use_ball_bearing = false;

/* [Hidden] */
tt_main = true;
tt_file = "main";
placement = "print";       // "assembly": çakışma testi için monte konum
explode = part == "exploded" ? 1 : 0;

// Parçayı baskı yönüne getirir
module P(zmin=0, flip=false, rot=[0,0,0]) {
    if (placement == "assembly") children();
    else if (flip) rotate([180,0,0]) translate([0,0,-zmin]) children();
    else rotate(rot) translate([0,0,-zmin]) children();
}
module photo_template() difference() {      // 45x30 kesim mastarı
    rrect3(photo_width, photo_height, 2.0);
    translate([0,0,1.4]) linear_extrude(1) text(str(photo_width,"x",photo_height), size=6, font="Liberation Sans:style=Bold", halign="center", valign="center");
}
module rrect3(w,h,t) linear_extrude(t) square([w,h],center=true);

if (part=="assembly" || part=="exploded") assembly();
else if (part=="panel_preview")   country_panel_2d();
else if (part=="base")            P() base_part();
else if (part=="latch_spring")    P(latch_z+0.15) latch_spring();
else if (part=="drawer_housing")  P(z_deck, flip=true) drawer_housing();
else if (part=="drawer")          P(z_base) drawer_part();
else if (part=="drawer_handle")   P(z_base+drawer_h-handle_h) drawer_handle();
else if (part=="rear_wall")       P(z_wall_top, flip=true) rear_wall();
else if (part=="center_shaft")    if (placement=="assembly") center_shaft(); else translate([0,0,core_af/2]) rotate([90,0,0]) center_shaft();
else if (part=="bearing_bushing") bearing_bushing();
else if (part=="rotor")           rotor_part();
else if (part=="platform_ring")   platform_ring();
else if (part=="photo_frame")     if (placement=="assembly") photo_frame(); else translate([0,0,frame_front]) rotate([90,0,0]) photo_frame();
else if (part=="cover_shell")     P(z_groove) cover_shell();
else if (part=="top_cap")         P(z_cap_top, flip=true) top_cap();
else if (part=="trim_ring")       trim_ring();
else if (part=="medallion")       P(z_cap_top+medallion_t, flip=true) medallion();
else if (part=="medallion_ring")  P(z_cap_top) medallion_ring();
else if (part=="compass_emblem")  P(z_cap_top+medallion_t) compass_emblem();
else if (part=="trim_swirl")      if (placement=="assembly") trim_swirl(); else trim_swirl_flat();
else if (part=="name_plate")      if (placement=="assembly") name_plate_curved(); else name_plate_flat();
else if (part=="panel_curved")        P(panel_z0+trim_w+0.15) country_panel_curved();
else if (part=="panel_curved_body")   P(panel_z0+trim_w+0.15) country_panel_curved(true,false,false);
else if (part=="panel_curved_relief") P(panel_z0+trim_w+0.15) country_panel_curved(false,true,false);
else if (part=="panel_curved_text")   P(panel_z0+trim_w+0.15) country_panel_curved(false,false,true);
else if (part=="panel_flat")      country_panel_flat();
else if (part=="uv_far")  linear_extrude(1) clip2d() L_far();    // build_all.py hızlı sarma yolu
else if (part=="uv_mid")  linear_extrude(1) clip2d() L_mid();
else if (part=="uv_main") linear_extrude(1) clip2d() L_main();
else if (part=="uv_text") linear_extrude(1) clip2d() L_text();
else if (part=="dump")    { echo(TT=[R_door_o,relief_height,panel_z0,drawer_travel,pitch,z_deck,bushing_flange,z_cap,groove_depth,
        z_cap_top,R_out,pocket_h,rotor_h,frame_front,z_core1-z_core0-0.4,z_base,drawer_h,latch_bite,trim_w]); cube(1); }
else if (part=="tolerance_gauge") tolerance_gauge();
else if (part=="tolerance_pin")   tolerance_pin();
else if (part=="photo_template")  photo_template();
else assert(false, str("Bilinmeyen part: ", part));
