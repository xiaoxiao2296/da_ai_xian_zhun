// 程序化修仙水墨风 BGM（Web Audio API，无需外部音频文件）
// 设计：五声音阶（宫商角徵羽）古琴拨奏 + 低频 Pad 铺底 + 偶发箫声长音
// 全部用振荡器/噪声合成，循环调度，带静音开关。

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let padGain: GainNode | null = null;
let timer: number | null = null;
let started = false;
let muted = false;

// 五声音阶（C 宫调，单位 Hz）：C D E G A，跨两个八度
const PENTA = [
  130.81, 146.83, 164.81, 196.0, 220.0, // 低八度 宫商角徵羽
  261.63, 293.66, 329.63, 392.0, 440.0, // 中八度
  523.25, 587.33, 659.25,               // 高八度点缀
];

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.2;
    master.connect(ctx.destination);
    padGain = ctx.createGain();
    padGain.gain.value = 0.18;
    padGain.connect(master);
  }
  return ctx;
}

// 古琴拨奏：基频 + 衰减包络 + 轻微弯音
function pluck(freq: number, when: number, dur = 1.6, vol = 0.5) {
  if (!ctx || !master) return;
  const t = when;
  const osc = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'triangle';
  osc2.type = 'sine';
  osc.frequency.setValueAtTime(freq, t);
  osc2.frequency.setValueAtTime(freq * 2.001, t);
  // 古琴式柔和起音与长衰减
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g);
  osc2.connect(g);
  g.connect(master);
  osc.start(t);
  osc2.start(t);
  osc.stop(t + dur + 0.05);
  osc2.stop(t + dur + 0.05);
}

// 箫声：缓慢起落的 sine，带颤音
function flute(freq: number, when: number, dur = 3.2) {
  if (!ctx || !master) return;
  const t = when;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  const vib = ctx.createOscillator();
  const vibG = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, t);
  vib.frequency.value = 5.2;
  vibG.gain.value = freq * 0.012;
  vib.connect(vibG);
  vibG.connect(osc.frequency);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.22, t + dur * 0.3);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g);
  g.connect(master);
  osc.start(t);
  vib.start(t);
  osc.stop(t + dur + 0.05);
  vib.stop(t + dur + 0.05);
}

// 低频 Pad：两个失谐 sine 长音，营造水墨空灵底噪
function startPad() {
  if (!ctx || !padGain) return;
  const base = 65.41; // C2
  [base, base * 1.5, base * 2.005].forEach((f, i) => {
    const osc = ctx!.createOscillator();
    const g = ctx!.createGain();
    osc.type = 'sine';
    osc.frequency.value = f;
    g.gain.value = i === 0 ? 0.6 : 0.3;
    const lfo = ctx!.createOscillator();
    const lfoG = ctx!.createGain();
    lfo.frequency.value = 0.07 + i * 0.03;
    lfoG.gain.value = 0.12;
    lfo.connect(lfoG);
    lfoG.connect(g.gain);
    osc.connect(g);
    g.connect(padGain!);
    osc.start();
    lfo.start();
  });
}

// 调度一段旋律（约 8 秒循环）
function scheduleLoop() {
  if (!ctx || muted) return;
  const now = ctx.currentTime + 0.1;
  const step = 0.62; // 每个音符间隔（舒缓）
  // 主旋律：随机游走于五声音阶，落点偏向中低音
  let idx = 5;
  for (let i = 0; i < 13; i++) {
    // 随机前/后移动 1-2 步，限制在音阶内
    idx += Math.random() < 0.5 ? -1 : 1;
    if (Math.random() < 0.3) idx += Math.random() < 0.5 ? -1 : 1;
    idx = Math.max(0, Math.min(PENTA.length - 1, idx));
    const when = now + i * step;
    pluck(PENTA[idx], when, 1.4 + Math.random() * 0.6, 0.32 + Math.random() * 0.18);
    // 每 4 拍点缀一个高音泛音
    if (i % 4 === 3) pluck(PENTA[Math.min(PENTA.length - 1, idx + 3)], when + 0.18, 0.9, 0.18);
  }
  // 偶发箫声长音（约 30% 概率）
  if (Math.random() < 0.35) {
    const f = PENTA[5 + Math.floor(Math.random() * 4)];
    flute(f, now + 2.5, 3.6);
  }
}

export function startBgm() {
  ensureCtx();
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume();
  if (started) return;
  started = true;
  startPad();
  scheduleLoop();
  timer = window.setInterval(scheduleLoop, 8200);
}

export function toggleMute(): boolean {
  muted = !muted;
  if (master && ctx) {
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(muted ? 0 : 0.2, ctx.currentTime, 0.3);
  }
  return muted;
}

export function isMuted() {
  return muted;
}
