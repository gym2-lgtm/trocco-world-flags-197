/* ==========================================================================
   js/passport.js
   トロッコアドベンチャー：ワールドフラッグ197
   パスポート図鑑エンジン
   - 3段階スタンプ連動（学習モード正解=青 / 本戦正解=金 / 逆トロッコ正解=星）
   - 地域別制覇率ゲージ
   - ケッペン気候区分フィルター＆地理タグ検索（内陸国・島国・赤道直下・ミニ国家・激似あり）
   - 獲得お土産ギャラリー＆解放済み地理ことば辞典
   ========================================================================== */

(function (global) {
  "use strict";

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

  /* 赤道が通過する国・赤道直下エリア（緯度±6度以内） */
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
    if (tag === "equator") return EQUATOR_CODES.has(code) || Math.abs(Number(country.lat)) <= 5.5;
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
     サブタブ1：全197カ国スタンプ帳の描画
     ---------------------------------------------------------------------- */
  function renderCountriesGrid(gridEl, stampsMap, filters, onSelectCountry) {
    if (!gridEl) return;
    const allCountries = global.CountryData ? global.CountryData.getAll() : [];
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
        const majorClimate = String(c.koppen || "C").charAt(0).toUpperCase();

        let stampsHtml = "";
        if (unlocked) {
          if (st.study) stampsHtml += '<span class="stamp-badge stamp-blue">学習済</span>';
          if (st.battle) stampsHtml += '<span class="stamp-badge stamp-gold">本戦制覇</span>';
          if (st.reverse) stampsHtml += '<span class="stamp-badge stamp-star">逆トロッコ星</span>';
        } else {
          stampsHtml = '<span class="geo-tag-badge">未発見</span>';
        }

        return (
          '<button type="button" class="passport-country-tile ' +
          (unlocked ? "is-unlocked" : "is-locked") +
          '" data-country-code="' +
          escapeHtml(c.code) +
          '">' +
          '<img class="passport-tile-flag" src="' +
          escapeHtml(c.flagUrl) +
          '" alt="' +
          escapeHtml(unlocked ? c.name : "未発見の国旗") +
          '" loading="lazy" />' +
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
     サブタブ2：獲得お土産ギャラリーの描画
     ---------------------------------------------------------------------- */
  function renderSouvenirsGrid(gridEl, stampsMap, unlockedSouvenirsMap) {
    if (!gridEl) return;
    const allCountries = global.CountryData ? global.CountryData.getAll() : [];
    const extraMap = unlockedSouvenirsMap || {};

    const unlockedList = [];
    const lockedList = [];

    allCountries.forEach(function (c) {
      const st = normalizeStampRecord(stampsMap[c.code]);
      const hasSouvenir = Boolean(st.souvenir || extraMap[c.code]);
      if (hasSouvenir) {
        unlockedList.push(c);
      } else {
        lockedList.push(c);
      }
    });

    const combined = unlockedList.concat(lockedList);
    gridEl.innerHTML = combined
      .map(function (c) {
        const st = normalizeStampRecord(stampsMap[c.code]);
        const hasSouvenir = Boolean(st.souvenir || extraMap[c.code]);
        const rawSouvenir = c.souvenir && typeof c.souvenir === "object" ? c.souvenir.title : c.souvenir;
        const cleanSouvenir = stripEmoji(rawSouvenir);
        if (hasSouvenir) {
          return (
            '<article class="souvenir-tile">' +
            '<div style="display:flex;align-items:center;gap:12px;margin-bottom:8px;">' +
            '<img class="chip-flag" style="width:48px;height:32px;" src="' +
            escapeHtml(c.flagUrl) +
            '" alt="' +
            escapeHtml(c.name) +
            '" />' +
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

        return (
          '<article class="souvenir-tile is-locked">' +
          "<strong>未獲得のお土産（No." + c.index + "）</strong>" +
          "<p>" +
          escapeHtml(c.region + "エリアのトロッコクリアや学習で手に入ります。") +
          "</p>" +
          "</article>"
        );
      })
      .join("");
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
        cb.onSelectCountry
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
        renderSouvenirsGrid(souvenirsGrid, stampsMap, souvenirsMap);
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
    renderPassportScreen: renderPassportScreen
  };
})(window);
