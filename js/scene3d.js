/**
 * js/scene3d.js
 * トロッコアドベンチャー：ワールドフラッグ197
 * Three.js 3Dトロッコ空間・GLTF/GLB外部モデル対応・Poly Haven PBRリアル情景版
 */

const QUALITY_PRESETS = {
  high: {
    maxPixelRatio: 2,
    antialias: true,
    shadows: true,
    sceneryCount: 46,
    particleCount: 90,
    fogNear: 48,
    fogFar: 170,
    texRepeat: 42
  },
  medium: {
    maxPixelRatio: 1.5,
    antialias: true,
    shadows: false,
    sceneryCount: 30,
    particleCount: 55,
    fogNear: 42,
    fogFar: 155,
    texRepeat: 32
  },
  low: {
    maxPixelRatio: 1,
    antialias: false,
    shadows: false,
    sceneryCount: 16,
    particleCount: 24,
    fogNear: 34,
    fogFar: 135,
    texRepeat: 22
  }
};

const POLY_HAVEN_DEFAULTS = {
  hdriId: "kloppenheim_06_puresky",
  hdriResolution: "1k",
  groundTextureId: "forrest_ground_01",
  groundResolution: "1k",
  rockTextureIds: ["rock_boulder_dry", "rock_04", "aerial_rocks_02"],
  barkTextureIds: ["bark_brown_02", "tree_bark_03", "pine_bark"],
  foliageTextureIds: ["forest_leaves_02", "moss_01", "hedge_01"],
  ballastTextureIds: ["gravel_concrete_03", "pebble_ground_01", "brown_mud_leaves_01"]
};

/**
 * 外部3Dモデル設定（必要に応じて ./models/xxx.glb のURLを設定）
 * 未設定時は高精細プロシージャル造形＋Poly Haven PBRテクスチャを使用します。
 */
const EXTERNAL_MODEL_DEFAULTS = {
  cartUrl: null,   // 例: "./models/trocco_cart.glb"
  treeUrl: null,   // 例: "./models/tree.glb"
  rockUrl: null,   // 例: "./models/rock.glb"
  cartScale: 1.0,
  treeScale: 1.0,
  rockScale: 1.0
};

const COURSE_THEMES = {
  mix: {
    sky: 0x6ec6ff,
    fog: 0xbbe6ff,
    ground: 0x4caf50,
    propPrimary: 0x2e7d32,
    leafTint: 0xffffff,
    propAccent: 0x6d4c41,
    railGlow: 0xffca28,
    ambientIntensity: 0.78,
    sunColor: 0xfff8e1
  },
  asia: {
    sky: 0xffb74d,
    fog: 0xffe0b2,
    ground: 0x7cb342,
    propPrimary: 0xd84315,
    leafTint: 0xffccbc,
    propAccent: 0x8d6e63,
    railGlow: 0xff7043,
    ambientIntensity: 0.78,
    sunColor: 0xffe0b2
  },
  europe: {
    sky: 0x7986cb,
    fog: 0xcfd8dc,
    ground: 0x558b2f,
    propPrimary: 0x33691e,
    leafTint: 0xdcedc8,
    propAccent: 0x5d4037,
    railGlow: 0x4fc3f7,
    ambientIntensity: 0.75,
    sunColor: 0xffffff
  },
  africa: {
    sky: 0xff8a65,
    fog: 0xffccbc,
    ground: 0xd4a359,
    propPrimary: 0x689f38,
    leafTint: 0xfff9c4,
    propAccent: 0x795548,
    railGlow: 0xffca28,
    ambientIntensity: 0.8,
    sunColor: 0xffe082
  },
  north_america: {
    sky: 0x4fc3f7,
    fog: 0xb3e5fc,
    ground: 0x689f38,
    propPrimary: 0x2e7d32,
    leafTint: 0xe8f5e9,
    propAccent: 0x5d4037,
    railGlow: 0x29b6f6,
    ambientIntensity: 0.76,
    sunColor: 0xfffde7
  },
  south_america: {
    sky: 0x4dd0e1,
    fog: 0xb2ebf2,
    ground: 0x2e7d32,
    propPrimary: 0x1b5e20,
    leafTint: 0xc8e6c9,
    propAccent: 0x4e342e,
    railGlow: 0x66bb6a,
    ambientIntensity: 0.78,
    sunColor: 0xfff9c4
  },
  oceania: {
    sky: 0x29b6f6,
    fog: 0xb3e5fc,
    ground: 0xe6ce9a,
    propPrimary: 0x00897b,
    leafTint: 0xb2dfdb,
    propAccent: 0x6d4c41,
    railGlow: 0x26c6da,
    ambientIntensity: 0.82,
    sunColor: 0xffffff
  },
  revenge: {
    sky: 0x311b92,
    fog: 0x7e57c2,
    ground: 0x37474f,
    propPrimary: 0x512da8,
    leafTint: 0xd1c4e9,
    propAccent: 0x455a64,
    railGlow: 0xff4081,
    ambientIntensity: 0.68,
    sunColor: 0xd1c4e9
  }
};

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - clamp(t, 0, 1), 3);
}

/**
 * 岩肌・枝葉用の決定論的3Dノイズ（稜線強調付き）
 */
function rockNoise3D(x, y, z, seed = 0) {
  const n1 = Math.sin(x * 2.3 + y * 1.7 + seed * 1.13) * Math.cos(z * 2.1 - x * 1.3 + seed * 0.71);
  const n2 = Math.sin(x * 4.7 - z * 3.9 + y * 2.8 + seed * 2.37) * 0.5;
  const n3 = Math.cos(y * 7.3 + x * 5.9 + z * 6.1 - seed * 1.91) * 0.25;
  const ridge = (1.0 - Math.abs(Math.sin(x * 3.1 + z * 2.7 + y * 1.9 + seed))) * 0.36;
  return n1 * 0.45 + n2 * 0.3 + n3 * 0.2 + ridge;
}

/**
 * 継ぎ目のないトライプラナーUVをジオメトリへ焼き込む
 */
function applyTriplanarUVs(geometry, uvScale = 0.55) {
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  if (!pos || !uv) return;

  for (let i = 0; i < pos.count; i += 3) {
    const ax = pos.getX(i), ay = pos.getY(i), az = pos.getZ(i);
    const bx = pos.getX(i + 1), by = pos.getY(i + 1), bz = pos.getZ(i + 1);
    const cx = pos.getX(i + 2), cy = pos.getY(i + 2), cz = pos.getZ(i + 2);

    const ux = bx - ax, uy = by - ay, uz = bz - az;
    const vx = cx - ax, vy = cy - ay, vz = cz - az;

    const nx = Math.abs(uy * vz - uz * vy);
    const ny = Math.abs(uz * vx - ux * vz);
    const nz = Math.abs(ux * vy - uy * vx);

    for (let k = 0; k < 3; k++) {
      const px = pos.getX(i + k);
      const py = pos.getY(i + k);
      const pz = pos.getZ(i + k);

      if (nx >= ny && nx >= nz) {
        uv.setXY(i + k, pz * uvScale + 0.5, py * uvScale + 0.5);
      } else if (ny >= nx && ny >= nz) {
        uv.setXY(i + k, px * uvScale + 0.5, pz * uvScale + 0.5);
      } else {
        uv.setXY(i + k, px * uvScale + 0.5, py * uvScale + 0.5);
      }
    }
  }
  uv.needsUpdate = true;
}

