/* ==========================================================================
   js/scene3d.js
   トロッコアドベンチャー：ワールドフラッグ197
   Three.js リアル3D空間エンジン（WebGL無効時の2D安全フォールバック対応）
   - PBRマテリアル（岩壁・石畳・木製枕木・錆びた鉄レール・布の織り目）
   - 画質3段階切替（high / medium / low）
   - 2問ごとの5エリア変化（鉱山洞窟→渓谷→古代遺跡→火山地帯→星空の空中レール）
   - 風になびく3D国旗アニメーション＆専用スポットライト
   - ポイント切替火花パーティクル・カメラロール・仮設迂回レール・落下無重力演出
   - WebGL利用不可環境でもボタンやゲーム進行を止めないフォールバック処理
   ========================================================================== */

(function (global) {
  "use strict";

  const AREA_CONFIGS = {
    1: {
      id: 1,
      name: "鉱山洞窟",
      skyColor: 0x101622,
      fogColor: 0x141b29,
      fogDensity: 0.024,
      ambientColor: 0x4b5c78,
      ambientIntensity: 0.85,
      dirColor: 0xffc478,
      dirIntensity: 1.15,
      accentColor: 0xff9800,
      groundColor: 0x2c2520,
      hasRoof: true,
      hasLava: false,
      hasStars: false
    },
    2: {
      id: 2,
      name: "渓谷",
      skyColor: 0x4fa3e3,
      fogColor: 0x9fd0f5,
      fogDensity: 0.013,
      ambientColor: 0x9ec5e8,
      ambientIntensity: 1.05,
      dirColor: 0xfff3d6,
      dirIntensity: 1.55,
      accentColor: 0xffb74d,
      groundColor: 0x8d4e32,
      hasRoof: false,
      hasLava: false,
      hasStars: false
    },
    3: {
      id: 3,
      name: "古代遺跡",
      skyColor: 0x1e3836,
      fogColor: 0x2b4f4b,
      fogDensity: 0.018,
      ambientColor: 0x6ea399,
      ambientIntensity: 0.95,
      dirColor: 0xdff7e8,
      dirIntensity: 1.3,
      accentColor: 0x4dd0e1,
      groundColor: 0x49544d,
      hasRoof: false,
      hasLava: false,
      hasStars: false
    },
    4: {
      id: 4,
      name: "火山地帯",
      skyColor: 0x260b07,
      fogColor: 0x3b120b,
      fogDensity: 0.021,
      ambientColor: 0x8c3a2b,
      ambientIntensity: 0.95,
      dirColor: 0xff7043,
      dirIntensity: 1.4,
      accentColor: 0xff3d00,
      groundColor: 0x1f1918,
      hasRoof: false,
      hasLava: true,
      hasStars: false
    },
    5: {
      id: 5,
      name: "星空の空中レール",
      skyColor: 0x050a1c,
      fogColor: 0x0a1538,
      fogDensity: 0.012,
      ambientColor: 0x5c7cfa,
      ambientIntensity: 1.0,
      dirColor: 0xc5d8ff,
      dirIntensity: 1.35,
      accentColor: 0x38bdf8,
      groundColor: 0x0d1b3e,
      hasRoof: false,
      hasLava: false,
      hasStars: true
    }
  };

  let canvas = null;
  let renderer = null;
  let scene = null;
  let camera = null;
  let initialized = false;
  let webglAvailable = false;
  let animFrameId = null;
  let lastTimestamp = 0;
  let elapsedTotal = 0;

  /* 設定・状態 */
  let currentQuality = "medium"; /* "high" | "medium" | "low" */
  let currentArea = 1;
  let selectedSide = "left"; /* "left" | "right" */
  let runningState = "idle"; /* "idle" | "running" | "detour" | "falling" | "clear" */

  /* カメラ・トロッコモーション補間変数 */
  let currentX = -1.35;
  let targetX = -1.35;
  let currentRoll = 0;
  let fallTimer = 0;
  let detourTimer = 0;
  let shakeIntensity = 0;

  /* ライティング参照 */
  let ambientLight = null;
  let dirLight = null;
  let headlampLight = null;
  let leftSpotLight = null;
  let rightSpotLight = null;
  let areaAccentLight = null;

  /* 3Dオブジェクトグループ */
  let trackGroup = null;
  let envGroup = null;
  let gateGroup = null;
  let cartGroup = null;
  let starField = null;
  let lavaPlane = null;
  let sparkSystem = null;

  /* 循環スクロール用配列 */
  const trackSegments = [];
  const envPillars = [];
  const TRACK_SEGMENT_LEN = 4.0;
  const TRACK_SEGMENT_COUNT = 22;

  /* 左右看板＆3D国旗メッシュ */
  let leftSignMesh = null;
  let rightSignMesh = null;
  let leftSignCanvas = null;
  let rightSignCanvas = null;
  let leftSignTex = null;
  let rightSignTex = null;

  let leftFlagMesh = null;
  let rightFlagMesh = null;
  let leftFlagBasePos = null;
  let rightFlagBasePos = null;
  const textureLoader = typeof THREE !== "undefined" ? new THREE.TextureLoader() : null;
  if (textureLoader) {
    textureLoader.setCrossOrigin("anonymous");
  }

  /* PBRプロシージャルテクスチャキャッシュ */
  const pbrCache = {};

  /* ----------------------------------------------------------------------
     WebGL利用不可時の2D背景フォールバック
     ---------------------------------------------------------------------- */
  function toCssHex(num) {
    return "#" + Number(num || 0).toString(16).padStart(6, "0");
  }

  function applyFallbackBackground(areaId) {
    if (!canvas) return;
    const cfg = AREA_CONFIGS[areaId] || AREA_CONFIGS[1];
    const topCol = toCssHex(cfg.skyColor);
    const midCol = toCssHex(cfg.fogColor);
    const bottomCol = toCssHex(cfg.groundColor);
    canvas.style.background =
      "linear-gradient(180deg, " + topCol + " 0%, " + midCol + " 55%, " + bottomCol + " 100%)";
  }

  function enterFallbackMode(reason, err) {
    if (animFrameId) {
      global.cancelAnimationFrame(animFrameId);
      animFrameId = null;
    }
    if (err) {
      console.warn("[TroccoScene3D] " + reason, err);
    } else {
      console.warn("[TroccoScene3D] " + reason);
    }
    renderer = null;
    scene = null;
    camera = null;
    webglAvailable = false;
    initialized = true;
    applyFallbackBackground(currentArea);
  }

  /* ----------------------------------------------------------------------
     プロシージャル PBR テクスチャ＆法線マップ生成（オフラインでもリアル質感）
     ---------------------------------------------------------------------- */
  function createNoiseCanvas(size, baseRgb, variation, patternType) {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");
    const img = ctx.createImageData(size, size);
    const data = img.data;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * 4;
        let grain = (Math.sin(x * 0.23) * Math.cos(y * 0.19) + (Math.random() - 0.5) * 1.4) * variation;

        if (patternType === "wood") {
          const ring = Math.sin(y * 0.45 + Math.sin(x * 0.06) * 3.0) * variation * 1.2;
          grain = ring + (Math.random() - 0.5) * (variation * 0.5);
        } else if (patternType === "stone") {
          const bx = Math.floor(x / (size / 4));
          const by = Math.floor(y / (size / 4));
          const edgeX = x % (size / 4) < 3;
          const edgeY = y % (size / 4) < 3;
          const blockTint = (bx + by) % 2 === 0 ? 10 : -10;
          grain += blockTint - (edgeX || edgeY ? 35 : 0);
        } else if (patternType === "cloth") {
          const weave = ((x % 4 === 0 ? 1 : 0) + (y % 4 === 0 ? 1 : 0)) * 6;
          grain = weave + (Math.random() - 0.5) * 6;
        }

        data[idx] = Math.max(0, Math.min(255, baseRgb[0] + grain));
        data[idx + 1] = Math.max(0, Math.min(255, baseRgb[1] + grain));
        data[idx + 2] = Math.max(0, Math.min(255, baseRgb[2] + grain));
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }

  function createNormalCanvasFromHeight(heightCanvas, strength) {
    const w = heightCanvas.width;
    const h = heightCanvas.height;
    const srcCtx = heightCanvas.getContext("2d");
    const srcData = srcCtx.getImageData(0, 0, w, h).data;

    const outCanvas = document.createElement("canvas");
    outCanvas.width = w;
    outCanvas.height = h;
    const outCtx = outCanvas.getContext("2d");
    const outImg = outCtx.createImageData(w, h);
    const out = outImg.data;

    function sampleHeight(x, y) {
      const wx = (x + w) % w;
      const wy = (y + h) % h;
      return srcData[(wy * w + wx) * 4] / 255;
    }

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = (sampleHeight(x + 1, y) - sampleHeight(x - 1, y)) * strength;
        const dy = (sampleHeight(x, y + 1) - sampleHeight(x, y - 1)) * strength;
        const invLen = 1.0 / Math.sqrt(dx * dx + dy * dy + 1.0);
        const nx = -dx * invLen;
        const ny = -dy * invLen;
        const nz = invLen;

        const idx = (y * w + x) * 4;
        out[idx] = Math.round((nx * 0.5 + 0.5) * 255);
        out[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
        out[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
        out[idx + 3] = 255;
      }
    }
    outCtx.putImageData(outImg, 0, 0);
    return outCanvas;
  }

  function getPbrTextures(key, baseRgb, variation, patternType, repeatX, repeatY) {
    if (pbrCache[key]) return pbrCache[key];

    const size = 128;
    const albedoCanvas = createNoiseCanvas(size, baseRgb, variation, patternType);
    const normalCanvas = createNormalCanvasFromHeight(albedoCanvas, 2.4);

    const map = new THREE.CanvasTexture(albedoCanvas);
    const normalMap = new THREE.CanvasTexture(normalCanvas);

    [map, normalMap].forEach(function (tex) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX || 1, repeatY || 1);
    });

    pbrCache[key] = { map: map, normalMap: normalMap };
    return pbrCache[key];
  }

  /* ----------------------------------------------------------------------
     初期化・レンダラー構築（WebGL無効時は安全に2D背景へフォールバック）
     ---------------------------------------------------------------------- */
  function init(canvasEl) {
    if (initialized) return;
    canvas = canvasEl || document.getElementById("trocco-canvas");
    if (!canvas) return;

    if (typeof THREE === "undefined") {
      enterFallbackMode("Three.jsが読み込まれていないため、2D背景モードで起動します。");
      return;
    }

    try {
      renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        antialias: true,
        powerPreference: "high-performance"
      });
    } catch (primaryErr) {
      try {
        renderer = new THREE.WebGLRenderer({
          canvas: canvas,
          antialias: false
        });
      } catch (fallbackErr) {
        enterFallbackMode(
          "WebGLコンテキストを作成できないため、2D背景モードで続行します。",
          fallbackErr
        );
        return;
      }
    }

    try {
      renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;

      scene = new THREE.Scene();
      scene.background = new THREE.Color(AREA_CONFIGS[1].skyColor);
      scene.fog = new THREE.FogExp2(AREA_CONFIGS[1].fogColor, AREA_CONFIGS[1].fogDensity);

      camera = new THREE.PerspectiveCamera(58, global.innerWidth / global.innerHeight, 0.1, 180);
      camera.position.set(currentX, 2.35, 6.2);
      camera.lookAt(0, 1.8, -14);

      setupLights();
      buildTrackSystem();
      buildEnvironmentProps();
      buildGateAndFlags();
      buildTroccoCart();
      buildSparkParticles();

      setQuality(currentQuality);
      setArea(1);

      canvas.addEventListener(
        "webglcontextlost",
        function (ev) {
          ev.preventDefault();
          enterFallbackMode("WebGLコンテキストが切断されたため、2D背景モードへ切り替えました。");
        },
        false
      );

      global.addEventListener("resize", handleResize);
      webglAvailable = true;
      initialized = true;
      lastTimestamp = performance.now();
      animFrameId = global.requestAnimationFrame(animate);
    } catch (setupErr) {
      enterFallbackMode(
        "3Dシーンの初期化に失敗したため、2D背景モードで続行します。",
        setupErr
      );
    }
  }

  function setupLights() {
    ambientLight = new THREE.AmbientLight(0x607080, 0.9);
    scene.add(ambientLight);

    dirLight = new THREE.DirectionalLight(0xfff1d6, 1.35);
    dirLight.position.set(12, 24, 14);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 70;
    const d = 18;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    scene.add(dirLight);

    /* トロッコ前照灯 */
    headlampLight = new THREE.SpotLight(0xfff4cc, 2.2, 46, Math.PI * 0.28, 0.45, 1.0);
    headlampLight.position.set(0, 2.4, 4.2);
    headlampLight.target.position.set(0, 1.5, -18);
    scene.add(headlampLight);
    scene.add(headlampLight.target);

    /* 左右分岐看板・3D国旗専用のスポットライト（視認性確保） */
    leftSpotLight = new THREE.SpotLight(0xffffff, 2.1, 36, Math.PI * 0.22, 0.4, 0.8);
    leftSpotLight.position.set(-3.2, 6.8, -4.5);
    leftSpotLight.target.position.set(-2.5, 3.2, -13.5);
    scene.add(leftSpotLight);
    scene.add(leftSpotLight.target);

    rightSpotLight = new THREE.SpotLight(0xffffff, 2.1, 36, Math.PI * 0.22, 0.4, 0.8);
    rightSpotLight.position.set(3.2, 6.8, -4.5);
    rightSpotLight.target.position.set(2.5, 3.2, -13.5);
    scene.add(rightSpotLight);
    scene.add(rightSpotLight.target);

    /* エリア演出用アクセントライト */
    areaAccentLight = new THREE.PointLight(0xff9800, 1.5, 38);
    areaAccentLight.position.set(0, 3.5, -10);
    scene.add(areaAccentLight);
  }

  /* ----------------------------------------------------------------------
     複線レール＆木製枕木の構築（左右ルート分岐構造）
     ---------------------------------------------------------------------- */
  function buildTrackSystem() {
    trackGroup = new THREE.Group();
    scene.add(trackGroup);

    const woodTex = getPbrTextures("wood_tie", [92, 62, 38], 24, "wood", 2, 1);
    const ironTex = getPbrTextures("rust_iron", [118, 112, 108], 18, "noise", 1, 4);
    const bedTex = getPbrTextures("stone_bed", [68, 70, 76], 22, "stone", 4, 2);

    const tieMat = new THREE.MeshStandardMaterial({
      map: woodTex.map,
      normalMap: woodTex.normalMap,
      roughness: 0.86,
      metalness: 0.05
    });

    const railMat = new THREE.MeshStandardMaterial({
      map: ironTex.map,
      normalMap: ironTex.normalMap,
      roughness: 0.42,
      metalness: 0.82
    });

    const bedMat = new THREE.MeshStandardMaterial({
      map: bedTex.map,
      normalMap: bedTex.normalMap,
      roughness: 0.92,
      metalness: 0.04
    });

    const railOffsets = [-2.05, -0.65, 0.65, 2.05];

    for (let i = 0; i < TRACK_SEGMENT_COUNT; i++) {
      const seg = new THREE.Group();
      seg.position.z = 8 - i * TRACK_SEGMENT_LEN;

      /* 道床（バラスト・石畳） */
      const bedMesh = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.35, TRACK_SEGMENT_LEN), bedMat);
      bedMesh.position.y = -0.22;
      bedMesh.receiveShadow = true;
      seg.add(bedMesh);

      /* 木製枕木（1セグメントあたり4本） */
      for (let t = 0; t < 4; t++) {
        const tie = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.14, 0.32), tieMat);
        tie.position.set(0, 0.02, -TRACK_SEGMENT_LEN * 0.5 + (t + 0.5) * (TRACK_SEGMENT_LEN / 4));
        tie.receiveShadow = true;
        seg.add(tie);
      }

      /* 左右2ルートの錆びた鉄レール（計4本） */
      railOffsets.forEach(function (rx) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, TRACK_SEGMENT_LEN), railMat);
        rail.position.set(rx, 0.16, 0);
        rail.castShadow = true;
        seg.add(rail);
      });

      trackGroup.add(seg);
      trackSegments.push(seg);
    }
  }

  /* ----------------------------------------------------------------------
     周囲の岩壁・柱・溶岩・星空の環境構築
     ---------------------------------------------------------------------- */
  function buildEnvironmentProps() {
    envGroup = new THREE.Group();
    scene.add(envGroup);

    const rockTex = getPbrTextures("rock_wall", [82, 74, 68], 34, "stone", 2, 3);
    const rockMat = new THREE.MeshStandardMaterial({
      map: rockTex.map,
      normalMap: rockTex.normalMap,
      roughness: 0.9,
      metalness: 0.06
    });

    for (let i = 0; i < 18; i++) {
      const pair = new THREE.Group();
      pair.position.z = 6 - i * 5.0;

      const leftWall = new THREE.Mesh(new THREE.DodecahedronGeometry(3.4, 1), rockMat);
      leftWall.position.set(-6.6, 2.2, 0);
      leftWall.scale.set(1.1, 2.4, 1.5);
      leftWall.rotation.set(i * 0.3, i * 0.7, 0.15);
      pair.add(leftWall);

      const rightWall = new THREE.Mesh(new THREE.DodecahedronGeometry(3.4, 1), rockMat);
      rightWall.position.set(6.6, 2.2, 0);
      rightWall.scale.set(1.1, 2.4, 1.5);
      rightWall.rotation.set(i * 0.5, i * 0.4, -0.15);
      pair.add(rightWall);

      /* 洞窟用天井アーチ */
      const arch = new THREE.Mesh(new THREE.BoxGeometry(14.5, 1.5, 2.6), rockMat);
      arch.position.set(0, 7.6, 0);
      arch.name = "caveRoof";
      pair.add(arch);

      envGroup.add(pair);
      envPillars.push(pair);
    }

    /* 火山地帯用の溶岩フロア */
    const lavaGeo = new THREE.PlaneGeometry(90, 140);
    const lavaMat = new THREE.MeshBasicMaterial({ color: 0xff3d00 });
    lavaPlane = new THREE.Mesh(lavaGeo, lavaMat);
    lavaPlane.rotation.x = -Math.PI / 2;
    lavaPlane.position.set(0, -4.5, -45);
    lavaPlane.visible = false;
    scene.add(lavaPlane);

    /* 星空の空中レール用の星屑パーティクル */
    const starCount = 900;
    const starPositions = new Float32Array(starCount * 3);
    for (let s = 0; s < starCount; s++) {
      starPositions[s * 3] = (Math.random() - 0.5) * 110;
      starPositions[s * 3 + 1] = (Math.random() - 0.2) * 55;
      starPositions[s * 3 + 2] = -Math.random() * 130 + 10;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xe0f2fe,
      size: 0.42,
      transparent: true,
      opacity: 0.92
    });
    starField = new THREE.Points(starGeo, starMat);
    starField.visible = false;
    scene.add(starField);
  }

  /* ----------------------------------------------------------------------
     左右ルートゲート（メイリオ看板＋風になびく3D国旗メッシュ）
     ---------------------------------------------------------------------- */
  function createSignTexture(initialText, sideLabel, accentHex) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 256;
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    drawSignCanvas(c, tex, initialText, sideLabel, accentHex, false);
    return { canvas: c, texture: tex };
  }

  function drawSignCanvas(c, tex, mainText, sideLabel, accentHex, isSelected) {
    const ctx = c.getContext("2d");
    const w = c.width;
    const h = c.height;

    ctx.clearRect(0, 0, w, h);

    /* 看板ベース */
    ctx.fillStyle = isSelected ? "#0f2942" : "#1e293b";
    ctx.fillRect(8, 8, w - 16, h - 16);

    /* 外枠（選択中は金色で強調） */
    ctx.lineWidth = isSelected ? 14 : 8;
    ctx.strokeStyle = isSelected ? "#ffca28" : accentHex;
    ctx.strokeRect(12, 12, w - 24, h - 24);

    /* 上部ルートラベル */
    ctx.fillStyle = isSelected ? "#ffca28" : "#cbd5e1";
    ctx.font = 'bold 28px "Meiryo", "メイリオ", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(sideLabel, w / 2, 54);

    /* 中央メイン国名テキスト（自動縮小フィット） */
    const text = String(mainText || "選択ルート");
    let fontSize = 54;
    ctx.font = 'bold ' + fontSize + 'px "Meiryo", "メイリオ", sans-serif';
    while (ctx.measureText(text).width > w - 56 && fontSize > 26) {
      fontSize -= 2;
      ctx.font = 'bold ' + fontSize + 'px "Meiryo", "メイリオ", sans-serif';
    }
    ctx.fillStyle = "#ffffff";
    ctx.fillText(text, w / 2, 152);

    tex.needsUpdate = true;
  }

  function buildGateAndFlags() {
    gateGroup = new THREE.Group();
    gateGroup.position.set(0, 0, -13.5);
    scene.add(gateGroup);

    const ironTex = getPbrTextures("gate_iron", [60, 68, 82], 14, "noise", 1, 2);
    const frameMat = new THREE.MeshStandardMaterial({
      map: ironTex.map,
      normalMap: ironTex.normalMap,
      roughness: 0.45,
      metalness: 0.78
    });

    /* 左右と中央の鉄骨支柱＋上部ビーム */
    [-4.3, 0, 4.3].forEach(function (px) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 5.8, 0.32), frameMat);
      post.position.set(px, 2.9, 0);
      gateGroup.add(post);
    });

    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.36, 0.36), frameMat);
    topBeam.position.set(0, 5.7, 0);
    gateGroup.add(topBeam);

    /* 左看板・右看板 */
    const leftSignData = createSignTexture("ひだり", "ひだりルート", "#38bdf8");
    leftSignCanvas = leftSignData.canvas;
    leftSignTex = leftSignData.texture;
    leftSignMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(3.5, 1.75),
      new THREE.MeshStandardMaterial({ map: leftSignTex, roughness: 0.35, metalness: 0.1 })
    );
    leftSignMesh.position.set(-2.15, 4.45, 0.22);
    gateGroup.add(leftSignMesh);

    const rightSignData = createSignTexture("みぎ", "みぎルート", "#fb923c");
    rightSignCanvas = rightSignData.canvas;
    rightSignTex = rightSignData.texture;
    rightSignMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(3.5, 1.75),
      new THREE.MeshStandardMaterial({ map: rightSignTex, roughness: 0.35, metalness: 0.1 })
    );
    rightSignMesh.position.set(2.15, 4.45, 0.22);
    gateGroup.add(rightSignMesh);

    /* 逆トロッコモード用：風になびく3D国旗メッシュ（左右2枚） */
    const clothTex = getPbrTextures("flag_cloth", [255, 255, 255], 6, "cloth", 4, 3);
    const flagGeoL = new THREE.PlaneGeometry(3.3, 2.15, 24, 14);
    const flagGeoR = new THREE.PlaneGeometry(3.3, 2.15, 24, 14);

    leftFlagBasePos = Float32Array.from(flagGeoL.attributes.position.array);
    rightFlagBasePos = Float32Array.from(flagGeoR.attributes.position.array);

    const leftFlagMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      normalMap: clothTex.normalMap,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.72,
      metalness: 0.04,
      side: THREE.DoubleSide
    });

    const rightFlagMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      normalMap: clothTex.normalMap,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.72,
      metalness: 0.04,
      side: THREE.DoubleSide
    });

    leftFlagMesh = new THREE.Mesh(flagGeoL, leftFlagMat);
    leftFlagMesh.position.set(-2.15, 3.65, 0.32);
    leftFlagMesh.visible = false;
    gateGroup.add(leftFlagMesh);

    rightFlagMesh = new THREE.Mesh(flagGeoR, rightFlagMat);
    rightFlagMesh.position.set(2.15, 3.65, 0.32);
    rightFlagMesh.visible = false;
    gateGroup.add(rightFlagMesh);
  }

  /* ----------------------------------------------------------------------
     プレイヤーのトロッコ車体（画面手前下部に臨場感配置）
     ---------------------------------------------------------------------- */
  function buildTroccoCart() {
    cartGroup = new THREE.Group();
    cartGroup.position.set(currentX, 0.45, 3.9);
    scene.add(cartGroup);

    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xd84315,
      roughness: 0.42,
      metalness: 0.55
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xffca28,
      roughness: 0.3,
      metalness: 0.75
    });

    /* 車体フロントバンパー＆サイド縁（一人称〜後方視点で見える枠） */
    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.56, 0.14), bodyMat);
    frontWall.position.set(0, 0.25, -0.78);
    cartGroup.add(frontWall);

    const topBar = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.1, 0.2), trimMat);
    topBar.position.set(0, 0.55, -0.78);
    cartGroup.add(topBar);

    [-0.68, 0.68].forEach(function (sx) {
      const sideRail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.46, 1.5), bodyMat);
      sideRail.position.set(sx, 0.25, 0);
      cartGroup.add(sideRail);
    });
  }

  /* ----------------------------------------------------------------------
     ポイント切替時の火花パーティクルシステム
     ---------------------------------------------------------------------- */
  const SPARK_MAX = 90;
  let sparkVelocities = [];
  let sparkAges = [];

  function buildSparkParticles() {
    const positions = new Float32Array(SPARK_MAX * 3);
    sparkVelocities = new Array(SPARK_MAX);
    sparkAges = new Array(SPARK_MAX);

    for (let i = 0; i < SPARK_MAX; i++) {
      positions[i * 3] = 0;
      positions[i * 3 + 1] = -50;
      positions[i * 3 + 2] = 0;
      sparkVelocities[i] = new THREE.Vector3();
      sparkAges[i] = 999;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      color: 0xffd54f,
      size: 0.18,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    sparkSystem = new THREE.Points(geo, mat);
    scene.add(sparkSystem);
  }

  function triggerSparkBurst(side) {
    if (!sparkSystem || !webglAvailable) return;
    const posAttr = sparkSystem.geometry.attributes.position;
    const spawnX = side === "right" ? 1.35 : -1.35;
    const count = currentQuality === "low" ? 28 : currentQuality === "medium" ? 55 : SPARK_MAX;

    for (let i = 0; i < count; i++) {
      posAttr.setXYZ(i, spawnX + (Math.random() - 0.5) * 0.7, 0.22, 2.8 + (Math.random() - 0.5) * 0.8);
      sparkVelocities[i].set(
        (Math.random() - 0.5) * 5.2,
        1.8 + Math.random() * 4.2,
        2.0 + Math.random() * 4.5
      );
      sparkAges[i] = 0;
    }
    posAttr.needsUpdate = true;
  }

  /* ----------------------------------------------------------------------
     風になびく3D国旗の頂点アニメーション更新
     ---------------------------------------------------------------------- */
  function updateFlagClothWave(mesh, basePositions, timeSec, phaseOffset) {
    if (!mesh || !mesh.visible || !basePositions) return;
    const posAttr = mesh.geometry.attributes.position;
    const arr = posAttr.array;

    for (let i = 0; i < arr.length; i += 3) {
      const bx = basePositions[i];
      const by = basePositions[i + 1];
      /* 左端（旗竿側 bx = -1.65）を固定し、右端に向かって大きく波打たせる */
      const pinFactor = Math.max(0, (bx + 1.65) / 3.3);
      const wave1 = Math.sin(bx * 2.6 - timeSec * 6.5 + phaseOffset) * 0.16;
      const wave2 = Math.cos(by * 3.1 - timeSec * 4.8 + phaseOffset) * 0.06;
      arr[i + 2] = (wave1 + wave2) * pinFactor;
    }
    posAttr.needsUpdate = true;
    if (currentQuality !== "low") {
      mesh.geometry.computeVertexNormals();
    }
  }

  /* ----------------------------------------------------------------------
     外部制御APIメソッド群
     ---------------------------------------------------------------------- */
  function setQuality(quality) {
    currentQuality = quality === "high" || quality === "low" ? quality : "medium";
    if (!renderer || !webglAvailable) return;

    const maxDpr = currentQuality === "high" ? 2.0 : currentQuality === "medium" ? 1.5 : 1.0;
    renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, maxDpr));
    renderer.setSize(global.innerWidth, global.innerHeight, false);

    const enableShadow = currentQuality === "high";
    renderer.shadowMap.enabled = enableShadow;
    if (dirLight) {
      dirLight.castShadow = enableShadow;
    }
  }

  function setArea(areaIndex) {
    const id = Math.max(1, Math.min(5, Number(areaIndex) || 1));
    currentArea = id;
    const cfg = AREA_CONFIGS[id];
    if (!cfg) return;

    if (!scene || !webglAvailable) {
      applyFallbackBackground(id);
      return;
    }

    scene.background = new THREE.Color(cfg.skyColor);
    scene.fog = new THREE.FogExp2(cfg.fogColor, cfg.fogDensity);

    if (ambientLight) {
      ambientLight.color.setHex(cfg.ambientColor);
      ambientLight.intensity = cfg.ambientIntensity;
    }
    if (dirLight) {
      dirLight.color.setHex(cfg.dirColor);
      dirLight.intensity = cfg.dirIntensity;
    }
    if (areaAccentLight) {
      areaAccentLight.color.setHex(cfg.accentColor);
    }
    if (lavaPlane) {
      lavaPlane.visible = cfg.hasLava;
    }
    if (starField) {
      starField.visible = cfg.hasStars;
    }

    envPillars.forEach(function (pair) {
      const roof = pair.getObjectByName("caveRoof");
      if (roof) roof.visible = cfg.hasRoof;
    });
  }

  function loadFlagTextureIntoMesh(mesh, url) {
    if (!mesh || !textureLoader || !url || !webglAvailable) return;
    textureLoader.load(
      url,
      function (tex) {
        tex.encoding = THREE.sRGBEncoding;
        mesh.material.map = tex;
        mesh.material.needsUpdate = true;
      },
      undefined,
      function () {
        /* 読み込み失敗時もマテリアル色でフォールバック */
      }
    );
  }

  function setQuestionVisuals(options) {
    /* 下部ボタンに国名・国旗を表示するため、奥の3D看板と3D国旗は非表示にする */
    if (leftFlagMesh) leftFlagMesh.visible = false;
    if (rightFlagMesh) rightFlagMesh.visible = false;
    if (leftSignMesh) leftSignMesh.visible = false;
    if (rightSignMesh) rightSignMesh.visible = false;
  }

  let cachedLeftLabel = "ひだり";
  let cachedRightLabel = "みぎ";

  function updateSignSelection(leftLabel, rightLabel) {
    if (typeof leftLabel === "string") cachedLeftLabel = leftLabel;
    if (typeof rightLabel === "string") cachedRightLabel = rightLabel;

    if (leftFlagMesh) leftFlagMesh.visible = false;
    if (rightFlagMesh) rightFlagMesh.visible = false;
    if (leftSignMesh) leftSignMesh.visible = false;
    if (rightSignMesh) rightSignMesh.visible = false;
  }

  function setSelectedSide(side, withSpark) {
    const nextSide = side === "right" ? "right" : side === "left" ? "left" : "center";
    const changed = selectedSide !== nextSide;
    selectedSide = nextSide;
    targetX = selectedSide === "right" ? 1.35 : selectedSide === "left" ? -1.35 : 0;
    updateSignSelection();

    if (changed && withSpark !== false && selectedSide !== "center") {
      triggerSparkBurst(selectedSide);
    }
  }

  function setRunningState(nextState) {
    runningState = nextState || "running";
    if (runningState === "falling") {
      fallTimer = 0;
    } else if (runningState === "detour") {
      detourTimer = 0;
    }
  }

  function resetPosition() {
    runningState = "running";
    fallTimer = 0;
    detourTimer = 0;
    shakeIntensity = 0;
    currentX = selectedSide === "right" ? 1.35 : -1.35;
    targetX = currentX;
    currentRoll = 0;
    if (camera) {
      camera.position.set(currentX, 2.35, 6.2);
      camera.rotation.set(0, 0, 0);
      camera.lookAt(currentX * 0.45, 1.85, -14);
    }
    if (cartGroup) {
      cartGroup.position.set(currentX, 0.45, 3.9);
      cartGroup.rotation.set(0, 0, 0);
    }
  }

  function handleResize() {
    if (!renderer || !camera || !webglAvailable) return;
    camera.aspect = global.innerWidth / global.innerHeight;
    camera.updateProjectionMatrix();
    setQuality(currentQuality);
  }

  /* ----------------------------------------------------------------------
     メインアニメーションループ（60fpsターゲット）
     ---------------------------------------------------------------------- */
  function animate(now) {
    if (!renderer || !scene || !camera || !webglAvailable) return;
    animFrameId = global.requestAnimationFrame(animate);

    const dt = Math.min(0.05, Math.max(0.001, (now - lastTimestamp) / 1000));
    lastTimestamp = now;
    elapsedTotal += dt;

    /* 走行速度決定 */
    let forwardSpeed = 14.0;
    if (runningState === "idle") forwardSpeed = 6.5;
    else if (runningState === "detour") forwardSpeed = 18.5;
    else if (runningState === "falling") forwardSpeed = 5.0;
    else if (runningState === "clear") forwardSpeed = 4.0;

    /* レール＆環境支柱の無限スクロール */
    const moveDz = forwardSpeed * dt;
    for (let i = 0; i < trackSegments.length; i++) {
      const seg = trackSegments[i];
      seg.position.z += moveDz;
      if (seg.position.z > 12) {
        seg.position.z -= TRACK_SEGMENT_COUNT * TRACK_SEGMENT_LEN;
      }
    }

    for (let j = 0; j < envPillars.length; j++) {
      const p = envPillars[j];
      p.position.z += moveDz;
      if (p.position.z > 12) {
        p.position.z -= 18 * 5.0;
      }
    }

    if (starField && starField.visible) {
      starField.rotation.z += dt * 0.025;
    }

    /* 左右ルート切替のスムーズ補間と車体・カメラロール */
    const prevX = currentX;
    currentX += (targetX - currentX) * Math.min(1, dt * 11.0);
    const lateralVel = (currentX - prevX) / dt;
    const targetRoll = -lateralVel * 0.045;
    currentRoll += (targetRoll - currentRoll) * Math.min(1, dt * 10.0);

    /* 揺れ・落下・迂回演出 */
    let camY = 2.35;
    let camZ = 6.2;
    let extraShakeX = 0;
    let extraShakeY = 0;

    if (runningState === "detour") {
      detourTimer += dt;
      extraShakeX = Math.sin(elapsedTotal * 58) * 0.14;
      extraShakeY = Math.cos(elapsedTotal * 72) * 0.12;
      currentRoll += Math.sin(elapsedTotal * 26) * 0.04;
    } else if (runningState === "running") {
      extraShakeY = Math.sin(elapsedTotal * 28) * 0.018;
    }

    if (runningState === "falling") {
      fallTimer += dt;
      if (fallTimer < 0.45) {
        /* レールが途切れた瞬間の無重力浮遊 */
        camY = 2.35 + Math.sin((fallTimer / 0.45) * Math.PI) * 0.42;
        currentRoll += dt * 0.45;
      } else {
        /* 谷底へ急降下 */
        const dropT = fallTimer - 0.45;
        camY = 2.35 - dropT * dropT * 14.5;
        currentRoll += dt * 1.4;
      }
    }

    if (cartGroup) {
      cartGroup.position.set(currentX + extraShakeX * 0.6, camY - 1.9 + extraShakeY, 3.9);
      cartGroup.rotation.z = currentRoll * 1.3;
      if (runningState === "falling" && fallTimer >= 0.45) {
        cartGroup.rotation.x = -(fallTimer - 0.45) * 1.1;
      } else {
        cartGroup.rotation.x = 0;
      }
    }

    camera.position.set(currentX + extraShakeX, camY + extraShakeY, camZ);
    camera.lookAt(currentX * 0.45, camY - 0.5, -14);
    camera.rotation.z += currentRoll;

    if (headlampLight) {
      headlampLight.position.set(currentX, camY, 4.2);
      headlampLight.target.position.set(currentX * 0.6, camY - 0.8, -18);
    }

    /* 風になびく3D国旗アニメーション更新 */
    updateFlagClothWave(leftFlagMesh, leftFlagBasePos, elapsedTotal, 0.0);
    updateFlagClothWave(rightFlagMesh, rightFlagBasePos, elapsedTotal, 1.4);

    /* 火花パーティクル更新 */
    if (sparkSystem) {
      const posAttr = sparkSystem.geometry.attributes.position;
      let anyUpdated = false;
      for (let k = 0; k < SPARK_MAX; k++) {
        if (sparkAges[k] < 0.55) {
          sparkAges[k] += dt;
          sparkVelocities[k].y -= 13.5 * dt;
          const nx = posAttr.getX(k) + sparkVelocities[k].x * dt;
          const ny = posAttr.getY(k) + sparkVelocities[k].y * dt;
          const nz = posAttr.getZ(k) + sparkVelocities[k].z * dt;
          posAttr.setXYZ(k, nx, sparkAges[k] >= 0.55 ? -50 : ny, nz);
          anyUpdated = true;
        }
      }
      if (anyUpdated) {
        posAttr.needsUpdate = true;
      }
    }

    renderer.render(scene, camera);
  }

  global.TroccoScene3D = {
    init: init,
    setQuality: setQuality,
    setArea: setArea,
    setQuestionVisuals: setQuestionVisuals,
    setSelectedSide: setSelectedSide,
    setRunningState: setRunningState,
    triggerSparkBurst: triggerSparkBurst,
    resetPosition: resetPosition,
    isWebGLAvailable: function () {
      return webglAvailable;
    }
  };
})(window);
