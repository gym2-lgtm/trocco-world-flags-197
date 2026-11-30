/**
 * js/ruby.js
 * トロッコアドベンチャー：ワールドフラッグ197
 * 3段階ふりがな（ルビ）変換エンジン ＆ タップ式・地理ことば辞典連携モジュール
 *
 * マークアップ記法（データファイル側で使用）：
 * - [[漢字|かんじ]] : 難語ルビ（'all' と 'hard' でふりがな表示、'none' で非表示）
 * - {{漢字|かんじ}} : 基本ルビ（'all' のみふりがな表示、'hard' と 'none' で非表示）
 */

export const RUBY_MODES = Object.freeze({
  all: {
    id: 'all',
    buttonLabel: 'ルビ：すべて',
    description: 'すべてにふりがな（小学生低学年向け）',
    bodyClass: 'ruby-mode-all'
  },
  hard: {
    id: 'hard',
    buttonLabel: 'ルビ：むずかしい語',
    description: 'むずかしい言葉だけ（小学生高学年・中学生向け）',
    bodyClass: 'ruby-mode-hard'
  },
  none: {
    id: 'none',
    buttonLabel: 'ルビ：なし',
    description: 'ふりがななし（高校生・大人向け）',
    bodyClass: 'ruby-mode-none'
  }
});

const RUBY_CYCLE_ORDER = ['all', 'hard', 'none'];

/**
 * 内蔵フォールバック地理ことば辞典（ステップ5の data/glossary.js を登録すると上書き・拡張される）
 */
let glossaryMap = {
  'モノカルチャー経済': {
    reading: 'ものかるちゃーけいざい',
    desc: '1つか2つの特定の農産物や鉱産物の輸出に、国の経済の大部分をたよっているしくみです。',
    example: '例：カカオ豆の輸出が多いガーナや、原油にたよる産油国など。'
  },
  '内陸国': {
    reading: 'ないりくこく',
    desc: 'まわりに海がなく、国境のすべてがほかの国と陸地で接している国のことです。',
    example: '例：スイス、モンゴル、ボリビア、エチオピアなど。'
  },
  '一次産品': {
    reading: 'いちじさんぴん',
    desc: '農産物・水産物・林産物・鉱産物など、自然からとったままの加工されていない品物のことです。',
    example: '例：コーヒー豆、原油、鉄鉱石、天然ゴムなど。'
  },
  'ケッペン気候区分': {
    reading: 'けっぺんきこうくぶん',
    desc: 'ドイツの気候学者ケッペンが、気温・降水量・植物の育ち方をもとに世界の気候を5つのグループに分けたものです。',
    example: '例：熱帯（A）、乾燥帯（B）、温帯（C）、冷帯（D）、寒帯（E）。'
  },
  '地中海性気候': {
    reading: 'ちちゅうかいせいきこう',
    desc: '夏は晴れの日が続いて乾燥し、冬に雨が多く温暖になる気候（記号：Cs）です。',
    example: '例：イタリア、スペイン、ギリシャ、アメリカ・カリフォルニアなど。'
  },
  '熱帯雨林気候': {
    reading: 'ねったいうりんきこう',
    desc: '1年をとおして気温が高く、毎日スコールなどの強い雨がふる気候（記号：Af）です。',
    example: '例：ブラジルのアマゾン川流域、インドネシア、シンガポールなど。'
  },
  'サバナ気候': {
    reading: 'さばなきこう',
    desc: '1年じゅう暑く、雨が多い「雨季」と雨がほとんどふらない「乾季」がはっきり分かれる気候（記号：Aw）です。',
    example: '例：ケニア、タンザニア、ブラジル高原など。'
  },
  '赤道直下': {
    reading: 'せきどうちょっか',
    desc: '地球の北半球と南半球のちょうど真ん中を通る緯度0度の線（赤道）の上、またはすぐ近くの地域です。',
    example: '例：エクアドル、ケニア、インドネシアなど。'
  },
  'レアメタル': {
    reading: 'れあめたる',
    desc: '地球上にとれる量が少なかったり、取り出すのがむずかしかったりする希少な金属のことです。',
    example: '例：スマホ電池に使うリチウムやコバルトなど。'
  },
  '産油国': {
    reading: 'さんゆこく',
    desc: '地下や海底から原油（石油）を多くほり出して、世界へ輸出している国のことです。',
    example: '例：サウジアラビア、アラブ首長国連邦、ノルウェーなど。'
  }
};

/**
 * よく使う地理・国旗関連の漢字自動ルビ辞書
 * データ文にマークアップがない箇所にも、選択モードに応じて自動でルビを補完する
 */
