# Dibuja los iconos de la app (el anillo del puntaje con un tilde) en varios tamanos.
Add-Type -AssemblyName System.Drawing
$destino = Join-Path $PSScriptRoot '..\iconos'
New-Item -ItemType Directory -Force $destino | Out-Null
$destino = (Resolve-Path $destino).Path
foreach ($t in 180, 192, 512) {
  $img = New-Object System.Drawing.Bitmap $t, $t, ([System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
  $g = [System.Drawing.Graphics]::FromImage($img)
  $g.SmoothingMode = 'AntiAlias'
  $area = New-Object System.Drawing.Rectangle -2, -2, ($t + 4), ($t + 4)
  $fondo = New-Object System.Drawing.Drawing2D.LinearGradientBrush $area, ([System.Drawing.ColorTranslator]::FromHtml('#c68adf')), ([System.Drawing.ColorTranslator]::FromHtml('#7a5a9c')), 60
  $g.FillRectangle($fondo, $area)
  $pista = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(80, 255, 255, 255)), ($t * 0.075)
  $trazo = New-Object System.Drawing.Pen ([System.Drawing.Color]::White), ($t * 0.075)
  $trazo.StartCap = 'Round'; $trazo.EndCap = 'Round'; $trazo.LineJoin = 'Round'
  $m = $t * 0.22; $d = $t * 0.56
  $g.DrawEllipse($pista, [single]$m, [single]$m, [single]$d, [single]$d)
  $g.DrawArc($trazo, [single]$m, [single]$m, [single]$d, [single]$d, -90, 285)
  $puntos = @(
    (New-Object System.Drawing.PointF ($t * 0.39), ($t * 0.51)),
    (New-Object System.Drawing.PointF ($t * 0.47), ($t * 0.59)),
    (New-Object System.Drawing.PointF ($t * 0.62), ($t * 0.43)))
  $g.DrawLines($trazo, [System.Drawing.PointF[]]$puntos)
  $img.Save((Join-Path $destino "icono-$t.png"), [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $img.Dispose()
}
