// closing_mechanism.scad - Mıknatıssız yaylı mandal
// PETG yaprak yay tabandaki yuvaya üstten düşer, çekmece gövdesi üstüne kapanır.
// Yayın çıkıntısı kapak dilindeki çentiğe girer: kapalıyken +-84 derecede iki
// çentik, açıkken kapağın iki ucu çıkıntılar arasında tutulur.
include <parameters.scad>
tt_file = "closing_mechanism";

latch_t      = 1.6;      // yaprak kalınlığı
latch_bite   = 0.6;      // dile giriş (kavrama)
latch_h      = 4.0;
latch_z      = z_base - 4.3;
latch_R      = R_gr_i - 0.2;     // yaprak dış yüzü
latch_end    = 106;      // ankraj başlangıcı (phi)
latch_anchor = 114;
bump_r       = 1.5;
bump_c       = R_tg_i + latch_bite - bump_r;

module latch_profile(d=0) offset(delta=d) {
    ring2d(latch_R-latch_t, latch_R, latch_phi-2.5, latch_end+1);
    ring2d(R_gr_i-5, latch_R, latch_end, latch_anchor);
    // ankraj anahtarı: yuvadan dönmeyi engeller
    translate(pol(R_gr_i-5, (latch_end+latch_anchor)/2)) circle(1.6, $fn=32);
    intersection() {
        translate(pol(bump_c, latch_phi)) circle(bump_r, $fn=40);
        ring2d(latch_R-latch_t, R_out, latch_phi-10, latch_phi+10);
    }
}
module latch_spring() translate([0,0,latch_z+0.15]) linear_extrude(latch_h) latch_profile();

module latch_pocket(s=1) scale([s,1,1]) translate([0,0,latch_z]) linear_extrude(10) {
    // ankraj bölgesi sıkı, yaprak bölgesi serbest
    offset(delta=0.12) {
        ring2d(R_gr_i-5, latch_R, latch_end, latch_anchor);
        translate(pol(R_gr_i-5, (latch_end+latch_anchor)/2)) circle(1.6, $fn=32);
    }
    ring2d(latch_R-latch_t-1.3, R_gr_i+0.5, latch_phi-5, latch_end+0.3);
    translate(pol(bump_c, latch_phi)) circle(bump_r+0.3, $fn=40);     // çıkıntı payı
}
// Kapağın alt dilinden çıkarılan çentikler (kapağın yerel açısı)
module latch_notches() for (s=[1,-1])
    translate([0,0,z_groove-1]) linear_extrude(groove_depth+1)
        translate(pol(bump_c, s*latch_phi)) circle(bump_r+0.25, $fn=40);

if (tt_file == "closing_mechanism") latch_spring();
