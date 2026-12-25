// exploded_view.scad - Patlatılmış montaj görünümü
include <assembly.scad>
tt_file = "exploded_view";
explode = 1;
module exploded_view() assembly();
if (tt_file == "exploded_view") exploded_view();
