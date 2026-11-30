/**
 * js/audio.js
 * トロッコアドベンチャー：ワールドフラッグ197
 * Web Audio API 効果音・トロッコ走行音・ジングル合成エンジン（完全オフライン）
 */

class SoundManager {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.rollingTimer = null;
    this.rollingStep = 0;
    this.rollingActive = false;
    this.noiseBuffer = null;
  }

  /**
   * ユーザー操作イベント内で呼び出し、AudioContextを確実にアクティブ化する
   */
  unlock() {
    if (typeof window === "undefined") return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.noiseBuffer = this._createNoiseBuffer(this.ctx);
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) {
      this.stopRolling();
    }
  }

  isEnabled() {
    return this.enabled;
  }

  _ensureReady() {
    if (!this.enabled) return null;
    this.unlock();
    if (!this.ctx || this.ctx.state !== "running") return null;
    return this.ctx;
  }

  _createNoiseBuffer(ctx) {
    const length = ctx.sampleRate * 0.5;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  _playTone({
    freq = 440,
    endFreq = null,
    duration = 0.12,
    type = "triangle",
    volume = 0.14,
    delay = 0
  }) {
    const ctx = this._ensureReady();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _playNoiseBurst({ duration = 0.08, filterFreq = 800, volume = 0.08, delay = 0 }) {
    const ctx = this._ensureReady();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(1.4, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  // =========================================================================
  // ゲーム効果音
  // =========================================================================

  /** UIタップ音 */
  playButton() {
    this._playTone({ freq: 620, endFreq: 760, duration: 0.07, type: "sine", volume: 0.09 });
  }

  /** 左右レール切替（カチャン音） */
  playSwitch(side = "left") {
    const base = side === "left" ? 320 : 380;
    this._playNoiseBurst({ duration: 0.055, filterFreq: 1400, volume: 0.09 });
    this._playTone({ freq: base, endFreq: base * 1.45, duration: 0.075, type: "triangle", volume: 0.13 });
  }

  /** 残り時間カウントダウン */
  playTick(isUrgent = false) {
    this._playTone({
      freq: isUrgent ? 980 : 660,
      duration: isUrgent ? 0.08 : 0.05,
      type: isUrgent ? "square" : "sine",
      volume: isUrgent ? 0.09 : 0.06
    });
  }

  /** 正解ゲート突破チャイム（コンボ数に応じて少しずつ上昇） */
  playCorrect(combo = 1) {
    const boost = Math.min(combo - 1, 10) * 18;
    this._playTone({ freq: 523.25 + boost, duration: 0.12, type: "triangle", volume: 0.16, delay: 0 });
    this._playTone({ freq: 659.25 + boost, duration: 0.14, type: "triangle", volume: 0.16, delay: 0.08 });
    this._playTone({ freq: 783.99 + boost, duration: 0.24, type: "triangle", volume: 0.18, delay: 0.16 });
    this._playTone({ freq: 1046.5 + boost, duration: 0.34, type: "sine", volume: 0.14, delay: 0.24 });
  }

  /** 不正解・断崖落下音（ヒューン…ドスン） */
  playWrong() {
    this.stopRolling();
    this._playTone({ freq: 520, endFreq: 110, duration: 0.68, type: "sawtooth", volume: 0.13, delay: 0 });
    this._playTone({ freq: 390, endFreq: 85, duration: 0.65, type: "triangle", volume: 0.12, delay: 0.05 });
    // 着地衝撃音
    this._playNoiseBurst({ duration: 0.24, filterFreq: 260, volume: 0.2, delay: 0.64 });
    this._playTone({ freq: 120, endFreq: 42, duration: 0.28, type: "sine", volume: 0.2, delay: 0.64 });
  }

  /** コース完全制覇ファンファーレ */
  playClear() {
    this.stopRolling();
    const notes = [
      { freq: 523.25, delay: 0.0, dur: 0.14 },
      { freq: 659.25, delay: 0.11, dur: 0.14 },
      { freq: 783.99, delay: 0.22, dur: 0.14 },
      { freq: 1046.5, delay: 0.34, dur: 0.28 },
      { freq: 783.99, delay: 0.56, dur: 0.12 },
      { freq: 1046.5, delay: 0.68, dur: 0.45 }
    ];
    for (const n of notes) {
      this._playTone({ freq: n.freq, duration: n.dur, type: "triangle", volume: 0.16, delay: n.delay });
    }
  }

  /** パスポートスタンプ押印音 */
  playStamp() {
    this._playNoiseBurst({ duration: 0.06, filterFreq: 600, volume: 0.14, delay: 0 });
    this._playTone({ freq: 210, endFreq: 110, duration: 0.09, type: "sine", volume: 0.16, delay: 0 });
    this._playTone({ freq: 880, duration: 0.14, type: "sine", volume: 0.11, delay: 0.08 });
  }

  /** お土産ゲットのキラキラ音 */
  playSouvenir() {
    const arp = [659.25, 783.99, 987.77, 1318.51, 1567.98];
    arp.forEach((f, idx) => {
      this._playTone({
        freq: f,
        duration: 0.2,
        type: "sine",
        volume: 0.12,
        delay: idx * 0.065
      });
    });
  }

  // =========================================================================
  // トロッコ走行ループ音（ガタン・ゴトン）
  // =========================================================================

  startRolling(speedFactor = 1) {
    if (!this.enabled) return;
    this.stopRolling();
    this.rollingActive = true;
    this.rollingStep = 0;

    const intervalMs = Math.max(150, Math.round(280 / Math.max(0.6, speedFactor)));

    const tick = () => {
      if (!this.rollingActive || !this.enabled) return;
      const pattern = this.rollingStep % 4;
      if (pattern === 0 || pattern === 1) {
        const freq = pattern === 0 ? 520 : 660;
        this._playNoiseBurst({ duration: 0.045, filterFreq: freq, volume: 0.042 });
        this._playTone({ freq: pattern === 0 ? 95 : 112, endFreq: 68, duration: 0.05, type: "triangle", volume: 0.045 });
      }
      this.rollingStep += 1;
    };

    tick();
    this.rollingTimer = window.setInterval(tick, intervalMs);
  }

  stopRolling() {
    this.rollingActive = false;
    if (this.rollingTimer) {
      clearInterval(this.rollingTimer);
      this.rollingTimer = null;
    }
  }
}

export const AudioEngine = new SoundManager();
