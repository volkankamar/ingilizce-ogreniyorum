// =====================================================================
//  TRAVEL TOWER - parameters.scad
//  Bütün parçaların bağlı olduğu TEK parametre sistemi (birim: mm, derece)
//  Değişiklik için main.scad'i kullanın; oradaki değerler buradakileri ezer.
//
//  Eksen: Z yukarı, ürünün ÖNÜ -Y yönüdür.
//  "phi": önden ölçülen açı (0 = ön, +90 = sağ, 180 = arka).
// =====================================================================

// ---------- Kullanıcı parametreleri ----------
part              = "assembly";
product_version   = "V2";        // "V1" mekanik | "V2" / "V3" dekoratif
country           = "bosnia";
product_diameter  = 85;
product_height    = 120;         // pusula dahil toplam yükseklik
floor_count       = 2;           // kat sayısı
photo_width       = 45;
photo_height      = 30;
wall_thickness    = 2.4;
mech_tolerance    = 0.30;        // hareketli yüzey başına boşluk
drawer_depth      = 60.2;        // çekmecenin önden arkaya boyu
cover_mechanism   = "rotary_detent"; // "rotary_detent" | "rotary_friction" | "none"
relief_height     = 1.0;         // 0.6 - 1.2
personal_name     = "ANILARIMIZ";
travel_date       = "2026";
use_ball_bearing  = false;       // true: 6803-2RS (17x26x5) rulman
cover_angle       = 0;           // 0 = kapalı, 180 = açık
drawer_open_ratio = 0;           // 0..1
floor_angles      = [0, 0, 0, 0];
explode           = 0;           // 0..1

// ---------- İnce ayar ----------
$fn = 120;
eps = 0.01;

// Dikey yığın
base_floor      = 3;             // taban kalınlığı
groove_depth    = 3;             // kapak dilinin girdiği kanal
deck_t          = 4;             // çekmece tavanı
cap_t           = 4;             // üst kapak kalınlığı
bushing_flange  = 1.6;           // aksiyal yatak flanşı
disc_t          = 2.4;           // döner disk
frame_rim_v     = 2.0;           // fotoğraf çerçevesi alt/üst pervaz
frame_rim_h     = 2.5;           // yan pervaz
floor_gap       = 0.8;           // katlar arası düşey boşluk
medallion_t     = 1.4;
compass_h       = 2.6;

// Radyal yığın (dıştan içe)
R_out     = product_diameter/2;
ring_w    = 1.5;                                 // altın halka et kalınlığı
R_gr_o    = R_out - ring_w;                      // kanal dış
tongue_t  = 1.6;
R_tg_o    = R_gr_o - mech_tolerance;             // dil dış
R_tg_i    = R_tg_o - tongue_t;                   // dil iç
R_gr_i    = R_tg_i - mech_tolerance;             // kanal iç
R_door_i  = R_tg_i - 0.2;
R_door_o  = R_out - relief_height;               // krem dış yüzey
panel_t   = 1.0;
R_panel_i = R_door_o - panel_t;                  // panel yuvası tabanı
R_fix_o   = R_door_i - max(0.4, mech_tolerance); // sabit gövde dış
R_fix_i   = R_fix_o - wall_thickness;
R_sweep   = R_fix_i - 1.1;                       // döner katın süpürdüğü yarıçap

// Açılar
wall_half   = 87;                // sabit duvar phi = 87..273 arasını kapatır
door_half   = 93;                // kapak +-93 derece
latch_phi   = 84;

// Fotoğraf çerçevesi
photo_clear  = 0.6;
photo_slot   = 0.9;              // fotoğraf + şeffaf film kalınlığı
frame_w      = photo_width  + 2*frame_rim_h;
frame_h      = photo_height + 2*frame_rim_v;
frame_t      = 3.6;
frame_front  = sqrt(R_sweep*R_sweep - frame_w*frame_w/4); // eksenden ön yüze
frame_back   = frame_front - frame_t;                     // = tambur yüzeyi
drum_wall    = 2.0;
hook_drop    = 1.4;              // çerçeve askı mesafesi (> floor_gap)

rotor_h   = disc_t + frame_h;
pitch     = rotor_h + floor_gap;

// Z kotları
z_groove  = base_floor;
z_base    = base_floor + groove_depth;           // çekmece kayma düzlemi
z_cap_top = product_height - medallion_t - compass_h;
z_cap     = z_cap_top - cap_t - groove_depth;    // kapak göbeğinin altı
z_deck    = z_cap - floor_count*pitch - bushing_flange; // fotoğraf bölümü tabanı
pocket_h  = z_deck - deck_t - z_base;            // çekmece boşluğu yüksekliği
z_wall_top = z_cap + 2;                          // arka duvarın üst ucu
z_door0   = z_base + 0.3;
z_door1   = z_cap - 0.4;

