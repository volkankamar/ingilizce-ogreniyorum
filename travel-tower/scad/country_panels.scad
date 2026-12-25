// country_panels.scad - Ülke seçimi ve panel üretimi
include <country_bosnia.scad>
include <country_turkiye.scad>
include <country_italy.scad>
include <country_france.scad>
include <country_greece.scad>
include <country_croatia.scad>
include <country_montenegro.scad>
include <country_japan.scad>
include <country_spain.scad>
include <country_germany.scad>
tt_file = "country_panels";

countries = ["bosnia","turkiye","italy","france","greece","croatia","montenegro","japan","spain","germany"];
assert(len([for (c=countries) if (c==country) 1]) == 1, "Bilinmeyen ulke");
c_panel = country=="bosnia"?bosnia_color : country=="turkiye"?turkiye_color : country=="italy"?italy_color
        : country=="france"?france_color : country=="greece"?greece_color : country=="croatia"?croatia_color
        : country=="montenegro"?montenegro_color : country=="japan"?japan_color : country=="spain"?spain_color : germany_color;
c_text  = country=="bosnia"?bosnia_text : country=="turkiye"?turkiye_text : country=="italy"?italy_text
        : country=="france"?france_text : country=="greece"?greece_text : country=="croatia"?croatia_text
        : country=="montenegro"?montenegro_text : country=="japan"?japan_text : country=="spain"?spain_text : germany_text;

module art_far()  { if(country=="bosnia")bosnia_far(); if(country=="turkiye")turkiye_far(); if(country=="italy")italy_far(); if(country=="france")france_far(); if(country=="greece")greece_far(); if(country=="croatia")croatia_far(); if(country=="montenegro")montenegro_far(); if(country=="japan")japan_far(); if(country=="spain")spain_far(); if(country=="germany")germany_far(); }
module art_mid()  { if(country=="bosnia")bosnia_mid(); if(country=="turkiye")turkiye_mid(); if(country=="italy")italy_mid(); if(country=="france")france_mid(); if(country=="greece")greece_mid(); if(country=="croatia")croatia_mid(); if(country=="montenegro")montenegro_mid(); if(country=="japan")japan_mid(); if(country=="spain")spain_mid(); if(country=="germany")germany_mid(); }
module art_main() { if(country=="bosnia")bosnia_main(); if(country=="turkiye")turkiye_main(); if(country=="italy")italy_main(); if(country=="france")france_main(); if(country=="greece")greece_main(); if(country=="croatia")croatia_main(); if(country=="montenegro")montenegro_main(); if(country=="japan")japan_main(); if(country=="spain")spain_main(); if(country=="germany")germany_main(); }
module art_cut()  { if(country=="bosnia")bosnia_cut(); if(country=="turkiye")turkiye_cut(); if(country=="italy")italy_cut(); if(country=="france")france_cut(); if(country=="greece")greece_cut(); if(country=="croatia")croatia_cut(); if(country=="montenegro")montenegro_cut(); if(country=="japan")japan_cut(); if(country=="spain")spain_cut(); if(country=="germany")germany_cut(); }

// Dikey oran: farklı ürün yüksekliğinde kompozisyon panele uyar
sv = panel_h/96.3;
// çok ince çizgi/kıymıkları temizler (0,4 mm nozul: min ~0,6 mm)
module clean() offset(delta=0.265) offset(delta=-0.28) children();
module L_far()  clean() difference() { scale([1,sv]) art_far();  offset(delta=0.7) scale([1,sv]) { art_mid(); art_main(); } }
module L_mid()  clean() difference() { scale([1,sv]) art_mid();  offset(delta=0.7) scale([1,sv]) art_main(); }
module L_main() clean() scale([1,sv]) difference() { art_main(); art_cut(); }
module L_text() scale([1,sv]) { for(t=c_text) label(t[0],t[1],t[2]); sub("TRAVEL TOWER", min([for(t=c_text) t[1]-t[2]/2])-4.6); }

module country_panel_curved(body=true, relief=true, txt=true) {
    if (body) panel_body_curved();
    if (relief) { lay_curved(lv_far) L_far(); lay_curved(lv_mid) L_mid(); lay_curved(lv_main) L_main(); }
    if (txt) lay_curved(lv_gold) L_text();
}
module country_panel_flat() {
    panel_body_flat();
    lay_flat(lv_far) L_far(); lay_flat(lv_mid) L_mid(); lay_flat(lv_main) L_main(); lay_flat(lv_gold) L_text();
}
// hızlı 2B önizleme
module country_panel_2d() {
    color(c_panel) translate([0,0,-1]) linear_extrude(1) panel_outline(trim_w);
    color(c_gold) linear_extrude(1.6) swirl2d();
    color("#A99E8C") linear_extrude(0.4) clip2d() L_far();
    color("#CFC2A6") linear_extrude(0.6) clip2d() L_mid();
    color(c_ivory) linear_extrude(0.8) clip2d() L_main();
    color(c_gold) linear_extrude(1) clip2d() L_text();
}
if (tt_file == "country_panels") country_panel_2d();
