/**
 * js/main.js
 * トロッコアドベンチャー：ワールドフラッグ197
 * 全体統合コントローラー（画面遷移・ゲームループ・ジャイロ/タッチ/キー操作・セーブ管理）
 */

import { COUNTRIES } from "./data.js"; // ※ステップ2のファイル名が countries.js の場合は "./countries.js" に変更してください
import { TroccoScene3D } from "./scene3d.js";
import { AudioEngine } from "./audio.js";
import { ShareEngine } from "./share.js";
import { QuizEngine, COURSE_DEFS, MODE_DEFS, DIFFICULTY_DEFS } from "./quiz.js";
import { PassportUI } from "./passport.js";

const STORAGE_KEY = "trocco_world_flags_197_v1";

// =========================================================================
// セーブデータ管理（複数プロフィール・スタンプ・お土産・設定・JSON入出力）
// =========================================================================

class ProfileStorageAdapter {
  constructor() {
    this.data = this._load();
  }

  _createDefaultProfile(id = "p_main", name = "ぼうけんしゃ") {
    return {
      id,
      name,
      avatarCode: "jp",
      progress: {}, // { [code]: { blue, gold, star, souvenir, correct, wrong } }
      records: {
        endlessBest: 0,
        clearedCourses: {}
      }
    };
  }

  _createDefaultState() {
    const first = this._createDefaultProfile();
    return {
      version: 1,
      activeProfileId: first.id,
      profiles: [first],
      settings: {
        soundEnabled: true,
        quality: "medium",
        gyroEnabled: false
      }
    };
  }

  _load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return this._createDefaultState();
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.profiles) || parsed.profiles.length === 0) {
        return this._createDefaultState();
      }
      return parsed;
    } catch {
      return this._createDefaultState();
    }
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch (err) {
      console.warn("セーブデータの保存に失敗しました:", err);
    }
  }

  getSettings() {
    return this.data.settings;
  }

  updateSettings(patch) {
    this.data.settings = { ...this.data.settings, ...patch };
    this.save();
  }

  getAllProfiles() {
    return this.data.profiles;
  }

  getActiveProfile() {
    return (
      this.data.profiles.find((p) => p.id === this.data.activeProfileId) ||
      this.data.profiles[0]
    );
  }

  switchProfile(id) {
    if (this.data.profiles.some((p) => p.id === id)) {
      this.data.activeProfileId = id;
      this.save();
    }
  }

  addProfile(name) {
    const clean = String(name || "").trim().slice(0, 14) || `プレイヤー${this.data.profiles.length + 1}`;
    const id = `p_${Date.now().toString(36)}`;
    const profile = this._createDefaultProfile(id, clean);
    this.data.profiles.push(profile);
    this.data.activeProfileId = id;
    this.save();
    return profile;
  }

  renameActiveProfile(name) {
    const clean = String(name || "").trim().slice(0, 14);
    if (!clean) return;
    this.getActiveProfile().name = clean;
    this.save();
  }

  setAvatarCode(code) {
    this.getActiveProfile().avatarCode = String(code || "jp").toLowerCase();
    this.save();
  }

  recordAnswer({ code, isCorrect, stampType }) {
    const profile = this.getActiveProfile();
    const key = String(code || "").toLowerCase();
    if (!profile.progress[key]) {
      profile.progress[key] = {
        blue: false,
        gold: false,
        star: false,
        souvenir: false,
        correct: 0,
        wrong: 0
      };
    }
    const rec = profile.progress[key];
    if (isCorrect) {
      rec.correct += 1;
      if (stampType === "blue") rec.blue = true;
      if (stampType === "gold") rec.gold = true;
      if (stampType === "star") rec.star = true;
    } else {
      rec.wrong += 1;
    }
    this.save();
  }

  recordSessionResult(summary) {
    const profile = this.getActiveProfile();
    let isNewRecord = false;
    let isNewSouvenir = false;

    if (summary.isEndless && summary.score > (profile.records.endlessBest || 0)) {
      profile.records.endlessBest = summary.score;
      isNewRecord = true;
    }

    if (summary.cleared && summary.course) {
      profile.records.clearedCourses[summary.course] = true;
    }

    if (summary.souvenirCountry) {
      const code = summary.souvenirCountry.code;
      if (!profile.progress[code]) {
        profile.progress[code] = {
          blue: false,
          gold: false,
          star: false,
          souvenir: false,
          correct: 0,
          wrong: 0
        };
      }
      if (!profile.progress[code].souvenir) {
        profile.progress[code].souvenir = true;
        isNewSouvenir = true;
      }
    }

    this.save();
    return { isNewRecord, isNewSouvenir };
  }

  getWeakCodes() {
    const progress = this.getActiveProfile().progress || {};
    return Object.entries(progress)
      .filter(([, rec]) => (rec.wrong || 0) > (rec.correct || 0))
      .map(([code]) => code);
  }

  getUnlockedCodes() {
    const progress = this.getActiveProfile().progress || {};
    return Object.entries(progress)
      .filter(([, rec]) => rec.blue || rec.gold || rec.star || rec.correct > 0)
      .map(([code]) => code);
  }

  exportJson() {
    return JSON.stringify(this.data, null, 2);
  }

  importJson(jsonStr) {
    const parsed = JSON.parse(jsonStr);
    if (!parsed || !Array.isArray(parsed.profiles) || parsed.profiles.length === 0) {
      throw new Error("セーブデータの形式が正しくありません。");
    }
    this.data = parsed;
    this.save();
  }
}

