/**
 * js/scene3d.js
 * トロッコアドベンチャー：ワールドフラッグ197
 * Three.js 3Dトロッコ空間・コース別テーマ・分岐演出・画質制御・Poly Haven PBR対応版
 */

const QUALITY_PRESETS = {
  high: {
    maxPixelRatio: 2,
    antialias: true,
    shadows: true,
    sceneryCount: 52,
    particleCount: 100,
    fogNear: 24,
    fogFar: 120,
    texRepeat: 28
  },
  medium: {
    maxPixelRatio: 1.5,
    antialias: true,
    shadows: true,
    sceneryCount: 32,
    particleCount: 60,
    fogNear: 20,
    fogFar: 98,
    texRepeat: 20
  },
  low: {
    maxPixelRatio: 1,
    antialias: false,
    shadows: false,
    sceneryCount: 16,
    particleCount: 24,
    fogNear: 16,
    fogFar: 78,
    texRepeat: 14
  }
};

const POLY_HAVEN_DEFAULTS = {
  hdriId: "kloppenheim_06_puresky",
  hdriResolution: "1k",
  groundTextureId: "forrest_ground_01",
  groundResolution: "1k"
};

const COURSE_THEMES = {
  mix: {
    sky: 0x5ba8e6,
    fog: 0x9ad0f5,
    ground: 0x4b7f3b,
    propPrimary: 0x2f5d2c,
    propAccent: 0x6d4c3d,
    railGlow: 0xffca28,
    ambientIntensity: 0.45,
    hemiSky: 0x9cd4ff,
    hemiGround: 0x4b5320,
    hemiIntensity: 0.65,
    sunColor: 0xfff4d6,
    sunIntensity: 1.55,
    envIntensity: 0.55
  },
  asia: {
    sky: 0xe68a3e,
    fog: 0xf4b97a,
    ground: 0x6b8e3d,
    propPrimary: 0x9e3b24,
    propAccent: 0xc99b3b,
    railGlow: 0xff8a3d,
    ambientIntensity: 0.45,
    hemiSky: 0xffc482,
    hemiGround: 0x5d4b26,
    hemiIntensity: 0.65,
    sunColor: 0xffd89b,
    sunIntensity: 1.65,
    envIntensity: 0.6
  },
  europe: {
    sky: 0x5c72a8,
    fog: 0x9fb0cf,
    ground: 0x4d7339,
    propPrimary: 0x3f5361,
    propAccent: 0xcfd8dc,
    railGlow: 0x64b5f6,
    ambientIntensity: 0.42,
    hemiSky: 0xa6b9de,
    hemiGround: 0x3e4c36,
    hemiIntensity: 0.65,
    sunColor: 0xfffaf0,
    sunIntensity: 1.45,
    envIntensity: 0.6
  },
  africa: {
    sky: 0xd97742,
    fog: 0xebb186,
    ground: 0xc4934f,
    propPrimary: 0x7a563b,
    propAccent: 0x5c7838,
    railGlow: 0xffb300,
    ambientIntensity: 0.48,
    hemiSky: 0xffcb99,
    hemiGround: 0x7a5429,
    hemiIntensity: 0.65,
    sunColor: 0xffe2a8,
    sunIntensity: 1.8,
    envIntensity: 0.65
  },
  north_america: {
    sky: 0x479cd4,
    fog: 0x8cc9f0,
    ground: 0x567d38,
    propPrimary: 0x8f3422,
    propAccent: 0x5c4033,
    railGlow: 0x4fc3f7,
    ambientIntensity: 0.45,
    hemiSky: 0x99d6ff,
    hemiGround: 0x47542c,
    hemiIntensity: 0.65,
    sunColor: 0xfffbe6,
    sunIntensity: 1.6,
    envIntensity: 0.55
  },
  south_america: {
    sky: 0x3b9ab8,
    fog: 0x7ecad9,
    ground: 0x2e6b34,
    propPrimary: 0x1f4f28,
    propAccent: 0xd49b27,
    railGlow: 0x66bb6a,
    ambientIntensity: 0.46,
    hemiSky: 0x8ae0ed,
    hemiGround: 0x294726,
    hemiIntensity: 0.65,
    sunColor: 0xfff7cc,
    sunIntensity: 1.6,
    envIntensity: 0.55
  },
  oceania: {
    sky: 0x2c8ec7,
    fog: 0x7ec5eb,
    ground: 0xd4b67b,
    propPrimary: 0x2d6e5e,
    propAccent: 0x75563e,
    railGlow: 0x4dd0e1,
    ambientIntensity: 0.48,
    hemiSky: 0x99dcff,
    hemiGround: 0x7d6842,
    hemiIntensity: 0.68,
    sunColor: 0xffffff,
    sunIntensity: 1.75,
    envIntensity: 0.65
  },
  revenge: {
    sky: 0x25174e,
    fog: 0x432c7a,
    ground: 0x2c3540,
    propPrimary: 0x5e438c,
    propAccent: 0xd94848,
    railGlow: 0xff5252,
    ambientIntensity: 0.38,
    hemiSky: 0x7c65b8,
    hemiGround: 0x232833,
    hemiIntensity: 0.55,
    sunColor: 0xd8ccf5,
    sunIntensity: 1.25,
    envIntensity: 0.45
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

export class TroccoScene3D {
  constructor(canvas, { quality = "medium", THREE = null, polyHaven = null } = {}) {
    this.canvas = canvas;
    this.THREE = THREE || (typeof window !== "undefined" ? window.THREE : null);
    this.polyHavenConfig = { ...POLY_HAVEN_DEFAULTS, ...(polyHaven || {}) };
    this.quality = QUALITY_PRESETS[quality] ? quality : "medium";
    this.themeKey = "mix";

    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.sunLight = null;
    this.ambientLight = null;
    this.hemiLight = null;

    this.cartGroup = null;
    this.cartWheels = [];
    this.trackGroup = null;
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
      this._loadPolyHavenAssets();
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
    this.camera = new THREE.PerspectiveCamera(60, width / height, 0.2, 180);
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
      this.renderer.toneMappingExposure = 1.05;
    }
    if (THREE.SRGBColorSpace) {
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    }

    this.ambientLight = new THREE.AmbientLight(0xffffff, theme.ambientIntensity);
    this.scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight(theme.hemiSky, theme.hemiGround, theme.hemiIntensity);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(theme.sunColor, theme.sunIntensity);
    this.sunLight.position.set(18, 30, 14);
    if (preset.shadows) {
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(1024, 1024);
      this.sunLight.shadow.camera.near = 2;
      this.sunLight.shadow.camera.far = 90;
      const d = 28;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.bias = -0.0005;
    }
    this.scene.add(this.sunLight);

    this._buildGround();
    this._buildTrack();
    this._buildCart();
    this._buildBranchGates();
    this._rebuildScenery();
    this._buildConfettiPool();

    window.addEventListener("resize", this._handleResize);
  }

  // =========================================================================
  // Poly Haven テクスチャ / 環境マップ読み込み
  // =========================================================================

  async _loadPolyHavenAssets() {
    if (!this.THREE || this.disposed) return;
    await Promise.allSettled([
      this._loadPolyHavenGroundTexture(),
      this._loadPolyHavenEnvironment()
    ]);
  }

  async _fetchPolyHavenFiles(assetId) {
    if (!assetId) return null;
    const res = await fetch(`https://api.polyhaven.com/files/${encodeURIComponent(assetId)}`);
    if (!res.ok) {
      throw new Error(`Poly Haven API error (${res.status}) for ${assetId}`);
    }
    return res.json();
  }

  _configureRepeatTexture(tex, isColor = false) {
    const THREE = this.THREE;
    const repeat = QUALITY_PRESETS[this.quality]?.texRepeat || 20;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    if (isColor && THREE.SRGBColorSpace) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    tex.needsUpdate = true;
    return tex;
  }

  _loadTexturePromise(url, isColor = false) {
    return new Promise((resolve, reject) => {
      if (!url || !this.THREE) {
        reject(new Error("Invalid texture URL"));
        return;
      }
      const loader = new this.THREE.TextureLoader();
      loader.setCrossOrigin("anonymous");
      loader.load(
        url,
        (tex) => resolve(this._configureRepeatTexture(tex, isColor)),
        undefined,
        (err) => reject(err)
      );
    });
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

    if (!RGBELoader) return;

    try {
      const files = await this._fetchPolyHavenFiles(hdriId);
      const resKey = files?.hdri?.[hdriResolution] ? hdriResolution : "1k";
      const hdrUrl = files?.hdri?.[resKey]?.hdr;
      if (!hdrUrl) return;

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
      this.scene.environmentIntensity =
        COURSE_THEMES[this.themeKey]?.envIntensity ?? 0.55;

      hdrTexture.dispose();
      pmremGenerator.dispose();
    } catch (err) {
      console.warn("Poly Haven 環境マップの読み込みをスキップしました:", err);
    }
  }

  // =========================================================================
  // 3Dジオメトリ構築
  // =========================================================================

  _buildGround() {
    const THREE = this.THREE;
    const theme = COURSE_THEMES[this.themeKey];

    const groundGeo = new THREE.PlaneGeometry(260, 280);
    this.groundMat = new THREE.MeshStandardMaterial({
      color: theme.ground,
      roughness: 0.88,
      metalness: 0.04
    });
    this.groundMesh = new THREE.Mesh(groundGeo, this.groundMat);
    this.groundMesh.rotation.x = -Math.PI / 2;
    this.groundMesh.position.set(0, -0.05, -80);
    this.groundMesh.receiveShadow = true;
    this.scene.add(this.groundMesh);
  }

  _buildTrack() {
    const THREE = this.THREE;
    this.trackGroup = new THREE.Group();
    this.scene.add(this.trackGroup);

    const bedGeo = new THREE.BoxGeometry(4.4, 0.18, 160);
    const bedMat = new THREE.MeshStandardMaterial({ color: 0x5c4f46, roughness: 0.94, metalness: 0.02 });
    const bed = new THREE.Mesh(bedGeo, bedMat);
    bed.position.set(0, 0.02, -60);
    bed.receiveShadow = true;
    this.trackGroup.add(bed);

    const railMat = new THREE.MeshStandardMaterial({
      color: 0xd5dde3,
      metalness: 0.82,
      roughness: 0.22
    });
    const railGeo = new THREE.BoxGeometry(0.12, 0.16, 160);
    const basePlateGeo = new THREE.BoxGeometry(0.24, 0.05, 160);

    for (const x of [-1.05, 1.05]) {
      const plate = new THREE.Mesh(basePlateGeo, railMat);
      plate.position.set(x, 0.12, -60);
      const rail = new THREE.Mesh(railGeo, railMat);
      rail.position.set(x, 0.21, -60);
      rail.castShadow = true;
      this.trackGroup.add(plate, rail);
    }

    const tieGeo = new THREE.BoxGeometry(3.2, 0.13, 0.38);
    const tieMat = new THREE.MeshStandardMaterial({ color: 0x473026, roughness: 0.88, metalness: 0.05 });
    this.ties = [];
    for (let i = 0; i < 44; i++) {
      const tie = new THREE.Mesh(tieGeo, tieMat);
      tie.position.set(0, 0.1, 14 - i * 3.0);
      tie.receiveShadow = true;
      this.trackGroup.add(tie);
      this.ties.push(tie);
    }
  }

  _buildCart() {
    const THREE = this.THREE;
    this.cartGroup = new THREE.Group();
    this.cartGroup.position.set(0, 0.25, 1.5);
    this.scene.add(this.cartGroup);

    const hullMat = new THREE.MeshStandardMaterial({
      color: 0xb83818,
      roughness: 0.42,
      metalness: 0.28
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x3a4652,
      roughness: 0.35,
      metalness: 0.78
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd9a426,
      roughness: 0.28,
      metalness: 0.85
    });
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x5c3d28,
      roughness: 0.82,
      metalness: 0.05
    });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.22, 2.76), steelMat);
    chassis.position.set(0, 0.36, 0);
    chassis.castShadow = true;
    this.cartGroup.add(chassis);

    const sideGeo = new THREE.BoxGeometry(0.14, 0.76, 2.66);
    for (const sx of [-0.94, 0.94]) {
      const sidePanel = new THREE.Mesh(sideGeo, hullMat);
      sidePanel.position.set(sx, 0.84, 0);
      sidePanel.castShadow = true;
      this.cartGroup.add(sidePanel);

      for (const rz of [-0.95, 0, 0.95]) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.82, 0.12), steelMat);
        rib.position.set(sx + (sx < 0 ? -0.02 : 0.02), 0.84, rz);
        this.cartGroup.add(rib);
      }
    }

    const endGeo = new THREE.BoxGeometry(2.02, 0.76, 0.14);
    for (const ez of [-1.26, 1.26]) {
      const endPanel = new THREE.Mesh(endGeo, hullMat);
      endPanel.position.set(0, 0.84, ez);
      endPanel.castShadow = true;
      this.cartGroup.add(endPanel);
    }

    const floor = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.14, 2.38), woodMat);
    floor.position.set(0, 0.52, 0);
    this.cartGroup.add(floor);

    const rim = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.12, 2.86), brassMat);
    rim.position.set(0, 1.24, 0);
    this.cartGroup.add(rim);

    const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.2, 0.22), steelMat);
    bumper.position.set(0, 0.45, -1.44);
    this.cartGroup.add(bumper);

    const lampHousingMat = new THREE.MeshStandardMaterial({ color: 0x263238, metalness: 0.7, roughness: 0.3 });
    const lampLensMat = new THREE.MeshStandardMaterial({
      color: 0xfff8c4,
      emissive: 0xffd54f,
      emissiveIntensity: 0.9,
      roughness: 0.15
    });
    for (const lx of [-0.62, 0.62]) {
      const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.18, 16), lampHousingMat);
      housing.rotation.x = Math.PI / 2;
      housing.position.set(lx, 0.88, -1.38);

      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 16), lampLensMat);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(lx, 0.88, -1.48);

      this.cartGroup.add(housing, lens);
    }

    const axleGeo = new THREE.CylinderGeometry(0.08, 0.08, 2.18, 12);
    for (const az of [-0.82, 0.82]) {
      const axle = new THREE.Mesh(axleGeo, steelMat);
      axle.rotation.z = Math.PI / 2;
      axle.position.set(0, 0.32, az);
      this.cartGroup.add(axle);
    }

    const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.16, 20);
    const flangeGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.05, 20);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x2b343d, metalness: 0.78, roughness: 0.32 });

    this.cartWheels = [];
    const wheelCoords = [
      [-1.02, 0.32, -0.82],
      [1.02, 0.32, -0.82],
      [-1.02, 0.32, 0.82],
      [1.02, 0.32, 0.82]
    ];
    for (const [wx, wy, wz] of wheelCoords) {
      const wheelGroup = new THREE.Group();
      wheelGroup.position.set(wx, wy, wz);

      const tread = new THREE.Mesh(wheelGeo, wheelMat);
      tread.rotation.z = Math.PI / 2;
      tread.castShadow = true;

      const flange = new THREE.Mesh(flangeGeo, wheelMat);
      flange.rotation.z = Math.PI / 2;
      flange.position.x = wx < 0 ? 0.06 : -0.06;

      wheelGroup.add(tread, flange);
      this.cartGroup.add(wheelGroup);
      this.cartWheels.push(wheelGroup);
    }
  }

  _buildBranchGates() {
    const THREE = this.THREE;
    this.gateGroup = new THREE.Group();
    this.gateGroup.position.set(0, 0, -68);
    this.gateGroup.visible = false;
    this.scene.add(this.gateGroup);

    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x543a2b, roughness: 0.82, metalness: 0.08 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0xc5d0d8, metalness: 0.8, roughness: 0.25 });

    for (const dir of [-1, 1]) {
      const branchRail = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.14, 24), railMat);
      branchRail.position.set(dir * 3.4, 0.14, -2);
      branchRail.rotation.y = dir * -0.18;
      this.gateGroup.add(branchRail);
    }

    const createGateSide = (side) => {
      const dir = side === "left" ? -1 : 1;
      const offsetX = dir * 4.35;
      const sideGroup = new THREE.Group();
      sideGroup.position.set(offsetX, 0, 0);

      const pillarGeo = new THREE.BoxGeometry(0.46, 6.4, 0.46);
      const pL = new THREE.Mesh(pillarGeo, pillarMat);
      pL.position.set(-2.6, 3.2, 0);
      pL.castShadow = true;
      const pR = new THREE.Mesh(pillarGeo, pillarMat);
      pR.position.set(2.6, 3.2, 0);
      pR.castShadow = true;

      const topBeam = new THREE.Mesh(new THREE.BoxGeometry(5.85, 0.34, 0.52), pillarMat);
      topBeam.position.set(0, 6.32, 0);
      sideGroup.add(pL, pR, topBeam);

      const frameMat = new THREE.MeshStandardMaterial({
        color: side === "left" ? 0x1e88e5 : 0xe65100,
        emissive: 0x000000,
        roughness: 0.38,
        metalness: 0.25
      });
      const frame = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.7, 0.26), frameMat);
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

    const trunkMat = new THREE.MeshStandardMaterial({ color: theme.propAccent, roughness: 0.88, metalness: 0.04 });
    const leafMat = new THREE.MeshStandardMaterial({ color: theme.propPrimary, roughness: 0.8, metalness: 0.04 });
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x6b7b85, roughness: 0.9, metalness: 0.06 });

    for (let i = 0; i < preset.sceneryCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const distX = 8.0 + Math.random() * 28;
      const posZ = 14 - Math.random() * 135;

      const prop = new THREE.Group();
      const kind = i % 4;

      if (kind === 0) {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 2.2, 8), trunkMat);
        trunk.position.y = 1.1;
        trunk.castShadow = true;

        const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.85, 2.8, 10), leafMat);
        c1.position.y = 2.9;
        c1.castShadow = true;

        const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.35, 2.4, 10), leafMat);
        c2.position.y = 4.3;
        c2.castShadow = true;

        prop.add(trunk, c1, c2);
      } else if (kind === 1) {
        const scale = 1.2 + Math.random() * 2.0;
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(scale, 1), rockMat);
        rock.scale.set(1.25, 0.75, 1.05);
        rock.position.y = scale * 0.55;
        rock.rotation.set(Math.random() * 0.4, Math.random() * Math.PI, Math.random() * 0.4);
        rock.castShadow = true;
        rock.receiveShadow = true;
        prop.add(rock);
      } else if (kind === 2) {
        const radius = 5.5 + Math.random() * 7.5;
        const height = 6.0 + Math.random() * 9.0;
        const hill = new THREE.Mesh(new THREE.ConeGeometry(radius, height, 12), rockMat);
        hill.position.y = height * 0.48;
        hill.rotation.y = Math.random() * Math.PI;
        prop.add(hill);
      } else {
        const baseScale = 0.95 + Math.random() * 0.7;
        const b1 = new THREE.Mesh(new THREE.IcosahedronGeometry(baseScale, 1), leafMat);
        b1.position.set(0, baseScale * 0.75, 0);
        const b2 = new THREE.Mesh(new THREE.IcosahedronGeometry(baseScale * 0.72, 1), leafMat);
        b2.position.set(baseScale * 0.75, baseScale * 0.55, 0.25);
        prop.add(b1, b2);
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
    this.scene.background.setHex(theme.sky);
    this.scene.fog = new this.THREE.Fog(theme.fog, preset.fogNear, preset.fogFar);

    if (this.groundMat) {
      if (this.groundMaps.color) {
        this.groundMat.color.setHex(0xffffff);
      } else {
        this.groundMat.color.setHex(theme.ground);
      }
    }
    if (this.ambientLight) this.ambientLight.intensity = theme.ambientIntensity;
    if (this.hemiLight) {
      this.hemiLight.color.setHex(theme.hemiSky);
      this.hemiLight.groundColor.setHex(theme.hemiGround);
      this.hemiLight.intensity = theme.hemiIntensity;
    }
    if (this.sunLight) {
      this.sunLight.color.setHex(theme.sunColor);
      this.sunLight.intensity = theme.sunIntensity;
    }
    if (this.scene.environment) {
      this.scene.environmentIntensity = theme.envIntensity;
    }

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
        tie.position.z -= 44 * 3.0;
      }
    }

    for (const prop of this.sceneryItems) {
      prop.position.z += scrollDelta;
      if (prop.position.z > 18) {
        prop.position.z -= 135;
      }
    }

    for (const wheel of this.cartWheels) {
      wheel.rotation.x -= scrollDelta * 1.1;
    }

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
    for (const tex of Object.values(this.groundMaps)) {
      if (tex) tex.dispose();
    }
    if (this.renderer) {
      this.renderer.dispose();
    }
  }
}
