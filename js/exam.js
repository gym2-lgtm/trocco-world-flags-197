/* ==========================================================================
   js/exam.js
   トロッコアドベンチャー：ワールドフラッグ197
   地理マスター検定エンジン（5級〜五段 全10段階）
   ========================================================================== */

(function (global) {
  "use strict";

  const RANKS = [
    {
      index: 0,
      id: "kyu5",
      name: "5級",
      rubyName: "5きゅう",
      title: "世界の国旗・入門",
      passScore: 8,
      totalQuestions: 10,
      tier: "kyu",
      descAll: "アジアや せかいの ゆうめいな くにの こっき・ちいきを まなぶ テスト",
      descHard: "アジアや 世界の 有名な国の 国旗・地域を 試す入門検定",
      descNone: "アジアおよび世界の主要国の国旗・地域を問う入門検定"
    },
    {
      index: 1,
      id: "kyu4",
      name: "4級",
      rubyName: "4きゅう",
      title: "世界の国旗と首都・基礎",
      passScore: 8,
      totalQuestions: 10,
      tier: "kyu",
      descAll: "せかいの おもな くにの こっきと しゅと（ちゅうしんの まち）の テスト",
      descHard: "世界の おもな国の 国旗と 首都（中心のまち）の 基礎検定",
      descNone: "世界の主要国の国旗と首都の基礎知識を問う検定"
    },
    {
      index: 2,
      id: "kyu3",
      name: "3級",
      rubyName: "3きゅう",
      title: "世界の地域と広さ・気候",
      passScore: 8,
      totalQuestions: 10,
      tier: "kyu",
      descAll: "ちいき・にほんとの おおきさ・てんきの とくちょうが わかる テスト",
      descHard: "地域・日本との広さ比べ・気候の特徴を 問う検定",
      descNone: "世界各地域の位置・国土面積の比較・気候区分を問う検定"
    },
    {
      index: 3,
      id: "kyu2",
      name: "2級",
      rubyName: "2きゅう",
      title: "世界の産業と国旗の由来",
      passScore: 8,
      totalQuestions: 10,
      tier: "kyu",
      descAll: "とれるもの・さんぎょうや、こっきの デザインに こめられた いみの テスト",
      descHard: "特産品・産業や、国旗のデザインに こめられた 意味の検定",
      descNone: "各国の主要産業・輸出品および国旗デザインの由来を問う検定"
    },
    {
      index: 4,
      id: "kyu1",
      name: "1級",
      rubyName: "1きゅう",
      title: "全197カ国 総合地理マスター",
      passScore: 8,
      totalQuestions: 10,
      tier: "kyu",
      descAll: "ぜんぶの 197カ国から しゅと・ちいき・とくさん・てんきが 出る テスト",
      descHard: "全197カ国から 首都・地域・特産品・気候が 出題される総合検定",
      descNone: "全197カ国を対象に首都・地域・産業・気候を総合的に問う上級検定"
    },
    {
      index: 5,
      id: "dan1",
      name: "初段",
      rubyName: "しょだん",
      title: "地形の達人・内陸国と島国",
      passScore: 8,
      totalQuestions: 10,
      tier: "dan",
      descAll: "うみの ない「ないりくこく」や「しまぐに」など ちけいを みぬく 段位しけん",
      descHard: "海のない「内陸国」や「島国」など 地形の特徴を 見抜く段位試験",
      descNone: "内陸国・島国・群島国家など世界の地形的特徴を見極める段位試験"
    },
    {
      index: 6,
      id: "dan2",
      name: "二段",
      rubyName: "にだん",
      title: "地球儀の眼・緯度と気候帯",
      passScore: 8,
      totalQuestions: 10,
      tier: "dan",
      descAll: "せきどう・みなみはんきゅう・きたの くになど ちきゅうの ばしょを 当てる 段位しけん",
      descHard: "赤道直下・南半球・高緯度地域など 地球上の位置を 問う段位試験",
      descNone: "赤道通過国・南半球・高緯度地域とケッペン気候区分を問う段位試験"
    },
    {
      index: 7,
      id: "dan3",
      name: "三段",
      rubyName: "さんだん",
      title: "ミニ国家と世界の地理豆知識",
      passScore: 8,
      totalQuestions: 10,
      tier: "dan",
      descAll: "せかいの ちいさな ミニこっかや、そのくに ならではの まめちしき 段位しけん",
      descHard: "世界の小さな ミニ国家や、その国ならではの 地理豆知識の段位試験",
      descNone: "世界のミニ国家および各国の地理的・文化的トリビアを問う段位試験"
    },
    {
      index: 8,
      id: "dan4",
      name: "四段",
      rubyName: "よんだん",
      title: "激似国旗ペア 完全識別試験",
      passScore: 8,
      totalQuestions: 10,
      tier: "dan",
      descAll: "そっくりな 4まいの こっきの なかから ただしい 1まいを えらぶ ちょうむず 段位しけん",
      descHard: "よく似た 4枚の国旗の中から 正しい1枚を 見分ける超難関試験",
      descNone: "酷似する国旗ペア・類似配色旗の中から正確な1枚を識別する高難度試験"
    },
    {
      index: 9,
      id: "dan5",
      name: "五段",
      rubyName: "ごだん",
      title: "ワールドフラッグ197 究極グランドマスター",
      passScore: 9,
      totalQuestions: 10,
      tier: "dan",
      descAll: "10もん中 9もん せいかいで ごうかく！ ぜんはんいから 出る さいこうほう しけん",
      descHard: "10問中 9問正解で合格！ 全範囲から出題される 最高峰の段位試験",
      descNone: "10問中9問以上正解で合格となる、全197カ国・全分野網羅の最高峰試験"
    }
  ];

  const LANDLOCKED_CODES = new Set([
    "mn", "la", "np", "bt", "kz", "uz", "kg", "tj", "tm", "am", "az", "af",
    "ch", "at", "lu", "cz", "sk", "hu", "by", "md", "rs", "mk", "xk", "sm",
    "va", "li", "ad", "bo", "py", "et", "ss", "ug", "rw", "bi", "ls", "sz",
    "zw", "zm", "mw", "cf", "td", "ml", "bf", "ne"
  ]);

  const ISLAND_CODES = new Set([
    "jp", "id", "ph", "sg", "bn", "tl", "lk", "mv", "bh", "cy",
    "gb", "ie", "is", "mt",
    "cu", "jm", "ht", "do", "bs", "tt", "bb", "lc", "vc", "gd", "ag", "dm", "kn",
    "nz", "pg", "fj", "sb", "vu", "ws", "to", "fm", "pw", "mh", "ki", "tv", "nr", "ck", "nu",
    "mg", "mu", "sc", "km", "st", "cv"
  ]);

  const EQUATOR_CODES = new Set([
    "ec", "co", "br", "st", "ga", "cg", "cd", "ug", "ke", "so", "mv", "id", "ki",
    "sg", "my", "bn", "pw", "nr", "sc", "gq", "cm", "cf", "ss", "rw", "bi", "tz",
    "sl", "lr", "ci", "gh", "tg", "bj", "ng"
  ]);

  const MICROSTATE_CODES = new Set([
    "va", "mc", "nr", "tv", "sm", "li", "mh", "kn", "mv", "mt", "gd", "vc",
    "bb", "ag", "sc", "pw", "ad", "lc", "fm", "sg", "to", "dm", "bh", "ki",
    "st", "km", "mu", "lu"
  ]);

  const JAPAN_AREA_KM2 = 377975;

  const CLIMATE_GROUPS = {
    rainforest: {
      codes: ["Af"],
      all: "1ねんじゅう あつくて、まいにちのように つよい雨が ふる",
      hard: "1年じゅう 暑くて、毎日のように 強い雨が ふる",
      none: "一年中蒸し暑く、毎日のように激しい雨が降る（熱帯雨林気候）"
    },
    monsoon: {
      codes: ["Am"],
      all: "1ねんじゅう あつくて、きせつの風で すごい大雨が ふる",
      hard: "1年じゅう 暑くて、季節の風で すごい大雨が ふる",
      none: "一年中暑く、季節風の影響で雨季に大雨が降る（熱帯モンスーン気候）"
    },
    savanna: {
      codes: ["Aw"],
      all: "1ねんじゅう あつく、雨がたくさんふる季節と かわく季節が ある",
      hard: "1年じゅう 暑く、雨が多い季節と かわく季節が はっきり分かれる",
      none: "一年中高温で、雨季と乾季がはっきり分かれる（サバナ気候）"
    },
    desert: {
      codes: ["BWh", "BWk"],
      all: "ほとんど 雨が ふらず、ひろい さばくが ある",
      hard: "ほとんど 雨が ふらず、広い 砂漠（さばく）が ある",
      none: "年間を通じて雨がほとんど降らず、砂漠が広がる（砂漠気候）"
    },
    steppe: {
      codes: ["BSh", "BSk"],
      all: "雨が すくなく、みじかい草が はえる そうげんが ひろがる",
      hard: "雨が 少なく、短い草が はえる 草原（ステップ）が 広がる",
      none: "雨が少ない半乾燥地帯で、短い草の草原が広がる（ステップ気候）"
    },
    humid_subtropical: {
      codes: ["Cfa"],
      all: "にほんと おなじように 四季があり、夏は むしあつい",
      hard: "日本と 同じように 四季があり、夏は むし暑い",
      none: "日本と同じように四季がはっきりし、夏は高温多湿になる（温暖湿潤気候）"
    },
    oceanic: {
      codes: ["Cfb", "Cfc"],
      all: "夏は すずしく、冬も さむすぎない おだやかな てんき",
      hard: "夏は すずしく、冬も あまり寒くなりすぎない おだやかな気候",
      none: "夏は涼しく冬も極端に冷え込まない、一年中穏やかな気候（西岸海洋性気候）"
    },
    mediterranean: {
      codes: ["Csa", "Csb"],
      all: "夏は カラッと はれて かわき、冬に 雨が ふる",
      hard: "夏は カラッと 晴れてかわき、冬に 雨がふる",
      none: "夏は晴れて乾燥し、冬は温暖で雨が降る（地中海性気候）"
    },
    highland_cw: {
      codes: ["Cwa", "Cwb"],
      all: "夏に 雨が 多くて、冬は はれて かわく てんき",
      hard: "夏に 雨が多く、冬は 晴れて かわく気候",
      none: "夏に雨が多く、冬は晴れて乾燥する温帯の気候（温暖冬季少雨気候）"
    },
    subarctic: {
      codes: ["Dfa", "Dfb", "Dfc", "Dsa", "Dsb", "Dwa"],
      all: "冬が とても さむく、雪や こおりが おおい 季節が ある",
      hard: "冬が とても寒く、雪や 氷に おおわれる季節が ある",
      none: "冬は氷点下の厳しい寒さとなり、雪や針葉樹林が広がる（亜寒帯気候）"
    },
    polar: {
      codes: ["ET", "EF"],
      all: "1ねんじゅう とても さむく、こおりや 雪の せかいが ひろがる",
      hard: "1年じゅう とても寒く、氷や コケの 世界が 広がる",
      none: "一年中きわめて寒く、ツンドラや氷雪に閉ざされている（寒帯）"
    }
  };

  const AREA_BUCKETS = [
    {
      id: "giant",
      minRatio: 10,
      maxRatio: Infinity,
      all: "にほんの 10ばい いじょう（ちょう おおきい！）",
      hard: "日本の 10倍いじょう（ちょう大きい！）",
      none: "日本の10倍以上（世界最大クラスの広さ）"
    },
    {
      id: "large",
      minRatio: 2,
      maxRatio: 10,
      all: "にほんの 2ばい〜9ばい くらいの おおきさ",
      hard: "日本の 2〜9倍 くらいの 広さ",
      none: "日本の約2倍〜9倍の広さ"
    },
    {
      id: "similar",
      minRatio: 0.6,
      maxRatio: 2,
      all: "にほんと だいたい おなじくらいの おおきさ",
      hard: "日本と だいたい 同じくらいの 広さ",
      none: "日本とほぼ同じくらいの広さ"
    },
    {
      id: "medium_small",
      minRatio: 0.15,
      maxRatio: 0.6,
      all: "にほんの はんぶん〜6ぶんの1 くらいの おおきさ",
      hard: "日本の 半分〜6分の1 くらいの 広さ",
      none: "日本の約2分の1〜6分の1の広さ"
    },
    {
      id: "small",
      minRatio: 0.01,
      maxRatio: 0.15,
      all: "にほんより ずっと ちいさい（けん と おなじくらい）",
      hard: "日本より ずっと小さい（都道府県くらい）",
      none: "日本の10分の1以下（都道府県ほどの広さ）"
    },
    {
      id: "micro",
      minRatio: 0,
      maxRatio: 0.01,
      all: "とても ちいさな 国（とうきょうや まち くらい）",
      hard: "とても小さな ミニ国家（東京や市くらい）",
      none: "東京都以下〜町ほどの極小サイズ（ミニ国家）"
    }
  ];

  const REGION_LABELS_ALL = {
    "アジア": "アジア",
    "中東": "ちゅうとう（中東）",
    "ヨーロッパ": "ヨーロッパ",
    "北中米": "きた・ちゅうべい（北中米）",
    "南米": "なんべい（南米）",
    "オセアニア": "オセアニア",
    "アフリカ": "アフリカ"
  };

  function getRubyMode() {
    const mode = document.body ? document.body.getAttribute("data-ruby-mode") : "hard";
    if (mode === "all" || mode === "none") return mode;
    return "hard";
  }

  function pickText(allText, hardText, noneText) {
    const mode = getRubyMode();
    if (mode === "all") return allText;
    if (mode === "none") return noneText;
    return hardText;
  }

  function stripEmoji(text) {
    if (!text) return "";
    return String(text)
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{200D}]/gu, "")
      .replace(/\s{2,}/g, " ")
      .trim();
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function shuffleArray(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function formatCountryName(country) {
    if (!country) return "";
    if (getRubyMode() === "all" && country.kana && country.kana !== country.name) {
      return country.name + "（" + country.kana + "）";
    }
    return country.name;
  }

  function formatRegion(region) {
    if (getRubyMode() === "all" && REGION_LABELS_ALL[region]) {
      return REGION_LABELS_ALL[region];
    }
    return region;
  }

  function normalizeExamRecord(rawExam) {
    const src = rawExam && typeof rawExam === "object" ? rawExam : {};
    const highestRankIndex =
      typeof src.highestRankIndex === "number" ? src.highestRankIndex : -1;
    return {
      highestRankIndex: highestRankIndex,
      passedRanks: Object.assign({}, src.passedRanks || {}),
      bestScores: Object.assign({}, src.bestScores || {})
    };
  }

  function getMemberRankInfo(member) {
    const exam = normalizeExamRecord(member && member.exam);
    const idx = exam.highestRankIndex;
    if (idx < 0 || idx >= RANKS.length) {
      return {
        hasRank: false,
        index: -1,
        name: "未受検",
        shortLabel: "検定未受検",
        tier: "none",
        nextRank: RANKS[0],
        exam: exam
      };
    }
    const rankObj = RANKS[idx];
    const nextObj = idx + 1 < RANKS.length ? RANKS[idx + 1] : null;
    return {
      hasRank: true,
      index: idx,
      name: rankObj.name,
      shortLabel: rankObj.name,
      title: rankObj.title,
      tier: rankObj.tier,
      nextRank: nextObj,
      exam: exam
    };
  }

  function findClimateGroupKey(koppenCode) {
    const code = String(koppenCode || "Cfa").trim();
    const keys = Object.keys(CLIMATE_GROUPS);
    for (let i = 0; i < keys.length; i++) {
      if (CLIMATE_GROUPS[keys[i]].codes.indexOf(code) !== -1) return keys[i];
    }
    const major = code.charAt(0).toUpperCase();
    if (major === "A") return "rainforest";
    if (major === "B") return "desert";
    if (major === "D") return "subarctic";
    if (major === "E") return "polar";
    return "humid_subtropical";
  }

  function findAreaBucket(code) {
    if (!global.TroccoReport || !global.TroccoReport.COUNTRY_AREA_KM2) return null;
    const area = global.TroccoReport.COUNTRY_AREA_KM2[code];
    if (!area || code === "jp") return null;
    const ratio = area / JAPAN_AREA_KM2;
    for (let i = 0; i < AREA_BUCKETS.length; i++) {
      const b = AREA_BUCKETS[i];
      if (ratio >= b.minRatio && ratio < b.maxRatio) return b;
    }
    return null;
  }

  function pickDistractorCountries(target, pool, count, preferSimilar) {
    const result = [];
    const used = new Set([target.code]);

    if (preferSimilar && Array.isArray(target.similar)) {
      shuffleArray(target.similar).forEach(function (simCode) {
        if (result.length >= count) return;
        const found = pool.find(function (c) { return c.code === simCode; });
        if (found && !used.has(found.code)) {
          used.add(found.code);
          result.push(found);
        }
      });
    }

    const sameRegion = shuffleArray(pool.filter(function (c) { return c.region === target.region; }));
    const others = shuffleArray(pool);

    sameRegion.concat(others).forEach(function (c) {
      if (result.length >= count) return;
      if (!used.has(c.code)) {
        used.add(c.code);
        result.push(c);
      }
    });

    return result;
  }

  function makeQuestion(type, target, allCountries) {
    const cName = formatCountryName(target);
    const mode = getRubyMode();

    if (type === "flag_to_name") {
      const dummies = pickDistractorCountries(target, allCountries, 3, true);
      if (dummies.length < 3) return null;
      return {
        type: type,
        badge: pickText("こっき もんだい", "国旗問題", "国旗識別"),
        country: target,
        showFlag: true,
        optionMode: "text",
        prompt: pickText(
          "この こっきの くには どれかな？",
          "この国旗の 国名は どれかな？",
          "この国旗の国名として正しいものはどれ？"
        ),
        options: shuffleArray(
          [{ text: cName, isCorrect: true }].concat(
            dummies.map(function (d) { return { text: formatCountryName(d), isCorrect: false }; })
          )
        ),
        explanation: stripEmoji(target.flagTip) || (cName + "の国旗です。")
      };
    }

    if (type === "name_to_flag") {
      const dummies = pickDistractorCountries(target, allCountries, 3, true);
      if (dummies.length < 3) return null;
      return {
        type: type,
        badge: pickText("こっき みわけ", "国旗見分け", "国旗選択"),
        country: target,
        showFlag: false,
        optionMode: "flag",
        prompt: pickText(
          "「" + cName + "」 の こっきは どれかな？",
          "「" + cName + "」の国旗は どれかな？",
          "「" + target.name + "」の国旗として正しいものはどれ？"
        ),
        options: shuffleArray(
          [{ text: cName, flagUrl: target.flagUrl, isCorrect: true }].concat(
            dummies.map(function (d) {
              return { text: formatCountryName(d), flagUrl: d.flagUrl, isCorrect: false };
            })
          )
        ),
        explanation: stripEmoji(target.flagTip) || (cName + "の国旗の特徴です。")
      };
    }

    if (type === "capital" && target.capital) {
      const usedCaps = new Set([target.capital]);
      const dummies = [];
      pickDistractorCountries(target, allCountries, 12, false).forEach(function (c) {
        if (dummies.length >= 3) return;
        if (c.capital && !usedCaps.has(c.capital)) {
          usedCaps.add(c.capital);
          dummies.push(c.capital);
        }
      });
      if (dummies.length < 3) return null;
      return {
        type: type,
        badge: pickText("しゅと もんだい", "首都問題", "首都"),
        country: target,
        showFlag: true,
        optionMode: "text",
        prompt: pickText(
          cName + " の しゅと（ちゅうしんの まち）は どこかな？",
          cName + "の 首都（中心のまち）は どこかな？",
          target.name + "の首都はどこ？"
        ),
        options: shuffleArray(
          [{ text: target.capital, isCorrect: true }].concat(
            dummies.map(function (cap) { return { text: cap, isCorrect: false }; })
          )
        ),
        explanation: pickText(
          cName + " の しゅとは 「" + target.capital + "」 だよ！",
          cName + "の 首都は「" + target.capital + "」です。",
          target.name + "の首都は「" + target.capital + "」です。"
        )
      };
    }

    if (type === "region") {
      const allRegions = ["アジア", "中東", "ヨーロッパ", "北中米", "南米", "オセアニア", "アフリカ"];
      const dummyRegs = shuffleArray(allRegions.filter(function (r) { return r !== target.region; })).slice(0, 3);
      return {
        type: type,
        badge: pickText("ちいき もんだい", "地域問題", "所属地域"),
        country: target,
        showFlag: true,
        optionMode: "text",
        prompt: pickText(
          cName + " は せかいの どの ちいきに あるかな？",
          cName + "は 世界の どの地域に あるかな？",
          target.name + "は世界のどの地域に位置する？"
        ),
        options: shuffleArray(
          [{ text: formatRegion(target.region), isCorrect: true }].concat(
            dummyRegs.map(function (r) { return { text: formatRegion(r), isCorrect: false }; })
          )
        ),
        explanation: pickText(
          cName + " は 「" + formatRegion(target.region) + "」 に あるよ！",
          cName + "は「" + target.region + "」に位置する国です。",
          target.name + "は「" + target.region + "」地域にある国です。"
        )
      };
    }

    if (type === "product" && target.product) {
      const cleanProd = stripEmoji(target.product);
      const usedProds = new Set([cleanProd]);
      const dummyProds = [];
      shuffleArray(allCountries).forEach(function (c) {
        if (dummyProds.length >= 3) return;
        const p = stripEmoji(c.product);
        if (p && !usedProds.has(p)) {
          usedProds.add(p);
          dummyProds.push(p);
        }
      });
      if (dummyProds.length < 3) return null;
      return {
        type: type,
        badge: pickText("さんぎょう・とくさん", "産業・特産品", "産業・輸出品"),
        country: target,
        showFlag: true,
        optionMode: "text",
        prompt: pickText(
          cName + " で ゆうめいな とれるもの・さんぎょうは どれかな？",
          cName + "の 主な産業・特産品として 正しいのは どれかな？",
          target.name + "の主な産業・輸出品として正しいものはどれ？"
        ),
        options: shuffleArray(
          [{ text: cleanProd, isCorrect: true }].concat(
            dummyProds.map(function (p) { return { text: p, isCorrect: false }; })
          )
        ),
        explanation: pickText(
          cName + " では 「" + cleanProd + "」 が さかん だよ！",
          cName + "の 主な産業・特産品は「" + cleanProd + "」です。",
          target.name + "の主な産業・輸出品は「" + cleanProd + "」です。"
        )
      };
    }

    if (type === "climate") {
      const cKey = findClimateGroupKey(target.koppen);
      const group = CLIMATE_GROUPS[cKey];
      const otherKeys = shuffleArray(Object.keys(CLIMATE_GROUPS).filter(function (k) { return k !== cKey; })).slice(0, 3);
      return {
        type: type,
        badge: pickText("てんき・きこう", "天気・気候", "気候区分"),
        country: target,
        showFlag: true,
        optionMode: "text",
        prompt: pickText(
          cName + " の てんき・きせつの とくちょうは どれかな？",
          cName + "の 気候の特徴として 正しいのは どれかな？",
          target.name + "の気候の特徴として最も適切なものはどれ？"
        ),
        options: shuffleArray(
          [{ text: group[mode], isCorrect: true }].concat(
            otherKeys.map(function (k) { return { text: CLIMATE_GROUPS[k][mode], isCorrect: false }; })
          )
        ),
        explanation: pickText(
          cName + " は 「" + group[mode] + "」 くに だよ！",
          cName + "の気候は「" + stripEmoji(target.climate) + "」で、" + group[mode] + "。",
          target.name + "の気候は" + stripEmoji(target.climate) + "（" + target.koppen + "）です。"
        )
      };
    }

    if (type === "area") {
      const bucket = findAreaBucket(target.code);
      if (!bucket) return null;
      const dummies = shuffleArray(AREA_BUCKETS.filter(function (b) { return b.id !== bucket.id; })).slice(0, 3);
      return {
        type: type,
        badge: pickText("ひろさ くらべ", "広さくらべ", "国土面積"),
        country: target,
        showFlag: true,
        optionMode: "text",
        prompt: pickText(
          cName + " の ひろさは、にほんと くらべると どれくらいかな？",
          cName + "の 広さは、日本と くらべると どれくらいかな？",
          target.name + "の国土面積は、日本と比べてどのくらい？"
        ),
        options: shuffleArray(
          [{ text: bucket[mode], isCorrect: true }].concat(
            dummies.map(function (b) { return { text: b[mode], isCorrect: false }; })
          )
        ),
        explanation: pickText(
          cName + " の ひろさは 「" + bucket[mode] + "」 だよ！",
          cName + "の国土の広さは「" + bucket[mode] + "」です。",
          target.name + "の国土の広さは「" + bucket[mode] + "」です。"
        )
      };
    }

    if (type === "flag_tip" && target.flagTip) {
      const dummies = pickDistractorCountries(target, allCountries, 3, true);
      if (dummies.length < 3) return null;
      const tipText = stripEmoji(target.flagTip);
      return {
        type: type,
        badge: pickText("こっきの ひみつ", "国旗の由来", "国旗デザイン"),
        country: target,
        showFlag: false,
        optionMode: "text",
        prompt: pickText(
          "つぎの せつめいに あてはまる こっきの くには どこ？\n「" + tipText + "」",
          "次の説明にあてはまる 国旗の国は どこ？\n「" + tipText + "」",
          "次の説明に該当する国旗の国はどれ？\n「" + tipText + "」"
        ),
        options: shuffleArray(
          [{ text: cName, isCorrect: true }].concat(
            dummies.map(function (d) { return { text: formatCountryName(d), isCorrect: false }; })
          )
        ),
        explanation: pickText(
          "せいかいは 「" + cName + "」 だよ！",
          "正解は「" + cName + "」の国旗です。",
          "正解は「" + target.name + "」の国旗です。"
        )
      };
    }

    if (type === "geo_trait") {
      const lat = Number(target.lat);
      const hasLat = Number.isFinite(lat);
      const traitDefs = [
        {
          id: "landlocked",
          has: LANDLOCKED_CODES.has(target.code),
          all: "まわりが ぜんぶ りく（うみが ない ないりくこく）",
          hard: "海に面していない「内陸国（ないりくこく）」",
          none: "海に面していない内陸国である"
        },
        {
          id: "island",
          has: ISLAND_CODES.has(target.code),
          all: "まわりが うみの しまぐに（しま で できている）",
          hard: "まわりを 海にかこまれた「島国（しまぐに）」",
          none: "海に囲まれた島国・群島国家である"
        },
        {
          id: "equator",
          has: EQUATOR_CODES.has(target.code),
          all: "せきどう（ちきゅうの まんなか）の ちかくに ある",
          hard: "赤道（地球のまんなか）の 近くにある",
          none: "赤道直下・赤道付近に位置する"
        },
        {
          id: "microstate",
          has: MICROSTATE_CODES.has(target.code),
          all: "せかいで とくに ちいさな ミニこっか",
          hard: "世界でも とても小さな「ミニ国家」",
          none: "面積が非常に小さいミニ国家である"
        },
        {
          id: "highNorth",
          has: hasLat && lat >= 55,
          all: "ちきゅうの きたの ほう（ほくい55ど いじょう）に ある",
          hard: "地球の 北のほう（北緯55度いじょう）にある",
          none: "北緯55度以上の高緯度地域にある"
        },
        {
          id: "southern",
          has: hasLat && lat <= -10,
          all: "せきどうより みなみ（みなみはんきゅう）に ある",
          hard: "赤道より 南（南半球）にある",
          none: "赤道より南（南半球）に位置する"
        }
      ];

      const trues = traitDefs.filter(function (t) { return t.has; });
      const falses = traitDefs.filter(function (t) { return !t.has; });
      if (!trues.length || falses.length < 3) return null;

      const pickedTrue = trues[Math.floor(Math.random() * trues.length)];
      const pickedFalse = shuffleArray(falses).slice(0, 3);
      return {
        type: type,
        badge: pickText("ちけい・ばしょ", "地形・位置", "地理的特徴"),
        country: target,
        showFlag: true,
        optionMode: "text",
        prompt: pickText(
          cName + " の ばしょや ちけいの とくちょうは どれかな？",
          cName + "の 場所や地形の特徴として 正しいのは どれかな？",
          target.name + "の位置・地形の特徴として正しいものはどれ？"
        ),
        options: shuffleArray(
          [{ text: pickedTrue[mode], isCorrect: true }].concat(
            pickedFalse.map(function (f) { return { text: f[mode], isCorrect: false }; })
          )
        ),
        explanation:
          stripEmoji(target.trivia) ||
          (cName + "は「" + pickedTrue[mode] + "」という特徴があります。")
      };
    }

    return null;
  }

  function buildExamQuestions(rankIndex) {
    const rank = RANKS[rankIndex] || RANKS[0];
    const allCountries = global.CountryData ? global.CountryData.getAll() : [];
    if (!allCountries.length) return [];

    let pool = allCountries.slice();
    let types = ["flag_to_name", "region"];

    if (rankIndex === 0) {
      pool = allCountries.filter(function (c) { return Number(c.stage) <= 6; });
      types = ["flag_to_name", "region", "flag_to_name"];
    } else if (rankIndex === 1) {
      pool = allCountries.filter(function (c) { return Number(c.stage) <= 10; });
      types = ["flag_to_name", "capital", "region"];
    } else if (rankIndex === 2) {
      types = ["region", "area", "climate", "flag_to_name"];
    } else if (rankIndex === 3) {
      types = ["product", "flag_tip", "capital"];
    } else if (rankIndex === 4) {
      types = ["flag_to_name", "capital", "region", "product", "climate", "area"];
    } else if (rankIndex === 5) {
      const special = allCountries.filter(function (c) {
        return LANDLOCKED_CODES.has(c.code) || ISLAND_CODES.has(c.code);
      });
      if (special.length >= 15) pool = special;
      types = ["geo_trait", "flag_to_name", "capital"];
    } else if (rankIndex === 6) {
      types = ["geo_trait", "climate", "region"];
    } else if (rankIndex === 7) {
      const micro = allCountries.filter(function (c) { return MICROSTATE_CODES.has(c.code); });
      pool = shuffleArray(micro).concat(shuffleArray(allCountries));
      types = ["flag_tip", "geo_trait", "area", "capital"];
    } else if (rankIndex === 8) {
      const sim = allCountries.filter(function (c) {
        return Array.isArray(c.similar) && c.similar.length > 0;
      });
      if (sim.length >= 15) pool = sim;
      types = ["name_to_flag", "flag_to_name"];
    } else if (rankIndex === 9) {
      types = ["name_to_flag", "flag_tip", "geo_trait", "capital", "product", "climate", "area"];
    }

    const candidates = shuffleArray(pool);
    const questions = [];
    const usedCodes = new Set();
    let safety = 0;

    while (questions.length < rank.totalQuestions && safety < 400) {
      const target = candidates[safety % candidates.length];
      safety++;
      if (!target || usedCodes.has(target.code)) continue;

      const qType = types[questions.length % types.length];
      const built =
        makeQuestion(qType, target, allCountries) ||
        makeQuestion("flag_to_name", target, allCountries);

      if (built) {
        usedCodes.add(target.code);
        questions.push(built);
      }
    }

    return questions;
  }

  function renderExamScreen(member, callbacks) {
    const cb = callbacks || {};
    const info = getMemberRankInfo(member);
    const exam = info.exam;

    const headerBadge = document.getElementById("exam-current-rank-badge");
    const headerSub = document.getElementById("exam-current-rank-sub");
    const rankListWrap = document.getElementById("exam-rank-list");
    const stageArea = document.getElementById("exam-stage-area");

    if (!rankListWrap || !stageArea) return;

    function updateHeaderSummary() {
      const latest = getMemberRankInfo(member);
      if (headerBadge) {
        headerBadge.textContent = latest.hasRank
          ? "現在の認定段位：" + latest.name + "（" + latest.title + "）"
          : "現在の認定段位：未受検（まずは5級に挑戦しよう）";
        headerBadge.className =
          "exam-hero-badge " +
          (latest.tier === "dan"
            ? "is-dan"
            : latest.tier === "kyu"
            ? "is-kyu"
            : "is-none");
      }
      if (headerSub) {
        headerSub.textContent = latest.nextRank
          ? "次の目標：「" +
            latest.nextRank.name +
            "（" +
            latest.nextRank.title +
            "）」 ― 10問中 " +
            latest.nextRank.passScore +
            "問以上正解で合格"
          : "最高峰「五段」に認定されています！全段位制覇おめでとうございます。";
      }
    }

    function showRankSelector() {
      updateHeaderSummary();
      rankListWrap.hidden = false;
      stageArea.hidden = true;
      stageArea.innerHTML = "";

      const latest = getMemberRankInfo(member);
      const maxUnlockedIdx = Math.min(RANKS.length - 1, latest.index + 1);

      rankListWrap.innerHTML = RANKS.map(function (r) {
        const isPassed = Boolean(exam.passedRanks[r.id]);
        const isUnlocked = r.index <= maxUnlockedIdx;
        const best = exam.bestScores[r.id];
        const descText = pickText(r.descAll, r.descHard, r.descNone);

        let statusBadge = "";
        if (isPassed) {
          statusBadge = '<span class="exam-status-pill is-passed">合格済</span>';
        } else if (isUnlocked) {
          statusBadge = '<span class="exam-status-pill is-open">挑戦可能</span>';
        } else {
          statusBadge = '<span class="exam-status-pill is-locked">未解放</span>';
        }

        const scoreLabel =
          typeof best === "number"
            ? "最高記録：" + best + " / " + r.totalQuestions + "問"
            : "合格ライン：" + r.passScore + " / " + r.totalQuestions + "問";

        const btnLabel = !isUnlocked
          ? "前の級・段に合格で解放"
          : isPassed
          ? "もういちど受検する"
          : r.name + "を受検する";

        return (
          '<article class="exam-rank-card ' +
          (r.tier === "dan" ? "is-dan-tier " : "") +
          (isPassed ? "is-passed " : "") +
          (!isUnlocked ? "is-locked" : "") +
          '">' +
          '<div class="exam-rank-top">' +
          '<span class="exam-rank-medal ' +
          (r.tier === "dan" ? "is-dan" : "is-kyu") +
          '">' +
          escapeHtml(r.name) +
          "</span>" +
          statusBadge +
          "</div>" +
          '<h3 class="exam-rank-title">' +
          escapeHtml(r.title) +
          "</h3>" +
          '<p class="exam-rank-desc">' +
          escapeHtml(descText) +
          "</p>" +
          '<div class="exam-rank-meta">' +
          escapeHtml(scoreLabel) +
          "</div>" +
          '<button type="button" class="exam-start-btn" data-exam-idx="' +
          r.index +
          '" ' +
          (!isUnlocked ? "disabled" : "") +
          ">" +
          escapeHtml(btnLabel) +
          "</button>" +
          "</article>"
        );
      }).join("");

      rankListWrap.onclick = function (ev) {
        const btn = ev.target.closest("[data-exam-idx]");
        if (!btn || btn.disabled) return;
        const idx = Number(btn.getAttribute("data-exam-idx"));
        if (global.TroccoAudio) {
          global.TroccoAudio.unlock();
          global.TroccoAudio.playClick();
        }
        startExamSession(idx);
      };
    }

    function startExamSession(rankIndex) {
      const rank = RANKS[rankIndex];
      const questions = buildExamQuestions(rankIndex);
      if (!questions.length) {
        if (typeof cb.onNotify === "function") {
          cb.onNotify("検定問題の作成に失敗しました。");
        }
        return;
      }

      let currentIdx = 0;
      let correctCount = 0;

      rankListWrap.hidden = true;
      stageArea.hidden = false;

      function renderQuestion() {
        const q = questions[currentIdx];
        const total = questions.length;
        const need = rank.passScore;

        const flagHtml = q.showFlag
          ? '<div class="exam-flag-wrap"><img class="exam-flag-img" src="' +
            escapeHtml(q.country.flagUrl) +
            '" alt="出題国旗" /></div>'
          : "";

        const optionsHtml =
          q.optionMode === "flag"
            ? '<div class="exam-flag-options">' +
              q.options
                .map(function (opt, i) {
                  return (
                    '<button type="button" class="exam-flag-opt-btn" data-opt-idx="' +
                    i +
                    '">' +
                    '<span class="exam-opt-num">' +
                    (i + 1) +
                    "</span>" +
                    '<img class="exam-opt-flag-img" src="' +
                    escapeHtml(opt.flagUrl) +
                    '" alt="選択肢' +
                    (i + 1) +
                    '" />' +
                    "</button>"
                  );
                })
                .join("") +
              "</div>"
            : '<div class="exam-text-options">' +
              q.options
                .map(function (opt, i) {
                  return (
                    '<button type="button" class="exam-text-opt-btn" data-opt-idx="' +
                    i +
                    '">' +
                    '<span class="exam-opt-num">' +
                    (i + 1) +
                    "</span>" +
                    '<span class="exam-opt-label">' +
                    escapeHtml(opt.text) +
                    "</span>" +
                    "</button>"
                  );
                })
                .join("") +
              "</div>";

        stageArea.innerHTML =
          '<div class="exam-play-card">' +
          '<div class="exam-play-topbar">' +
          '<span class="exam-rank-medal ' +
          (rank.tier === "dan" ? "is-dan" : "is-kyu") +
          '">' +
          escapeHtml(rank.name + "検定") +
          "</span>" +
          '<span class="exam-play-counter">第' +
          (currentIdx + 1) +
          "問 ／ 全" +
          total +
          "問（現在 " +
          correctCount +
          "問正解・合格ライン " +
          need +
          "問）</span>" +
          '<button type="button" id="btn-exam-abort" class="pill-btn">級選択へ戻る</button>' +
          "</div>" +
          '<div class="exam-genre-row"><span class="geo-tag-badge">' +
          escapeHtml(q.badge) +
          "</span></div>" +
          flagHtml +
          '<h3 class="exam-question-text">' +
          escapeHtml(q.prompt).replace(/\n/g, "<br />") +
          "</h3>" +
          optionsHtml +
          '<div id="exam-feedback-slot"></div>' +
          "</div>";

        const abortBtn = document.getElementById("btn-exam-abort");
        if (abortBtn) {
          abortBtn.onclick = function () {
            showRankSelector();
          };
        }

        const optBtns = stageArea.querySelectorAll("[data-opt-idx]");
        const feedbackSlot = document.getElementById("exam-feedback-slot");
        let answered = false;

        optBtns.forEach(function (btn) {
          btn.onclick = function () {
            if (answered) return;
            answered = true;
            const chosen = Number(btn.getAttribute("data-opt-idx"));
            const isCorrect = Boolean(q.options[chosen] && q.options[chosen].isCorrect);

            if (isCorrect) {
              correctCount += 1;
              if (global.TroccoAudio) global.TroccoAudio.playCorrect(correctCount);
            } else {
              if (global.TroccoAudio) global.TroccoAudio.playWrong();
            }

            optBtns.forEach(function (b, idx) {
              b.disabled = true;
              if (q.options[idx] && q.options[idx].isCorrect) {
                b.classList.add("is-correct");
              } else if (idx === chosen) {
                b.classList.add("is-wrong");
              }
            });

            const isLast = currentIdx + 1 >= total;
            const nextLabel = isLast ? "検定結果を見る" : "次の問題へ（第" + (currentIdx + 2) + "問）";
            const correctOpt = q.options.find(function (o) { return o.isCorrect; });

            if (feedbackSlot) {
              feedbackSlot.innerHTML =
                '<div class="exam-feedback-box ' +
                (isCorrect ? "is-correct" : "is-wrong") +
                '">' +
                "<strong>" +
                (isCorrect
                  ? "正解！"
                  : "不正解（正解：" + escapeHtml(correctOpt ? correctOpt.text : "") + "）") +
                "</strong>" +
                "<p>" +
                escapeHtml(q.explanation) +
                "</p>" +
                '<button type="button" id="btn-exam-next" class="primary-launch-btn" style="width:auto;min-height:46px;font-size:16px;padding:10px 22px;">' +
                escapeHtml(nextLabel) +
                "</button>" +
                "</div>";

              const nextBtn = document.getElementById("btn-exam-next");
              if (nextBtn) {
                nextBtn.onclick = function () {
                  if (global.TroccoAudio) global.TroccoAudio.playClick();
                  if (isLast) {
                    finishExam();
                  } else {
                    currentIdx += 1;
                    renderQuestion();
                  }
                };
              }
            }
          };
        });
      }

      function finishExam() {
        const passed = correctCount >= rank.passScore;
        const prevBest = exam.bestScores[rank.id];
        if (typeof prevBest !== "number" || correctCount > prevBest) {
          exam.bestScores[rank.id] = correctCount;
        }

        let newlyPromoted = false;
        if (passed) {
          exam.passedRanks[rank.id] = true;
          if (rank.index > exam.highestRankIndex) {
            exam.highestRankIndex = rank.index;
            newlyPromoted = true;
          }
          if (global.TroccoAudio) {
            global.TroccoAudio.playClearFanfare();
          }
        }

        member.exam = exam;
        if (typeof cb.onExamUpdated === "function") {
          cb.onExamUpdated(member, rank, passed, newlyPromoted);
        }
        updateHeaderSummary();

        const nextRank = rank.index + 1 < RANKS.length ? RANKS[rank.index + 1] : null;
        const certTitle = passed
          ? "地理マスター検定「" + rank.name + "」合格証"
          : "地理マスター検定「" + rank.name + "」結果";

        const subMsg = passed
          ? newlyPromoted
            ? "おめでとうございます！「" + rank.name + "（" + rank.title + "）」に認定されました！"
            : "見事合格です！認定段位「" + rank.name + "」の実力を証明しました。"
          : "合格ライン（" + rank.passScore + "問）まであと " + (rank.passScore - correctCount) + "問でした。もう一度挑戦しよう！";

        stageArea.innerHTML =
          '<div class="exam-certificate-card ' +
          (passed ? "is-passed" : "is-failed") +
          '">' +
          '<span class="exam-cert-tag">' +
          (passed ? "合格認定" : "不合格・再挑戦") +
          "</span>" +
          '<h3 class="exam-cert-title">' +
          escapeHtml(certTitle) +
          "</h3>" +
          '<p class="exam-cert-holder">受検者：' +
          escapeHtml(member.name) +
          "</p>" +
          '<div class="exam-cert-score">正解数：<strong>' +
          correctCount +
          "</strong> ／ " +
          rank.totalQuestions +
          "問</div>" +
          '<p class="exam-cert-desc">' +
          escapeHtml(subMsg) +
          "</p>" +
          '<div class="result-action-row">' +
          (passed && nextRank
            ? '<button type="button" id="btn-exam-next-rank" class="primary-launch-btn">次の「' +
              escapeHtml(nextRank.name) +
              '」に挑戦する</button>'
            : "") +
          '<button type="button" id="btn-exam-retry-same" class="secondary-nav-btn">同じ級・段にもう一度挑戦</button>' +
          '<button type="button" id="btn-exam-back-list" class="secondary-nav-btn">級・段位一覧へ戻る</button>' +
          "</div>" +
          "</div>";

        const nextRankBtn = document.getElementById("btn-exam-next-rank");
        if (nextRankBtn && nextRank) {
          nextRankBtn.onclick = function () {
            startExamSession(nextRank.index);
          };
        }
        const retryBtn = document.getElementById("btn-exam-retry-same");
        if (retryBtn) {
          retryBtn.onclick = function () {
            startExamSession(rank.index);
          };
        }
        const backBtn = document.getElementById("btn-exam-back-list");
        if (backBtn) {
          backBtn.onclick = function () {
            showRankSelector();
          };
        }
      }

      renderQuestion();
    }

    showRankSelector();
  }

  global.TroccoExam = {
    RANKS: RANKS,
    normalizeExamRecord: normalizeExamRecord,
    getMemberRankInfo: getMemberRankInfo,
    renderExamScreen: renderExamScreen
  };
})(window);
