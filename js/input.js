/**
 * js/input.js
 * トロッコアドベンチャー：ワールドフラッグ197
 * ハイブリッド操作コントローラー（PCキーボード / 画面タップ / スマホ傾きジャイロ）
 *
 * 主な仕様：
 * - PC：← / →、A / D、左右パネルクリック、3D画面左右クリック
 * - スマホ：左右パネルタップ、画面左右タップを標準とし、設定でジャイロON/OFF切替
 * - ジャイロ自動補正：問題開始瞬間（onQuestionStart）の端末角度を0度基準として自動キャリブレーション
 * - ヒステリシス＋スムージング：細かい手のブレによるチャタリング（連続切替）を防止
 */

const SWITCH_THRESHOLD_DEG = 11;    // 左右切替が発火する傾き角度（度）
const MAX_TILT_DISPLAY_DEG = 28;    // 3D演出用ロール値（-1.0〜+1.0）の最大角度
const SMOOTHING_ALPHA = 0.35;       // ローパスフィルタ係数
const GYRO_COOLDOWN_MS = 180;       // ジャイロ切替の最小間隔（誤作動防止）

/**
 * 角度差を -180〜+180 度の範囲へ正規化
 */
function normalizeAngleDiff(current, baseline) {
  let diff = current - baseline;
  while (diff > 180) diff -= 360;
  while (diff < -180) diff += 360;
  return diff;
}

/**
 * 現在の画面回転角度を取得（0, 90, -90/270, 180）
 */
function getScreenOrientationAngle() {
  if (window.screen && window.screen.orientation && typeof window.screen.orientation.angle === 'number') {
    return window.screen.orientation.angle;
  }
  if (typeof window.orientation === 'number') {
    return window.orientation;
  }
  return 0;
}

/**
 * DeviceOrientationEvent から画面左右傾きに対応する軸角度を抽出
 * 右へ傾けると正（+）、左へ傾けると負（-）になるよう統一
 */
function extractHorizontalTiltDeg(event) {
  const beta = typeof event.beta === 'number' ? event.beta : null;
  const gamma = typeof event.gamma === 'number' ? event.gamma : null;
  if (beta === null || gamma === null) return null;

  const angle = ((getScreenOrientationAngle() % 360) + 360) % 360;
  if (angle === 90) {
    // 横向き（左回転）
    return beta;
  }
  if (angle === 270) {
    // 横向き（右回転）
    return -beta;
  }
  if (angle === 180) {
    // 縦向き逆さ
    return -gamma;
  }
  // 通常の縦向き（0度）
  return gamma;
}

/**
 * ジャイロセンサーが端末・ブラウザで利用可能か
 */
export function isGyroSupported() {
  return typeof window !== 'undefined' && 'DeviceOrientationEvent' in window;
}

/**
 * iOS Safari 等で明示的なセンサー許可リクエストが必要か
 */
export function needsGyroPermission() {
  return (
    isGyroSupported() &&
    typeof window.DeviceOrientationEvent.requestPermission === 'function'
  );
}

/**
 * ジャイロセンサーの許可をユーザー操作内から要求する
 * @returns {Promise<{ granted: boolean, message: string }>}
 */
export async function requestGyroPermission() {
  if (!isGyroSupported()) {
    return {
      granted: false,
      message: 'この端末またはブラウザは傾きセンサーに対応していません。'
    };
  }
  if (!needsGyroPermission()) {
    return {
      granted: true,
      message: '傾き操作を利用できます。'
    };
  }
  try {
    const result = await window.DeviceOrientationEvent.requestPermission();
    if (result === 'granted') {
      return {
        granted: true,
        message: '傾きセンサーの使用が許可されました。'
      };
    }
    return {
      granted: false,
      message: '傾きセンサーの使用が許可されませんでした。左右タップで操作できます。'
    };
  } catch {
    return {
      granted: false,
      message: '傾きセンサーの許可取得に失敗しました。HTTPS環境か確認してください。'
    };
  }
}

/**
 * 統合入力コントローラークラス
 */
