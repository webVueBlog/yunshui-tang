// 云水堂音频 —— 全部 WebAudio 合成，无外部资源
// 木鱼(tok) / 磬(qing) / 远钟(bell) / 天灯(chime) / 氛围低鸣(ambient)

export class HallAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
    this._bellTimer = null;
  }

  /** 需在用户手势后调用 */
  ensure() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    if (this.ctx.state === 'suspended' && this.ctx.resume) this.ctx.resume().catch(() => {});
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 1;
    this.master.connect(this.ctx.destination);
    this._startAmbient();
    this._scheduleBell();
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 1, this.ctx.currentTime, 0.05);
  }

  // ---------- 木鱼：短促的 "tok"（连击时 pitch 半音爬升） ----------
  tok(pitch = 0) {
    if (!this.ctx || this.muted) return;
    const f = Math.pow(2, pitch / 12);
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(920 * f, t);
    osc.frequency.exponentialRampToValueAtTime(310 * f, t + 0.055);
    gain.gain.setValueAtTime(0.5, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    osc.connect(gain).connect(this.master);
    osc.start(t); osc.stop(t + 0.15);
    // 起振的木质咔哒声
    const click = this.ctx.createOscillator();
    const cg = this.ctx.createGain();
    click.type = 'square';
    click.frequency.value = 2400;
    cg.gain.setValueAtTime(0.08, t);
    cg.gain.exponentialRampToValueAtTime(0.001, t + 0.018);
    click.connect(cg).connect(this.master);
    click.start(t); click.stop(t + 0.02);
  }

  // ---------- 风铃：有人入堂 ----------
  windbell() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    [1567.98, 2093].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const start = t + i * 0.09;
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.09, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.9);
      osc.connect(gain).connect(this.master);
      osc.start(start); osc.stop(start + 1);
    });
  }

  // ---------- 磬：泛音悠长 ----------
  qing() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    [523.25, 1046.5, 1568, 2093].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f * (1 + i * 0.0008);
      const v = 0.22 / (i + 1.6);
      gain.gain.setValueAtTime(v, t);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 2.8 - i * 0.5);
      osc.connect(gain).connect(this.master);
      osc.start(t); osc.stop(t + 3);
    });
  }

  // ---------- 远钟：山门外隐隐一响 ----------
  bell(volume = 0.06) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    [196, 294, 392.5, 588].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 900;
      osc.type = 'sine';
      osc.frequency.value = f;
      gain.gain.setValueAtTime(volume / (i + 1), t);
      gain.gain.exponentialRampToValueAtTime(0.0005, t + 5.5);
      osc.connect(gain).connect(lp).connect(this.master);
      osc.start(t); osc.stop(t + 6);
    });
  }

  // ---------- 天灯升空：一串上行音 ----------
  chime() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    [659.25, 830.6, 987.77].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      const start = t + i * 0.14;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 1.6);
      osc.connect(gain).connect(this.master);
      osc.start(start); osc.stop(start + 1.8);
    });
  }

  // ---------- 氛围：极轻的低频嗡鸣 + 缓慢起伏 ----------
  _startAmbient() {
    const t = this.ctx.currentTime;
    const ambientGain = this.ctx.createGain();
    ambientGain.gain.value = 0.016;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 240;
    ambientGain.connect(lp).connect(this.master);

    [98, 98.6, 147.2].forEach((f) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;
      osc.connect(ambientGain);
      osc.start(t);
    });

    // 呼吸般的缓慢起伏
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = 0.07; // 约 14 秒一个周期
    lfoGain.gain.value = 0.008;
    lfo.connect(lfoGain).connect(ambientGain.gain);
    lfo.start(t);
  }

  // ---------- 不定时的一记远钟 ----------
  _scheduleBell() {
    const next = 40000 + Math.random() * 60000;
    this._bellTimer = setTimeout(() => {
      this.bell();
      this._scheduleBell();
    }, next);
  }
}