export class TroccoScene3D {
  constructor(canvas, { quality = "medium", THREE = null, polyHaven = null, models = null } = {}) {
    this.canvas = canvas;
    this.THREE = THREE || (typeof window !== "undefined" ? window.THREE : null);
    this.polyHavenConfig = { ...POLY_HAVEN_DEFAULTS, ...(polyHaven || {}) };
    this.modelsConfig = { ...EXTERNAL_MODEL_DEFAULTS, ...(models || {}) };
    this.quality = QUALITY_PRESETS[quality] ? quality : "medium";
    this.themeKey = "mix";

    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.sunLight = null;
    this.ambientLight = null;

    this.cartGroup = null;
    this.cartFallbackMeshGroup = null;
    this.externalCartMesh = null;
    this.externalTreeTemplate = null;
    this.externalRockTemplate = null;
    this.cartWheels = [];
    this.trackGroup = null;
    this.bedMat = null;
    this.ties = [];
    this.sceneryGroup = null;
    this.sceneryItems = [];
    this.gateGroup = null;
    this.leftBoardMesh = null;
    this.rightBoardMesh = null;
    this.leftFrameMat = null;
    this.rightFrameMat = null;
    this.leftBoardTexture = null;
    this.rightBoardTexture = null;
    this.groundMesh = null;
    this.groundMat = null;
    this.groundMaps = { color: null, roughness: null, normal: null };
    this.envRenderTarget = null;
    this.skyTexture = null;

    // リアル自然物用マテリアル＆共有ジオメトリプール
    this.rockMat = null;
    this.trunkMat = null;
    this.leafMat = null;
    this.shadowBlobMat = null;
    this.rockMaps = null;
    this.barkMaps = null;
    this.foliageMaps = null;
    this.bedMaps = null;
    this.rockGeometries = [];
    this.foliageGeometries = [];
    this.trunkGeometry = null;
    this.shadowBlobGeometry = null;

    this.particleGroup = null;
    this.particles = [];

    this.mode = "idle";
    this.selectedSide = "left";
    this.tiltInput = 0;
    this.progress = 0;
    this.baseSpeed = 24;
    this.speedMultiplier = 1;
    this.trackScroll = 0;

    this.resolveTimer = 0;
    this.resolveDuration = 1.15;
    this.resolveSide = "left";
    this.resolveCallback = null;
    this.shakeIntensity = 0;

    this.rafId = null;
    this.lastTime = 0;
    this.disposed = false;

    this._handleResize = this._handleResize.bind(this);
    this._animate = this._animate.bind(this);

    if (this.THREE && this.canvas) {
      this._initScene();
      this._loadExternalAssets();
      this.start();
    } else {
      console.warn("Three.js または Canvas が見つからないため 3D 描画をスキップします。");
    }
  }

