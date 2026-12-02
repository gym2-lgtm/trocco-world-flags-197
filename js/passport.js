/* ==========================================================================
   js/passport.js
   トロッコアドベンチャー：ワールドフラッグ197
   パスポート図鑑エンジン ＋ その国専用「3問連続 おみやげゲットクイズ」
   - 3段階スタンプ連動（学習モード正解=青 / 本戦正解=金 / 逆トロッコ正解=星）
   - 地域別制覇率ゲージ
   - ケッペン気候区分フィルター＆地理タグ検索
   - 獲得お土産ギャラリー＆解放済み地理ことば辞典
   - ふりがな設定連動・5ジャンルかぶりなし3問連続クイズ
   ========================================================================== */

(function (global) {
  "use strict";

  const SOUVENIR_STREAK_GOAL = 3;

  /* 地理学上の内陸国コード一覧（二重内陸国ウズベキスタン・リヒテンシュタイン含む） */
  const LANDLOCKED_CODES = new Set([
    "mn", "la", "np", "bt", "kz", "uz", "kg", "tj", "tm", "am", "az", "af",
    "ch", "at", "lu", "cz", "sk", "hu", "by", "md", "rs", "mk", "xk", "sm",
    "va", "li", "ad", "bo", "py", "et", "ss", "ug", "rw", "bi", "ls", "sz",
    "zw", "zm", "mw", "cf", "td", "ml", "bf", "ne"
  ]);

  /* 島国・群島国家コード一覧 */
  const ISLAND_CODES = new Set([
    "jp", "id", "ph", "sg", "bn", "tl", "lk", "mv", "bh", "cy",
    "gb", "ie", "is", "mt",
    "cu", "jm", "ht", "do", "bs", "tt", "bb", "lc", "vc", "gd", "ag", "dm", "kn",
    "nz", "pg", "fj", "sb", "vu", "ws", "to", "fm", "pw", "mh", "ki", "tv", "nr", "ck", "nu",
    "mg", "mu", "sc", "km", "st", "cv"
  ]);

  /* 赤道が通過する国・赤道直下エリア */
  const EQUATOR_CODES = new Set([
    "ec", "co", "br", "st", "ga", "cg", "cd", "ug", "ke", "so", "mv", "id", "ki",
    "sg", "my", "bn", "pw", "nr", "sc", "gq", "cm", "cf", "ss", "rw", "bi", "tz", "sl", "lr", "ci", "gh", "tg", "bj", "ng"
  ]);

  /* ミニ国家（面積約3,000平方キロメートル以下の小国・都市国家） */
  const MICROSTATE_CODES = new Set([
    "va", "mc", "nr", "tv", "sm", "li", "mh", "kn", "mv", "mt", "gd", "vc",
    "bb", "ag", "sc", "pw", "ad", "lc", "fm", "sg", "to", "dm", "bh", "ki",
    "st", "km", "mu", "lu"
  ]);

  const JAPAN_AREA_KM2 = 377975;

  /* 気候グループ別の短い1行表現（ふりがなモード3段階対応） */
  const CLIMATE_QUIZ_GROUPS = {
    rainforest: {
      codes: ["Af"],
      all: "1ねんじゅう あつくて、まいにちのように つよい雨が ふる",
      hard: "1年じゅう 暑くて、毎日のように 強い雨が ふる",
      none: "一年中蒸し暑く、毎日のように激しい雨（スコール）が降る"
    },
    monsoon: {
      codes: ["Am"],
      all: "1ねんじゅう あつくて、きせつの風で すごい大雨が ふる",
      hard: "1年じゅう 暑くて、季節の風で すごい大雨が ふる",
      none: "一年中暑く、季節風の影響で雨季に大雨が降る"
    },
    savanna: {
      codes: ["Aw"],
      all: "1ねんじゅう あつく、雨がたくさんふる季節と かわく季節が ある",
      hard: "1年じゅう 暑く、雨が多い季節と かわく季節が はっきり分かれる",
      none: "一年中高温で、雨季と乾季がはっきり分かれる"
    },
    desert: {
      codes: ["BWh", "BWk"],
      all: "ほとんど 雨が ふらず、ひろい さばくが ある",
      hard: "ほとんど 雨が ふらず、広い 砂漠（さばく）が ある",
      none: "年間を通じて雨がほとんど降らず、砂漠が広がる"
    },
    steppe: {
      codes: ["BSh", "BSk"],
      all: "雨が すくなく、みじかい草が はえる そうげんが ひろがる",
      hard: "雨が 少なく、短い草が はえる 草原（ステップ）が 広がる",
      none: "雨が少ない半乾燥地帯で、短い草の草原（ステップ）が広がる"
    },
    humid_subtropical: {
      codes: ["Cfa"],
      all: "にほんと おなじように 四季があり、夏は むしあつい",
      hard: "日本と 同じように 四季があり、夏は むし暑い",
      none: "日本と同じように四季がはっきりし、夏は高温多湿になる"
    },
    oceanic: {
      codes: ["Cfb", "Cfc"],
      all: "夏は すずしく、冬も さむすぎない おだやかな てんき",
      hard: "夏は すずしく、冬も あまり寒くなりすぎない おだやかな気候",
      none: "夏は涼しく冬も極端に冷え込まない、一年中穏やかな気候"
    },
    mediterranean: {
      codes: ["Csa", "Csb"],
      all: "夏は カラッと はれて かわき、冬に 雨が ふる",
      hard: "夏は カラッと 晴れてかわき、冬に 雨がふる",
      none: "夏は晴れて乾燥し、冬は温暖で雨が降る地中海性気候"
    },
    highland_cw: {
      codes: ["Cwa", "Cwb"],
      all: "夏に 雨が 多くて、冬は はれて かわく てんき",
      hard: "夏に 雨が多く、冬は 晴れて かわく気候",
      none: "夏に雨が多く、冬は晴れて乾燥する温帯の気候"
    },
    subarctic: {
      codes: ["Dfa", "Dfb", "Dfc", "Dsa", "Dsb", "Dwa"],
      all: "冬が とても さむく、雪や こおりが おおい 季節が ある",
      hard: "冬が とても寒く、雪や 氷に おおわれる季節が ある",
      none: "冬は氷点下の厳しい寒さとなり、雪や針葉樹の森が広がる"
    },
    polar: {
      codes: ["ET", "EF"],
      all: "1ねんじゅう とても さむく、こおりや 雪の せかいが ひろがる",
      hard: "1年じゅう とても寒く、氷や コケの 世界が 広がる",
      none: "一年中きわめて寒く、ツンドラや氷雪に閉ざされている"
    }
  };

  /* 特産品の子ども向け補足キーワード */
  const PRODUCT_HINT_MAP = [
    { kw: "カカオ", hintAll: "チョコのもと", hintHard: "チョコのもと" },
    { kw: "コーヒー", hintAll: "のみもの", hintHard: "のみもの" },
    { kw: "原油", hintAll: "ガソリンや 電気のもと", hintHard: "ガソリン・電気のもと" },
    { kw: "石油", hintAll: "ガソリンや プラスチックのもと", hintHard: "燃料・プラのもと" },
    { kw: "天然ガス", hintAll: "電気や ガスのもと", hintHard: "電気・ガスのもと" },
    { kw: "鉄鉱石", hintAll: "くるまや ビルのもと", hintHard: "車や鉄のもと" },
    { kw: "ボーキサイト", hintAll: "アルミ缶のもと", hintHard: "アルミのもと" },
    { kw: "コバルト", hintAll: "スマホのでんち", hintHard: "スマホ電池のもと" },
    { kw: "リチウム", hintAll: "でんちのもと", hintHard: "電池のもと" },
    { kw: "パーム油", hintAll: "おかしや せっけん", hintHard: "お菓子・石けんのもと" },
    { kw: "天然ゴム", hintAll: "タイヤのもと", hintHard: "タイヤのもと" },
    { kw: "リン鉱石", hintAll: "やさいの えいよう", hintHard: "肥料のもと" },
    { kw: "木材", hintAll: "ノートや いえのもと", hintHard: "紙や家のもと" },
    { kw: "銅", hintAll: "でんせんや 10円玉", hintHard: "電線・10円玉のもと" },
    { kw: "綿花", hintAll: "Tシャツのもと", hintHard: "服のもと" },
    { kw: "小麦", hintAll: "パンや うどんのもと", hintHard: "パン・麺のもと" },
    { kw: "大豆", hintAll: "とうふや しょうゆ", hintHard: "豆腐・しょうゆのもと" },
    { kw: "プラチナ", hintAll: "きちょうな きんぞく", hintHard: "希少金属" }
  ];

  /* 地域名の低学年向けひらがな表記 */
  const REGION_LABELS_ALL = {
    "アジア": "アジア",
    "中東": "ちゅうとう（中東）",
    "ヨーロッパ": "ヨーロッパ",
    "北中米": "きた・ちゅうべい（北中米）",
    "南米": "なんべい（南米）",
    "オセアニア": "オセアニア",
    "アフリカ": "アフリカ"
  };

  /* 日本との大きさ比較（6区分） */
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
    if (global.GlossaryHelper && typeof global.GlossaryHelper.escapeHtml === "function") {
      return global.GlossaryHelper.escapeHtml(str);
    }
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getSouvenirTitle(country) {
    if (!country || !country.souvenir) return "ご当地お土産";
    const raw =
      typeof country.souvenir === "object" ? country.souvenir.title : country.souvenir;
    return stripEmoji(raw) || "ご当地お土産";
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
     プロフィールのスタンプ情報取得（複数データ形式の安全吸収）
     ---------------------------------------------------------------------- */
  function normalizeStampRecord(raw) {
    if (!raw) {
      return { study: false, battle: false, reverse: false, souvenir: false };
    }
    return {
      study: Boolean(raw.study || (raw.mastery && raw.mastery >= 1)),
      battle: Boolean(raw.battle || (raw.mastery && raw.mastery >= 2)),
      reverse: Boolean(raw.reverse || (raw.mastery && raw.mastery >= 3)),
      souvenir: Boolean(raw.souvenir || raw.souvenirUnlocked)
    };
  }

  function isCountryUnlocked(stamp) {
    return Boolean(stamp && (stamp.study || stamp.battle || stamp.reverse));
  }

  /* ----------------------------------------------------------------------
     地理タグ判定ヘルパー
     ---------------------------------------------------------------------- */
  function matchesGeoTag(country, tag) {
    if (!tag || tag === "ALL") return true;
    const code = country.code;
    if (tag === "landlocked") return LANDLOCKED_CODES.has(code);
    if (tag === "island") return ISLAND_CODES.has(code);
    if (tag === "equator") return EQUATOR_CODES.has(code);
    if (tag === "microstate") return MICROSTATE_CODES.has(code);
    if (tag === "similar") return Array.isArray(country.similar) && country.similar.length > 0;
    return true;
  }

  /* ----------------------------------------------------------------------
     地域別制覇率ゲージの計算＆描画
     ---------------------------------------------------------------------- */
  function computeProgressStats(stampsMap) {
    const allCountries = global.CountryData ? global.CountryData.getAll() : [];
    const regions = ["アジア", "中東", "ヨーロッパ", "北中米", "南米", "オセアニア", "アフリカ"];

    let totalUnlocked = 0;
    const regionStats = {};
    regions.forEach(function (r) {
      regionStats[r] = { region: r, total: 0, unlocked: 0, percent: 0 };
    });

    allCountries.forEach(function (c) {
      const st = normalizeStampRecord(stampsMap[c.code]);
      const unlocked = isCountryUnlocked(st);
      if (unlocked) totalUnlocked++;

      if (!regionStats[c.region]) {
        regionStats[c.region] = { region: c.region, total: 0, unlocked: 0, percent: 0 };
      }
      regionStats[c.region].total += 1;
      if (unlocked) regionStats[c.region].unlocked += 1;
    });

    regions.forEach(function (r) {
      const info = regionStats[r];
      info.percent = info.total > 0 ? Math.round((info.unlocked / info.total) * 100) : 0;
    });

    const totalCount = allCountries.length || 197;
    const totalPercent = totalCount > 0 ? Math.round((totalUnlocked / totalCount) * 100) : 0;

    return {
      totalCount: totalCount,
      totalUnlocked: totalUnlocked,
      totalPercent: totalPercent,
      regions: regions.map(function (r) {
        return regionStats[r];
      })
    };
  }

  function renderRegionSummary(containerEl, stampsMap) {
    if (!containerEl) return;
    const stats = computeProgressStats(stampsMap);

    let html =
      '<div class="region-progress-card">' +
      '<div class="region-progress-top">' +
      "<span>世界全体制覇率</span>" +
      "<span>" + stats.totalUnlocked + " / " + stats.totalCount + "カ国（" + stats.totalPercent + "%）</span>" +
      "</div>" +
      '<div class="progress-bar-track">' +
      '<div class="progress-bar-fill" style="width:' + stats.totalPercent + '%; background:#ea580c;"></div>' +
      "</div>" +
      "</div>";

    stats.regions.forEach(function (item) {
      html +=
        '<div class="region-progress-card">' +
        '<div class="region-progress-top">' +
        "<span>" + escapeHtml(item.region) + "</span>" +
        "<span>" + item.unlocked + " / " + item.total + "（" + item.percent + "%）</span>" +
        "</div>" +
        '<div class="progress-bar-track">' +
        '<div class="progress-bar-fill" style="width:' + item.percent + '%;"></div>' +
        "</div>" +
        "</div>";
    });

    containerEl.innerHTML = html;
  }

  /* ----------------------------------------------------------------------
     サブタブ1：全197カ国スタンプ帳の描画（ナチュラル国旗表示対応）
     ---------------------------------------------------------------------- */
  function renderCountriesGrid(gridEl, stampsMap, filters, onSelectCountry, souvenirsMap) {
    if (!gridEl) return;
    const allCountries = global.CountryData ? global.CountryData.getAll() : [];
    const extraSouvenirs = souvenirsMap || {};
    const q = String((filters && filters.query) || "").trim().toLowerCase();
    const region = (filters && filters.region) || "ALL";
    const climate = (filters && filters.climate) || "ALL";
    const tag = (filters && filters.tag) || "ALL";

    const filtered = allCountries.filter(function (c) {
      if (region !== "ALL" && c.region !== region) return false;
      if (climate !== "ALL") {
        const major = String(c.koppen || "").charAt(0).toUpperCase();
        if (major !== climate) return false;
      }
      if (!matchesGeoTag(c, tag)) return false;
      if (q) {
        const hitName = c.name.toLowerCase().indexOf(q) !== -1;
        const hitKana = c.kana.indexOf(q) !== -1;
        const hitCap = c.capital.toLowerCase().indexOf(q) !== -1;
        if (!hitName && !hitKana && !hitCap) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      gridEl.innerHTML =
        '<div class="geo-card"><p class="geo-section-body">条件に一致する国が見つかりませんでした。フィルターを「すべて」に戻してお試しください。</p></div>';
      return;
    }

    gridEl.innerHTML = filtered
      .map(function (c) {
        const st = normalizeStampRecord(stampsMap[c.code]);
        const unlocked = isCountryUnlocked(st);
        const hasSouvenir = Boolean(st.souvenir || extraSouvenirs[c.code]);
        const majorClimate = String(c.koppen || "C").charAt(0).toUpperCase();

        let stampsHtml = "";
        if (unlocked) {
          if (st.study) stampsHtml += '<span class="stamp-badge stamp-blue">学習済</span>';
          if (st.battle) stampsHtml += '<span class="stamp-badge stamp-gold">本戦制覇</span>';
          if (st.reverse) stampsHtml += '<span class="stamp-badge stamp-star">逆トロッコ星</span>';
          if (hasSouvenir) stampsHtml += '<span class="stamp-badge stamp-souvenir">お土産済</span>';
        } else {
          stampsHtml = '<span class="geo-tag-badge">未発見</span>';
        }

        return (
          '<button type="button" class="passport-country-tile ' +
          (unlocked ? "is-unlocked" : "is-locked") +
          '" data-country-code="' +
          escapeHtml(c.code) +
          '">' +
          '<div class="passport-flag-slot">' +
          '<img class="passport-tile-flag" src="' +
          escapeHtml(c.flagUrl) +
          '" alt="' +
          escapeHtml(unlocked ? c.name : "未発見の国旗") +
          '" loading="lazy" />' +
          "</div>" +
          "<strong>" +
          escapeHtml(unlocked ? c.name : "No." + c.index + " 未発見") +
          "</strong>" +
          "<span>" +
          escapeHtml(c.region + " ｜ 気候 " + majorClimate) +
          "</span>" +
          '<div class="stamp-row">' +
          stampsHtml +
          "</div>" +
          "</button>"
        );
      })
      .join("");

    gridEl.onclick = function (ev) {
      const tile = ev.target.closest(".passport-country-tile");
      if (!tile) return;
      const code = tile.getAttribute("data-country-code");
      const st = normalizeStampRecord(stampsMap[code]);
      if (!isCountryUnlocked(st)) {
        if (typeof onSelectCountry === "function") {
          onSelectCountry(code, false);
        }
        return;
      }
      if (typeof onSelectCountry === "function") {
        onSelectCountry(code, true);
      }
    };
  }

  /* ----------------------------------------------------------------------
     サブタブ2：獲得お土産ギャラリーの描画（ナチュラル国旗表示対応）
     ---------------------------------------------------------------------- */
  function renderSouvenirsGrid(gridEl, stampsMap, unlockedSouvenirsMap, onSelectCountry) {
    if (!gridEl) return;
    const allCountries = global.CountryData ? global.CountryData.getAll() : [];
    const extraMap = unlockedSouvenirsMap || {};

    const unlockedList = [];
    const challengeableList = [];
    const lockedList = [];

    allCountries.forEach(function (c) {
      const st = normalizeStampRecord(stampsMap[c.code]);
      const hasSouvenir = Boolean(st.souvenir || extraMap[c.code]);
      if (hasSouvenir) {
        unlockedList.push(c);
      } else if (isCountryUnlocked(st)) {
        challengeableList.push(c);
      } else {
        lockedList.push(c);
      }
    });

    const combined = unlockedList.concat(challengeableList, lockedList);
    gridEl.innerHTML = combined
      .map(function (c) {
        const st = normalizeStampRecord(stampsMap[c.code]);
        const hasSouvenir = Boolean(st.souvenir || extraMap[c.code]);
        const countryUnlocked = isCountryUnlocked(st);
        const cleanSouvenir = getSouvenirTitle(c);

        if (hasSouvenir) {
          return (
            '<article class="souvenir-tile">' +
            '<div style="display:flex;align-items:center;gap:12px;margin-bottom:8px;">' +
            '<div class="souvenir-flag-slot">' +
            '<img class="souvenir-tile-flag" src="' +
            escapeHtml(c.flagUrl) +
            '" alt="' +
            escapeHtml(c.name) +
            '" />' +
            "</div>" +
            "<div><strong>" +
            escapeHtml(cleanSouvenir) +
            "</strong><br /><span>" +
            escapeHtml(c.name + "（" + c.region + "）") +
            "</span></div>" +
            "</div>" +
            "<p>" +
            escapeHtml("首都：" + c.capital + " ／ 特産：" + stripEmoji(c.product)) +
            "</p>" +
            "</article>"
          );
        }

        if (countryUnlocked) {
          const btnText = pickText(
            "3もん れんぞくクイズに ちょうせん",
            "3問連続クイズに挑戦する",
            "詳細を見て3問連続クイズに挑戦"
          );
          const descText = pickText(
            "このくにの クイズに 3もん れんぞく せいかいすると おみやげが もらえるよ！",
            "この国のクイズに3問連続正解すると、おみやげが手に入ります。",
            "この国の復習クイズに3問連続正解すると、ご当地お土産が解放されます。"
          );
          return (
            '<article class="souvenir-tile is-challengeable">' +
            '<div style="display:flex;align-items:center;gap:12px;margin-bottom:8px;">' +
            '<div class="souvenir-flag-slot">' +
            '<img class="souvenir-tile-flag" src="' +
            escapeHtml(c.flagUrl) +
            '" alt="' +
            escapeHtml(c.name) +
            '" />' +
            "</div>" +
            "<div><strong>" +
            escapeHtml(c.name) +
            pickText("の おみやげ（まだ）", "のおみやげ（未解放）", "のお土産（未解放）") +
            "</strong><br /><span>" +
            escapeHtml(c.region + " ｜ スタンプあり") +
            "</span></div>" +
            "</div>" +
            "<p>" + escapeHtml(descText) + "</p>" +
            '<button type="button" class="souvenir-challenge-btn" data-challenge-code="' +
            escapeHtml(c.code) +
            '">' + escapeHtml(btnText) + "</button>" +
            "</article>"
          );
        }

        return (
          '<article class="souvenir-tile is-locked">' +
          "<strong>未獲得のお土産（No." + c.index + "）</strong>" +
          "<p>" +
          escapeHtml(c.region + "エリアのトロッコで国を発見するとクイズに挑戦できます。") +
          "</p>" +
          "</article>"
        );
      })
      .join("");

    gridEl.onclick = function (ev) {
      const btn = ev.target.closest("[data-challenge-code]");
      if (!btn) return;
      const code = btn.getAttribute("data-challenge-code");
      if (code && typeof onSelectCountry === "function") {
        onSelectCountry(code, true);
      }
    };
  }

  /* ----------------------------------------------------------------------
     サブタブ3：解放済み地理ことば辞典の描画
     ---------------------------------------------------------------------- */
  function renderGlossaryGrid(gridEl, unlockedGlossaryIds, onOpenTerm) {
    if (!gridEl) return;
    const allTerms = global.GlossaryHelper ? global.GlossaryHelper.getAllTerms() : [];
    const unlockedSet = new Set(Array.isArray(unlockedGlossaryIds) ? unlockedGlossaryIds : []);

    const renderRich =
      global.GlossaryHelper && typeof global.GlossaryHelper.renderRuby === "function"
        ? global.GlossaryHelper.renderRuby
        : escapeHtml;

    gridEl.innerHTML = allTerms
      .map(function (item) {
        const unlocked = unlockedSet.has(item.id);
        if (unlocked) {
          return (
            '<article class="glossary-card">' +
            '<span class="geo-tag-badge">' +
            escapeHtml(item.category) +
            "</span>" +
            '<h4 style="margin:8px 0 4px;font-size:19px;">' +
            escapeHtml(item.term) +
            "（" +
            escapeHtml(item.reading) +
            "）</h4>" +
            "<p>" +
            renderRich(stripEmoji(item.desc)) +
            "</p>" +
            '<div style="margin-top:10px;">' +
            '<button type="button" class="pill-btn" data-glossary-id="' +
            escapeHtml(item.id) +
            '">くわしく見る</button>' +
            "</div>" +
            "</article>"
          );
        }

        return (
          '<article class="glossary-card is-locked">' +
          '<span class="geo-tag-badge">' +
          escapeHtml(item.category) +
          "</span>" +
          '<h4 style="margin:8px 0 4px;font-size:19px;">未解放のことば</h4>' +
          "<p>地理学習レポートの解説文にある点線下線のことばをタップすると登録されます。</p>" +
          "</article>"
        );
      })
      .join("");

    gridEl.onclick = function (ev) {
      const btn = ev.target.closest("[data-glossary-id]");
      if (!btn) return;
      const id = btn.getAttribute("data-glossary-id");
      if (id && typeof onOpenTerm === "function") {
        onOpenTerm(id);
      }
    };
  }

  /* ----------------------------------------------------------------------
     おみやげ解放クイズ用 補助ヘルパー（5ジャンル対応・短い表現）
     ---------------------------------------------------------------------- */
  function formatCountryNameForMode(country) {
    if (!country) return "";
    const mode = getRubyMode();
    if (mode === "all" && country.kana && country.kana !== country.name) {
      return country.name + "（" + country.kana + "）";
    }
    return country.name;
  }

  function formatRegionForMode(region) {
    if (getRubyMode() === "all" && REGION_LABELS_ALL[region]) {
      return REGION_LABELS_ALL[region];
    }
    return region;
  }

  function formatProductShort(rawProduct) {
    const clean = stripEmoji(rawProduct);
    if (!clean) return "";
    const parts = clean.split(/[・、,／\/]/).map(function (s) {
      return s.trim();
    }).filter(Boolean);

    const shortBase = parts.slice(0, 2).join("・") || clean;
    const mode = getRubyMode();
    if (mode === "none") return shortBase;

    for (let i = 0; i < PRODUCT_HINT_MAP.length; i++) {
      const item = PRODUCT_HINT_MAP[i];
      if (shortBase.indexOf(item.kw) !== -1) {
        const hint = mode === "all" ? item.hintAll : item.hintHard;
        return shortBase + "（" + hint + "）";
      }
    }
    return shortBase;
  }

  function extractProductTokens(rawProduct) {
    return stripEmoji(rawProduct)
      .split(/[・、,／\/（）()]/)
      .map(function (s) { return s.trim(); })
      .filter(function (s) { return s.length >= 2; });
  }

  function findClimateGroupKey(koppenCode) {
    const code = String(koppenCode || "Cfa").trim();
    const keys = Object.keys(CLIMATE_QUIZ_GROUPS);
    for (let i = 0; i < keys.length; i++) {
      if (CLIMATE_QUIZ_GROUPS[keys[i]].codes.indexOf(code) !== -1) {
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
        return { bucket: b, area: area, ratio: ratio };
      }
    }
    return null;
  }

  function getCountryGeoTraits(country) {
    const rawLat = Number(country && country.lat);
    const hasLat = Number.isFinite(rawLat);
    return {
      landlocked: LANDLOCKED_CODES.has(country.code),
      island: ISLAND_CODES.has(country.code),
      equator: EQUATOR_CODES.has(country.code),
      microstate: MICROSTATE_CODES.has(country.code),
      highNorth: hasLat && rawLat >= 55,
      southern: hasLat && rawLat <= -10
    };
  }

  /* ----------------------------------------------------------------------
     その国専用の全候補問題を作成し、かぶりなしで3問セットを返す
     ---------------------------------------------------------------------- */
  function buildSouvenirQuizSet(country, count) {
    const targetCount = count || SOUVENIR_STREAK_GOAL;
    const allCountries = global.CountryData ? global.CountryData.getAll() : [];
    const cName = formatCountryNameForMode(country);
    const mode = getRubyMode();
    const candidates = [];

    /* 1. しゅと（首都）の問題 */
    if (country.capital && allCountries.length >= 4) {
      const usedCaps = new Set([country.capital]);
      const sameRegion = shuffleArray(
        allCountries.filter(function (c) {
          return c.code !== country.code && c.region === country.region;
        })
      );
      const otherRegion = shuffleArray(
        allCountries.filter(function (c) {
          return c.code !== country.code && c.region !== country.region;
        })
      );
      const dummyCaps = [];
      sameRegion.concat(otherRegion).forEach(function (other) {
        if (dummyCaps.length >= 3) return;
        if (!other.capital || usedCaps.has(other.capital)) return;
        usedCaps.add(other.capital);
        dummyCaps.push(other.capital);
      });

      if (dummyCaps.length === 3) {
        candidates.push({
          key: "capital",
          badge: pickText("しゅと クイズ", "しゅとクイズ", "首都クイズ"),
          question: pickText(
            cName + " の ちゅうしんの まち（しゅと）は どこかな？",
            cName + "の 中心になるまち（しゅと）は どこかな？",
            country.name + "の首都はどこ？"
          ),
          options: shuffleArray(
            [{ text: country.capital, isCorrect: true }].concat(
              dummyCaps.map(function (cap) {
                return { text: cap, isCorrect: false };
              })
            )
          ),
          explanation: pickText(
            cName + " の しゅとは 「" + country.capital + "」 だよ！",
            cName + "の しゅとは「" + country.capital + "」です。",
            country.name + "の首都は「" + country.capital + "」です。"
          )
        });
      }
    }

    /* 2. とれるもの・つくっているもの（身近な表現つき） */
    const correctProdShort = formatProductShort(country.product);
    if (correctProdShort && allCountries.length >= 4) {
      const targetTokens = extractProductTokens(country.product);
      const usedShorts = new Set([correctProdShort]);
      const dummyProds = [];

      shuffleArray(allCountries).forEach(function (other) {
        if (dummyProds.length >= 3) return;
        if (other.code === country.code) return;
        const shortTxt = formatProductShort(other.product);
        if (!shortTxt || usedShorts.has(shortTxt)) return;

        const otherTokens = extractProductTokens(other.product);
        const overlaps = otherTokens.some(function (tk) {
          return targetTokens.indexOf(tk) !== -1;
        });
        if (overlaps) return;

        usedShorts.add(shortTxt);
        dummyProds.push(shortTxt);
      });

      if (dummyProds.length === 3) {
        candidates.push({
          key: "product",
          badge: pickText("とれるもの クイズ", "とれるものクイズ", "産業・特産クイズ"),
          question: pickText(
            cName + " で たくさん とれたり つくったり している ものは どれかな？",
            cName + "で たくさん とれるもの・つくっているものは どれかな？",
            country.name + "の主な産業・輸出品として正しいものはどれ？"
          ),
          options: shuffleArray(
            [{ text: correctProdShort, isCorrect: true }].concat(
              dummyProds.map(function (p) {
                return { text: p, isCorrect: false };
              })
            )
          ),
          explanation: pickText(
            cName + " では 「" + correctProdShort + "」 が ゆうめい だよ！",
            cName + "の おもな とくさん・さんぎょうは「" + correctProdShort + "」です。",
            country.name + "の主な産業・輸出品は「" + stripEmoji(country.product) + "」です。"
          )
        });
      }
    }

    /* 3. てんき・きせつ（短い1行フレーズで比較） */
    const climateKey = findClimateGroupKey(country.koppen);
    const climateGroup = CLIMATE_QUIZ_GROUPS[climateKey];
    if (climateGroup) {
      const otherKeys = shuffleArray(
        Object.keys(CLIMATE_QUIZ_GROUPS).filter(function (k) {
          return k !== climateKey;
        })
      ).slice(0, 3);

      if (otherKeys.length === 3) {
        const correctText = climateGroup[mode];
        candidates.push({
          key: "climate",
          badge: pickText("てんき・きせつ クイズ", "てんき・きせつクイズ", "気候クイズ"),
          question: pickText(
            cName + " の てんき や きせつに ちかいのは どれかな？",
            cName + "の 天気や季節の特徴に ちかいのは どれかな？",
            country.name + "の気候の特徴として最も適切なものはどれ？"
          ),
          options: shuffleArray(
            [{ text: correctText, isCorrect: true }].concat(
              otherKeys.map(function (k) {
                return { text: CLIMATE_QUIZ_GROUPS[k][mode], isCorrect: false };
              })
            )
          ),
          explanation: pickText(
            cName + " は 「" + correctText + "」 くに だよ！",
            cName + "の気候は「" + stripEmoji(country.climate) + "」で、" + correctText + "。",
            country.name + "の気候は" + stripEmoji(country.climate) + "（" + country.koppen + "）です。" + correctText + "。"
          )
        });
      }
    }

    /* 4. にほんとの おおきさ くらべ（日本以外の196カ国） */
    const areaInfo = findAreaBucket(country.code);
    if (areaInfo) {
      const dummyBuckets = shuffleArray(
        AREA_BUCKETS.filter(function (b) {
          return b.id !== areaInfo.bucket.id;
        })
      ).slice(0, 3);

      if (dummyBuckets.length === 3) {
        const correctAreaText = areaInfo.bucket[mode];
        const areaDetail =
          global.TroccoReport && typeof global.TroccoReport.buildJapanAreaComparison === "function"
            ? global.TroccoReport.buildJapanAreaComparison(country.code)
            : "";

        candidates.push({
          key: "area",
          badge: pickText("おおきさ くらべ クイズ", "おおきさくらべクイズ", "国土面積クイズ"),
          question: pickText(
            cName + " の ひろさは、にほんと くらべると どれくらいかな？",
            cName + "の 広さは、日本と くらべると どれくらいかな？",
            country.name + "の国土の広さは、日本と比べてどのくらい？"
          ),
          options: shuffleArray(
            [{ text: correctAreaText, isCorrect: true }].concat(
              dummyBuckets.map(function (b) {
                return { text: b[mode], isCorrect: false };
              })
            )
          ),
          explanation: pickText(
            cName + " の ひろさは 「" + correctAreaText + "」 だよ！",
            cName + "の広さは " + areaDetail,
            country.name + "の面積は " + areaDetail
          )
        });
      }
    }

    /* 5. ばしょ・ちけいの とくちょう（地形クイズ または 地域クイズ） */
    const traits = getCountryGeoTraits(country);
    const traitDefs = [
      {
        id: "landlocked",
        has: traits.landlocked,
        all: "まわりが ぜんぶ りく（うみが ない）",
        hard: "まわりが ぜんぶ陸（海がない 内陸国）",
        none: "海に面していない内陸国である"
      },
      {
        id: "island",
        has: traits.island,
        all: "まわりが うみの しまぐに（しま で できている）",
        hard: "まわりを 海にかこまれた 島国（しまぐに）",
        none: "海に囲まれた島国・群島国家である"
      },
      {
        id: "equator",
        has: traits.equator,
        all: "せきどう（ちきゅうの まんなか）の ちかくに ある",
        hard: "赤道（地球のまんなか）の 近くに ある",
        none: "赤道直下・赤道付近に位置する"
      },
      {
        id: "microstate",
        has: traits.microstate,
        all: "せかいで とくに ちいさな ミニこっか",
        hard: "世界でも とても小さな ミニ国家",
        none: "面積が非常に小さいミニ国家である"
      },
      {
        id: "highNorth",
        has: traits.highNorth,
        all: "ちきゅうの きたの ほう（ほくい55ど いじょう）に ある",
        hard: "地球の 北のほう（北緯55度いじょう）に ある",
        none: "北緯55度以上の高緯度地域にある"
      },
      {
        id: "southern",
        has: traits.southern,
        all: "せきどうより みなみ（みなみはんきゅう）に ある",
        hard: "赤道より 南（南半球）に ある",
        none: "赤道より南（南半球）に位置する"
      }
    ];

    const trueTraits = traitDefs.filter(function (t) { return t.has; });
    const falseTraits = traitDefs.filter(function (t) { return !t.has; });
    const useTraitMode = trueTraits.length > 0 && falseTraits.length >= 3 && Math.random() < 0.5;

    if (useTraitMode) {
      const pickedTrue = trueTraits[Math.floor(Math.random() * trueTraits.length)];
      const pickedFalse = shuffleArray(falseTraits).slice(0, 3);
      candidates.push({
        key: "location",
        badge: pickText("ばしょ・ちけい クイズ", "ばしょ・ちけいクイズ", "地理・位置クイズ"),
        question: pickText(
          cName + " の ばしょ や ちけいの とくちょうは どれかな？",
          cName + "の 場所や地形の 特徴として 正しいのは どれかな？",
          country.name + "の位置・地形の特徴として正しいものはどれ？"
        ),
        options: shuffleArray(
          [{ text: pickedTrue[mode], isCorrect: true }].concat(
            pickedFalse.map(function (t) {
              return { text: t[mode], isCorrect: false };
            })
          )
        ),
        explanation: pickText(
          cName + " は " + formatRegionForMode(country.region) + " に あって、「" + pickedTrue[mode] + "」 くに だよ！",
          cName + "は" + country.region + "にあり、「" + pickedTrue[mode] + "」という特徴があります。",
          country.name + "（" + country.region + "）は「" + pickedTrue[mode] + "」という地理的特徴を持っています。"
        )
      });
    } else {
      const allRegions = ["アジア", "中東", "ヨーロッパ", "北中米", "南米", "オセアニア", "アフリカ"];
      const dummyRegions = shuffleArray(
        allRegions.filter(function (r) {
          return r !== country.region;
        })
      ).slice(0, 3);

      candidates.push({
        key: "location",
        badge: pickText("ばしょ クイズ", "ばしょクイズ", "地域クイズ"),
        question: pickText(
          cName + " は せかいの どの ちいきに あるかな？",
          cName + "は 世界の どの地域に あるかな？",
          country.name + "は世界のどの地域に位置する？"
        ),
        options: shuffleArray(
          [{ text: formatRegionForMode(country.region), isCorrect: true }].concat(
            dummyRegions.map(function (r) {
              return { text: formatRegionForMode(r), isCorrect: false };
            })
          )
        ),
        explanation: pickText(
          cName + " は 「" + formatRegionForMode(country.region) + "」 に ある くに だよ！",
          cName + "は「" + country.region + "」にある国です。",
          country.name + "は「" + country.region + "」地域に位置する国です。"
        )
      });
    }

    return shuffleArray(candidates).slice(0, targetCount);
  }

  /* ----------------------------------------------------------------------
     3問連続ステップバーのHTML生成
     ---------------------------------------------------------------------- */
  function buildStepBarHtml(totalSteps, clearedCount, currentStepIdx) {
    let html = '<div class="souvenir-step-bar" aria-label="連続正解の進みぐあい">';
    for (let i = 0; i < totalSteps; i++) {
      const isDone = i < clearedCount;
      const isCurrent = i === currentStepIdx && !isDone;
      const cls = isDone ? "is-done" : isCurrent ? "is-current" : "";
      html += '<span class="souvenir-step-dot ' + cls + '">' + (i + 1) + "</span>";
      if (i < totalSteps - 1) {
        html += '<span class="souvenir-step-line ' + (i < clearedCount ? "is-done" : "") + '"></span>';
      }
    }
    html += "</div>";
    return html;
  }

  /* ----------------------------------------------------------------------
     詳細モーダル描画 ＋ 3問連続「おみやげ ゲットクイズ」コントローラ
     ---------------------------------------------------------------------- */
  function renderCountryDetailModal(country, profileData, callbacks) {
    const modal = document.getElementById("modal-country-detail");
    const body = document.getElementById("country-detail-modal-body");
    if (!modal || !body || !country || !global.TroccoReport) return;

    const data = profileData || {};
    const cb = callbacks || {};
    const stampsMap = data.stamps || {};
    const souvenirsMap = data.souvenirs || {};
    const st = normalizeStampRecord(stampsMap[country.code]);
    let hasSouvenir = Boolean(st.souvenir || souvenirsMap[country.code]);
    const souvenirName = getSouvenirTitle(country);

    let quizSet = [];
    let currentIdx = 0;

    body.innerHTML =
      '<div id="souvenir-unlock-area"></div>' +
      '<div id="country-detail-card-wrap">' +
      global.TroccoReport.renderCountryCardHtml(country, {
        progress: stampsMap[country.code] || null
      }) +
      "</div>";

    const unlockArea = document.getElementById("souvenir-unlock-area");
    const detailWrap = document.getElementById("country-detail-card-wrap");

    function renderStatusBanner() {
      if (!unlockArea || !detailWrap) return;
      detailWrap.hidden = false;

      if (hasSouvenir) {
        unlockArea.innerHTML =
          '<div class="souvenir-unlock-banner is-owned">' +
          '<span class="stamp-badge stamp-souvenir">' +
          escapeHtml(pickText("おみやげ ゲットずみ", "おみやげ獲得済み", "お土産獲得済み")) +
          "</span>" +
          '<h4 class="souvenir-unlock-title">' +
          escapeHtml(country.name) +
          pickText(" の おみやげ：「", "のご当地おみやげ：「", "のご当地お土産：「") +
          escapeHtml(souvenirName) +
          "」</h4>" +
          '<p class="souvenir-unlock-note">' +
          escapeHtml(
            pickText(
              "パスポートの おみやげコーナーに ならんでいるよ！",
              "パスポートの「獲得お土産ギャラリー」に登録されています。",
              "パスポートの「獲得お土産ギャラリー」に登録されています。"
            )
          ) +
          "</p>" +
          "</div>";
        return;
      }

      const tagLabel = pickText("おみやげ まだ", "おみやげ 未解放", "お土産 未解放");
      const headLabel =
        country.name +
        pickText(
          " の おみやげを ゲットしよう！",
          "のおみやげを ゲットしよう！",
          "のご当地お土産を解放しよう"
        );
      const startBtnLabel = pickText(
        "3もん れんぞくクイズに ちょうせん",
        "3問連続クイズに挑戦する",
        "3問連続お土産クイズに挑戦"
      );
      const hintLabel = pickText(
        "したの くにの データを よんでから ちょうせん してみよう！ 3もん れんぞく せいかい すると おみやげが もらえるよ。",
        "下のデータを読んでから挑戦してみよう！ 3問連続で正解すると、その場でおみやげがもらえます。",
        "下の詳細データを確認してから挑戦し、3問連続正解するとご当地お土産が解放されます。"
      );

      unlockArea.innerHTML =
        '<div class="souvenir-unlock-banner">' +
        '<div class="souvenir-unlock-header">' +
        "<div>" +
        '<span class="reward-tag">' + escapeHtml(tagLabel) + "</span>" +
        '<h4 class="souvenir-unlock-title">' + escapeHtml(headLabel) + "</h4>" +
        "</div>" +
        '<button type="button" id="btn-start-souvenir-quiz" class="primary-launch-btn" style="width:auto;min-height:46px;font-size:16px;padding:10px 18px;">' +
        escapeHtml(startBtnLabel) +
        "</button>" +
        "</div>" +
        '<p class="souvenir-unlock-note">' + escapeHtml(hintLabel) + "</p>" +
        "</div>";

      const startBtn = document.getElementById("btn-start-souvenir-quiz");
      if (startBtn) {
        startBtn.onclick = function () {
          if (global.TroccoAudio) global.TroccoAudio.playClick();
          startNewChallenge();
        };
      }
    }

    function startNewChallenge() {
      quizSet = buildSouvenirQuizSet(country, SOUVENIR_STREAK_GOAL);
      currentIdx = 0;
      if (!quizSet.length) {
        if (typeof cb.onNotify === "function") {
          cb.onNotify("クイズの作成に失敗しました。");
        }
        return;
      }
      renderCurrentQuestion();
    }

    function renderCurrentQuestion() {
      if (!unlockArea || !detailWrap) return;
      const quiz = quizSet[currentIdx];
      if (!quiz) {
        renderStatusBanner();
        return;
      }

      /* カンニング防止のため詳細データを一時的に隠す */
      detailWrap.hidden = true;

      const totalSteps = quizSet.length;
      const stepLabel = pickText(
        "だい" + (currentIdx + 1) + "もん ／ " + totalSteps + "もん",
        "第" + (currentIdx + 1) + "問 ／ 全" + totalSteps + "問",
        "第" + (currentIdx + 1) + "問 ／ 全" + totalSteps + "問"
      );
      const backLabel = pickText(
        "くにの データに もどる",
        "詳細データにもどる",
        "詳細データに戻る"
      );

      unlockArea.innerHTML =
        '<div class="souvenir-quiz-box">' +
        '<div class="souvenir-quiz-topbar">' +
        '<div class="souvenir-quiz-country">' +
        '<img class="souvenir-quiz-flag" src="' + escapeHtml(country.flagUrl) + '" alt="' + escapeHtml(country.name) + '" />' +
        '<span class="souvenir-quiz-country-name">' + escapeHtml(country.name) + "</span>" +
        "</div>" +
        '<div id="souvenir-step-bar-wrap">' +
        buildStepBarHtml(totalSteps, currentIdx, currentIdx) +
        "</div>" +
        "</div>" +
        '<div class="souvenir-quiz-meta">' +
        '<span class="souvenir-quiz-step-label">' + escapeHtml(stepLabel) + "</span>" +
        '<span class="souvenir-quiz-genre">' + escapeHtml(quiz.badge) + "</span>" +
        "</div>" +
        '<h4 class="souvenir-quiz-question">' + escapeHtml(quiz.question) + "</h4>" +
        '<div class="souvenir-quiz-options">' +
        quiz.options
          .map(function (opt, idx) {
            return (
              '<button type="button" class="souvenir-quiz-option" data-opt-index="' +
              idx +
              '">' +
              '<span class="souvenir-opt-num">' + (idx + 1) + "</span>" +
              '<span class="souvenir-opt-text">' + escapeHtml(opt.text) + "</span>" +
              "</button>"
            );
          })
          .join("") +
        "</div>" +
        '<div id="souvenir-quiz-feedback-area"></div>' +
        '<div class="souvenir-quiz-footer" id="souvenir-quiz-cancel-row">' +
        '<button type="button" id="btn-souvenir-quiz-cancel" class="souvenir-back-link">' +
        escapeHtml(backLabel) +
        "</button>" +
        "</div>" +
        "</div>";

      const cancelBtn = document.getElementById("btn-souvenir-quiz-cancel");
      if (cancelBtn) {
        cancelBtn.onclick = function () {
          renderStatusBanner();
        };
      }

      const optionBtns = unlockArea.querySelectorAll(".souvenir-quiz-option");
      const feedbackArea = document.getElementById("souvenir-quiz-feedback-area");
      const cancelRow = document.getElementById("souvenir-quiz-cancel-row");
      const stepBarWrap = document.getElementById("souvenir-step-bar-wrap");
      let answered = false;

      optionBtns.forEach(function (btn) {
        btn.onclick = function () {
          if (answered) return;
          answered = true;
          const chosenIdx = Number(btn.getAttribute("data-opt-index"));
          const chosenOpt = quiz.options[chosenIdx];
          const isCorrect = Boolean(chosenOpt && chosenOpt.isCorrect);

          optionBtns.forEach(function (b, i) {
            b.disabled = true;
            if (quiz.options[i] && quiz.options[i].isCorrect) {
              b.classList.add("is-correct");
            } else if (i === chosenIdx) {
              b.classList.add("is-wrong");
            }
          });

          if (cancelRow) cancelRow.hidden = true;

          if (isCorrect) {
            const clearedNow = currentIdx + 1;
            if (stepBarWrap) {
              stepBarWrap.innerHTML = buildStepBarHtml(totalSteps, clearedNow, clearedNow);
            }

            /* 3問連続正解を達成！ */
            if (clearedNow >= totalSteps) {
              hasSouvenir = true;
              if (global.TroccoAudio) {
                if (typeof global.TroccoAudio.playClearFanfare === "function") {
                  global.TroccoAudio.playClearFanfare();
                } else {
                  global.TroccoAudio.playCorrect(3);
                }
              }
              if (typeof cb.onUnlockSouvenir === "function") {
                cb.onUnlockSouvenir(country.code, null);
              }

              if (feedbackArea) {
                const winBadge = pickText(
                  "3もん れんぞく せいかい！ おみやげ ゲット！",
                  "3問連続正解！ おみやげを ゲットしました！",
                  "3問連続正解達成！ ご当地お土産を解放しました"
                );
                const winBtn = pickText(
                  "くにの データを みる",
                  "詳細データを見る",
                  "詳細データを見る"
                );

                feedbackArea.innerHTML =
                  '<div class="souvenir-quiz-feedback is-clear">' +
                  '<span class="reward-tag">' + escapeHtml(winBadge) + "</span>" +
                  '<h4 class="souvenir-unlock-title">' +
                  escapeHtml(country.name) +
                  "「" +
                  escapeHtml(souvenirName) +
                  "」</h4>" +
                  '<p class="souvenir-unlock-note">' + escapeHtml(quiz.explanation) + "</p>" +
                  '<div class="souvenir-quiz-actions">' +
                  '<button type="button" id="btn-souvenir-view-detail" class="primary-launch-btn" style="width:auto;min-height:44px;font-size:16px;padding:8px 18px;">' +
                  escapeHtml(winBtn) +
                  "</button>" +
                  "</div>" +
                  "</div>";

                const viewBtn = document.getElementById("btn-souvenir-view-detail");
                if (viewBtn) {
                  viewBtn.onclick = function () {
                    renderStatusBanner();
                  };
                }
              }
              return;
            }

            /* 1問目・2問目正解 → 次の問題へ */
            if (global.TroccoAudio) global.TroccoAudio.playCorrect(clearedNow);
            const remain = totalSteps - clearedNow;
            const nextBadge = pickText(
              "せいかい！ あと " + remain + "もん！",
              "正解！ あと " + remain + "問でおみやげゲット！",
              "正解！（" + clearedNow + " / " + totalSteps + "問連続）"
            );
            const nextBtnLabel =
              remain === 1
                ? pickText("さいごの もんだいへ（だい3もん）", "最後の問題へ（第3問）", "最終問題へ進む（第3問）")
                : pickText("つぎの もんだいへ（だい" + (clearedNow + 1) + "もん）", "次の問題へ（第" + (clearedNow + 1) + "問）", "次の問題へ進む（第" + (clearedNow + 1) + "問）");

            if (feedbackArea) {
              feedbackArea.innerHTML =
                '<div class="souvenir-quiz-feedback is-correct">' +
                '<strong style="color:#15803d;">' + escapeHtml(nextBadge) + "</strong>" +
                '<p class="souvenir-unlock-note">' + escapeHtml(quiz.explanation) + "</p>" +
                '<div class="souvenir-quiz-actions">' +
                '<button type="button" id="btn-souvenir-next-q" class="primary-launch-btn" style="width:auto;min-height:44px;font-size:16px;padding:8px 18px;">' +
                escapeHtml(nextBtnLabel) +
                "</button>" +
                "</div>" +
                "</div>";

              const nextBtn = document.getElementById("btn-souvenir-next-q");
              if (nextBtn) {
                nextBtn.onclick = function () {
                  if (global.TroccoAudio) global.TroccoAudio.playClick();
                  currentIdx += 1;
                  renderCurrentQuestion();
                };
              }
            }
          } else {
            /* 不正解 → 連続正解リセット */
            if (global.TroccoAudio) global.TroccoAudio.playWrong();
            if (feedbackArea) {
              const loseTitle = pickText(
                "おしい！ 3もん れんぞく せいかいで おみやげ ゲットだよ",
                "おしい！ 不正解です（3問連続正解でおみやげゲット）",
                "不正解です。3問連続正解でお土産が解放されます。"
              );
              const readBtnLabel = pickText(
                "くにの データを よみなおす",
                "詳細データを読み直す",
                "詳細データを読み直す"
              );
              const retryBtnLabel = pickText(
                "1もんめから もういちど",
                "1問目からもう一度挑戦",
                "最初から再挑戦（3問）"
              );

              feedbackArea.innerHTML =
                '<div class="souvenir-quiz-feedback is-wrong">' +
                '<strong style="color:#b91c1c;">' + escapeHtml(loseTitle) + "</strong>" +
                '<p class="souvenir-unlock-note">' + escapeHtml(quiz.explanation) + "</p>" +
                '<div class="souvenir-quiz-actions">' +
                '<button type="button" id="btn-souvenir-read-again" class="secondary-nav-btn">' +
                escapeHtml(readBtnLabel) +
                "</button>" +
                '<button type="button" id="btn-souvenir-retry" class="primary-launch-btn" style="width:auto;min-height:44px;font-size:16px;padding:8px 18px;">' +
                escapeHtml(retryBtnLabel) +
                "</button>" +
                "</div>" +
                "</div>";

              const readBtn = document.getElementById("btn-souvenir-read-again");
              if (readBtn) {
                readBtn.onclick = function () {
                  renderStatusBanner();
                };
              }
              const retryBtn = document.getElementById("btn-souvenir-retry");
              if (retryBtn) {
                retryBtn.onclick = function () {
                  if (global.TroccoAudio) global.TroccoAudio.playClick();
                  startNewChallenge();
                };
              }
            }
          }
        };
      });
    }

    renderStatusBanner();
    modal.hidden = false;
  }

  /* ----------------------------------------------------------------------
     パスポート図鑑画面全体のコントローラ
     ---------------------------------------------------------------------- */
  let currentSubtab = "countries";

  function renderPassportScreen(profileData, callbacks) {
    const data = profileData || {};
    const cb = callbacks || {};
    const stampsMap = data.stamps || {};
    const souvenirsMap = data.souvenirs || {};
    const glossaryIds = data.unlockedGlossary || [];

    const summaryGrid = document.getElementById("passport-summary-grid");
    const countriesGrid = document.getElementById("passport-country-grid");
    const souvenirsGrid = document.getElementById("souvenir-gallery-grid");
    const glossaryGrid = document.getElementById("glossary-list-grid");

    const filterBar = document.getElementById("passport-filter-bar");
    const tabCountries = document.getElementById("passport-tab-countries");
    const tabSouvenirs = document.getElementById("passport-tab-souvenirs");
    const tabGlossary = document.getElementById("passport-tab-glossary");

    const searchInput = document.getElementById("passport-search-input");
    const regionFilter = document.getElementById("passport-region-filter");
    const climateFilter = document.getElementById("passport-climate-filter");
    const tagFilter = document.getElementById("passport-tag-filter");

    renderRegionSummary(summaryGrid, stampsMap);

    function applyCountryFilters() {
      renderCountriesGrid(
        countriesGrid,
        stampsMap,
        {
          query: searchInput ? searchInput.value : "",
          region: regionFilter ? regionFilter.value : "ALL",
          climate: climateFilter ? climateFilter.value : "ALL",
          tag: tagFilter ? tagFilter.value : "ALL"
        },
        cb.onSelectCountry,
        souvenirsMap
      );
    }

    function switchSubtab(subtab) {
      currentSubtab = subtab;
      if (tabCountries) tabCountries.classList.toggle("is-active", subtab === "countries");
      if (tabSouvenirs) tabSouvenirs.classList.toggle("is-active", subtab === "souvenirs");
      if (tabGlossary) tabGlossary.classList.toggle("is-active", subtab === "glossary");

      if (filterBar) filterBar.hidden = subtab !== "countries";
      if (countriesGrid) countriesGrid.hidden = subtab !== "countries";
      if (souvenirsGrid) souvenirsGrid.hidden = subtab !== "souvenirs";
      if (glossaryGrid) glossaryGrid.hidden = subtab !== "glossary";

      if (subtab === "countries") {
        applyCountryFilters();
      } else if (subtab === "souvenirs") {
        renderSouvenirsGrid(souvenirsGrid, stampsMap, souvenirsMap, cb.onSelectCountry);
      } else if (subtab === "glossary") {
        renderGlossaryGrid(glossaryGrid, glossaryIds, cb.onOpenGlossary);
      }
    }

    if (tabCountries) {
      tabCountries.onclick = function () {
        switchSubtab("countries");
      };
    }
    if (tabSouvenirs) {
      tabSouvenirs.onclick = function () {
        switchSubtab("souvenirs");
      };
    }
    if (tabGlossary) {
      tabGlossary.onclick = function () {
        switchSubtab("glossary");
      };
    }

    if (searchInput) searchInput.oninput = applyCountryFilters;
    if (regionFilter) regionFilter.onchange = applyCountryFilters;
    if (climateFilter) climateFilter.onchange = applyCountryFilters;
    if (tagFilter) tagFilter.onchange = applyCountryFilters;

    switchSubtab(currentSubtab);
  }

  global.TroccoPassport = {
    LANDLOCKED_CODES: LANDLOCKED_CODES,
    ISLAND_CODES: ISLAND_CODES,
    EQUATOR_CODES: EQUATOR_CODES,
    MICROSTATE_CODES: MICROSTATE_CODES,
    normalizeStampRecord: normalizeStampRecord,
    isCountryUnlocked: isCountryUnlocked,
    computeProgressStats: computeProgressStats,
    renderCountryDetailModal: renderCountryDetailModal,
    renderPassportScreen: renderPassportScreen
  };
})(window);