// =========================================================================
// メインアプリケーションコントローラー
// =========================================================================

class TroccoWorldFlagsApp {
  constructor() {
    this.storage = new ProfileStorageAdapter();
    this.quiz = new QuizEngine(COUNTRIES || []);
    this.scene3d = null;
    this.passportUI = null;

    // 選択中の出撃設定
    this.selectedMode = "battle";
    this.selectedCourse = "mix";
    this.selectedDifficulty = "normal";

    // プレイ中ステート
    this.phase = "title"; // "title" | "playing" | "resolving" | "explanation" | "result" | "passport" | "settings"
    this.selectedSide = "left";
    this.questionStartMs = 0;
    this.questionDurationMs = 7500;
    this.timerRafId = null;
    this.lastUrgentTickSec = -1;
    this.lastSessionSummary = null;
    this.lastSessionFlags = { isNewRecord: false, isNewSouvenir: false };
    this.toastTimerId = null;

    // ジャイロ管理
    this.gyroListening = false;
    this._onDeviceOrientation = this._onDeviceOrientation.bind(this);
    this._onKeyDown = this._onKeyDown.bind(this);
    this._tickQuestionTimer = this._tickQuestionTimer.bind(this);
  }

  init() {
    this._cacheDom();
    this._initScene();
    this._initAudioAndSettings();
    this._initPassport();
    this._bindGlobalEvents();
    this._renderTitleProfile();
    this._syncSelectionButtons();
    this._showScreen("title");
    this._registerServiceWorker();
  }

  _cacheDom() {
    const $ = (id) => document.getElementById(id);
    this.dom = {
      canvas: $("trocco-canvas") || document.querySelector("canvas"),
      toast: $("toast-container"),

      // 各画面コンテナ
      screens: {
        title: $("screen-title"),
        play: $("screen-play"),
        result: $("screen-result"),
        passport: $("screen-passport"),
        settings: $("screen-settings")
      },

      // タイトル画面
      profileNameLabel: $("title-player-name"),
      profileFlagImg: $("title-player-flag"),
      profileStatsLabel: $("title-player-stats"),
      startBtn: $("btn-start-game"),
      openPassportBtn: $("btn-open-passport"),
      openSettingsBtn: $("btn-open-settings"),

      // プレイ中HUD
      hudProgress: $("hud-progress"),
      hudScore: $("hud-score"),
      hudCombo: $("hud-combo"),
      hudTimerBar: $("hud-timer-bar"),
      hudTimerText: $("hud-timer-text"),
      promptTitle: $("prompt-title"),
      promptSub: $("prompt-sub"),
      promptFlagWrap: $("prompt-flag-wrap"),
      promptFlagImg: $("prompt-flag-img"),
      btnChooseLeft: $("btn-choose-left"),
      btnChooseRight: $("btn-choose-right"),
      btnDecideNow: $("btn-decide-now"),
      btnQuitPlay: $("btn-quit-play"),
      leftOptionLabel: $("left-option-label"),
      rightOptionLabel: $("right-option-label"),

      // 解説オーバーレイ（学習モード・誤答振り返り）
      explainOverlay: $("explain-overlay"),
      explainHeadline: $("explain-headline"),
      explainFlag: $("explain-flag"),
      explainMeta: $("explain-meta"),
      explainTrivia: $("explain-trivia"),
      explainCompare: $("explain-compare"),
      btnExplainNext: $("btn-explain-next"),

      // リザルト画面
      resultBadge: $("result-badge"),
      resultScore: $("result-score"),
      resultMeta: $("result-meta"),
      resultSouvenirBox: $("result-souvenir-box"),
      resultList: $("result-answer-list"),
      btnResultRetry: $("btn-result-retry"),
      btnResultShare: $("btn-result-share"),
      btnResultPassport: $("btn-result-passport"),
      btnResultTitle: $("btn-result-title"),

      // パスポート画面
      passportMount: $("passport-mount"),
      btnPassportBack: $("btn-passport-back"),

      // 設定・プロフィール画面
      profileSelect: $("setting-profile-select"),
      profileRenameInput: $("setting-profile-rename"),
      btnProfileRename: $("btn-profile-rename"),
      profileNewInput: $("setting-profile-new"),
      btnProfileAdd: $("btn-profile-add"),
      toggleSound: $("setting-sound"),
      selectQuality: $("setting-quality"),
      toggleGyro: $("setting-gyro"),
      btnExportSave: $("btn-export-save"),
      inputImportSave: $("input-import-save"),
      btnSettingsBack: $("btn-settings-back")
    };
  }

