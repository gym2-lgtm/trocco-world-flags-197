/**
 * js/storage.js
 * トロッコアドベンチャー：ワールドフラッグ197
 * マルチユーザー（家族共有）データ永続化・統計・ランキング管理モジュール
 *
 * 保存方式：
 * - IndexedDB（大容量・高信頼）＋ LocalStorage（即時バックアップ・フォールバック）
 * - 起動時に initStorage() を1回 await すれば、以降は同期APIとして高速に読み書き可能
 */

const DB_NAME = 'TroccoWorldFlags197DB';
const DB_VERSION = 1;
const STORE_NAME = 'app_store';
const RECORD_KEY = 'state_v1';
const LS_KEY = 'trocco_world_flags_197_state_v1';

const DEFAULT_SETTINGS = Object.freeze({
  ruby: 'hard',       // 'all' | 'hard' | 'none'
  gyro: false,        // boolean
  quality: 'medium',  // 'high' | 'medium' | 'low'
  sound: true         // boolean
});

let dbInstance = null;
let initialized = false;
let stateCache = createEmptyState();

/**
 * 初期状態オブジェクトを生成
 */
function createEmptyState() {
  return {
    version: 1,
    activeProfileId: null,
    profiles: []
  };
}

/**
 * 安全なディープコピー
 */
function deepClone(obj) {
  if (typeof structuredClone === 'function') {
    return structuredClone(obj);
  }
  return JSON.parse(JSON.stringify(obj));
}

/**
 * ランダムID生成
 */
function generateId(prefix = 'p') {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

/**
 * プロフィールデータの構造を正規化（旧バージョンや欠損フィールドを補完）
 */
function normalizeProfile(raw) {
  const now = Date.now();
  const settings = {
    ...DEFAULT_SETTINGS,
    ...(raw && raw.settings ? raw.settings : {})
  };
  if (!['all', 'hard', 'none'].includes(settings.ruby)) {
    settings.ruby = 'hard';
  }
  if (!['high', 'medium', 'low'].includes(settings.quality)) {
    settings.quality = 'medium';
  }
  settings.gyro = Boolean(settings.gyro);
  settings.sound = settings.sound !== false;

  const rawStats = (raw && raw.stats) || {};
  return {
    id: (raw && raw.id) || generateId('p'),
    name: String((raw && raw.name) || 'ゲスト').trim().slice(0, 12) || 'ゲスト',
    createdAt: Number((raw && raw.createdAt) || now),
    updatedAt: Number((raw && raw.updatedAt) || now),
    avatarFlag: (raw && raw.avatarFlag) || 'jp',
    settings,
    stamps: raw && typeof raw.stamps === 'object' ? { ...raw.stamps } : {},
    weakFlags: raw && typeof raw.weakFlags === 'object' ? deepClone(raw.weakFlags) : {},
    souvenirs: Array.isArray(raw && raw.souvenirs) ? deepClone(raw.souvenirs) : [],
    glossaryUnlocked: Array.isArray(raw && raw.glossaryUnlocked)
      ? Array.from(new Set(raw.glossaryUnlocked))
      : [],
    stats: {
      totalPlays: Number(rawStats.totalPlays || 0),
      totalCorrect: Number(rawStats.totalCorrect || 0),
      totalQuestions: Number(rawStats.totalQuestions || 0),
      endlessBest: Number(rawStats.endlessBest || 0),
      battleClears: Number(rawStats.battleClears || 0),
      reverseClears: Number(rawStats.reverseClears || 0),
      studyStages: rawStats.studyStages && typeof rawStats.studyStages === 'object'
        ? deepClone(rawStats.studyStages)
        : {},
      courseBest: rawStats.courseBest && typeof rawStats.courseBest === 'object'
        ? deepClone(rawStats.courseBest)
        : {}
    }
  };
}

/**
 * 状態全体の正規化
 */
function normalizeState(raw) {
  if (!raw || typeof raw !== 'object') {
    return createEmptyState();
  }
  const profiles = Array.isArray(raw.profiles)
    ? raw.profiles.map(normalizeProfile)
    : [];
  let activeProfileId = raw.activeProfileId || null;
  if (activeProfileId && !profiles.some((p) => p.id === activeProfileId)) {
    activeProfileId = profiles.length > 0 ? profiles[0].id : null;
  }
  return {
    version: 1,
    activeProfileId,
    profiles
  };
}

/* ==========================================================================
   IndexedDB / LocalStorage 低レベル永続化
   ========================================================================== */

function openIndexedDB() {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      resolve(null);
      return;
    }
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = (event) => {
        resolve(event.target.result);
      };
      request.onerror = () => {
        resolve(null);
      };
    } catch {
      resolve(null);
    }
  });
}

