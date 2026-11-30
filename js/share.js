/**
 * js/share.js
 * トロッコアドベンチャー：ワールドフラッグ197
 * プレイ結果カード・パスポート達成カードの画像生成 ＆ Web Share / ダウンロード機能
 */

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function loadImageSafe(url) {
  return new Promise((resolve) => {
    if (!url) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("画像データの生成に失敗しました。"));
      }, "image/png");
    } catch (err) {
      reject(err);
    }
  });
}

export class ShareManager {
  /**
   * プレイ結果シェアカード（1200×630 PNG）を生成
   */
  async createResultCardBlob({
    playerName = "プレイヤー",
    modeLabel = "本戦モード",
    courseLabel = "世界ミックス",
    difficultyLabel = "ふつう",
    score = 0,
    total = 10,
    cleared = false,
    isEndless = false,
    isNewRecord = false,
    unlockedCount = 0,
    totalCountries = 197,
    avatarFlagUrl = null,
    souvenirName = null
  }) {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext("2d");

    // 背景グラデーション
    const grad = ctx.createLinearGradient(0, 0, 1200, 630);
    if (cleared || isNewRecord) {
      grad.addColorStop(0, "#0f172a");
      grad.addColorStop(0.5, "#1d4ed8");
      grad.addColorStop(1, "#0284c7");
    } else {
      grad.addColorStop(0, "#1e1b4b");
      grad.addColorStop(0.6, "#312e81");
      grad.addColorStop(1, "#4338ca");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 630);

    // 装飾ドットパターン
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    for (let x = 40; x < 1200; x += 64) {
      for (let y = 40; y < 630; y += 64) {
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // メインカード枠
    drawRoundedRect(ctx, 48, 42, 1104, 546, 32);
    ctx.fillStyle = "rgba(255,255,255,0.96)";
    ctx.fill();

    // ヘッダー帯
    drawRoundedRect(ctx, 48, 42, 1104, 110, 32);
    ctx.fillStyle = cleared ? "#f59e0b" : "#2563eb";
    ctx.fill();
    ctx.fillRect(48, 112, 1104, 40);

    // タイトルロゴ
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 34px 'Hiragino Kaku Gothic ProN', 'Yu Gothic', sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("🚂 トロッコアドベンチャー：ワールドフラッグ197", 84, 98);

    // 右上ステータスバッジ
    const badgeText = isNewRecord ? "NEW RECORD!" : cleared ? "COMPLETE!" : "CHALLENGE";
    drawRoundedRect(ctx, 900, 68, 220, 56, 28);
    ctx.fillStyle = "rgba(15,23,42,0.28)";
    ctx.fill();
    ctx.fillStyle = "#fffbeb";
    ctx.font = "900 24px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(badgeText, 1010, 97);

    // プレイヤー情報＋マイ国旗
    const flagImg = await loadImageSafe(avatarFlagUrl);
    if (flagImg) {
      ctx.save();
      drawRoundedRect(ctx, 88, 184, 114, 76, 10);
      ctx.clip();
      ctx.drawImage(flagImg, 88, 184, 114, 76);
      ctx.restore();
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 3;
      drawRoundedRect(ctx, 88, 184, 114, 76, 10);
      ctx.stroke();
    } else {
      drawRoundedRect(ctx, 88, 184, 114, 76, 10);
      ctx.fillStyle = "#e2e8f0";
      ctx.fill();
      ctx.fillStyle = "#475569";
      ctx.font = "bold 36px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("🌍", 145, 224);
    }

    ctx.textAlign = "left";
    ctx.fillStyle = "#0f172a";
    ctx.font = "900 40px 'Hiragino Kaku Gothic ProN', 'Yu Gothic', sans-serif";
    ctx.fillText(playerName, 224, 210);

    ctx.fillStyle = "#475569";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText(`${modeLabel} ｜ ${courseLabel}（${difficultyLabel}）`, 224, 250);

    // スコアメインパネル
    drawRoundedRect(ctx, 88, 294, 580, 240, 24);
    ctx.fillStyle = "#f1f5f9";
    ctx.fill();

    ctx.fillStyle = "#64748b";
    ctx.font = "bold 24px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(isEndless ? "連続正解記録" : "今回のスコア", 378, 340);

    ctx.fillStyle = cleared ? "#d97706" : "#1d4ed8";
    ctx.font = "900 108px sans-serif";
    const mainScoreText = isEndless ? `${score} 問` : `${score} / ${total}`;
    ctx.fillText(mainScoreText, 378, 434);

    if (souvenirName) {
      ctx.fillStyle = "#059669";
      ctx.font = "bold 23px sans-serif";
      ctx.fillText(`🎁 お土産ゲット：${souvenirName}`, 378, 508);
    }

    // 右側：図鑑制覇状況パネル
    drawRoundedRect(ctx, 700, 294, 412, 240, 24);
    ctx.fillStyle = "#eff6ff";
    ctx.fill();

    ctx.fillStyle = "#1e3a8a";
    ctx.font = "bold 24px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("パスポート図鑑 制覇率", 906, 342);

    const rate = totalCountries > 0 ? Math.round((unlockedCount / totalCountries) * 1000) / 10 : 0;
    ctx.fillStyle = "#0f172a";
    ctx.font = "900 62px sans-serif";
    ctx.fillText(`${unlockedCount} / ${totalCountries}`, 906, 416);

    // プログレスバー
    drawRoundedRect(ctx, 742, 466, 328, 22, 11);
    ctx.fillStyle = "#cbd5e1";
    ctx.fill();

    const barW = Math.max(18, (328 * Math.min(100, rate)) / 100);
    drawRoundedRect(ctx, 742, 466, barW, 22, 11);
    ctx.fillStyle = "#2563eb";
    ctx.fill();

    ctx.fillStyle = "#334155";
    ctx.font = "bold 22px sans-serif";
    ctx.fillText(`${rate}% 達成！`, 906, 512);

    return canvasToBlob(canvas);
  }

  /**
   * 197カ国パスポート図鑑 達成カード（1200×630 PNG）を生成
   */
  async createPassportCardBlob({
    playerName = "プレイヤー",
    stats,
    endlessBest = 0,
    avatarFlagUrl = null
  }) {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext("2d");

    // パスポート表紙風ネイビー背景
    const grad = ctx.createLinearGradient(0, 0, 1200, 630);
    grad.addColorStop(0, "#0c1b33");
    grad.addColorStop(1, "#1e3a5f");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 630);

    // 金色枠線
    drawRoundedRect(ctx, 32, 32, 1136, 566, 26);
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 5;
    ctx.stroke();

    // タイトル
    ctx.fillStyle = "#fcd34d";
    ctx.font = "900 34px 'Hiragino Kaku Gothic ProN', 'Yu Gothic', sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("📘 WORLD FLAG 197 PASSPORT", 72, 86);

    const flagImg = await loadImageSafe(avatarFlagUrl);
    if (flagImg) {
      ctx.save();
      drawRoundedRect(ctx, 72, 134, 120, 80, 10);
      ctx.clip();
      ctx.drawImage(flagImg, 72, 134, 120, 80);
      ctx.restore();
    }

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 44px 'Hiragino Kaku Gothic ProN', 'Yu Gothic', sans-serif";
    ctx.fillText(playerName, flagImg ? 216 : 72, 166);

    ctx.fillStyle = "#93c5fd";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText(
      `制覇数 ${stats.unlockedCount}/${stats.totalCountries}カ国（${stats.completionRate}%） ｜ エンドレス最高 ${endlessBest}問`,
      flagImg ? 216 : 72,
      208
    );

    // 3段階スタンプ＆お土産サマリー
    const badges = [
      { label: "青スタンプ（学習）", value: stats.blueCount, color: "#38bdf8" },
      { label: "金スタンプ（本戦）", value: stats.goldCount, color: "#fbbf24" },
      { label: "星スタンプ（逆引き）", value: stats.starCount, color: "#f472b6" },
      { label: "ご当地お土産", value: stats.souvenirCount, color: "#34d399" }
    ];

    badges.forEach((b, i) => {
      const bx = 72 + i * 268;
      drawRoundedRect(ctx, bx, 250, 246, 114, 18);
      ctx.fillStyle = "rgba(255,255,255,0.09)";
      ctx.fill();

      ctx.fillStyle = b.color;
      ctx.font = "bold 20px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(b.label, bx + 123, 286);

      ctx.fillStyle = "#ffffff";
      ctx.font = "900 44px sans-serif";
      ctx.fillText(String(b.value), bx + 123, 334);
    });

    // 地域別プログレス（2列×3行）
    const regions = Object.values(stats.byRegion || {});
    regions.forEach((reg, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const rx = 72 + col * 540;
      const ry = 398 + row * 60;
      const ratio = reg.total > 0 ? reg.unlocked / reg.total : 0;

      ctx.textAlign = "left";
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "bold 22px sans-serif";
      ctx.fillText(reg.label, rx, ry + 12);

      ctx.textAlign = "right";
      ctx.fillStyle = "#fcd34d";
      ctx.fillText(`${reg.unlocked} / ${reg.total}`, rx + 498, ry + 12);

      drawRoundedRect(ctx, rx, ry + 28, 498, 14, 7);
      ctx.fillStyle = "rgba(255,255,255,0.16)";
      ctx.fill();

      if (ratio > 0) {
        drawRoundedRect(ctx, rx, ry + 28, Math.max(14, 498 * ratio), 14, 7);
        ctx.fillStyle = "#38bdf8";
        ctx.fill();
      }
    });

    return canvasToBlob(canvas);
  }

  /**
   * 生成したPNG画像を共有（Web Share API優先、非対応環境はダウンロード＋テキストコピー）
   */
  async shareOrDownload(blob, {
    filename = "trocco_world_flags_197.png",
    title = "トロッコアドベンチャー：ワールドフラッグ197",
    text = "世界197カ国の国旗に挑戦中！"
  } = {}) {
    const file = new File([blob], filename, { type: "image/png" });

    // 1. Web Share API（画像ファイル添付対応）
    if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ title, text, files: [file] });
        return { method: "web-share", message: "シェア画面を開きました。" };
      } catch (err) {
        if (err && err.name === "AbortError") {
          return { method: "cancelled", message: "シェアをキャンセルしました。" };
        }
      }
    }

    // 2. フォールバック：PNG自動ダウンロード
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);

    // テキストもクリップボードへ補助コピー
    let copied = false;
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        copied = true;
      } catch {
        copied = false;
      }
    }

    return {
      method: "download",
      message: copied
        ? "結果画像を保存し、シェア用テキストをコピーしました。"
        : "結果画像を保存しました。"
    };
  }
}

export const ShareEngine = new ShareManager();
