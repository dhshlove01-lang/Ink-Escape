// 그림(PNG) → 3D 모델(GLB): 켜 둔 ComfyUI(127.0.0.1:8188)의 TRELLIS.2 템플릿을 API 로 돌린다 (2026-11-30).
// 준비: ComfyUI Desktop + 모델 (tools/comfyui_setup.ps1). 그림 이름 = 모델 이름 (예: palace_statue.png).
//
//   node tools/comfy_trellis.mjs <png...> [--out <폴더>] [--install]
//     --out      원본 GLB 저장 폴더 (기본: 시스템 임시 폴더 ink-glb)
//     --install  끝나면 tools/glb_shrink.mjs 로 줄여서 assets/models/<이름>.glb 에 넣는다
//     --broken-ok 일부러 깨뜨린 모양(부서진 타일·잔해 등)이라 깨짐 검사를 건너뛴다
//
//   깨짐 검사 (2026-11-30 사용자: "ComfyUI 작업할 때 그래픽 안 깨지게 — 일부러 깨뜨린 모양 제외"):
//     뽑을 때마다 tools/glb_check.mjs 로 구멍·뜯김·떠 있는 부스러기·뒤집힌 면·겹친(접힌) 면을 잰다.
//     깨졌으면 면 수를 늘려 자동으로 다시 뽑고(FACES → ×1.6 → ×2.5, 최대 20000), 그래도 깨지면 설치하지 않고 BROKEN 으로 알린다.
//     통과해도 tools/glb_view.html 로 여러 각도·가까이에서 눈으로 한 번 더 본다 (숫자로 못 잡는 텍스처 번짐 등).
//     --dry      API 그래프만 출력
//   환경변수 FACES(면 수, 기본 6000 — 크게 보이는 거점·랜드마크만 10000~15000) · TEX(텍스처 크기, 기본 1024) · QUALITY=high(느린 원래 품질)
//            SEED(아무 수 — 모양이 이상하게 나오면 씨앗을 바꿔 다시 뽑기)
//
// 템플릿(UI 형식)을 이 ComfyUI 버전의 /object_info 에 맞춰 API 형식으로 바꾼다:
//  · 미리보기 노드는 받은 것을 넘기기만 → 출처를 따라 올라감 · 선택(Switch) 노드는 고른 쪽으로 바로 이음
//  · 새 형식 선택칸(COMFY_DYNAMICCOMBO_V3)은 "부모.자식" 이름 · 화면용 저장 노드(Save3DAdvanced) → SaveGLB
//  · 저장 노드에서 닿지 않는 노드(Pixal3D 갈래 등)는 뺀다
// 템플릿이 바뀌어 노드 번호가 달라지면 아래 OVERRIDE 의 번호를 다시 맞춘다 (--dry 로 확인).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { checkGlb } from './glb_check.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const API = 'http://127.0.0.1:8188';
const TEMPLATE = '3d_pixal3d_trellis2_image_to_model';
const argv = process.argv.slice(2);
const OUT = argv.includes('--out') ? argv[argv.indexOf('--out') + 1] : join(tmpdir(), 'ink-glb');
const tpl = await (await fetch(`${API}/templates/${TEMPLATE}.json`)).json();
const oi = await (await fetch(API + '/object_info')).json();

// 게임 소품에 맞춘 값 (노드 id → { 입력 이름: 값 })
const FACES = Number(process.env.FACES || 6000); // 2026-11-30 사용자 결정: 기본 6천 (기존 Tripo 소품 ~1만보다 가볍게)
const TEX = Number(process.env.TEX || 1024);
const SEED = process.env.SEED ? Number(process.env.SEED) : null; // 다른 결과가 필요할 때만 (기본은 템플릿 고정 씨앗)
// 빠른 설정이 기본 (2026-11-30 사용자: "너무 퀄 좋게 안 해도 됨, 어차피 최적화 — 앞으로 이 설정으로") —
// 샘플링 단계 ~40% 줄이고 형태 키우기 1536 → 1024. 게임에선 면·텍스처를 줄여 쓰니 결과 차이가 작고 시간은 크게 준다.
// 템플릿 원래 품질이 필요할 때만 QUALITY=high.
const FAST = process.env.QUALITY !== 'high';
const override = (FACES) => ({
  ...(FAST ? { 3: { steps: 8 }, 18: { steps: 12 }, 23: { steps: 8 }, 12: { steps: 8 }, 94: { target_resolution: 1024 } } : {}),
  316: { value: true },          // true = TRELLIS.2 (Pixal3D 모델은 안 받음)
  288: { value: TEX },           // UV·텍스처 크기
  147: { texture_size: TEX },
  224: { resolution: TEX, texture_size: TEX },
  233: { resolution: TEX, texture_size: TEX },
  186: { target_face_count: FACES, faces: FACES, target_faces: FACES },
});