  _initScene() {
    const settings = this.storage.getSettings();
    if (this.dom.canvas) {
      this.scene3d = new TroccoScene3D(this.dom.canvas, {
        quality: settings.quality || "medium",
        THREE: typeof window !== "undefined" ? window.THREE : null,
        models: {
          cartUrl: null,
          cartScale: 1,
          cartRotationY: 0,
          sceneryByCourse: {}
        },
        environment: {
          panoramaUrl: null,
          hdriUrl: null,
          groundColorUrl: null,
          groundRoughnessUrl: null,
          groundNormalUrl: null
        }
      });
      this.scene3d.setTheme(this.selectedCourse);
      this.scene3d.setIdleMode();
    }
  }

  _initAudioAndSettings() {
    const settings = this.storage.getSettings();
    AudioEngine.setEnabled(settings.soundEnabled !== false);
    if (settings.gyroEnabled) {
      this._enableGyro(false);
    }
  }

  _initPassport() {
    if (!this.dom.passportMount) return;
    this.passportUI = new PassportUI({
      container: this.dom.passportMount,
      countries: this.quiz.getAllCountries(),
      storageAdapter: this.storage,
      onAvatarChange: () => this._renderTitleProfile(),
      onToast: (msg) => this.showToast(msg)
    });
  }

  // =========================================================================
  // イベントバインド
  // =========================================================================

