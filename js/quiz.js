/**
 * js/quiz.js
 * トロッコアドベンチャー：ワールドフラッグ197
 * 問題生成・類似国旗ダミー選出・解説データ構築エンジン
 */

export const REGION_LABELS = {
  asia: "アジア",
  europe: "ヨーロッパ",
  africa: "アフリカ",
  north_america: "北アメリカ",
  south_america: "南アメリカ",
  oceania: "オセアニア"
};

export const COURSE_CONFIG = {
  mix: {
    key: "mix",
    label: "世界ミックス",
    region: null,
    questionCount: 10,
    souvenir: "世界一周ゴールデン・トロッコ模型"
  },
  asia: {
    key: "asia",
    label: "アジア大陸",
    region: "asia",
    questionCount: 10,
    souvenir: "黄金のスパイストランク"
  },
  europe: {
    key: "europe",
    label: "ヨーロッパ周遊",
    region: "europe",
    questionCount: 10,
    souvenir: "アンティーク懐中時計"
  },
  africa: {
    key: "africa",
    label: "アフリカ探検",
    region: "africa",
    questionCount: 10,
    souvenir: "サバンナの太陽の木彫り"
  },
  north_america: {
    key: "north_america",
    label: "北アメリカ横断",
    region: "north_america",
    questionCount: 10,
    souvenir: "メープル＆キャニオンバッジ"
  },
  south_america: {
    key: "south_america",
    label: "南アメリカ秘境",
    region: "south_america",
    questionCount: 10,
    souvenir: "アンデス織りのミニマント"
  },
  oceania: {
    key: "oceania",
    label: "オセアニア諸島",
    region: "oceania",
    questionCount: 10,
    souvenir: "南十字星のシェルペンダント"
  },
  revenge: {
    key: "revenge",
    label: "苦手リベンジ",
    region: null,
    questionCount: 10,
    souvenir: "不屈のチャレンジメダル"
  }
};

export const MODE_CONFIG = {
  study: {
    key: "study",
    label: "学習モード",
    stampType: "blue",
    instantGameOver: false,
    showExplanation: true,
    isEndless: false,
    questionFormat: "flag" // 国名を見て国旗2択
  },
  main: {
    key: "main",
    label: "本戦モード",
    stampType: "gold",
    instantGameOver: true,
    showExplanation: false,
    isEndless: false,
    questionFormat: "flag"
  },
  reverse: {
    key: "reverse",
    label: "逆引きモード",
    stampType: "star",
    instantGameOver: true,
    showExplanation: false,
    isEndless: false,
    questionFormat: "name" // 国旗を見て国名2択
  },
  endless: {
    key: "endless",
    label: "エンドレス",
    stampType: "gold",
    instantGameOver: true,
    showExplanation: false,
    isEndless: true,
    questionFormat: "mixed" // 進行に応じて国旗2択・逆引きが混ざる
  }
};

export const DIFFICULTY_CONFIG = {
  easy: {
    key: "easy",
    label: "かんたん",
    timeLimitSec: 12,
    speedMultiplier: 0.88,
    similarRate: 0.15,
    maxTier: 1
  },
  normal: {
    key: "normal",
    label: "ふつう",
    timeLimitSec: 9,
    speedMultiplier: 1.05,
    similarRate: 0.55,
    maxTier: 2
  },
  hard: {
    key: "hard",
    label: "むずかしい",
    timeLimitSec: 6.5,
    speedMultiplier: 1.25,
    similarRate: 0.85,
    maxTier: 3
  }
};

/**
 * 国コードから国旗SVGのパスを解決する
 */
export function getFlagUrl(countryOrCode) {
  if (!countryOrCode) return "";
  if (typeof countryOrCode === "object") {
    if (countryOrCode.flagUrl) return countryOrCode.flagUrl;
    const code = String(countryOrCode.code || "").toLowerCase();
    return code ? `assets/flags/${code}.svg` : "";
  }
  return `assets/flags/${String(countryOrCode).toLowerCase()}.svg`;
}

