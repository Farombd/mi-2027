# Servidor chiquito para ver la app en esta compu: http://localhost:8027
# Solo funciona dentro de la compu; nadie de afuera puede entrar.
$raiz = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$tipos = @{
  '.html' = 'text/html; charset=utf-8'; '.css' = 'text/css; charset=utf-8'
  '.js' = 'text/javascript; charset=utf-8'; '.json' = 'application/json; charset=utf-8'
  '.webmanifest' = 'application/manifest+json; charset=utf-8'; '.png' = 'image/png'
}
$servidor = New-Object System.Net.HttpListener
$servidor.Prefixes.Add('http://localhost:8027/')
$servidor.Start()
Write-Host 'Mi 2027 en http://localhost:8027 (Ctrl+C para cortar)'
while ($servidor.IsListening) {
  $pedido = $servidor.GetContext()
  $respuesta = $pedido.Response
  try {
    $ruta = [Uri]::UnescapeDataString($pedido.Request.Url.AbsolutePath).TrimStart('/')
    if ($ruta -eq '') { $ruta = 'index.html' }
    $archivo = [IO.Path]::GetFullPath((Join-Path $raiz $ruta))
    if ($archivo.StartsWith($raiz + '\') -and [IO.File]::Exists($archivo)) {
      $bytes = [IO.File]::ReadAllBytes($archivo)
      $tipo = $tipos[[IO.Path]::GetExtension($archivo)]
      if ($tipo) { $respuesta.ContentType = $tipo }
      $respuesta.Headers.Add('Cache-Control', 'no-store')
      $respuesta.ContentLength64 = $bytes.Length
      $respuesta.OutputStream.Write($bytes, 0, $bytes.Length)
    } else { $respuesta.StatusCode = 404 }
  } catch { Write-Host $_ } finally { try { $respuesta.Close() } catch {} }
}