  _bindGlobalEvents() {
    // 初回操作でWeb Audioを解放
    const unlockOnce = () => {
      AudioEngine.unlock();
      window.removeEventListener("pointerdown", unlockOnce);
      window.removeEventListener("keydown", unlockOnce);
    };
    window.addEventListener("pointerdown", unlockOnce, { passive: true });
    window.addEventListener("keydown", unlockOnce);
    window.addEventListener("keydown", this._onKeyDown);

    // モード・コース・難易度ボタン（data属性ベースで柔軟にバインド）
    document.querySelectorAll("[data-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        AudioEngine.playButton();
        this.selectedMode = btn.dataset.mode;
        this._syncSelectionButtons();
      });
    });

    document.querySelectorAll("[data-course]").forEach((btn) => {
      btn.addEventListener("click", () => {
        AudioEngine.playButton();
        this.selectedCourse = btn.dataset.course;
        this.scene3d?.setTheme(this.selectedCourse);
        this._syncSelectionButtons();
      });
    });

    document.querySelectorAll("[data-difficulty]").forEach((btn) => {
      btn.addEventListener("click", () => {
        AudioEngine.playButton();
        this.selectedDifficulty = btn.dataset.difficulty;
        this._syncSelectionButtons();
      });
    });

    // タイトル操作
    this.dom.startBtn?.addEventListener("click", () => {
      AudioEngine.playButton();
      this.startGame();
    });
    this.dom.openPassportBtn?.addEventListener("click", () => {
      AudioEngine.playButton();
      this.openPassport();
    });
    this.dom.openSettingsBtn?.addEventListener("click", () => {
      AudioEngine.playButton();
      this.openSettings();
    });

    // プレイ中の左右選択＆即時決定＆中断
    this.dom.btnChooseLeft?.addEventListener("click", () => this.selectSide("left", true));
    this.dom.btnChooseRight?.addEventListener("click", () => this.selectSide("right", true));
    this.dom.btnDecideNow?.addEventListener("click", () => this.confirmCurrentSide());
    this.dom.btnQuitPlay?.addEventListener("click", () => {
      AudioEngine.playButton();
      this.abortToTitle();
    });

    // 解説から次へ
    this.dom.btnExplainNext?.addEventListener("click", () => {
      AudioEngine.playButton();
      this._hideExplanationAndContinue();
    });

    // リザルト操作
    this.dom.btnResultRetry?.addEventListener("click", () => {
      AudioEngine.playButton();
      this.startGame();
    });
    this.dom.btnResultTitle?.addEventListener("click", () => {
      AudioEngine.playButton();
      this.abortToTitle();
    });
    this.dom.btnResultPassport?.addEventListener("click", () => {
      AudioEngine.playButton();
      this.openPassport();
    });
    this.dom.btnResultShare?.addEventListener("click", () => this._shareLastResult());

    // パスポート・設定の戻る
    this.dom.btnPassportBack?.addEventListener("click", () => {
      AudioEngine.playButton();
      this._renderTitleProfile();
      this._showScreen("title");
    });
    this.dom.btnSettingsBack?.addEventListener("click", () => {
      AudioEngine.playButton();
      this._renderTitleProfile();
      this._showScreen("title");
    });

    // 設定・プロフィール操作
    this.dom.profileSelect?.addEventListener("change", (e) => {
      this.storage.switchProfile(e.target.value);
      this._renderSettingsForm();
      this._renderTitleProfile();
      this.showToast(`プレイヤーを「${this.storage.getActiveProfile().name}」に切り替えました。`);
    });

    this.dom.btnProfileRename?.addEventListener("click", () => {
      const val = this.dom.profileRenameInput?.value || "";
      if (!val.trim()) return;
      this.storage.renameActiveProfile(val);
      this._renderSettingsForm();
      this._renderTitleProfile();
      this.showToast("プレイヤー名を変更しました。");
    });

    this.dom.btnProfileAdd?.addEventListener("click", () => {
      const val = this.dom.profileNewInput?.value || "";
      const created = this.storage.addProfile(val);
      if (this.dom.profileNewInput) this.dom.profileNewInput.value = "";
      this._renderSettingsForm();
      this._renderTitleProfile();
      this.showToast(`「${created.name}」を追加しました！`);
    });

    this.dom.toggleSound?.addEventListener("change", (e) => {
      const enabled = Boolean(e.target.checked);
      this.storage.updateSettings({ soundEnabled: enabled });
      AudioEngine.setEnabled(enabled);
      if (enabled) AudioEngine.playButton();
    });

    this.dom.selectQuality?.addEventListener("change", (e) => {
      const quality = e.target.value;
      this.storage.updateSettings({ quality });
      this.scene3d?.setQuality(quality);
      this.showToast("3D画質を変更しました。");
    });

    this.dom.toggleGyro?.addEventListener("change", async (e) => {
      const wantOn = Boolean(e.target.checked);
      if (wantOn) {
        const ok = await this._enableGyro(true);
        if (!ok) {
          e.target.checked = false;
          this.storage.updateSettings({ gyroEnabled: false });
        } else {
          this.storage.updateSettings({ gyroEnabled: true });
          this.showToast("ジャイロ傾き操作をオンにしました！");
        }
      } else {
        this._disableGyro();
        this.storage.updateSettings({ gyroEnabled: false });
      }
    });

    this.dom.btnExportSave?.addEventListener("click", () => {
      const blob = new Blob([this.storage.exportJson()], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `world_flags_197_save_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
      this.showToast("セーブデータを書き出しました。");
    });

    this.dom.inputImportSave?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        this.storage.importJson(text);
        this._renderSettingsForm();
        this._renderTitleProfile();
        this.showToast("セーブデータを読み込みました！");
      } catch (err) {
        this.showToast(err.message || "読み込みに失敗しました。");
      } finally {
        e.target.value = "";
      }
    });
  }

  // =========================================================================
  // 画面表示・タイトル更新
  // =========================================================================

  _showScreen(name) {
    this.phase = name === "play" ? "playing" : name;
    for (const [key, el] of Object.entries(this.dom.screens)) {
      if (!el) continue;
      el.classList.toggle("is-active", key === name);
      el.hidden = key !== name;
    }
  }

  _syncSelectionButtons() {
    document.querySelectorAll("[data-mode]").forEach((btn) => {
      btn.classList.toggle("is-selected", btn.dataset.mode === this.selectedMode);
    });
    document.querySelectorAll("[data-course]").forEach((btn) => {
      btn.classList.toggle("is-selected", btn.dataset.course === this.selectedCourse);
    });
    document.querySelectorAll("[data-difficulty]").forEach((btn) => {
      btn.classList.toggle("is-selected", btn.dataset.difficulty === this.selectedDifficulty);
    });
  }

  _renderTitleProfile() {
    const profile = this.storage.getActiveProfile();
    const avatar = this.quiz.getCountry(profile.avatarCode || "jp");
    const unlockedCount = this.storage.getUnlockedCodes().length;
    const total = this.quiz.getAllCountries().length;

    if (this.dom.profileNameLabel) this.dom.profileNameLabel.textContent = profile.name;
    if (this.dom.profileFlagImg && avatar) {
      this.dom.profileFlagImg.src = avatar.flagUrl;
      this.dom.profileFlagImg.alt = avatar.name;
    }
    if (this.dom.profileStatsLabel) {
      this.dom.profileStatsLabel.textContent = `図鑑 ${unlockedCount}/${total} ｜ エンドレス最高 ${profile.records?.endlessBest || 0}問`;
    }
  }

  openPassport() {
    this._stopTimer();
    AudioEngine.stopRolling();
    this.scene3d?.setIdleMode();
    this._showScreen("passport");
    this.passportUI?.render();
  }

  openSettings() {
    this._stopTimer();
    AudioEngine.stopRolling();
    this.scene3d?.setIdleMode();
    this._renderSettingsForm();
    this._showScreen("settings");
  }

  _renderSettingsForm() {
    const profiles = this.storage.getAllProfiles();
    const active = this.storage.getActiveProfile();
    const settings = this.storage.getSettings();

    if (this.dom.profileSelect) {
      this.dom.profileSelect.innerHTML = profiles
        .map(
          (p) =>
            `<option value="${p.id}" ${p.id === active.id ? "selected" : ""}>${p.name}</option>`
        )
        .join("");
    }
    if (this.dom.profileRenameInput) {
      this.dom.profileRenameInput.value = active.name;
    }
    if (this.dom.toggleSound) this.dom.toggleSound.checked = settings.soundEnabled !== false;
    if (this.dom.selectQuality) this.dom.selectQuality.value = settings.quality || "medium";
    if (this.dom.toggleGyro) this.dom.toggleGyro.checked = Boolean(settings.gyroEnabled);
  }

  abortToTitle() {
    this._stopTimer();
    AudioEngine.stopRolling();
    if (this.dom.explainOverlay) this.dom.explainOverlay.hidden = true;
    this.scene3d?.setIdleMode();
    this._renderTitleProfile();
    this._showScreen("title");
  }

  // =========================================================================
  // ゲーム進行ループ
  // =========================================================================

  startGame() {
    const weakCodes = this.storage.getWeakCodes();
    if (this.selectedCourse === "revenge" && weakCodes.length === 0) {
      this.showToast("苦手な国がまだないため、世界ミックスで補充して出題します！");
    }

    this.quiz.startSession({
      mode: this.selectedMode,
      course: this.selectedCourse,
      difficulty: this.selectedDifficulty,
      weakCodes,
      unlockedCodes: this.storage.getUnlockedCodes()
    });

    this.scene3d?.setTheme(this.selectedCourse);
    if (this.dom.explainOverlay) this.dom.explainOverlay.hidden = true;
    this._showScreen("play");
    this._advanceToNextQuestion();
  }

  _advanceToNextQuestion() {
    const question = this.quiz.nextQuestion();
    if (!question) {
      this._finishSession();
      return;
    }

    this.phase = "playing";
    this.selectedSide = "left";
    this.lastUrgentTickSec = -1;

    // HUD更新
    const s = this.quiz.session;
    if (this.dom.hudProgress) {
      this.dom.hudProgress.textContent = question.total
        ? `第 ${question.number} / ${question.total} 問`
        : `第 ${question.number} 問`;
    }
    if (this.dom.hudScore) this.dom.hudScore.textContent = `正解 ${s.score}`;
    if (this.dom.hudCombo) {
      this.dom.hudCombo.textContent = s.combo > 1 ? `${s.combo} COMBO!` : "";
    }

    if (this.dom.promptTitle) this.dom.promptTitle.textContent = question.promptTitle;
    if (this.dom.promptSub) this.dom.promptSub.textContent = question.promptSub;

    if (this.dom.promptFlagWrap && this.dom.promptFlagImg) {
      if (question.promptFlagUrl) {
        this.dom.promptFlagWrap.hidden = false;
        this.dom.promptFlagImg.src = question.promptFlagUrl;
      } else {
        this.dom.promptFlagWrap.hidden = true;
      }
    }

    if (this.dom.leftOptionLabel) {
      this.dom.leftOptionLabel.textContent = question.isReverse
        ? question.leftOption.label
        : "◀ ひだり";
    }
    if (this.dom.rightOptionLabel) {
      this.dom.rightOptionLabel.textContent = question.isReverse
        ? question.rightOption.label
        : "みぎ ▶";
    }

    this._updateSideButtonsUI();

    // 3Dシーンと走行音を開始
    this.scene3d?.setupQuestion(question.leftOption, question.rightOption, {
      speedMultiplier: question.speedMultiplier
    });
    this.scene3d?.setSelectedSide(this.selectedSide);
    AudioEngine.startRolling(question.speedMultiplier);

    // カウントダウン開始
    this.questionDurationMs = question.timeLimitSec * 1000;
    this.questionStartMs = performance.now();
    this._stopTimer();
    this.timerRafId = requestAnimationFrame(this._tickQuestionTimer);
  }

  selectSide(side, playSound = true) {
    if (this.phase !== "playing") return;
    const normalized = side === "right" ? "right" : "left";
    if (this.selectedSide !== normalized) {
      this.selectedSide = normalized;
      if (playSound) AudioEngine.playSwitch(normalized);
      this.scene3d?.setSelectedSide(normalized);
      this._updateSideButtonsUI();
    }
  }

  _updateSideButtonsUI() {
    this.dom.btnChooseLeft?.classList.toggle("is-selected", this.selectedSide === "left");
    this.dom.btnChooseRight?.classList.toggle("is-selected", this.selectedSide === "right");
  }

  _tickQuestionTimer(now) {
    if (this.phase !== "playing") return;

    const elapsed = now - this.questionStartMs;
    const remainingMs = Math.max(0, this.questionDurationMs - elapsed);
    const ratio = Math.min(1, elapsed / this.questionDurationMs);
    const remainSec = Math.ceil(remainingMs / 1000);

    // 3Dゲートの接近度とタイマーUIを更新
    this.scene3d?.setQuestionProgress(ratio);

    if (this.dom.hudTimerBar) {
      const pct = Math.max(0, 100 - ratio * 100);
      this.dom.hudTimerBar.style.width = `${pct}%`;
      this.dom.hudTimerBar.classList.toggle("is-urgent", remainingMs <= 2500);
    }
    if (this.dom.hudTimerText) {
      this.dom.hudTimerText.textContent = `${(remainingMs / 1000).toFixed(1)}s`;
    }

    if (remainSec <= 3 && remainSec > 0 && remainSec !== this.lastUrgentTickSec) {
      this.lastUrgentTickSec = remainSec;
      AudioEngine.playTick(remainSec <= 2);
    }

    if (remainingMs <= 0) {
      this.confirmCurrentSide();
      return;
    }

    this.timerRafId = requestAnimationFrame(this._tickQuestionTimer);
  }

  _stopTimer() {
    if (this.timerRafId) {
      cancelAnimationFrame(this.timerRafId);
      this.timerRafId = null;
    }
  }

  async confirmCurrentSide() {
    if (this.phase !== "playing") return;
    this.phase = "resolving";
    this._stopTimer();

    const elapsedMs = Math.round(performance.now() - this.questionStartMs);
    const outcome = this.quiz.submitAnswer(this.selectedSide, elapsedMs);
    if (!outcome) return;

    // 学習履歴・スタンプ保存
    this.storage.recordAnswer({
      code: outcome.target.code,
      isCorrect: outcome.isCorrect,
      stampType: outcome.stampEarned
    });

    // 効果音＋3D突破／落下アニメーション
    if (outcome.isCorrect) {
      AudioEngine.playCorrect(outcome.combo);
    } else {
      AudioEngine.playWrong();
    }

    await this.scene3d?.playResolution({
      isCorrect: outcome.isCorrect,
      chosenSide: outcome.chosenSide
    });

    // 学習モードまたは不正解時は解説モーダルを表示
    if (this.selectedMode === "study" || !outcome.isCorrect) {
      this._showExplanation(outcome);
    } else if (outcome.finished) {
      this._finishSession();
    } else {
      this._advanceToNextQuestion();
    }
  }

  _showExplanation(outcome) {
    this.phase = "explanation";
    AudioEngine.stopRolling();
    const exp = outcome.explanation;

    if (!this.dom.explainOverlay) {
      this._hideExplanationAndContinue();
      return;
    }

    if (this.dom.explainHeadline) {
      this.dom.explainHeadline.textContent = exp.headline;
      this.dom.explainHeadline.className = outcome.isCorrect
        ? "explain-headline is-correct"
        : "explain-headline is-wrong";
    }
    if (this.dom.explainFlag) {
      this.dom.explainFlag.src = exp.flagUrl;
      this.dom.explainFlag.alt = exp.countryName;
    }
    if (this.dom.explainMeta) {
      this.dom.explainMeta.textContent = `${exp.regionLabel} ｜ 首都：${exp.capital}`;
    }
    if (this.dom.explainTrivia) this.dom.explainTrivia.textContent = exp.trivia;
    if (this.dom.explainCompare) this.dom.explainCompare.textContent = exp.comparisonNote;
    if (this.dom.btnExplainNext) {
      this.dom.btnExplainNext.textContent = outcome.finished ? "結果を見る" : "次の問題へ進む ▶";
    }

    this.dom.explainOverlay.hidden = false;
  }

  _hideExplanationAndContinue() {
    if (this.dom.explainOverlay) this.dom.explainOverlay.hidden = true;
    if (this.quiz.session?.finished) {
      this._finishSession();
    } else {
      this._advanceToNextQuestion();
    }
  }

  _finishSession() {
    this._stopTimer();
    AudioEngine.stopRolling();
    this.scene3d?.setIdleMode();

    const summary = this.quiz.getSessionSummary();
    if (!summary) {
      this.abortToTitle();
      return;
    }

    const flags = this.storage.recordSessionResult(summary);
    this.lastSessionSummary = summary;
    this.lastSessionFlags = flags;

    if (summary.cleared || flags.isNewRecord) {
      AudioEngine.playClear();
    }
    if (flags.isNewSouvenir) {
      setTimeout(() => AudioEngine.playSouvenir(), 650);
    }

    this._renderResultScreen(summary, flags);
    this._showScreen("result");
  }

  _renderResultScreen(summary, flags) {
    if (this.dom.resultBadge) {
      this.dom.resultBadge.textContent = flags.isNewRecord
        ? "🎉 NEW RECORD!"
        : summary.cleared
          ? "🏆 コース制覇！"
          : "🚂 チャレンジ終了";
    }
    if (this.dom.resultScore) {
      this.dom.resultScore.textContent = summary.isEndless
        ? `${summary.score} 問連続正解`
        : `${summary.score} / ${summary.total} 問正解`;
    }
    if (this.dom.resultMeta) {
      this.dom.resultMeta.textContent = `${summary.modeLabel} ｜ ${summary.courseLabel}（${summary.difficultyLabel}）`;
    }
    if (this.dom.resultSouvenirBox) {
      if (summary.souvenirName) {
        this.dom.resultSouvenirBox.hidden = false;
        this.dom.resultSouvenirBox.textContent = flags.isNewSouvenir
          ? `🎁 NEW お土産ゲット！ ${summary.souvenirName}`
          : `🎁 お土産獲得：${summary.souvenirName}`;
      } else {
        this.dom.resultSouvenirBox.hidden = true;
      }
    }

    if (this.dom.resultList) {
      this.dom.resultList.innerHTML = summary.results
        .map((r) => {
          const c = r.question.target;
          return `
            <div class="result-item ${r.isCorrect ? "is-ok" : "is-ng"}">
              <img src="${c.flagUrl}" alt="${c.name}" />
              <div class="result-item-info">
                <strong>${c.name}</strong>
                <span>${c.regionLabel}・首都：${c.capital}</span>
              </div>
              <div class="result-item-mark">${r.isCorrect ? "⭕" : "❌"}</div>
            </div>
          `;
        })
        .join("");
    }
  }

  async _shareLastResult() {
    if (!this.lastSessionSummary) return;
    const s = this.lastSessionSummary;
    const profile = this.storage.getActiveProfile();
    const avatar = this.quiz.getCountry(profile.avatarCode || "jp");

    if (this.dom.btnResultShare) this.dom.btnResultShare.disabled = true;
    try {
      const blob = await ShareEngine.createResultCardBlob({
        playerName: profile.name,
        modeLabel: s.modeLabel,
        courseLabel: s.courseLabel,
        difficultyLabel: s.difficultyLabel,
        score: s.score,
        total: s.total,
        cleared: s.cleared,
        isEndless: s.isEndless,
        isNewRecord: this.lastSessionFlags.isNewRecord,
        unlockedCount: this.storage.getUnlockedCodes().length,
        totalCountries: this.quiz.getAllCountries().length,
        avatarFlagUrl: avatar?.flagUrl || null,
        souvenirName: s.souvenirName
      });

      const scoreText = s.isEndless ? `${s.score}問連続正解` : `${s.score}/${s.total}問正解`;
      const res = await ShareEngine.shareOrDownload(blob, {
        filename: `trocco_result_${Date.now()}.png`,
        title: "トロッコアドベンチャー：ワールドフラッグ197",
        text: `【${s.modeLabel}／${s.courseLabel}】${scoreText}！ #ワールドフラッグ197`
      });
      this.showToast(res.message);
    } catch (err) {
      console.error(err);
      this.showToast("結果画像の生成に失敗しました。");
    } finally {
      if (this.dom.btnResultShare) this.dom.btnResultShare.disabled = false;
    }
  }

  // =========================================================================
  // キーボード ＆ ジャイロ操作
  // =========================================================================

  _onKeyDown(e) {
    if (this.phase === "playing") {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        e.preventDefault();
        this.selectSide("left", true);
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        e.preventDefault();
        this.selectSide("right", true);
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        this.confirmCurrentSide();
      }
    } else if (this.phase === "explanation") {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        AudioEngine.playButton();
        this._hideExplanationAndContinue();
      }
    }
  }

  async _enableGyro(askPermission = true) {
    if (typeof window === "undefined" || !("DeviceOrientationEvent" in window)) {
      if (askPermission) this.showToast("この端末はジャイロセンサーに対応していません。");
      return false;
    }

    if (
      askPermission &&
      typeof window.DeviceOrientationEvent.requestPermission === "function"
    ) {
      try {
        const perm = await window.DeviceOrientationEvent.requestPermission();
        if (perm !== "granted") {
          this.showToast("ジャイロセンサーの許可が得られませんでした。");
          return false;
        }
      } catch {
        this.showToast("ジャイロセンサーの有効化に失敗しました。");
        return false;
      }
    }

    if (!this.gyroListening) {
      window.addEventListener("deviceorientation", this._onDeviceOrientation);
      this.gyroListening = true;
    }
    return true;
  }

  _disableGyro() {
    if (this.gyroListening) {
      window.removeEventListener("deviceorientation", this._onDeviceOrientation);
      this.gyroListening = false;
    }
    this.scene3d?.setTiltInput(0);
  }

  _onDeviceOrientation(e) {
    if (this.phase !== "playing" || typeof e.gamma !== "number") return;
    const normalized = Math.max(-1, Math.min(1, e.gamma / 25));
    this.scene3d?.setTiltInput(normalized);
    if (normalized <= -0.35) {
      this.selectSide("left", true);
    } else if (normalized >= 0.35) {
      this.selectSide("right", true);
    }
  }

  showToast(message) {
    if (!message) return;
    if (this.dom?.toast) {
      this.dom.toast.textContent = message;
      this.dom.toast.hidden = false;
      this.dom.toast.classList.add("is-visible");
      clearTimeout(this.toastTimerId);
      this.toastTimerId = setTimeout(() => {
        if (this.dom?.toast) {
          this.dom.toast.classList.remove("is-visible");
          this.dom.toast.hidden = true;
        }
      }, 2800);
    } else {
      console.log(message);
    }
  }

  _registerServiceWorker() {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
  }
}

window.addEventListener("DOMContentLoaded", () => {
  const app = new TroccoWorldFlagsApp();
  app.init();
});
```[cite: 5]

### 反映後の確認ポイント
* `js/main.js` をこの内容で保存して再読み込みし、Console の `Uncaught SyntaxError: Unexpected end of input` が消えているか確認してください[cite: 5]。
* もし他にもエラーが出たり、画面のレイアウト（巨大化した国旗画像やボタン配置など）が気になる場合は、Console の表示や `style.css` もあわせて確認しましょう[cite: 4]。

まずは `main.js` を更新してみて、動くようになったか教えていただけますか？
