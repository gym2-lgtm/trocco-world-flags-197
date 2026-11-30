/**
 * js/quiz.js
 * トロッコアドベンチャー：ワールドフラッグ197
 * 問題生成・難易度別ダミー選定・解説・スコア／お土産判定エンジン
 */

export const REGION_LABELS = {
  asia: "アジア",
  europe: "ヨーロッパ",
  africa: "アフリカ",
  north_america: "北アメリカ",
  south_america: "南アメリカ",
  oceania: "オセアニア"
};

export const COURSE_DEFS = {
  mix: { key: "mix", label: "世界ミックス", region: null },
  asia: { key: "asia", label: "アジア", region: "asia" },
  europe: { key: "europe", label: "ヨーロッパ", region: "europe" },
  africa: { key: "africa", label: "アフリカ", region: "africa" },
  north_america: { key: "north_america", label: "北アメリカ", region: "north_america" },
  south_america: { key: "south_america", label: "南アメリカ", region: "south_america" },
  oceania: { key: "oceania", label: "オセアニア", region: "oceania" },
  revenge: { key: "revenge", label: "リベンジコース", region: null }
};

export const MODE_DEFS = {
  study: {
    key: "study",
    label: "学習モード",
    questionCount: 10,
    isEndless: false,
    stopOnWrong: false,
    showHint: true,
    stampType: "blue",
    optionType: "flag"
  },
  battle: {
    key: "battle",
    label: "本戦モード",
    questionCount: 10,
    isEndless: false,
    stopOnWrong: true,
    showHint: false,
    stampType: "gold",
    optionType: "flag"
  },
  reverse: {
    key: "reverse",
    label: "逆引きモード",
    questionCount: 10,
    isEndless: false,
    stopOnWrong: true,
    showHint: false,
    stampType: "star",
    optionType: "text"
  },
  endless: {
    key: "endless",
    label: "エンドレス",
    questionCount: Infinity,
    isEndless: true,
    stopOnWrong: true,
    showHint: false,
    stampType: "gold",
    optionType: "flag"
  }
};

export const DIFFICULTY_DEFS = {
  easy: {
    key: "easy",
    label: "やさしい",
    timeLimitSec: 10.0,
    minTimeLimitSec: 6.5,
    baseSpeed: 0.9
  },
  normal: {
    key: "normal",
    label: "ふつう",
    timeLimitSec: 7.5,
    minTimeLimitSec: 4.5,
    baseSpeed: 1.05
  },
  hard: {
    key: "hard",
    label: "むずかしい",
    timeLimitSec: 5.5,
    minTimeLimitSec: 3.5,
    baseSpeed: 1.25
  }
};

