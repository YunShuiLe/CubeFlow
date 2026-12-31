$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
node build.mjs
if ($LASTEXITCODE) {throw 'HTML build failed'}
Add-Type -AssemblyName System.Drawing
$bitmap = [System.Drawing.Bitmap]::new(128,128)
$g = [System.Drawing.Graphics]::FromImage($bitmap)
$g.SmoothingMode = [Drawing.Drawing2D.SmoothingMode]::AntiAlias
function Add-IconPolygon([string] $color,[int[]] $coords){
    $brush=[Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml($color))
    [Drawing.Point[]] $points=for($i=0;$i -lt $coords.Length;$i+=2){[Drawing.Point]::new($coords[$i],$coords[$i+1])}
    $g.FillPolygon($brush,$points)
    $brush.Dispose()
}
Add-IconPolygon '#977aff' @(64,3,122,33,64,63,6,33)
Add-IconPolygon '#704ef7' @(6,39,61,68,61,126,6,97)
Add-IconPolygon '#4c2dd2' @(67,68,122,39,122,97,67,126)
$pen=[Drawing.Pen]::new([Drawing.Color]::White,4)
foreach($line in @(@(34,18,93,49),@(94,18,35,49),@(34,54,34,112),@(94,54,94,112),@(6,68,61,97),@(67,97,122,68))){$g.DrawLine($pen,$line[0],$line[1],$line[2],$line[3])}
$buf=[IO.MemoryStream]::new()
$bitmap.Save($buf,[Drawing.Imaging.ImageFormat]::Png)
$icon=[IO.BinaryWriter]::new([IO.File]::Create((Join-Path $PSScriptRoot 'cube.ico')))
$icon.Write([byte[]]@(0,0,1,0,1,0,128,128,0,0,1,0,32,0))
$icon.Write([int]$buf.Length)
$icon.Write([int]22)
$icon.Write($buf.ToArray())
$icon.Close()
$g.Dispose()
$bitmap.Dispose()
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /codepage:65001 /target:winexe /platform:x64 /optimize+ /out:CubeFlow.exe /win32icon:cube.ico /reference:source\lib\net462\Microsoft.Web.WebView2.Core.dll /reference:source\lib\net462\Microsoft.Web.WebView2.WinForms.dll /resource:source\lib\net462\Microsoft.Web.WebView2.Core.dll,Microsoft.Web.WebView2.Core.dll /resource:source\lib\net462\Microsoft.Web.WebView2.WinForms.dll,Microsoft.Web.WebView2.WinForms.dll /resource:source\build\native\x64\WebView2Loader.dll,WebView2Loader.dll /resource:CubeFlow.html,app.html /reference:"C:\Program Files (x86)\Windows Kits\10\UnionMetadata\10.0.26100.0\Windows.winmd" /reference:System.Runtime.WindowsRuntime.dll /reference:System.Runtime.dll /reference:System.Runtime.InteropServices.WindowsRuntime.dll /reference:System.Web.Extensions.dll Desktop.cs CubeBle.cs
if ($LASTEXITCODE) {throw 'EXE build failed'}
$check=Start-Process -FilePath (Join-Path $PSScriptRoot 'CubeFlow.exe') -ArgumentList '--check' -WindowStyle Hidden -PassThru
if (!$check.WaitForExit(30000)){throw 'Native self test timeout'}
Get-Content desktop-test.txt
if ($check.ExitCode){throw 'Native self test failed'}