export class InputController {
  /**
   * @param {object} [options]
   * @param {HTMLElement|null} [options.leftButton] #choice-left
   * @param {HTMLElement|null} [options.rightButton] #choice-right
   * @param {HTMLElement|null} [options.calibrateButton] #btn-gyro-calibrate
   * @param {HTMLElement|null} [options.confirmButton] #btn-study-confirm
   * @param {HTMLElement|null} [options.canvasElement] #game-canvas
   * @param {function('left'|'right', string): void} [options.onSelect] 左右選択変更時コールバック
   * @param {function(): void} [options.onConfirm] 決定操作時コールバック（学習モード時間無制限時）
   * @param {function(number): void} [options.onTilt] 傾き割合（-1〜+1）通知コールバック（3Dカメラ演出用）
   * @param {function(string): void} [options.onCalibrated] キャリブレーション完了通知
   */
  constructor(options = {}) {
    this.leftButton = options.leftButton || document.getElementById('choice-left');
    this.rightButton = options.rightButton || document.getElementById('choice-right');
    this.calibrateButton = options.calibrateButton || document.getElementById('btn-gyro-calibrate');
    this.confirmButton = options.confirmButton || document.getElementById('btn-study-confirm');
    this.canvasElement = options.canvasElement || document.getElementById('game-canvas');

    this.onSelect = typeof options.onSelect === 'function' ? options.onSelect : null;
    this.onConfirm = typeof options.onConfirm === 'function' ? options.onConfirm : null;
    this.onTilt = typeof options.onTilt === 'function' ? options.onTilt : null;
    this.onCalibrated = typeof options.onCalibrated === 'function' ? options.onCalibrated : null;

    this.enabled = false;
    this.confirmEnabled = false;
    this.gyroEnabled = false;
    this.selectedSide = 'left';

    // ジャイロ状態
    this.gyroListening = false;
    this.baselineAngle = null;
    this.smoothedDelta = 0;
    this.lastGyroSwitchAt = 0;

    // バインド済みリスナー保持
    this._handleKeyDown = this._handleKeyDown.bind(this);
    this._handleLeftPointer = this._handleLeftPointer.bind(this);
    this._handleRightPointer = this._handleRightPointer.bind(this);
    this._handleCanvasPointer = this._handleCanvasPointer.bind(this);
    this._handleCalibrateClick = this._handleCalibrateClick.bind(this);
    this._handleConfirmClick = this._handleConfirmClick.bind(this);
    this._handleDeviceOrientation = this._handleDeviceOrientation.bind(this);

    this._attachBaseListeners();
  }

  _attachBaseListeners() {
    window.addEventListener('keydown', this._handleKeyDown);

    if (this.leftButton) {
      this.leftButton.addEventListener('pointerdown', this._handleLeftPointer);
    }
    if (this.rightButton) {
      this.rightButton.addEventListener('pointerdown', this._handleRightPointer);
    }
    if (this.canvasElement) {
      this.canvasElement.addEventListener('pointerdown', this._handleCanvasPointer);
    }
    if (this.calibrateButton) {
      this.calibrateButton.addEventListener('click', this._handleCalibrateClick);
    }
    if (this.confirmButton) {
      this.confirmButton.addEventListener('click', this._handleConfirmClick);
    }
  }

  /**
   * プレイ中のみ操作を受け付けるよう切替
   */
  setEnabled(isEnabled) {
    this.enabled = Boolean(isEnabled);
    if (!this.enabled && this.onTilt) {
      this.onTilt(0);
    }
    this._syncGyroListener();
  }

  /**
   * 時間無制限（学習モード）の決定操作可否を切替
   */
  setConfirmEnabled(isEnabled) {
    this.confirmEnabled = Boolean(isEnabled);
  }

  /**
   * スマホ傾き操作（ジャイロ）のON/OFFを設定
   */
  setGyroEnabled(isEnabled) {
    this.gyroEnabled = Boolean(isEnabled) && isGyroSupported();
    this._syncGyroListener();
    this._updateControlGuideUI();
  }

  /**
   * 新しい問題の開始時に呼び出す
   * 現在の端末角度を自動でニュートラル基準点として再計測する
   */
  onQuestionStart(defaultSide = 'left') {
    this.selectedSide = defaultSide === 'right' ? 'right' : 'left';
    this.calibrateGyro(false);
    this._syncChoiceButtonUI();
  }

  /**
   * ジャイロの基準角度（ニュートラル）をリセット
   * @param {boolean} [notify=true] 手動リセット時にコールバック通知するか
   */
  calibrateGyro(notify = true) {
    this.baselineAngle = null;
    this.smoothedDelta = 0;
    this.lastGyroSwitchAt = 0;
    if (this.onTilt) {
      this.onTilt(0);
    }
    if (notify && this.onCalibrated) {
      this.onCalibrated('現在の端末の角度を基準（まっすぐ）に設定しました。');
    }
  }

  /**
   * 選択ルートをプログラム側または入力から変更する
   * @param {'left'|'right'} side
   * @param {string} [source='api'] 'keyboard' | 'tap' | 'canvas' | 'gyro' | 'api'
   * @param {boolean} [silent=false] コールバック発火を抑制するか
   */
  selectSide(side, source = 'api', silent = false) {
    if (side !== 'left' && side !== 'right') return;
    const changed = this.selectedSide !== side;
    this.selectedSide = side;
    this._syncChoiceButtonUI();

    if (changed && !silent && this.onSelect) {
      this.onSelect(side, source);
    }
  }

  getSelectedSide() {
    return this.selectedSide;
  }

