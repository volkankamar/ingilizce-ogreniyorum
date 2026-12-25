// country_common.scad - Ülke panellerinin ortak motoru ve özgün 2B motif kitaplığı
// Panel = gövde (1 mm) + dört kabartma kademesi. Her ülke dosyası şu modülleri verir:
//   <ülke>_far()  %40  uzak plan (dağ, su)      <ülke>_mid()  %60  orta plan
//   <ülke>_main() %80  ana yapı                 <ülke>_cut()  ana yapıya oyulan çizgiler
// Koordinat: u yatay (0 = ön orta), v düşey (0..~96 mm)
include <parameters.scad>
include <decorative_trim.scad>
tt_file = "country_common";

lv_far = 0.4; lv_mid = 0.6; lv_main = 0.8; lv_gold = 1.0;
sf = "Liberation Serif:style=Bold";
ss = "Liberation Sans:style=Bold";
UC = 5;                                   // kompozisyon merkezi

module at(u,v) translate([u,v]) children();
module mir(c=0) { children(); translate([2*c,0]) mirror([1,0]) children(); }
module box(u,v,w,h) translate([u-w/2,v]) square([w,h]);
module tri(u,v,w,h) translate([u,v]) polygon([[-w/2,0],[w/2,0],[0,h]]);
module trap(u,v,w1,w2,h) translate([u,v]) polygon([[-w1/2,0],[w1/2,0],[w2/2,h],[-w2/2,h]]);
module disc(u,v,r) translate([u,v]) circle(r,$fn=48);
module half(u,v,r,k=1) translate([u,v]) scale([1,k]) intersection() { circle(r,$fn=64); translate([-r,0]) square([2*r,r]); }
module archw(u,v,w,h) { box(u,v,w,h-w/2+0.01); translate([u,v+h-w/2]) circle(w/2,$fn=32); }   // kemerli açıklık
module gothic(u,v,w,h) { box(u,v,w,h*0.6); translate([u,v+h*0.6-0.01]) intersection() { translate([-w/2,0]) circle(w,$fn=48); translate([w/2,0]) circle(w,$fn=48); translate([-w,0]) square([2*w,h]); } }
module wave(u0,u1,v,a=0.8,p=9,t=0.9) { n=ceil((u1-u0)/1.5); polygon(concat(
    [for(i=[0:n]) let(u=u0+(u1-u0)*i/n) [u, v+a*sin(360*u/p)+t/2]],
    [for(i=[n:-1:0]) let(u=u0+(u1-u0)*i/n) [u, v+a*sin(360*u/p)-t/2]])); }
module water(v0=6,n=4,dv=3.2) for(i=[0:n-1]) wave(-52+i*5,60,v0+i*dv,0.6,10+i*2,1.0);
module peak(u,v,w,h) translate([u,v]) polygon([[-w/2,0],[-w*0.3,h*0.42],[-w*0.2,h*0.5],[-w*0.08,h*0.88],[0,h],[w*0.1,h*0.8],[w*0.18,h*0.62],[w*0.3,h*0.4],[w/2,0]]);
module snow(u,v,w,h) translate([u,v]) polygon([[-w*0.1,h*0.8],[0,h],[w*0.12,h*0.77],[w*0.06,h*0.7],[w*0.02,h*0.78],[-w*0.02,h*0.66],[-w*0.05,h*0.76]]);
module minaret(u,v,h,w=2.4) { box(u,v,w,h*0.78); box(u,v+h*0.5,w+1.8,1.4); box(u,v+h*0.68,w+1.6,1.3); tri(u,v+h*0.78,w+0.8,h*0.2); box(u,v+h*0.94,0.8,h*0.06+1); }
module dome(u,v,r,k=0.85) { half(u,v,r,k); box(u,v+r*k-0.4,0.9,2.6); }
module roof(u,v,w,h) trap(u,v,w,w*0.35,h);
module house(u,v,w,h,rh) { box(u,v,w,h); translate([u,v+h-0.01]) polygon([[-w/2-0.7,0],[w/2+0.7,0],[0,rh]]); }
module cloud(u,v,r) { disc(u,v+r,r); disc(u+r*1.3,v+r*0.85,r*0.8); disc(u-r*1.15,v+r*0.62,r*0.62); translate([u-r*1.15,v]) square([r*2.45,r*0.8]); }
module plane(u,v,s=1,a=35) translate([u,v]) rotate(a) scale(s) {
    hull() { translate([4.6,0]) circle(0.7,$fn=20); translate([-4,0]) circle(0.55,$fn=20); }
    polygon([[1.4,0],[-1.6,5],[-2.9,5],[-0.9,0],[-2.9,-5],[-1.6,-5]]);
    polygon([[-3,0],[-4.3,2.1],[-5.2,2.1],[-4.4,0],[-5.2,-2.1],[-4.3,-2.1]]);
}
module trail(u0,v0,u1,v1,b=-4,n=9) for(i=[0:n-1]) let(t=(i+0.5)/n) translate([u0+(u1-u0)*t, v0+(v1-v0)*t+b*4*t*(1-t)])
    rotate(atan2(v1-v0+b*4*(1-2*t), u1-u0)) square([2.0,0.9],center=true);
module label(t,v,s) translate([UC+4,v]) text(t,size=s,font=sf,halign="center",valign="center",spacing=1.06,$fn=24);
module sub(t,v) translate([UC+4,v]) text(t,size=3.5,font=ss,halign="center",valign="center",spacing=1.22,$fn=16);

module clip2d() intersection() { panel_outline(trim_w+1.2); children(); }

// ---- 3B montaj: curved = silindirik (monte konum), flat = düz baskı ----
module panel_body_curved() outline_slab(R_panel_i+0.05, R_door_o, trim_w+0.15);
module lay_curved(k) wrap(R_door_o-0.1, R_door_o+relief_height*k, panel_z0) clip2d() children();
k_flat = (R_panel_i+panel_t/2)/R_door_o;
module panel_body_flat() linear_extrude(panel_t-0.05) scale([k_flat,1]) panel_outline(trim_w+0.15);
module lay_flat(k) translate([0,0,panel_t-0.1]) linear_extrude(relief_height*k+0.05) scale([k_flat,1]) clip2d() children();

// Ülke dosyası tek başına açıldığında motifin yükseltili önizlemesi
module art_preview() {
    color("#444") linear_extrude(0.2) panel_outline(trim_w);
    color("#A99E8C") linear_extrude(0.6) clip2d() children(0);
    color("#CFC2A6") linear_extrude(0.9) clip2d() children(1);
    color("#EFE3CB") linear_extrude(1.2) clip2d() difference() { children(2); children(3); }
}
