/* ==========================================================================
   js/exam.js
   トロッコアドベンチャー：ワールドフラッグ197
   地理マスター検定エンジン（5級〜五段 全10段階・4択試験・合格証発行）
   ========================================================================== */

(function (global) {
  "use strict";

  const EXAM_RANKS = [
    {
      id: "kyu5",
      index: 0,
      name: "5級",
      rubyAll: "5きゅう",
      color: "#0284c7",
      passScore: 8,
      total: 10,
      maxStage: 5,
      genres: ["flag_to_name", "name_to_flag", "capital", "region"],
      useSimilarDummy: false,
      desc: "世界の主要国（アジア・中東・欧州入口）の国旗・地域・首都の基本問題"
    },
    {
      id: "kyu4",
      index: 1,
      name: "4級",
      rubyAll: "4きゅう",
      color: "#0d9488",
      passScore: 8,
      total: 10,
      maxStage: 10,
      genres: ["flag_to_name", "name_to_flag", "capital", "region", "area"],
      useSimilarDummy: false,
      desc: "アジア・ヨーロッパ・北中米（全100カ国）の国旗・首都・日本との広さ比較"
    },
    {
      id: "kyu3",
      index: 2,
      name: "3級",
      rubyAll: "3きゅう",
      color: "#16a34a",
      passScore: 8,
      total: 10,
      maxStage: 15,
      genres: ["flag_to_name", "name_to_flag", "capital", "area", "product"],
      useSimilarDummy: false,
      desc: "南米・オセアニアを加えた150カ国の国旗・首都・広さ・おもな産業"
    },
    {
      id: "kyu2",
      index: 3,
      name: "2級",
      rubyAll: "2きゅう",
      color: "#65a30d",
      passScore: 8,
      total: 10,
      maxStage: 20,
      genres: ["flag_to_name", "name_to_flag", "capital", "product", "climate"],
      useSimilarDummy: false,
      desc: "全197カ国が対象！世界中の国旗・首都・特産品・気候の特徴"
    },
    {
      id: "kyu1",
      index: 4,
      name: "1級",
      rubyAll: "1きゅう",
      color: "#ca8a04",
      passScore: 8,
      total: 10,
      maxStage: 20,
      genres: ["capital", "product", "climate", "area", "geo_trait"],
      useSimilarDummy: true,
      desc: "全197カ国の気候区分・特産品・首都・地理的特徴を問う上級検定"
    },
    {
      id: "dan1",
      index: 5,
      name: "初段",
      rubyAll: "しょだん",
      color: "#d97706",
      passScore: 8,
      total: 10,
      maxStage: 20,
      genres: ["flag_to_name", "name_to_flag", "geo_trait", "climate", "capital"],
      useSimilarDummy: true,
      desc: "内陸国・島国・赤道直下など地理の知識とそっくり国旗の見分け"
    },
    {
      id: "dan2",
      index: 6,
      name: "二段",
      rubyAll: "にだん",
      color: "#ea580c",
      passScore: 8,
      total: 10,
      maxStage: 20,
      genres: ["flag_to_name", "name_to_flag", "capital", "product", "geo_trait"],
      useSimilarDummy: true,
      desc: "激似国旗ペアの徹底識別と全197カ国の首都・産業マスター試験"
    },
    {
      id: "dan3",
      index: 7,
      name: "三段",
      rubyAll: "さんだん",
      color: "#dc2626",
      passScore: 8,
      total: 10,
      maxStage: 20,
      genres: ["flag_to_name", "name_to_flag", "capital", "climate", "geo_trait", "area"],
      useSimilarDummy: true,
      desc: "ミニ国家・太平洋の島々・アフリカの難関国旗と地理知識の総合試験"
    },
    {
      id: "dan4",
      index: 8,
      name: "四段",
      rubyAll: "よんだん",
      color: "#be123c",
      passScore: 8,
      total: 10,
      maxStage: 20,
      genres: ["flag_to_name", "name_to_flag", "capital", "product", "climate", "geo_trait", "area"],
      useSimilarDummy: true,
      desc: "全197カ国・全ジャンルから容赦なく出題される超難関ミックス試験"
    },
    {
      id: "dan5",
      index: 9,
      name: "五段",
      rubyAll: "ごだん",
      color: "#7e22ce",
      passScore: 9,
      total: 10,
      maxStage: 20,
      genres: ["flag_to_name", "name_to_flag", "capital", "product", "climate", "geo_trait", "area"],
      useSimilarDummy: true,
      desc: "最高峰の地理マスター認定試験（10問中9問以上正解で五段合格）"
    }
  ];

  const CLIMATE_LABELS = {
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
      all: "1ねんじゅう あつく、雨のきせつと かわくきせつが ある",
      hard: "1年じゅう 暑く、雨季と乾季が はっきり分かれる",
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
      none: "夏は晴れて乾燥し、冬に雨が降る（地中海性気候）"
    },
    highland_cw: {
      codes: ["Cwa", "Cwb"],
      all: "夏に 雨が 多くて、冬は はれて かわく てんき",
      hard: "夏に 雨が多く、冬は 晴れて かわく気候",
      none: "夏に雨が多く、冬は晴れて乾燥する（温暖冬季少雨気候）"
    },
    subarctic: {
      codes: ["Dfa", "Dfb", "Dfc", "Dsa", "Dsb", "Dwa"],
      all: "冬が とても さむく、雪や こおりが おおい 季節が ある",
      hard: "冬が とても寒く、雪や 氷に おおわれる季節が ある",
      none: "冬は氷点下の厳しい寒さとなり、雪や針葉樹の森が広がる（亜寒帯・冷帯）"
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

  const JAPAN_AREA_KM2 = 377975;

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

  /* ----------------------------------------------------------------------
     メンバーの段位情報取得（他画面・シェアカード共通API）
     ---------------------------------------------------------------------- */
  function normalizeExamRecord(member) {
    const raw = (member && member.exam) || {};
    return {
      highestRankIndex: typeof raw.highestRankIndex === "number" ? raw.highestRankIndex : -1,
      passedRanks: raw.passedRanks && typeof raw.passedRanks === "object" ? raw.passedRanks : {},
      bestScores: raw.bestScores && typeof raw.bestScores === "object" ? raw.bestScores : {}
    };
  }

  function getMemberRankBadge(member) {
    const ex = normalizeExamRecord(member);
    if (ex.highestRankIndex >= 0 && ex.highestRankIndex < EXAM_RANKS.length) {
      const r = EXAM_RANKS[ex.highestRankIndex];
      return {
        hasRank: true,
        index: r.index,
        id: r.id,
        name: r.name,
        color: r.color
      };
    }
    return {
      hasRank: false,
      index: -1,
      id: "none",
      name: "見習い",
      color: "#64748b"
    };
  }

  /* ----------------------------------------------------------------------
     問題生成ヘルパー
     ---------------------------------------------------------------------- */
  function formatCountryLabel(country) {
    const mode = getRubyMode();
    if (mode === "all" && country.kana && country.kana !== country.name) {
      return country.name + "（" + country.kana + "）";
    }
    return country.name;
  }

  function findClimateKey(koppen) {
    const code = String(koppen || "Cfa").trim();
    const keys = Object.keys(CLIMATE_LABELS);
    for (let i = 0; i < keys.length; i++) {
      if (CLIMATE_LABELS[keys[i]].codes.indexOf(code) !== -1) {
        return keys[i];
      }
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
      if (ratio >= b.minRatio && ratio < b.maxRatio) {
        return b;
      }
    }
    return null;
  }

  function pickDummyCountries(target, pool, count, preferSimilar) {
    const chosen = [];
    const used = new Set([target.code]);

    if (preferSimilar && Array.isArray(target.similar) && target.similar.length > 0 && global.CountryData) {
      shuffleArray(target.similar).forEach(function (simCode) {
        if (chosen.length >= count) return;
        if (used.has(simCode)) return;
        const simC = global.CountryData.getByCode(simCode);
        if (simC) {
          used.add(simC.code);
          chosen.push(simC);
        }
      });
    }

    const sameRegion = shuffleArray(
      pool.filter(function (c) {
        return !used.has(c.code) && c.region === target.region;
      })
    );
    sameRegion.forEach(function (c) {
      if (chosen.length >= count) return;
      used.add(c.code);
      chosen.push(c);
    });

    const others = shuffleArray(
      pool.filter(function (c) {
        return !used.has(c.code);
      })
    );
    others.forEach(function (c) {
      if (chosen.length >= count) return;
      used.add(c.code);
      chosen.push(c);
    });

    return chosen.slice(0, count);
  }

  function buildSingleExamQuestion(target, rankCfg, allCountries, poolCountries) {
    const mode = getRubyMode();
    const cLabel = formatCountryLabel(target);
    const availableGenres = rankCfg.genres.slice();
    const chosenGenre = availableGenres[Math.floor(Math.random() * availableGenres.length)];

    /* 1. 国旗 → 国名（4択） */
    if (chosenGenre === "flag_to_name") {
      const dummies = pickDummyCountries(target, poolCountries, 3, rankCfg.useSimilarDummy);
      if (dummies.length === 3) {
        return {
          type: "flag_to_name",
          badge: pickText("こっき クイズ", "国旗クイズ", "国旗識別"),
          country: target,
          flagUrl: target.flagUrl,
          question: pickText(
            "この こっきの くには どれかな？",
            "この国旗の国は どれかな？",
            "この国旗の国名として正しいものはどれ？"
          ),
          options: shuffleArray(
            [{ text: formatCountryLabel(target), isCorrect: true }].concat(
              dummies.map(function (d) {
                return { text: formatCountryLabel(d), isCorrect: false };
              })
            )
          ),
          explanation: stripEmoji(target.flagTip) || target.name + "の国旗です。"
        };
      }
    }

    /* 2. 国名 → 国旗4択 */
    if (chosenGenre === "name_to_flag") {
      const dummies = pickDummyCountries(target, poolCountries, 3, rankCfg.useSimilarDummy);
      if (dummies.length === 3) {
        return {
          type: "name_to_flag",
          badge: pickText("こっき えらび", "国旗えらび", "国旗選択"),
          country: target,
          flagUrl: null,
          question: pickText(
            "「" + cLabel + "」の こっきは どれかな？",
            "「" + cLabel + "」の国旗は どれかな？",
            "「" + target.name + "」の国旗として正しいものはどれ？"
          ),
          options: shuffleArray(
            [{ text: target.name, flagUrl: target.flagUrl, isCorrect: true }].concat(
              dummies.map(function (d) {
                return { text: d.name, flagUrl: d.flagUrl, isCorrect: false };
              })
            )
          ),
          explanation: stripEmoji(target.flagTip) || target.name + "の国旗です。"
        };
      }
    }

    /* 3. 首都4択 */
    if (chosenGenre === "capital" && target.capital) {
      const usedCaps = new Set([target.capital]);
      const dummyCaps = [];
      const candidates = shuffleArray(poolCountries.concat(allCountries));
      for (let i = 0; i < candidates.length && dummyCaps.length < 3; i++) {
        const cap = candidates[i].capital;
        if (cap && !usedCaps.has(cap)) {
          usedCaps.add(cap);
          dummyCaps.push(cap);
        }
      }
      if (dummyCaps.length === 3) {
        return {
          type: "capital",
          badge: pickText("しゅと クイズ", "首都クイズ", "首都問題"),
          country: target,
          flagUrl: target.flagUrl,
          question: pickText(
            cLabel + " の しゅとは どこかな？",
            cLabel + "の 首都（しゅと）は どこかな？",
            target.name + "の首都はどこ？"
          ),
          options: shuffleArray(
            [{ text: target.capital, isCorrect: true }].concat(
              dummyCaps.map(function (cap) {
                return { text: cap, isCorrect: false };
              })
            )
          ),
          explanation: target.name + "の首都は「" + target.capital + "」です。"
        };
      }
    }

    /* 4. 地域4択 */
    if (chosenGenre === "region") {
      const allRegions = ["アジア", "中東", "ヨーロッパ", "北中米", "南米", "オセアニア", "アフリカ"];
      const dummyRegions = shuffleArray(
        allRegions.filter(function (r) {
          return r !== target.region;
        })
      ).slice(0, 3);
      return {
        type: "region",
        badge: pickText("ちいき クイズ", "地域クイズ", "地域区分"),
        country: target,
        flagUrl: target.flagUrl,
        question: pickText(
          cLabel + " は どの ちいきに あるかな？",
          cLabel + "は 世界の どの地域に あるかな？",
          target.name + "は世界のどの地域に位置する？"
        ),
        options: shuffleArray(
          [{ text: target.region, isCorrect: true }].concat(
            dummyRegions.map(function (r) {
              return { text: r, isCorrect: false };
            })
          )
        ),
        explanation: target.name + "は「" + target.region + "」地域にあります。"
      };
    }

    /* 5. 特産品・産業4択 */
    if (chosenGenre === "product" && target.product) {
      const cleanProd = stripEmoji(target.product);
      const usedProds = new Set([cleanProd]);
      const dummyProds = [];
      shuffleArray(allCountries).forEach(function (other) {
        if (dummyProds.length >= 3) return;
        const p = stripEmoji(other.product);
        if (p && !usedProds.has(p)) {
          usedProds.add(p);
          dummyProds.push(p);
        }
      });
      if (dummyProds.length === 3) {
        return {
          type: "product",
          badge: pickText("さんぎょう・とくさん", "産業・特産クイズ", "産業・輸出品"),
          country: target,
          flagUrl: target.flagUrl,
          question: pickText(
            cLabel + " で ゆうめいな もの・さんぎょうは どれかな？",
            cLabel + "の おもな特産・産業は どれかな？",
            target.name + "の主な産業・輸出品として正しいものはどれ？"
          ),
          options: shuffleArray(
            [{ text: cleanProd, isCorrect: true }].concat(
              dummyProds.map(function (p) {
                return { text: p, isCorrect: false };
              })
            )
          ),
          explanation: target.name + "の主な産業・特産品は「" + cleanProd + "」です。"
        };
      }
    }

    /* 6. 気候4択 */
    if (chosenGenre === "climate") {
      const cKey = findClimateKey(target.koppen);
      const cObj = CLIMATE_LABELS[cKey];
      const otherKeys = shuffleArray(
        Object.keys(CLIMATE_LABELS).filter(function (k) {
          return k !== cKey;
        })
      ).slice(0, 3);
      return {
        type: "climate",
        badge: pickText("きこう クイズ", "気候クイズ", "気候区分"),
        country: target,
        flagUrl: target.flagUrl,
        question: pickText(
          cLabel + " の てんき・きこうの とくちょうは どれかな？",
          cLabel + "の 気候の特徴として 正しいのは どれかな？",
          target.name + "の気候の特徴として最も適切なものはどれ？"
        ),
        options: shuffleArray(
          [{ text: cObj[mode], isCorrect: true }].concat(
            otherKeys.map(function (k) {
              return { text: CLIMATE_LABELS[k][mode], isCorrect: false };
            })
          )
        ),
        explanation: target.name + "の気候は「" + stripEmoji(target.climate) + "」です。"
      };
    }

    /* 7. 日本との広さ比較 または 地理タグ（内陸国・島国・赤道・ミニ国家） */
    const areaBucket = findAreaBucket(target.code);
    if ((chosenGenre === "area" || chosenGenre === "geo_trait") && areaBucket) {
      const dummyBuckets = shuffleArray(
        AREA_BUCKETS.filter(function (b) {
          return b.id !== areaBucket.id;
        })
      ).slice(0, 3);
      return {
        type: "area",
        badge: pickText("ひろさ くらべ", "広さくらべクイズ", "国土面積比較"),
        country: target,
        flagUrl: target.flagUrl,
        question: pickText(
          cLabel + " の ひろさは、にほんと くらべると どれくらいかな？",
          cLabel + "の 広さは、日本と くらべると どれくらいかな？",
          target.name + "の国土面積は、日本と比べてどのくらい？"
        ),
        options: shuffleArray(
          [{ text: areaBucket[mode], isCorrect: true }].concat(
            dummyBuckets.map(function (b) {
              return { text: b[mode], isCorrect: false };
            })
          )
        ),
        explanation: target.name + "の広さは「" + areaBucket[mode] + "」です。"
      };
    }

    /* フォールバック：国旗 → 国名 */
    const fallbackDummies = pickDummyCountries(target, poolCountries, 3, true);
    return {
      type: "flag_to_name",
      badge: pickText("こっき クイズ", "国旗クイズ", "国旗識別"),
      country: target,
      flagUrl: target.flagUrl,
      question: pickText(
        "この こっきの くには どれかな？",
        "この国旗の国は どれかな？",
        "この国旗の国名として正しいものはどれ？"
      ),
      options: shuffleArray(
        [{ text: formatCountryLabel(target), isCorrect: true }].concat(
          fallbackDummies.map(function (d) {
            return { text: formatCountryLabel(d), isCorrect: false };
          })
        )
      ),
      explanation: stripEmoji(target.flagTip) || target.name + "の国旗です。"
    };
  }

  function generateExamQuestions(rankCfg) {
    const allCountries = global.CountryData ? global.CountryData.getAll() : [];
    const pool = allCountries.filter(function (c) {
      return (c.stage || 1) <= rankCfg.maxStage;
    });
    const sourcePool = pool.length >= rankCfg.total ? pool : allCountries;
    const pickedCountries = shuffleArray(sourcePool).slice(0, rankCfg.total);

    return pickedCountries.map(function (c, idx) {
      const q = buildSingleExamQuestion(c, rankCfg, allCountries, sourcePool);
      q.index = idx;
      return q;
    });
  }

  /* ----------------------------------------------------------------------
     検定画面コントローラ（ロビー → 受験中 → 合格証リザルト）
     ---------------------------------------------------------------------- */
  let currentMember = null;
  let currentCallbacks = {};
  let activeRankCfg = null;
  let examQuestions = [];
  let examIndex = 0;
  let examScore = 0;
  let examRecords = [];

  function openExamScreen(member, callbacks) {
    currentMember = member;
    currentCallbacks = callbacks || {};
    renderLobbyView();
  }

  function renderLobbyView() {
    const lobbyView = document.getElementById("exam-lobby-view");
    const quizView = document.getElementById("exam-quiz-view");
    const resultView = document.getElementById("exam-result-view");
    if (!lobbyView) return;

    lobbyView.hidden = false;
    if (quizView) quizView.hidden = true;
    if (resultView) resultView.hidden = true;

    const ex = normalizeExamRecord(currentMember);
    const badgeInfo = getMemberRankBadge(currentMember);

    const statusBanner = document.getElementById("exam-current-rank-banner");
    if (statusBanner) {
      statusBanner.innerHTML =
        '<div class="exam-holder-row">' +
        '<div>' +
        '<span class="exam-holder-caption">' +
        escapeHtml(currentMember.name) +
        "さんの現在の認定段位</span>" +
        '<div class="exam-holder-badge-line">' +
        '<span class="rank-pill-badge is-large" style="background:' +
        badgeInfo.color +
        ';">' +
        escapeHtml(badgeInfo.name) +
        "</span>" +
        '<span class="exam-holder-sub">' +
        (badgeInfo.index >= 9
          ? "最高位の「五段」認定済み！"
          : "次は「" + EXAM_RANKS[badgeInfo.index + 1].name + "」に挑戦できます") +
        "</span>" +
        "</div>" +
        "</div>" +
        "</div>";
    }

    const gridEl = document.getElementById("exam-rank-grid");
    if (!gridEl) return;

    gridEl.innerHTML = EXAM_RANKS.map(function (rank) {
      const isPassed = Boolean(ex.passedRanks[rank.id]);
      const isUnlocked = rank.index <= ex.highestRankIndex + 1;
      const best = typeof ex.bestScores[rank.id] === "number" ? ex.bestScores[rank.id] : null;

      let stateClass = isPassed ? "is-passed" : isUnlocked ? "is-unlocked" : "is-locked";
      let statusLabel = isPassed
        ? "合格済み"
        : isUnlocked
        ? "受験可能"
        : EXAM_RANKS[rank.index - 1].name + "合格で解放";

      return (
        '<article class="exam-rank-card ' +
        stateClass +
        '">' +
        '<div class="exam-rank-card-top">' +
        '<span class="rank-pill-badge" style="background:' +
        (isUnlocked ? rank.color : "#94a3b8") +
        ';">' +
        escapeHtml(rank.name) +
        "</span>" +
        '<span class="exam-rank-status">' +
        escapeHtml(statusLabel) +
        "</span>" +
        "</div>" +
        '<p class="exam-rank-desc">' +
        escapeHtml(rank.desc) +
        "</p>" +
        '<div class="exam-rank-meta">' +
        "<span>合格基準：" +
        rank.passScore +
        " / " +
        rank.total +
        "問</span>" +
        (best !== null ? "<span>最高記録：" + best + "問</span>" : "") +
        "</div>" +
        '<button type="button" class="exam-start-btn" data-rank-index="' +
        rank.index +
        '" ' +
        (isUnlocked ? "" : "disabled") +
        ">" +
        (isPassed ? "もう一度受験する" : isUnlocked ? rank.name + "を受験する" : "未解放") +
        "</button>" +
        "</article>"
      );
    }).join("");

    gridEl.onclick = function (ev) {
      const btn = ev.target.closest(".exam-start-btn");
      if (!btn || btn.disabled) return;
      const idx = Number(btn.getAttribute("data-rank-index"));
      if (!Number.isNaN(idx) && EXAM_RANKS[idx]) {
        if (global.TroccoAudio) global.TroccoAudio.playClick();
        startExam(EXAM_RANKS[idx]);
      }
    };
  }

  function startExam(rankCfg) {
    activeRankCfg = rankCfg;
    examQuestions = generateExamQuestions(rankCfg);
    examIndex = 0;
    examScore = 0;
    examRecords = [];

    const lobbyView = document.getElementById("exam-lobby-view");
    const quizView = document.getElementById("exam-quiz-view");
    const resultView = document.getElementById("exam-result-view");

    if (lobbyView) lobbyView.hidden = true;
    if (resultView) resultView.hidden = true;
    if (quizView) quizView.hidden = false;

    renderExamQuestion();
  }

  function renderExamQuestion() {
    const q = examQuestions[examIndex];
    if (!q) {
      finishExam();
      return;
    }

    const headBadge = document.getElementById("exam-quiz-rank-badge");
    const progressEl = document.getElementById("exam-quiz-progress");
    const passRuleEl = document.getElementById("exam-quiz-pass-rule");
    const genreEl = document.getElementById("exam-quiz-genre");
    const flagWrap = document.getElementById("exam-quiz-flag-wrap");
    const flagImg = document.getElementById("exam-quiz-flag-img");
    const questionEl = document.getElementById("exam-quiz-question");
    const optionsEl = document.getElementById("exam-quiz-options");
    const feedbackEl = document.getElementById("exam-quiz-feedback");
    const quitBtn = document.getElementById("btn-exam-quit");

    if (headBadge) {
      headBadge.textContent = "地理マスター検定 " + activeRankCfg.name;
      headBadge.style.background = activeRankCfg.color;
    }
    if (progressEl) {
      progressEl.textContent =
        "第" + (examIndex + 1) + "問 ／ 全" + activeRankCfg.total + "問（現在 " + examScore + "問正解）";
    }
    if (passRuleEl) {
      passRuleEl.textContent = "合格ライン：" + activeRankCfg.passScore + "問以上";
    }
    if (genreEl) {
      genreEl.textContent = q.badge;
    }
    if (flagWrap && flagImg) {
      if (q.flagUrl) {
        flagWrap.hidden = false;
        flagImg.src = q.flagUrl;
        flagImg.alt = "検定問題の国旗";
      } else {
        flagWrap.hidden = true;
      }
    }
    if (questionEl) {
      questionEl.textContent = q.question;
    }
    if (feedbackEl) {
      feedbackEl.hidden = true;
      feedbackEl.innerHTML = "";
    }
    if (quitBtn) {
      quitBtn.onclick = function () {
        renderLobbyView();
      };
    }

    if (!optionsEl) return;
    const isFlagGrid = q.type === "name_to_flag";
    optionsEl.className = isFlagGrid ? "exam-flag-options-grid" : "exam-options-grid";

    optionsEl.innerHTML = q.options
      .map(function (opt, idx) {
        if (isFlagGrid) {
          return (
            '<button type="button" class="exam-flag-option-btn" data-opt-idx="' +
            idx +
            '">' +
            '<span class="exam-opt-num">' +
            (idx + 1) +
            "</span>" +
            '<img class="exam-option-flag-img" src="' +
            escapeHtml(opt.flagUrl) +
            '" alt="選択肢' +
            (idx + 1) +
            '" />' +
            "</button>"
          );
        }
        return (
          '<button type="button" class="exam-option-btn" data-opt-idx="' +
          idx +
          '">' +
          '<span class="exam-opt-num">' +
          (idx + 1) +
          "</span>" +
          '<span class="exam-opt-text">' +
          escapeHtml(opt.text) +
          "</span>" +
          "</button>"
        );
      })
      .join("");

    let answered = false;
    const btns = optionsEl.querySelectorAll("button[data-opt-idx]");
    btns.forEach(function (btn) {
      btn.onclick = function () {
        if (answered) return;
        answered = true;
        const chosenIdx = Number(btn.getAttribute("data-opt-idx"));
        const chosenOpt = q.options[chosenIdx];
        const isCorrect = Boolean(chosenOpt && chosenOpt.isCorrect);

        if (isCorrect) {
          examScore += 1;
          if (global.TroccoAudio) global.TroccoAudio.playCorrect(examScore);
        } else {
          if (global.TroccoAudio) global.TroccoAudio.playWrong();
        }

        const correctOpt = q.options.find(function (o) {
          return o.isCorrect;
        });

        examRecords.push({
          question: q.question,
          country: q.country,
          isCorrect: isCorrect,
          chosenText: chosenOpt ? chosenOpt.text : "",
          correctText: correctOpt ? correctOpt.text : "",
          explanation: q.explanation
        });

        btns.forEach(function (b, i) {
          b.disabled = true;
          if (q.options[i] && q.options[i].isCorrect) {
            b.classList.add("is-correct");
          } else if (i === chosenIdx) {
            b.classList.add("is-wrong");
          }
        });

        if (feedbackEl) {
          const isLast = examIndex + 1 >= examQuestions.length;
          feedbackEl.hidden = false;
          feedbackEl.innerHTML =
            '<div class="exam-feedback-box ' +
            (isCorrect ? "is-correct" : "is-wrong") +
            '">' +
            "<strong>" +
            (isCorrect
              ? "正解！（正解は「" + escapeHtml(correctOpt.text) + "」）"
              : "不正解（正解は「" + escapeHtml(correctOpt.text) + "」）") +
            "</strong>" +
            "<p>" +
            escapeHtml(q.explanation) +
            "</p>" +
            '<button type="button" id="btn-exam-next-question" class="primary-launch-btn" style="width:auto;min-height:44px;font-size:16px;padding:8px 22px;">' +
            (isLast ? "検定結果を見る" : "次の問題へ") +
            "</button>" +
            "</div>";

          const nextBtn = document.getElementById("btn-exam-next-question");
          if (nextBtn) {
            nextBtn.onclick = function () {
              if (global.TroccoAudio) global.TroccoAudio.playClick();
              examIndex += 1;
              renderExamQuestion();
            };
          }
        }
      };
    });
  }

  function finishExam() {
    const quizView = document.getElementById("exam-quiz-view");
    const resultView = document.getElementById("exam-result-view");
    if (quizView) quizView.hidden = true;
    if (resultView) resultView.hidden = false;

    const passed = examScore >= activeRankCfg.passScore;

    if (passed && global.TroccoAudio) {
      if (typeof global.TroccoAudio.playClearFanfare === "function") {
        global.TroccoAudio.playClearFanfare();
      }
    }

    if (typeof currentCallbacks.onExamFinished === "function") {
      currentCallbacks.onExamFinished({
        rank: activeRankCfg,
        score: examScore,
        total: activeRankCfg.total,
        passed: passed
      });
    }

    const certWrap = document.getElementById("exam-result-certificate-wrap");
    if (certWrap) {
      const todayStr = new Date().toLocaleDateString("ja-JP", {
        year: "numeric",
        month: "long",
        day: "numeric"
      });
      const nextRank =
        passed && activeRankCfg.index + 1 < EXAM_RANKS.length
          ? EXAM_RANKS[activeRankCfg.index + 1]
          : null;

      certWrap.innerHTML =
        '<div class="exam-certificate-card ' +
        (passed ? "is-passed" : "is-failed") +
        '">' +
        '<span class="status-badge ' +
        (passed ? "is-clear" : "is-fall") +
        '">' +
        (passed ? "地理マスター検定 合格証" : "あと少し！不合格") +
        "</span>" +
        '<h3 class="exam-cert-title">' +
        escapeHtml(currentMember.name) +
        " 殿</h3>" +
        '<div class="exam-cert-rank-row">' +
        '<span class="rank-pill-badge is-large" style="background:' +
        activeRankCfg.color +
        ';">' +
        escapeHtml(activeRankCfg.name) +
        "</span>" +
        "</div>" +
        '<p class="exam-cert-score">成績：' +
        examScore +
        "問正解 ／ 全" +
        activeRankCfg.total +
        "問（合格基準：" +
        activeRankCfg.passScore +
        "問）</p>" +
        '<p class="exam-cert-body">' +
        (passed
          ? "あなたは「ワールドフラッグ197 地理マスター検定 " +
            activeRankCfg.name +
            "」において優秀な成績をおさめられたことを証します。（" +
            todayStr +
            "）"
          : "合格基準の " +
            activeRankCfg.passScore +
            "問まであと " +
            (activeRankCfg.passScore - examScore) +
            "問でした。間違えた問題を復習して再挑戦しましょう！") +
        "</p>" +
        '<div class="result-action-row">' +
        (nextRank
          ? '<button type="button" id="btn-exam-next-rank" class="primary-launch-btn">次の「' +
            escapeHtml(nextRank.name) +
            '」に挑戦する</button>'
          : "") +
        '<button type="button" id="btn-exam-retry-rank" class="secondary-nav-btn">同じ級をもう一度受験</button>' +
        '<button type="button" id="btn-exam-back-lobby" class="secondary-nav-btn">級・段位一覧へ戻る</button>' +
        "</div>" +
        "</div>";

      const nextRankBtn = document.getElementById("btn-exam-next-rank");
      if (nextRankBtn && nextRank) {
        nextRankBtn.onclick = function () {
          startExam(nextRank);
        };
      }
      const retryBtn = document.getElementById("btn-exam-retry-rank");
      if (retryBtn) {
        retryBtn.onclick = function () {
          startExam(activeRankCfg);
        };
      }
      const backLobbyBtn = document.getElementById("btn-exam-back-lobby");
      if (backLobbyBtn) {
        backLobbyBtn.onclick = function () {
          renderLobbyView();
        };
      }
    }

    const reviewList = document.getElementById("exam-result-review-list");
    if (reviewList) {
      reviewList.innerHTML = examRecords
        .map(function (rec, idx) {
          return (
            '<div class="exam-review-item ' +
            (rec.isCorrect ? "is-correct" : "is-wrong") +
            '">' +
            '<div class="exam-review-top">' +
            '<span class="exam-review-mark">' +
            (rec.isCorrect ? "正解" : "不正解") +
            "</span>" +
            "<strong>第" +
            (idx + 1) +
            "問：" +
            escapeHtml(rec.country.name) +
            "</strong>" +
            "</div>" +
            "<p>" +
            escapeHtml(rec.question) +
            "</p>" +
            '<p class="exam-review-ans">正解：<strong>' +
            escapeHtml(rec.correctText) +
            "</strong>" +
            (!rec.isCorrect ? " ／ あなたの回答：" + escapeHtml(rec.chosenText) : "") +
            "</p>" +
            '<p class="exam-review-exp">' +
            escapeHtml(rec.explanation) +
            "</p>" +
            "</div>"
          );
        })
        .join("");
    }
  }

  global.TroccoExam = {
    EXAM_RANKS: EXAM_RANKS,
    normalizeExamRecord: normalizeExamRecord,
    getMemberRankBadge: getMemberRankBadge,
    openExamScreen: openExamScreen
  };
})(window);