function shuffle(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function normalizeCountry(raw) {
  const code = String(raw.code || raw.iso2 || raw.id || "").toLowerCase();
  const name = raw.name || raw.nameJa || raw.jp || code.toUpperCase();
  const kana = raw.kana || raw.reading || "";
  const nameEn = raw.nameEn || raw.en || "";
  const region = raw.region || "asia";
  const capital = raw.capital || raw.capitalJa || "―";
  const flagUrl = raw.flagUrl || raw.flag || `https://flagcdn.com/${code}.svg`;
  const hint = raw.hint || raw.feature || `${REGION_LABELS[region] || "世界"}にある国（首都：${capital}）`;
  const trivia = raw.trivia || raw.origin || raw.description || `${name}の首都は${capital}です。`;
  const souvenir = raw.souvenir || `${name}の記念バッジ`;
  const similar = Array.isArray(raw.similar) ? raw.similar.map((s) => String(s).toLowerCase()) : [];
  const colors = Array.isArray(raw.colors) ? raw.colors : [];
  const tier = Number(raw.tier || raw.difficulty || 2);

  return {
    ...raw,
    code,
    name,
    kana,
    nameEn,
    region,
    regionLabel: REGION_LABELS[region] || region,
    capital,
    flagUrl,
    hint,
    trivia,
    souvenir,
    similar,
    colors,
    tier
  };
}

export class QuizEngine {
  constructor(rawCountries = []) {
    this.countries = rawCountries.map(normalizeCountry);
    this.byCode = new Map(this.countries.map((c) => [c.code, c]));
    this.session = null;
  }

  getCountry(code) {
    return this.byCode.get(String(code || "").toLowerCase()) || null;
  }

  getAllCountries() {
    return this.countries;
  }

  startSession({
    mode = "battle",
    course = "mix",
    difficulty = "normal",
    weakCodes = [],
    unlockedCodes = []
  } = {}) {
    const modeDef = MODE_DEFS[mode] || MODE_DEFS.battle;
    const courseDef = COURSE_DEFS[course] || COURSE_DEFS.mix;
    const diffDef = DIFFICULTY_DEFS[difficulty] || DIFFICULTY_DEFS.normal;

    const pool = this._buildPool({
      courseDef,
      difficulty: diffDef.key,
      weakCodes,
      unlockedCodes
    });

    this.session = {
      mode: modeDef.key,
      modeDef,
      course: courseDef.key,
      courseDef,
      difficulty: diffDef.key,
      diffDef,
      pool,
      usedCodes: new Set(),
      index: 0,
      score: 0,
      combo: 0,
      maxCombo: 0,
      results: [],
      currentQuestion: null,
      finished: false,
      cleared: false
    };

    return this.session;
  }

  _buildPool({ courseDef, difficulty, weakCodes, unlockedCodes }) {
    const weakSet = new Set((weakCodes || []).map((c) => String(c).toLowerCase()));
    const unlockedSet = new Set((unlockedCodes || []).map((c) => String(c).toLowerCase()));

    let candidates = [];
    if (courseDef.key === "revenge") {
      candidates = this.countries.filter((c) => weakSet.has(c.code));
      if (candidates.length < 10) {
        const extra = shuffle(this.countries.filter((c) => !weakSet.has(c.code))).slice(
          0,
          15 - candidates.length
        );
        candidates = [...shuffle(candidates), ...extra];
      } else {
        candidates = shuffle(candidates);
      }
      return candidates;
    }

    if (courseDef.region) {
      candidates = this.countries.filter((c) => c.region === courseDef.region);
    } else {
      candidates = [...this.countries];
    }

    if (difficulty === "easy") {
      const tier1 = shuffle(candidates.filter((c) => c.tier <= 1));
      const rest = shuffle(candidates.filter((c) => c.tier > 1));
      return [...tier1, ...rest];
    }

    if (difficulty === "hard") {
      const hardFirst = shuffle(candidates.filter((c) => c.tier >= 2 || c.similar.length > 0));
      const rest = shuffle(candidates.filter((c) => c.tier < 2 && c.similar.length === 0));
      return [...hardFirst, ...rest];
    }

    const unvisited = shuffle(candidates.filter((c) => !unlockedSet.has(c.code)));
    const visited = shuffle(candidates.filter((c) => unlockedSet.has(c.code)));
    const mixed = [];
    let u = 0;
    let v = 0;
    while (u < unvisited.length || v < visited.length) {
      if (u < unvisited.length) mixed.push(unvisited[u++]);
      if (u < unvisited.length && Math.random() < 0.45) mixed.push(unvisited[u++]);
      if (v < visited.length) mixed.push(visited[v++]);
    }
    return mixed;
  }

  nextQuestion() {
    if (!this.session || this.session.finished) return null;

    const s = this.session;
    if (!s.modeDef.isEndless && s.index >= s.modeDef.questionCount) {
      s.finished = true;
      s.cleared = s.score === s.modeDef.questionCount || s.mode === "study";
      return null;
    }

    let target = s.pool.find((c) => !s.usedCodes.has(c.code));
    if (!target) {
      s.usedCodes.clear();
      s.pool = shuffle(s.pool.length > 0 ? s.pool : this.countries);
      target = s.pool[0];
    }
    if (!target) return null;

    s.usedCodes.add(target.code);
    const distractor = this._pickDistractor(target, s.difficulty);

    const correctSide = Math.random() < 0.5 ? "left" : "right";
    const leftCountry = correctSide === "left" ? target : distractor;
    const rightCountry = correctSide === "right" ? target : distractor;

    const step = s.index;
    const timePenalty = s.modeDef.isEndless
      ? Math.min(step * 0.14, s.diffDef.timeLimitSec - s.diffDef.minTimeLimitSec)
      : Math.min(step * 0.12, 1.4);
    const timeLimitSec = Math.max(
      s.diffDef.minTimeLimitSec,
      Math.round((s.diffDef.timeLimitSec - timePenalty) * 10) / 10
    );
    const speedMultiplier = Math.min(1.85, s.diffDef.baseSpeed + step * 0.04);

    const isReverse = s.modeDef.optionType === "text";
    const leftOption = isReverse
      ? { type: "text", label: leftCountry.name, code: leftCountry.code, country: leftCountry }
      : {
          type: "flag",
          flagUrl: leftCountry.flagUrl,
          label: leftCountry.name,
          code: leftCountry.code,
          country: leftCountry
        };

    const rightOption = isReverse
      ? { type: "text", label: rightCountry.name, code: rightCountry.code, country: rightCountry }
      : {
          type: "flag",
          flagUrl: rightCountry.flagUrl,
          label: rightCountry.name,
          code: rightCountry.code,
          country: rightCountry
        };

    const question = {
      number: s.index + 1,
      total: s.modeDef.isEndless ? null : s.modeDef.questionCount,
      mode: s.mode,
      isReverse,
      target,
      distractor,
      correctSide,
      leftOption,
      rightOption,
      promptTitle: isReverse ? "この国旗はどっちの国？" : target.name,
      promptSub: isReverse
        ? s.modeDef.showHint
          ? `ヒント：${target.regionLabel}の地域`
          : "国名を2択から選ぼう"
        : s.modeDef.showHint
          ? `ヒント：${target.hint}`
          : `${target.regionLabel} ｜ 正しい国旗へ進め`,
      promptFlagUrl: isReverse ? target.flagUrl : null,
      timeLimitSec,
      speedMultiplier
    };

    s.currentQuestion = question;
    s.index += 1;
    return question;
  }

  _pickDistractor(target, difficulty) {
    const others = this.countries.filter((c) => c.code !== target.code);
    if (others.length === 0) return target;

    if (difficulty === "hard") {
      const similarMatches = target.similar
        .map((code) => this.byCode.get(code))
        .filter((c) => c && c.code !== target.code);
      if (similarMatches.length > 0 && Math.random() < 0.78) {
        return similarMatches[Math.floor(Math.random() * similarMatches.length)];
      }

      const colorOverlap = others.filter((c) => {
        if (!target.colors.length || !c.colors.length) return false;
        const shared = c.colors.filter((col) => target.colors.includes(col));
        return shared.length >= 2;
      });
      if (colorOverlap.length > 0 && Math.random() < 0.75) {
        return colorOverlap[Math.floor(Math.random() * colorOverlap.length)];
      }

      const sameRegion = others.filter((c) => c.region === target.region);
      if (sameRegion.length > 0) {
        return sameRegion[Math.floor(Math.random() * sameRegion.length)];
      }
    }

    if (difficulty === "easy") {
      const easyPool = others.filter(
        (c) => c.region !== target.region && !target.similar.includes(c.code)
      );
      if (easyPool.length > 0) {
        return easyPool[Math.floor(Math.random() * easyPool.length)];
      }
    }

    if (Math.random() < 0.4) {
      const sameRegion = others.filter((c) => c.region === target.region);
      if (sameRegion.length > 0) {
        return sameRegion[Math.floor(Math.random() * sameRegion.length)];
      }
    }
    return others[Math.floor(Math.random() * others.length)];
  }

  submitAnswer(chosenSide, elapsedMs = 0) {
    if (!this.session || !this.session.currentQuestion) return null;

    const s = this.session;
    const q = s.currentQuestion;
    const normalizedSide = chosenSide === "right" ? "right" : "left";
    const isCorrect = normalizedSide === q.correctSide;

    if (isCorrect) {
      s.score += 1;
      s.combo += 1;
      s.maxCombo = Math.max(s.maxCombo, s.combo);
    } else {
      s.combo = 0;
    }

    const record = {
      question: q,
      chosenSide: normalizedSide,
      isCorrect,
      elapsedMs
    };
    s.results.push(record);

    const reachedEnd = !s.modeDef.isEndless && s.index >= s.modeDef.questionCount;
    const failedStop = !isCorrect && s.modeDef.stopOnWrong;

    if (failedStop) {
      s.finished = true;
      s.cleared = false;
    } else if (reachedEnd) {
      s.finished = true;
      s.cleared = s.mode === "study" ? s.score >= Math.ceil(s.modeDef.questionCount * 0.6) : isCorrect;
    }

    const explanation = this._buildExplanation(q, isCorrect);

    return {
      isCorrect,
      chosenSide: normalizedSide,
      correctSide: q.correctSide,
      stampEarned: isCorrect ? s.modeDef.stampType : null,
      score: s.score,
      combo: s.combo,
      finished: s.finished,
      cleared: s.cleared,
      target: q.target,
      distractor: q.distractor,
      explanation
    };
  }

  _buildExplanation(question, isCorrect) {
    const { target, distractor } = question;
    const isSimilar =
      target.similar.includes(distractor.code) || distractor.similar.includes(target.code);

    const comparisonNote = isSimilar
      ? `もう一方の「${distractor.name}」とは国旗のデザインが似ているため注意が必要です。`
      : `もう一方の選択肢は「${distractor.name}」（${distractor.regionLabel}・首都：${distractor.capital}）でした。`;

    return {
      headline: isCorrect ? `正解：${target.name}` : `不正解：正解は「${target.name}」`,
      countryName: target.name,
      nameEn: target.nameEn,
      regionLabel: target.regionLabel,
      capital: target.capital,
      flagUrl: target.flagUrl,
      trivia: target.trivia,
      comparisonNote,
      distractorName: distractor.name,
      distractorFlagUrl: distractor.flagUrl
    };
  }

  getSessionSummary() {
    if (!this.session) return null;
    const s = this.session;
    const total = s.modeDef.isEndless ? s.results.length : s.modeDef.questionCount;

    let souvenirCountry = null;
    if (s.cleared || (s.modeDef.isEndless && s.score >= 10)) {
      const correctTargets = s.results.filter((r) => r.isCorrect).map((r) => r.question.target);
      if (correctTargets.length > 0) {
        souvenirCountry = correctTargets[correctTargets.length - 1];
      }
    }

    return {
      mode: s.mode,
      modeLabel: s.modeDef.label,
      course: s.course,
      courseLabel: s.courseDef.label,
      difficulty: s.difficulty,
      difficultyLabel: s.diffDef.label,
      isEndless: s.modeDef.isEndless,
      score: s.score,
      total,
      maxCombo: s.maxCombo,
      cleared: s.cleared,
      results: s.results,
      souvenirCountry,
      souvenirName: souvenirCountry ? souvenirCountry.souvenir : null
    };
  }
}
