/* ==========================================================================
   js/report.js
   トロッコアドベンチャー：ワールドフラッグ197
   地理学習レポート・ミニ世界地図SVG・ケッペン5大気候帯バッジ・面積比較エンジン
   ※絵文字完全禁止・メイリオ最優先・全文字16px以上対応
   ========================================================================== */

(function (global) {
  "use strict";

  const JAPAN_AREA_KM2 = 377975;

  /* 全197カ国の概算国土面積（単位：km2） */
  const COUNTRY_AREA_KM2 = {
    jp: 377975, kr: 100210, cn: 9596961, mn: 1564116, kp: 120538,
    th: 513120, vn: 331212, ph: 300000, id: 1904569, my: 330803,
    sg: 728, mm: 676578, kh: 181035, la: 236800, bn: 5765,
    tl: 14874, in: 3287263, pk: 881913, bd: 148460, lk: 65610,
    np: 147181, bt: 38394, mv: 300, kz: 2724900, uz: 447400,
    kg: 199951, tj: 143100, tm: 488100, ge: 69700, am: 29743,
    az: 86600, af: 652230, ir: 1648195, iq: 438317, sa: 2149690,
    ae: 83600, qa: 11586, kw: 17818, bh: 778, om: 309500,
    ye: 527968, jo: 89342, il: 22072, lb: 10452, sy: 185180,
    tr: 783562, cy: 9251, gb: 242495, fr: 551695, de: 357022,
    it: 301340, es: 505990, pt: 92212, nl: 41543, be: 30528,
    lu: 2586, ch: 41285, at: 83871, ie: 70273, gr: 131957,
    se: 450295, no: 323802, dk: 43094, fi: 338424, is: 103000,
    ee: 45227, lv: 64589, lt: 65300, pl: 312696, cz: 78865,
    sk: 49035, hu: 93028, ro: 238397, bg: 110879, ua: 603500,
    by: 207600, md: 33846, ru: 17098242, hr: 56594, si: 20273,
    rs: 88361, ba: 51197, me: 13812, mk: 25713, al: 28748,
    xk: 10887, mt: 316, mc: 2.02, sm: 61, va: 0.44,
    li: 160, ad: 468, us: 9833517, ca: 9984670, mx: 1964375,
    gt: 108889, bz: 22966, hn: 112492, sv: 21041, ni: 130373,
    cr: 51100, pa: 75417, cu: 109884, jm: 10991, ht: 27750,
    do: 48671, bs: 13943, tt: 5130, bb: 430, lc: 616,
    vc: 389, gd: 344, ag: 442, dm: 751, kn: 261,
    br: 8515767, ar: 2780400, cl: 756102, pe: 1285216, py: 406752,
    co: 1141748, ec: 276841, ve: 916445, bo: 1098581, uy: 176215,
    gy: 214969, sr: 163820, au: 7692024, nz: 270467, pg: 462840,
    fj: 18274, sb: 28896, vu: 12189, ws: 2842, to: 747,
    fm: 702, pw: 459, mh: 181, ki: 811, tv: 26,
    nr: 21, ck: 236, nu: 260, eg: 1002450, ma: 446550,
    dz: 2381741, tn: 163610, ly: 1759540, sd: 1861484, ss: 644329,
    et: 1104300, er: 117600, dj: 23200, so: 637657, ke: 580367,
    tz: 945087, ug: 241038, rw: 26338, bi: 27834, mg: 587041,
    za: 1221037, na: 825615, bw: 581730, ls: 30355, sz: 17364,
    zw: 390757, zm: 752618, mw: 118484, mz: 801590, mu: 2040,
    sc: 459, km: 1862, ao: 1246700, cd: 2344858, cg: 342000,
    ga: 267668, gq: 28051, cm: 475442, cf: 622984, st: 964,
    td: 1284000, ng: 923768, gh: 238533, ci: 322463, sn: 196722,
    ml: 1240192, bf: 274222, gn: 245857, tg: 56785, bj: 114763,
    ne: 1267000, gw: 36125, sl: 71740, lr: 111369, gm: 11295,
    cv: 4033, mr: 1030700
  };

  /* ケッペン5大気候帯メタ情報 */
  const CLIMATE_GROUPS = {
    A: { code: "A", label: "熱帯（A）", cssClass: "climate-A" },
    B: { code: "B", label: "乾燥帯（B）", cssClass: "climate-B" },
    C: { code: "C", label: "温帯（C）", cssClass: "climate-C" },
    D: { code: "D", label: "亜寒帯・冷帯（D）", cssClass: "climate-D" },
    E: { code: "E", label: "寒帯（E）", cssClass: "climate-E" }
  };

  /* ケッペン記号別の夏・冬体感イメージ */
  const KOPPEN_FEELINGS = {
    Af: "1年じゅう真夏のように蒸し暑く、午後になるとバケツをひっくり返したような激しい雨（スコール）が毎日ように降ります。",
    Am: "1年じゅう暑く、季節風（モンスーン）が吹く雨季にはものすごい量の大雨が降り、短い乾季があります。",
    Aw: "1年じゅう気温が高く、雨がたっぷり降る「雨季」と、草が枯れてからからに乾く「乾季」がはっきり分かれます。",
    BWh: "昼は太陽が照りつけて40度を超える猛暑になりますが、夜は熱が逃げて急激に冷え込み、1年じゅう雨がほとんど降りません。",
    BWk: "雨がほとんど降らない砂漠ですが、緯度や標高が高いため夏は暑く、冬は氷点下まで厳しく冷え込みます。",
    BSh: "砂漠のまわりに広がる半乾燥の気候で、1年のうちわずかな期間だけ雨が降り、短い草が生えるステップになります。",
    BSk: "雨が少なく乾燥した草原（ステップ）が広がり、夏と冬の気温差がとても大きく、冬は厳しい寒さになります。",
    Cfa: "日本と同じように四季がはっきりしており、夏は蒸し暑く雨が多く、冬は比較的おだやかで過ごしやすい気候です。",
    Cfb: "偏西風と暖流のおかげで、夏はカラッと涼しく、冬も緯度のわりには凍えるほど寒くならない1年じゅう穏やかな気候です。",
    Cfc: "高緯度のため夏でもひんやりと涼しく、冬は曇りや雨の日が多いものの極端な氷点下にはなりにくい気候です。",
    Csa: "夏は太陽が照りつけてカラッと乾燥し、冬は温暖でしとしとと雨が降る地中海性気候です。",
    Csb: "夏は乾燥して爽やかに晴れわたり、冬は穏やかで雨が降る、とても過ごしやすい地中海性気候です。",
    Cwa: "夏は季節風の影響で高温多湿になり雨が多く、冬は晴れて乾燥し涼しくなる気候です。",
    Cwb: "標高が高いため、夏でも日本の春のように爽やかで過ごしやすく、冬は晴れて乾燥する高山気候に近い温帯です。",
    Dfa: "夏は30度近くまで暑くなりますが、冬は雪が降り氷点下になるなど、夏と冬の気温差がとても大きい気候です。",
    Dfb: "夏は短く爽やかで過ごしやすく、冬は長く厳しい寒さとなり、針葉樹の森と雪景色が広がります。",
    Dfc: "短い夏のあとすぐに長い冬が訪れ、冬は氷点下20度以下まで冷え込み、地下には永久凍土が広がります。",
    Dsa: "夏は暑く乾燥し、冬は厳しい寒さと雪に見舞われる内陸の大陸性気候です。",
    Dsb: "山岳地帯に多く、夏は涼しく乾燥し、冬は寒さが厳しく雪が積もります。",
    Dwa: "夏は季節風で蒸し暑く雨が降り、冬はシベリアからの冷たい風でからからに乾燥して極寒になります。",
    ET: "最も暖かい夏でも平均気温が10度に届かず、コケや地衣類しか育たないツンドラの寒帯です。",
    EF: "1年じゅう気温が0度以下で、大地が厚い氷と雪（氷雪気候）に閉ざされています。"
  };

  /* 一次産品・鉱産物の身近な製品言い換え辞書 */
  const PRODUCT_TRANSLATIONS = [
    {
      keywords: ["カカオ"],
      text: "カカオ豆は、私たちが食べるチョコレートやココアの原料として日本へたくさん輸入されています。"
    },
    {
      keywords: ["コバルト", "リチウム"],
      text: "コバルトやリチウムなどのレアメタルは、スマートフォンやタブレット、電気自動車の充電池（バッテリー）に欠かせない材料です。"
    },
    {
      keywords: ["ボーキサイト", "アルミニウム", "アルミ"],
      text: "ボーキサイトから作られるアルミニウムは、1円玉やジュースの空き缶、新幹線や飛行機のボディに使われています。"
    },
    {
      keywords: ["鉄鉱石", "石炭", "鉄鋼"],
      text: "鉄鉱石と石炭は、日本の製鉄所で鉄に変えられ、自動車やビル、橋、鉄道のレールを作る材料になります。"
    },
    {
      keywords: ["原油", "天然ガス", "LNG", "石油"],
      text: "原油や天然ガスは、発電所で電気をつくったり、ガソリンやプラスチック製品、化学繊維の衣服をつくったりするエネルギー源です。"
    },
    {
      keywords: ["パーム油", "油ヤシ"],
      text: "パーム油は、ポテトチップスなどのスナック菓子、アイスクリーム、石けんやシャンプーの原料として身近に使われています。"
    },
    {
      keywords: ["天然ゴム", "ゴム"],
      text: "天然ゴムは、自動車や自転車のタイヤ、運動靴の靴底、輪ゴムなどの材料として日本の工場でも活躍しています。"
    },
    {
      keywords: ["リン鉱石"],
      text: "リン鉱石は、野菜やお米を大きく育てる農業用の「肥料（ひりょう）」を作るために欠かせない資源です。"
    },
    {
      keywords: ["銅"],
      text: "銅は電気をとてもよく通すため、家電製品のコードやスマートフォンの基盤、10円玉の材料として使われています。"
    },
    {
      keywords: ["プラチナ", "白金", "レアメタル"],
      text: "プラチナ（白金）などの希少金属は、自動車の排ガスをきれいにする装置やパソコン部品、指輪などの宝飾品に使われます。"
    },
    {
      keywords: ["ウラン"],
      text: "ウランは、原子力発電所でたくさんの電気を生み出すための燃料として利用されるエネルギー資源です。"
    },
    {
      keywords: ["綿花", "綿織物", "衣類", "衣料品", "スニーカー"],
      text: "綿花や衣料品は、私たちが毎日着ているTシャツやジーンズ、スニーカーとして日本のお店にも並んでいます。"
    },
    {
      keywords: ["コーヒー"],
      text: "収穫されたコーヒー豆は船で日本へ運ばれ、喫茶店やコンビニのコーヒー、缶コーヒーとして飲まれています。"
    },
    {
      keywords: ["木材", "パルプ", "森林"],
      text: "木材やパルプは、ノートや教科書、ダンボール箱、住宅の柱や家具の材料として私たちの生活を支えています。"
    },
    {
      keywords: ["小麦", "大豆", "トウモロコシ"],
      text: "小麦・大豆・トウモロコシは、パンやうどん、しょうゆや豆腐、さらに牛や鶏を育てるエサとして日本の食卓に直結しています。"
    },
    {
      keywords: ["タコ", "マグロ", "カツオ", "サーモン", "エビ", "水産物"],
      text: "とれた魚介類は冷凍船などで日本へ運ばれ、お寿司のネタやたこ焼き、スーパーのお刺身として食卓に並びます。"
    }
  ];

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

  function toRichHtml(text) {
    const clean = stripEmoji(text);
    if (global.GlossaryHelper && typeof global.GlossaryHelper.renderRichText === "function") {
      return global.GlossaryHelper.renderRichText(clean);
    }
    return escapeHtml(clean);
  }

  /* ----------------------------------------------------------------------
     日本との面積比較テキスト生成
     ---------------------------------------------------------------------- */
  function buildJapanAreaComparison(code) {
    if (code === "jp") {
      return "約37.8万平方キロメートル（基準となる日本の国土面積です）。";
    }
    const area = COUNTRY_AREA_KM2[code];
    if (!area) {
      return "日本の国土（約37.8万平方キロメートル）と比べると地域ごとに広さが異なります。";
    }

    const ratio = area / JAPAN_AREA_KM2;
    let compareStr = "";

    if (ratio >= 1.8) {
      compareStr = "日本の約" + Math.round(ratio) + "倍の広さがあります。";
    } else if (ratio >= 1.15) {
      compareStr = "日本の約" + ratio.toFixed(1) + "倍の広さがあります。";
    } else if (ratio >= 0.85) {
      compareStr = "日本とほぼ同じくらいの広さです。";
    } else if (ratio >= 0.15) {
      const denom = Math.max(2, Math.round(1 / ratio));
      compareStr = "日本の約" + denom + "分の1の広さです。";
    } else if (area >= 2000) {
      const tokyoRatio = (area / 2194).toFixed(1);
      compareStr = "日本の約" + Math.round(1 / ratio) + "分の1（東京都の約" + tokyoRatio + "倍）の広さです。";
    } else if (area >= 500) {
      compareStr = "東京23区（約627平方キロメートル）とほぼ同じくらいの小さな国です。";
    } else if (area >= 10) {
      compareStr = "日本の小さな市や町と変わらない面積のミニ国家です。";
    } else {
      compareStr = "東京ディズニーランドや皇居ほどの面積しかない世界最小クラスのミニ国家です。";
    }

    const formattedArea =
      area >= 10000
        ? "約" + (area / 10000).toFixed(1) + "万平方キロメートル"
        : "約" + area.toLocaleString() + "平方キロメートル";

    return formattedArea + "（" + compareStr + "）";
  }

  /* ----------------------------------------------------------------------
     ケッペン気候区分バッジ＆体感テキスト生成
     ---------------------------------------------------------------------- */
  function getClimateDetails(country) {
    const rawCode = String(country.koppen || "Cfa").trim();
    const majorLetter = rawCode.charAt(0).toUpperCase();
    const group = CLIMATE_GROUPS[majorLetter] || CLIMATE_GROUPS.C;
    const feeling =
      KOPPEN_FEELINGS[rawCode] ||
      "地域や標高によって気温と降水量が変化し、その土地ならではの自然環境をつくっています。";

    return {
      koppenCode: rawCode,
      groupLabel: group.label,
      cssClass: group.cssClass,
      climateName: stripEmoji(country.climate),
      feelingText: feeling
    };
  }

  /* ----------------------------------------------------------------------
     主要輸出品の身近な製品言い換え生成
     ---------------------------------------------------------------------- */
  function buildProductExplanation(country) {
    const prod = stripEmoji(country.product);
    const matchedNotes = [];

    PRODUCT_TRANSLATIONS.forEach(function (rule) {
      const hit = rule.keywords.some(function (kw) {
        return prod.indexOf(kw) !== -1;
      });
      if (hit && matchedNotes.length < 2) {
        matchedNotes.push(rule.text);
      }
    });

    if (matchedNotes.length === 0) {
      matchedNotes.push(
        "これらの一次産品や特産物は、世界の貿易を通じて日本のスーパーや工場にも届けられ、私たちの毎日のくらしとつながっています。"
      );
    }

    return {
      productList: prod,
      kidFriendlyText: matchedNotes.join(" ")
    };
  }

  /* ----------------------------------------------------------------------
     ミニ世界地図SVG生成（大陸シルエット＋赤道＋ターゲットピン位置）
     ---------------------------------------------------------------------- */
  function buildMiniWorldMapSvg(country) {
    const px = Number(country.mapX || 50).toFixed(1);
    const py = Number(country.mapY || 50).toFixed(1);
    const latLabel =
      country.lat >= 0
        ? "北緯" + Math.abs(country.lat).toFixed(1) + "度"
        : "南緯" + Math.abs(country.lat).toFixed(1) + "度";
    const lonLabel =
      country.lon >= 0
        ? "東経" + Math.abs(country.lon).toFixed(1) + "度"
        : "西経" + Math.abs(country.lon).toFixed(1) + "度";

    return (
      '<svg class="mini-world-map" viewBox="0 0 200 100" role="img" aria-label="' +
      escapeHtml(country.name + "の世界地図上の位置（" + latLabel + "・" + lonLabel + "）") +
      '">' +
      /* 海の背景 */
      '<rect x="0" y="0" width="200" height="100" fill="#dbeafe" />' +
      /* 緯線・経線グリッド */
      '<line x1="0" y1="25" x2="200" y2="25" stroke="#bfdbfe" stroke-width="0.6" />' +
      '<line x1="0" y1="75" x2="200" y2="75" stroke="#bfdbfe" stroke-width="0.6" />' +
      '<line x1="100" y1="0" x2="100" y2="100" stroke="#bfdbfe" stroke-width="0.6" />' +
      /* 赤道（緯度0度） */
      '<line x1="0" y1="50" x2="200" y2="50" stroke="#f59e0b" stroke-width="0.9" stroke-dasharray="3,2" />' +
      /* 大陸シルエット（正距円筒図法 200x100 スケール） */
      '<g fill="#86efac" stroke="#15803d" stroke-width="0.7">' +
      /* 北アメリカ */
      '<polygon points="14,14 54,12 62,24 48,38 42,46 34,42 26,30 16,24" />' +
      /* グリーンランド */
      '<polygon points="66,6 84,6 80,17 65,16" />' +
      /* 南アメリカ */
      '<polygon points="55,48 72,54 76,68 64,88 57,86 53,64" />' +
      /* ヨーロッパ */
      '<polygon points="92,15 116,13 120,27 104,31 91,28" />' +
      /* アフリカ */
      '<polygon points="91,33 114,33 123,49 114,72 103,72 95,52 88,44" />' +
      /* アジア・ユーラシア */
      '<polygon points="118,13 184,15 182,36 164,46 146,48 134,46 122,36 116,27" />' +
      /* インドネシア・日本周辺島嶼 */
      '<rect x="156" y="51" width="16" height="4" rx="1" />' +
      '<rect x="175" y="27" width="4" height="8" rx="1" />' +
      /* オーストラリア・ニュージーランド */
      '<polygon points="158,62 181,62 183,76 162,78 156,70" />' +
      '<rect x="187" y="76" width="4" height="7" rx="1" />' +
      /* 南極大陸 */
      '<rect x="0" y="94" width="200" height="6" fill="#f8fafc" stroke="#94a3b8" />' +
      "</g>" +
      /* ターゲット国のピンマーカー */
      '<circle cx="' + px + '" cy="' + py + '" r="6.5" fill="rgba(220,38,38,0.28)" />' +
      '<circle cx="' + px + '" cy="' + py + '" r="3.4" fill="#dc2626" stroke="#ffffff" stroke-width="1.2" />' +
      "</svg>"
    );
  }

  /* ----------------------------------------------------------------------
     1カ国ごとの地理学習カードHTML生成（4セクション完全構成）
     ---------------------------------------------------------------------- */
  function renderCountryCardHtml(country, opts) {
    const options = opts || {};
    const isWrong = Boolean(options.isWrong);
    const chosenCountry = options.chosenCountry || null;
    const comparisonNote = options.comparisonNote || "";
    const progress = options.progress || null;

    const climate = getClimateDetails(country);
    const productInfo = buildProductExplanation(country);
    const areaText = buildJapanAreaComparison(country.code);
    const latText =
      country.lat >= 0
        ? "北緯" + Math.abs(country.lat).toFixed(1) + "度"
        : "南緯" + Math.abs(country.lat).toFixed(1) + "度";
    const lonText =
      country.lon >= 0
        ? "東経" + Math.abs(country.lon).toFixed(1) + "度"
        : "西経" + Math.abs(country.lon).toFixed(1) + "度";

    let html =
      '<article class="geo-card ' +
      (options.showResultBorder ? (isWrong ? "is-wrong" : "is-correct") : "") +
      '">';

    /* 誤答時は最上部に「正解の国旗 vs 選んだ国旗」の比較バナーを配置 */
    if (isWrong && chosenCountry) {
      const diffText =
        comparisonNote ||
        (global.TroccoQuiz
          ? global.TroccoQuiz.buildComparisonNote(country, chosenCountry)
          : stripEmoji(country.flagTip));

      html +=
        '<div class="geo-compare-banner">' +
        '<h4 class="geo-compare-heading">要チェック：正解の国旗と選んだ国旗の見分け方</h4>' +
        '<div class="compare-grid">' +
        '<div class="compare-item is-correct">' +
        '<span class="compare-role-tag">正解の国旗</span>' +
        '<img class="compare-flag" src="' + escapeHtml(country.flagUrl) + '" alt="' + escapeHtml(country.name) + '" />' +
        "<strong>" + escapeHtml(country.name) + "</strong>" +
        "<span>地域：" + escapeHtml(country.region) + " ／ 首都：" + escapeHtml(country.capital) + "</span>" +
        "</div>" +
        '<div class="compare-item is-wrong">' +
        '<span class="compare-role-tag">選んだ国旗</span>' +
        '<img class="compare-flag" src="' + escapeHtml(chosenCountry.flagUrl) + '" alt="' + escapeHtml(chosenCountry.name) + '" />' +
        "<strong>" + escapeHtml(chosenCountry.name) + "</strong>" +
        "<span>地域：" + escapeHtml(chosenCountry.region) + " ／ 首都：" + escapeHtml(chosenCountry.capital) + "</span>" +
        "</div>" +
        "</div>" +
        '<p class="compare-diff-note">' + toRichHtml(diffText) + "</p>" +
        "</div>";
    }

    /* カード上部：国旗・国名・基本バッジ */
    html +=
      '<div class="geo-card-header">' +
      '<img class="geo-card-flag" src="' + escapeHtml(country.flagUrl) + '" alt="' + escapeHtml(country.name + "の国旗") + '" />' +
      '<div class="geo-card-title-group">' +
      '<h3 class="geo-card-name">' + escapeHtml(country.name) + "（" + escapeHtml(country.kana) + "）</h3>" +
      '<div class="geo-card-meta-badges">' +
      '<span class="geo-tag-badge">地域：' + escapeHtml(country.region) + "</span>" +
      '<span class="geo-tag-badge">首都：' + escapeHtml(country.capital) + "</span>" +
      '<span class="geo-tag-badge">ステージ' + escapeHtml(String(country.stage)) + "</span>";

    if (progress) {
      if (progress.study) html += '<span class="stamp-badge stamp-blue">学習済</span>';
      if (progress.battle) html += '<span class="stamp-badge stamp-gold">本戦制覇</span>';
      if (progress.reverse) html += '<span class="stamp-badge stamp-star">逆トロッコ星</span>';
    }

    html += "</div></div></div>";

    /* 4セクション構成グリッド */
    html += '<div class="geo-card-grid">';

    /* (1) ミニ世界地図ピン位置・首都・地域・日本との面積比較 */
    html +=
      '<section class="geo-section">' +
      '<h4 class="geo-section-title">1. 世界のどこにある？日本との大きさ比較</h4>' +
      buildMiniWorldMapSvg(country) +
      '<p class="geo-section-body">' +
      "<strong>位置：</strong>" + escapeHtml(country.region) + "（" + escapeHtml(latText + "・" + lonLabelSafe(lonText)) + "／黄色の点線は赤道）<br />" +
      "<strong>首都：</strong>" + escapeHtml(country.capital) + "<br />" +
      "<strong>面積比較：</strong>" + escapeHtml(areaText) +
      "</p>" +
      "</section>";

    /* (2) ケッペン気候区分（記号と正式名称＋5大気候帯カラーバッジ＋夏冬の体感イメージ） */
    html +=
      '<section class="geo-section">' +
      '<h4 class="geo-section-title">2. ケッペン気候区分と季節の体感</h4>' +
      '<div class="climate-badge ' + escapeHtml(climate.cssClass) + '">' +
      "<span>" + escapeHtml(climate.groupLabel) + "</span>" +
      "<span>記号：" + escapeHtml(climate.koppenCode) + "</span>" +
      "</div>" +
      '<p class="geo-section-body"><strong>気候区分：</strong>' + toRichHtml(climate.climateName) + "</p>" +
      '<div class="climate-feeling-box"><strong>夏と冬の体感イメージ：</strong>' + toRichHtml(climate.feelingText) + "</div>" +
      "</section>";

    /* (3) 経済・主要輸出品（身近な製品言い換え＋日本とのつながり） */
    html +=
      '<section class="geo-section">' +
      '<h4 class="geo-section-title">3. 経済・主要輸出品と日本とのつながり</h4>' +
      '<p class="geo-section-body">' +
      "<strong>主な産業・輸出品：</strong>" + toRichHtml(productInfo.productList) + "<br />" +
      "<strong>身近な製品への言い換え：</strong>" + toRichHtml(productInfo.kidFriendlyText) +
      "</p>" +
      "</section>";

    /* (4) 国旗の由来・地理トリビア */
    html +=
      '<section class="geo-section">' +
      '<h4 class="geo-section-title">4. 国旗のデザインと地理トリビア</h4>' +
      '<p class="geo-section-body">' +
      "<strong>国旗のひみつ：</strong>" + toRichHtml(country.flagTip) + "<br />" +
      "<strong>地理トリビア：</strong>" + toRichHtml(country.trivia) +
      "</p>" +
      "</section>";

    html += "</div></article>";
    return html;
  }

  function lonLabelSafe(str) {
    return String(str || "");
  }

  /* ----------------------------------------------------------------------
     リザルト画面全体のレンダリングとイベント結線
     ---------------------------------------------------------------------- */
  function renderResultScreen(session, extras, callbacks) {
    const cb = callbacks || {};
    const extra = extras || {};
    const statusBadge = document.getElementById("result-status-badge");
    const scoreTitle = document.getElementById("result-score-title");
    const metaText = document.getElementById("result-meta-text");
    const souvenirBox = document.getElementById("result-souvenir-box");
    const souvenirTitle = document.getElementById("result-souvenir-title");
    const souvenirDesc = document.getElementById("result-souvenir-desc");
    const fallCompareBox = document.getElementById("result-fall-compare");
    const tabWrongBtn = document.getElementById("tab-report-wrong");
    const tabAllBtn = document.getElementById("tab-report-all");
    const countWrongEl = document.getElementById("report-wrong-count");
    const countAllEl = document.getElementById("report-all-count");
    const cardsList = document.getElementById("report-cards-list");
    const retryWrongBtn = document.getElementById("btn-retry-wrong-only");

    if (!session || !cardsList) return;

    const records = session.records || [];
    const wrongRecords = records.filter(function (r) {
      return !r.isCorrect;
    });

    /* ステータス＆スコア見出し */
    if (statusBadge) {
      statusBadge.classList.remove("is-clear", "is-fail");
      if (session.fellOut) {
        statusBadge.textContent = "トロッコ落下アウト";
        statusBadge.classList.add("is-fail");
      } else if (session.isNonStopStudy) {
        statusBadge.textContent = "学習ステージ完了";
        statusBadge.classList.add("is-clear");
      } else {
        statusBadge.textContent = "全問制覇クリア";
        statusBadge.classList.add("is-clear");
      }
    }

    if (scoreTitle) {
      if (session.mode === "endless") {
        scoreTitle.textContent = "連続正解記録：" + session.correctCount + "問";
      } else {
        scoreTitle.textContent =
          "正解数：" + session.correctCount + "問 ／ 全" + session.totalCount + "問";
      }
    }

    if (metaText) {
      metaText.textContent =
        session.subtitle + " ｜ 最大連続正解：" + session.maxCombo + "問";
    }

   /* クリア報酬お土産表示（絵文字なし） */
    if (souvenirBox && souvenirTitle && souvenirDesc) {
      if (!session.fellOut && extra.souvenirCountry) {
        const sc = extra.souvenirCountry;
        const rawSouvenir =
          sc.souvenir && typeof sc.souvenir === "object" ? sc.souvenir.title : sc.souvenir;
        const cleanSouvenir = stripEmoji(rawSouvenir);
        souvenirBox.hidden = false;
        souvenirTitle.textContent = sc.name + "のご当地お土産「" + cleanSouvenir + "」";
        souvenirDesc.textContent =
          sc.name + "（首都：" + sc.capital + "）のパスポートお土産ギャラリーに登録されました。";
      } else {
        souvenirBox.hidden = true;
      }
    }

    /* 落下時の直前比較ハイライト */
    if (fallCompareBox) {
      if (session.fellOut && session.fallRecord) {
        const fr = session.fallRecord;
        fallCompareBox.hidden = false;
        fallCompareBox.innerHTML =
          '<h3 class="geo-compare-heading">落下ポイント：ここでルートをまちがえました</h3>' +
          '<div class="compare-grid">' +
          '<div class="compare-item is-correct">' +
          '<span class="compare-role-tag">正解のルート</span>' +
          '<img class="compare-flag" src="' + escapeHtml(fr.target.flagUrl) + '" alt="' + escapeHtml(fr.target.name) + '" />' +
          "<strong>" + escapeHtml(fr.target.name) + "</strong>" +
          "</div>" +
          '<div class="compare-item is-wrong">' +
          '<span class="compare-role-tag">選んだルート</span>' +
          '<img class="compare-flag" src="' + escapeHtml(fr.chosenCountry.flagUrl) + '" alt="' + escapeHtml(fr.chosenCountry.name) + '" />' +
          "<strong>" + escapeHtml(fr.chosenCountry.name) + "</strong>" +
          "</div>" +
          "</div>" +
          '<p class="compare-diff-note">' + toRichHtml(fr.comparisonNote) + "</p>";
      } else {
        fallCompareBox.hidden = true;
        fallCompareBox.innerHTML = "";
      }
    }

    /* カウント表示と「間違えた国だけ今すぐ再挑戦」ボタン */
    if (countWrongEl) countWrongEl.textContent = String(wrongRecords.length);
    if (countAllEl) countAllEl.textContent = String(records.length);

    if (retryWrongBtn) {
      if (wrongRecords.length > 0) {
        retryWrongBtn.hidden = false;
        retryWrongBtn.textContent =
          "今回間違えた国だけ今すぐ再挑戦（全" + wrongRecords.length + "問）";
        retryWrongBtn.onclick = function () {
          if (typeof cb.onRetryWrong === "function") {
            cb.onRetryWrong(
              wrongRecords.map(function (r) {
                return {
                  code: r.target.code,
                  wrongChosenCode: r.chosenCountry ? r.chosenCountry.code : null
                };
              })
            );
          }
        };
      } else {
        retryWrongBtn.hidden = true;
      }
    }

    /* タブ描画関数 */
    let activeTab = wrongRecords.length > 0 ? "wrong" : "all";

    function renderTabContent(tabName) {
      activeTab = tabName;
      if (tabWrongBtn) tabWrongBtn.classList.toggle("is-active", tabName === "wrong");
      if (tabAllBtn) tabAllBtn.classList.toggle("is-active", tabName === "all");

      const targetRecords = tabName === "wrong" ? wrongRecords : records;
      if (targetRecords.length === 0) {
        cardsList.innerHTML =
          '<div class="geo-card"><p class="geo-section-body"><strong>すばらしい結果です。</strong>今回間違えた国はありませんでした。「今回の全問題」タブからすべての国の地理学習カードを確認できます。</p></div>';
        return;
      }

      const progressMap = extra.countryProgressMap || {};
      cardsList.innerHTML = targetRecords
        .map(function (rec) {
          return renderCountryCardHtml(rec.target, {
            isWrong: !rec.isCorrect,
            chosenCountry: rec.chosenCountry,
            comparisonNote: rec.comparisonNote,
            showResultBorder: true,
            progress: progressMap[rec.target.code] || null
          });
        })
        .join("");
    }

    if (tabWrongBtn) {
      tabWrongBtn.onclick = function () {
        renderTabContent("wrong");
      };
    }
    if (tabAllBtn) {
      tabAllBtn.onclick = function () {
        renderTabContent("all");
      };
    }

    renderTabContent(activeTab);
  }

  /* ----------------------------------------------------------------------
     解説文中の点線下線用語（.glossary-term）クリック処理の共通バインダ
     ---------------------------------------------------------------------- */
  function bindGlossaryClickDelegation(containerEl, onOpenTerm) {
    if (!containerEl) return;
    containerEl.addEventListener("click", function (ev) {
      const btn = ev.target.closest(".glossary-term");
      if (!btn) return;
      const termId = btn.getAttribute("data-glossary-id");
      if (termId && typeof onOpenTerm === "function") {
        onOpenTerm(termId);
      }
    });
  }

  global.TroccoReport = {
    COUNTRY_AREA_KM2: COUNTRY_AREA_KM2,
    buildJapanAreaComparison: buildJapanAreaComparison,
    getClimateDetails: getClimateDetails,
    renderCountryCardHtml: renderCountryCardHtml,
    renderResultScreen: renderResultScreen,
    bindGlossaryClickDelegation: bindGlossaryClickDelegation
  };
})(window);
