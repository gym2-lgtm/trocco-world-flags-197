/* ==========================================================================
   js/garage.js
   トロッコアドベンチャー：ワールドフラッグ197（v3）
   - 塗装24種（単色14・グラデ6・キラキラ4）＋ 推し国旗車体ラッピング
   - 後部フラッグポール（図鑑で発見した197カ国の国旗掲揚）
   - 197カ国完全制覇特典：ブルーインパルス変形＆ジェット機サウンド
   - 日本語4文字ゼッケン＆3種プレート
   ========================================================================== */

(function (global) {
  "use strict";

  const STUDIO_CATALOG = {
    vehicle: [
      { id: "trocco", name: "アドベンチャー・トロッコ", desc: "レールを駆け抜ける標準トロッコ", req: null },
      { id: "blue_impulse", name: "ブルーインパルス（6機編隊）", desc: "197カ国完全制覇の伝説機体！ジェット飛行＆スモーク軌跡", req: { type: "discovered", count: 197, label: "全197カ国制覇！" } }
    ],
    soundTheme: [
      { id: "trocco", name: "トロッコ走行音", desc: "ガタン・ゴトンと鉄レールの響き", req: null },
      { id: "jet", name: "ジェット機エンジン音", desc: "197カ国制覇特典！航空祭のジェット推進音", req: { type: "discovered", count: 197, label: "全197カ国制覇！" } }
    ],
    tone: [
      { id: "one", name: "ONE TONE（単色）", desc: "車体全体を1色で統一", req: null },
      { id: "two", name: "TWO TONE（ツートン）", desc: "上部とウイングを2色で塗り分け", req: { type: "discovered", count: 5, label: "図鑑 5カ国発見" } },
      { id: "flag_wrap", name: "マイ国旗ラッピング", desc: "発見した国の国旗デザインを車体全体に塗装！", req: { type: "discovered", count: 30, label: "図鑑 30カ国発見" } }
    ],
    finish: [
      { id: "matte", name: "マット", desc: "落ち着いたツヤ消し塗装", req: null },
      { id: "gloss", name: "ツヤあり", desc: "光を反射するピカピカ塗装", req: { type: "discovered", count: 10, label: "図鑑 10カ国発見" } },
      { id: "metallic", name: "メタリック", desc: "金属の輝きが際立つ高級塗装", req: { type: "souvenirs", count: 3, label: "おみやげ 3個獲得" } }
    ],
    colors: [
      { id: "red", group: "solid", name: "レッド", hex: "#c62828", req: null },
      { id: "slate", group: "solid", name: "スレート", hex: "#546e7a", req: null },
      { id: "ivory", group: "solid", name: "アイボリー", hex: "#ece7d8", req: null },
      { id: "blue", group: "solid", name: "ブルー", hex: "#1565c0", req: { type: "discovered", count: 3, label: "図鑑 3カ国発見" } },
      { id: "emerald", group: "solid", name: "グリーン", hex: "#047857", req: { type: "discovered", count: 6, label: "図鑑 6カ国発見" } },
      { id: "yellow", group: "solid", name: "イエロー", hex: "#eab308", req: { type: "discovered", count: 10, label: "図鑑 10カ国発見" } },
      { id: "orange", group: "solid", name: "オレンジ", hex: "#ea580c", req: { type: "discovered", count: 15, label: "図鑑 15カ国発見" } },
      { id: "sky", group: "solid", name: "スカイ", hex: "#0284c7", req: { type: "souvenirs", count: 2, label: "おみやげ 2個獲得" } },
      { id: "pink", group: "solid", name: "ピンク", hex: "#ec4899", req: { type: "souvenirs", count: 4, label: "おみやげ 4個獲得" } },
      { id: "mint", group: "solid", name: "ミント", hex: "#10b981", req: { type: "discovered", count: 20, label: "図鑑 20カ国発見" } },
      { id: "lime", group: "solid", name: "ライム", hex: "#84cc16", req: { type: "discovered", count: 25, label: "図鑑 25カ国発見" } },
      { id: "purple", group: "solid", name: "パープル", hex: "#6d28d9", req: { type: "exam", rankIdx: 0, label: "検定 5級合格" } },
      { id: "navy", group: "solid", name: "ネイビー", hex: "#1e3a8a", req: { type: "discovered", count: 35, label: "図鑑 35カ国発見" } },
      { id: "black", group: "solid", name: "ブラック", hex: "#1e293b", req: { type: "endless", count: 10, label: "エンドレス 10問達成" } },

      { id: "grad_sunset", group: "grad", name: "サンセット", hex: "linear-gradient(135deg,#b91c1c,#ea580c,#facc15)", req: { type: "discovered", count: 40, label: "図鑑 40カ国発見" } },
      { id: "grad_ocean", group: "grad", name: "オーシャン", hex: "linear-gradient(135deg,#38bdf8,#0284c7,#1e3a8a)", req: { type: "souvenirs", count: 10, label: "おみやげ 10個獲得" } },
      { id: "grad_forest", group: "grad", name: "フォレスト", hex: "linear-gradient(135deg,#a3e635,#16a34a,#064e3b)", req: { type: "exam", rankIdx: 2, label: "検定 3級合格" } },
      { id: "grad_pastel", group: "grad", name: "パステル", hex: "linear-gradient(135deg,#7dd3fc,#f9a8d4,#fde047)", req: { type: "souvenirs", count: 15, label: "おみやげ 15個獲得" } },
      { id: "grad_galaxy", group: "grad", name: "ギャラクシー", hex: "linear-gradient(135deg,#311042,#7e22ce,#ec4899)", req: { type: "discovered", count: 80, label: "図鑑 80カ国発見" } },
      { id: "grad_magma", group: "grad", name: "マグマ", hex: "linear-gradient(135deg,#18181b,#dc2626,#f59e0b)", req: { type: "endless", count: 25, label: "エンドレス 25問達成" } },

      { id: "glitter_gold", group: "sparkle", name: "星屑ゴールド", hex: "radial-gradient(circle at 30% 30%,#fef08a,#d97706 65%,#92400e)", req: { type: "exam", rankIdx: 4, label: "検定 1級合格" } },
      { id: "glitter_ruby", group: "sparkle", name: "ラメ・ルビー", hex: "radial-gradient(circle at 30% 30%,#fecdd3,#e11d48 60%,#881337)", req: { type: "souvenirs", count: 30, label: "おみやげ 30個獲得" } },
      { id: "aurora_holo", group: "sparkle", name: "オーロラホロ", hex: "linear-gradient(135deg,#67e8f9,#c084fc,#f472b6,#fde047)", req: { type: "discovered", count: 150, label: "図鑑 150カ国発見" } },
      { id: "rainbow", group: "sparkle", name: "七色レインボー", hex: "linear-gradient(135deg,#ef4444,#eab308,#22c55e,#3b82f6,#a855f7)", req: { type: "exam", rankIdx: 9, label: "検定 五段合格" } }
    ],
    wheel: [
      { id: "steel", name: "標準スチール車輪", desc: "鉱山トロッコの定番鉄車輪", req: null },
      { id: "gold_spoke", name: "ゴールドスポーク", desc: "金色のスポークが回転して映える", req: { type: "discovered", count: 12, label: "図鑑 12カ国発見" } },
      { id: "offroad", name: "極太オフロード", desc: "迫力のワイド車輪＆強化ハブ", req: { type: "discovered", count: 25, label: "図鑑 25カ国発見" } },
      { id: "gear_wheel", name: "歯車ギアホイール", desc: "メカニカルな巨大歯車が回転", req: { type: "souvenirs", count: 8, label: "おみやげ 8個獲得" } },
      { id: "neon_rim", name: "発光ネオンリム", desc: "暗闇の洞窟で青白く光るリム", req: { type: "exam", rankIdx: 1, label: "検定 4級合格" } },
      { id: "magma_wheel", name: "マグマ発光ホイール", desc: "赤く燃える溶岩コア内蔵ホイール", req: { type: "discovered", count: 60, label: "図鑑 60カ国発見" } },
      { id: "crystal_wheel", name: "クリスタル氷結車輪", desc: "透き通る氷の結晶が輝くレア車輪", req: { type: "exam", rankIdx: 5, label: "検定 初段合格" } },
      { id: "monster_wheel", name: "超巨大モンスタータイヤ", desc: "車体を高く持ち上げる超大型タイヤ", req: { type: "discovered", count: 120, label: "図鑑 120カ国発見" } }
    ],
    front: [
      { id: "single", name: "標準1灯ライト", desc: "クラシカルな丸目シングルライト", req: null },
      { id: "twin_rally", name: "2連丸目ラリーライト", desc: "冒険感あふれるツインヘッドライト", req: { type: "discovered", count: 8, label: "図鑑 8カ国発見" } },
      { id: "led_bar", name: "横長LEDライトバー", desc: "白く明るく照らす最新ワイドバー", req: { type: "souvenirs", count: 5, label: "おみやげ 5個獲得" } },
      { id: "cowcatcher", name: "鉄骨バンパー＆排障器", desc: "機関車風の重厚なフロントガード", req: { type: "discovered", count: 30, label: "図鑑 30カ国発見" } },
      { id: "propeller", name: "回転プロペラノーズ", desc: "走行中に高速回転する飛行プロペラ", req: { type: "endless", count: 15, label: "エンドレス 15問達成" } },
      { id: "quad_laser", name: "レーザー4連フォグ", desc: "4つの高輝度ビームを放つ最強ライト", req: { type: "exam", rankIdx: 3, label: "検定 2級合格" } },
      { id: "gold_emblem", name: "黄金エンブレム＆角", desc: "金色の翼と角が輝く王者フロント", req: { type: "souvenirs", count: 25, label: "おみやげ 25個獲得" } },
      { id: "drill_bumper", name: "回転鉱山ドリル", desc: "岩盤を砕く巨大ドリルが正面で回転！", req: { type: "exam", rankIdx: 7, label: "検定 三段合格" } }
    ],
    back: [
      { id: "flag_pole", name: "ウイニング・フラッグポール", desc: "後部ポールに発見した国の3D国旗が風になびく！", req: null },
      { id: "none", name: "標準リア（旗なし）", desc: "すっきりシンプルな標準後部", req: null },
      { id: "wing", name: "レーシング・リアウイング", desc: "高速走行で映える大型スポイラー", req: { type: "discovered", count: 15, label: "図鑑 15カ国発見" } },
      { id: "muffler", name: "ツイン・ジェットマフラー", desc: "迫力の2本出しリアマフラー", req: { type: "souvenirs", count: 6, label: "おみやげ 6個獲得" } },
      { id: "carrier", name: "ルーフキャリア＆宝箱", desc: "荷台ラックに冒険ギアを搭載", req: { type: "discovered", count: 35, label: "図鑑 35カ国発見" } },
      { id: "patrol_lamp", name: "回転パトランプ警告灯", desc: "走行中に赤色灯がくるくる回転", req: { type: "exam", rankIdx: 2, label: "検定 3級合格" } },
      { id: "full_aero", name: "フルカスタム（ウイング＋マフラー）", desc: "ウイングと2本出しマフラーの最強仕様", req: { type: "discovered", count: 70, label: "図鑑 70カ国発見" } },
      { id: "double_gt", name: "超大型2段GTウイング", desc: "2枚羽のレーシング巨大ウイング", req: { type: "endless", count: 35, label: "エンドレス 35問達成" } },
      { id: "gold_treasure", name: "金の延べ棒＆宝石山積み", desc: "後部に金塊と宝石がぎっしり！", req: { type: "souvenirs", count: 50, label: "おみやげ 50個獲得" } },
      { id: "rocket_booster", name: "双発ロケットブースター", desc: "青いジェット炎を噴射する伝説エンジン", req: { type: "discovered", count: 160, label: "図鑑 160カ国発見" } }
    ],
    plateStyle: [
      { id: "white", name: "ホワイト（黒枠）", req: null },
      { id: "black", name: "ブラック（金文字）", req: { type: "discovered", count: 20, label: "図鑑 20カ国発見" } },
      { id: "gold", name: "ゴールド（王者枠）", req: { type: "exam", rankIdx: 5, label: "検定 初段合格" } }
    ]
  };

  function getDefaultGarageConfig() {
    return {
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
    };
  }

  function sanitizePlateText(raw) {
    return String(raw == null ? "" : raw)
      .replace(/[\r\n\t]/g, "")
      .trim()
      .slice(0, 4);
  }

  function getMemberMetrics(member) {
    const stamps = (member && member.stamps) || {};
    let discovered = 0;
    Object.keys(stamps).forEach(function (code) {
      const s = stamps[code];
      if (s && (s.study || s.battle || s.reverse)) discovered++;
    });
    const souvenirs = Object.keys((member && member.souvenirs) || {}).length;
    const endless = (member && member.bestEndless) || 0;
    const rankIdx =
      member && member.exam && typeof member.exam.highestRankIndex === "number"
        ? member.exam.highestRankIndex
        : -1;
    return { discovered: discovered, souvenirs: souvenirs, endless: endless, rankIdx: rankIdx };
  }

  function isItemUnlocked(member, item) {
    if (!item || !item.req) return true;
    const m = getMemberMetrics(member);
    const r = item.req;
    if (r.type === "discovered") return m.discovered >= r.count;
    if (r.type === "souvenirs") return m.souvenirs >= r.count;
    if (r.type === "endless") return m.endless >= r.count;
    if (r.type === "exam") return m.rankIdx >= r.rankIdx;
    return false;
  }

  function countUnlockedSummary(member) {
    let total = 0;
    let unlocked = 0;
    Object.keys(STUDIO_CATALOG).forEach(function (cat) {
      (STUDIO_CATALOG[cat] || []).forEach(function (it) {
        total++;
        if (isItemUnlocked(member, it)) unlocked++;
      });
    });
    return { unlocked: unlocked, total: total };
  }

  function getUnlockedItemIdsSet(member) {
    const set = new Set();
    Object.keys(STUDIO_CATALOG).forEach(function (cat) {
      (STUDIO_CATALOG[cat] || []).forEach(function (it) {
        if (isItemUnlocked(member, it)) set.add(cat + ":" + it.id);
      });
    });
    return set;
  }

  function findNewUnlocks(beforeSet, member) {
    const newly = [];
    Object.keys(STUDIO_CATALOG).forEach(function (cat) {
      (STUDIO_CATALOG[cat] || []).forEach(function (it) {
        const key = cat + ":" + it.id;
        if (!beforeSet.has(key) && isItemUnlocked(member, it)) {
          newly.push(it.name);
        }
      });
    });
    return newly;
  }

  function getAvailableCountriesForFlag(member) {
    if (!global.CountryData) return [];
    const all = global.CountryData.getAll();
    const baseAllowed = { jp: true, us: true, fr: true, gb: true };
    const stamps = (member && member.stamps) || {};
    return all.filter(function (c) {
      const s = stamps[c.code];
      return baseAllowed[c.code] || (s && (s.study || s.battle || s.reverse));
    });
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  let studioDraft = null;
  let studioTab = "body";
  let studioMember = null;
  let studioCallbacks = {};
  let studioDragBound = false;

  function renderReqBadge(member, item) {
    if (isItemUnlocked(member, item)) {
      return '<span class="studio-price-tag is-owned">解放済</span>';
    }
    return '<span class="studio-price-tag is-locked">' + esc(item.req.label) + "</span>";
  }

  function renderFlagPickerHtml(member, activeCode) {
    const list = getAvailableCountriesForFlag(member);
    return (
      '<div class="studio-flag-picker-grid">' +
      list
        .map(function (c) {
          return (
            '<button type="button" class="studio-flag-pick-btn ' + (activeCode === c.code ? "is-active" : "") +
            '" data-set-field="flagCode" data-set-val="' + esc(c.code) + '">' +
            '<img src="' + esc(c.flagUrl) + '" alt="' + esc(c.name) + '" loading="lazy" />' +
            "<span>" + esc(c.name) + "</span>" +
            "</button>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  function renderSwatchGroup(member, targetField, activeColorId, list) {
    return (
      '<div class="studio-swatch-grid">' +
      list
        .map(function (c) {
          const unlocked = isItemUnlocked(member, c);
          const bgStyle =
            c.hex.indexOf("linear-gradient") === 0 || c.hex.indexOf("radial-gradient") === 0
              ? "background:" + c.hex
              : "background-color:" + c.hex;
          return (
            '<button type="button" class="studio-swatch-btn ' +
            (activeColorId === c.id ? "is-active " : "") +
            (!unlocked ? "is-locked-item" : "") +
            '" data-set-field="' + targetField + '" data-set-val="' + esc(c.id) + '">' +
            '<span class="studio-swatch-dot" style="' + bgStyle + '"></span>' +
            "<span>" + esc(c.name) + "</span>" +
            '<span style="font-size:10px;color:' + (unlocked ? "#15803d" : "#b45309") + ';">' +
            esc(unlocked ? "OK" : c.req.label) + "</span>" +
            "</button>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  function renderColorSwatchesHtml(member, targetField, activeColorId) {
    const colors = STUDIO_CATALOG.colors;
    return (
      '<div class="studio-color-cat-label">単色カラー（14種）</div>' +
      renderSwatchGroup(member, targetField, activeColorId, colors.filter(function (c) { return c.group === "solid"; })) +
      '<div class="studio-color-cat-label">グラデーション塗装（6種・課題レア）</div>' +
      renderSwatchGroup(member, targetField, activeColorId, colors.filter(function (c) { return c.group === "grad"; })) +
      '<div class="studio-color-cat-label">キラキラ＆特殊塗装（4種・超レア）</div>' +
      renderSwatchGroup(member, targetField, activeColorId, colors.filter(function (c) { return c.group === "sparkle"; }))
    );
  }

  function renderPartListHtml(member, catKey, titleText, descText, extraTopHtml) {
    const list = STUDIO_CATALOG[catKey] || [];
    const curVal = studioDraft[catKey];
    return (
      '<h3 class="studio-sec-title">' + esc(titleText) + "</h3>" +
      '<p class="studio-sec-desc">' + esc(descText) + "</p>" +
      (extraTopHtml || "") +
      '<div class="studio-part-grid">' +
      list
        .map(function (item) {
          const unlocked = isItemUnlocked(member, item);
          return (
            '<button type="button" class="studio-part-btn ' +
            (curVal === item.id ? "is-active " : "") +
            (!unlocked ? "is-locked-item" : "") +
            '" data-set-field="' + catKey + '" data-set-val="' + esc(item.id) + '">' +
            '<span class="studio-part-info">' +
            '<span class="studio-part-name">' + esc(item.name) + "</span>" +
            '<span class="studio-part-desc">' + esc(item.desc) + "</span>" +
            "</span>" +
            renderReqBadge(member, item) +
            "</button>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  function isDraftAllUnlocked() {
    if (!studioMember || !studioDraft) return true;
    const checks = [
      ["vehicle", studioDraft.vehicle || "trocco"],
      ["soundTheme", studioDraft.soundTheme || "trocco"],
      ["tone", studioDraft.tone],
      ["finish", studioDraft.finish],
      ["colors", studioDraft.mainColor],
      ["wheel", studioDraft.wheel],
      ["front", studioDraft.front],
      ["back", studioDraft.back],
      ["plateStyle", studioDraft.plateStyle || "white"]
    ];
    if (studioDraft.tone === "two") checks.push(["colors", studioDraft.subColor]);

    return checks.every(function (pair) {
      const it = (STUDIO_CATALOG[pair[0]] || []).find(function (x) { return x.id === pair[1]; });
      return isItemUnlocked(studioMember, it);
    });
  }

  function updateFooter() {
    const sumEl = document.getElementById("garage-unlock-summary");
    const statusEl = document.getElementById("studio-status-summary");
    const saveBtn = document.getElementById("btn-studio-save");
    const saveSub = document.getElementById("studio-save-sub");

    const counts = countUnlockedSummary(studioMember);
    if (sumEl) sumEl.textContent = "解放 " + counts.unlocked + " / " + counts.total + "種";

    const ok = isDraftAllUnlocked();
    if (statusEl) {
      statusEl.classList.toggle("is-short", !ok);
      statusEl.textContent = ok ? "装着OK（保存できます）" : "未解放のパーツを試着中";
    }
    if (saveBtn) saveBtn.disabled = !ok;
    if (saveSub) saveSub.textContent = ok ? "この改造で決定" : "課題をクリアして解放";
  }

  function renderStudioPanel() {
    const panel = document.getElementById("studio-panel-content");
    if (!panel || !studioDraft || !studioMember) return;

    if (studioTab === "body") {
      const finishes = STUDIO_CATALOG.finish;
      const tones = STUDIO_CATALOG.tone;
      const vehicles = STUDIO_CATALOG.vehicle;
      const sounds = STUDIO_CATALOG.soundTheme;

      panel.innerHTML =
        '<h3 class="studio-sec-title">MACHINE &amp; PAINT（機体＆塗装）</h3>' +
        '<p class="studio-sec-desc">全197カ国制覇で「ブルーインパルス」＆「ジェット音」が解放されます！</p>' +

        '<div class="studio-option-box is-ultra-box">' +
        '<div class="studio-box-head"><span class="studio-box-title">マシン変形・サウンド</span></div>' +
        '<div class="studio-part-grid">' +
        vehicles.map(function (v) {
          return (
            '<button type="button" class="studio-part-btn ' + ((studioDraft.vehicle || "trocco") === v.id ? "is-active" : "") +
            '" data-set-field="vehicle" data-set-val="' + esc(v.id) + '">' +
            '<span class="studio-part-info"><span class="studio-part-name">' + esc(v.name) + '</span>' +
            '<span class="studio-part-desc">' + esc(v.desc) + "</span></span>" +
            renderReqBadge(studioMember, v) + "</button>"
          );
        }).join("") +
        "</div>" +
        '<div class="studio-finish-row">' +
        sounds.map(function (s) {
          const unl = isItemUnlocked(studioMember, s);
          const lbl = s.name + (unl ? "" : " (197カ国制覇)");
          return '<button type="button" class="studio-toggle-pill ' + ((studioDraft.soundTheme || "trocco") === s.id ? "is-active" : "") +
            '" data-set-field="soundTheme" data-set-val="' + esc(s.id) + '">' + esc(lbl) + "</button>";
        }).join("") +
        "</div>" +
        "</div>" +

        '<div class="studio-option-box is-selected">' +
        '<div class="studio-box-head"><span class="studio-box-title">塗り分けスタイル</span></div>' +
        '<div class="studio-finish-row">' +
        tones.map(function (t) {
          const unl = isItemUnlocked(studioMember, t);
          const lbl = t.name + (unl ? "" : " (" + t.req.label + ")");
          return '<button type="button" class="studio-toggle-pill ' + (studioDraft.tone === t.id ? "is-active" : "") +
            '" data-set-field="tone" data-set-val="' + esc(t.id) + '">' + esc(lbl) + "</button>";
        }).join("") +
        "</div>" +
        (studioDraft.tone === "flag_wrap"
          ? '<div class="studio-color-cat-label">ラッピングする国旗を選ぶ（発見済みの国）</div>' +
            renderFlagPickerHtml(studioMember, studioDraft.flagCode || "jp")
          : '<div class="studio-finish-row">' +
            finishes.map(function (f) {
              const unl = isItemUnlocked(studioMember, f);
              const lbl = f.name + (unl ? "" : " (" + f.req.label + ")");
              return '<button type="button" class="studio-toggle-pill ' + (studioDraft.finish === f.id ? "is-active" : "") +
                '" data-set-field="finish" data-set-val="' + esc(f.id) + '">' + esc(lbl) + "</button>";
            }).join("") +
            "</div>" +
            renderColorSwatchesHtml(studioMember, "mainColor", studioDraft.mainColor) +
            (studioDraft.tone === "two"
              ? '<div class="studio-color-cat-label">ツートン上部・ウイング色</div>' +
                renderColorSwatchesHtml(studioMember, "subColor", studioDraft.subColor)
              : "")) +
        "</div>";
    } else if (studioTab === "front") {
      panel.innerHTML = renderPartListHtml(studioMember, "front", "FRONT（正面パーツ・全8種）", "ドリル・プロペラ・4連レーザーなどトロッコの顔を大改造！");
    } else if (studioTab === "side") {
      panel.innerHTML = renderPartListHtml(studioMember, "wheel", "SIDE + WHEEL（車輪カスタム・全8種）", "マグマ発光・クリスタル氷結・超巨大タイヤなど8種類！");
    } else if (studioTab === "back") {
      const flagBox =
        studioDraft.back === "flag_pole"
          ? '<div class="studio-option-box is-selected">' +
            '<div class="studio-box-head"><span class="studio-box-title">後部ポールに掲げる国旗</span></div>' +
            renderFlagPickerHtml(studioMember, studioDraft.flagCode || "jp") +
            "</div>"
          : "";
      panel.innerHTML = renderPartListHtml(
        studioMember,
        "back",
        "BACK（後部・国旗ポール＆エアロ）",
        "後部に発見した国の3D国旗を掲げて走ろう！ロケットや宝石も選べます。",
        flagBox
      );
    } else {
      const presets = ["01", "777", "日本一", "GO!", "王者", ""];
      const plateStyles = STUDIO_CATALOG.plateStyle;
      panel.innerHTML =
        '<h3 class="studio-sec-title">SIDE PLATE（文字・数字ゼッケン）</h3>' +
        '<p class="studio-sec-desc">ひらがな・カタカナ・漢字・英数字（最大4文字）を車体の両横に入れられます。</p>' +
        '<div class="studio-option-box is-selected">' +
        '<div class="studio-number-row">' +
        '<input type="text" id="studio-num-input" class="studio-number-input" maxlength="4" placeholder="例：たろう・01" value="' + esc(studioDraft.number || "") + '" />' +
        '<span class="caption-note">4文字までOK</span>' +
        "</div>" +
        '<div class="studio-finish-row">' +
        presets.map(function (p) {
          return '<button type="button" class="studio-toggle-pill ' + ((studioDraft.number || "") === p ? "is-active" : "") +
            '" data-set-field="number" data-set-val="' + esc(p) + '">' + esc(p === "" ? "プレートなし" : p) + "</button>";
        }).join("") +
        "</div>" +
        '<div class="studio-color-cat-label">プレートの見た目</div>' +
        '<div class="studio-finish-row">' +
        plateStyles.map(function (ps) {
          const unl = isItemUnlocked(studioMember, ps);
          const lbl = ps.name + (unl ? "" : " (" + ps.req.label + ")");
          return '<button type="button" class="studio-toggle-pill ' + ((studioDraft.plateStyle || "white") === ps.id ? "is-active" : "") +
            '" data-set-field="plateStyle" data-set-val="' + esc(ps.id) + '">' + esc(lbl) + "</button>";
        }).join("") +
        "</div>" +
        "</div>";

      const numInp = document.getElementById("studio-num-input");
      if (numInp) {
        numInp.oninput = function () {
          studioDraft.number = sanitizePlateText(numInp.value);
          if (global.TroccoScene3D) global.TroccoScene3D.applyCustomization(studioDraft);
          updateFooter();
        };
      }
    }

    panel.onclick = function (ev) {
      const btn = ev.target.closest("[data-set-field]");
      if (!btn) return;
      const field = btn.getAttribute("data-set-field");
      const val = btn.getAttribute("data-set-val");
      if (global.TroccoAudio) global.TroccoAudio.playClick();

      if (field === "subColor") {
        studioDraft.tone = "two";
        studioDraft.subColor = val;
      } else if (field === "vehicle") {
        studioDraft.vehicle = val;
        if (val === "blue_impulse") {
          studioDraft.soundTheme = "jet";
          if (global.TroccoScene3D) global.TroccoScene3D.setStudioAngle("body", false);
        }
      } else {
        studioDraft[field] = val;
      }

      if (global.TroccoScene3D) global.TroccoScene3D.applyCustomization(studioDraft);
      if (global.TroccoAudio && typeof global.TroccoAudio.setSoundTheme === "function") {
        global.TroccoAudio.setSoundTheme(studioDraft.soundTheme || "trocco");
      }
      renderStudioPanel();
      updateFooter();

      const catKey = field === "mainColor" || field === "subColor" ? "colors" : field;
      const itemObj = (STUDIO_CATALOG[catKey] || []).find(function (x) { return x.id === val; });
      if (itemObj && !isItemUnlocked(studioMember, itemObj) && studioCallbacks.onNotify) {
        studioCallbacks.onNotify("試着中！解放条件：「" + itemObj.req.label + "」");
      }
    };
  }

  function bindViewportDrag() {
    if (studioDragBound) return;
    const vp = document.getElementById("studio-viewport");
    if (!vp) return;
    studioDragBound = true;

    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    vp.addEventListener("pointerdown", function (ev) {
      if (ev.target.closest("button")) return;
      dragging = true;
      lastX = ev.clientX;
      lastY = ev.clientY;
      if (vp.setPointerCapture) {
        try { vp.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
      }
    });
    vp.addEventListener("pointermove", function (ev) {
      if (!dragging) return;
      const dx = ev.clientX - lastX;
      const dy = ev.clientY - lastY;
      lastX = ev.clientX;
      lastY = ev.clientY;
      if (global.TroccoScene3D) global.TroccoScene3D.rotateStudio(dx, dy);
    });
    function endDrag() { dragging = false; }
    vp.addEventListener("pointerup", endDrag);
    vp.addEventListener("pointercancel", endDrag);
  }

  function openStudio(member, callbacks) {
    studioMember = member;
    studioCallbacks = callbacks || {};
    const saved = Object.assign({}, getDefaultGarageConfig(), member.garage || {});
    studioDraft = Object.assign({}, saved);
    studioTab = "body";

    bindViewportDrag();

    const angleBar = document.getElementById("studio-angle-bar");
    if (angleBar) {
      angleBar.querySelectorAll(".studio-angle-btn").forEach(function (b) {
        b.classList.toggle("is-active", b.getAttribute("data-studio-tab") === studioTab);
      });
      angleBar.onclick = function (ev) {
        const btn = ev.target.closest("[data-studio-tab]");
        if (!btn) return;
        if (global.TroccoAudio) global.TroccoAudio.playClick();
        studioTab = btn.getAttribute("data-studio-tab") || "body";
        angleBar.querySelectorAll(".studio-angle-btn").forEach(function (b) {
          b.classList.toggle("is-active", b === btn);
        });
        if (global.TroccoScene3D) global.TroccoScene3D.setStudioAngle(studioTab, false);
        renderStudioPanel();
      };
    }

    const resetBtn = document.getElementById("btn-studio-reset");
    if (resetBtn) {
      resetBtn.onclick = function () {
        if (global.TroccoAudio) global.TroccoAudio.playClick();
        studioDraft = getDefaultGarageConfig();
        if (global.TroccoScene3D) global.TroccoScene3D.applyCustomization(studioDraft);
        renderStudioPanel();
        updateFooter();
        if (studioCallbacks.onNotify) studioCallbacks.onNotify("初期ノーマル状態に戻しました。");
      };
    }

    const saveBtn = document.getElementById("btn-studio-save");
    if (saveBtn) {
      saveBtn.onclick = function () {
        if (!isDraftAllUnlocked()) return;
        if (global.TroccoAudio) global.TroccoAudio.playClick();
        const savedCfg = Object.assign({}, studioDraft, {
          number: sanitizePlateText(studioDraft.number)
        });
        if (studioCallbacks.onSave) studioCallbacks.onSave(savedCfg);
        if (studioCallbacks.onNotify) studioCallbacks.onNotify("マイトロッコのカスタムを保存しました！");
      };
    }

    const exitBtn = document.getElementById("btn-studio-exit");
    if (exitBtn) {
      exitBtn.onclick = function () {
        if (global.TroccoAudio) global.TroccoAudio.playClick();
        const revertCfg = Object.assign({}, getDefaultGarageConfig(), studioMember.garage || {});
        if (global.TroccoScene3D) global.TroccoScene3D.applyCustomization(revertCfg);
        if (studioCallbacks.onExit) studioCallbacks.onExit();
      };
    }

    if (global.TroccoScene3D) {
      global.TroccoScene3D.applyCustomization(studioDraft);
      global.TroccoScene3D.setStudioAngle("body", true);
    }
    renderStudioPanel();
    updateFooter();
  }

  global.FlagGarage = {
    STUDIO_CATALOG: STUDIO_CATALOG,
    getDefaultGarageConfig: getDefaultGarageConfig,
    sanitizePlateText: sanitizePlateText,
    isItemUnlocked: isItemUnlocked,
    countUnlockedSummary: countUnlockedSummary,
    getUnlockedItemIdsSet: getUnlockedItemIdsSet,
    findNewUnlocks: findNewUnlocks,
    openStudio: openStudio
  };
})(window);