  _syncChoiceButtonUI() {
    if (this.leftButton) {
      this.leftButton.classList.toggle('selected', this.selectedSide === 'left');
      this.leftButton.setAttribute('aria-pressed', String(this.selectedSide === 'left'));
    }
    if (this.rightButton) {
      this.rightButton.classList.toggle('selected', this.selectedSide === 'right');
      this.rightButton.setAttribute('aria-pressed', String(this.selectedSide === 'right'));
    }
  }

  _updateControlGuideUI() {
    if (this.calibrateButton) {
      this.calibrateButton.classList.toggle('hidden', !this.gyroEnabled);
    }
    const guideEl = document.getElementById('play-control-guide');
    if (!guideEl) return;

    if (this.gyroEnabled) {
      guideEl.textContent = '傾き操作ON（左右タップ・キー操作も併用可） ／ カウント0で選択側へ突入';
    } else {
      guideEl.textContent = '左右キー・左右タップで切替 ／ カウント0で選択側へ突入';
    }
  }

  _syncGyroListener() {
    const shouldListen = this.enabled && this.gyroEnabled && isGyroSupported();
    if (shouldListen && !this.gyroListening) {
      window.addEventListener('deviceorientation', this._handleDeviceOrientation, true);
      this.gyroListening = true;
    } else if (!shouldListen && this.gyroListening) {
      window.removeEventListener('deviceorientation', this._handleDeviceOrientation, true);
      this.gyroListening = false;
    }
  }

  /* ==========================================================================
     イベントハンドラ
     ========================================================================== */

  _handleKeyDown(event) {
    if (!this.enabled) return;

    // テキスト入力中やセレクトボックス操作中は無視
    const tag = event.target && event.target.tagName ? event.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

    if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
      event.preventDefault();
      this.selectSide('left', 'keyboard');
    } else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
      event.preventDefault();
      this.selectSide('right', 'keyboard');
    } else if (this.confirmEnabled && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      if (this.onConfirm) this.onConfirm();
    }
  }

  _handleLeftPointer(event) {
    if (!this.enabled) return;
    event.preventDefault();
    this.selectSide('left', 'tap');
  }

  _handleRightPointer(event) {
    if (!this.enabled) return;
    event.preventDefault();
    this.selectSide('right', 'tap');
  }

  _handleCanvasPointer(event) {
    if (!this.enabled) return;
    // 画面中央より左なら左ルート、右なら右ルート
    const side = event.clientX < window.innerWidth / 2 ? 'left' : 'right';
    this.selectSide(side, 'canvas');
  }

  _handleCalibrateClick() {
    this.calibrateGyro(true);
  }

  _handleConfirmClick() {
    if (!this.enabled || !this.confirmEnabled) return;
    if (this.onConfirm) this.onConfirm();
  }

  _handleDeviceOrientation(event) {
    if (!this.enabled || !this.gyroEnabled) return;

    const rawAngle = extractHorizontalTiltDeg(event);
    if (rawAngle === null) return;

    // 問題開始後またはリセット後の最初の計測値をニュートラル（0度基準）として自動記録
    if (this.baselineAngle === null) {
      this.baselineAngle = rawAngle;
      this.smoothedDelta = 0;
      return;
    }

    const delta = normalizeAngleDiff(rawAngle, this.baselineAngle);
    this.smoothedDelta =
      this.smoothedDelta * (1 - SMOOTHING_ALPHA) + delta * SMOOTHING_ALPHA;

    // 3D演出用の傾き比（-1.0〜+1.0）を通知
    if (this.onTilt) {
      const ratio = Math.max(-1, Math.min(1, this.smoothedDelta / MAX_TILT_DISPLAY_DEG));
      this.onTilt(ratio);
    }

    // クールダウン＋しきい値による左右切替判定
    const now = performance.now();
    if (now - this.lastGyroSwitchAt < GYRO_COOLDOWN_MS) return;

    if (this.smoothedDelta <= -SWITCH_THRESHOLD_DEG && this.selectedSide !== 'left') {
      this.lastGyroSwitchAt = now;
      this.selectSide('left', 'gyro');
    } else if (this.smoothedDelta >= SWITCH_THRESHOLD_DEG && this.selectedSide !== 'right') {
      this.lastGyroSwitchAt = now;
      this.selectSide('right', 'gyro');
    }
  }

  /**
   * 全リスナーを解除して破棄
   */
  destroy() {
    this.setEnabled(false);
    window.removeEventListener('keydown', this._handleKeyDown);
    if (this.leftButton) {
      this.leftButton.removeEventListener('pointerdown', this._handleLeftPointer);
    }
    if (this.rightButton) {
      this.rightButton.removeEventListener('pointerdown', this._handleRightPointer);
    }
    if (this.canvasElement) {
      this.canvasElement.removeEventListener('pointerdown', this._handleCanvasPointer);
    }
    if (this.calibrateButton) {
      this.calibrateButton.removeEventListener('click', this._handleCalibrateClick);
    }
    if (this.confirmButton) {
      this.confirmButton.removeEventListener('click', this._handleConfirmClick);
    }
  }
}