const WIDGET = new Set(['INT', 'FLOAT', 'STRING', 'BOOLEAN', 'COMBO', 'COLOR', 'COMFY_DYNAMICCOMBO_V3', 'LOAD_3D']);
const isWidget = (spec) => Array.isArray(spec[0]) || (WIDGET.has(spec[0]) && !spec[1]?.forceInput);
const CONTROL = new Set(['fixed', 'increment', 'decrement', 'randomize']);

function convert(imageName, faces = FACES) {
  const OVERRIDE = override(faces);
  const nodes = new Map(tpl.nodes.map((n) => [n.id, n]));
  const links = new Map(tpl.links.map((l) => [l[0], l]));
  const skip = (n) => /Note$/.test(n.type) || n.mode === 2 || n.mode === 4;
  // 미리보기 노드는 받은 것을 그대로 넘긴다 → 출처를 따라 올라간다
  const passthrough = (n) => /Preview/.test(n.type) && (n.outputs || []).some((o) => o.links?.length);
  const source = (linkId) => {
    let [, from, slot] = links.get(linkId);
    let n = nodes.get(from);
    while (passthrough(n)) {
      const inLink = (n.inputs || []).find((i) => i.link != null).link;
      [, from, slot] = links.get(inLink);
      n = nodes.get(from);
    }
    return [String(from), slot];
  };
  const prompt = {};
  for (const n of tpl.nodes) {
    if (skip(n) || /Preview/.test(n.type)) continue;
    const def = oi[n.type];
    if (!def) throw new Error('노드 없음: ' + n.type);
    const specs = { ...(def.input.required || {}), ...(def.input.optional || {}) };
    const inputs = {};
    const vals = Array.isArray(n.widgets_values) ? [...n.widgets_values] : [];
    const take = (name, spec) => {
      if (spec[0] === 'COMFY_DYNAMICCOMBO_V3') {
        // 선택값 다음에 그 선택의 하위 칸들이 이어진다 → API 이름은 "부모.자식"
        const key = vals.shift();
        inputs[name] = key;
        const opt = spec[1].options.find((o) => o.key === key);
        for (const [sub, sspec] of Object.entries({ ...(opt?.inputs?.required || {}), ...(opt?.inputs?.optional || {}) })) {
          if (isWidget(sspec) && vals.length) inputs[name + '.' + sub] = vals.shift();
        }
        return;
      }
      inputs[name] = vals.shift();
      if (CONTROL.has(vals[0]) && (spec[0] === 'INT' || spec[1]?.control_after_generate)) vals.shift();
    };
    for (const [name, spec] of Object.entries(specs)) {
      if (!isWidget(spec)) continue;
      if (!vals.length) break;
      take(name, spec);
    }
    for (const i of n.inputs || []) if (i.link != null) inputs[i.name] = source(i.link);
    for (const [k, v] of Object.entries(OVERRIDE[n.id] || {})) if (k in specs) inputs[k] = v;
    // SEED=<수>: 템플릿 씨앗이 고정이라 같은 그림은 늘 같은 결과 → 모양이 이상하면(예: 손잡이가 둘) 씨앗을 바꿔 다시 (2026-12-03)
    if (SEED != null && n.type === 'KSampler' && 'seed' in specs) inputs.seed = SEED + n.id;
    if (n.type === 'LoadImage') inputs.image = imageName;
    if (n.type === 'Save3DAdvanced') {
      // 화면용 칸(viewport_state)이 필요한 저장 노드 대신, 파일만 저장하는 SaveGLB
      prompt[n.id] = { class_type: 'SaveGLB', inputs: { mesh: inputs.model_3d, filename_prefix: '3d/ink_' + imageName.replace(/\.png$/, '') } };
      continue;
    }
    prompt[n.id] = { class_type: n.type, inputs };
  }
  // 선택(ComfySwitchNode) 노드는 고른 쪽으로 바로 잇고 지운다 → 안 쓰는 갈래(Pixal3D 모델 등)가 검사에 걸리지 않게
  const switchVal = (sw) => {
    const s = sw.inputs.switch;
    if (Array.isArray(s)) return !!prompt[s[0]]?.inputs?.value;
    return !!s;
  };
  const resolve = (ref) => {
    while (Array.isArray(ref) && prompt[ref[0]]?.class_type === 'ComfySwitchNode') {
      const sw = prompt[ref[0]];
      ref = switchVal(sw) ? sw.inputs.on_true : sw.inputs.on_false;
    }
    return ref;
  };
  for (const p of Object.values(prompt)) for (const [k, v] of Object.entries(p.inputs)) if (Array.isArray(v)) p.inputs[k] = resolve(v);
  // 저장 노드에서 거슬러 닿는 노드만 남긴다
  const keep = new Set();
  const walk = (id) => {
    if (keep.has(id) || !prompt[id]) return;
    keep.add(id);
    for (const v of Object.values(prompt[id].inputs)) if (Array.isArray(v)) walk(String(v[0]));
  };
  for (const [id, p] of Object.entries(prompt)) if (p.class_type === 'SaveGLB') walk(id);
  for (const id of Object.keys(prompt)) if (!keep.has(id)) delete prompt[id];
  return prompt;
}

