param([switch]$Check)
$ErrorActionPreference='Stop'
$homeDir=Split-Path -Parent $PSScriptRoot
$statusDir=Join-Path $env:LOCALAPPDATA 'CodexStarry'
[void][IO.Directory]::CreateDirectory($statusDir)
$log=Join-Path $statusDir 'native.log'
function Write-Status([string]$message){
  Add-Content -LiteralPath $log -Value ("{0:s} {1}" -f (Get-Date),$message) -Encoding UTF8
}
function Show-Notice([string]$message){
  Add-Type -AssemblyName System.Windows.Forms
  [void][System.Windows.Forms.MessageBox]::Show($message,'Codex 星空')
}
function Find-App {
  Get-Process -Name ChatGPT -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $exe }
}
$mutex=New-Object Threading.Mutex($false,'Local\CodexStarryNativeApply')
if(!$mutex.WaitOne(0)){exit}
try{
  $package=Get-AppxPackage -Name OpenAI.Codex | Select-Object -First 1
  if(!$package){throw '未找到 Microsoft Store 版 Codex (OpenAI.Codex)。'}
  $exe=Join-Path $package.InstallLocation 'app\ChatGPT.exe'
  $node=(Get-Command node.exe -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1).Source
  if(!$node){throw '请先安装 Node.js 22.17 或更高版本，然后重新运行。'}
  & $node -e "if (!globalThis.WebSocket || Number(process.versions.node.split('.')[0]) < 22) process.exit(1)"
  if($LASTEXITCODE -ne 0){throw '请使用支持内置 WebSocket 的 Node.js 22.17 或更高版本。'}
  $appScript=Join-Path $PSScriptRoot 'theme.mjs'
  foreach($f in $exe,$node,$appScript,"$homeDir\Codex-Starry.png","$PSScriptRoot\starry.css"){
    if(!(Test-Path -LiteralPath $f)){throw "缺少文件 $f"}
  }
  $level=22
  $motion='on'
  if(Test-Path "$statusDir\preferences.json"){
    $pref=Get-Content "$statusDir\preferences.json" -Raw | ConvertFrom-Json
    if($pref.level -in 8,14,18,22,26,32){$level=[int]$pref.level}
    if($pref.motion -eq $false){$motion='off'}
  }
  if($Check -or $motion -eq 'on'){
    foreach($pose in 'rise','stretch','wink','queen','down','nod','lift','turn'){
      if(!(Test-Path -LiteralPath "$PSScriptRoot\$pose.png")){throw "缺少动作图片 $pose.png"}
    }
  }
  if($Check){
    foreach($scriptPath in $appScript,"$PSScriptRoot\dragon.mjs"){
      & $node --check $scriptPath
      if($LASTEXITCODE -ne 0){throw "Node check failed: $scriptPath"}
    }
    "App=$exe Node=$node Motion=$motion Level=$level Processes=$(@(Find-App).Count)"
    exit
  }
  $state=Join-Path $statusDir 'native-session.json'
  $port=0
  if((Find-App) -and (Test-Path $state)){
    $saved=Get-Content $state -Raw | ConvertFrom-Json
    $owner=Find-App | Where-Object {$_.Id -eq $saved.pid -and $_.StartTime.ToFileTimeUtc().ToString() -eq $saved.started}
    if($owner){$port=[int]$saved.port}
  }
  if(!$port -and (Find-App)){
    Show-Notice '当前 Codex 正在普通模式下运行。请保存工作，在系统托盘右键 Codex 选择 Exit，然后点击确定。星空版会直接打开，原窗口未退出时不会强制关闭。'
    $limit=(Get-Date).AddSeconds(12)
    while((Find-App) -and (Get-Date) -lt $limit){Start-Sleep -Milliseconds 500}
    if(Find-App){throw 'Codex 仍在运行。完全退出后再双击「Codex 星空」。'}
  }
  if(!$port){
    $socket=New-Object Net.Sockets.TcpListener([Net.IPAddress]::Loopback,0)
    $socket.Start()
    $port=$socket.LocalEndpoint.Port
    $socket.Stop()
    Start-Process -FilePath $exe -WorkingDirectory (Split-Path $exe) -ArgumentList "--remote-debugging-address=127.0.0.1 --remote-debugging-port=$port" -WindowStyle Normal
  }
  $limit=(Get-Date).AddSeconds(65)
  do{
    Start-Sleep -Milliseconds 550
    $listeners=@(Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)
    if($listeners.Count -gt 0){break}
  }while((Get-Date) -lt $limit)
  if(!$listeners.Count){throw '此版本没有启用本机调试接口。未修改系统权限。'}
  if($listeners.Count -ne 1 -or $listeners[0].LocalAddress -ne '127.0.0.1'){throw '调试接口不符合本机地址要求，已取消应用。'}
  $owner=Find-App | Where-Object {$_.Id -eq $listeners[0].OwningProcess}
  if(!$owner){throw '无法核对 Codex 进程，已取消应用。'}
  @{pid=$owner.Id;started=$owner.StartTime.ToFileTimeUtc().ToString();port=$port} | ConvertTo-Json | Set-Content -Encoding UTF8 $state
  $result=& $node $appScript $port $level $motion
  if($LASTEXITCODE -ne 0 -or $result -ne 'ready'){throw '主页面未加载星空样式。'}
  Write-Status 'Applied in-page theme.'
}catch{
  if($Check){throw}
  Write-Status $_.Exception.Message
  Show-Notice $_.Exception.Message
  exit 1
}finally{$mutex.ReleaseMutex();$mutex.Dispose()}
