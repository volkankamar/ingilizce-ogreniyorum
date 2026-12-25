@echo off
rem Windows: OpenSCAD ile butun parcalari STL'e aktarir.  Kullanim: export_stl.bat [ulke] [cikti]
setlocal
cd /d "%~dp0.."
set "COUNTRY=%~1"
if "%COUNTRY%"=="" set "COUNTRY=bosnia"
set "OUT=%~2"
if "%OUT%"=="" set "OUT=stl_export"
if "%OPENSCAD%"=="" set "OPENSCAD=C:\Program Files\OpenSCAD\openscad.com"
if not exist "%OUT%" mkdir "%OUT%"
for %%P in (base latch_spring drawer_housing drawer drawer_handle rear_wall center_shaft bearing_bushing rotor platform_ring photo_frame cover_shell top_cap trim_ring medallion medallion_ring compass_emblem trim_swirl name_plate tolerance_gauge tolerance_pin photo_template panel_flat panel_curved) do (
  echo -^> %%P
  "%OPENSCAD%" -o "%OUT%\%%P.stl" -D "part=\"%%P\"" -D "country=\"%COUNTRY%\"" scad\main.scad || (echo HATA %%P & exit /b 1)
)
echo Tamam: %OUT%
