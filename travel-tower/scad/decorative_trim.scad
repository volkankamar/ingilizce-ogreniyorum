// decorative_trim.scad - Altın halkalar, kıvrımlı şerit, panel dış hattı, isim plakası
include <parameters.scad>
tt_file = "decorative_trim";

function bz(P,t)  = P[0]*pow(1-t,3)+P[1]*3*t*pow(1-t,2)+P[2]*3*t*t*(1-t)+P[3]*pow(t,3);
function dbz(P,t) = 3*(P[1]-P[0])*pow(1-t,2)+6*(P[2]-P[1])*t*(1-t)+3*(P[3]-P[2])*t*t;
// eğrinin "inset" kadar içeri kaydırılmış noktası (t = 0..1)
function obz(P,t,o) = let(d=dbz(P,t), n=norm(d)) bz(P,t) + o*[-d[1],d[0]]/n;

// ---- ÜLKE PANELİ ORTAK BAĞLANTI STANDARDI ----
// Bütün ülke panelleri bu dış hattı kullanır; kapak gövdesi hiç değişmez.
panel_right = 58 * R_door_o/41.5;
panel_left  = -50 * R_door_o/41.5;
cv_top = [[12,panel_h],[-24,panel_h],[panel_left,0.76*panel_h],[panel_left,0.47*panel_h]];
cv_bot = [[panel_left,0.47*panel_h],[panel_left,0.2*panel_h],[-28,0],[4,0]];
CN = 28;
function up_pts(o) = [for (i=[0:CN]) obz(cv_top,i/CN,o)];
function lo_pts(o) = [for (i=[0:CN]) obz(cv_bot,i/CN,o)];
module panel_outline(inset=0) polygon(concat(up_pts(inset), [for(i=[1:CN]) lo_pts(inset)[i]],
    [[panel_right-inset,inset],[panel_right-inset,panel_h-inset]]));

// Dış hattın silindire sarılmış TEK çokyüzlü hâli (CGAL'de saniyeler sürer)
module outline_slab(r0, r1, inset=0, zoff=panel_z0) {
    up = up_pts(inset); lo = lo_pts(inset);
    tu = concat([for(i=[CN:-1:0]) up[i]], [[panel_right+1,panel_h-inset]]);
    tl = concat(lo, [[panel_right+1,inset]]);
    ur = panel_right-inset;
    nr = ceil((ur-up[0][0])/1.45);
    us = concat([for(i=[CN-1:-1:0]) up[i][0]], [for(i=[1:nr]) up[0][0]+(ur-up[0][0])*i/nr]);
    N = len(us);
    pts = [for(u=us) let(p=u/R_door_o*180/PI, a=pol(r0,p), b=pol(r1,p), v0=lookup(u,tl)+zoff, v1=lookup(u,tu)+zoff)
           each [[a[0],a[1],v0],[a[0],a[1],v1],[b[0],b[1],v1],[b[0],b[1],v0]]];
    polyhedron(pts, concat([[0,1,2],[0,2,3],[4*N-4,4*N-1,4*N-2],[4*N-4,4*N-2,4*N-3]],
        [for(j=[0:N-2]) let(k=4*j) each [
            [k,k+4,k+5],[k,k+5,k+1],            // iç yüz
            [k+3,k+2,k+6],[k+3,k+6,k+7],        // dış yüz
            [k+1,k+5,k+6],[k+1,k+6,k+2],        // üst
            [k,k+3,k+7],[k,k+7,k+4]]]));        // alt
}
module swirl2d() difference() { panel_outline(0.12); panel_outline(trim_w); }

module trim_swirl()                       // monte konum
    difference() {
        outline_slab(R_panel_i+0.03, R_door_o+trim_out, 0.12);
        outline_slab(R_panel_i-1, R_out+1, trim_w);
    }
module trim_swirl_flat()                  // düz baskı; kavise esnetilerek takılır
    linear_extrude(panel_t+trim_out)
        scale([(R_panel_i+(panel_t+trim_out)/2)/R_door_o,1]) swirl2d();

module trim_ring() difference() {         // taban ve üst kapakta aynı (2 adet)
    cylinder(r=R_out, h=groove_depth);
    translate([0,0,-1]) cylinder(r=R_gr_o, h=groove_depth+2);
}
module name_plate_flat() {
    w = 62-0.6; h = 18-0.4;
    difference() {
        linear_extrude(0.95) rrect(w, h, 0.6);
        translate([0,0,0.45]) linear_extrude(2) {
            translate([0,3.2]) text(personal_name, size=5.6, font="Liberation Serif:style=Bold", halign="center", valign="center", spacing=1.12);
            translate([0,-4.4]) text(travel_date, size=4.4, font="Liberation Sans:style=Bold", halign="center", valign="center", spacing=1.15);
        }
    }
}
if (tt_file == "decorative_trim") color(c_gold) trim_swirl_flat();
