/* ==========================================================================
   js/main.js
   トロッコアドベンチャー：ワールドフラッグ197（v3.1）
   - マリオカート風スタートカウントダウン（3・2・1・出発！）
   - クリア後ウイニングセレモニー（360度カメラ周回演出）
   - トロッコ改造スタジオ（国旗掲揚・国旗ラッピング・197カ国制覇ブルーインパルス）
   - 既存データ完全保持 ＆ 保護者用データ書き出し・復元
   ========================================================================== */

(function (global) {
  "use strict";

  const FAMILY_STORAGE_KEY = "world_flag_197_family_profiles_v1";

  const RUBY_MODES = [
    { id: "all", label: "すべてルビ（低学年）" },
    { id: "hard", label: "むずかしい言葉だけ" },
    { id: "none", label: "ルビなし（大人）" }
  ];

  const QUALITY_LABELS = {
    high: "高画質",
    medium: "標準",
    low: "軽量"
  };

  let familyStore = null;
  let selectedMode = "battle";
  let selectedDifficulty = "normal";
  let selectedCourse = "mix";

  let activeSession = null;
  let currentQuestion = null;
  let selectedSide = "left";
  let questionActive = false;
  let transitionLocked = false;
  let remainingTime = 6.0;
  let totalQuestionTime = 6.0;
  let lastWarningSecond = 99;
  let timerFrameId = null;
  let lastFrameTime = 0;

  let countdownFrameId = null;
  let ceremonyTimerId = null;

  let gyroBaselineGamma = null;
  let lastRawGamma = null;
  let toastTimerId = null;

  function createMemberProfile(id, name, avatarCode) {
    return {
      id: id,
      name: name,
      avatarCode: avatarCode || "jp",
      stamps: {},
      souvenirs: {},
      wrongHistory: [],
      unlockedGlossary: [],
      bestEndless: 0,
      totalClearCount: 0,
      garage: global.FlagGarage
        ? global.FlagGarage.getDefaultGarageConfig()
        : {
            vehicle: "trocco",
            soundTheme: "trocco",
            tone: "one",
            mainColor: "red",
            subColor: "ivory",
            flagCode: "jp",
            finish: "matte",
            wheel: "steel",
            front: "single",
            back: "flag_pole",
            number: "01",
            plateStyle: "white"
          },
      exam: {
        highestRankIndex: -1,
        passedRanks: {},
        bestScores: {}
      },
      settings: {
        rubyMode: "hard",
        gyroEnabled: false,
        quality: "medium"
      }
    };
  }

  function createDefaultFamilyStore() {
    const m1 = createMemberProfile("member_taro", "たろう", "jp");
    const m2 = createMemberProfile("member_papa", "パパ", "us");
    const m3 = createMemberProfile("member_mama", "ママ", "fr");
    return {
      version: 3,
      activeMemberId: m1.id,
      muted: false,
      members: [m1, m2, m3]
    };
  }

  function loadFamilyStore() {
    try {
      const raw = global.localStorage.getItem(FAMILY_STORAGE_KEY);
      if (!raw) {
        familyStore = createDefaultFamilyStore();
        saveFamilyStore();
        return familyStore;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.members) || parsed.members.length === 0) {
        familyStore = createDefaultFamilyStore();
        saveFamilyStore();
        return familyStore;
      }
      parsed.members = parsed.members.map(function (m, idx) {
        const base = createMemberProfile(
          m.id || "member_" + idx,
          m.name || "メンバー" + (idx + 1),
          m.avatarCode || "jp"
        );
        const mergedExam = global.TroccoExam
          ? global.TroccoExam.normalizeExamRecord(m.exam)
          : Object.assign({}, base.exam, m.exam || {});
        return Object.assign({}, base, m, {
          garage: Object.assign({}, base.garage, m.garage || {}),
          exam: mergedExam,
          settings: Object.assign({}, base.settings, m.settings || {})
        });
      });
      if (!parsed.activeMemberId || !parsed.members.some(function (m) { return m.id === parsed.activeMemberId; })) {
        parsed.activeMemberId = parsed.members[0].id;
      }
      familyStore = parsed;
    } catch (e) {
      familyStore = createDefaultFamilyStore();
    }
    saveFamilyStore();
    return familyStore;
  }

  function saveFamilyStore() {
    if (!familyStore) return;
    try {
      global.localStorage.setItem(FAMILY_STORAGE_KEY, JSON.stringify(familyStore));
    } catch (e) {
      /* ignore */
    }
  }

  function getActiveMember() {
    if (!familyStore) loadFamilyStore();
    const found = familyStore.members.find(function (m) {
      return m.id === familyStore.activeMemberId;
    });
    return found || familyStore.members[0];
  }

  function getMemberRankBadgeData(member) {
    if (global.TroccoExam && typeof global.TroccoExam.getMemberRankInfo === "function") {
      return global.TroccoExam.getMemberRankInfo(member);
    }
    return {
      hasRank: false,
      index: -1,
      name: "未受検",
      shortLabel: "検定未受検",
      tier: "none",
      nextRank: null
    };
  }

  function setActiveMember(memberId) {
    if (!familyStore) return;
    const exists = familyStore.members.some(function (m) {
      return m.id === memberId;
    });
    if (!exists) return;
    familyStore.activeMemberId = memberId;
    saveFamilyStore();
    applyMemberSettingsToApp();
    refreshAllProfileUI();
  }

  function showToast(message) {
    const el = document.getElementById("toast-banner");
    if (!el) return;
    el.textContent = String(message || "");
    el.hidden = false;
    if (toastTimerId !== null) {
      global.clearTimeout(toastTimerId);
    }
    toastTimerId = global.setTimeout(function () {
      el.hidden = true;
    }, 3000);
  }

  function showScreen(screenId) {
    const screens = document.querySelectorAll(".screen");
    screens.forEach(function (sec) {
      sec.hidden = sec.id !== screenId;
    });
    const isStudio = screenId === "screen-garage";
    const isPlaying = screenId === "screen-play";
    document.body.classList.toggle("is-garage-studio", isStudio);
    document.body.classList.toggle("is-playing-mode", isPlaying);
    if (global.TroccoScene3D && typeof global.TroccoScene3D.setMode === "function") {
      global.TroccoScene3D.setMode(isStudio ? "studio" : "play");
    }
    global.scrollTo(0, 0);
  }

  function getRubyModeLabel(modeId) {
    const hit = RUBY_MODES.find(function (r) {
      return r.id === modeId;
    });
    return hit ? hit.label : "むずかしい言葉だけ";
  }

  function applyMemberSettingsToApp() {
    const member = getActiveMember();
    const settings = member.settings || { rubyMode: "hard", gyroEnabled: false, quality: "medium" };

    document.body.setAttribute("data-ruby-mode", settings.rubyMode || "hard");

    if (global.TroccoScene3D) {
      if (typeof global.TroccoScene3D.setQuality === "function") {
        global.TroccoScene3D.setQuality(settings.quality || "medium");
      }
      if (typeof global.TroccoScene3D.applyCustomization === "function" && member.garage) {
        global.TroccoScene3D.applyCustomization(member.garage);
      }
    }

    if (global.TroccoAudio) {
      if (typeof global.TroccoAudio.setMuted === "function") {
        global.TroccoAudio.setMuted(Boolean(familyStore.muted));
      }
      if (typeof global.TroccoAudio.setSoundTheme === "function") {
        global.TroccoAudio.setSoundTheme((member.garage && member.garage.soundTheme) || "trocco");
      }
    }

    updateTopbarUI();
  }

  function cycleRubyMode() {
    const member = getActiveMember();
    const order = ["all", "hard", "none"];
    const curIdx = order.indexOf(member.settings.rubyMode || "hard");
    const nextMode = order[(curIdx + 1) % order.length];
    member.settings.rubyMode = nextMode;
    saveFamilyStore();
    applyMemberSettingsToApp();
    syncSettingsScreenUI();
    showToast("ふりがな設定を「" + getRubyModeLabel(nextMode) + "」に切り替えました。");
  }

  function updateTopbarUI() {
    const member = getActiveMember();
    const rankInfo = getMemberRankBadgeData(member);
    const avatarCountry =
      global.CountryData && member.avatarCode
        ? global.CountryData.getByCode(member.avatarCode)
        : null;

    const topName = document.getElementById("topbar-member-name");
    const topFlag = document.getElementById("topbar-member-flag");
    const topRankBadge = document.getElementById("topbar-rank-badge");
    const topRuby = document.getElementById("topbar-ruby-label");
    const resultRuby = document.getElementById("result-ruby-label");
    const muteBtn = document.getElementById("btn-topbar-mute");
    const homeExamSub = document.getElementById("home-exam-sub");
    const homeGarageSub = document.getElementById("home-garage-sub");

    if (topName) topName.textContent = member.name;
    if (topFlag && avatarCountry) {
      topFlag.src = avatarCountry.flagUrl;
      topFlag.alt = avatarCountry.name;
    }

    if (topRankBadge) {
      topRankBadge.textContent = rankInfo.hasRank ? rankInfo.name : "未受検";
      topRankBadge.className = "rank-pill-badge is-" + rankInfo.tier;
    }

    if (homeExamSub) {
      homeExamSub.textContent = rankInfo.hasRank
        ? "現在：" + rankInfo.name + (rankInfo.nextRank ? "（次は" + rankInfo.nextRank.name + "）" : "（最高段位）")
        : "5級〜五段に挑戦";
    }

    if (homeGarageSub && global.FlagGarage) {
      const counts = global.FlagGarage.countUnlockedSummary(member);
      homeGarageSub.textContent = "解放済み " + counts.unlocked + " / " + counts.total + "種";
    }

    const rubyLabel = getRubyModeLabel(member.settings.rubyMode);
    if (topRuby) topRuby.textContent = rubyLabel;
    if (resultRuby) resultRuby.textContent = rubyLabel;

    if (muteBtn) {
      const isMuted = Boolean(familyStore.muted);
      muteBtn.setAttribute("aria-pressed", isMuted ? "true" : "false");
      const labelSpan = muteBtn.querySelector(".mute-text");
      if (labelSpan) {
        labelSpan.textContent = isMuted ? "消音中" : "音声ON";
      }
    }
  }

  function renderFamilyPills() {
    const container = document.getElementById("family-member-pills");
    const summaryEl = document.getElementById("player-summary-line");
    if (!container) return;

    const active = getActiveMember();
    container.innerHTML = familyStore.members
      .map(function (m) {
        const isAct = m.id === active.id;
        const flagCountry = global.CountryData ? global.CountryData.getByCode(m.avatarCode) : null;
        const flagUrl = flagCountry ? flagCountry.flagUrl : "https://flagcdn.com/jp.svg";
        const rInfo = getMemberRankBadgeData(m);
        const badgeHtml = rInfo.hasRank
          ? '<span class="rank-pill-badge is-' + rInfo.tier + '">' + rInfo.name + "</span>"
          : "";
        return (
          '<button type="button" class="family-pill ' +
          (isAct ? "is-active" : "") +
          '" data-member-id="' +
          m.id +
          '">' +
          '<img src="' +
          flagUrl +
          '" alt="' +
          m.name +
          '" />' +
          "<span>" +
          m.name +
          "</span>" +
          badgeHtml +
          "</button>"
        );
      })
      .join("");

    container.onclick = function (ev) {
      const btn = ev.target.closest(".family-pill");
      if (!btn) return;
      const id = btn.getAttribute("data-member-id");
      if (id) {
        if (global.TroccoAudio) global.TroccoAudio.playClick();
        setActiveMember(id);
        showToast("プレイヤーを「" + getActiveMember().name + "」に切り替えました。");
      }
    };

    if (summaryEl && global.TroccoPassport) {
      const stats = global.TroccoPassport.computeProgressStats(active.stamps);
      const souvenirCount = Object.keys(active.souvenirs || {}).length;
      const rInfo = getMemberRankBadgeData(active);
      summaryEl.textContent =
        active.name +
        "の記録：検定 " +
        rInfo.shortLabel +
        " ｜ 図鑑制覇 " +
        stats.totalUnlocked +
        " / " +
        stats.totalCount +
        "カ国（" +
        stats.totalPercent +
        "%） ｜ エンドレス最高 " +
        (active.bestEndless || 0) +
        "問 ｜ お土産 " +
        souvenirCount +
        "個";
    }
  }

  function populateStudyStageSelect() {
    const sel = document.getElementById("study-stage-select");
    if (!sel || !global.CountryData) return;

    const stages = global.CountryData.getStages();
    let html = '<option value="unplayed">未体験の国から10問ランダム出題</option>';
    stages.forEach(function (st) {
      const cleanTitle = global.TroccoQuiz
        ? global.TroccoQuiz.stripEmoji(st.title)
        : st.title;
      const count = st.id === 20 ? 7 : 10;
      html +=
        '<option value="' +
        st.id +
        '">ステージ' +
        st.id +
        "：" +
        cleanTitle +
        "（" +
        count +
        "問）</option>";
    });
    sel.innerHTML = html;
    sel.value = "1";
  }

  function syncTitleSetupVisibility() {
    const diffBlock = document.getElementById("setup-difficulty-block");
    const courseBlock = document.getElementById("setup-course-block");
    const studyBlock = document.getElementById("setup-study-block");

    const showDiff = selectedMode === "battle" || selectedMode === "reverse" || selectedMode === "endless";
    const showCourse = selectedMode === "battle" || selectedMode === "reverse" || selectedMode === "endless";
    const showStudy = selectedMode === "study";

    if (diffBlock) diffBlock.hidden = !showDiff;
    if (courseBlock) courseBlock.hidden = !showCourse;
    if (studyBlock) studyBlock.hidden = !showStudy;
  }

  function refreshAllProfileUI() {
    updateTopbarUI();
    renderFamilyPills();
  }

  function recordAnswerToActiveProfile(evalResult, session) {
    const member = getActiveMember();
    const rec = evalResult.record;
    if (!rec || !rec.target) return;

    const code = rec.target.code;
    if (!member.stamps[code]) {
      member.stamps[code] = {
        study: false,
        battle: false,
        reverse: false,
        souvenir: false
      };
    }

    if (evalResult.isCorrect) {
      if (session.mode === "study" || session.mode === "revenge" || session.mode === "retry_wrong") {
        member.stamps[code].study = true;
      } else if (session.mode === "battle" || session.mode === "endless") {
        member.stamps[code].study = true;
        member.stamps[code].battle = true;
      } else if (session.mode === "reverse") {
        member.stamps[code].study = true;
        member.stamps[code].battle = true;
        member.stamps[code].reverse = true;
      }

      member.wrongHistory = (member.wrongHistory || []).filter(function (item) {
        return item.code !== code;
      });
    } else {
      const wrongChosenCode = rec.chosenCountry ? rec.chosenCountry.code : null;
      const existing = (member.wrongHistory || []).find(function (item) {
        return item.code === code;
      });
      if (existing) {
        existing.wrongChosenCode = wrongChosenCode || existing.wrongChosenCode;
        existing.count = (existing.count || 1) + 1;
        existing.updatedAt = Date.now();
      } else {
        member.wrongHistory.unshift({
          code: code,
          wrongChosenCode: wrongChosenCode,
          count: 1,
          updatedAt: Date.now()
        });
      }
      if (member.wrongHistory.length > 60) {
        member.wrongHistory = member.wrongHistory.slice(0, 60);
      }
    }

    if (global.Storage && typeof global.Storage.recordAnswer === "function") {
      global.Storage.recordAnswer(code, evalResult.isCorrect, { mode: session.mode });
    }

    saveFamilyStore();
  }

  function recordSessionEndToActiveProfile(session, souvenirCountry) {
    const member = getActiveMember();

    if (session.mode === "endless") {
      if (session.correctCount > (member.bestEndless || 0)) {
        member.bestEndless = session.correctCount;
      }
    }

    if (!session.fellOut) {
      member.totalClearCount = (member.totalClearCount || 0) + 1;
      if (souvenirCountry) {
        const sCode = souvenirCountry.code;
        member.souvenirs[sCode] = true;
        if (!member.stamps[sCode]) {
          member.stamps[sCode] = { study: true, battle: false, reverse: false, souvenir: true };
        } else {
          member.stamps[sCode].souvenir = true;
        }
      }
    }

    saveFamilyStore();
  }

  function setPlayVisualPhase(phase) {
    const hud = document.getElementById("play-hud-top");
    const promptCard = document.getElementById("play-prompt-card");
    const controls = document.getElementById("play-route-controls");
    const cdOverlay = document.getElementById("play-countdown-overlay");
    const cerOverlay = document.getElementById("play-ceremony-overlay");

    if (hud) hud.hidden = phase !== "quiz";
    if (promptCard) promptCard.hidden = phase !== "quiz";
    if (controls) controls.hidden = phase !== "quiz";
    if (cdOverlay) cdOverlay.hidden = phase !== "countdown";
    if (cerOverlay) cerOverlay.hidden = phase !== "ceremony";
  }

  function cancelCountdownAndCeremony() {
    if (countdownFrameId !== null) {
      global.cancelAnimationFrame(countdownFrameId);
      countdownFrameId = null;
    }
    if (ceremonyTimerId !== null) {
      global.clearTimeout(ceremonyTimerId);
      ceremonyTimerId = null;
    }
  }

  function startNewGame(customParams) {
    const member = getActiveMember();
    if (global.TroccoAudio) {
      global.TroccoAudio.unlock();
      global.TroccoAudio.playClick();
      global.TroccoAudio.setSoundTheme((member.garage && member.garage.soundTheme) || "trocco");
    }

    const unlockedMap = {};
    Object.keys(member.stamps || {}).forEach(function (code) {
      if (global.TroccoPassport && global.TroccoPassport.isCountryUnlocked(member.stamps[code])) {
        unlockedMap[code] = true;
      }
    });

    const stageSel = document.getElementById("study-stage-select");
    const timeSel = document.getElementById("study-time-select");

    const params = Object.assign(
      {
        mode: selectedMode,
        difficulty: selectedDifficulty,
        course: selectedCourse,
        studyStage: stageSel ? stageSel.value : "1",
        studyTime: timeSel ? Number(timeSel.value) : 6,
        unlockedCountryMap: unlockedMap,
        wrongHistory: member.wrongHistory || []
      },
      customParams || {}
    );

    if (!global.TroccoQuiz) {
      showToast("クイズデータの読み込みに失敗しました。再読み込みしてください。");
      return;
    }

    activeSession = global.TroccoQuiz.createSession(params);
    if (!activeSession || !activeSession.questions.length) {
      showToast("出題できる問題が見つかりませんでした。");
      return;
    }

    cancelCountdownAndCeremony();
    selectedSide = "center";
    transitionLocked = false;
    questionActive = false;

    showScreen("screen-play");
    setPlayVisualPhase("countdown");

    const firstQ = activeSession.questions[0];
    if (global.TroccoScene3D) {
      global.TroccoScene3D.applyCustomization(member.garage);
      global.TroccoScene3D.setSelectedSide("center", false);
      global.TroccoScene3D.resetPosition();
      global.TroccoScene3D.setArea(firstQ.area.id);
      global.TroccoScene3D.setCountdownProgress(0);
      global.TroccoScene3D.setRunningState("countdown");
    }

    if (global.TroccoAudio) {
      global.TroccoAudio.setDetourRattle(false);
      global.TroccoAudio.setRailSpeed(0.7);
      global.TroccoAudio.startRailLoop();
    }

    runStartCountdown(function () {
      setPlayVisualPhase("quiz");
      if (global.TroccoAudio) global.TroccoAudio.setRailSpeed(1.0);
      presentQuestion(activeSession.questions[0]);
      startTimerLoop();
    });
  }

  function runStartCountdown(onComplete) {
    const numEl = document.getElementById("countdown-number");
    const subEl = document.getElementById("countdown-sub");
    const member = getActiveMember();
    const isJet = member && member.garage && member.garage.vehicle === "blue_impulse";

    if (subEl) {
      subEl.textContent = isJet ? "ブルーインパルス 編隊離陸！" : "マイトロッコ 出発スタンバイ！";
    }

    const totalSec = 2.4;
    const startNow = performance.now();
    let lastStage = -1;

    function step(now) {
      const elapsed = (now - startNow) / 1000;
      const ratio = Math.min(1, elapsed / totalSec);

      if (global.TroccoScene3D && typeof global.TroccoScene3D.setCountdownProgress === "function") {
        global.TroccoScene3D.setCountdownProgress(ratio);
      }

      let stage = 0;
      let label = "3";
      if (elapsed >= 1.95) {
        stage = 3;
        label = isJet ? "離陸！" : "出発！";
      } else if (elapsed >= 1.3) {
        stage = 2;
        label = "1";
      } else if (elapsed >= 0.65) {
        stage = 1;
        label = "2";
      }

      if (stage !== lastStage) {
        lastStage = stage;
        if (numEl) numEl.textContent = label;
        if (global.TroccoAudio && typeof global.TroccoAudio.playCountdownBeep === "function") {
          global.TroccoAudio.playCountdownBeep(stage === 3);
        }
      }

      if (elapsed >= totalSec) {
        countdownFrameId = null;
        if (typeof onComplete === "function") onComplete();
        return;
      }
      countdownFrameId = global.requestAnimationFrame(step);
    }

    countdownFrameId = global.requestAnimationFrame(step);
  }

  function presentQuestion(q) {
    currentQuestion = q;
    questionActive = true;
    transitionLocked = false;
    lastWarningSecond = 99;
    gyroBaselineGamma = lastRawGamma;

    totalQuestionTime = activeSession.timeLimit;
    remainingTime = totalQuestionTime;

    if (global.TroccoScene3D) {
      global.TroccoScene3D.setArea(q.area.id);
      global.TroccoScene3D.setRunningState("running");
      global.TroccoScene3D.setQuestionVisuals({
        mode: q.isReverse ? "reverse" : "normal",
        leftLabel: q.leftLabel,
        rightLabel: q.rightLabel,
        leftFlagUrl: q.leftFlagUrl,
        rightFlagUrl: q.rightFlagUrl
      });
    }

    const hudProgress = document.getElementById("hud-progress");
    const hudArea = document.getElementById("hud-area");
    const hudCombo = document.getElementById("hud-combo");
    const hudLives = document.getElementById("hud-lives");

    if (hudProgress) {
      hudProgress.textContent =
        activeSession.mode === "endless"
          ? "第" + (q.index + 1) + "問（連続 " + activeSession.correctCount + "問中）"
          : "第" + (q.index + 1) + "問 ／ 全" + activeSession.totalCount + "問";
    }
    if (hudArea) hudArea.textContent = q.area.badgeText;
    if (hudCombo) hudCombo.textContent = "連続正解：" + activeSession.combo;

    if (hudLives) {
      if (activeSession.isNonStopStudy) {
        hudLives.hidden = true;
      } else {
        hudLives.hidden = false;
        let pipsHtml = "";
        for (let i = 0; i < activeSession.maxLives; i++) {
          const isAct = i < activeSession.lives;
          pipsHtml += '<span class="life-pip ' + (isAct ? "is-active" : "") + '"></span>';
        }
        hudLives.innerHTML = pipsHtml;
      }
    }

    const promptSub = document.getElementById("prompt-sub");
    const promptFlagWrap = document.getElementById("prompt-flag-wrap");
    const promptFlagImg = document.getElementById("prompt-flag-img");
    const promptTitle = document.getElementById("prompt-title");
    const promptHint = document.getElementById("prompt-hint");
    const detourBanner = document.getElementById("detour-status-banner");

    if (detourBanner) detourBanner.hidden = true;
    if (promptSub) promptSub.textContent = q.promptSub;
    if (promptTitle) {
      if (q.isReverse) {
        promptTitle.hidden = false;
        promptTitle.textContent = q.promptTitle;
      } else {
        promptTitle.hidden = true;
      }
    }

    if (promptFlagWrap && promptFlagImg) {
      if (q.isReverse) {
        promptFlagWrap.hidden = true;
      } else {
        promptFlagWrap.hidden = false;
        promptFlagImg.src = q.promptFlagUrl;
        promptFlagImg.alt = "出題中の国旗";
      }
    }

    if (promptHint) {
      if (q.hintText) {
        promptHint.hidden = false;
        promptHint.textContent = q.hintText;
      } else {
        promptHint.hidden = true;
      }
    }

    const leftLabel = document.getElementById("route-left-label");
    const rightLabel = document.getElementById("route-right-label");
    if (leftLabel) {
      if (q.isReverse && q.leftFlagUrl) {
        leftLabel.innerHTML =
          '<img class="route-flag-preview" src="' + q.leftFlagUrl + '" alt="ひだりの国旗" />';
      } else {
        leftLabel.textContent = q.leftLabel;
      }
    }
    if (rightLabel) {
      if (q.isReverse && q.rightFlagUrl) {
        rightLabel.innerHTML =
          '<img class="route-flag-preview" src="' + q.rightFlagUrl + '" alt="みぎの国旗" />';
      } else {
        rightLabel.textContent = q.rightLabel;
      }
    }

    switchRouteSide("center", false);
    updateTimerDisplay();
  }

  function switchRouteSide(side, playFx) {
    const nextSide = side === "right" ? "right" : side === "left" ? "left" : "center";
    const changed = selectedSide !== nextSide;
    selectedSide = nextSide;

    const leftBtn = document.getElementById("btn-route-left");
    const rightBtn = document.getElementById("btn-route-right");
    if (leftBtn) leftBtn.classList.toggle("is-selected", selectedSide === "left");
    if (rightBtn) rightBtn.classList.toggle("is-selected", selectedSide === "right");

    if (global.TroccoScene3D) {
      global.TroccoScene3D.setSelectedSide(selectedSide, changed && playFx !== false);
    }
    if (changed && playFx !== false && global.TroccoAudio) {
      global.TroccoAudio.playSwitch();
    }
  }

  function updateTimerDisplay() {
    const fillEl = document.getElementById("hud-timer-fill");
    const textEl = document.getElementById("hud-timer-text");

    if (!activeSession || totalQuestionTime <= 0) {
      if (fillEl) {
        fillEl.style.width = "100%";
        fillEl.classList.remove("is-warning");
      }
      if (textEl) textEl.textContent = "無制限";
      return;
    }

    const ratio = Math.max(0, Math.min(1, remainingTime / totalQuestionTime));
    if (fillEl) {
      fillEl.style.width = (ratio * 100).toFixed(1) + "%";
      fillEl.classList.toggle("is-warning", remainingTime <= 3.0);
    }
    if (textEl) {
      textEl.textContent = Math.max(0, remainingTime).toFixed(1) + "秒";
    }
  }

  function startTimerLoop() {
    stopTimerLoop();
    lastFrameTime = performance.now();

    function tick(now) {
      timerFrameId = global.requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
      lastFrameTime = now;

      if (!questionActive || transitionLocked || !activeSession) return;
      if (totalQuestionTime <= 0) return;

      remainingTime -= dt;

      const ceilSec = Math.ceil(remainingTime);
      if (ceilSec <= 3 && ceilSec >= 1 && ceilSec < lastWarningSecond) {
        lastWarningSecond = ceilSec;
        if (global.TroccoAudio) {
          global.TroccoAudio.playTickWarning(ceilSec);
        }
      }

      updateTimerDisplay();

      if (remainingTime <= 0) {
        remainingTime = 0;
        updateTimerDisplay();
        commitRouteChoice();
      }
    }

    timerFrameId = global.requestAnimationFrame(tick);
  }

  function stopTimerLoop() {
    if (timerFrameId !== null) {
      global.cancelAnimationFrame(timerFrameId);
      timerFrameId = null;
    }
  }

  function commitRouteChoice() {
    if (!questionActive || transitionLocked || !activeSession) return;
    questionActive = false;
    transitionLocked = true;

    const isTimeUpCenter = selectedSide === "center";
    const evalResult = global.TroccoQuiz.evaluateAnswer(activeSession, selectedSide);
    recordAnswerToActiveProfile(evalResult, activeSession);

    const flashOverlay = document.getElementById("detour-flash-overlay");
    const detourBanner = document.getElementById("detour-status-banner");

    if (evalResult.outcome === "correct") {
      if (global.TroccoAudio) global.TroccoAudio.playCorrect(evalResult.combo);
      if (global.TroccoScene3D) global.TroccoScene3D.triggerSparkBurst(selectedSide);

      global.setTimeout(function () {
        if (evalResult.isCompleted) {
          finishGameSession(evalResult.souvenirCountry);
        } else {
          presentQuestion(evalResult.nextQuestion);
        }
      }, 650);
    } else if (evalResult.outcome === "detour") {
      if (global.TroccoAudio) {
        global.TroccoAudio.playWrong();
        global.TroccoAudio.setDetourRattle(true);
      }
      if (global.TroccoScene3D) {
        global.TroccoScene3D.setRunningState("detour");
      }
      if (flashOverlay) flashOverlay.hidden = false;
      if (detourBanner) {
        detourBanner.hidden = false;
        detourBanner.textContent =
          (isTimeUpCenter ? "時間切れ！分岐の真ん中に衝突（正解は「" : "ルート不正解（正解は「") +
          evalResult.record.target.name +
          "」）｜ 仮設迂回レールを通過して本線へ合流します";
      }

      global.setTimeout(function () {
        if (flashOverlay) flashOverlay.hidden = true;
        if (detourBanner) detourBanner.hidden = true;
        if (global.TroccoAudio) global.TroccoAudio.setDetourRattle(false);
        if (global.TroccoScene3D) global.TroccoScene3D.setRunningState("running");

        if (evalResult.isCompleted) {
          finishGameSession(evalResult.souvenirCountry);
        } else {
          presentQuestion(evalResult.nextQuestion);
        }
      }, 1550);
    } else if (evalResult.outcome === "life_lost") {
      if (global.TroccoAudio) global.TroccoAudio.playLifeLost();
      if (global.TroccoScene3D) {
        global.TroccoScene3D.triggerSparkBurst("left");
        global.TroccoScene3D.triggerSparkBurst("right");
        global.TroccoScene3D.setRunningState("detour");
      }
      if (flashOverlay) flashOverlay.hidden = false;
      if (detourBanner) {
        detourBanner.hidden = false;
        detourBanner.textContent =
          "ルート不正解（正解は「" +
          evalResult.record.target.name +
          "」）｜ 残りライフ：" +
          evalResult.livesLeft +
          "（本線へ復帰します）";
      }

      global.setTimeout(function () {
        if (flashOverlay) flashOverlay.hidden = true;
        if (detourBanner) detourBanner.hidden = true;
        if (global.TroccoScene3D) global.TroccoScene3D.setRunningState("running");

        if (evalResult.isCompleted) {
          finishGameSession(evalResult.souvenirCountry);
        } else {
          presentQuestion(evalResult.nextQuestion);
        }
      }, 1450);
    } else if (evalResult.outcome === "fall") {
      if (global.TroccoAudio) global.TroccoAudio.playFall();
      if (global.TroccoScene3D) global.TroccoScene3D.setRunningState("falling");
      if (flashOverlay) flashOverlay.hidden = false;

      global.setTimeout(function () {
        if (flashOverlay) flashOverlay.hidden = true;
        finishGameSession(null);
      }, 1650);
    }
  }

  function finishGameSession(souvenirCountry) {
    stopTimerLoop();
    cancelCountdownAndCeremony();
    questionActive = false;
    transitionLocked = false;

    const memberBefore = getActiveMember();
    const beforeUnlocks = global.FlagGarage ? global.FlagGarage.getUnlockedItemIdsSet(memberBefore) : null;

    if (global.TroccoAudio) {
      global.TroccoAudio.stopRailLoop();
      if (activeSession && !activeSession.fellOut) {
        global.TroccoAudio.playClearFanfare();
      }
    }

    recordSessionEndToActiveProfile(activeSession, souvenirCountry);
    refreshAllProfileUI();

    const member = getActiveMember();
    const newlyUnlocked =
      beforeUnlocks && global.FlagGarage
        ? global.FlagGarage.findNewUnlocks(beforeUnlocks, member)
        : [];

    function openResultScreenNow() {
      cancelCountdownAndCeremony();
      if (global.TroccoScene3D) {
        global.TroccoScene3D.setRunningState("idle");
        global.TroccoScene3D.resetPosition();
      }

      if (newlyUnlocked.length > 0) {
        showToast("課題クリア！新カスタム「" + newlyUnlocked[0] + "」が解放されました！");
      }

      showScreen("screen-result");

      if (global.TroccoReport) {
        global.TroccoReport.renderResultScreen(
          activeSession,
          {
            souvenirCountry: souvenirCountry,
            countryProgressMap: member.stamps
          },
          {
            onRetryWrong: function (retryItems) {
              startNewGame({
                mode: "retry_wrong",
                retryItems: retryItems
              });
            }
          }
        );
      }

      const shareBtn = document.getElementById("btn-result-share");
      if (shareBtn && global.TroccoShare && global.TroccoPassport) {
        shareBtn.onclick = function () {
          const progressStats = global.TroccoPassport.computeProgressStats(member.stamps);
          const rankInfo = getMemberRankBadgeData(member);
          global.TroccoShare.openShareModal(
            {
              session: activeSession,
              profile: {
                name: member.name,
                avatarCode: member.avatarCode,
                rankName: rankInfo.shortLabel,
                rankTier: rankInfo.tier
              },
              progressStats: progressStats,
              souvenirCountry: souvenirCountry
            },
            showToast
          );
        };
      }
    }

    if (!activeSession || activeSession.fellOut) {
      openResultScreenNow();
      return;
    }

    setPlayVisualPhase("ceremony");
    const cerTitle = document.getElementById("ceremony-title");
    if (cerTitle) {
      cerTitle.textContent =
        activeSession.isNonStopStudy ? "学習ステージ完走！" : "全問制覇クリア！";
    }

    if (global.TroccoScene3D) {
      global.TroccoScene3D.setSelectedSide("center", false);
      global.TroccoScene3D.setRunningState("ceremony");
    }

    const cerOverlay = document.getElementById("play-ceremony-overlay");
    if (cerOverlay) {
      cerOverlay.onclick = function () {
        openResultScreenNow();
      };
    }

    ceremonyTimerId = global.setTimeout(openResultScreenNow, 3400);
  }

  function quitCurrentGame() {
    stopTimerLoop();
    cancelCountdownAndCeremony();
    questionActive = false;
    transitionLocked = false;
    const flashOverlay = document.getElementById("detour-flash-overlay");
    if (flashOverlay) flashOverlay.hidden = true;

    if (global.TroccoAudio) {
      global.TroccoAudio.stopRailLoop();
      global.TroccoAudio.setDetourRattle(false);
    }
    if (global.TroccoScene3D) {
      global.TroccoScene3D.setRunningState("idle");
      global.TroccoScene3D.resetPosition();
      global.TroccoScene3D.setArea(1);
    }
    showScreen("screen-title");
    refreshAllProfileUI();
  }

  function openGlossaryModal(termId) {
    if (!global.GlossaryHelper) return;
    const termObj = global.GlossaryHelper.getTermById(termId);
    if (!termObj) return;

    const member = getActiveMember();
    if (member.unlockedGlossary.indexOf(termId) === -1) {
      member.unlockedGlossary.push(termId);
      saveFamilyStore();
    }

    const modal = document.getElementById("modal-glossary");
    const catEl = document.getElementById("glossary-modal-category");
    const titleEl = document.getElementById("glossary-modal-title");
    const readEl = document.getElementById("glossary-modal-reading");
    const descEl = document.getElementById("glossary-modal-desc");
    const exEl = document.getElementById("glossary-modal-example");

    if (catEl) catEl.textContent = termObj.category;
    if (titleEl) titleEl.textContent = termObj.term;
    if (readEl) readEl.textContent = "よみかた：" + termObj.reading;
    if (descEl) descEl.innerHTML = global.GlossaryHelper.renderRuby(termObj.desc);
    if (exEl) exEl.textContent = termObj.example;

    if (modal) modal.hidden = false;
  }

  function openExamScreen() {
    const member = getActiveMember();
    const beforeUnlocks = global.FlagGarage ? global.FlagGarage.getUnlockedItemIdsSet(member) : null;
    showScreen("screen-exam");
    if (global.TroccoExam && typeof global.TroccoExam.renderExamScreen === "function") {
      global.TroccoExam.renderExamScreen(member, {
        onExamUpdated: function (updatedMember, rank, passed, newlyPromoted) {
          saveFamilyStore();
          refreshAllProfileUI();
          if (passed && newlyPromoted) {
            const newly = beforeUnlocks && global.FlagGarage ? global.FlagGarage.findNewUnlocks(beforeUnlocks, updatedMember) : [];
            if (newly.length > 0) {
              showToast("検定「" + rank.name + "」合格＆新パーツ「" + newly[0] + "」解放！");
            } else {
              showToast("地理マスター検定「" + rank.name + "」に合格しました！");
            }
          }
        },
        onNotify: showToast
      });
    }
  }

  function openPassportScreen() {
    const member = getActiveMember();
    showScreen("screen-passport");

    function renderPassportView() {
      if (!global.TroccoPassport) return;
      global.TroccoPassport.renderPassportScreen(
        {
          stamps: member.stamps,
          souvenirs: member.souvenirs,
          unlockedGlossary: member.unlockedGlossary
        },
        {
          onSelectCountry: function (code, isUnlocked) {
            if (!isUnlocked) {
              showToast("まだ発見していない国です。トロッコで正解すると図鑑が開きます。");
              return;
            }
            const country = global.CountryData ? global.CountryData.getByCode(code) : null;
            if (!country || !global.TroccoPassport.renderCountryDetailModal) return;

            global.TroccoPassport.renderCountryDetailModal(
              country,
              {
                stamps: member.stamps,
                souvenirs: member.souvenirs,
                unlockedGlossary: member.unlockedGlossary
              },
              {
                onUnlockSouvenir: function (unlockedCode, unlockedTermId) {
                  const beforeUnlocks = global.FlagGarage ? global.FlagGarage.getUnlockedItemIdsSet(member) : null;
                  member.souvenirs[unlockedCode] = true;
                  if (!member.stamps[unlockedCode]) {
                    member.stamps[unlockedCode] = {
                      study: true,
                      battle: false,
                      reverse: false,
                      souvenir: true
                    };
                  } else {
                    member.stamps[unlockedCode].souvenir = true;
                  }
                  if (unlockedTermId && member.unlockedGlossary.indexOf(unlockedTermId) === -1) {
                    member.unlockedGlossary.push(unlockedTermId);
                  }
                  saveFamilyStore();
                  refreshAllProfileUI();
                  renderPassportView();
                  const newly = beforeUnlocks && global.FlagGarage ? global.FlagGarage.findNewUnlocks(beforeUnlocks, member) : [];
                  if (newly.length > 0) {
                    showToast("お土産獲得＆新パーツ「" + newly[0] + "」が解放されました！");
                  } else {
                    showToast("「" + country.name + "」のご当地お土産を解放しました！");
                  }
                },
                onNotify: showToast
              }
            );
          },
          onOpenGlossary: openGlossaryModal
        }
      );
    }

    renderPassportView();
  }

  function openRankingScreen() {
    showScreen("screen-ranking");
    const tbody = document.getElementById("ranking-table-body");
    if (!tbody || !global.TroccoPassport) return;

    const rows = familyStore.members.map(function (m) {
      const stats = global.TroccoPassport.computeProgressStats(m.stamps);
      const souvenirCount = Object.keys(m.souvenirs || {}).length;
      const rankInfo = getMemberRankBadgeData(m);
      return {
        member: m,
        stats: stats,
        souvenirCount: souvenirCount,
        rankInfo: rankInfo
      };
    });

    rows.sort(function (a, b) {
      if (b.stats.totalUnlocked !== a.stats.totalUnlocked) {
        return b.stats.totalUnlocked - a.stats.totalUnlocked;
      }
      if (b.rankInfo.index !== a.rankInfo.index) {
        return b.rankInfo.index - a.rankInfo.index;
      }
      return (b.member.bestEndless || 0) - (a.member.bestEndless || 0);
    });

    tbody.innerHTML = rows
      .map(function (item, idx) {
        const rank = idx + 1;
        const flagCountry = global.CountryData
          ? global.CountryData.getByCode(item.member.avatarCode)
          : null;
        const flagUrl = flagCountry ? flagCountry.flagUrl : "https://flagcdn.com/jp.svg";
        const rInfo = item.rankInfo;
        const rankBadgeHtml =
          '<span class="rank-pill-badge is-' +
          rInfo.tier +
          '">' +
          (rInfo.hasRank ? rInfo.name : "未受検") +
          "</span>";

        return (
          "<tr>" +
          '<td><span class="ranking-rank-badge ' +
          (rank === 1 ? "is-top" : "") +
          '">' +
          rank +
          "位</span></td>" +
          '<td><div class="ranking-member-cell"><img src="' +
          flagUrl +
          '" alt="' +
          item.member.name +
          '" /><span>' +
          item.member.name +
          "</span></div></td>" +
          "<td>" +
          rankBadgeHtml +
          "</td>" +
          "<td><strong>" +
          item.stats.totalUnlocked +
          " / " +
          item.stats.totalCount +
          "カ国（" +
          item.stats.totalPercent +
          "%）</strong></td>" +
          "<td><strong>" +
          (item.member.bestEndless || 0) +
          "問</strong></td>" +
          "<td>" +
          item.souvenirCount +
          "個</td>" +
          "</tr>"
        );
      })
      .join("");
  }

  function openSettingsScreen() {
    showScreen("screen-settings");
    syncSettingsScreenUI();
  }

  function syncSettingsScreenUI() {
    const member = getActiveMember();
    const renameInput = document.getElementById("settings-rename-input");
    const rubySelect = document.getElementById("settings-ruby-select");
    const gyroCheckbox = document.getElementById("settings-gyro-checkbox");
    const qualitySelect = document.getElementById("settings-quality-select");
    const avatarGrid = document.getElementById("avatar-flag-grid");
    const deleteBtn = document.getElementById("btn-delete-member");

    if (renameInput) renameInput.value = member.name;
    if (rubySelect) rubySelect.value = member.settings.rubyMode || "hard";
    if (gyroCheckbox) gyroCheckbox.checked = Boolean(member.settings.gyroEnabled);
    if (qualitySelect) qualitySelect.value = member.settings.quality || "medium";
    if (deleteBtn) deleteBtn.disabled = familyStore.members.length <= 1;

    if (avatarGrid && global.CountryData && global.TroccoPassport) {
      const allCountries = global.CountryData.getAll();
      const baseAllowed = { jp: true, us: true, fr: true, gb: true };
      const available = allCountries.filter(function (c) {
        return (
          baseAllowed[c.code] ||
          global.TroccoPassport.isCountryUnlocked(member.stamps[c.code])
        );
      });

      avatarGrid.innerHTML = available
        .map(function (c) {
          const isSel = c.code === member.avatarCode;
          return (
            '<button type="button" class="avatar-flag-btn ' +
            (isSel ? "is-selected" : "") +
            '" data-avatar-code="' +
            c.code +
            '" title="' +
            c.name +
            '">' +
            '<img src="' +
            c.flagUrl +
            '" alt="' +
            c.name +
            '" />' +
            "</button>"
          );
        })
        .join("");

      avatarGrid.onclick = function (ev) {
        const btn = ev.target.closest(".avatar-flag-btn");
        if (!btn) return;
        const code = btn.getAttribute("data-avatar-code");
        if (!code) return;
        member.avatarCode = code;
        saveFamilyStore();
        refreshAllProfileUI();
        syncSettingsScreenUI();
        const cObj = global.CountryData.getByCode(code);
        showToast("アイコンを「" + (cObj ? cObj.name : code) + "」の国旗に変更しました。");
      };
    }
  }

  function bindAllEvents() {
    const topProfileBtn = document.getElementById("btn-topbar-profile");
    if (topProfileBtn) {
      topProfileBtn.onclick = function () {
        if (questionActive) return;
        openSettingsScreen();
      };
    }

    const topRubyBtn = document.getElementById("btn-topbar-ruby");
    if (topRubyBtn) {
      topRubyBtn.onclick = cycleRubyMode;
    }

    const resultRubyBtn = document.getElementById("btn-result-ruby");
    if (resultRubyBtn) {
      resultRubyBtn.onclick = cycleRubyMode;
    }

    const muteBtn = document.getElementById("btn-topbar-mute");
    if (muteBtn) {
      muteBtn.onclick = function () {
        familyStore.muted = !familyStore.muted;
        saveFamilyStore();
        applyMemberSettingsToApp();
        showToast(familyStore.muted ? "音声をミュートにしました。" : "音声をオンにしました。");
      };
    }

    document.querySelectorAll(".select-card[data-mode]").forEach(function (card) {
      card.onclick = function () {
        if (global.TroccoAudio) global.TroccoAudio.playClick();
        selectedMode = card.getAttribute("data-mode") || "battle";
        document.querySelectorAll(".select-card[data-mode]").forEach(function (el) {
          el.classList.toggle("is-selected", el === card);
        });
        syncTitleSetupVisibility();
      };
    });

    document.querySelectorAll(".select-card[data-difficulty]").forEach(function (card) {
      card.onclick = function () {
        if (global.TroccoAudio) global.TroccoAudio.playClick();
        selectedDifficulty = card.getAttribute("data-difficulty") || "normal";
        document.querySelectorAll(".select-card[data-difficulty]").forEach(function (el) {
          el.classList.toggle("is-selected", el === card);
        });
      };
    });

    document.querySelectorAll(".pill-btn[data-course]").forEach(function (pill) {
      pill.onclick = function () {
        if (global.TroccoAudio) global.TroccoAudio.playClick();
        selectedCourse = pill.getAttribute("data-course") || "mix";
        document.querySelectorAll(".pill-btn[data-course]").forEach(function (el) {
          el.classList.toggle("is-selected", el === pill);
        });
      };
    });

    const startBtn = document.getElementById("btn-start-game");
    if (startBtn) {
      startBtn.onclick = function () {
        startNewGame();
      };
    }

    const garageBtn = document.getElementById("btn-open-garage");
    if (garageBtn) {
      garageBtn.onclick = function () {
        if (global.TroccoAudio) global.TroccoAudio.playClick();
        const m = getActiveMember();
        showScreen("screen-garage");
        if (global.FlagGarage) {
          global.FlagGarage.openStudio(m, {
            onSave: function (savedCfg) {
              m.garage = savedCfg;
              saveFamilyStore();
              applyMemberSettingsToApp();
            },
            onExit: function () {
              showScreen("screen-title");
              refreshAllProfileUI();
            },
            onNotify: showToast
          });
        }
      };
    }

    const examBtn = document.getElementById("btn-open-exam");
    if (examBtn) {
      examBtn.onclick = function () {
        if (global.TroccoAudio) global.TroccoAudio.playClick();
        openExamScreen();
      };
    }

    const passportBtn = document.getElementById("btn-open-passport");
    if (passportBtn) passportBtn.onclick = openPassportScreen;

    const rankingBtn = document.getElementById("btn-open-ranking");
    if (rankingBtn) rankingBtn.onclick = openRankingScreen;

    const settingsBtn = document.getElementById("btn-open-settings");
    if (settingsBtn) settingsBtn.onclick = openSettingsScreen;

    const addMemberShortcut = document.getElementById("btn-title-manage-family");
    if (addMemberShortcut) addMemberShortcut.onclick = openSettingsScreen;

    const leftRouteBtn = document.getElementById("btn-route-left");
    const rightRouteBtn = document.getElementById("btn-route-right");
    if (leftRouteBtn) {
      leftRouteBtn.onclick = function () {
        if (questionActive) switchRouteSide("left", true);
      };
    }
    if (rightRouteBtn) {
      rightRouteBtn.onclick = function () {
        if (questionActive) switchRouteSide("right", true);
      };
    }

    const playScreen = document.getElementById("screen-play");
    if (playScreen) {
      playScreen.addEventListener("click", function (ev) {
        if (!questionActive) return;
        if (ev.target.closest("button")) return;
        const isRightHalf = ev.clientX >= global.innerWidth * 0.5;
        switchRouteSide(isRightHalf ? "right" : "left", true);
      });
    }

    const quitBtn = document.getElementById("btn-hud-quit");
    if (quitBtn) quitBtn.onclick = quitCurrentGame;

    const gyroResetBtn = document.getElementById("btn-gyro-reset");
    if (gyroResetBtn) {
      gyroResetBtn.onclick = function () {
        gyroBaselineGamma = lastRawGamma;
        showToast("現在のスマホの傾きを基準点にリセットしました。");
      };
    }

    global.addEventListener("keydown", function (ev) {
      if (!questionActive) return;
      if (ev.key === "ArrowLeft" || ev.key === "a" || ev.key === "A") {
        ev.preventDefault();
        switchRouteSide("left", true);
      } else if (ev.key === "ArrowRight" || ev.key === "d" || ev.key === "D") {
        ev.preventDefault();
        switchRouteSide("right", true);
      }
    });

    global.addEventListener("deviceorientation", function (ev) {
      if (typeof ev.gamma !== "number") return;
      lastRawGamma = ev.gamma;

      const member = getActiveMember();
      if (!member.settings.gyroEnabled || !questionActive) return;

      if (gyroBaselineGamma === null) {
        gyroBaselineGamma = ev.gamma;
        return;
      }

      const delta = ev.gamma - gyroBaselineGamma;
      if (delta <= -12 && selectedSide !== "left") {
        switchRouteSide("left", true);
      } else if (delta >= 12 && selectedSide !== "right") {
        switchRouteSide("right", true);
      }
    });

    const playAgainBtn = document.getElementById("btn-result-play-again");
    if (playAgainBtn) {
      playAgainBtn.onclick = function () {
        startNewGame();
      };
    }

    const resultHomeBtn = document.getElementById("btn-result-home");
    if (resultHomeBtn) {
      resultHomeBtn.onclick = function () {
        showScreen("screen-title");
        refreshAllProfileUI();
      };
    }

    document.querySelectorAll(".btn-back-home").forEach(function (btn) {
      btn.onclick = function () {
        showScreen("screen-title");
        refreshAllProfileUI();
      };
    });

    const addMemberBtn = document.getElementById("btn-add-member");
    const newMemberInput = document.getElementById("settings-new-member-input");
    if (addMemberBtn && newMemberInput) {
      addMemberBtn.onclick = function () {
        const name = newMemberInput.value.trim().slice(0, 12);
        if (!name) {
          showToast("追加する家族メンバーの名前を入力してください。");
          return;
        }
        const newId = "member_" + Date.now();
        const created = createMemberProfile(newId, name, "jp");
        familyStore.members.push(created);
        familyStore.activeMemberId = newId;
        newMemberInput.value = "";
        saveFamilyStore();
        applyMemberSettingsToApp();
        refreshAllProfileUI();
        syncSettingsScreenUI();
        showToast("「" + name + "」を家族メンバーに追加しました。");
      };
    }

    const renameBtn = document.getElementById("btn-rename-member");
    const renameInput = document.getElementById("settings-rename-input");
    if (renameBtn && renameInput) {
      renameBtn.onclick = function () {
        const nextName = renameInput.value.trim().slice(0, 12);
        if (!nextName) return;
        const member = getActiveMember();
        member.name = nextName;
        saveFamilyStore();
        refreshAllProfileUI();
        showToast("名前を「" + nextName + "」に変更しました。");
      };
    }

    const deleteMemberBtn = document.getElementById("btn-delete-member");
    if (deleteMemberBtn) {
      deleteMemberBtn.onclick = function () {
        if (familyStore.members.length <= 1) return;
        const target = getActiveMember();
        familyStore.members = familyStore.members.filter(function (m) {
          return m.id !== target.id;
        });
        familyStore.activeMemberId = familyStore.members[0].id;
        saveFamilyStore();
        applyMemberSettingsToApp();
        refreshAllProfileUI();
        syncSettingsScreenUI();
        showToast("「" + target.name + "」のプロフィールを削除しました。");
      };
    }

    const rubySelect = document.getElementById("settings-ruby-select");
    if (rubySelect) {
      rubySelect.onchange = function () {
        const member = getActiveMember();
        member.settings.rubyMode = rubySelect.value;
        saveFamilyStore();
        applyMemberSettingsToApp();
      };
    }

    const gyroCheckbox = document.getElementById("settings-gyro-checkbox");
    if (gyroCheckbox) {
      gyroCheckbox.onchange = async function () {
        const member = getActiveMember();
        if (
          gyroCheckbox.checked &&
          typeof DeviceOrientationEvent !== "undefined" &&
          typeof DeviceOrientationEvent.requestPermission === "function"
        ) {
          try {
            const res = await DeviceOrientationEvent.requestPermission();
            if (res !== "granted") {
              gyroCheckbox.checked = false;
              showToast("端末の傾きセンサーの許可が得られませんでした。");
              return;
            }
          } catch (e) {
            gyroCheckbox.checked = false;
            return;
          }
        }
        member.settings.gyroEnabled = gyroCheckbox.checked;
        saveFamilyStore();
        showToast(
          gyroCheckbox.checked
            ? "スマホの傾き操作（ジャイロ）をオンにしました。"
            : "スマホの傾き操作をオフにしました。"
        );
      };
    }

    const qualitySelect = document.getElementById("settings-quality-select");
    if (qualitySelect) {
      qualitySelect.onchange = function () {
        const member = getActiveMember();
        member.settings.quality = qualitySelect.value;
        saveFamilyStore();
        applyMemberSettingsToApp();
        showToast("3D画質を「" + (QUALITY_LABELS[qualitySelect.value] || "標準") + "」に変更しました。");
      };
    }

    let pinBuf = "";
    const pinModal = document.getElementById("modal-pin");
    const pinDisp = document.getElementById("pin-display");
    const pinErr = document.getElementById("pin-error");
    const backupModal = document.getElementById("modal-parent-backup");
    const backupArea = document.getElementById("parent-backup-textarea");

    const openBackupBtn = document.getElementById("btn-open-parent-backup");
    if (openBackupBtn && pinModal) {
      openBackupBtn.onclick = function () {
        pinBuf = "";
        if (pinDisp) pinDisp.textContent = "-------";
        if (pinErr) pinErr.hidden = true;
        pinModal.hidden = false;
      };
    }

    const pinKeypad = document.getElementById("pin-keypad");
    if (pinKeypad) {
      pinKeypad.onclick = function (ev) {
        const btn = ev.target.closest("button[data-pin]");
        if (!btn) return;
        if (global.TroccoAudio) global.TroccoAudio.playClick();
        const k = btn.getAttribute("data-pin");
        if (pinErr) pinErr.hidden = true;
        if (k === "C") pinBuf = "";
        else if (k === "BS") pinBuf = pinBuf.slice(0, -1);
        else if (pinBuf.length < 7) pinBuf += k;

        if (pinDisp) pinDisp.textContent = "*".repeat(pinBuf.length) + "-".repeat(7 - pinBuf.length);

        if (pinBuf.length === 7) {
          if (pinBuf === "1192296") {
            pinModal.hidden = true;
            if (backupArea) backupArea.value = JSON.stringify(familyStore, null, 2);
            if (backupModal) backupModal.hidden = false;
          } else {
            if (global.TroccoAudio) global.TroccoAudio.playWrong();
            if (pinErr) pinErr.hidden = false;
            pinBuf = "";
            if (pinDisp) pinDisp.textContent = "-------";
          }
        }
      };
    }

    const closePinBtn = document.getElementById("btn-close-pin");
    if (closePinBtn && pinModal) closePinBtn.onclick = function () { pinModal.hidden = true; };

    const closeBackupBtn = document.getElementById("btn-close-parent-backup");
    if (closeBackupBtn && backupModal) closeBackupBtn.onclick = function () { backupModal.hidden = true; };

    const exportBtn = document.getElementById("btn-backup-export");
    if (exportBtn && backupArea) {
      exportBtn.onclick = function () {
        backupArea.value = JSON.stringify(familyStore, null, 2);
        showToast("現在の全メンバーデータを書き出しました。");
      };
    }

    const copyBackupBtn = document.getElementById("btn-backup-copy");
    if (copyBackupBtn && backupArea) {
      copyBackupBtn.onclick = async function () {
        if (!backupArea.value) backupArea.value = JSON.stringify(familyStore, null, 2);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          try {
            await navigator.clipboard.writeText(backupArea.value);
            showToast("バックアップデータをコピーしました。メモ帳などに保存してください。");
            return;
          } catch (e) { /* fallback */ }
        }
        backupArea.select();
        document.execCommand("copy");
        showToast("バックアップデータをコピーしました。");
      };
    }

    const dlBackupBtn = document.getElementById("btn-backup-download");
    if (dlBackupBtn && backupArea) {
      dlBackupBtn.onclick = function () {
        const jsonStr = JSON.stringify(familyStore, null, 2);
        backupArea.value = jsonStr;
        const blob = new Blob([jsonStr], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "worldflag197-backup-" + new Date().toISOString().slice(0, 10) + ".json";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast("JSONファイルをダウンロードしました。");
      };
    }

    const importBtn = document.getElementById("btn-backup-import");
    if (importBtn && backupArea) {
      importBtn.onclick = function () {
        try {
          const parsed = JSON.parse(backupArea.value);
          if (!parsed || !Array.isArray(parsed.members) || parsed.members.length === 0) {
            showToast("データの形式が正しくありません。");
            return;
          }
          global.localStorage.setItem(FAMILY_STORAGE_KEY, JSON.stringify(parsed));
          loadFamilyStore();
          applyMemberSettingsToApp();
          refreshAllProfileUI();
          syncSettingsScreenUI();
          if (backupModal) backupModal.hidden = true;
          showToast("家族全員の学習データを復元しました！");
        } catch (e) {
          showToast("JSONの読み込みに失敗しました。貼り付け内容を確認してください。");
        }
      };
    }

    if (global.TroccoReport) {
      global.TroccoReport.bindGlossaryClickDelegation(
        document.getElementById("report-cards-list"),
        openGlossaryModal
      );
      global.TroccoReport.bindGlossaryClickDelegation(
        document.getElementById("result-fall-compare"),
        openGlossaryModal
      );
      global.TroccoReport.bindGlossaryClickDelegation(
        document.getElementById("country-detail-modal-body"),
        openGlossaryModal
      );
    }

    const closeGlossaryBtn = document.getElementById("btn-close-glossary");
    const glossaryModal = document.getElementById("modal-glossary");
    if (closeGlossaryBtn && glossaryModal) {
      closeGlossaryBtn.onclick = function () {
        glossaryModal.hidden = true;
      };
      glossaryModal.onclick = function (ev) {
        if (ev.target === glossaryModal) glossaryModal.hidden = true;
      };
    }

    const closeDetailBtn = document.getElementById("btn-close-country-detail");
    const detailModal = document.getElementById("modal-country-detail");
    if (closeDetailBtn && detailModal) {
      closeDetailBtn.onclick = function () {
        detailModal.hidden = true;
      };
      detailModal.onclick = function (ev) {
        if (ev.target === detailModal) detailModal.hidden = true;
      };
    }

    const closeShareBtn = document.getElementById("btn-close-share");
    const shareModal = document.getElementById("modal-share");
    if (shareModal) {
      if (closeShareBtn) {
        closeShareBtn.onclick = function () {
          shareModal.hidden = true;
        };
      }
      shareModal.onclick = function (ev) {
        if (ev.target === shareModal) shareModal.hidden = true;
      };
    }
  }

  function registerServiceWorker() {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js").catch(function () {
        /* ローカルfile://起動時などはスキップ */
      });
    }
  }

  function bootstrap() {
    loadFamilyStore();

    if (global.TroccoScene3D) {
      global.TroccoScene3D.init(document.getElementById("trocco-canvas"));
    }

    applyMemberSettingsToApp();
    populateStudyStageSelect();
    syncTitleSetupVisibility();
    refreshAllProfileUI();
    bindAllEvents();
    registerServiceWorker();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrap);
  } else {
    bootstrap();
  }
})(window);