// Merkez mili ve burç
core_af   = 9;                   // altıgen mil anahtar ağzı
core_fit  = 0.15;
z_core0   = z_deck - 1.2;
z_core1   = z_cap + 2.0;
R_journal = use_ball_bearing ? 8.45 : 8;
R_flange  = 16.5;
bearing_od = 26; bearing_w = 5;

// Çekmece
drawer_hw   = 28;
pocket_hw   = drawer_hw + mech_tolerance;
drawer_back = drawer_depth - R_fix_o;            // arka yüzün y konumu
pocket_back = drawer_back + mech_tolerance;
drawer_wall = 1.8;
drawer_floor= 2.0;
drawer_h    = pocket_h - 0.7;
rail_w      = 1.8;
rail_h      = 3.0;
rail_len    = 7;
rail_stop_y = -20.5;             // durdurucu bloğun arka yüzü
drawer_travel = (drawer_back - rail_len) - rail_stop_y;
handle_h    = 5.5;

// Dekor paneli (açınım koordinatları: u = R_door_o * phi, v = yükseklik)
panel_z0  = z_door0 + 3;
panel_z1  = z_door1 - 3;
panel_h   = panel_z1 - panel_z0;
trim_w    = 1.8;
trim_out  = 0.6;                 // altın şeridin yüzeyden taşması

// Vidalar
m3_pilot = 2.6; m3_clear = 3.4; m3_head = 6.4;
m4_pilot = 3.4; m4_clear = 4.4; m4_head = 8.6;

// Renkler
c_ivory = "#EFE3CB"; c_navy = "#17233B"; c_gold = "#C9982F"; c_petg = "#8D8F93";

decorated = product_version != "V1";

// ---------- Geçerlilik denetimleri ----------
assert(floor_count >= 1 && floor_count <= 4, "floor_count 1..4 olmali");
assert(relief_height >= 0.6 && relief_height <= 1.2, "relief_height 0.6..1.2 olmali");
assert(wall_thickness >= 1.6, "wall_thickness en az 1.6 olmali");
assert(frame_w/2 < R_sweep, "Fotograf genisligi bu capa sigmiyor: product_diameter buyutun");
assert(frame_back >= R_flange + drum_wall + 1.6,
       "Fotograf cok genis: tambur mile carpiyor. Capi buyutun veya photo_width kucultun");
assert(pocket_h >= 14, "Cekmece yuksekligi yetersiz: product_height buyutun veya kat/foto yuksekligini azaltin");
assert(norm([pocket_hw, pocket_back]) <= R_fix_o - 1.6, "Cekmece bu capa sigmiyor: drawer_depth kucultun");
assert(drawer_travel >= 15, "Cekmece acilma mesafesi cok kisa");

// ---------- Ortak yardımcılar ----------
function pol(r, phi) = [r*sin(phi), -r*cos(phi)];

// phi0..phi1 arasında halka dilimi (2B)
module ring2d(r0, r1, p0=0, p1=360, step=2) {
    if (p1 - p0 >= 360) difference() { circle(r1); if (r0 > 0) circle(r0); }
    else {
        n = max(2, ceil((p1-p0)/step));
        polygon(concat(
            [for (i=[0:n]) pol(r1, p0+(p1-p0)*i/n)],
            [for (i=[n:-1:0]) pol(r0, p0+(p1-p0)*i/n)]));
    }
}
module ring3d(r0, r1, z0, z1, p0=0, p1=360)
    translate([0,0,z0]) linear_extrude(z1-z0) ring2d(r0, r1, p0, p1);

module hexagon(af) circle(d=af/cos(30), $fn=6);
module rrect(w, h, r) offset(r, $fn=32) square([w-2*r, h-2*r], center=true);

// Açınımdaki (u,v) 2B şekli silindire sarar: yarıçap r0 -> r1
wrap_step = 2;
module wrap(r0, r1, z0, u0=-64, u1=64) {
    du  = R_door_o * wrap_step * PI/180;
    k   = 2*tan(wrap_step/2) / (wrap_step*PI/180) * r0/R_door_o;
    for (i=[floor(u0/du):ceil(u1/du)])
        rotate([0,0,i*wrap_step]) translate([0,-r0,z0]) rotate([90,0,0])
            linear_extrude(r1-r0, scale=[r1/r0,1]) scale([k,1])
                translate([-i*du,0]) intersection() {
                    children();
                    translate([(i-0.5)*du-0.01,-5]) square([du+0.02, panel_h+10]);
                }
}
