/**
 * storage.js
 * 学習データ永続化・レベル＆称号・バッジ・デイリーミッション・
 * 間隔反復（SRS: Spaced Repetition System）管理モジュール
 */
(function (global) {
  "use strict";

  const STORAGE_KEY = "world_flag_adventure_save_v1";
  const SAVE_VERSION = 1;
  const DAY_MS = 24 * 60 * 60 * 1000;

  /* 間隔反復（ライトナー方式ベース）の復習間隔（日数） */
  const SRS_INTERVAL_DAYS = [0, 1, 3, 7, 14, 30];

  /* レベルに応じた称号テーブル */
  const RANKS = [
    { minLevel: 1, title: "たびびと見習い", icon: "🎒" },
    { minLevel: 3, title: "国旗ウォッチャー", icon: "🔭" },
    { minLevel: 6, title: "パスポート収集家", icon: "🛂" },
    { minLevel: 10, title: "大陸アドベンチャー", icon: "🧭" },
    { minLevel: 15, title: "せかい地図マスター", icon: "🗺️" },
    { minLevel: 22, title: "国際チャンピオン", icon: "✈️" },
    { minLevel: 30, title: "地球はかせ", icon: "🌍" },
    { minLevel: 40, title: "ワールドレジェンド", icon: "👑" }
  ];

  /* バッジ（実績）定義 */
  const BADGE_DEFS = [
    {
      id: "first_step",
      name: "はじめの一歩",
      icon: "🚩",
      desc: "はじめてクイズにせいかいした！",
      check: function (s) { return s.stats.totalCorrect >= 1; }
    },
    {
      id: "combo_10",
      name: "10れんぞく正解",
      icon: "🔥",
      desc: "10もん連続でせいかいした！",
      check: function (s) { return s.stats.bestCombo >= 10; }
    },
    {
      id: "combo_25",
      name: "無敵の25コンボ",
      icon: "⚡",
      desc: "25もん連続でせいかいした！",
      check: function (s) { return s.stats.bestCombo >= 25; }
    },
    {
      id: "discover_20",
      name: "20カ国の旅人",
      icon: "🧳",
      desc: "20カ国のスタンプをあつめた！",
      check: function (s, m) { return m.discoveredCount >= 20; }
    },
    {
      id: "discover_50",
      name: "50カ国の大冒険",
      icon: "🚢",
      desc: "50カ国のスタンプをあつめた！",
      check: function (s, m) { return m.discoveredCount >= 50; }
    },
    {
      id: "discover_100",
      name: "100カ国マスター",
      icon: "✈️",
      desc: "100カ国のスタンプをあつめた！",
      check: function (s, m) { return m.discoveredCount >= 100; }
    },
    {
      id: "discover_all",
      name: "全197カ国せいは！",
      icon: "🌍",
      desc: "すべての国のスタンプをコンプリート！",
      check: function (s, m) { return m.discoveredCount >= m.totalCountries; }
    },
    {
      id: "master_30",
      name: "ゴールド30カ国",
      icon: "🏅",
      desc: "30カ国をゴールドマスターにした！",
      check: function (s, m) { return m.masteredCount >= 30; }
    },
    {
      id: "master_100",
      name: "ゴールド100カ国",
      icon: "🏆",
      desc: "100カ国をゴールドマスターにした！",
      check: function (s, m) { return m.masteredCount >= 100; }
    },
    {
      id: "perfect_stage",
      name: "パーフェクト！",
      icon: "🌟",
      desc: "ステージを全問せいかいでクリア！",
      check: function (s) { return s.stats.perfectClears >= 1; }
    },
    {
      id: "similar_hero",
      name: "激似みわけ名人",
      icon: "👀",
      desc: "激似国旗特訓を3かいクリア！",
      check: function (s) { return s.stats.similarClears >= 3; }
    },
    {
      id: "review_hero",
      name: "ニガテこくふく王",
      icon: "💪",
      desc: "復習モードで20もん以上せいかい！",
      check: function (s) { return s.stats.reviewCorrect >= 20; }
    },
    {
      id: "streak_3",
      name: "3日れんぞく学習",
      icon: "📅",
      desc: "3日つづけてログイン＆プレイした！",
      check: function (s) { return s.profile.bestStreak >= 3; }
    },
    {
      id: "streak_7",
      name: "1しゅうかん皆勤賞",
      icon: "🎉",
      desc: "7日つづけてログイン＆プレイした！",
      check: function (s) { return s.profile.bestStreak >= 7; }
    },
    {
      id: "souvenir_30",
      name: "おみやげコレクター",
      icon: "🎁",
      desc: "30こ以上のおみやげをあつめた！",
      check: function (s, m) { return m.souvenirCount >= 30; }
    },
    {
      id: "region_asia",
      name: "アジア博士",
      icon: "🏯",
      desc: "アジアのすべての国を発見した！",
      check: function (s, m) { return m.regionComplete["アジア"] === true; }
    },
    {
      id: "region_europe",
      name: "ヨーロッパ博士",
      icon: "🏰",
      desc: "ヨーロッパのすべての国を発見した！",
      check: function (s, m) { return m.regionComplete["ヨーロッパ"] === true; }
    },
    {
      id: "region_africa",
      name: "アフリカ博士",
      icon: "🦁",
      desc: "アフリカのすべての国を発見した！",
      check: function (s, m) { return m.regionComplete["アフリカ"] === true; }
    },
    {
      id: "region_americas",
      name: "アメリカ大陸博士",
      icon: "🗽",
      desc: "北中米と南米のすべての国を発見した！",
      check: function (s, m) {
        return m.regionComplete["北中米"] === true && m.regionComplete["南米"] === true;
      }
    },
    {
      id: "region_oceania_me",
      name: "中東＆オセアニア博士",
      icon: "🏝️",
      desc: "中東とオセアニアのすべての国を発見した！",
      check: function (s, m) {
        return m.regionComplete["中東"] === true && m.regionComplete["オセアニア"] === true;
      }
    }
  ];

  /* 日付ユーティリティ（ローカル YYYY-MM-DD） */
  function getDateKey(dateObj) {
    const d = dateObj || new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function getDayDiff(dateKeyA, dateKeyB) {
    if (!dateKeyA || !dateKeyB) return 999;
    const a = new Date(dateKeyA + "T00:00:00");
    const b = new Date(dateKeyB + "T00:00:00");
    return Math.round((b.getTime() - a.getTime()) / DAY_MS);
  }

  /* 必要XP計算（レベルが上がるほど緩やかに増加） */
  function getXpForLevel(level) {
    if (level <= 1) return 0;
    /* 累計XP = 40 * (L-1)^2 + 60 * (L-1) */
    const n = level - 1;
    return 40 * n * n + 60 * n;
  }

  function calcLevelInfo(totalXp) {
    let level = 1;
    while (totalXp >= getXpForLevel(level + 1) && level < 99) {
      level++;
    }
    const currentFloor = getXpForLevel(level);
    const nextFloor = getXpForLevel(level + 1);
    const inLevelXp = totalXp - currentFloor;
    const needXp = Math.max(1, nextFloor - currentFloor);
    const percent = Math.min(100, Math.round((inLevelXp / needXp) * 100));

    let rank = RANKS[0];
    for (let i = 0; i < RANKS.length; i++) {
      if (level >= RANKS[i].minLevel) rank = RANKS[i];
    }

    return {
      level: level,
      totalXp: totalXp,
      inLevelXp: inLevelXp,
      needXp: needXp,
      percent: percent,
      rankTitle: rank.title,
      rankIcon: rank.icon
    };
  }

  /* デイリーミッション生成 */
  function createDailyMissions(dateKey) {
    return {
      date: dateKey,
      items: [
        {
          id: "daily_correct_10",
          title: "クイズに10もんせいかいしよう",
          icon: "🎯",
          type: "correct",
          target: 10,
          progress: 0,
          rewardXp: 80,
          rewardMiles: 50,
          claimed: false
        },
        {
          id: "daily_stage_1",
          title: "ステージか特訓を1かいクリアしよう",
          icon: "✈️",
          type: "clear",
          target: 1,
          progress: 0,
          rewardXp: 100,
          rewardMiles: 60,
          claimed: false
        },
        {
          id: "daily_review_or_discover",
          title: "復習または新しい国を3カ国まなぼう",
          icon: "📖",
          type: "study",
          target: 3,
          progress: 0,
          rewardXp: 90,
          rewardMiles: 70,
          claimed: false
        }
      ]
    };
  }

  /* 初期セーブデータ生成 */
  function createDefaultState() {
    const today = getDateKey();
    return {
      version: SAVE_VERSION,
      profile: {
        name: "たんけんか",
        avatar: "🧭",
        xp: 0,
        miles: 100,
        streak: 1,
        bestStreak: 1,
        lastActiveDate: today,
        createdAt: Date.now()
      },
      settings: {
        soundEnabled: true,
        voiceEnabled: false,
        furiganaMode: true,
        unlockAllStages: false,
        preferSimilar: true,
        quizTimerSec: 0
      },
      /* code -> { seen, correct, wrong, streak, mastery(0-3), srsBox(0-5), nextReviewAt, lastAnsweredAt, souvenirUnlocked } */
      countries: {},
      /* stageId -> { unlocked, cleared, bestScore, totalQuestions, stars(0-3), bestTimeSec, playCount } */
      stages: {
        "1": {
          unlocked: true,
          cleared: false,
          bestScore: 0,
          totalQuestions: 10,
          stars: 0,
          bestTimeSec: null,
          playCount: 0
        }
      },
      badges: {},
      daily: createDailyMissions(today),
      stats: {
        totalAnswered: 0,
        totalCorrect: 0,
        currentCombo: 0,
        bestCombo: 0,
        perfectClears: 0,
        similarClears: 0,
        reviewCorrect: 0,
        totalPlaySessions: 0
      }
    };
  }

  let state = null;

  /* ロード＆マイグレーション */
  function loadState() {
    const fallback = createDefaultState();
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        state = fallback;
        saveState();
        return state;
      }
      const parsed = JSON.parse(raw);
      state = {
        version: SAVE_VERSION,
        profile: Object.assign({}, fallback.profile, parsed.profile || {}),
        settings: Object.assign({}, fallback.settings, parsed.settings || {}),
        countries: parsed.countries && typeof parsed.countries === "object" ? parsed.countries : {},
        stages: Object.assign({}, fallback.stages, parsed.stages || {}),
        badges: parsed.badges && typeof parsed.badges === "object" ? parsed.badges : {},
        daily: parsed.daily && parsed.daily.date ? parsed.daily : fallback.daily,
        stats: Object.assign({}, fallback.stats, parsed.stats || {})
      };
    } catch (e) {
      console.warn("Save data corrupted, resetting to default.", e);
      state = fallback;
    }

    ensureTodayState();
    saveState();
    return state;
  }

  function saveState() {
    if (!state) return;
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn("Failed to persist save data:", e);
    }
  }

  /* 日付変更チェック（ストリーク更新＆デイリーミッション更新） */
  function ensureTodayState() {
    if (!state) return;
    const today = getDateKey();
    const last = state.profile.lastActiveDate;

    if (last !== today) {
      const diff = getDayDiff(last, today);
      if (diff === 1) {
        state.profile.streak = (state.profile.streak || 0) + 1;
      } else if (diff > 1) {
        state.profile.streak = 1;
      }
      if (state.profile.streak > (state.profile.bestStreak || 0)) {
        state.profile.bestStreak = state.profile.streak;
      }
      state.profile.lastActiveDate = today;
    }

    if (!state.daily || state.daily.date !== today) {
      state.daily = createDailyMissions(today);
    }
  }

  /* 1カ国レコードの取得（なければ初期化） */
  function getCountryRecord(code) {
    if (!state.countries[code]) {
      state.countries[code] = {
        seen: 0,
        correct: 0,
        wrong: 0,
        streak: 0,
        mastery: 0,
        srsBox: 0,
        nextReviewAt: 0,
        lastAnsweredAt: 0,
        souvenirUnlocked: false
      };
    }
    return state.countries[code];
  }

  /* 全体メトリクス集計（バッジ判定やダッシュボード用） */
  function getSummaryMetrics() {
    const all = global.CountryData ? global.CountryData.getAll() : [];
    const totalCountries = all.length || 197;
    let discoveredCount = 0;
    let learnedCount = 0;
    let masteredCount = 0;
    let souvenirCount = 0;
    let dueReviewCount = 0;
    let weakCount = 0;

    const regionTotals = {};
    const regionDiscovered = {};
    const now = Date.now();

    all.forEach(function (c) {
      regionTotals[c.region] = (regionTotals[c.region] || 0) + 1;
      const rec = state.countries[c.code];
      if (!rec) return;

      if (rec.mastery >= 1) {
        discoveredCount++;
        regionDiscovered[c.region] = (regionDiscovered[c.region] || 0) + 1;
      }
      if (rec.mastery >= 2) learnedCount++;
      if (rec.mastery >= 3) masteredCount++;
      if (rec.souvenirUnlocked) souvenirCount++;

      if (rec.seen > 0 && rec.nextReviewAt > 0 && rec.nextReviewAt <= now) {
        dueReviewCount++;
      }
      if (rec.wrong > 0 && (rec.streak === 0 || rec.wrong >= rec.correct)) {
        weakCount++;
      }
    });

    const regionComplete = {};
    Object.keys(regionTotals).forEach(function (reg) {
      regionComplete[reg] =
        regionTotals[reg] > 0 && (regionDiscovered[reg] || 0) >= regionTotals[reg];
    });

    const clearedStages = Object.keys(state.stages).filter(function (id) {
      return state.stages[id] && state.stages[id].cleared;
    }).length;

    const totalStars = Object.keys(state.stages).reduce(function (sum, id) {
      return sum + ((state.stages[id] && state.stages[id].stars) || 0);
    }, 0);

    const accuracy =
      state.stats.totalAnswered > 0
        ? Math.round((state.stats.totalCorrect / state.stats.totalAnswered) * 100)
        : 0;

    return {
      totalCountries: totalCountries,
      discoveredCount: discoveredCount,
      learnedCount: learnedCount,
      masteredCount: masteredCount,
      souvenirCount: souvenirCount,
      dueReviewCount: dueReviewCount,
      weakCount: weakCount,
      clearedStages: clearedStages,
      totalStars: totalStars,
      accuracy: accuracy,
      regionTotals: regionTotals,
      regionDiscovered: regionDiscovered,
      regionComplete: regionComplete,
      levelInfo: calcLevelInfo(state.profile.xp)
    };
  }

  /* バッジ解放チェック（新規解放されたバッジ配列を返す） */
  function evaluateBadges() {
    const metrics = getSummaryMetrics();
    const newlyUnlocked = [];

    BADGE_DEFS.forEach(function (def) {
      if (state.badges[def.id]) return;
      try {
        if (def.check(state, metrics)) {
          state.badges[def.id] = {
            unlockedAt: Date.now()
          };
          newlyUnlocked.push(def);
        }
      } catch (e) {
        /* 安全にスキップ */
      }
    });

    return newlyUnlocked;
  }

  /* デイリーミッション進捗加算 */
  function incrementDailyMission(type, amount) {
    ensureTodayState();
    const inc = amount || 1;
    state.daily.items.forEach(function (item) {
      if (item.type === type && item.progress < item.target) {
        item.progress = Math.min(item.target, item.progress + inc);
      }
    });
  }

  /**
   * 1問回答した結果を記録（SRS・習熟度・XP・おみやげ・コンボ更新）
   * options: { mode: "stage"|"review"|"similar"|"endless"|"capital", hintUsed: boolean }
   */
  function recordAnswer(code, isCorrect, options) {
    ensureTodayState();
    const opts = options || {};
    const rec = getCountryRecord(code);
    const now = Date.now();
    const prevLevel = calcLevelInfo(state.profile.xp).level;
    const wasNewDiscovery = rec.mastery === 0;
    const wasSouvenirLocked = !rec.souvenirUnlocked;

    rec.seen += 1;
    rec.lastAnsweredAt = now;
    state.stats.totalAnswered += 1;

    let gainedXp = 0;
    let gainedMiles = 0;

    if (isCorrect) {
      rec.correct += 1;
      rec.streak += 1;
      state.stats.totalCorrect += 1;
      state.stats.currentCombo += 1;
      if (state.stats.currentCombo > state.stats.bestCombo) {
        state.stats.bestCombo = state.stats.currentCombo;
      }

      /* SRSボックス昇格 */
      const nextBox = Math.min(SRS_INTERVAL_DAYS.length - 1, (rec.srsBox || 0) + 1);
      rec.srsBox = nextBox;
      rec.nextReviewAt = now + SRS_INTERVAL_DAYS[nextBox] * DAY_MS;

      /* 習熟度（0→1:初回正解, 1→2:2回以上かつ連続2, 2→3:3回以上かつSRSボックス3以上） */
      if (rec.mastery < 1) rec.mastery = 1;
      if (rec.correct >= 2 && rec.streak >= 2 && rec.mastery < 2) rec.mastery = 2;
      if (rec.correct >= 3 && rec.srsBox >= 3 && rec.mastery < 3) rec.mastery = 3;

      /* おみやげ解放（正解1回でその国のおみやげをゲット！） */
      if (!rec.souvenirUnlocked) {
        rec.souvenirUnlocked = true;
      }

      /* XP＆マイル計算（ヒントなし＆コンボボーナス） */
      const baseXp = opts.hintUsed ? 8 : 15;
      const comboBonus = Math.min(15, Math.floor(state.stats.currentCombo / 3) * 3);
      const discoveryBonus = wasNewDiscovery ? 10 : 0;
      gainedXp = baseXp + comboBonus + discoveryBonus;
      gainedMiles = opts.hintUsed ? 5 : 10;

      state.profile.xp += gainedXp;
      state.profile.miles += gainedMiles;

      if (opts.mode === "review") {
        state.stats.reviewCorrect += 1;
        incrementDailyMission("study", 1);
      } else if (wasNewDiscovery) {
        incrementDailyMission("study", 1);
      }
      incrementDailyMission("correct", 1);
    } else {
      rec.wrong += 1;
      rec.streak = 0;
      state.stats.currentCombo = 0;

      /* 間違えたらSRSボックスを1段階戻し、すぐ復習対象へ */
      rec.srsBox = Math.max(0, (rec.srsBox || 1) - 1);
      rec.nextReviewAt = now + 4 * 60 * 60 * 1000; /* 4時間後（ニガテ特訓には即反映） */

      /* 参加賞のちょこっとXP */
      gainedXp = 2;
      state.profile.xp += gainedXp;
    }

    const newLevelInfo = calcLevelInfo(state.profile.xp);
    const leveledUp = newLevelInfo.level > prevLevel;
    const newBadges = evaluateBadges();

    saveState();

    return {
      code: code,
      isCorrect: isCorrect,
      gainedXp: gainedXp,
      gainedMiles: gainedMiles,
      wasNewDiscovery: isCorrect && wasNewDiscovery,
      souvenirNewlyUnlocked: isCorrect && wasSouvenirLocked && rec.souvenirUnlocked,
      mastery: rec.mastery,
      currentCombo: state.stats.currentCombo,
      leveledUp: leveledUp,
      levelInfo: newLevelInfo,
      newBadges: newBadges
    };
  }

  /**
   * ステージまたは特訓セッション完了を記録
   */
  function recordSessionResult(params) {
    ensureTodayState();
    const mode = params.mode || "stage";
    const stageId = params.stageId ? String(params.stageId) : null;
    const correctCount = params.correctCount || 0;
    const totalCount = Math.max(1, params.totalCount || 10);
    const timeSec = Math.max(0, Math.round(params.timeSec || 0));
    const ratio = correctCount / totalCount;

    const prevLevel = calcLevelInfo(state.profile.xp).level;
    state.stats.totalPlaySessions += 1;

    let stars = 0;
    if (ratio >= 1) stars = 3;
    else if (ratio >= 0.8) stars = 2;
    else if (ratio >= 0.6) stars = 1;

    const cleared = ratio >= 0.6;
    let nextStageUnlocked = null;
    let bonusXp = 0;
    let bonusMiles = 0;

    if (cleared) {
      incrementDailyMission("clear", 1);
      bonusXp = stars * 25;
      bonusMiles = stars * 20;
      if (ratio >= 1) {
        state.stats.perfectClears += 1;
        bonusXp += 30;
      }
      if (mode === "similar") {
        state.stats.similarClears += 1;
      }
    }

    if (mode === "stage" && stageId) {
      const st = state.stages[stageId] || {
        unlocked: true,
        cleared: false,
        bestScore: 0,
        totalQuestions: totalCount,
        stars: 0,
        bestTimeSec: null,
        playCount: 0
      };
      st.unlocked = true;
      st.playCount += 1;
      st.totalQuestions = totalCount;
      if (correctCount > st.bestScore) st.bestScore = correctCount;
      if (stars > st.stars) st.stars = stars;
      if (cleared) {
        st.cleared = true;
        if (st.bestTimeSec === null || timeSec < st.bestTimeSec) {
          st.bestTimeSec = timeSec;
        }
        /* 次ステージを解放（最大20） */
        const nextId = Number(stageId) + 1;
        const maxStages = global.STAGES ? global.STAGES.length : 20;
        if (nextId <= maxStages) {
          const nextKey = String(nextId);
          if (!state.stages[nextKey] || !state.stages[nextKey].unlocked) {
            state.stages[nextKey] = Object.assign(
              {
                unlocked: true,
                cleared: false,
                bestScore: 0,
                totalQuestions: 10,
                stars: 0,
                bestTimeSec: null,
                playCount: 0
              },
              state.stages[nextKey] || {},
              { unlocked: true }
            );
            nextStageUnlocked = nextId;
          }
        }
      }
      state.stages[stageId] = st;
    }

    state.profile.xp += bonusXp;
    state.profile.miles += bonusMiles;

    const newLevelInfo = calcLevelInfo(state.profile.xp);
    const leveledUp = newLevelInfo.level > prevLevel;
    const newBadges = evaluateBadges();

    saveState();

    return {
      cleared: cleared,
      stars: stars,
      bonusXp: bonusXp,
      bonusMiles: bonusMiles,
      nextStageUnlocked: nextStageUnlocked,
      leveledUp: leveledUp,
      levelInfo: newLevelInfo,
      newBadges: newBadges
    };
  }

  /* ステージの解放・進捗ステータス取得 */
  function getStageStatus(stageId) {
    const key = String(stageId);
    const saved = state.stages[key] || {
      unlocked: Number(stageId) === 1,
      cleared: false,
      bestScore: 0,
      totalQuestions: 10,
      stars: 0,
      bestTimeSec: null,
      playCount: 0
    };

    const countries = global.CountryData ? global.CountryData.getByStage(stageId) : [];
    let discovered = 0;
    let mastered = 0;
    countries.forEach(function (c) {
      const rec = state.countries[c.code];
      if (!rec) return;
      if (rec.mastery >= 1) discovered++;
      if (rec.mastery >= 3) mastered++;
    });

    return {
      stageId: Number(stageId),
      unlocked: Boolean(saved.unlocked || state.settings.unlockAllStages),
      cleared: Boolean(saved.cleared),
      bestScore: saved.bestScore || 0,
      totalQuestions: countries.length || saved.totalQuestions || 10,
      stars: saved.stars || 0,
      bestTimeSec: saved.bestTimeSec,
      playCount: saved.playCount || 0,
      discoveredCount: discovered,
      masteredCount: mastered
    };
  }

  /* 間隔反復（SRS）で復習すべき国を優先順で取得 */
  function getDueReviewCountries(limit) {
    const all = global.CountryData ? global.CountryData.getAll() : [];
    const now = Date.now();
    const candidates = [];

    all.forEach(function (c) {
      const rec = state.countries[c.code];
      if (!rec || rec.seen === 0) return;
      const isDue = rec.nextReviewAt <= now;
      const isWeak = rec.wrong > 0 && (rec.streak === 0 || rec.wrong >= rec.correct);
      if (isDue || isWeak) {
        /* 優先度スコア：間違いが多い・連続正解0・期限超過ほど高い */
        const overdueDays = Math.max(0, (now - rec.nextReviewAt) / DAY_MS);
        const priority =
          (isWeak ? 50 : 0) +
          rec.wrong * 12 -
          rec.streak * 6 +
          Math.min(30, overdueDays * 4);
        candidates.push({ country: c, priority: priority });
      }
    });

    candidates.sort(function (a, b) {
      return b.priority - a.priority;
    });

    const max = limit || 10;
    return candidates.slice(0, max).map(function (item) {
      return item.country;
    });
  }

  /* ニガテな国だけを取得（誤答歴あり） */
  function getWeakCountries(limit) {
    const all = global.CountryData ? global.CountryData.getAll() : [];
    const list = all
      .filter(function (c) {
        const rec = state.countries[c.code];
        return rec && rec.wrong > 0 && rec.mastery < 3;
      })
      .sort(function (a, b) {
        const ra = state.countries[a.code];
        const rb = state.countries[b.code];
        const scoreA = ra.wrong * 2 - ra.streak;
        const scoreB = rb.wrong * 2 - rb.streak;
        return scoreB - scoreA;
      });
    return limit ? list.slice(0, limit) : list;
  }

  /* デイリーミッション報酬受け取り */
  function claimDailyMission(missionId) {
    ensureTodayState();
    const item = state.daily.items.find(function (m) {
      return m.id === missionId;
    });
    if (!item || item.claimed || item.progress < item.target) {
      return { ok: false };
    }
    const prevLevel = calcLevelInfo(state.profile.xp).level;
    item.claimed = true;
    state.profile.xp += item.rewardXp;
    state.profile.miles += item.rewardMiles;
    const newLevelInfo = calcLevelInfo(state.profile.xp);
    const newBadges = evaluateBadges();
    saveState();
    return {
      ok: true,
      rewardXp: item.rewardXp,
      rewardMiles: item.rewardMiles,
      leveledUp: newLevelInfo.level > prevLevel,
      levelInfo: newLevelInfo,
      newBadges: newBadges
    };
  }

  /* バッジ一覧（解放状況付き） */
  function getBadgesList() {
    return BADGE_DEFS.map(function (def) {
      const unlocked = state.badges[def.id];
      return {
        id: def.id,
        name: def.name,
        icon: def.icon,
        desc: def.desc,
        unlocked: Boolean(unlocked),
        unlockedAt: unlocked ? unlocked.unlockedAt : null
      };
    });
  }

  /* プロフィール＆設定更新 */
  function updateProfile(patch) {
    if (!patch || typeof patch !== "object") return;
    if (typeof patch.name === "string" && patch.name.trim()) {
      state.profile.name = patch.name.trim().slice(0, 12);
    }
    if (typeof patch.avatar === "string" && patch.avatar.trim()) {
      state.profile.avatar = patch.avatar.trim();
    }
    saveState();
  }

  function updateSettings(patch) {
    if (!patch || typeof patch !== "object") return;
    Object.assign(state.settings, patch);
    saveState();
  }

  /* バックアップ書き出し・読み込み・初期化 */
  function exportSaveJson() {
    return JSON.stringify(state, null, 2);
  }

  function importSaveJson(jsonText) {
    try {
      const parsed = JSON.parse(jsonText);
      if (!parsed || !parsed.profile || !parsed.countries) {
        return { ok: false, error: "セーブデータの形式が正しくありません。" };
      }
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
      loadState();
      return { ok: true };
    } catch (e) {
      return { ok: false, error: "JSONの読み込みに失敗しました。" };
    }
  }

  function resetAllData() {
    state = createDefaultState();
    saveState();
    return state;
  }

  /* 初期化実行 */
  loadState();

  global.Storage = {
    getState: function () {
      ensureTodayState();
      return state;
    },
    getProfile: function () {
      ensureTodayState();
      return state.profile;
    },
    getSettings: function () {
      return state.settings;
    },
    getDailyMissions: function () {
      ensureTodayState();
      return state.daily;
    },
    getCountryProgress: function (code) {
      const rec = state.countries[code];
      if (!rec) {
        return {
          seen: 0,
          correct: 0,
          wrong: 0,
          streak: 0,
          mastery: 0,
          srsBox: 0,
          nextReviewAt: 0,
          lastAnsweredAt: 0,
          souvenirUnlocked: false
        };
      }
      return Object.assign({}, rec);
    },
    getStageStatus: getStageStatus,
    getSummaryMetrics: getSummaryMetrics,
    getDueReviewCountries: getDueReviewCountries,
    getWeakCountries: getWeakCountries,
    getBadgesList: getBadgesList,
    recordAnswer: recordAnswer,
    recordSessionResult: recordSessionResult,
    claimDailyMission: claimDailyMission,
    updateProfile: updateProfile,
    updateSettings: updateSettings,
    exportSaveJson: exportSaveJson,
    importSaveJson: importSaveJson,
    resetAllData: resetAllData,
    calcLevelInfo: calcLevelInfo
  };
})(window);
