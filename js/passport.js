/* ==========================================================================
   js/passport.js
   トロッコアドベンチャー：ワールドフラッグ197
   パスポート図鑑エンジン ＋ お土産解放テスト（案A）
   - 3段階スタンプ連動（学習モード正解=青 / 本戦正解=金 / 逆トロッコ正解=星）
   - 地域別制覇率ゲージ
   - ケッペン気候区分フィルター＆地理タグ検索
   - 獲得お土産ギャラリー＆解放済み地理ことば辞典
   - 詳細モーダル内「お土産解放テスト（4択）」エンジン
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
     （獲得済み → スタンプ済・テスト解放可能 → 未発見 の順に整理）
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
            '<img class="chip-flag" style="width:48px;height:32px;object-fit:cover;border-radius:4px;border:1px solid #94a3b8;" src="' +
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

        if (countryUnlocked) {
          return (
            '<article class="souvenir-tile is-challengeable">' +
            '<div style="display:flex;align-items:center;gap:12px;margin-bottom:8px;">' +
            '<img style="width:48px;height:32px;object-fit:cover;border-radius:4px;border:1px solid #f59e0b;" src="' +
            escapeHtml(c.flagUrl) +
            '" alt="' +
            escapeHtml(c.name) +
            '" />' +
            "<div><strong>" +
            escapeHtml(c.name) +
            "のお土産（未解放）</strong><br /><span>" +
            escapeHtml(c.region + " ｜ スタンプ獲得済み") +
            "</span></div>" +
            "</div>" +
            "<p>この国の復習テスト（1問・4択）に正解するとお土産が解放されます。</p>" +
            '<button type="button" class="souvenir-challenge-btn" data-challenge-code="' +
            escapeHtml(c.code) +
            '">詳細を見てテストに挑戦</button>' +
            "</article>"
          );
        }

        return (
          '<article class="souvenir-tile is-locked">' +
          "<strong>未獲得のお土産（No." + c.index + "）</strong>" +
          "<p>" +
          escapeHtml(c.region + "エリアのトロッコで国を発見すると解放テストに挑戦できます。") +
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
     案A：詳細モーダル用「お土産解放テスト（1問・4択）」問題生成
     優先順位：①その国の詳細画面に登場する地理ことば → ②気候区分 → ③首都 → ④産業・輸出品
     ---------------------------------------------------------------------- */
  function buildSouvenirQuizQuestion(country, detailWrapEl, excludeKeys) {
    const excluded = new Set(Array.isArray(excludeKeys) ? excludeKeys : []);
    const allCountries = global.CountryData ? global.CountryData.getAll() : [];
    const allTerms = global.GlossaryHelper ? global.GlossaryHelper.getAllTerms() : [];
    const candidates = [];

    /* 1. この国の詳細カード内に実際に登場する地理ことばを抽出 */
    const foundTermIds = [];
    if (detailWrapEl) {
      detailWrapEl.querySelectorAll(".glossary-term[data-glossary-id]").forEach(function (el) {
        const id = el.getAttribute("data-glossary-id");
        if (id && foundTermIds.indexOf(id) === -1) {
          foundTermIds.push(id);
        }
      });
    }

    if (foundTermIds.length > 0 && allTerms.length >= 4) {
      shuffleArray(foundTermIds).forEach(function (tid) {
        const termObj = global.GlossaryHelper.getTermById(tid);
        if (!termObj) return;
        const distractors = shuffleArray(
          allTerms.filter(function (t) {
            return t.id !== termObj.id;
          })
        ).slice(0, 3);
        if (distractors.length < 3) return;

        const options = shuffleArray(
          [{ text: stripEmoji(termObj.desc), isCorrect: true }].concat(
            distractors.map(function (d) {
              return { text: stripEmoji(d.desc), isCorrect: false };
            })
          )
        );

        candidates.push({
          key: "glossary:" + termObj.id,
          priority: 1,
          badge: "地理ことばチェック",
          termId: termObj.id,
          question:
            "この国の解説に登場する「" +
            termObj.term +
            "（" +
            termObj.reading +
            "）」とは何のこと？",
          options: options,
          explanation:
            termObj.term + "：" + stripEmoji(termObj.desc) + "（例：" + stripEmoji(termObj.example) + "）"
        });
      });
    }

    /* 2. ケッペン気候区分の特徴4択 */
    if (global.TroccoReport && typeof global.TroccoReport.getClimateDetails === "function" && allCountries.length >= 4) {
      const targetClimate = global.TroccoReport.getClimateDetails(country);
      const usedFeelings = new Set([targetClimate.feelingText]);
      const majorLetter = String(targetClimate.koppenCode || "").charAt(0).toUpperCase();

      const otherFeelings = [];
      const diffMajorPool = shuffleArray(allCountries).filter(function (c) {
        return c.code !== country.code && String(c.koppen || "").charAt(0).toUpperCase() !== majorLetter;
      });
      const sameMajorPool = shuffleArray(allCountries).filter(function (c) {
        return c.code !== country.code && String(c.koppen || "").charAt(0).toUpperCase() === majorLetter;
      });

      diffMajorPool.concat(sameMajorPool).forEach(function (other) {
        if (otherFeelings.length >= 3) return;
        const det = global.TroccoReport.getClimateDetails(other);
        if (!det || !det.feelingText || usedFeelings.has(det.feelingText)) return;
        usedFeelings.add(det.feelingText);
        otherFeelings.push(det.feelingText);
      });

      if (otherFeelings.length === 3) {
        candidates.push({
          key: "climate:" + country.code,
          priority: 2,
          badge: "気候区分チェック",
          termId: null,
          question:
            country.name +
            "の気候区分「" +
            targetClimate.climateName +
            "（記号：" +
            targetClimate.koppenCode +
            "）」の特徴はどれ？",
          options: shuffleArray(
            [{ text: stripEmoji(targetClimate.feelingText), isCorrect: true }].concat(
              otherFeelings.map(function (txt) {
                return { text: stripEmoji(txt), isCorrect: false };
              })
            )
          ),
          explanation:
            country.name +
            "の気候は「" +
            targetClimate.climateName +
            "（" +
            targetClimate.koppenCode +
            "）」です。" +
            stripEmoji(targetClimate.feelingText)
        });
      }
    }

    /* 3. 首都4択（同地域の国を優先してダミーを作成） */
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
          key: "capital:" + country.code,
          priority: 3,
          badge: "首都チェック",
          termId: null,
          question: country.name + "（地域：" + country.region + "）の首都はどこ？",
          options: shuffleArray(
            [{ text: country.capital, isCorrect: true }].concat(
              dummyCaps.map(function (cap) {
                return { text: cap, isCorrect: false };
              })
            )
          ),
          explanation: country.name + "の首都は「" + country.capital + "」です。"
        });
      }
    }

    /* 4. 主な産業・輸出品4択 */
    const cleanProd = stripEmoji(country.product);
    if (cleanProd && allCountries.length >= 4) {
      const usedProds = new Set([cleanProd]);
      const dummyProds = [];
      shuffleArray(allCountries).forEach(function (other) {
        if (dummyProds.length >= 3) return;
        if (other.code === country.code) return;
        const p = stripEmoji(other.product);
        if (!p || usedProds.has(p)) return;
        usedProds.add(p);
        dummyProds.push(p);
      });

      if (dummyProds.length === 3) {
        candidates.push({
          key: "product:" + country.code,
          priority: 4,
          badge: "産業・輸出品チェック",
          termId: null,
          question: country.name + "の主な産業・輸出品として正しいものはどれ？",
          options: shuffleArray(
            [{ text: cleanProd, isCorrect: true }].concat(
              dummyProds.map(function (p) {
                return { text: p, isCorrect: false };
              })
            )
          ),
          explanation: country.name + "の主な産業・輸出品は「" + cleanProd + "」です。"
        });
      }
    }

    if (candidates.length === 0) return null;

    /* 未出題の問題を優先し、初回は地理ことば（priority: 1）を最優先 */
    const fresh = candidates.filter(function (q) {
      return !excluded.has(q.key);
    });
    const pool = fresh.length > 0 ? fresh : candidates;

    if (excluded.size === 0) {
      pool.sort(function (a, b) {
        return a.priority - b.priority;
      });
      return pool[0];
    }

    return pool[Math.floor(Math.random() * pool.length)];
  }

  /* ----------------------------------------------------------------------
     詳細モーダル描画 ＋ お土産解放テスト（案A）コントローラ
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
    const askedKeys = [];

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
          '<span class="stamp-badge stamp-souvenir">お土産獲得済み</span>' +
          '<h4 class="souvenir-unlock-title">' +
          escapeHtml(country.name) +
          "のご当地お土産：「" +
          escapeHtml(souvenirName) +
          "」</h4>" +
          '<p class="souvenir-unlock-note">パスポートの「獲得お土産ギャラリー」に登録されています。</p>' +
          "</div>";
        return;
      }

      unlockArea.innerHTML =
        '<div class="souvenir-unlock-banner">' +
        '<div class="souvenir-unlock-header">' +
        "<div>" +
        '<span class="reward-tag">お土産 未解放</span>' +
        '<h4 class="souvenir-unlock-title">' +
        escapeHtml(country.name) +
        "のご当地お土産を解放しよう</h4>" +
        "</div>" +
        '<button type="button" id="btn-start-souvenir-quiz" class="primary-launch-btn" style="width:auto;min-height:46px;font-size:16px;padding:10px 18px;">お土産解放テストに挑戦（1問・4択）</button>' +
        "</div>" +
        '<p class="souvenir-unlock-note">下の詳細データや点線の地理ことばを読んでから挑戦すると、正解したその場でお土産が解放されます。</p>' +
        "</div>";

      const startBtn = document.getElementById("btn-start-souvenir-quiz");
      if (startBtn) {
        startBtn.onclick = function () {
          if (global.TroccoAudio) global.TroccoAudio.playClick();
          startSouvenirQuiz();
        };
      }
    }

    function startSouvenirQuiz() {
      if (!unlockArea || !detailWrap) return;
      const quiz = buildSouvenirQuizQuestion(country, detailWrap, askedKeys);
      if (!quiz) {
        if (typeof cb.onNotify === "function") {
          cb.onNotify("テスト問題の作成に失敗しました。");
        }
        return;
      }

      askedKeys.push(quiz.key);
      /* カンニング防止のため詳細データを一時的に隠す */
      detailWrap.hidden = true;

      unlockArea.innerHTML =
        '<div class="souvenir-quiz-box">' +
        '<span class="souvenir-quiz-tag">お土産解放テスト ｜ ' +
        escapeHtml(quiz.badge) +
        "</span>" +
        '<h4 class="souvenir-quiz-question">' +
        escapeHtml(quiz.question) +
        "</h4>" +
        '<div class="souvenir-quiz-options">' +
        quiz.options
          .map(function (opt, idx) {
            return (
              '<button type="button" class="souvenir-quiz-option" data-opt-index="' +
              idx +
              '">' +
              (idx + 1) +
              ". " +
              escapeHtml(opt.text) +
              "</button>"
            );
          })
          .join("") +
        "</div>" +
        '<div id="souvenir-quiz-feedback-area"></div>' +
        '<div class="souvenir-quiz-actions" id="souvenir-quiz-cancel-row">' +
        '<button type="button" id="btn-souvenir-quiz-cancel" class="pill-btn">詳細データに戻る</button>' +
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
            hasSouvenir = true;
            if (global.TroccoAudio) global.TroccoAudio.playCorrect(2);
            if (typeof cb.onUnlockSouvenir === "function") {
              cb.onUnlockSouvenir(country.code, quiz.termId);
            }

            if (feedbackArea) {
              feedbackArea.innerHTML =
                '<div class="souvenir-quiz-feedback is-correct">' +
                '<span class="reward-tag">正解！ご当地お土産を解放しました</span>' +
                '<h4 class="souvenir-unlock-title">' +
                escapeHtml(country.name) +
                "「" +
                escapeHtml(souvenirName) +
                "」を獲得！</h4>" +
                '<p class="souvenir-unlock-note">' +
                escapeHtml(quiz.explanation) +
                "</p>" +
                '<div class="souvenir-quiz-actions">' +
                '<button type="button" id="btn-souvenir-view-detail" class="primary-launch-btn" style="width:auto;min-height:44px;font-size:16px;padding:8px 18px;">詳細データを見る</button>' +
                "</div>" +
                "</div>";

              const viewBtn = document.getElementById("btn-souvenir-view-detail");
              if (viewBtn) {
                viewBtn.onclick = function () {
                  renderStatusBanner();
                };
              }
            }
          } else {
            if (global.TroccoAudio) global.TroccoAudio.playWrong();
            if (feedbackArea) {
              feedbackArea.innerHTML =
                '<div class="souvenir-quiz-feedback is-wrong">' +
                '<strong style="color:#b91c1c;">おしい！不正解です</strong>' +
                '<p class="souvenir-unlock-note">' +
                escapeHtml(quiz.explanation) +
                "</p>" +
                '<div class="souvenir-quiz-actions">' +
                '<button type="button" id="btn-souvenir-read-again" class="secondary-nav-btn">詳細データを読み直す</button>' +
                '<button type="button" id="btn-souvenir-retry" class="primary-launch-btn" style="width:auto;min-height:44px;font-size:16px;padding:8px 18px;">別の問題で再挑戦</button>' +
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
                  startSouvenirQuiz();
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