const AUTO_RUBY_DICT = [
  // level: 'hard' は all・hard 両方で表示 / level: 'basic' は all のみ表示
  { word: '亜熱帯', rt: 'あねったい', level: 'hard' },
  { word: '亜寒帯', rt: 'あかんたい', level: 'hard' },
  { word: '地中海性気候', rt: 'ちちゅうかいせいきこう', level: 'hard' },
  { word: '西岸海洋性気候', rt: 'せいがんかいようせいきこう', level: 'hard' },
  { word: '温暖湿潤気候', rt: 'おんだんしつじゅんきこう', level: 'hard' },
  { word: '熱帯雨林気候', rt: 'ねったいうりんきこう', level: 'hard' },
  { word: 'ステップ気候', rt: 'すてっぷきこう', level: 'hard' },
  { word: '砂漠気候', rt: 'さばくきこう', level: 'hard' },
  { word: 'ツンドラ気候', rt: 'つんどらきこう', level: 'hard' },
  { word: '氷雪気候', rt: 'ひょうせつきこう', level: 'hard' },
  { word: '高山気候', rt: 'こうざんきこう', level: 'hard' },
  { word: '乾燥帯', rt: 'かんそうたい', level: 'hard' },
  { word: '降水量', rt: 'こうすいりょう', level: 'hard' },
  { word: '鉱産資源', rt: 'こうさんしげん', level: 'hard' },
  { word: '銅鉱石', rt: 'どうこうせき', level: 'hard' },
  { word: '鉄鉱石', rt: 'てっこうせき', level: 'hard' },
  { word: '天然ガス', rt: 'てんねんがす', level: 'basic' },
  { word: '一次産品', rt: 'いちじさんぴん', level: 'hard' },
  { word: '内陸国', rt: 'ないりくこく', level: 'hard' },
  { word: '産油国', rt: 'さんゆこく', level: 'hard' },
  { word: '紋章', rt: 'もんしょう', level: 'hard' },
  { word: '象徴', rt: 'しょうちょう', level: 'hard' },
  { word: '独立', rt: 'どくりつ', level: 'basic' },
  { word: '配色', rt: 'はいしょく', level: 'hard' },
  { word: '三色旗', rt: 'さんしょくき', level: 'hard' },
  { word: '十字', rt: 'じゅうじ', level: 'basic' },
  { word: '三日月', rt: 'みかづき', level: 'basic' },
  { word: '赤道', rt: 'せきどう', level: 'basic' },
  { word: '輸出', rt: 'ゆしゅつ', level: 'basic' },
  { word: '輸入', rt: 'ゆにゅう', level: 'basic' },
  { word: '産業', rt: 'さんぎょう', level: 'basic' },
  { word: '農業', rt: 'のうぎょう', level: 'basic' },
  { word: '工業', rt: 'こうぎょう', level: 'basic' },
  { word: '観光', rt: 'かんこう', level: 'basic' },
  { word: '首都', rt: 'しゅと', level: 'basic' },
  { word: '面積', rt: 'めんせき', level: 'basic' },
  { word: '距離', rt: 'きょり', level: 'hard' },
  { word: '気候', rt: 'きこう', level: 'basic' },
  { word: '経済', rt: 'けいざい', level: 'hard' },
  { word: '歴史', rt: 'れきし', level: 'basic' },
  { word: '地形', rt: 'ちけい', level: 'basic' },
  { word: '国旗', rt: 'こっき', level: 'basic' },
  { word: '大陸', rt: 'たいりく', level: 'basic' },
  { word: '半島', rt: 'はんとう', level: 'basic' },
  { word: '島国', rt: 'しまぐに', level: 'basic' },
  { word: '熱帯', rt: 'ねったい', level: 'basic' },
  { word: '温帯', rt: 'おんたい', level: 'basic' },
  { word: '冷帯', rt: 'れいたい', level: 'hard' },
  { word: '寒帯', rt: 'かんたい', level: 'hard' },
  { word: '雨季', rt: 'うき', level: 'hard' },
  { word: '乾季', rt: 'かんき', level: 'hard' },
  { word: '高原', rt: 'こうげん', level: 'basic' },
  { word: '砂漠', rt: 'さばく', level: 'hard' },
  { word: '山脈', rt: 'さんみゃく', level: 'basic' },
  { word: '原油', rt: 'げんゆ', level: 'hard' },
  { word: '原料', rt: 'げんりょう', level: 'basic' },
  { word: '材料', rt: 'ざいりょう', level: 'basic' }
].sort((a, b) => b.word.length - a.word.length);

let sortedGlossaryKeys = Object.keys(glossaryMap).sort((a, b) => b.length - a.length);
let glossaryTermHandler = null;

/**
 * 外部データ（data/glossary.js）の辞典マスターを登録・統合する
 */
export function registerGlossaryData(entries) {
  if (!entries || typeof entries !== 'object') return;
  glossaryMap = {
    ...glossaryMap,
    ...entries
  };
  sortedGlossaryKeys = Object.keys(glossaryMap).sort((a, b) => b.length - a.length);
}

