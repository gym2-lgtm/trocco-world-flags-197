/**
 * js/passport.js
 * トロッコアドベンチャー：ワールドフラッグ197
 * 197カ国パスポート図鑑・国旗辞典・プロフィール別ランキングUI
 */

import { REGION_LABELS } from "./quiz.js";
import { ShareEngine } from "./share.js";
import { AudioEngine } from "./audio.js";

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export class PassportUI {
  /**
   * @param {Object} deps
   * @param {HTMLElement} deps.container パスポート画面の描画コンテナ
   * @param {Array<Object>} deps.countries 正規化済み197カ国配列
   * @param {Object} deps.storageAdapter セーブデータアクセス用アダプタ
   * @param {Function} deps.onAvatarChange マイ国旗変更時のコールバック
   * @param {Function} deps.onToast トースト通知コールバック
   */
  constructor({ container, countries, storageAdapter, onAvatarChange, onToast }) {
    this.container = container;
    this.countries = countries || [];
    this.byCode = new Map(this.countries.map((c) => [c.code, c]));
    this.storage = storageAdapter;
    this.onAvatarChange = onAvatarChange || (() => {});
    this.onToast = onToast || (() => {});

    this.state = {
      activeTab: "atlas", // "atlas" | "ranking"
      regionFilter: "all",
      statusFilter: "all", // "all" | "unlocked" | "locked" | "weak" | "souvenir"
      searchQuery: "",
      selectedCode: null
    };
  }

  /**
   * 現在のアクティブプロフィールの図鑑統計を計算する
   */
  computeStats(profile = this.storage.getActiveProfile()) {
    const progress = profile?.progress || {};
    const totalCountries = this.countries.length;

    let unlockedCount = 0;
    let blueCount = 0;
    let goldCount = 0;
    let starCount = 0;
    let souvenirCount = 0;

    const byRegion = {};
    for (const [key, label] of Object.entries(REGION_LABELS)) {
      byRegion[key] = { key, label, unlocked: 0, total: 0 };
    }

    for (const c of this.countries) {
      if (byRegion[c.region]) {
        byRegion[c.region].total += 1;
      }
      const rec = progress[c.code];
      if (!rec) continue;

      const hasAnyStamp = Boolean(rec.blue || rec.gold || rec.star || rec.correct > 0);
      if (hasAnyStamp) {
        unlockedCount += 1;
        if (byRegion[c.region]) byRegion[c.region].unlocked += 1;
      }
      if (rec.blue) blueCount += 1;
      if (rec.gold) goldCount += 1;
      if (rec.star) starCount += 1;
      if (rec.souvenir) souvenirCount += 1;
    }

    const completionRate =
      totalCountries > 0 ? Math.round((unlockedCount / totalCountries) * 1000) / 10 : 0;

    return {
      totalCountries,
      unlockedCount,
      completionRate,
      blueCount,
      goldCount,
      starCount,
      souvenirCount,
      byRegion
    };
  }

  render() {
    if (!this.container) return;

    const profile = this.storage.getActiveProfile();
    const stats = this.computeStats(profile);

    this.container.innerHTML = `
      <div class="passport-shell">
        <div class="passport-summary-card">
          <div class="passport-summary-top">
            <div>
              <div class="passport-owner">${escapeHtml(profile.name)} のパスポート</div>
              <div class="passport-rate">
                <strong>${stats.unlockedCount}</strong> / ${stats.totalCountries} カ国制覇（${stats.completionRate}%）
              </div>
            </div>
            <button type="button" class="btn btn-accent btn-sm" data-action="share-passport">
              📸 達成カードをシェア
            </button>
          </div>
          <div class="passport-progress-bar">
            <div class="passport-progress-fill" style="width:${stats.completionRate}%"></div>
          </div>
          <div class="passport-stamp-totals">
            <span class="stamp-pill stamp-blue">🔵 学習 ${stats.blueCount}</span>
            <span class="stamp-pill stamp-gold">🟡 本戦 ${stats.goldCount}</span>
            <span class="stamp-pill stamp-star">⭐ 逆引き ${stats.starCount}</span>
            <span class="stamp-pill stamp-souvenir">🎁 お土産 ${stats.souvenirCount}</span>
          </div>
        </div>

        <div class="passport-tabs">
          <button type="button" class="tab-btn ${this.state.activeTab === "atlas" ? "is-active" : ""}" data-tab="atlas">
            📘 国旗図鑑・辞典
          </button>
          <button type="button" class="tab-btn ${this.state.activeTab === "ranking" ? "is-active" : ""}" data-tab="ranking">
            🏆 ランキング
          </button>
        </div>

        <div class="passport-body">
          ${this.state.activeTab === "atlas" ? this._renderAtlasHtml(profile, stats) : this._renderRankingHtml()}
        </div>
      </div>
      ${this.state.selectedCode ? this._renderDetailModalHtml(this.state.selectedCode, profile) : ""}
    `;

    this._bindEvents();
  }

  _renderAtlasHtml(profile, stats) {
    const filtered = this._getFilteredCountries(profile);
    const regionButtons = [
      { key: "all", label: `すべて (${stats.totalCountries})` },
      ...Object.values(stats.byRegion).map((r) => ({
        key: r.key,
        label: `${r.label} (${r.unlocked}/${r.total})`
      }))
    ];

    const statusButtons = [
      { key: "all", label: "全て" },
      { key: "unlocked", label: "制覇済" },
      { key: "locked", label: "未制覇" },
      { key: "weak", label: "苦手" },
      { key: "souvenir", label: "お土産済" }
    ];

    const progress = profile?.progress || {};
    const cardsHtml =
      filtered.length === 0
        ? `<div class="passport-empty">条件に一致する国が見つかりませんでした。</div>`
        : filtered
            .map((c) => {
              const rec = progress[c.code] || {};
              const unlocked = Boolean(rec.blue || rec.gold || rec.star || rec.correct > 0);
              const isWeak = (rec.wrong || 0) > (rec.correct || 0);
              const isAvatar = profile.avatarCode === c.code;
              return `
                <button type="button" class="flag-card ${unlocked ? "is-unlocked" : "is-locked"}" data-code="${escapeHtml(c.code)}">
                  <div class="flag-card-img-wrap">
                    <img src="${escapeHtml(c.flagUrl)}" alt="${escapeHtml(c.name)}" loading="lazy" />
                    ${isAvatar ? `<span class="flag-avatar-tag">MY</span>` : ""}
                    ${isWeak ? `<span class="flag-weak-tag">苦手</span>` : ""}
                  </div>
                  <div class="flag-card-name">${escapeHtml(c.name)}</div>
                  <div class="flag-card-stamps">
                    <span class="${rec.blue ? "on" : "off"}" title="学習スタンプ">●</span>
                    <span class="${rec.gold ? "on" : "off"}" title="本戦スタンプ">●</span>
                    <span class="${rec.star ? "on" : "off"}" title="逆引きスタンプ">★</span>
                    ${rec.souvenir ? `<span class="souvenir-dot" title="お土産取得済">🎁</span>` : ""}
                  </div>
                </button>
              `;
            })
            .join("");

    return `
      <div class="passport-controls">
        <input
          type="search"
          class="passport-search-input"
          placeholder="国名・首都・英語名で検索..."
          value="${escapeHtml(this.state.searchQuery)}"
          data-role="search-input"
        />
        <div class="chip-row" data-role="region-chips">
          ${regionButtons
            .map(
              (b) => `
              <button type="button" class="chip-btn ${this.state.regionFilter === b.key ? "is-active" : ""}" data-region="${b.key}">
                ${escapeHtml(b.label)}
              </button>
            `
            )
            .join("")}
        </div>
        <div class="chip-row" data-role="status-chips">
          ${statusButtons
            .map(
              (b) => `
              <button type="button" class="chip-btn chip-sub ${this.state.statusFilter === b.key ? "is-active" : ""}" data-status="${b.key}">
                ${escapeHtml(b.label)}
              </button>
            `
            )
            .join("")}
        </div>
      </div>
      <div class="passport-count-note">${filtered.length} カ国を表示中</div>
      <div class="flag-grid">${cardsHtml}</div>
    `;
  }

  _renderRankingHtml() {
    const profiles = this.storage.getAllProfiles();
    const ranked = profiles
      .map((p) => {
        const st = this.computeStats(p);
        return {
          id: p.id,
          name: p.name,
          avatarCode: p.avatarCode || "jp",
          unlockedCount: st.unlockedCount,
          completionRate: st.completionRate,
          endlessBest: Number(p.records?.endlessBest || 0),
          clearedCourses: Object.keys(p.records?.clearedCourses || {}).length,
          souvenirCount: st.souvenirCount
        };
      })
      .sort((a, b) => b.endlessBest - a.endlessBest || b.unlockedCount - a.unlockedCount);

    const activeId = this.storage.getActiveProfile()?.id;

    return `
      <div class="ranking-panel">
        <p class="ranking-lead">この端末に登録されているプレイヤーの記録ランキングです。</p>
        <div class="ranking-list">
          ${ranked
            .map((r, idx) => {
              const avatarCountry = this.byCode.get(r.avatarCode);
              const medal = idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `#${idx + 1}`;
              return `
                <div class="ranking-row ${r.id === activeId ? "is-self" : ""}">
                  <div class="ranking-rank">${medal}</div>
                  <div class="ranking-avatar">
                    ${
                      avatarCountry
                        ? `<img src="${escapeHtml(avatarCountry.flagUrl)}" alt="${escapeHtml(avatarCountry.name)}" />`
                        : "🌍"
                    }
                  </div>
                  <div class="ranking-info">
                    <div class="ranking-name">${escapeHtml(r.name)}</div>
                    <div class="ranking-sub">
                      制覇 ${r.unlockedCount}/197（${r.completionRate}%） ｜ お土産 ${r.souvenirCount}
                    </div>
                  </div>
                  <div class="ranking-score">
                    <div class="ranking-score-val">${r.endlessBest}問</div>
                    <div class="ranking-score-label">エンドレス最高</div>
                  </div>
                </div>
              `;
            })
            .join("")}
        </div>
      </div>
    `;
  }

  _renderDetailModalHtml(code, profile) {
    const c = this.byCode.get(code);
    if (!c) return "";
    const rec = profile?.progress?.[c.code] || {};
    const attempts = (rec.correct || 0) + (rec.wrong || 0);
    const rate = attempts > 0 ? Math.round(((rec.correct || 0) / attempts) * 100) : 0;
    const isAvatar = profile.avatarCode === c.code;

    const similarCountries = c.similar
      .map((sc) => this.byCode.get(sc))
      .filter(Boolean);

    return `
      <div class="detail-backdrop" data-action="close-detail">
        <div class="detail-modal" role="dialog" aria-modal="true" data-stop-propagation="true">
          <button type="button" class="detail-close-btn" data-action="close-detail" aria-label="閉じる">✕</button>

          <div class="detail-flag-box">
            <img src="${escapeHtml(c.flagUrl)}" alt="${escapeHtml(c.name)}" />
          </div>

          <h3 class="detail-title">${escapeHtml(c.name)}</h3>
          <div class="detail-subtitle">${escapeHtml(c.nameEn)} ｜ ${escapeHtml(c.regionLabel)}</div>

          <div class="detail-meta-grid">
            <div class="detail-meta-item">
              <span>首都</span>
              <strong>${escapeHtml(c.capital)}</strong>
            </div>
            <div class="detail-meta-item">
              <span>正答率</span>
              <strong>${attempts > 0 ? `${rate}% (${rec.correct || 0}/${attempts})` : "未挑戦"}</strong>
            </div>
            <div class="detail-meta-item">
              <span>ご当地お土産</span>
              <strong>${rec.souvenir ? `🎁 ${escapeHtml(c.souvenir)}` : "未獲得（クリアで解放）"}</strong>
            </div>
          </div>

          <div class="detail-stamps-row">
            <span class="stamp-pill ${rec.blue ? "stamp-blue" : "stamp-off"}">🔵 学習</span>
            <span class="stamp-pill ${rec.gold ? "stamp-gold" : "stamp-off"}">🟡 本戦</span>
            <span class="stamp-pill ${rec.star ? "stamp-star" : "stamp-off"}">⭐ 逆引き</span>
          </div>

          <div class="detail-trivia">
            <strong>国旗のポイント・豆知識</strong>
            <p>${escapeHtml(c.trivia)}</p>
          </div>

          ${
            similarCountries.length > 0
              ? `
            <div class="detail-similar">
              <strong>似ている国旗に注意！</strong>
              <div class="detail-similar-list">
                ${similarCountries
                  .map(
                    (sc) => `
                  <button type="button" class="similar-chip" data-code="${escapeHtml(sc.code)}">
                    <img src="${escapeHtml(sc.flagUrl)}" alt="${escapeHtml(sc.name)}" />
                    <span>${escapeHtml(sc.name)}</span>
                  </button>
                `
                  )
                  .join("")}
              </div>
            </div>
          `
              : ""
          }

          <div class="detail-actions">
            <button type="button" class="btn ${isAvatar ? "btn-secondary" : "btn-primary"}" data-action="set-avatar" data-code="${escapeHtml(c.code)}">
              ${isAvatar ? "✅ 現在のマイ国旗" : "🚩 マイ国旗に設定"}
            </button>
          </div>
        </div>
      </div>
    `;
  }

  _getFilteredCountries(profile) {
    const progress = profile?.progress || {};
    const q = this.state.searchQuery.trim().toLowerCase();

    return this.countries.filter((c) => {
      if (this.state.regionFilter !== "all" && c.region !== this.state.regionFilter) {
        return false;
      }

      const rec = progress[c.code] || {};
      const unlocked = Boolean(rec.blue || rec.gold || rec.star || rec.correct > 0);
      const isWeak = (rec.wrong || 0) > (rec.correct || 0);

      if (this.state.statusFilter === "unlocked" && !unlocked) return false;
      if (this.state.statusFilter === "locked" && unlocked) return false;
      if (this.state.statusFilter === "weak" && !isWeak) return false;
      if (this.state.statusFilter === "souvenir" && !rec.souvenir) return false;

      if (q) {
        const hay = `${c.name} ${c.kana} ${c.nameEn} ${c.capital} ${c.code}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }

  _bindEvents() {
    if (!this.container) return;

    // タブ切替
    this.container.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        AudioEngine.playButton();
        this.state.activeTab = btn.dataset.tab;
        this.render();
      });
    });

    // 地域フィルター
    this.container.querySelectorAll("[data-region]").forEach((btn) => {
      btn.addEventListener("click", () => {
        AudioEngine.playButton();
        this.state.regionFilter = btn.dataset.region;
        this.render();
      });
    });

    // 状態フィルター
    this.container.querySelectorAll("[data-status]").forEach((btn) => {
      btn.addEventListener("click", () => {
        AudioEngine.playButton();
        this.state.statusFilter = btn.dataset.status;
        this.render();
      });
    });

    // 検索入力
    const searchInput = this.container.querySelector('[data-role="search-input"]');
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        this.state.searchQuery = e.target.value;
        const pos = e.target.selectionStart;
        this.render();
        const nextInput = this.container.querySelector('[data-role="search-input"]');
        if (nextInput) {
          nextInput.focus();
          if (typeof pos === "number") nextInput.setSelectionRange(pos, pos);
        }
      });
    }

    // 国カードクリック / 類似国旗クリック
    this.container.querySelectorAll("[data-code]").forEach((el) => {
      if (el.dataset.action === "set-avatar") return;
      el.addEventListener("click", () => {
        AudioEngine.playButton();
        this.state.selectedCode = el.dataset.code;
        this.render();
      });
    });

    // モーダル閉じる
    this.container.querySelectorAll('[data-action="close-detail"]').forEach((el) => {
      el.addEventListener("click", (e) => {
        if (e.target !== el) return;
        AudioEngine.playButton();
        this.state.selectedCode = null;
        this.render();
      });
    });

    // マイ国旗設定
    const setAvatarBtn = this.container.querySelector('[data-action="set-avatar"]');
    if (setAvatarBtn) {
      setAvatarBtn.addEventListener("click", () => {
        const code = setAvatarBtn.dataset.code;
        AudioEngine.playStamp();
        this.storage.setAvatarCode(code);
        this.onAvatarChange(code);
        this.onToast("マイ国旗を更新しました！");
        this.render();
      });
    }

    // パスポート達成カードシェア
    const shareBtn = this.container.querySelector('[data-action="share-passport"]');
    if (shareBtn) {
      shareBtn.addEventListener("click", async () => {
        AudioEngine.playButton();
        shareBtn.disabled = true;
        try {
          const profile = this.storage.getActiveProfile();
          const stats = this.computeStats(profile);
          const avatar = this.byCode.get(profile.avatarCode || "jp");
          const blob = await ShareEngine.createPassportCardBlob({
            playerName: profile.name,
            stats,
            endlessBest: Number(profile.records?.endlessBest || 0),
            avatarFlagUrl: avatar?.flagUrl || null
          });
          const res = await ShareEngine.shareOrDownload(blob, {
            filename: `passport_197_${profile.id}.png`,
            title: "ワールドフラッグ197 パスポート達成記録",
            text: `${profile.name}のパスポート：世界${stats.unlockedCount}/197カ国制覇（${stats.completionRate}%）！ #ワールドフラッグ197`
          });
          this.onToast(res.message);
        } catch (err) {
          console.error(err);
          this.onToast("達成カードの生成に失敗しました。");
        } finally {
          shareBtn.disabled = false;
        }
      });
    }
  }
}
