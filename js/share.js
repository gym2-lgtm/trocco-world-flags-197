/* ==========================================================================
   js/share.js
   トロッコアドベンチャー：ワールドフラッグ197
   戦績カード画像の動的Canvas生成・保存 ＆ テキストコピーエンジン
   ※絵文字完全禁止・メイリオ最優先・CORS安全フォールバック・段位バッジ対応
   ========================================================================== */

(function (global) {
  "use strict";

  const FONT_STACK = '"Meiryo", "メイリオ", "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';

  function stripEmoji(text) {
    if (!text) return "";
    return String(text)
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{200D}]/gu, "")
      .replace(/\s{2,}/g, " ")
      .trim();
  }

  /* ----------------------------------------------------------------------
     CORS対応の画像ローダー（失敗時は null を返し Canvas 汚染を防止）
     ---------------------------------------------------------------------- */
  function loadCorsImage(url, timeoutMs) {
    return new Promise(function (resolve) {
      if (!url) {
        resolve(null);
        return;
      }
      const img = new Image();
      img.crossOrigin = "anonymous";
      let done = false;

      const timer = global.setTimeout(function () {
        if (done) return;
        done = true;
        resolve(null);
      }, timeoutMs || 3500);

      img.onload = function () {
        if (done) return;
        done = true;
        global.clearTimeout(timer);
        resolve(img);
      };

      img.onerror = function () {
        if (done) return;
        done = true;
        global.clearTimeout(timer);
        resolve(null);
      };

      img.src = url;
    });
  }

  /* ----------------------------------------------------------------------
     角丸矩形パス描画ヘルパー
     ---------------------------------------------------------------------- */
  function fillRoundRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
    ctx.fill();
  }

  function strokeRoundRect(ctx, x, y, w, h, r, lineWidth) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.lineWidth = lineWidth || 2;
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
    ctx.stroke();
  }

  /* ----------------------------------------------------------------------
     テキストの自動縮小フィット描画
     ---------------------------------------------------------------------- */
  function drawFittedText(ctx, text, x, y, maxWidth, startSize, minSize, weight) {
    const str = stripEmoji(text);
    let size = startSize;
    const fontWeight = weight || "bold";
    ctx.font = fontWeight + " " + size + "px " + FONT_STACK;
    while (ctx.measureText(str).width > maxWidth && size > minSize) {
      size -= 2;
      ctx.font = fontWeight + " " + size + "px " + FONT_STACK;
    }
    ctx.fillText(str, x, y);
  }

  /* ----------------------------------------------------------------------
     国旗画像の枠付き描画（画像未取得時は代替カードを描画）
     ---------------------------------------------------------------------- */
  function drawFlagBox(ctx, img, country, x, y, w, h) {
    ctx.save();
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(x, y, w, h);

    if (img && img.width > 0 && img.height > 0) {
      ctx.drawImage(img, x, y, w, h);
    } else {
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = "#f8fafc";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      drawFittedText(
        ctx,
        country ? country.name : "国旗",
        x + w / 2,
        y + h / 2,
        w - 16,
        24,
        16,
        "bold"
      );
    }

    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    ctx.restore();
  }

  /* ----------------------------------------------------------------------
     戦績シェア用テキスト生成（絵文字ゼロ・段位対応）
     ---------------------------------------------------------------------- */
  function buildShareText(params) {
    const p = params || {};
    const session = p.session || {};
    const profile = p.profile || { name: "プレイヤー" };
    const stats = p.progressStats || { totalUnlocked: 0, totalCount: 197, totalPercent: 0 };
    const souvenirCountry = p.souvenirCountry || null;
    const rankLabel = stripEmoji(profile.rankName || "検定未受検");

    const lines = [];
    lines.push("【トロッコアドベンチャー：ワールドフラッグ197】");
    lines.push("プレイヤー：" + stripEmoji(profile.name || "プレイヤー") + "（地理マスター検定：" + rankLabel + "）");
    lines.push("挑戦コース：" + stripEmoji(session.subtitle || "トロッコ本戦"));

    if (session.mode === "endless") {
      lines.push("連続正解記録：" + (session.correctCount || 0) + "問");
    } else {
      lines.push(
        "結果：" +
          (session.fellOut ? "トロッコ落下アウト" : "全問制覇クリア") +
          "（正解 " +
          (session.correctCount || 0) +
          " / " +
          (session.totalCount || 10) +
          "問）"
      );
    }

    lines.push("最大連続正解：" + (session.maxCombo || 0) + "問");
    lines.push(
      "パスポート図鑑：" +
        stats.totalUnlocked +
        " / " +
        stats.totalCount +
        "カ国制覇（" +
        stats.totalPercent +
        "%）"
    );

    if (!session.fellOut && souvenirCountry) {
      const rawSouvenir =
        souvenirCountry.souvenir && typeof souvenirCountry.souvenir === "object"
          ? souvenirCountry.souvenir.title
          : souvenirCountry.souvenir;
      lines.push(
        "獲得お土産：" +
          souvenirCountry.name +
          "「" +
          stripEmoji(rawSouvenir) +
          "」"
      );
    } else if (session.fellOut && session.fallRecord) {
      const fr = session.fallRecord;
      const chosenName = fr.chosenCountry ? fr.chosenCountry.name : "時間切れ（未選択）";
      lines.push(
        "落下ポイント：正解「" +
          fr.target.name +
          "」 vs 選択「" +
          chosenName +
          "」"
      );
    }

    return lines.join("\n");
  }

  /* ----------------------------------------------------------------------
     戦績カード画像（1200 x 675）のCanvas描画とPNG生成
     ---------------------------------------------------------------------- */
  async function generateShareCard(params) {
    const p = params || {};
    const session = p.session || {};
    const profile = p.profile || { name: "プレイヤー", avatarCode: "jp", rankName: "未受検", rankTier: "none" };
    const stats = p.progressStats || { totalUnlocked: 0, totalCount: 197, totalPercent: 0 };
    const souvenirCountry = p.souvenirCountry || null;

    const avatarCountry =
      global.CountryData && profile.avatarCode
        ? global.CountryData.getByCode(profile.avatarCode)
        : null;

    const fallRec = session.fellOut && session.fallRecord ? session.fallRecord : null;

    function toPngUrl(country) {
      if (!country || !country.code) return "";
      const base = country.flagPngUrl || ("https://flagcdn.com/w320/" + country.code + ".png");
      return base + (base.indexOf("?") === -1 ? "?cors=1" : "&cors=1");
    }

    const [avatarImg, souvenirFlagImg, correctFlagImg, wrongFlagImg] = await Promise.all([
      avatarCountry ? loadCorsImage(toPngUrl(avatarCountry)) : Promise.resolve(null),
      souvenirCountry ? loadCorsImage(toPngUrl(souvenirCountry)) : Promise.resolve(null),
      fallRec ? loadCorsImage(toPngUrl(fallRec.target)) : Promise.resolve(null),
      fallRec && fallRec.chosenCountry ? loadCorsImage(toPngUrl(fallRec.chosenCountry)) : Promise.resolve(null)
    ]);

    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 675;
    const ctx = canvas.getContext("2d");

    /* 1. 背景グラデーション */
    const bgGrad = ctx.createLinearGradient(0, 0, 1200, 675);
    bgGrad.addColorStop(0, "#0b1e33");
    bgGrad.addColorStop(0.55, "#123456");
    bgGrad.addColorStop(1, "#091728");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1200, 675);

    /* 外枠ゴールドライン */
    ctx.strokeStyle = "#ffca28";
    strokeRoundRect(ctx, 18, 18, 1164, 639, 22, 4);

    /* 2. ヘッダー帯 */
    ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
    fillRoundRect(ctx, 40, 36, 1120, 76, 14);

    ctx.fillStyle = "#ffca28";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.font = "bold 28px " + FONT_STACK;
    ctx.fillText("トロッコアドベンチャー：ワールドフラッグ197", 64, 74);

    ctx.fillStyle = "#e2e8f0";
    ctx.textAlign = "right";
    ctx.font = "bold 22px " + FONT_STACK;
    ctx.fillText("プレイ戦績レポートカード", 1134, 74);

    /* 3. 左カラム：プレイヤー情報＆スコアパネル */
    ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
    fillRoundRect(ctx, 40, 132, 560, 496, 18);

    /* プレイヤーアイコン＆名前 */
    drawFlagBox(ctx, avatarImg, avatarCountry, 68, 158, 72, 48);
    ctx.fillStyle = "#0f172a";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    drawFittedText(
      ctx,
      stripEmoji(profile.name || "プレイヤー"),
      154,
      182,
      250,
      28,
      20,
      "bold"
    );

    /* 認定段位バッジ（プレイヤー名右側） */
    const rankTier = profile.rankTier || "none";
    const rankText = stripEmoji(profile.rankName || "検定未受検");
    ctx.fillStyle =
      rankTier === "dan" ? "#b45309" : rankTier === "kyu" ? "#0284c7" : "#64748b";
    fillRoundRect(ctx, 412, 162, 160, 40, 20);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    drawFittedText(
      ctx,
      rankTier === "none" ? "検定：未受検" : "認定：" + rankText,
      492,
      182,
      142,
      19,
      14,
      "bold"
    );

    /* ステータスバッジ */
    const isClear = !session.fellOut;
    ctx.fillStyle = isClear ? "#15803d" : "#dc2626";
    fillRoundRect(ctx, 68, 226, 260, 44, 10);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.font = "bold 22px " + FONT_STACK;
    ctx.fillText(
      session.fellOut ? "トロッコ落下アウト" : session.isNonStopStudy ? "学習ステージ完了" : "全問制覇クリア",
      198,
      248
    );

    /* モード・コース名 */
    ctx.fillStyle = "#334155";
    ctx.textAlign = "left";
    drawFittedText(
      ctx,
      stripEmoji(session.subtitle || "トロッコ本戦"),
      68,
      298,
      504,
      22,
      16,
      "bold"
    );

    /* メインスコア表示 */
    ctx.fillStyle = "#0f172a";
    const mainScoreText =
      session.mode === "endless"
        ? "連続正解：" + (session.correctCount || 0) + "問"
        : "正解数：" + (session.correctCount || 0) + " / " + (session.totalCount || 10) + "問";
    drawFittedText(ctx, mainScoreText, 68, 368, 504, 52, 34, "bold");

    /* サブ指標ボックス（最大コンボ・図鑑制覇率） */
    ctx.fillStyle = "#f1f5f9";
    fillRoundRect(ctx, 68, 424, 242, 92, 12);
    fillRoundRect(ctx, 330, 424, 242, 92, 12);

    ctx.fillStyle = "#475569";
    ctx.font = "bold 18px " + FONT_STACK;
    ctx.fillText("最大連続正解", 86, 452);
    ctx.fillText("図鑑制覇率", 348, 452);

    ctx.fillStyle = "#0f2942";
    ctx.font = "bold 30px " + FONT_STACK;
    ctx.fillText((session.maxCombo || 0) + "問", 86, 490);
    ctx.fillText(stats.totalPercent + "%", 348, 490);

    /* 制覇国数バー */
    ctx.fillStyle = "#334155";
    ctx.font = "bold 19px " + FONT_STACK;
    ctx.fillText(
      "パスポート図鑑：" + stats.totalUnlocked + " / " + stats.totalCount + "カ国アンロック",
      68,
      556
    );
    ctx.fillStyle = "#cbd5e1";
    fillRoundRect(ctx, 68, 576, 504, 22, 11);
    const barW = Math.max(12, Math.round((504 * Math.min(100, stats.totalPercent)) / 100));
    ctx.fillStyle = "#ea580c";
    fillRoundRect(ctx, 68, 576, barW, 22, 11);

    /* 4. 右カラム：獲得お土産 または 落下時の比較国旗 */
    ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
    fillRoundRect(ctx, 624, 132, 536, 496, 18);

    if (fallRec) {
      ctx.fillStyle = "#b91c1c";
      fillRoundRect(ctx, 650, 156, 484, 46, 10);
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.font = "bold 22px " + FONT_STACK;
      ctx.fillText("落下ポイント：国旗の比較チェック", 892, 179);

      ctx.fillStyle = "#f0fdf4";
      fillRoundRect(ctx, 650, 216, 232, 214, 12);
      ctx.strokeStyle = "#15803d";
      strokeRoundRect(ctx, 650, 216, 232, 214, 12, 3);

      ctx.fillStyle = "#15803d";
      ctx.font = "bold 18px " + FONT_STACK;
      ctx.fillText("正解のルート", 766, 238);
      drawFlagBox(ctx, correctFlagImg, fallRec.target, 694, 256, 144, 96);
      ctx.fillStyle = "#0f172a";
      drawFittedText(ctx, fallRec.target.name, 766, 378, 208, 21, 15, "bold");
      ctx.fillStyle = "#334155";
      drawFittedText(ctx, fallRec.target.region, 766, 408, 208, 17, 14, "normal");

      const chosen = fallRec.chosenCountry || {
        name: "時間切れ（未選択）",
        region: "分岐の中央に衝突",
        flagTip: "制限時間内に左右を選択できませんでした"
      };

      ctx.fillStyle = "#fef2f2";
      fillRoundRect(ctx, 902, 216, 232, 214, 12);
      ctx.strokeStyle = "#dc2626";
      strokeRoundRect(ctx, 902, 216, 232, 214, 12, 3);

      ctx.fillStyle = "#dc2626";
      ctx.font = "bold 18px " + FONT_STACK;
      ctx.fillText("選んだルート", 1018, 238);
      drawFlagBox(ctx, wrongFlagImg, chosen, 946, 256, 144, 96);
      ctx.fillStyle = "#0f172a";
      drawFittedText(ctx, chosen.name, 1018, 378, 208, 21, 15, "bold");
      ctx.fillStyle = "#334155";
      drawFittedText(ctx, chosen.region, 1018, 408, 208, 17, 14, "normal");

      function drawTwoLineText(text, x, y, maxWidth, lineHeight, fontSize, weight) {
        const str = stripEmoji(text);
        const fontWeight = weight || "normal";
        ctx.font = fontWeight + " " + fontSize + "px " + FONT_STACK;

        if (ctx.measureText(str).width <= maxWidth) {
          ctx.fillText(str, x, y);
          return;
        }

        let line1 = "";
        let splitIdx = 0;
        for (let i = 0; i < str.length; i++) {
          const next = line1 + str[i];
          if (ctx.measureText(next).width > maxWidth) {
            break;
          }
          line1 = next;
          splitIdx = i + 1;
        }

        const line2 = str.slice(splitIdx);
        ctx.fillText(line1, x, y);
        if (line2) {
          drawFittedText(ctx, line2, x, y + lineHeight, maxWidth, fontSize, 12, fontWeight);
        }
      }

      ctx.fillStyle = "#fff1f2";
      fillRoundRect(ctx, 650, 444, 484, 162, 12);
      ctx.fillStyle = "#881337";
      ctx.textAlign = "left";
      drawTwoLineText(
        "正解の特徴：" + stripEmoji(fallRec.target.flagTip),
        668,
        472,
        448,
        24,
        16,
        "bold"
      );
      drawTwoLineText(
        "選択の特徴：" + stripEmoji(chosen.flagTip),
        668,
        536,
        448,
        24,
        16,
        "normal"
      );
    } else if (souvenirCountry) {
      ctx.fillStyle = "#b45309";
      fillRoundRect(ctx, 650, 156, 484, 46, 10);
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.font = "bold 22px " + FONT_STACK;
      ctx.fillText("クリア報酬：ご当地お土産カード獲得", 892, 179);

      ctx.fillStyle = "#fffbeb";
      fillRoundRect(ctx, 650, 222, 484, 382, 14);
      ctx.strokeStyle = "#f59e0b";
      strokeRoundRect(ctx, 650, 222, 484, 382, 14, 3);

      drawFlagBox(ctx, souvenirFlagImg, souvenirCountry, 782, 248, 220, 146);

      ctx.fillStyle = "#78350f";
      ctx.textAlign = "center";
      drawFittedText(
        ctx,
        souvenirCountry.name + "のご当地お土産",
        892,
        428,
        444,
        24,
        18,
        "bold"
      );

      const rawSouvenirTitle =
        souvenirCountry.souvenir && typeof souvenirCountry.souvenir === "object"
          ? souvenirCountry.souvenir.title
          : souvenirCountry.souvenir;

      ctx.fillStyle = "#0f172a";
      drawFittedText(
        ctx,
        stripEmoji(rawSouvenirTitle),
        892,
        476,
        444,
        32,
        20,
        "bold"
      );

      ctx.fillStyle = "#451a03";
      drawFittedText(
        ctx,
        "地域：" + souvenirCountry.region + " ／ 首都：" + souvenirCountry.capital,
        892,
        526,
        444,
        20,
        16,
        "normal"
      );

      drawFittedText(
        ctx,
        "主な産業：" + stripEmoji(souvenirCountry.product),
        892,
        564,
        444,
        19,
        16,
        "normal"
      );
    } else {
      ctx.fillStyle = "#0f2942";
      fillRoundRect(ctx, 650, 156, 484, 46, 10);
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.font = "bold 22px " + FONT_STACK;
      ctx.fillText("全197カ国パスポート制覇への道", 892, 179);

      ctx.fillStyle = "#f8fafc";
      fillRoundRect(ctx, 650, 222, 484, 382, 14);
      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 26px " + FONT_STACK;
      ctx.fillText("全197カ国の国旗と地理をマスターしよう", 892, 370);
      ctx.fillStyle = "#334155";
      ctx.font = "bold 20px " + FONT_STACK;
      ctx.fillText("学習モード・本戦・地理マスター検定に挑戦", 892, 425);
    }

    let dataUrl = "";
    try {
      dataUrl = canvas.toDataURL("image/png");
    } catch (err) {
      dataUrl = "";
    }

    return {
      dataUrl: dataUrl,
      shareText: buildShareText(p)
    };
  }

  /* ----------------------------------------------------------------------
     ダウンロード保存 ＆ クリップボードコピー実行
     ---------------------------------------------------------------------- */
  function downloadDataUrl(dataUrl, filename) {
    if (!dataUrl) return false;
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = filename || "trocco-worldflag197-result.png";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return true;
  }

  async function copyTextToClipboard(text) {
    if (!text) return false;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (e) {
        /* フォールバックへ */
      }
    }

    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return Boolean(ok);
    } catch (e) {
      return false;
    }
  }

  /* ----------------------------------------------------------------------
     シェアモーダル表示コントローラ
     ---------------------------------------------------------------------- */
  async function openShareModal(params, onNotify) {
    const modal = document.getElementById("modal-share");
    const previewImg = document.getElementById("share-preview-img");
    const downloadBtn = document.getElementById("btn-share-download");
    const copyBtn = document.getElementById("btn-share-copy");
    const closeBtn = document.getElementById("btn-close-share");

    if (!modal) return;
    modal.hidden = false;

    let generated = { dataUrl: "", shareText: buildShareText(params) };
    try {
      generated = await generateShareCard(params);
    } catch (err) {
      console.error("[Share] 戦績カード生成エラー:", err);
      if (typeof onNotify === "function") {
        onNotify("カード画像の生成中にエラーが発生しました。");
      }
    }

    if (previewImg && generated.dataUrl) {
      previewImg.src = generated.dataUrl;
    }

    if (downloadBtn) {
      downloadBtn.onclick = function () {
        const stamp = new Date().toISOString().slice(0, 10);
        const ok = downloadDataUrl(generated.dataUrl, "worldflag197-" + stamp + ".png");
        if (typeof onNotify === "function") {
          onNotify(ok ? "戦績カード画像を保存しました。" : "画像の保存に失敗しました。");
        }
      };
    }

    if (copyBtn) {
      copyBtn.onclick = async function () {
        const ok = await copyTextToClipboard(generated.shareText);
        if (typeof onNotify === "function") {
          onNotify(ok ? "戦績テキストをコピーしました。" : "コピーに失敗しました。");
        }
      };
    }

    if (closeBtn) {
      closeBtn.onclick = function () {
        modal.hidden = true;
      };
    }
  }

  global.TroccoShare = {
    buildShareText: buildShareText,
    generateShareCard: generateShareCard,
    downloadDataUrl: downloadDataUrl,
    copyTextToClipboard: copyTextToClipboard,
    openShareModal: openShareModal
  };
})(window);