/**
 * 辞典マスター全体を取得
 */
export function getGlossaryMap() {
  return { ...glossaryMap };
}

/**
 * 単一の用語解説を取得
 */
export function getGlossaryEntry(termKey) {
  return glossaryMap[termKey] || null;
}

/**
 * ルビモードのボタン表示名を取得
 */
export function getRubyModeLabel(mode) {
  const conf = RUBY_MODES[mode] || RUBY_MODES.hard;
  return conf.buttonLabel;
}

/**
 * 次のルビモードへ循環切替する（all -> hard -> none -> all）
 */
export function getNextRubyMode(currentMode) {
  const idx = RUBY_CYCLE_ORDER.indexOf(currentMode);
  return RUBY_CYCLE_ORDER[(idx + 1) % RUBY_CYCLE_ORDER.length];
}

/**
 * document.body のクラスと関連UIボタン表示を同期する
 */
export function applyRubyModeToDocument(mode) {
  const validMode = RUBY_MODES[mode] ? mode : 'hard';
  if (typeof document === 'undefined') return validMode;

  document.body.classList.remove('ruby-mode-all', 'ruby-mode-hard', 'ruby-mode-none');
  document.body.classList.add(RUBY_MODES[validMode].bodyClass);

  const label = RUBY_MODES[validMode].buttonLabel;
  const resultBtn = document.getElementById('btn-ruby-cycle-result');
  const passportBtn = document.getElementById('btn-ruby-cycle-passport');
  if (resultBtn) resultBtn.textContent = label;
  if (passportBtn) passportBtn.textContent = label;

  return validMode;
}

/**
 * HTMLエスケープ
 */
export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * ルビ記法を取り除いてプレーンテキストにする（シェア画像・テキストコピー用）
 */
export function stripRubyMarkup(text) {
  return String(text ?? '')
    .replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, '$1')
    .replace(/\{\{([^|}]+)\|([^}]+)\}\}/g, '$1');
}

/**
 * ルビ表示すべきか判定
 */
function shouldShowRuby(level, rubyMode) {
  if (rubyMode === 'none') return false;
  if (rubyMode === 'all') return true;
  // 'hard' モードは難語のみ表示
  return level === 'hard';
}

/**
 * 文字列内の明示的ルビ記法（[[...|...]] / {{...|...}}）をトークン化
 */
function tokenizeRubyMarkup(text) {
  const regex = /(\[\[([^|\]]+)\|([^\]]+)\]\]|\{\{([^|}]+)\|([^}]+)\}\})/g;
  const tokens = [];
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', value: text.slice(lastIndex, match.index) });
    }
    if (match[2] !== undefined) {
      tokens.push({ type: 'ruby', level: 'hard', base: match[2], rt: match[3] });
    } else {
      tokens.push({ type: 'ruby', level: 'basic', base: match[4], rt: match[5] });
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push({ type: 'text', value: text.slice(lastIndex) });
  }
  return tokens;
}

/**
 * プレーンテキストに自動ルビ辞書を適用してHTML化
 */
function applyAutoRubyToPlainText(plainText, rubyMode) {
  if (!plainText) return '';
  if (rubyMode === 'none') return escapeHtml(plainText);

  const activeEntries = AUTO_RUBY_DICT.filter((item) => shouldShowRuby(item.level, rubyMode));
  if (activeEntries.length === 0) return escapeHtml(plainText);

  let html = '';
  let i = 0;
  while (i < plainText.length) {
    let matched = null;
    for (const entry of activeEntries) {
      if (plainText.startsWith(entry.word, i)) {
        matched = entry;
        break;
      }
    }
    if (matched) {
      html += `<ruby>${escapeHtml(matched.word)}<rt>${escapeHtml(matched.rt)}</rt></ruby>`;
      i += matched.word.length;
    } else {
      html += escapeHtml(plainText[i]);
      i += 1;
    }
  }
  return html;
}

/**
 * プレーンテキストに対して地理ことば辞典リンク＋自動ルビを適用
 */
function renderPlainSegment(segment, rubyMode, linkGlossary) {
  if (!segment) return '';
  if (!linkGlossary || sortedGlossaryKeys.length === 0) {
    return applyAutoRubyToPlainText(segment, rubyMode);
  }

  let html = '';
  let i = 0;
  let plainBuffer = '';

  const flushPlain = () => {
    if (plainBuffer) {
      html += applyAutoRubyToPlainText(plainBuffer, rubyMode);
      plainBuffer = '';
    }
  };

  while (i < segment.length) {
    let foundKey = null;
    for (const key of sortedGlossaryKeys) {
      if (segment.startsWith(key, i)) {
        foundKey = key;
        break;
      }
    }
    if (foundKey) {
      flushPlain();
      const innerHtml = applyAutoRubyToPlainText(foundKey, rubyMode);
      html += `<span class="glossary-term" role="button" tabindex="0" data-term="${escapeHtml(foundKey)}">${innerHtml}</span>`;
      i += foundKey.length;
    } else {
      plainBuffer += segment[i];
      i += 1;
    }
  }
  flushPlain();
  return html;
}