async function upload(file) {
  const fd = new FormData();
  fd.append('image', new Blob([readFileSync(file)], { type: 'image/png' }), basename(file));
  fd.append('overwrite', 'true');
  const r = await fetch(API + '/upload/image', { method: 'POST', body: fd });
  return (await r.json()).name;
}

async function run(file, faces = FACES) {
  const name = await upload(file);
  const prompt = convert(name, faces);
  const r = await fetch(API + '/prompt', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt, client_id: 'ink-escape' }) });
  const q = await r.json();
  if (!q.prompt_id) throw new Error('큐 실패: ' + JSON.stringify(q).slice(0, 1500));
  const t0 = Date.now();
  for (;;) {
    await new Promise((res) => setTimeout(res, 4000));
    const h = (await (await fetch(API + '/history/' + q.prompt_id)).json())[q.prompt_id];
    if (!h) continue;
    if (h.status?.status_str === 'error') throw new Error('실행 오류: ' + JSON.stringify(h.status.messages).slice(-1500));
    if (!h.status?.completed) continue;
    const files = Object.values(h.outputs).flatMap((o) => [...(o['3d'] || []), ...(o.result || []), ...(o.images || []), ...(o.files || [])]).filter((f) => f?.filename?.endsWith('.glb'));
    if (!files.length) throw new Error('GLB 없음: ' + JSON.stringify(h.outputs).slice(0, 800));
    const f = files[files.length - 1];
    const glb = Buffer.from(await (await fetch(`${API}/view?filename=${encodeURIComponent(f.filename)}&subfolder=${encodeURIComponent(f.subfolder || '')}&type=${f.type || 'output'}`)).arrayBuffer());
    mkdirSync(OUT, { recursive: true });
    const out = join(OUT, basename(file).replace(/\.png$/, '.glb'));
    writeFileSync(out, glb);
    return { out, kb: Math.round(glb.length / 1024), sec: Math.round((Date.now() - t0) / 1000) };
  }
}

const files = argv.filter((a, i) => !a.startsWith('--') && argv[i - 1] !== '--out');
if (argv.includes('--dry')) {
  console.log(JSON.stringify(convert('x.png'), null, 1));
} else {
  const brokenOk = argv.includes('--broken-ok');
  const tries = [...new Set([FACES, Math.round(FACES * 1.6), Math.round(FACES * 2.5)].map((n) => Math.min(20000, n)))];
  for (const f of files) {
    try {
      let r = null, check = null;
      for (const faces of brokenOk ? [FACES] : tries) {
        r = await run(f, faces);
        check = brokenOk ? null : checkGlb(r.out);
        console.log(`${check && !check.ok ? 'BROKEN' : 'OK'} ${basename(f)} (면 ${faces}) → ${r.out} ${r.kb} KB, ${r.sec}s${check && !check.ok ? '  ← ' + check.why.join(', ') : ''}`);
        if (!check || check.ok) break;
      }
      if (check && !check.ok) {
        console.log(`  ✗ 면을 늘려도 깨짐 — 설치하지 않음. 그림을 고쳐(얇은 부분·떠 있는 조각·틈 없애기) 다시 뽑을 것: ${r.out}`);
        continue;
      }
      if (argv.includes('--install')) {
        const dst = join(HERE, '..', 'assets', 'models', basename(r.out));
        const s = spawnSync(process.execPath, [join(HERE, 'glb_shrink.mjs'), r.out, dst], { encoding: 'utf8' });
        console.log(s.stdout.trim() || s.stderr.trim());
        const after = brokenOk ? null : checkGlb(dst); // 줄인 뒤에도 한 번 더
        if (after && !after.ok) console.log(`  ✗ 줄인 뒤 깨짐: ${after.why.join(', ')} — ${dst}`);
      }
    } catch (e) {
      console.log(`FAIL ${basename(f)}: ${e.message}`);
    }
  }
}