  _initScene() {
    const THREE = this.THREE;
    const preset = QUALITY_PRESETS[this.quality];
    const theme = COURSE_THEMES[this.themeKey];

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(theme.sky);
    this.scene.fog = new THREE.Fog(theme.fog, preset.fogNear, preset.fogFar);

    const width = this.canvas.clientWidth || window.innerWidth || 800;
    const height = this.canvas.clientHeight || window.innerHeight || 600;
    this.camera = new THREE.PerspectiveCamera(62, width / height, 0.2, 220);
    this.camera.position.set(0, 3.6, 7.6);
    this.camera.lookAt(0, 1.5, -14);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: preset.antialias,
      powerPreference: "high-performance"
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, preset.maxPixelRatio));
    this.renderer.setSize(width, height, false);
    this.renderer.shadowMap.enabled = preset.shadows;
    if (preset.shadows) {
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    if (THREE.ACESFilmicToneMapping) {
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.08;
    }

    this.ambientLight = new THREE.AmbientLight(0xffffff, theme.ambientIntensity);
    this.scene.add(this.ambientLight);

    this.sunLight = new THREE.DirectionalLight(theme.sunColor, 1.3);
    this.sunLight.position.set(16, 28, 12);
    if (preset.shadows) {
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(1024, 1024);
    }
    this.scene.add(this.sunLight);

    this._initSceneryAssets();
    this._buildGround();
    this._buildTrack();
    this._buildCart();
    this._buildBranchGates();
    this._rebuildScenery();
    this._buildConfettiPool();

    window.addEventListener("resize", this._handleResize);
  }

  // =========================================================================
  // 高精細・自然な岩＆樹木のジオメトリ生成
  // =========================================================================

  _createSculptedBoulderGeometry(seed = 0) {
    const THREE = this.THREE;
    const base = new THREE.IcosahedronGeometry(1, 3);
    const geo = base.index ? base.toNonIndexed() : base;
    if (geo !== base) base.dispose();

    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);

      const d = rockNoise3D(x, y, z, seed);
      const r = 1.0 + d * 0.34;

      let vx = x * r * 1.18;
      let vy = y * r * 0.84;
      let vz = z * r * 1.06;

      // 底面をやや平らにして地面へ自然に埋まる形状にする
      if (vy < -0.22) {
        vy = -0.22 + (vy + 0.22) * 0.32;
      }

      pos.setXYZ(i, vx, vy, vz);
    }

    pos.needsUpdate = true;
    applyTriplanarUVs(geo, 0.55);
    geo.computeVertexNormals();
    return geo;
  }

  _createOrganicFoliageGeometry(seed = 0) {
    const THREE = this.THREE;
    const base = new THREE.IcosahedronGeometry(1, 2);
    const geo = base.index ? base.toNonIndexed() : base;
    if (geo !== base) base.dispose();

    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);

      const n =
        Math.sin(x * 3.4 + seed) * Math.cos(z * 3.2 - seed * 0.8) * 0.22 +
        Math.sin(y * 5.1 + x * 4.3 + seed * 1.7) * 0.12;
      const r = 1.0 + n;

      let vx = x * r * 1.12;
      let vy = y * r * 0.78;
      let vz = z * r * 1.12;
      if (vy < -0.28) vy *= 0.65;

      pos.setXYZ(i, vx, vy, vz);
    }

    pos.needsUpdate = true;
    applyTriplanarUVs(geo, 0.7);
    geo.computeVertexNormals();
    return geo;
  }

  _initSceneryAssets() {
    const THREE = this.THREE;
    const theme = COURSE_THEMES[this.themeKey] || COURSE_THEMES.mix;

    this.rockMat = new THREE.MeshStandardMaterial({
      color: 0x8d8b84,
      roughness: 0.9,
      metalness: 0.04
    });
    this.trunkMat = new THREE.MeshStandardMaterial({
      color: theme.propAccent,
      roughness: 0.92,
      metalness: 0.02
    });
    this.leafMat = new THREE.MeshStandardMaterial({
      color: theme.propPrimary,
      roughness: 0.84,
      metalness: 0.02
    });
    this.shadowBlobMat = new THREE.MeshBasicMaterial({
      color: 0x0b1510,
      transparent: true,
      opacity: 0.24,
      depthWrite: false
    });

    this.rockGeometries = [
      this._createSculptedBoulderGeometry(1.1),
      this._createSculptedBoulderGeometry(3.7),
      this._createSculptedBoulderGeometry(7.3),
      this._createSculptedBoulderGeometry(12.9)
    ];
    this.foliageGeometries = [
      this._createOrganicFoliageGeometry(2.1),
      this._createOrganicFoliageGeometry(5.8),
      this._createOrganicFoliageGeometry(9.4)
    ];
    this.trunkGeometry = new THREE.CylinderGeometry(0.16, 0.38, 3.0, 10, 1);
    this.shadowBlobGeometry = new THREE.CircleGeometry(1.4, 16);
  }

  // =========================================================================
  // 外部 GLB/GLTF ＆ Poly Haven アセット読み込み
  // =========================================================================

  async _loadExternalAssets() {
    if (!this.THREE || this.disposed) return;
    await Promise.allSettled([
      this._loadGltfModels(),
      this._loadPolyHavenGroundTexture(),
      this._loadPolyHavenSceneryTextures(),
      this._loadPolyHavenEnvironment()
    ]);
  }

  _loadGltfPromise(url) {
    return new Promise((resolve, reject) => {
      const GLTFLoader =
        this.THREE.GLTFLoader ||
        (typeof window !== "undefined" ? window.GLTFLoader : null);

      if (!GLTFLoader) {
        reject(new Error("GLTFLoader が見つかりません"));
        return;
      }
      if (!url) {
        reject(new Error("モデルURLが未指定です"));
        return;
      }

      const loader = new GLTFLoader();
      loader.setCrossOrigin("anonymous");
      loader.load(
        url,
        (gltf) => resolve(gltf.scene),
        undefined,
        (err) => reject(err)
      );
    });
  }

  _enableShadowsOnObject(root, { cast = true, receive = true } = {}) {
    root.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = cast;
        obj.receiveShadow = receive;
      }
    });
  }

  async _loadGltfModels() {
    const { cartUrl, treeUrl, rockUrl, cartScale, treeScale, rockScale } = this.modelsConfig;

    if (cartUrl && this.cartGroup) {
      try {
        const cartModel = await this._loadGltfPromise(cartUrl);
        if (this.disposed || !this.cartGroup) return;

        cartModel.scale.setScalar(cartScale);
        this._enableShadowsOnObject(cartModel, { cast: true, receive: true });

        if (this.cartFallbackMeshGroup) {
          this.cartFallbackMeshGroup.visible = false;
        }
        if (this.externalCartMesh) {
          this.cartGroup.remove(this.externalCartMesh);
        }
        this.externalCartMesh = cartModel;
        this.cartGroup.add(cartModel);
      } catch (err) {
        console.warn("外部トロッコモデルの読み込みをスキップしました:", err);
      }
    }

    let sceneryUpdated = false;

    if (treeUrl) {
      try {
        const treeModel = await this._loadGltfPromise(treeUrl);
        if (this.disposed) return;
        treeModel.scale.setScalar(treeScale);
        this._enableShadowsOnObject(treeModel, { cast: true, receive: true });
        this.externalTreeTemplate = treeModel;
        sceneryUpdated = true;
      } catch (err) {
        console.warn("外部ツリーモデルの読み込みをスキップしました:", err);
      }
    }

    if (rockUrl) {
      try {
        const rockModel = await this._loadGltfPromise(rockUrl);
        if (this.disposed) return;
        rockModel.scale.setScalar(rockScale);
        this._enableShadowsOnObject(rockModel, { cast: true, receive: true });
        this.externalRockTemplate = rockModel;
        sceneryUpdated = true;
      } catch (err) {
        console.warn("外部ロックモデルの読み込みをスキップしました:", err);
      }
    }

    if (sceneryUpdated && this.scene) {
      this._rebuildScenery();
    }
  }

  async _fetchPolyHavenFiles(assetId) {
    if (!assetId) return null;
    const res = await fetch(`https://api.polyhaven.com/files/${encodeURIComponent(assetId)}`);
    if (!res.ok) {
      throw new Error(`Poly Haven API error (${res.status}) for ${assetId}`);
    }
    return res.json();
  }

  _configureRepeatTexture(tex, isColor = false, repeatX = null, repeatY = null) {
    const THREE = this.THREE;
    const defaultRep = QUALITY_PRESETS[this.quality]?.texRepeat || 32;
    const rx = repeatX ?? defaultRep;
    const ry = repeatY ?? rx;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
    if (isColor && THREE.SRGBColorSpace) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    tex.needsUpdate = true;
    return tex;
  }

  _loadTexturePromise(url, isColor = false, repeatX = null, repeatY = null) {
    return new Promise((resolve, reject) => {
      if (!url || !this.THREE) {
        reject(new Error("Invalid texture URL"));
        return;
      }
      const loader = new this.THREE.TextureLoader();
      loader.setCrossOrigin("anonymous");
      loader.load(
        url,
        (tex) => resolve(this._configureRepeatTexture(tex, isColor, repeatX, repeatY)),
        undefined,
        (err) => reject(err)
      );
    });
  }

  async _loadFirstAvailablePolyHavenTexture(
    material,
    candidateIds,
    { repeatX = 2, repeatY = null, resolution = "1k", normalStrength = 1.25, tintHex = 0xffffff } = {}
  ) {
    if (!material || !Array.isArray(candidateIds) || candidateIds.length === 0) return null;

    for (const assetId of candidateIds) {
      try {
        const files = await this._fetchPolyHavenFiles(assetId);
        const resKey = files?.diff?.[resolution] ? resolution : "1k";

        const diffUrl = files?.diff?.[resKey]?.jpg?.url || files?.diff?.[resKey]?.png?.url;
        const roughUrl = files?.rough?.[resKey]?.jpg?.url || files?.rough?.[resKey]?.png?.url;
        const normalUrl =
          files?.nor_gl?.[resKey]?.jpg?.url ||
          files?.nor_gl?.[resKey]?.png?.url ||
          files?.nor_dx?.[resKey]?.jpg?.url;

        if (!diffUrl) continue;

        const [diffTex, roughTex, normalTex] = await Promise.all([
          this._loadTexturePromise(diffUrl, true, repeatX, repeatY).catch(() => null),
          roughUrl ? this._loadTexturePromise(roughUrl, false, repeatX, repeatY).catch(() => null) : Promise.resolve(null),
          normalUrl ? this._loadTexturePromise(normalUrl, false, repeatX, repeatY).catch(() => null) : Promise.resolve(null)
        ]);

        if (this.disposed || !material) return null;
        if (!diffTex) continue;

        material.map = diffTex;
        material.color.setHex(tintHex);
        if (roughTex) {
          material.roughnessMap = roughTex;
          material.roughness = 0.95;
        }
        if (normalTex) {
          material.normalMap = normalTex;
          if (material.normalScale) {
            material.normalScale.set(normalStrength, normalStrength);
          }
        }
        material.needsUpdate = true;
        return { color: diffTex, roughness: roughTex, normal: normalTex };
      } catch {
        // 次の候補IDを試す
      }
    }
    return null;
  }

  async _loadPolyHavenSceneryTextures() {
    const {
      rockTextureIds,
      barkTextureIds,
      foliageTextureIds,
      ballastTextureIds
    } = this.polyHavenConfig;

    const theme = COURSE_THEMES[this.themeKey] || COURSE_THEMES.mix;

    const [rockMaps, barkMaps, foliageMaps, bedMaps] = await Promise.all([
      this._loadFirstAvailablePolyHavenTexture(this.rockMat, rockTextureIds, {
        repeatX: 2.2,
        normalStrength: 1.55,
        tintHex: 0xffffff
      }),
      this._loadFirstAvailablePolyHavenTexture(this.trunkMat, barkTextureIds, {
        repeatX: 2,
        repeatY: 3,
        normalStrength: 1.35,
        tintHex: 0xffffff
      }),
      this._loadFirstAvailablePolyHavenTexture(this.leafMat, foliageTextureIds, {
        repeatX: 2.5,
        normalStrength: 1.15,
        tintHex: theme.leafTint || 0xffffff
      }),
      this._loadFirstAvailablePolyHavenTexture(this.bedMat, ballastTextureIds, {
        repeatX: 2,
        repeatY: 55,
        normalStrength: 1.1,
        tintHex: 0xd7ccc8
      })
    ]);

    if (this.disposed) return;
    this.rockMaps = rockMaps;
    this.barkMaps = barkMaps;
    this.foliageMaps = foliageMaps;
    this.bedMaps = bedMaps;
  }

  async _loadPolyHavenGroundTexture() {
    const { groundTextureId, groundResolution } = this.polyHavenConfig;
    if (!groundTextureId || !this.groundMat) return;

    try {
      const files = await this._fetchPolyHavenFiles(groundTextureId);
      const resKey = files?.diff?.[groundResolution] ? groundResolution : "1k";

      const diffUrl = files?.diff?.[resKey]?.jpg?.url || files?.diff?.[resKey]?.png?.url;
      const roughUrl = files?.rough?.[resKey]?.jpg?.url || files?.rough?.[resKey]?.png?.url;
      const normalUrl =
        files?.nor_gl?.[resKey]?.jpg?.url ||
        files?.nor_gl?.[resKey]?.png?.url ||
        files?.nor_dx?.[resKey]?.jpg?.url;

      const [diffTex, roughTex, normalTex] = await Promise.all([
        diffUrl ? this._loadTexturePromise(diffUrl, true).catch(() => null) : Promise.resolve(null),
        roughUrl ? this._loadTexturePromise(roughUrl, false).catch(() => null) : Promise.resolve(null),
        normalUrl ? this._loadTexturePromise(normalUrl, false).catch(() => null) : Promise.resolve(null)
      ]);

      if (this.disposed || !this.groundMat) return;

      this.groundMaps = { color: diffTex, roughness: roughTex, normal: normalTex };

      if (diffTex) {
        this.groundMat.map = diffTex;
        this.groundMat.color.setHex(0xffffff);
      }
      if (roughTex) {
        this.groundMat.roughnessMap = roughTex;
        this.groundMat.roughness = 1.0;
      }
      if (normalTex) {
        this.groundMat.normalMap = normalTex;
        if (this.groundMat.normalScale) {
          this.groundMat.normalScale.set(1.2, 1.2);
        }
      }
      this.groundMat.needsUpdate = true;
    } catch (err) {
      console.warn("Poly Haven 地面テクスチャの読み込みをスキップしました:", err);
    }
  }

  async _loadPolyHavenEnvironment() {
    const { hdriId, hdriResolution } = this.polyHavenConfig;
    if (!hdriId || !this.scene || !this.renderer) return;

    const RGBELoader =
      this.THREE.RGBELoader ||
      (typeof window !== "undefined" ? window.RGBELoader : null);

    if (RGBELoader) {
      try {
        const files = await this._fetchPolyHavenFiles(hdriId);
        const resKey = files?.hdri?.[hdriResolution]?.hdr?.url ? hdriResolution : "1k";
        const hdrUrl = files?.hdri?.[resKey]?.hdr?.url;
        if (typeof hdrUrl === "string") {
          const loader = new RGBELoader();
          loader.setCrossOrigin("anonymous");

          const hdrTexture = await new Promise((resolve, reject) => {
            loader.load(hdrUrl, resolve, undefined, reject);
          });

          if (this.disposed || !this.scene || !this.renderer) {
            hdrTexture.dispose();
            return;
          }

          const pmremGenerator = new this.THREE.PMREMGenerator(this.renderer);
          pmremGenerator.compileEquirectangularShader();
          const envRT = pmremGenerator.fromEquirectangular(hdrTexture);

          if (this.envRenderTarget) {
            this.envRenderTarget.dispose();
          }
          this.envRenderTarget = envRT;
          this.scene.environment = envRT.texture;
          this.scene.environmentIntensity = 0.85;
          this.scene.background = envRT.texture;

          hdrTexture.dispose();
          pmremGenerator.dispose();
          return;
        }
      } catch (err) {
        console.warn("Poly Haven HDRIの読み込みをスキップしました:", err);
      }
    }

    // RGBELoader 未導入環境向けフォールバック（通常のTextureLoaderでパノラマ空を表示）
    try {
      const jpgUrl = `https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/${encodeURIComponent(hdriId)}.jpg`;
      const loader = new this.THREE.TextureLoader();
      loader.setCrossOrigin("anonymous");
      const tex = await new Promise((resolve, reject) => {
        loader.load(jpgUrl, resolve, undefined, reject);
      });

      if (this.disposed || !this.scene) {
        tex.dispose();
        return;
      }

      tex.mapping = this.THREE.EquirectangularReflectionMapping;
      if (this.THREE.SRGBColorSpace) {
        tex.colorSpace = this.THREE.SRGBColorSpace;
      }
      if (this.skyTexture) {
        this.skyTexture.dispose();
      }
      this.skyTexture = tex;
      this.scene.background = tex;
      this.scene.environment = tex;
      this.scene.environmentIntensity = 0.75;
    } catch (err) {
      console.warn("Poly Haven 背景空テクスチャの読み込みをスキップしました:", err);
    }
  }

  // =========================================================================
  // 3Dジオメトリ構築
  // =========================================================================

  _buildGround() {
    const THREE = this.THREE;
    const theme = COURSE_THEMES[this.themeKey];

    const groundGeo = new THREE.PlaneGeometry(240, 260);
    this.groundMat = new THREE.MeshStandardMaterial({
      color: theme.ground,
      roughness: 0.88,
      metalness: 0.04
    });
    this.groundMesh = new THREE.Mesh(groundGeo, this.groundMat);
    this.groundMesh.rotation.x = -Math.PI / 2;
    this.groundMesh.position.set(0, -0.05, -70);
    this.groundMesh.receiveShadow = true;
    this.scene.add(this.groundMesh);
  }

  _buildTrack() {
    const THREE = this.THREE;
    this.trackGroup = new THREE.Group();
    this.scene.add(this.trackGroup);

    const bedGeo = new THREE.BoxGeometry(4.2, 0.16, 150);
    this.bedMat = new THREE.MeshStandardMaterial({ color: 0x6d5d53, roughness: 0.92 });
    const bed = new THREE.Mesh(bedGeo, this.bedMat);
    bed.position.set(0, 0.02, -55);
    bed.receiveShadow = true;
    this.trackGroup.add(bed);

    const railMat = new THREE.MeshStandardMaterial({
      color: 0xcfd8dc,
      metalness: 0.72,
      roughness: 0.26
    });
    const railGeo = new THREE.BoxGeometry(0.14, 0.14, 150);
    for (const x of [-1.05, 1.05]) {
      const rail = new THREE.Mesh(railGeo, railMat);
      rail.position.set(x, 0.18, -55);
      this.trackGroup.add(rail);
    }

    const tieGeo = new THREE.BoxGeometry(3.1, 0.12, 0.36);
    const tieMat = new THREE.MeshStandardMaterial({ color: 0x4e342e, roughness: 0.85 });
    this.ties = [];
    for (let i = 0; i < 42; i++) {
      const tie = new THREE.Mesh(tieGeo, tieMat);
      tie.position.set(0, 0.1, 14 - i * 3.0);
      this.trackGroup.add(tie);
      this.ties.push(tie);
    }
  }

  _buildCart() {
    const THREE = this.THREE;
    this.cartGroup = new THREE.Group();
    this.cartGroup.position.set(0, 0.25, 1.5);
    this.scene.add(this.cartGroup);

    this.cartFallbackMeshGroup = new THREE.Group();
    this.cartGroup.add(this.cartFallbackMeshGroup);

    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xd84315,
      roughness: 0.45,
      metalness: 0.2
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xffca28,
      roughness: 0.32,
      metalness: 0.55
    });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x37474f, roughness: 0.7 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.9, 2.7), bodyMat);
    base.position.set(0, 0.72, 0);
    base.castShadow = true;
    this.cartFallbackMeshGroup.add(base);

    const rim = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.16, 2.84), trimMat);
    rim.position.set(0, 1.2, 0);
    this.cartFallbackMeshGroup.add(rim);

    const inner = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.15, 2.4), darkMat);
    inner.position.set(0, 1.22, 0);
    this.cartFallbackMeshGroup.add(inner);

    const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff59d });
    for (const x of [-0.62, 0.62]) {
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 12), lampMat);
      lamp.rotation.x = Math.PI / 2;
      lamp.position.set(x, 0.85, -1.38);
      this.cartFallbackMeshGroup.add(lamp);
    }

    const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.18, 14);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x263238, metalness: 0.6, roughness: 0.4 });
    this.cartWheels = [];
    const wheelCoords = [
      [-1.02, 0.32, -0.82],
      [1.02, 0.32, -0.82],
      [-1.02, 0.32, 0.82],
      [1.02, 0.32, 0.82]
    ];
    for (const [wx, wy, wz] of wheelCoords) {
      const wheel = new THREE.Mesh(wheelGeo, wheelMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, wy, wz);
      this.cartFallbackMeshGroup.add(wheel);
      this.cartWheels.push(wheel);
    }
  }

  _buildBranchGates() {
    const THREE = this.THREE;
    this.gateGroup = new THREE.Group();
    this.gateGroup.position.set(0, 0, -68);
    this.gateGroup.visible = false;
    this.scene.add(this.gateGroup);

    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.8 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0xb0bec5, metalness: 0.6, roughness: 0.3 });

    for (const dir of [-1, 1]) {
      const branchRail = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.14, 24), railMat);
      branchRail.position.set(dir * 3.4, 0.12, -2);
      branchRail.rotation.y = dir * -0.18;
      this.gateGroup.add(branchRail);
    }

    const createGateSide = (side) => {
      const dir = side === "left" ? -1 : 1;
      const offsetX = dir * 4.35;
      const sideGroup = new THREE.Group();
      sideGroup.position.set(offsetX, 0, 0);

      const pillarGeo = new THREE.BoxGeometry(0.45, 6.2, 0.45);
      const pL = new THREE.Mesh(pillarGeo, pillarMat);
      pL.position.set(-2.6, 3.1, 0);
      const pR = new THREE.Mesh(pillarGeo, pillarMat);
      pR.position.set(2.6, 3.1, 0);
      sideGroup.add(pL, pR);

      const frameMat = new THREE.MeshStandardMaterial({
        color: side === "left" ? 0x29b6f6 : 0xff7043,
        emissive: 0x000000,
        roughness: 0.4
      });
      const frame = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.7, 0.25), frameMat);
      frame.position.set(0, 4.35, -0.16);
      sideGroup.add(frame);

      const boardGeo = new THREE.PlaneGeometry(5.1, 3.2);
      const boardMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const board = new THREE.Mesh(boardGeo, boardMat);
      board.position.set(0, 4.35, 0.02);
      sideGroup.add(board);

      this.gateGroup.add(sideGroup);
      if (side === "left") {
        this.leftBoardMesh = board;
        this.leftFrameMat = frameMat;
      } else {
        this.rightBoardMesh = board;
        this.rightFrameMat = frameMat;
      }
    };

    createGateSide("left");
    createGateSide("right");
  }

  _addGroundShadowBlob(parent, radius = 1.2) {
    if (!this.shadowBlobGeometry || !this.shadowBlobMat) return;
    const blob = new this.THREE.Mesh(this.shadowBlobGeometry, this.shadowBlobMat);
    blob.rotation.x = -Math.PI / 2;
    blob.position.y = -0.02;
    blob.scale.setScalar(radius);
    parent.add(blob);
  }

  _rebuildScenery() {
    const THREE = this.THREE;
    if (this.sceneryGroup) {
      this.scene.remove(this.sceneryGroup);
      this.sceneryItems = [];
    }

    const preset = QUALITY_PRESETS[this.quality];
    const theme = COURSE_THEMES[this.themeKey] || COURSE_THEMES.mix;

    this.sceneryGroup = new THREE.Group();
    this.scene.add(this.sceneryGroup);

    if (this.trunkMat) {
      this.trunkMat.color.setHex(this.barkMaps ? 0xffffff : theme.propAccent);
    }
    if (this.leafMat) {
      this.leafMat.color.setHex(this.foliageMaps ? (theme.leafTint || 0xffffff) : theme.propPrimary);
    }

    for (let i = 0; i < preset.sceneryCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const distX = 7.2 + Math.random() * 25;
      const posZ = 14 - Math.random() * 128;

      const prop = new THREE.Group();
      const kind = i % 3;

      if (kind === 0 && this.externalTreeTemplate) {
        const clone = this.externalTreeTemplate.clone();
        clone.rotation.y = Math.random() * Math.PI * 2;
        prop.add(clone);
      } else if (kind === 1 && this.externalRockTemplate) {
        const clone = this.externalRockTemplate.clone();
        clone.rotation.y = Math.random() * Math.PI * 2;
        prop.add(clone);
      } else if (kind === 0) {
        // リアルな多段枝葉の木
        const treeScale = 0.85 + Math.random() * 0.65;
        this._addGroundShadowBlob(prop, 1.55 * treeScale);

        const trunk = new THREE.Mesh(this.trunkGeometry, this.trunkMat);
        trunk.position.y = 1.45 * treeScale;
        trunk.scale.set(treeScale, treeScale, treeScale);
        trunk.castShadow = true;
        trunk.receiveShadow = true;
        prop.add(trunk);

        const tiers = [
          { y: 2.9, r: 1.95, h: 1.35 },
          { y: 4.15, r: 1.5, h: 1.25 },
          { y: 5.25, r: 0.98, h: 1.1 }
        ];
        tiers.forEach((tier, idx) => {
          const fGeo = this.foliageGeometries[(i + idx) % this.foliageGeometries.length];
          const crown = new THREE.Mesh(fGeo, this.leafMat);
          crown.position.set(
            (Math.random() - 0.5) * 0.25,
            tier.y * treeScale,
            (Math.random() - 0.5) * 0.25
          );
          crown.scale.set(tier.r * treeScale, tier.h * treeScale, tier.r * treeScale);
          crown.rotation.y = Math.random() * Math.PI * 2;
          crown.castShadow = true;
          crown.receiveShadow = true;
          prop.add(crown);
        });
      } else if (kind === 1) {
        // リアルな岩場クラスター（主岩＋寄り添う小石）
        const mainScale = 1.05 + Math.random() * 1.65;
        const mainGeo = this.rockGeometries[i % this.rockGeometries.length];

        this._addGroundShadowBlob(prop, mainScale * 1.18);

        const mainRock = new THREE.Mesh(mainGeo, this.rockMat);
        mainRock.scale.set(
          mainScale * (0.95 + Math.random() * 0.35),
          mainScale * (0.78 + Math.random() * 0.42),
          mainScale * (0.95 + Math.random() * 0.35)
        );
        mainRock.position.y = mainScale * 0.34;
        mainRock.rotation.set(
          (Math.random() - 0.5) * 0.22,
          Math.random() * Math.PI * 2,
          (Math.random() - 0.5) * 0.22
        );
        mainRock.castShadow = true;
        mainRock.receiveShadow = true;
        prop.add(mainRock);

        // 足元に寄り添う1〜2個の小さな岩
        const subCount = 1 + (i % 2);
        for (let s = 0; s < subCount; s++) {
          const subScale = mainScale * (0.36 + Math.random() * 0.24);
          const subGeo = this.rockGeometries[(i + s + 1) % this.rockGeometries.length];
          const subRock = new THREE.Mesh(subGeo, this.rockMat);
          const angle = Math.random() * Math.PI * 2;
          const offset = mainScale * (0.85 + Math.random() * 0.45);
          subRock.position.set(
            Math.cos(angle) * offset,
            subScale * 0.28,
            Math.sin(angle) * offset
          );
          subRock.scale.set(subScale * 1.15, subScale * 0.75, subScale);
          subRock.rotation.y = Math.random() * Math.PI * 2;
          subRock.castShadow = true;
          subRock.receiveShadow = true;
          prop.add(subRock);
        }
      } else {
        // 有機的な低木・茂みクラスター
        const bushScale = 0.95 + Math.random() * 0.7;
        this._addGroundShadowBlob(prop, 1.2 * bushScale);

        for (let b = 0; b < 2; b++) {
          const fGeo = this.foliageGeometries[(i + b) % this.foliageGeometries.length];
          const mound = new THREE.Mesh(fGeo, this.leafMat);
          const s = bushScale * (b === 0 ? 1.0 : 0.72);
          mound.scale.set(s * 1.15, s * 0.85, s * 1.1);
          mound.position.set(
            b === 0 ? 0 : (Math.random() - 0.5) * 1.1,
            s * 0.55,
            b === 0 ? 0 : (Math.random() - 0.5) * 1.1
          );
          mound.rotation.y = Math.random() * Math.PI * 2;
          mound.castShadow = true;
          mound.receiveShadow = true;
          prop.add(mound);
        }
      }

      prop.position.set(side * distX, 0, posZ);
      this.sceneryGroup.add(prop);
      this.sceneryItems.push(prop);
    }
  }

  _buildConfettiPool() {
    const THREE = this.THREE;
    if (this.particleGroup) {
      this.scene.remove(this.particleGroup);
    }

    const preset = QUALITY_PRESETS[this.quality];
    this.particleGroup = new THREE.Group();
    this.particleGroup.visible = false;
    this.scene.add(this.particleGroup);
    this.particles = [];

    const palette = [0xffeb3b, 0xff5252, 0x40c4ff, 0x69f0ae, 0xffab40, 0xe040fb];
    const geo = new THREE.PlaneGeometry(0.32, 0.22);

    for (let i = 0; i < preset.particleCount; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: palette[i % palette.length],
        side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(geo, mat);
      this.particleGroup.add(mesh);
      this.particles.push({
        mesh,
        vx: 0,
        vy: 0,
        vz: 0,
        vrx: 0,
        vry: 0
      });
    }
  }

  _spawnConfetti(originX = 0) {
    if (!this.particleGroup) return;
    this.particleGroup.visible = true;
    for (const p of this.particles) {
      p.mesh.position.set(
        originX + (Math.random() - 0.5) * 4.5,
        2.5 + Math.random() * 2.5,
        -2.5 + (Math.random() - 0.5) * 3.0
      );
      p.vx = (Math.random() - 0.5) * 9;
      p.vy = 4 + Math.random() * 8;
      p.vz = -2 + (Math.random() - 0.5) * 7;
      p.vrx = (Math.random() - 0.5) * 12;
      p.vry = (Math.random() - 0.5) * 12;
    }
  }

  // =========================================================================
  // 公開API
  // =========================================================================

  setTheme(courseKey = "mix") {
    const key = COURSE_THEMES[courseKey] ? courseKey : "mix";
    this.themeKey = key;
    if (!this.scene) return;

    const theme = COURSE_THEMES[key];
    const preset = QUALITY_PRESETS[this.quality];
    if (!this.envRenderTarget && !this.skyTexture) {
      this.scene.background = new this.THREE.Color(theme.sky);
    }
    this.scene.fog = new this.THREE.Fog(theme.fog, preset.fogNear, preset.fogFar);

    if (this.groundMat) {
      if (this.groundMaps.color) {
        this.groundMat.color.setHex(0xffffff);
      } else {
        this.groundMat.color.setHex(theme.ground);
      }
    }
    if (this.ambientLight) this.ambientLight.intensity = theme.ambientIntensity;
    if (this.sunLight) this.sunLight.color.setHex(theme.sunColor);

    this._rebuildScenery();
  }

  setQuality(quality = "medium") {
    if (!QUALITY_PRESETS[quality] || quality === this.quality) return;
    this.quality = quality;
    if (!this.renderer || !this.scene) return;

    const preset = QUALITY_PRESETS[quality];
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, preset.maxPixelRatio));
    this.renderer.shadowMap.enabled = preset.shadows;

    const theme = COURSE_THEMES[this.themeKey] || COURSE_THEMES.mix;
    this.scene.fog = new this.THREE.Fog(theme.fog, preset.fogNear, preset.fogFar);

    for (const tex of Object.values(this.groundMaps)) {
      if (tex) this._configureRepeatTexture(tex, tex === this.groundMaps.color);
    }

    this._rebuildScenery();
    this._buildConfettiPool();
  }

  setIdleMode() {
    this.mode = "idle";
    this.speedMultiplier = 0.65;
    this.progress = 0;
    this.shakeIntensity = 0;
    if (this.gateGroup) this.gateGroup.visible = false;
    if (this.particleGroup) this.particleGroup.visible = false;
    this._resetCartTransform();
  }

  setupQuestion(leftOption, rightOption, { speedMultiplier = 1 } = {}) {
    this.mode = "question";
    this.progress = 0;
    this.speedMultiplier = speedMultiplier;
    this.shakeIntensity = 0;
    this._resetCartTransform();

    if (this.particleGroup) this.particleGroup.visible = false;
    if (this.gateGroup) {
      this.gateGroup.visible = true;
      this.gateGroup.position.z = -74;
    }

    this._applyBoardOption("left", leftOption);
    this._applyBoardOption("right", rightOption);
    this.setSelectedSide(this.selectedSide);
  }

  setSelectedSide(side) {
    this.selectedSide = side === "right" ? "right" : "left";
    if (this.leftFrameMat && this.rightFrameMat) {
      this.leftFrameMat.emissive.setHex(this.selectedSide === "left" ? 0x0288d1 : 0x000000);
      this.rightFrameMat.emissive.setHex(this.selectedSide === "right" ? 0xd84315 : 0x000000);
    }
  }

  setTiltInput(normalizedTilt) {
    this.tiltInput = clamp(Number(normalizedTilt) || 0, -1, 1);
  }

  setQuestionProgress(ratio) {
    this.progress = clamp(Number(ratio) || 0, 0, 1);
  }

  playResolution({ isCorrect, chosenSide }) {
    return new Promise((resolve) => {
      if (!this.scene) {
        setTimeout(resolve, 450);
        return;
      }
      this.resolveSide = chosenSide === "right" ? "right" : "left";
      this.resolveTimer = 0;
      this.resolveDuration = isCorrect ? 0.95 : 1.15;
      this.resolveCallback = resolve;

      if (isCorrect) {
        this.mode = "resolve_correct";
        this._spawnConfetti(this.resolveSide === "left" ? -3.2 : 3.2);
      } else {
        this.mode = "resolve_wrong";
        this.shakeIntensity = 0.55;
      }
    });
  }

  _resetCartTransform() {
    if (!this.cartGroup) return;
    this.cartGroup.position.set(0, 0.25, 1.5);
    this.cartGroup.rotation.set(0, 0, 0);
  }

  // =========================================================================
  // 看板テクスチャ描画
  // =========================================================================

  _applyBoardOption(side, option) {
    const mesh = side === "left" ? this.leftBoardMesh : this.rightBoardMesh;
    if (!mesh || !this.THREE) return;

    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 320;
    this._drawBoardCanvas(canvas, option, null, side);
    this._setBoardTexture(side, canvas);

    if (option?.type === "flag" && option.flagUrl) {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        if (this.disposed) return;
        this._drawBoardCanvas(canvas, option, img, side);
        const tex = side === "left" ? this.leftBoardTexture : this.rightBoardTexture;
        if (tex) tex.needsUpdate = true;
      };
      img.src = option.flagUrl;
    }
  }

  _setBoardTexture(side, canvas) {
    const THREE = this.THREE;
    const mesh = side === "left" ? this.leftBoardMesh : this.rightBoardMesh;
    if (!mesh) return;

    const prevTex = side === "left" ? this.leftBoardTexture : this.rightBoardTexture;
    if (prevTex) prevTex.dispose();

    const tex = new THREE.CanvasTexture(canvas);
    if (THREE.SRGBColorSpace) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    mesh.material.map = tex;
    mesh.material.needsUpdate = true;

    if (side === "left") {
      this.leftBoardTexture = tex;
    } else {
      this.rightBoardTexture = tex;
    }
  }

  _drawBoardCanvas(canvas, option, img, side) {
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;

    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = side === "left" ? "#0288d1" : "#f4511e";
    ctx.fillRect(0, 0, w, 44);
    ctx.fillStyle = "#ffffff";
    ctx.font = 'bold 24px "Meiryo", "メイリオ", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(side === "left" ? "◀ ひだりルート" : "みぎルート ▶", w / 2, 23);

    if (option?.type === "flag") {
      if (img) {
        const areaX = 36;
        const areaY = 62;
        const areaW = w - 72;
        const areaH = h - 84;
        const scale = Math.min(areaW / img.width, areaH / img.height);
        const drawW = img.width * scale;
        const drawH = img.height * scale;
        const drawX = areaX + (areaW - drawW) / 2;
        const drawY = areaY + (areaH - drawH) / 2;

        ctx.save();
        ctx.shadowColor = "rgba(0,0,0,0.22)";
        ctx.shadowBlur = 12;
        ctx.drawImage(img, drawX, drawY, drawW, drawH);
        ctx.restore();

        ctx.strokeStyle = "rgba(0,0,0,0.18)";
        ctx.lineWidth = 3;
        ctx.strokeRect(drawX, drawY, drawW, drawH);
      } else {
        ctx.fillStyle = "#64748b";
        ctx.font = 'bold 34px "Meiryo", "メイリオ", sans-serif';
        ctx.fillText((option.code || "FLAG").toUpperCase(), w / 2, h / 2 + 16);
      }
    } else {
      const text = String(option?.label || "");
      ctx.fillStyle = "#0f172a";
      const fontSize = text.length > 10 ? 36 : text.length > 7 ? 44 : 54;
      ctx.font = `900 ${fontSize}px "Meiryo", "メイリオ", sans-serif`;

      if (text.length > 9) {
        const mid = Math.ceil(text.length / 2);
        ctx.fillText(text.slice(0, mid), w / 2, h / 2 - 8);
        ctx.fillText(text.slice(mid), w / 2, h / 2 + fontSize + 2);
      } else {
        ctx.fillText(text, w / 2, h / 2 + 18);
      }
    }
  }

  // =========================================================================
  // アニメーションループ
  // =========================================================================

  start() {
    if (this.rafId || !this.renderer) return;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this._animate);
  }

  stop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _animate(now) {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this._animate);

    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;

    this._updateWorld(dt, now * 0.001);
    this.renderer.render(this.scene, this.camera);
  }

  _updateWorld(dt, elapsedSec) {
    const speed = this.baseSpeed * this.speedMultiplier;

    const scrollDelta = (this.mode === "resolve_wrong" ? speed * 0.25 : speed) * dt;
    this.trackScroll += scrollDelta;

    for (const tie of this.ties) {
      tie.position.z += scrollDelta;
      if (tie.position.z > 16) {
        tie.position.z -= 42 * 3.0;
      }
    }

    for (const prop of this.sceneryItems) {
      prop.position.z += scrollDelta;
      if (prop.position.z > 18) {
        prop.position.z -= 125;
      }
    }

    for (const wheel of this.cartWheels) {
      wheel.rotation.x -= scrollDelta * 1.1;
    }

    // 地面＆線路バラストも枕木と同じ速度でスクロール
    const repeat = QUALITY_PRESETS[this.quality]?.texRepeat || 32;
    const uvScroll = scrollDelta * (repeat / 260);
    if (this.groundMaps.color) this.groundMaps.color.offset.y -= uvScroll;
    if (this.groundMaps.roughness) this.groundMaps.roughness.offset.y -= uvScroll;
    if (this.groundMaps.normal) this.groundMaps.normal.offset.y -= uvScroll;

    const bedUvScroll = scrollDelta * (55 / 150);
    if (this.bedMaps?.color) this.bedMaps.color.offset.y -= bedUvScroll;
    if (this.bedMaps?.roughness) this.bedMaps.roughness.offset.y -= bedUvScroll;
    if (this.bedMaps?.normal) this.bedMaps.normal.offset.y -= bedUvScroll;

    if (this.mode === "idle") {
      const sway = Math.sin(elapsedSec * 1.4) * 0.3;
      this.cartGroup.position.x = lerp(this.cartGroup.position.x, sway, dt * 3);
      this.cartGroup.position.y = 0.25 + Math.sin(elapsedSec * 14) * 0.025;
      this.cartGroup.rotation.z = -sway * 0.14;

      this.camera.position.x = lerp(this.camera.position.x, sway * 0.6, dt * 2.5);
      this.camera.position.y = lerp(this.camera.position.y, 3.6, dt * 2.5);
      this.camera.position.z = lerp(this.camera.position.z, 7.6, dt * 2.5);
      this.camera.rotation.z = lerp(this.camera.rotation.z, 0, dt * 3);
      this.camera.lookAt(0, 1.5, -14);
    } else if (this.mode === "question") {
      const targetX = this.selectedSide === "left" ? -1.45 : 1.45;
      this.cartGroup.position.x = lerp(this.cartGroup.position.x, targetX, dt * 7.5);
      this.cartGroup.position.y = 0.25 + Math.sin(elapsedSec * 24) * 0.032;

      const targetRoll = (this.selectedSide === "left" ? 0.13 : -0.13) - this.tiltInput * 0.08;
      this.cartGroup.rotation.z = lerp(this.cartGroup.rotation.z, targetRoll, dt * 8);
      this.cartGroup.rotation.y = lerp(
        this.cartGroup.rotation.y,
        this.selectedSide === "left" ? 0.08 : -0.08,
        dt * 7
      );

      if (this.gateGroup) {
        const targetGateZ = lerp(-72, -13.5, this.progress);
        this.gateGroup.position.z = lerp(this.gateGroup.position.z, targetGateZ, dt * 8);
      }

      this.camera.position.x = lerp(this.camera.position.x, targetX * 0.68, dt * 5);
      this.camera.position.y = lerp(this.camera.position.y, 3.85, dt * 4);
      this.camera.position.z = lerp(this.camera.position.z, 7.8, dt * 4);
      this.camera.lookAt(this.cartGroup.position.x * 0.5, 2.0, -18);
      this.camera.rotation.z = lerp(this.camera.rotation.z, -this.tiltInput * 0.06, dt * 6);
    } else if (this.mode === "resolve_correct") {
      this.resolveTimer += dt;
      const t = clamp(this.resolveTimer / this.resolveDuration, 0, 1);
      const dir = this.resolveSide === "left" ? -1 : 1;

      const targetX = dir * 3.8;
      this.cartGroup.position.x = lerp(this.cartGroup.position.x, targetX, dt * 9);
      this.cartGroup.position.y = 0.25 + Math.sin(t * Math.PI) * 0.45;
      this.cartGroup.rotation.z = lerp(this.cartGroup.rotation.z, -dir * 0.12, dt * 8);

      if (this.gateGroup) {
        this.gateGroup.position.z += 52 * dt;
      }

      this.camera.position.x = lerp(this.camera.position.x, targetX * 0.72, dt * 6);
      this.camera.position.z = lerp(this.camera.position.z, 6.4, dt * 5);
      this.camera.lookAt(targetX * 0.8, 2.1, -20);

      this._updateConfetti(dt);

      if (t >= 1 && this.resolveCallback) {
        const cb = this.resolveCallback;
        this.resolveCallback = null;
        cb();
      }
    } else if (this.mode === "resolve_wrong") {
      this.resolveTimer += dt;
      const t = clamp(this.resolveTimer / this.resolveDuration, 0, 1);
      const dir = this.resolveSide === "left" ? -1 : 1;

      this.cartGroup.position.x = lerp(this.cartGroup.position.x, dir * 4.4, dt * 7);
      this.cartGroup.position.z -= 12 * dt;
      this.cartGroup.position.y = 0.25 - Math.pow(t, 2) * 18;
      this.cartGroup.rotation.x -= 4.2 * dt;
      this.cartGroup.rotation.z += dir * 3.5 * dt;

      if (this.gateGroup) {
        this.gateGroup.position.z += 14 * dt;
      }

      const shake = this.shakeIntensity * (1 - easeOutCubic(t));
      const sx = (Math.random() - 0.5) * shake;
      const sy = (Math.random() - 0.5) * shake;
      this.camera.position.x = dir * 2.2 + sx;
      this.camera.position.y = 4.2 + sy;
      this.camera.lookAt(
        this.cartGroup.position.x,
        Math.max(-6, this.cartGroup.position.y),
        this.cartGroup.position.z - 6
      );

      if (t >= 1 && this.resolveCallback) {
        const cb = this.resolveCallback;
        this.resolveCallback = null;
        cb();
      }
    }
  }

  _updateConfetti(dt) {
    if (!this.particleGroup || !this.particleGroup.visible) return;
    for (const p of this.particles) {
      p.vy -= 14 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += p.vrx * dt;
      p.mesh.rotation.y += p.vry * dt;
    }
  }

  _handleResize() {
    if (!this.renderer || !this.camera || !this.canvas) return;
    const width = this.canvas.clientWidth || window.innerWidth;
    const height = this.canvas.clientHeight || window.innerHeight;
    if (!width || !height) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  dispose() {
    this.disposed = true;
    this.stop();
    window.removeEventListener("resize", this._handleResize);
    if (this.leftBoardTexture) this.leftBoardTexture.dispose();
    if (this.rightBoardTexture) this.rightBoardTexture.dispose();
    if (this.envRenderTarget) this.envRenderTarget.dispose();
    if (this.skyTexture) this.skyTexture.dispose();

    for (const geo of this.rockGeometries) geo.dispose();
    for (const geo of this.foliageGeometries) geo.dispose();
    if (this.trunkGeometry) this.trunkGeometry.dispose();
    if (this.shadowBlobGeometry) this.shadowBlobGeometry.dispose();

    const mapGroups = [
      this.groundMaps,
      this.rockMaps,
      this.barkMaps,
      this.foliageMaps,
      this.bedMaps
    ];
    for (const group of mapGroups) {
      if (!group) continue;
      for (const tex of Object.values(group)) {
        if (tex) tex.dispose();
      }
    }
    if (this.renderer) {
      this.renderer.dispose();
    }
  }
}
