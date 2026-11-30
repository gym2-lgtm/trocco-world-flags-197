/* ==========================================================================
   js/quiz.js
   トロッコアドベンチャー：ワールドフラッグ197
   全5モード対応・2択ルート出題＆国旗比較解説エンジン
   ========================================================================== */

(function (global) {
  "use strict";

  const AREA_NAMES = {
    1: "鉱山洞窟",
    2: "渓谷",
    3: "古代遺跡",
    4: "火山地帯",
    5: "星空の空中レール"
  };

  const MODE_LABELS = {
    battle: "トロッコ本戦",
    reverse: "逆トロッコモード",
    study: "学習モード",
    endless: "世界一周エンドレス",
    revenge: "苦手克服リベンジ",
    retry_wrong: "間違えた国だけ再挑戦"
  };

  const COURSE_LABELS = {
    mix: "全地域ミックス",
    asia: "アジア",
    europe: "ヨーロッパ",
    africa: "アフリカ",
    north_america: "北中米・カリブ",
    south_america: "南アメリカ",
    oceania: "オセアニア",
    similar: "激似国旗オンリー編"
  };

  const DIFFICULTY_CONFIGS = {
    easy: {
      id: "easy",
      label: "初級",
      timeLimit: 8,
      lives: 3,
      showHint: true,
      similarRate: 0.25
    },
    normal: {
      id: "normal",
      label: "中級",
      timeLimit: 6,
      lives: 1,
      showHint: false,
      similarRate: 0.5
    },
    hard: {
      id: "hard",
      label: "上級",
      timeLimit: 4,
      lives: 1,
      showHint: false,
      similarRate: 0.88
    }
  };

  /* 絵文字完全禁止ルール用サニタイザー */
  function stripEmoji(text) {
    if (!text) return "";
    return String(text)
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{200D}]/gu, "")
      .replace(/\s{2,}/g, " ")
      .trim();
  }

  function shuffle(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  /* ----------------------------------------------------------------------
     問題番号（0始まり）に応じた5エリア判定
     ---------------------------------------------------------------------- */
  function getAreaForQuestionIndex(qIndex) {
    /* 2問ごとにエリア1→2→3→4→5へ変化（11問目以降エンドレスは循環） */
    const cycleIndex = Math.floor(qIndex / 2) % 5;
    const areaId = cycleIndex + 1;
    return {
      id: areaId,
      name: AREA_NAMES[areaId] || "鉱山洞窟",
      badgeText: "エリア" + areaId + "：" + (AREA_NAMES[areaId] || "鉱山洞窟")
    };
  }

  /* ----------------------------------------------------------------------
     コース別の対象国プール取得
     ---------------------------------------------------------------------- */
  function getPoolByCourse(course) {
    const all = global.CountryData ? global.CountryData.getAll() : [];
    if (!all.length) return [];

    switch (course) {
      case "asia":
        return all.filter(function (c) {
          return c.region === "アジア" || c.region === "中東";
        });
      case "europe":
        return all.filter(function (c) {
          return c.region === "ヨーロッパ";
        });
      case "africa":
        return all.filter(function (c) {
          return c.region === "アフリカ";
        });
      case "north_america":
        return all.filter(function (c) {
          return c.region === "北中米";
        });
      case "south_america":
        return all.filter(function (c) {
          return c.region === "南米";
        });
      case "oceania":
        return all.filter(function (c) {
          return c.region === "オセアニア";
        });
      case "similar":
        return all.filter(function (c) {
          return Array.isArray(c.similar) && c.similar.length > 0;
        });
      case "mix":
      default:
        return all;
    }
  }

  /* ----------------------------------------------------------------------
     2択の「ひっかけ相手（誤答ルート国）」を選定する
     ---------------------------------------------------------------------- */
  function pickDistractorCountry(target, options) {
    const opts = options || {};
    const all = global.CountryData ? global.CountryData.getAll() : [];

    /* 1. リベンジモード等で「当時のひっかけ相手」が指定されている場合 */
    if (opts.forcedDistractorCode && opts.forcedDistractorCode !== target.code) {
      const forced = global.CountryData.getByCode(opts.forcedDistractorCode);
      if (forced) return forced;
    }

    /* 2. 激似国旗ペアからの選出判定 */
    const similarRate = typeof opts.similarRate === "number" ? opts.similarRate : 0.5;
    if (target.similar && target.similar.length > 0 && Math.random() < similarRate) {
      const simCandidates = target.similar
        .map(function (code) {
          return global.CountryData.getByCode(code);
        })
        .filter(Boolean);
      if (simCandidates.length > 0) {
        return simCandidates[Math.floor(Math.random() * simCandidates.length)];
      }
    }

    /* 3. 同じ地域の別の国から選出 */
    const sameRegion = all.filter(function (c) {
      return c.code !== target.code && c.region === target.region;
    });
    if (sameRegion.length > 0) {
      return sameRegion[Math.floor(Math.random() * sameRegion.length)];
    }

    /* 4. 全世界からランダム選出 */
    const others = all.filter(function (c) {
      return c.code !== target.code;
    });
    return others[Math.floor(Math.random() * others.length)] || target;
  }

  /* ----------------------------------------------------------------------
     初級モード用のやさしいヒント生成（絵文字なし）
     ---------------------------------------------------------------------- */
  function buildBeginnerHint(country) {
    const cleanTrivia = stripEmoji(country.trivia);
    const firstSentence = cleanTrivia.split("。")[0];
    return (
      "ヒント：地域は「" +
      country.region +
      "」、首都は「" +
      country.capital +
      "」。" +
      (firstSentence ? firstSentence + "。" : "")
    );
  }

  /* ----------------------------------------------------------------------
     正解国とひっかけ国の見分け方・対比解説生成
     ---------------------------------------------------------------------- */
  function buildComparisonNote(correctCountry, wrongCountry) {
    const cTip = stripEmoji(correctCountry.flagTip);
    const wTip = stripEmoji(wrongCountry.flagTip);
    const isListedSimilar =
      Array.isArray(correctCountry.similar) &&
      correctCountry.similar.indexOf(wrongCountry.code) !== -1;

    let lead = isListedSimilar
      ? "【要注意の激似ペア】「" + correctCountry.name + "」と「" + wrongCountry.name + "」はとてもよく似たデザインです。"
      : "「" + correctCountry.name + "」と「" + wrongCountry.name + "」のデザインのちがいを確認しましょう。";

    return (
      lead +
      " 正解の" +
      correctCountry.name +
      "（" +
      correctCountry.region +
      "）は、" +
      cTip +
      " 一方、" +
      wrongCountry.name +
      "（" +
      wrongCountry.region +
      "）は、" +
      wTip
    );
  }

  /* ----------------------------------------------------------------------
     1問分の問題オブジェクト構築
     ---------------------------------------------------------------------- */
  function buildQuestionObject(targetCountry, index, config) {
    const isReverse = config.mode === "reverse";
    const distractor = pickDistractorCountry(targetCountry, {
      forcedDistractorCode: config.forcedDistractorMap
        ? config.forcedDistractorMap[targetCountry.code]
        : null,
      similarRate: config.similarRate
    });

    const correctSide = Math.random() < 0.5 ? "left" : "right";
    const leftCountry = correctSide === "left" ? targetCountry : distractor;
    const rightCountry = correctSide === "right" ? targetCountry : distractor;

    return {
      index: index,
      mode: config.mode,
      isReverse: isReverse,
      target: targetCountry,
      distractor: distractor,
      correctSide: correctSide,
      leftCountry: leftCountry,
      rightCountry: rightCountry,
      /* 画面表示用テキスト */
      promptSub: isReverse
        ? "この国名の「国旗」があるルートはどっち？"
        : "この「国旗」の国名はどっち？",
      promptTitle: isReverse ? targetCountry.name : "どちらの国の国旗？",
      promptFlagUrl: isReverse ? "" : targetCountry.flagUrl,
      leftLabel: isReverse ? "ひだりの国旗" : leftCountry.name,
      rightLabel: isReverse ? "みぎの国旗" : rightCountry.name,
      leftFlagUrl: leftCountry.flagUrl,
      rightFlagUrl: rightCountry.flagUrl,
      hintText: config.showHint ? buildBeginnerHint(targetCountry) : "",
      comparisonNote: buildComparisonNote(targetCountry, distractor),
      area: getAreaForQuestionIndex(index)
    };
  }

  /* ----------------------------------------------------------------------
     ゲームセッション生成（全5モード＋間違えた国だけ再挑戦）
     ---------------------------------------------------------------------- */
  function createSession(params) {
    const p = params || {};
    const mode = p.mode || "battle";
    const course = p.course || "mix";
    const difficultyId = p.difficulty || "normal";
    const diffCfg = DIFFICULTY_CONFIGS[difficultyId] || DIFFICULTY_CONFIGS.normal;

    const allCountries = global.CountryData ? global.CountryData.getAll() : [];
    let selectedTargets = [];
    let timeLimit = diffCfg.timeLimit;
    let maxLives = diffCfg.lives;
    let showHint = diffCfg.showHint;
    let similarRate = diffCfg.similarRate;
    let isNonStopStudy = false;
    let sessionSubtitle = "";
    const forcedDistractorMap = {};

    /* 1. トロッコ本戦 / 2. 逆トロッコモード（10問固定） */
    if (mode === "battle" || mode === "reverse") {
      const pool = getPoolByCourse(course);
      selectedTargets = shuffle(pool).slice(0, 10);
      sessionSubtitle =
        MODE_LABELS[mode] +
        " ｜ " +
        (COURSE_LABELS[course] || "全地域ミックス") +
        "（" +
        diffCfg.label +
        "）";
    } else if (mode === "study") {
      /* 3. 学習モード（全20ステージ または 未体験ランダム10問） */
      isNonStopStudy = true;
      maxLives = 999;
      showHint = false;
      similarRate = 0.45;
      timeLimit = typeof p.studyTime === "number" ? p.studyTime : 6;

      if (p.studyStage === "unplayed") {
        const unlockedMap = p.unlockedCountryMap || {};
        const unplayed = allCountries.filter(function (c) {
          return !unlockedMap[c.code];
        });
        if (unplayed.length >= 10) {
          selectedTargets = shuffle(unplayed).slice(0, 10);
        } else {
          const rest = allCountries.filter(function (c) {
            return Boolean(unlockedMap[c.code]);
          });
          selectedTargets = shuffle(unplayed)
            .concat(shuffle(rest))
            .slice(0, 10);
        }
        sessionSubtitle = "学習モード ｜ 未体験の国ランダム（10問）";
      } else {
        const stageId = Math.max(1, Math.min(20, Number(p.studyStage) || 1));
        const stageInfo = global.CountryData.getStageById(stageId);
        const stageCountries = global.CountryData.getByStage(stageId);
        selectedTargets = shuffle(stageCountries);
        sessionSubtitle =
          "学習モード ｜ ステージ" +
          stageId +
          "：" +
          stripEmoji(stageInfo.title) +
          "（全" +
          selectedTargets.length +
          "問）";
      }
    } else if (mode === "endless") {
      /* 4. 世界一周エンドレス（最大197問・一発アウト） */
      const pool = getPoolByCourse(course);
      selectedTargets = shuffle(pool);
      maxLives = 1;
      sessionSubtitle =
        "世界一周エンドレス ｜ " +
        (COURSE_LABELS[course] || "全地域ミックス") +
        "（" +
        diffCfg.label +
        "）";
    } else if (mode === "revenge") {
      /* 5. 苦手克服リベンジ（過去の誤答国＋当時のひっかけ相手を最大10問） */
      const wrongHistory = Array.isArray(p.wrongHistory) ? p.wrongHistory : [];
      const seenCodes = {};
      const revengeList = [];

      wrongHistory.forEach(function (entry) {
        if (!entry || !entry.code || seenCodes[entry.code]) return;
        const cObj = global.CountryData.getByCode(entry.code);
        if (cObj) {
          seenCodes[entry.code] = true;
          revengeList.push(cObj);
          if (entry.wrongChosenCode) {
            forcedDistractorMap[entry.code] = entry.wrongChosenCode;
          }
        }
      });

      if (revengeList.length > 0) {
        selectedTargets = shuffle(revengeList).slice(0, 10);
      } else {
        /* 誤答履歴がまだない場合は激似国旗プールから10問出題 */
        selectedTargets = shuffle(getPoolByCourse("similar")).slice(0, 10);
      }
      maxLives = 3;
      timeLimit = 7;
      showHint = false;
      similarRate = 0.85;
      sessionSubtitle = "苦手克服リベンジ（最大10問）";
    } else if (mode === "retry_wrong") {
      /* リザルト画面から「今回間違えた国だけ今すぐ再挑戦」 */
      const retryItems = Array.isArray(p.retryItems) ? p.retryItems : [];
      retryItems.forEach(function (item) {
        if (item && item.code) {
          const cObj = global.CountryData.getByCode(item.code);
          if (cObj) {
            selectedTargets.push(cObj);
            if (item.wrongChosenCode) {
              forcedDistractorMap[item.code] = item.wrongChosenCode;
            }
          }
        }
      });
      if (!selectedTargets.length) {
        selectedTargets = shuffle(allCountries).slice(0, 5);
      }
      isNonStopStudy = true;
      maxLives = 999;
      timeLimit = 8;
      showHint = false;
      similarRate = 0.9;
      sessionSubtitle = "間違えた国だけ再挑戦（全" + selectedTargets.length + "問）";
    }

    const questions = selectedTargets.map(function (country, idx) {
      return buildQuestionObject(country, idx, {
        mode: mode,
        showHint: showHint,
        similarRate: similarRate,
        forcedDistractorMap: forcedDistractorMap
      });
    });

    return {
      mode: mode,
      course: course,
      difficulty: difficultyId,
      studyStage: p.studyStage || 1,
      studyTime: typeof p.studyTime === "number" ? p.studyTime : 6,
      subtitle: sessionSubtitle,
      timeLimit: timeLimit,
      maxLives: maxLives,
      lives: maxLives,
      isNonStopStudy: isNonStopStudy,
      questions: questions,
      totalCount: questions.length,
      currentIndex: 0,
      correctCount: 0,
      combo: 0,
      maxCombo: 0,
      records: [], /* 各問の結果履歴（レポート生成に使用） */
      fellOut: false,
      fallRecord: null,
      startedAt: Date.now()
    };
  }

  /* ----------------------------------------------------------------------
     回答判定処理（セッション状態を更新し、演出指令を返す）
     ---------------------------------------------------------------------- */
  function evaluateAnswer(session, chosenSide) {
    if (!session || session.currentIndex >= session.totalCount) {
      return { finished: true };
    }

    const q = session.questions[session.currentIndex];
    const side = chosenSide === "right" ? "right" : "left";
    const isCorrect = side === q.correctSide;
    const chosenCountry = side === "left" ? q.leftCountry : q.rightCountry;

    const record = {
      questionIndex: session.currentIndex,
      target: q.target,
      chosenCountry: chosenCountry,
      distractor: q.distractor,
      isCorrect: isCorrect,
      isReverse: q.isReverse,
      comparisonNote: q.comparisonNote,
      areaName: q.area.name
    };
    session.records.push(record);

    let outcome = "correct"; /* "correct" | "detour" | "life_lost" | "fall" */

    if (isCorrect) {
      session.correctCount += 1;
      session.combo += 1;
      if (session.combo > session.maxCombo) {
        session.maxCombo = session.combo;
      }
      outcome = "correct";
    } else {
      session.combo = 0;
      if (session.isNonStopStudy) {
        /* 学習モード＆再挑戦モード：仮設迂回レールを通過して続行 */
        outcome = "detour";
      } else if (session.lives > 1) {
        /* 初級ライフ3制：ライフを1減らして本線へ復帰 */
        session.lives -= 1;
        outcome = "life_lost";
      } else {
        /* 中級・上級・エンドレス・残機0：落下アウト */
        session.lives = 0;
        session.fellOut = true;
        session.fallRecord = record;
        outcome = "fall";
      }
    }

    session.currentIndex += 1;
    const isCompleted = outcome === "fall" || session.currentIndex >= session.totalCount;

    /* 報酬お土産候補（最終問題またはクリア時の到達国） */
    let souvenirCountry = null;
    if (isCompleted && !session.fellOut && session.records.length > 0) {
      const lastCorrectRec = session.records
        .slice()
        .reverse()
        .find(function (r) {
          return r.isCorrect;
        });
      souvenirCountry = lastCorrectRec ? lastCorrectRec.target : q.target;
    }

    return {
      outcome: outcome,
      isCorrect: isCorrect,
      record: record,
      livesLeft: session.lives,
      combo: session.combo,
      isCompleted: isCompleted,
      nextQuestion: isCompleted ? null : session.questions[session.currentIndex],
      souvenirCountry: souvenirCountry
    };
  }

  global.TroccoQuiz = {
    MODE_LABELS: MODE_LABELS,
    COURSE_LABELS: COURSE_LABELS,
    DIFFICULTY_CONFIGS: DIFFICULTY_CONFIGS,
    stripEmoji: stripEmoji,
    getAreaForQuestionIndex: getAreaForQuestionIndex,
    getPoolByCourse: getPoolByCourse,
    buildComparisonNote: buildComparisonNote,
    createSession: createSession,
    evaluateAnswer: evaluateAnswer
  };
})(window);
