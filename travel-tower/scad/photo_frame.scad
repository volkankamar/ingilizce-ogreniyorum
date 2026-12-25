// photo_frame.scad - Standart fotoğraf çerçevesi (6 adet, hepsi aynı)
// Çerçeve 1,4 mm yukarıdan indirilerek tambura asılır. Monte ürün içinde üstteki
// boşluk yalnız 0,8 mm olduğundan çerçeve kendiliğinden kurtulamaz.
// Fotoğraf SAĞ kenardan sürülür; ürünü sökmek gerekmez.
include <parameters.scad>
tt_file = "photo_frame";

hook_x = 14; hook_w = 8;
photo_lip = 1.5;

// Alt dil: çerçevenin ön yüzüyle aynı düzlemde (yüzüstü baskıda tablaya oturur)
module frame_tongues(c=0) for (s=[-1,1])
    translate([s*hook_x-5-c, -frame_front-c, disc_t-hook_drop-(c>0?0.2:0)])
        cube([10+2*c, 2.0+2*c, hook_drop+2]);

// Kancalar; c>0 iken tamburdaki çentiği üretir
module frame_hooks(c=0) for (s=[-1,1]) translate([s*hook_x,0,0]) {
    zt = disc_t + frame_h; yi = frame_back - drum_wall; zl = zt-1.7-hook_drop+0.1;
    if (c > 0) translate([-hook_w/2-c, -frame_back-1, zt-1.85]) cube([hook_w+2*c, drum_wall+2, 5]);
    else rotate([90,0,-90]) translate([0,0,-hook_w/2]) linear_extrude(hook_w) polygon([
        [frame_back+0.5, zt], [yi-1.7, zt], [yi-1.7, zl], [yi-0.95, zl],
        [yi-0.25, zl+0.7], [yi-0.25, zt-1.7], [frame_back+0.5, zt-1.7]]);
}
module photo_frame() {
    pw = photo_width+photo_clear; ph = photo_height+photo_clear;
    ww = photo_width-2*photo_lip; wh = photo_height-2*photo_lip;
    difference() {
        translate([0,-frame_back,disc_t+frame_h/2]) rotate([90,0,0]) {
            difference() {
                union() {
                    linear_extrude(frame_t-1) rrect(frame_w, frame_h, 2);
                    translate([0,0,frame_t-1-eps]) hull() {
                        linear_extrude(eps) rrect(frame_w, frame_h, 2);
                        translate([0,0,1]) linear_extrude(eps) rrect(frame_w-2, frame_h-2, 1.5);
                    }
                }
                // fotoğraf yuvası: solda kapalı, sağda açık
                translate([-pw/2,-ph/2,-eps]) cube([pw+10, ph, photo_slot]);
                // pencere + 45 derece iç pah
                translate([0,0,-1]) linear_extrude(frame_t+2) rrect(ww, wh, 1.2);
                hull() {
                    translate([0,0,frame_t-1.2]) linear_extrude(eps) rrect(ww, wh, 1.2);
                    translate([0,0,frame_t+eps]) linear_extrude(eps) rrect(ww+2.4, wh+2.4, 2.4);
                }
            }
            // çıkışta iki tutma tırnağı (0,45 mm)
            for (s=[-1,1]) translate([pw/2+0.5, s*(ph/2-5), photo_slot]) rotate([90,0,0])
                cylinder(r=0.45, h=6, center=true, $fn=24);
        }
    }
    frame_tongues();
    frame_hooks();
}
module photo_dummy() translate([-photo_width/2,-frame_back-0.45,disc_t+frame_rim_v]) cube([photo_width,0.3,photo_height]);
if (tt_file == "photo_frame") photo_frame();