function readFromIDB(db) {
  return new Promise((resolve) => {
    if (!db) {
      resolve(null);
      return;
    }
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(RECORD_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function writeToIDB(db, data) {
  return new Promise((resolve) => {
    if (!db) {
      resolve(false);
      return;
    }
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(data, RECORD_KEY);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

function readFromLocalStorage() {
  try {
    const raw = window.localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeToLocalStorage(data) {
  try {
    window.localStorage.setItem(LS_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

/**
 * 現在のキャッシュ状態を永続化（LocalStorage即時保存＋IndexedDB非同期保存）
 */
function persistState() {
  const snapshot = deepClone(stateCache);
  writeToLocalStorage(snapshot);
  if (dbInstance) {
    writeToIDB(dbInstance, snapshot);
  }
}

/* ==========================================================================
   初期化・プロフィールCRUD API
   ========================================================================== */

/**
 * ストレージを初期化してメモリキャッシュへ展開する
 * アプリ起動時に必ず1度呼び出すこと
 */
export async function initStorage() {
  if (initialized) {
    return getProfiles();
  }
  dbInstance = await openIndexedDB();
  const idbData = await readFromIDB(dbInstance);
  const lsData = readFromLocalStorage();

  // 更新日時またはプロフィール数でより新しいデータを採用
  const chosen = selectNewerState(idbData, lsData);
  stateCache = normalizeState(chosen);
  initialized = true;

  // 両ストアを同期
  persistState();
  return getProfiles();
}

function getLatestTimestamp(state) {
  if (!state || !Array.isArray(state.profiles) || state.profiles.length === 0) {
    return 0;
  }
  return Math.max(...state.profiles.map((p) => Number(p.updatedAt || p.createdAt || 0)));
}

function selectNewerState(idbData, lsData) {
  if (idbData && !lsData) return idbData;
  if (!idbData && lsData) return lsData;
  if (!idbData && !lsData) return createEmptyState();
  return getLatestTimestamp(idbData) >= getLatestTimestamp(lsData) ? idbData : lsData;
}

/**
 * 登録済み全プロフィール一覧を取得（コピーを返却）
 */
export function getProfiles() {
  return stateCache.profiles.map((p) => deepClone(p));
}

/**
 * アクティブなプロフィールIDを取得
 */
export function getActiveProfileId() {
  return stateCache.activeProfileId;
}

/**
 * アクティブなプロフィールを取得（内部参照用）
 */
function findProfileRef(profileId = stateCache.activeProfileId) {
  if (!profileId) return null;
  return stateCache.profiles.find((p) => p.id === profileId) || null;
}

/**
 * アクティブなプロフィールを取得（コピーを返却）
 */
export function getActiveProfile() {
  const ref = findProfileRef();
  return ref ? deepClone(ref) : null;
}

/**
 * プロフィールを選択・切替する
 */
export function setActiveProfile(profileId) {
  const target = findProfileRef(profileId);
  if (!target) return null;
  stateCache.activeProfileId = target.id;
  target.updatedAt = Date.now();
  persistState();
  return deepClone(target);
}

/**
 * 新規プロフィールを作成し、アクティブにする
 */
export function createProfile(name, initialRuby = 'hard') {
  const cleaned = String(name || '').trim().slice(0, 12);
  if (!cleaned) {
    throw new Error('ユーザー名を入力してください。');
  }
  const now = Date.now();
  const profile = normalizeProfile({
    id: generateId('p'),
    name: cleaned,
    createdAt: now,
    updatedAt: now,
    avatarFlag: 'jp',
    settings: {
      ...DEFAULT_SETTINGS,
      ruby: ['all', 'hard', 'none'].includes(initialRuby) ? initialRuby : 'hard'
    }
  });
  stateCache.profiles.push(profile);
  stateCache.activeProfileId = profile.id;
  persistState();
  return deepClone(profile);
}

/**
 * プロフィール名を変更
 */
export function renameProfile(profileId, newName) {
  const target = findProfileRef(profileId);
  const cleaned = String(newName || '').trim().slice(0, 12);
  if (!target || !cleaned) return null;
  target.name = cleaned;
  target.updatedAt = Date.now();
  persistState();
  return deepClone(target);
}

/**
 * プロフィールを削除
 */
export function deleteProfile(profileId) {
  const index = stateCache.profiles.findIndex((p) => p.id === profileId);
  if (index === -1) return false;
  stateCache.profiles.splice(index, 1);
  if (stateCache.activeProfileId === profileId) {
    stateCache.activeProfileId = stateCache.profiles.length > 0
      ? stateCache.profiles[0].id
      : null;
  }
  persistState();
  return true;
}

/**
 * 現在のユーザーの個人設定を更新
 * @param {Partial<{ruby: string, gyro: boolean, quality: string, sound: boolean}>} partial
 */
export function updateSettings(partial) {
  const target = findProfileRef();
  if (!target || !partial || typeof partial !== 'object') return null;

  if (partial.ruby && ['all', 'hard', 'none'].includes(partial.ruby)) {
    target.settings.ruby = partial.ruby;
  }
  if (typeof partial.gyro === 'boolean') {
    target.settings.gyro = partial.gyro;
  }
  if (partial.quality && ['high', 'medium', 'low'].includes(partial.quality)) {
    target.settings.quality = partial.quality;
  }
  if (typeof partial.sound === 'boolean') {
    target.settings.sound = partial.sound;
  }
  target.updatedAt = Date.now();
  persistState();
  return deepClone(target.settings);
}

/**
 * プロフィールアイコンに設定できる国旗か判定
 * 初期アイコン（jp）または1つ以上スタンプを獲得済みの国のみ設定可
 */
export function canSetAvatarFlag(countryCode, profile = null) {
  const target = profile || findProfileRef();
  if (!target || !countryCode) return false;
  if (countryCode === 'jp') return true;
  return hasAnyStamp(target, countryCode);
}

/**
 * プロフィールアイコン国旗を更新
 */
export function setAvatarFlag(countryCode) {
  const target = findProfileRef();
  if (!target || !canSetAvatarFlag(countryCode, target)) {
    return false;
  }
  target.avatarFlag = countryCode;
  target.updatedAt = Date.now();
  persistState();
  return true;
}

/* ==========================================================================
   ゲーム結果・スタンプ・苦手履歴・お土産・辞典の更新API
   ========================================================================== */

/**
 * 1問ごとの回答結果を記録
 * @param {object} params
 * @param {string} params.countryCode 正解の国コード
 * @param {string} params.mode 'battle' | 'reverse' | 'study' | 'endless' | 'revenge'
 * @param {boolean} params.isCorrect 正解したか
 * @param {string|null} [params.chosenCode] プレイヤーが選んだ国コード（誤答時のひっかけ相手）
 */
export function recordQuestionResult({ countryCode, mode, isCorrect, chosenCode = null }) {
  const target = findProfileRef();
  if (!target || !countryCode) return null;

  const now = Date.now();
  target.stats.totalQuestions += 1;

  if (isCorrect) {
    target.stats.totalCorrect += 1;

    // 3段階スタンプ付与
    // 学習モード正解＝青スタンプ / 本戦・エンドレス・リベンジ正解＝金スタンプ / 逆トロッコ正解＝星マーク
    if (!target.stamps[countryCode]) {
      target.stamps[countryCode] = {
        blue: false,
        gold: false,
        star: false,
        firstClearedAt: now
      };
    }
    const stamp = target.stamps[countryCode];
    if (mode === 'study') {
      stamp.blue = true;
    } else if (mode === 'reverse') {
      stamp.star = true;
    } else if (mode === 'battle' || mode === 'endless' || mode === 'revenge') {
      stamp.gold = true;
    }

    // 苦手リストに入っていた場合、正解回数を加算し克服判定
    if (target.weakFlags[countryCode]) {
      const wf = target.weakFlags[countryCode];
      wf.correctCount = Number(wf.correctCount || 0) + 1;
      wf.wrongCount = Math.max(0, Number(wf.wrongCount || 1) - 1);
      if (wf.wrongCount === 0) {
        delete target.weakFlags[countryCode];
      }
    }
  } else {
    // 誤答：苦手国旗とひっかけ相手ペアを記録
    if (!target.weakFlags[countryCode]) {
      target.weakFlags[countryCode] = {
        wrongCount: 0,
        correctCount: 0,
        lastWrongAt: now,
        confusedWith: {}
      };
    }
    const wf = target.weakFlags[countryCode];
    wf.wrongCount = Number(wf.wrongCount || 0) + 1;
    wf.lastWrongAt = now;
    if (chosenCode && chosenCode !== countryCode) {
      wf.confusedWith[chosenCode] = Number(wf.confusedWith[chosenCode] || 0) + 1;
    }
  }

  target.updatedAt = now;
  persistState();
  return deepClone(target);
}

/**
 * 1セッション（1プレイ）終了時の戦績・お土産を記録
 * @param {object} params
 * @param {string} params.mode 'battle' | 'reverse' | 'study' | 'endless' | 'revenge'
 * @param {string} [params.course] コースID
 * @param {string} [params.difficulty] 'easy' | 'normal' | 'hard'
 * @param {number} params.score 正解数
 * @param {number} params.total 出題数
 * @param {boolean} params.cleared クリアしたか
 * @param {string|number|null} [params.stageId] 学習ステージID
 * @param {object|null} [params.souvenir] 獲得したご当地お土産 { id, name, countryCode, countryName, description }
 */
export function recordSessionComplete({
  mode,
  course = 'mix',
  difficulty = 'normal',
  score = 0,
  total = 10,
  cleared = false,
  stageId = null,
  souvenir = null
}) {
  const target = findProfileRef();
  if (!target) return null;

  const now = Date.now();
  target.stats.totalPlays += 1;

  if (mode === 'endless') {
    if (score > target.stats.endlessBest) {
      target.stats.endlessBest = score;
    }
  }

  if (mode === 'battle' && cleared) {
    target.stats.battleClears += 1;
  }

  if (mode === 'reverse' && cleared) {
    target.stats.reverseClears += 1;
  }

  if (mode === 'study' && stageId !== null) {
    const key = String(stageId);
    const prev = target.stats.studyStages[key] || {
      bestScore: 0,
      total,
      cleared: false,
      playedCount: 0
    };
    target.stats.studyStages[key] = {
      bestScore: Math.max(prev.bestScore, score),
      total,
      cleared: prev.cleared || score === total,
      playedCount: prev.playedCount + 1
    };
  }

  if (mode === 'battle' || mode === 'reverse') {
    const courseKey = `${mode}_${course}_${difficulty}`;
    const prev = target.stats.courseBest[courseKey] || {
      bestScore: 0,
      clearedCount: 0
    };
    target.stats.courseBest[courseKey] = {
      bestScore: Math.max(prev.bestScore, score),
      clearedCount: prev.clearedCount + (cleared ? 1 : 0)
    };
  }

  let souvenirAdded = false;
  if (souvenir && souvenir.id) {
    const exists = target.souvenirs.some((s) => s.id === souvenir.id);
    if (!exists) {
      target.souvenirs.push({
        id: souvenir.id,
        name: souvenir.name,
        countryCode: souvenir.countryCode,
        countryName: souvenir.countryName,
        description: souvenir.description || '',
        obtainedAt: now
      });
      souvenirAdded = true;
    }
  }

  target.updatedAt = now;
  persistState();
  return {
    profile: deepClone(target),
    souvenirAdded
  };
}

/**
 * 地理ことば辞典の用語を解放（登録）する
 */
export function unlockGlossaryTerm(termKey) {
  const target = findProfileRef();
  if (!target || !termKey) return false;
  if (!target.glossaryUnlocked.includes(termKey)) {
    target.glossaryUnlocked.push(termKey);
    target.updatedAt = Date.now();
    persistState();
    return true;
  }
  return false;
}

/* ==========================================================================
   集計・分析・ファミリーランキングヘルパー
   ========================================================================== */

/**
 * 指定国にいずれかのスタンプがあるか
 */
export function hasAnyStamp(profile, countryCode) {
  if (!profile || !profile.stamps || !profile.stamps[countryCode]) {
    return false;
  }
  const s = profile.stamps[countryCode];
  return Boolean(s.blue || s.gold || s.star);
}

/**
 * ユーザーの制覇状況サマリーを取得
 */
export function getUserSummary(profile = null, totalCountries = 197) {
  const target = profile || findProfileRef();
  if (!target) {
    return {
      collectedCount: 0,
      blueCount: 0,
      goldCount: 0,
      starCount: 0,
      completionRate: 0,
      weakCount: 0,
      souvenirCount: 0,
      glossaryCount: 0,
      endlessBest: 0
    };
  }

  let collectedCount = 0;
  let blueCount = 0;
  let goldCount = 0;
  let starCount = 0;

  for (const stamp of Object.values(target.stamps || {})) {
    if (!stamp) continue;
    if (stamp.blue) blueCount += 1;
    if (stamp.gold) goldCount += 1;
    if (stamp.star) starCount += 1;
    if (stamp.blue || stamp.gold || stamp.star) collectedCount += 1;
  }

  const weakCount = Object.values(target.weakFlags || {})
    .filter((w) => w && Number(w.wrongCount || 0) > 0).length;

  const denom = Math.max(1, totalCountries);
  const completionRate = Math.round((collectedCount / denom) * 1000) / 10;

  return {
    collectedCount,
    blueCount,
    goldCount,
    starCount,
    completionRate,
    weakCount,
    souvenirCount: (target.souvenirs || []).length,
    glossaryCount: (target.glossaryUnlocked || []).length,
    endlessBest: Number((target.stats && target.stats.endlessBest) || 0)
  };
}

/**
 * 地域別の図鑑制覇率を算出
 * @param {Array<{code: string, region: string}>} countries 全197カ国リスト
 * @param {object|null} [profile]
 */
export function getRegionProgress(countries, profile = null) {
  const target = profile || findProfileRef();
  const regionLabels = {
    asia: 'アジア',
    europe: 'ヨーロッパ',
    africa: 'アフリカ',
    north_america: '北中米・カリブ',
    south_america: '南アメリカ',
    oceania: 'オセアニア'
  };

  const buckets = {};
  for (const key of Object.keys(regionLabels)) {
    buckets[key] = {
      region: key,
      label: regionLabels[key],
      total: 0,
      collected: 0,
      gold: 0,
      rate: 0
    };
  }

  for (const c of countries || []) {
    const b = buckets[c.region];
    if (!b) continue;
    b.total += 1;
    if (target && hasAnyStamp(target, c.code)) {
      b.collected += 1;
    }
    if (target && target.stamps && target.stamps[c.code] && target.stamps[c.code].gold) {
      b.gold += 1;
    }
  }

  return Object.values(buckets).map((b) => ({
    ...b,
    rate: b.total > 0 ? Math.round((b.collected / b.total) * 100) : 0
  }));
}

/**
 * 苦手国旗リストを優先度順で取得（最も間違えたひっかけ相手ペア付き）
 */
export function getWeakFlagList(profile = null) {
  const target = profile || findProfileRef();
  if (!target || !target.weakFlags) return [];

  return Object.entries(target.weakFlags)
    .filter(([, info]) => info && Number(info.wrongCount || 0) > 0)
    .map(([code, info]) => {
      let topConfusedCode = null;
      let maxConfused = 0;
      for (const [otherCode, count] of Object.entries(info.confusedWith || {})) {
        if (count > maxConfused) {
          maxConfused = count;
          topConfusedCode = otherCode;
        }
      }
      return {
        countryCode: code,
        wrongCount: Number(info.wrongCount || 0),
        lastWrongAt: Number(info.lastWrongAt || 0),
        topConfusedCode,
        confusedWith: { ...(info.confusedWith || {}) }
      };
    })
    .sort((a, b) => {
      if (b.wrongCount !== a.wrongCount) return b.wrongCount - a.wrongCount;
      return b.lastWrongAt - a.lastWrongAt;
    });
}

/**
 * 同一端末内のファミリーランキングを生成
 * @param {number} [totalCountries=197]
 */
export function getFamilyRanking(totalCountries = 197) {
  const rows = stateCache.profiles.map((profile) => {
    const summary = getUserSummary(profile, totalCountries);
    return {
      id: profile.id,
      name: profile.name,
      avatarFlag: profile.avatarFlag,
      endlessBest: summary.endlessBest,
      collectedCount: summary.collectedCount,
      completionRate: summary.completionRate,
      goldCount: summary.goldCount,
      starCount: summary.starCount,
      souvenirCount: summary.souvenirCount,
      battleClears: Number(profile.stats.battleClears || 0)
    };
  });

  // エンドレス記録 → 図鑑制覇数 → 金スタンプ数の順でランク付け
  rows.sort((a, b) => {
    if (b.endlessBest !== a.endlessBest) return b.endlessBest - a.endlessBest;
    if (b.collectedCount !== a.collectedCount) return b.collectedCount - a.collectedCount;
    return b.goldCount - a.goldCount;
  });

  return rows.map((row, idx) => ({
    rank: idx + 1,
    ...row
  }));
}
