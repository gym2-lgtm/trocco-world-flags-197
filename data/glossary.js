/* ==========================================================================
   data/glossary.js
   トロッコアドベンチャー：ワールドフラッグ197
   タップ式・地理ことば辞典 ＆ 3段階ふりがな変換ヘルパー
   ========================================================================== */

(function (global) {
  "use strict";

  const GLOSSARY_TERMS = [
    {
      id: "koppen",
      term: "ケッペン気候区分",
      reading: "けっぺんきこうくぶん",
      category: "気候・自然",
      desc: "ドイツの気象学者ケッペンが、気温と降水量（雨や雪の量）の組み合わせで世界の気候をA（熱帯）・B（乾燥帯）・C（温帯）・D（亜寒帯）・E（寒帯）の5つに分けた地図のルールです。",
      example: "日本は主に「温帯（C）」、サハラ砂漠は「乾燥帯（B）」に分類されます。"
    },
    {
      id: "equator",
      term: "赤道",
      reading: "せきどう",
      category: "地球・位置",
      desc: "地球の北極と南極のちょうど真ん中を通る、緯度0度の線のことです。1年じゅう太陽の光が真上から近く当たり、昼と夜の長さがほぼ同じになります。",
      example: "エクアドルやケニア、インドネシアなどの国の上を通っています。"
    },
    {
      id: "landlocked",
      term: "内陸国",
      reading: "ないりくこく",
      category: "地形・国境",
      desc: "国土のまわりに海がまったくなく、すべての国境がほかの国と陸地でつながっている国のことです。貿易の荷物はとなりの国の港から船に積みます。",
      example: "アジアのモンゴル、ヨーロッパのスイス、南米のボリビアなどが有名です。"
    },
    {
      id: "archipelago",
      term: "群島",
      reading: "ぐんとう",
      category: "地形・海",
      desc: "たくさんの島が集まってひとつのグループや国をつくっている地形のことです。海を通じた漁業や観光、海上交通がとても重要な役割を持ちます。",
      example: "インドネシアやフィリピン、日本もたくさんの島からなる島国です。"
    },
    {
      id: "monsoon",
      term: "季節風",
      reading: "きせつふう",
      category: "気候・自然",
      desc: "夏と冬で吹く向きが大きく変わる風（モンスーン）のことです。海から吹く湿った風は大雨をもたらし、大陸から吹く風は乾いた空気を運びます。",
      example: "アジアの稲作（お米づくり）は、夏の季節風が運ぶたっぷりの雨に支えられています。"
    },
    {
      id: "squall",
      term: "スコール",
      reading: "すこーる",
      category: "気候・自然",
      desc: "赤道近くの熱帯地域で、昼すぎから夕方にかけて急に空が暗くなり、バケツをひっくり返したように激しく降って短時間でやむ雨のことです。",
      example: "スコールが降ったあとは、むっとした暑さが少しやわらぎます。"
    },
    {
      id: "savanna",
      term: "サバナ",
      reading: "さばな",
      category: "気候・自然",
      desc: "熱帯の中で、雨がたっぷり降る「雨季」と、雨がほとんど降らない「乾季」がはっきり分かれる地域に広がる背の高い草原のことです。",
      example: "アフリカのケニアやタンザニアでは、キリンやゾウが暮らすサバナが広がります。"
    },
    {
      id: "steppe",
      term: "ステップ",
      reading: "すてっぷ",
      category: "気候・自然",
      desc: "砂漠のまわりに広がる半乾燥の地域で、わずかな雨のおかげで背の低い草が生える大草原のことです。羊や馬などの遊牧がさかんです。",
      example: "モンゴルやカザフスタンには、見わたすかぎりのステップが広がっています。"
    },
    {
      id: "permafrost",
      term: "永久凍土",
      reading: "えいきゅうとうど",
      category: "気候・自然",
      desc: "真夏になっても地下の地面が2年以上ずっと凍ったままになっている大地のことです。建物が傾かないよう地面から浮かせて建てることがあります。",
      example: "ロシアのシベリアやカナダ北部、アラスカなどに広く分布しています。"
    },
    {
      id: "fjord",
      term: "フィヨルド",
      reading: "ふぃよるど",
      category: "地形・海",
      desc: "むかし巨大な氷河が地面を深くけずった谷に、あとから海水が入り込んでできた、切り立ったがけに囲まれた複雑な入り江のことです。",
      example: "北欧のノルウェーの海岸線には、世界的に有名な美しいフィヨルドがあります。"
    },
    {
      id: "raremetal",
      term: "レアメタル",
      reading: "れあめたる",
      category: "資源・産業",
      desc: "地球上の量が少なかったり取り出すのが難しかったりする希少な金属のことです。ハイテク製品や電池を作るのに欠かせない「産業のビタミン」です。",
      example: "リチウムやコバルトは、スマホや電気自動車のバッテリーに使われます。"
    },
    {
      id: "primaryproduct",
      term: "一次産品",
      reading: "いちじさんぴん",
      category: "資源・産業",
      desc: "自然からとれたまま、または簡単な加工だけをした農産物・水産物・鉱産物・木材などのことです。多くの国で大切な輸出品になっています。",
      example: "カカオ豆、コーヒー豆、鉄鉱石、原油、天然ゴムなどが一次産品です。"
    },
    {
      id: "monoculture",
      term: "モノカルチャー経済",
      reading: "ものかるちゃーけいざい",
      category: "資源・産業",
      desc: "国の輸出や収入の大部分を、たった1種類か2種類の特定の農作物や鉱産物に頼っている経済のしくみのことです。",
      example: "天候不良や世界の値段の変動で、国の収入が大きく左右される課題があります。"
    },
    {
      id: "plantation",
      term: "プランテーション",
      reading: "ぷらんてーしょん",
      category: "資源・産業",
      desc: "熱帯や亜熱帯の広い土地に資本を集め、同じ作物を大量に育てて外国へ輸出するために作られた大規模な農園のことです。",
      example: "天然ゴム、油ヤシ（パーム油）、カカオ、バナナ、コーヒーなどが育てられます。"
    },
    {
      id: "bauxite",
      term: "ボーキサイト",
      reading: "ぼーきさいと",
      category: "資源・産業",
      desc: "軽くてさびにくい金属「アルミニウム」の原料になる赤茶色の鉱石のことです。大量の電気を使って精錬し、アルミに変えます。",
      example: "1円玉やジュースの空き缶、飛行機のボディなどに変身します。"
    },
    {
      id: "phosphate",
      term: "リン鉱石",
      reading: "りんこうせき",
      category: "資源・産業",
      desc: "野菜やお米などの農作物が大きく育つために欠かせない「肥料（ひりょう）」の原料になる大切な鉱物資源です。",
      example: "モロッコやナウルなどは、リン鉱石の産地として知られています。"
    },
    {
      id: "westerlies",
      term: "偏西風",
      reading: "へんせいふう",
      category: "気候・自然",
      desc: "中緯度（日本やヨーロッパなど）の上空を、1年じゅう西から東へ向かって吹いている強い風のことです。天気の変化も西から東へ移動します。",
      example: "ヨーロッパは偏西風と暖流のおかげで、高緯度のわりには冬も温暖です。"
    },
    {
      id: "mediterranean",
      term: "地中海性気候",
      reading: "ちちゅうかいせいきこう",
      category: "気候・自然",
      desc: "夏は太陽が照りつけてカラッと乾燥し、冬は温暖で適度に雨が降る温帯の気候（記号Cs）です。乾燥に強い果樹の栽培がさかんです。",
      example: "イタリアやスペインでは、オリーブやブドウ、オレンジなどがよく育ちます。"
    }
  ];

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getAllTerms() {
    return GLOSSARY_TERMS.slice();
  }

  function getTermById(id) {
    return GLOSSARY_TERMS.find(function (item) {
      return item.id === id;
    }) || null;
  }

  function renderRuby(text) {
    return escapeHtml(text);
  }

  function renderRichText(text) {
    let html = escapeHtml(text);
    const sorted = GLOSSARY_TERMS.slice().sort(function (a, b) {
      return b.term.length - a.term.length;
    });

    sorted.forEach(function (item) {
      const escapedTerm = escapeHtml(item.term);
      if (html.indexOf(escapedTerm) !== -1) {
        const btnHtml =
          '<button type="button" class="glossary-term" data-glossary-id="' +
          escapeHtml(item.id) +
          '">' +
          escapedTerm +
          "</button>";
        html = html.split(escapedTerm).join(btnHtml);
      }
    });

    return html;
  }

  global.GlossaryHelper = {
    GLOSSARY_TERMS: GLOSSARY_TERMS,
    escapeHtml: escapeHtml,
    getAllTerms: getAllTerms,
    getTermById: getTermById,
    renderRuby: renderRuby,
    renderRichText: renderRichText
  };
})(window);
