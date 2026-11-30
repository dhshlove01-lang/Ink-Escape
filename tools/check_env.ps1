# 이 기기에서 작업할 준비가 됐는지 한 번에 확인 (2026-11-30 사용자: 기기에 설치할 게 있으면 AI 가 먼저 말해 줘야 한다)
# 아무것도 설치하지 않는다 — 빠진 것과 설치 방법만 알려 준다. AI 는 작업 시작 전에 이걸 돌리고 결과를 사용자에게 먼저 알린다.
# 쓰는 법 (저장소 루트):  pwsh -File tools/check_env.ps1
$miss = @()
function Show($ok, $name, $detail, $fix) {
  if ($ok) { Write-Host "  OK    $name — $detail" }
  else { Write-Host "  없음  $name — $fix" -ForegroundColor Yellow; $script:miss += $name }
}
$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')

Write-Host '== 꼭 필요 (코드 작업·시험)'
$node = try { (& node --version) } catch { $null }
Show $node 'Node.js' $node 'nodejs.org 에서 LTS 설치 (npm test·모의전 tools/sim.mjs 에 필요)'
$git = try { (& git --version) } catch { $null }
Show $git 'Git' $git 'git-scm.com 에서 설치'
$remote = try { (& git remote get-url origin) } catch { $null }
$useHttp = try { (& git config credential.useHttpPath) } catch { $null }
Show ($useHttp -eq 'true') 'GitHub 푸시 설정' "origin $remote" "git config credential.useHttpPath true 후 Terminal 에서 git push → 사용자가 dhshlove01-lang 으로 로그인 (HANDOFF 실행·검증)"

Write-Host '== 브라우저 시험 (smoke)'
$pw = $false
if ($node) { $root = (& npm root -g); $pw = Test-Path (Join-Path $root 'playwright') }
Show $pw 'Playwright' 'smoke 가능' 'npm install -g playwright 후 node "$(npm root -g)\playwright\cli.js" install chromium (약 740MB)'
$chrom = Test-Path "$env:LOCALAPPDATA\ms-playwright\chromium*"
Show $chrom 'Chromium (Playwright 용)' '설치됨' '위 명령의 install chromium'

Write-Host '== 3D 소품 만들기 (선택 — ComfyUI)'
$gpu = try { (& nvidia-smi --query-gpu=name,memory.total --format=csv,noheader) } catch { $null }
Show $gpu 'NVIDIA 그래픽카드' $gpu '없으면 이 기기에선 2D→3D 생성 불가 (만든 GLB 를 받아 쓰기만)'
$comfy = Test-Path "$env:LOCALAPPDATA\Programs\Comfy Desktop\Comfy Desktop.exe"
Show $comfy 'ComfyUI Desktop' '설치됨' 'comfy.org 에서 설치 (NVIDIA 선택, EULA 는 사용자가 동의) → 그다음 pwsh -File tools/comfyui_setup.ps1'
if ($comfy) { Write-Host '        모델 확인: pwsh -File tools/comfyui_setup.ps1 -CheckOnly' }

Write-Host ''
if ($miss.Count) { Write-Host ("빠진 것: " + ($miss -join ', ')) -ForegroundColor Yellow } else { Write-Host '모두 준비됨' }