/**
 * 解説文・国名・トリビア等をルビ＆ことば辞典リンク付きHTMLへ変換するメイン関数
 *
 * @param {string} text 入力文字列（マークアップ有無どちらも対応）
 * @param {'all'|'hard'|'none'} [rubyMode='hard'] 現在のふりがなモード
 * @param {{ linkGlossary?: boolean }} [options]
 * @returns {string} サニタイズ済みHTML文字列
 */
export function formatGeoText(text, rubyMode = 'hard', options = {}) {
  const { linkGlossary = true } = options;
  const raw = String(text ?? '');
  if (!raw) return '';

  const tokens = tokenizeRubyMarkup(raw);
  let html = '';

  for (const token of tokens) {
    if (token.type === 'text') {
      html += renderPlainSegment(token.value, rubyMode, linkGlossary);
    } else if (token.type === 'ruby') {
      const inner = shouldShowRuby(token.level, rubyMode)
        ? `<ruby>${escapeHtml(token.base)}<rt>${escapeHtml(token.rt)}</rt></ruby>`
        : escapeHtml(token.base);

      if (linkGlossary && glossaryMap[token.base]) {
        html += `<span class="glossary-term" role="button" tabindex="0" data-term="${escapeHtml(token.base)}">${inner}</span>`;
      } else {
        html += inner;
      }
    }
  }

  return html;
}

/**
 * 地理ことば辞典ポップアップモーダル（#modal-glossary-tip）を表示する
 *
 * @param {string} termKey クリックされた用語キー
 * @param {'all'|'hard'|'none'} [rubyMode='hard']
 * @param {function(string): void} [onUnlock] 辞典登録コールバック（storage.unlockGlossaryTerm）
 */
export function openGlossaryModal(termKey, rubyMode = 'hard', onUnlock = null) {
  const entry = glossaryMap[termKey];
  if (!entry || typeof document === 'undefined') return false;

  const modal = document.getElementById('modal-glossary-tip');
  const titleEl = document.getElementById('glossary-tip-term');
  const readingEl = document.getElementById('glossary-tip-reading');
  const descEl = document.getElementById('glossary-tip-desc');
  const exampleEl = document.getElementById('glossary-tip-example');

  if (!modal || !titleEl || !readingEl || !descEl || !exampleEl) return false;

  titleEl.textContent = termKey;
  readingEl.textContent = entry.reading ? `読み：${entry.reading}` : '';
  descEl.innerHTML = formatGeoText(entry.desc || '', rubyMode, { linkGlossary: false });

  if (entry.example) {
    exampleEl.innerHTML = formatGeoText(entry.example, rubyMode, { linkGlossary: false });
    exampleEl.classList.remove('hidden');
  } else {
    exampleEl.textContent = '';
    exampleEl.classList.add('hidden');
  }

  modal.classList.remove('hidden');

  if (typeof onUnlock === 'function') {
    onUnlock(termKey);
  }
  return true;
}

/**
 * アプリ全体のクリック・キーボード委譲で .glossary-term のタップを検知する
 *
 * @param {object} callbacks
 * @param {function(): string} callbacks.getRubyMode 現在のルビモード取得関数
 * @param {function(string): void} [callbacks.onUnlock] 用語解放時のコールバック
 */
export function initGlossaryDelegation({ getRubyMode, onUnlock }) {
  if (typeof document === 'undefined') return;

  if (glossaryTermHandler) {
    document.removeEventListener('click', glossaryTermHandler.click);
    document.removeEventListener('keydown', glossaryTermHandler.keydown);
  }

  const triggerTerm = (el) => {
    const termKey = el.getAttribute('data-term');
    if (!termKey) return;
    const mode = typeof getRubyMode === 'function' ? getRubyMode() : 'hard';
    openGlossaryModal(termKey, mode, onUnlock);
  };

  const onClick = (event) => {
    const target = event.target.closest('.glossary-term');
    if (!target) return;
    event.preventDefault();
    event.stopPropagation();
    triggerTerm(target);
  };

  const onKeyDown = (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const target = event.target.closest('.glossary-term');
    if (!target) return;
    event.preventDefault();
    triggerTerm(target);
  };

  glossaryTermHandler = { click: onClick, keydown: onKeyDown };
  document.addEventListener('click', onClick);
  document.addEventListener('keydown', onKeyDown);
}
