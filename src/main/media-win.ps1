# Reports the current song from the Windows media controls, one line of JSON a second. It stops when the app stops.
param([int]$Owner)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Await($op, $type) { $t = $asTask.MakeGenericMethod($type).Invoke($null, @($op)); if (-not $t.Wait(4000)) { throw 'timeout' }; $t.Result }
$M = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime]
$P = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties, Windows.Media.Control, ContentType = WindowsRuntime]
$R = [Windows.Storage.Streams.IRandomAccessStreamWithContentType, Windows.Storage.Streams, ContentType = WindowsRuntime]
$mgr = Await ($M::RequestAsync()) $M
$last = ''; $tries = 0
function Say($o) { [Console]::Out.WriteLine((ConvertTo-Json $o -Compress)); [Console]::Out.Flush() }
Say @{ ready = $true }
while (Get-Process -Id $Owner -ErrorAction SilentlyContinue) {
  try {
    $cur = $mgr.GetCurrentSession(); $s = $cur
    if (-not $cur -or "$($cur.GetPlaybackInfo().PlaybackStatus)" -ne 'Playing') { foreach ($x in $mgr.GetSessions()) { if ("$($x.GetPlaybackInfo().PlaybackStatus)" -eq 'Playing') { $s = $x; break } } }
    if (-not $s) { Say @{ none = $true } }
    else {
      $m = Await ($s.TryGetMediaPropertiesAsync()) $P; $i = $s.GetPlaybackInfo(); $t = $s.GetTimelineProperties(); $on = "$($i.PlaybackStatus)" -eq 'Playing'; $now = [DateTimeOffset]::UtcNow
      $pos = $t.Position.TotalSeconds; if ($on -and $t.LastUpdatedTime.Year -gt 2000) { $rate = 1.0; if ($i.PlaybackRate) { $rate = [double]$i.PlaybackRate }; $pos += ($now - $t.LastUpdatedTime).TotalSeconds * $rate }
      $len = $t.EndTime.TotalSeconds; if ($len -gt 0 -and $pos -gt $len) { $pos = $len }
      $id = "$($s.SourceAppUserModelId)|$($m.Title)|$($m.Artist)|$($m.AlbumTitle)"
      Say @{ app = $s.SourceAppUserModelId; playing = $on; id = $id; title = $m.Title; artist = $m.Artist; album = $m.AlbumTitle; duration = $len; position = $pos; at = $now.ToUnixTimeMilliseconds() }
      if ($id -ne $last) { $last = $id; $tries = 6 }
      if ($tries -gt 0) { $tries--
        if ($m.Thumbnail) { $r = Await ($m.Thumbnail.OpenReadAsync()) $R; $n = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($r); $b = New-Object System.IO.MemoryStream; $n.CopyTo($b); if ($b.Length -gt 0) { Say @{ art = [Convert]::ToBase64String($b.ToArray()); id = $id }; $tries = 0 }; $n.Dispose(); $b.Dispose() } }
    }
  } catch { Say @{ error = "$($_.Exception.Message)" } }
  Start-Sleep -Milliseconds 1000
}