function shuffle(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * 国データの項目ゆらぎを吸収して正規化
 */
export function normalizeCountry(raw) {
  const code = String(raw.code || raw.iso2 || "").toLowerCase();
  const region = raw.region || "asia";
  return {
    ...raw,
    code,
    name: raw.name || raw.nameJa || code.toUpperCase(),
    kana: raw.kana || raw.reading || "",
    nameEn: raw.nameEn || raw.en || "",
    capital: raw.capital || "—",
    region,
    regionLabel: REGION_LABELS[region] || region,
    difficulty: Number(raw.difficulty || raw.tier || 2),
    similar: Array.isArray(raw.similar) ? raw.similar.map((s) => String(s).toLowerCase()) : [],
    colors: Array.isArray(raw.colors) ? raw.colors : [],
    trivia: raw.trivia || raw.description || raw.fact || `${raw.name || ""}の国旗です。`,
    souvenir: raw.souvenir || `${raw.name || ""}の記念バッジ`,
    flagUrl: getFlagUrl(raw)
  };
}

export class QuizEngine {
  /**
   * @param {Array<Object>} rawCountries 197カ国データ配列
   */
  constructor(rawCountries = []) {
    this.countries = rawCountries.map(normalizeCountry);
    this.byCode = new Map(this.countries.map((c) => [c.code, c]));
    this.usedCodes = new Set();
  }

  getAllCountries() {
    return this.countries;
  }

  getCountry(code) {
    return this.byCode.get(String(code || "").toLowerCase()) || null;
  }

  resetSession() {
    this.usedCodes.clear();
  }

  /**
   * コース・難易度・苦手履歴から出題候補プールを抽出
   */
  buildPool({ courseKey = "mix", difficultyKey = "normal", passportMap = {} } = {}) {
    const course = COURSE_CONFIG[courseKey] || COURSE_CONFIG.mix;
    const diff = DIFFICULTY_CONFIG[difficultyKey] || DIFFICULTY_CONFIG.normal;

    // 苦手リベンジコース：誤答履歴がある国を優先
    if (course.key === "revenge") {
      const weak = this.countries
        .filter((c) => {
          const rec = passportMap[c.code];
          return rec && (rec.wrongCount > 0 || (rec.attempts > 0 && !rec.gold && !rec.blue));
        })
        .sort((a, b) => {
          const wa = passportMap[a.code]?.wrongCount || 0;
          const wb = passportMap[b.code]?.wrongCount || 0;
          return wb - wa;
        });

      if (weak.length >= 4) return weak;
      // 苦手が少ない場合は未制覇の国で補完
      const unseen = this.countries.filter((c) => {
        const rec = passportMap[c.code];
        return !rec || (!rec.blue && !rec.gold && !rec.star);
      });
      return [...weak, ...shuffle(unseen)].slice(0, Math.max(15, weak.length));
    }

    let pool = course.region
      ? this.countries.filter((c) => c.region === course.region)
      : [...this.countries];

    // かんたん・ふつうでは難易度帯を優先（件数が足りない地域は全件フォールバック）
    const tiered = pool.filter((c) => c.difficulty <= diff.maxTier);
    if (tiered.length >= course.questionCount) {
      pool = tiered;
    }

    return pool;
  }

  /**
   * 1問分の2択問題オブジェクトを生成
   */
  generateQuestion({
    courseKey = "mix",
    modeKey = "main",
    difficultyKey = "normal",
    questionIndex = 0,
    passportMap = {}
  } = {}) {
    const mode = MODE_CONFIG[modeKey] || MODE_CONFIG.main;
    const diff = DIFFICULTY_CONFIG[difficultyKey] || DIFFICULTY_CONFIG.normal;
    const pool = this.buildPool({ courseKey, difficultyKey, passportMap });

    if (pool.length < 2) {
      throw new Error("出題可能な国データが不足しています。");
    }

    // まだ出していない国を優先
    let candidates = pool.filter((c) => !this.usedCodes.has(c.code));
    if (candidates.length === 0) {
      this.usedCodes.clear();
      candidates = [...pool];
    }

    // 学習・リベンジでは未制覇や誤答ありを少し優先
    const target = this._pickTargetCountry(candidates, { modeKey, courseKey, passportMap });
    this.usedCodes.add(target.code);

    // ダミー選択肢（紛らわしい国旗を難易度に応じて選出）
    const distractor = this._pickDistractor(target, diff);

    // 出題形式を決定（国旗2択 or 逆引き国名2択）
    let format = mode.questionFormat;
    if (format === "mixed") {
      format = questionIndex >= 4 && questionIndex % 3 === 2 ? "name" : "flag";
    }

    const correctSide = Math.random() < 0.5 ? "left" : "right";
    const leftCountry = correctSide === "left" ? target : distractor;
    const rightCountry = correctSide === "right" ? target : distractor;

    const toBoardOption = (country) =>
      format === "flag"
        ? {
            type: "flag",
            code: country.code,
            flagUrl: country.flagUrl,
            label: country.name
          }
        : {
            type: "text",
            code: country.code,
            flagUrl: country.flagUrl,
            label: country.name
          };

    // エンドレスは進行に応じて制限時間を段階的に短縮（最短4.8秒）
    const timeLimitSec = mode.isEndless
      ? Math.max(4.8, diff.timeLimitSec - Math.floor(questionIndex / 5) * 0.45)
      : diff.timeLimitSec;

    const speedMultiplier = mode.isEndless
      ? Math.min(1.55, diff.speedMultiplier + questionIndex * 0.025)
      : diff.speedMultiplier;

    return {
      id: `${target.code}_${questionIndex}_${Date.now()}`,
      index: questionIndex,
      format, // "flag" | "name"
      correctSide,
      target,
      distractor,
      prompt: this._buildPrompt(target, format, difficultyKey),
      leftOption: toBoardOption(leftCountry),
      rightOption: toBoardOption(rightCountry),
      timeLimitSec,
      speedMultiplier,
      explanation: this._buildExplanation(target, distractor)
    };
  }

  _pickTargetCountry(candidates, { modeKey, courseKey, passportMap }) {
    if (courseKey === "revenge") {
      // すでに誤答順ソート済みなので上位からランダム抽出
      const topSlice = candidates.slice(0, Math.min(5, candidates.length));
      return topSlice[Math.floor(Math.random() * topSlice.length)];
    }

    if (modeKey === "study") {
      const unlearned = candidates.filter((c) => !passportMap[c.code]?.blue);
      if (unlearned.length > 0 && Math.random() < 0.75) {
        return unlearned[Math.floor(Math.random() * unlearned.length)];
      }
    }

    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  _pickDistractor(target, diff) {
    const others = this.countries.filter((c) => c.code !== target.code);

    // 1. 類似国旗リスト（similar）からの優先選出
    if (target.similar.length > 0 && Math.random() < diff.similarRate) {
      const similarCountries = target.similar
        .map((code) => this.byCode.get(code))
        .filter((c) => c && c.code !== target.code);
      if (similarCountries.length > 0) {
        return similarCountries[Math.floor(Math.random() * similarCountries.length)];
      }
    }

    // 2. 色の一致数や同地域で紛らわしい候補をスコアリング
    if (Math.random() < diff.similarRate) {
      const scored = others
        .map((c) => {
          let score = 0;
          if (c.region === target.region) score += 2;
          if (target.colors.length > 0 && c.colors.length > 0) {
            const common = c.colors.filter((col) => target.colors.includes(col)).length;
            score += common * 2;
          }
          if (Math.abs(c.difficulty - target.difficulty) <= 1) score += 1;
          return { country: c, score };
        })
        .filter((item) => item.score >= 3)
        .sort((a, b) => b.score - a.score);

      if (scored.length > 0) {
        const top = scored.slice(0, Math.min(8, scored.length));
        return top[Math.floor(Math.random() * top.length)].country;
      }
    }

    // 3. かんたんモードでは別地域の視覚的に区別しやすい国を優先
    if (diff.key === "easy") {
      const distinct = others.filter((c) => c.region !== target.region && c.difficulty <= 2);
      if (distinct.length > 0) {
        return distinct[Math.floor(Math.random() * distinct.length)];
      }
    }

    return others[Math.floor(Math.random() * others.length)];
  }

  _buildPrompt(target, format, difficultyKey) {
    if (format === "name") {
      return {
        eyebrow: "逆引きクイズ：この国旗はどこの国？",
        title: "国旗を見て正しい国名へ進め！",
        sub: difficultyKey === "easy" ? `ヒント：${target.regionLabel}のくに` : `首都：${target.capital}`,
        flagUrl: target.flagUrl
      };
    }

    return {
      eyebrow: `${target.regionLabel}のくに`,
      title: target.name,
      sub:
        difficultyKey === "easy"
          ? `${target.kana ? `${target.kana} ／ ` : ""}首都：${target.capital}`
          : `首都：${target.capital}`,
      flagUrl: null
    };
  }

  _buildExplanation(target, distractor) {
    const isSimilar = target.similar.includes(distractor.code);
    const compareNote = isSimilar
      ? `「${distractor.name}」と国旗がとても似ています。色や紋章の位置に注目して覚えよう！`
      : `もう一方の選択肢は「${distractor.name}（${distractor.regionLabel}）」の国旗でした。`;

    return {
      target,
      distractor,
      headline: `${target.name}（${target.regionLabel}）`,
      capital: target.capital,
      trivia: target.trivia,
      compareNote
    };
  }
}
