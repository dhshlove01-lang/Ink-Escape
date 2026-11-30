# ComfyUI 2D→3D(TRELLIS.2) 준비 — 기기마다 한 번 (2026-11-30)
# 1) 그래픽카드 확인  2) ComfyUI Desktop 모델 폴더 찾기  3) 없는 모델만 받기(이어 받기 가능)  4) ComfyUI 서버 확인
# 쓰는 법 (저장소 루트, PowerShell):  pwsh -File tools/comfyui_setup.ps1        확인만: -CheckOnly
# 먼저 사용자가 ComfyUI Desktop(comfy.org)을 설치하고 첫 설정(NVIDIA·EULA)을 끝내야 한다. 자세한 건 HANDOFF "ComfyUI 설치 기록".
param([switch]$CheckOnly)
$ErrorActionPreference = 'Stop'

$MODELS = @(
  @{ dir = 'diffusion_models';    url = 'https://huggingface.co/Comfy-Org/TRELLIS.2/resolve/main/diffusion_models/trellis_2_int8_convrot.safetensors'; gb = 4.89 },
  @{ dir = 'vae';                 url = 'https://huggingface.co/Comfy-Org/Pixal3D/resolve/main/vae/trellis_2_shape_vae_bf16.safetensors'; gb = 1.02 },
  @{ dir = 'vae';                 url = 'https://huggingface.co/Comfy-Org/Pixal3D/resolve/main/vae/trellis_2_texture_vae_bf16.safetensors'; gb = 0.88 },
  @{ dir = 'clip_vision';         url = 'https://huggingface.co/Comfy-Org/Pixal3D/resolve/main/clip_vision/dino_v3_L_naf_fp32.safetensors'; gb = 1.13 },
  @{ dir = 'background_removal';  url = 'https://huggingface.co/Comfy-Org/BiRefNet/resolve/main/background_removal/birefnet.safetensors'; gb = 0.41 },
  @{ dir = 'geometry_estimation'; url = 'https://huggingface.co/Comfy-Org/MoGe/resolve/main/geometry_estimation/moge_2_vitl_normal_fp16.safetensors'; gb = 0.62 }
)

Write-Host '== 1. 그래픽카드'
$gpu = $null
try { $gpu = (& nvidia-smi --query-gpu=name,memory.total --format=csv,noheader,nounits) } catch {}
if (-not $gpu) { Write-Host '  NVIDIA 그래픽카드가 없음 → 이 기기에선 2D→3D 를 못 돌린다 (그림 생성도 매우 느림).' -ForegroundColor Red }
else {
  $name, $mb = $gpu.Split(',') | ForEach-Object { $_.Trim() }
  $vram = [math]::Round([double]$mb / 1024, 1)
  $msg = if ($vram -ge 12) { '넉넉함' } elseif ($vram -ge 8) { '빠듯하지만 int8 모델로 됨 (사무실 PC RTX 4060 8GB 와 같은 급)' } else { '8GB 미만 → 3D 생성이 안 될 수 있음' }
  Write-Host "  $name, VRAM ${vram}GB — $msg"
}

Write-Host '== 2. ComfyUI Desktop 모델 폴더'
$yaml = Get-ChildItem "$env:APPDATA\Comfy Desktop\instance-model-paths\*.yaml" -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending | Select-Object -First 1
$base = $null
if ($yaml) { $m = Select-String -Path $yaml.FullName -Pattern "^\s+base_path:\s*'([A-Za-z]:[^']+)'" | Select-Object -First 1; if ($m) { $base = $m.Matches[0].Groups[1].Value } }
if (-not $base) { $base = "$env:LOCALAPPDATA\Comfy-Desktop\ComfyUI-Shared\models" }
if (-not (Test-Path $base)) { Write-Host "  모델 폴더가 없음 ($base) → ComfyUI Desktop 을 먼저 설치하고 첫 설정을 끝낼 것." -ForegroundColor Red; exit 1 }
Write-Host "  $base"
$free = [math]::Round((Get-PSDrive ($base.Substring(0,1))).Free / 1GB)
Write-Host "  남은 공간 ${free}GB (필요 약 9GB)"

Write-Host '== 3. 모델 파일'
foreach ($x in $MODELS) {
  $dir = Join-Path $base $x.dir
  $file = Join-Path $dir (($x.url -split '/')[-1])
  $have = if (Test-Path $file) { (Get-Item $file).Length / 1GB } else { 0 }
  $ok = $have -ge $x.gb * 0.99
  Write-Host ("  {0,-4} {1} ({2:N2}/{3}GB)" -f ($(if ($ok) { 'OK' } else { '없음' })), (Split-Path $file -Leaf), $have, $x.gb)
  if (-not $ok -and -not $CheckOnly) {
    New-Item -ItemType Directory -Force $dir | Out-Null
    & curl.exe -L -C - --retry 5 -S -o $file $x.url
  }
}

Write-Host '== 4. ComfyUI 서버 (켜져 있어야 AI 가 대신 돌릴 수 있음)'
try {
  $s = Invoke-RestMethod 'http://127.0.0.1:8188/system_stats' -TimeoutSec 3
  Write-Host "  켜져 있음: ComfyUI $($s.system.comfyui_version), $($s.devices[0].name)"
  $nodes = (Invoke-RestMethod 'http://127.0.0.1:8188/object_info' -TimeoutSec 20).PSObject.Properties.Name
  Write-Host ('  TRELLIS.2 노드: ' + $(if ($nodes -contains 'Trellis2Conditioning') { '있음' } else { '없음 → ComfyUI Desktop 업데이트 필요' }))
} catch { Write-Host '  꺼져 있음 → ComfyUI Desktop 을 실행해 둘 것 (모델을 받은 뒤라면 다시 켜야 목록에 보인다)' -ForegroundColor Yellow }
