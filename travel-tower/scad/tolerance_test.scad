// tolerance_test.scad - 0,20 ... 0,50 mm boşluk mastarı
// Aynı pim hem yatak burcu (Ø16) hem kapak dili (1,6 mm) geçmesini temsil eder.
include <parameters.scad>
tt_file = "tolerance_test";
clearances = [0.20,0.25,0.30,0.35,0.40,0.50];
module gauge2d(slots, labels) difference() {
    translate([0,-14]) square([6*21+3, 38]);
    for (i=[0:5]) translate([12+i*21,0]) {
        translate([0,-1.5]) circle(r=8+clearances[i]);                                   // yatak deliği
        if (slots) translate([-6-clearances[i], 12-clearances[i]]) square([12+2*clearances[i], 1.6+2*clearances[i]]);  // dil kanalı
        if (labels) translate([0,19.2]) text(str(clearances[i]), size=4.6, font="Liberation Sans:style=Bold", halign="center", valign="center", $fn=16);
    }
}
module tolerance_gauge() {
    linear_extrude(2) gauge2d(false,false);
    translate([0,0,2-eps]) linear_extrude(5.4) gauge2d(true,false);
    translate([0,0,7.4-2*eps]) linear_extrude(0.6) gauge2d(true,true);
}
module tolerance_pin() {
    cylinder(r=8, h=12); cylinder(r=10, h=3);
    translate([16,-5.9,0]) { cube([1.6+4,11.8,3]); translate([2,0,0]) cube([1.6,11.8,9]); }
}
if (tt_file == "tolerance_test") { tolerance_gauge(); translate([10,45,0]) tolerance_pin(); }
