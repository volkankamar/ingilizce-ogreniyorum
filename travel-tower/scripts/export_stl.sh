#!/usr/bin/env bash
# Yalnız OpenSCAD ile bütün parçaları STL'e aktarır (Linux / macOS). Python gerekmez.
# Kullanım:  ./scripts/export_stl.sh [ülke] [çıktı klasörü] [ek -D parametreleri...]
#   örnek:   ./scripts/export_stl.sh turkiye cikti -D 'personal_name="AYŞE"' -D mech_tolerance=0.35
set -euo pipefail
cd "$(dirname "$0")/.."
COUNTRY="${1:-bosnia}"; OUT="${2:-stl_export}"; shift $(( $# > 2 ? 2 : $# ))
OPENSCAD="${OPENSCAD:-openscad}"
[ "$(uname)" = Darwin ] && [ -z "$(command -v "$OPENSCAD")" ] && OPENSCAD=/Applications/OpenSCAD.app/Contents/MacOS/OpenSCAD
mkdir -p "$OUT"
# panel_curved OpenSCAD 2021.01'de uzun sürer; istemezseniz SKIP_CURVED=1
PARTS="base latch_spring drawer_housing drawer drawer_handle rear_wall center_shaft bearing_bushing rotor platform_ring photo_frame cover_shell top_cap trim_ring medallion medallion_ring compass_emblem trim_swirl name_plate tolerance_gauge tolerance_pin photo_template panel_flat"
[ "${SKIP_CURVED:-0}" = 1 ] || PARTS="$PARTS panel_curved"
for p in $PARTS; do
  n="$p"; case "$p" in panel_*) n="${COUNTRY}_$p";; esac
  echo "-> $n"; "$OPENSCAD" -o "$OUT/$n.stl" -D "part=\"$p\"" -D "country=\"$COUNTRY\"" "$@" scad/main.scad 2>&1 | grep -E "WARNING|ERROR" || true
  [ -s "$OUT/$n.stl" ] || { echo "HATA: $n üretilemedi"; exit 1; }
done
echo "Tamam: $OUT"
