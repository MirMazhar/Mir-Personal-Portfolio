import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PALETTE } from './themes';
import {
  createBrushedAluminumRoughness,
  createCinemaMovieTexture,
  createMacBookMobileTexture,
  createMobileUiCardTexture,
  createUltrawideAiTexture,
  createVerticalCodeTexture,
  createWalnutWoodTextures,
  createWovenFabricTextures,
  type MaterialTexturePair,
} from './textures';
import {
  DUST_FRAGMENT_SHADER,
  DUST_VERTEX_SHADER,
  FLOATING_UI_FRAGMENT_SHADER,
  FLOATING_UI_VERTEX_SHADER,
  PRIMARY_SCREEN_FRAGMENT_SHADER,
  PRIMARY_SCREEN_VERTEX_SHADER,
  VERTICAL_CODE_FRAGMENT_SHADER,
  VERTICAL_CODE_VERTEX_SHADER,
} from './shaders';

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function bakePart(
  geo: THREE.BufferGeometry,
  pos: [number, number, number],
  rot: [number, number, number] = [0, 0, 0],
  scale: [number, number, number] = [1, 1, 1]
): THREE.BufferGeometry {
  const nonIndexed = geo.index ? geo.toNonIndexed() : geo.clone();
  if (geo !== nonIndexed) geo.dispose();
  const mat = new THREE.Matrix4().compose(
    new THREE.Vector3(pos[0], pos[1], pos[2]),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2])),
    new THREE.Vector3(scale[0], scale[1], scale[2])
  );
  nonIndexed.applyMatrix4(mat);
  if (!nonIndexed.getAttribute('normal')) nonIndexed.computeVertexNormals();
  nonIndexed.deleteAttribute('uv');
  return nonIndexed;
}

function mergeBaked(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const merged = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  if (!merged) throw new Error('Failed to merge geometry');
  return merged;
}

/**
 * Curved display panel geometry (gently concave toward viewer along X).
 * Scaling Z smoothly morphs curvature from flat MacBook -> Curved Ultrawide -> Flat 4K OLED TV!
 */
function createCurvedDisplayGeometry(
  width: number,
  height: number,
  curveDepth: number,
  segsX = 20
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, height, segsX, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const nx = x / (width * 0.5); // -1..1
    const zCurve = (nx * nx - 1.0) * -curveDepth; // Edges curve gently forward (+Z)
    pos.setZ(i, zCurve);
  }
  geo.computeVertexNormals();
  return geo;
}

function createRealisticHeadGeometry(): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.031, 0.01),
    new THREE.Vector2(0.055, 0.036),
    new THREE.Vector2(0.067, 0.075),
    new THREE.Vector2(0.072, 0.115),
    new THREE.Vector2(0.071, 0.154),
    new THREE.Vector2(0.064, 0.188),
    new THREE.Vector2(0.044, 0.212),
    new THREE.Vector2(0.0, 0.22),
  ];
  const geo = new THREE.LatheGeometry(pts, 26);
  geo.scale(0.94, 1.0, 1.12);
  geo.computeVertexNormals();
  return geo;
}

function createRealisticTorsoGeometry(): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.145, 0.02),
    new THREE.Vector2(0.142, 0.14),
    new THREE.Vector2(0.16, 0.3),
    new THREE.Vector2(0.19, 0.45),
    new THREE.Vector2(0.202, 0.55),
    new THREE.Vector2(0.132, 0.61),
    new THREE.Vector2(0.066, 0.625),
    new THREE.Vector2(0.0, 0.625),
  ];
  const geo = new THREE.LatheGeometry(pts, 26);
  geo.scale(1.12, 1.0, 0.64);
  geo.computeVertexNormals();
  return geo;
}

function createRealisticHandGeometry(side: -1 | 1): THREE.BufferGeometry {
  return mergeBaked([
    bakePart(new RoundedBoxGeometry(0.06, 0.068, 0.021, 2, 0.008), [0, -0.034, 0]),
    bakePart(new RoundedBoxGeometry(0.055, 0.048, 0.017, 2, 0.006), [0, -0.082, 0.011], [0.3, 0, 0]),
    bakePart(
      new THREE.CapsuleGeometry(0.01, 0.03, 4, 8),
      [-side * 0.032, -0.042, 0.015],
      [0.35, 0, -side * 0.45]
    ),
  ]);
}

function createBeanBagGeometry(): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.32, 0.02),
    new THREE.Vector2(0.39, 0.12),
    new THREE.Vector2(0.38, 0.28),
    new THREE.Vector2(0.31, 0.44),
    new THREE.Vector2(0.19, 0.54),
    new THREE.Vector2(0.08, 0.58),
    new THREE.Vector2(0.0, 0.56),
  ];
  const geo = new THREE.LatheGeometry(pts, 28);
  // Subtle organic slouch asymmetry
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const leanZ = y * 0.18;
    const pinch = 1.0 + Math.sin(Math.atan2(z, x) * 3.0) * 0.045;
    pos.setXYZ(i, x * pinch, y, z * pinch + leanZ);
  }
  geo.computeVertexNormals();
  return geo;
}

export class ScrollMorphDioramaScene {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;

  // Root choreographed rig & diorama space
  private readonly rigGroup = new THREE.Group();
  private readonly dioramaGroup = new THREE.Group();

  // Floor plinth & subtle cinema/tech rear wall panel
  private readonly floorPlinthMat: THREE.MeshStandardMaterial;
  private readonly rearWallGroup = new THREE.Group();
  private readonly rearWallMat: THREE.MeshStandardMaterial;

  // 1. Motorized Standing Desk -> Widened Tech Desk -> Media Console
  private readonly tableTopMesh: THREE.Mesh;
  private readonly consoleCabinetMesh: THREE.Mesh;
  private readonly leftLegLower: THREE.Mesh;
  private readonly rightLegLower: THREE.Mesh;
  private readonly leftLegUpper: THREE.Mesh;
  private readonly rightLegUpper: THREE.Mesh;

  // 2. Displays: MacBook Pro -> Curved Ultrawide + Vertical Monitor -> 4K OLED TV + Soundbar
  private readonly deckMorphMesh: THREE.Mesh; // MacBook base -> wireless keyboard -> soundbar!
  private readonly primaryDisplayGroup = new THREE.Group();
  private readonly primaryScreenMat: THREE.ShaderMaterial;
  private readonly monitorLightBarGroup = new THREE.Group();
  private readonly verticalMonitorGroup = new THREE.Group();
  private readonly verticalScreenMat: THREE.ShaderMaterial;

  // 3. Phone Dock -> Tempered-Glass PC Tower -> Slouchy Bean Bag
  private readonly phoneDockGroup = new THREE.Group();
  private readonly pcTowerGroup = new THREE.Group();
  private readonly pcLedMat: THREE.MeshStandardMaterial;
  private readonly pcFans: THREE.Mesh[] = [];
  private readonly beanBagGroup = new THREE.Group();

  // 4. Flat Tablet -> Coffee Table + Popcorn Bowl + Drink + Ambient Floor Lamp
  private readonly tabletGroup = new THREE.Group();
  private readonly coffeeTableGroup = new THREE.Group();
  private readonly floorLampGroup = new THREE.Group();
  private readonly floorLampShadeMat: THREE.MeshStandardMaterial;

  // 5. Floating Visual Cues: 4 Mobile App UI Cards -> 3D Neural Network Graph -> Cinema
  private readonly mobileCardsGroup = new THREE.Group();
  private readonly mobileCardMeshes: THREE.Mesh[] = [];
  private readonly mobileCardMat: THREE.ShaderMaterial;
  private readonly neuralGroup = new THREE.Group();
  private readonly neuralNodesInstanced: THREE.InstancedMesh;
  private readonly neuralNodePositions: THREE.Vector3[] = [];
  private readonly neuralLineMat: THREE.LineBasicMaterial;
  private readonly neuralNodeMat: THREE.MeshStandardMaterial;

  // 6. Seating: Ergonomic Mesh Chair -> Plush Textured Fabric Couch + Throw Pillows
  private readonly officeChairGroup = new THREE.Group();
  private readonly couchGroup = new THREE.Group();

  // 7. Articulated Realistic Developer Avatar (Standing -> Seated -> Relaxed Couch Lounge)
  private readonly avatarRoot = new THREE.Group();
  private readonly torsoGroup = new THREE.Group();
  private readonly headGroup = new THREE.Group();
  private readonly leftShoulder = new THREE.Group();
  private readonly leftElbow = new THREE.Group();
  private readonly rightShoulder = new THREE.Group();
  private readonly rightElbow = new THREE.Group();
  private readonly leftHip = new THREE.Group();
  private readonly leftKnee = new THREE.Group();
  private readonly rightHip = new THREE.Group();
  private readonly rightKnee = new THREE.Group();

  // 8. Dynamic 3-Stage Studio -> Late-Night Tech -> Cozy Cinema Lights
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly keyLight: THREE.DirectionalLight;
  private readonly screenBounceLight: THREE.PointLight;
  private readonly overheadBarLight: THREE.PointLight;
  private readonly pcGlowLight: THREE.PointLight;
  private readonly floorLampLight: THREE.PointLight;

  // Ambient Motes
  private readonly dustMat: THREE.ShaderMaterial;

  // Procedural Textures & Studio Env for clean disposal
  private readonly walnutTex: MaterialTexturePair;
  private readonly couchFabricTex: MaterialTexturePair;
  private readonly beanFabricTex: MaterialTexturePair;
  private readonly aluminumRoughTex: THREE.CanvasTexture;
  private readonly macbookTex: THREE.CanvasTexture;
  private readonly mobileCardTex: THREE.CanvasTexture;
  private readonly ultrawideTex: THREE.CanvasTexture;
  private readonly verticalCodeTex: THREE.CanvasTexture;
  private readonly movieTex: THREE.CanvasTexture;
  private readonly envRT: THREE.WebGLRenderTarget;

  // Responsive breakpoint cache (updated strictly in resize)
  private isDesktop = true;
  private isMobile = false;
  private currentDpr = 1;
  private slowFrameCount = 0;
  private dprSteppedDown = false;

  // Scroll & gentle interactive orbit state
  private targetScroll = 0;
  private smoothScroll = 0;
  private pointerX = 0;
  private pointerY = 0;
  private smoothPointerX = 0;
  private smoothPointerY = 0;
  private isDragging = false;
  private dragRotY = 0;
  private dragRotX = 0;
  private dragVelY = 0;
  private dragVelX = 0;
  private pulseEnergy = 0;

  // Pre-allocated scratch objects (ZERO per-frame allocations!)
  private readonly scratchDummy = new THREE.Object3D();
  private readonly scratchVecA = new THREE.Vector3();
  private readonly scratchColorA = new THREE.Color();
  private readonly scratchColorB = new THREE.Color();

  // Cached stage weights & projected 2D callout anchors (zero per-frame allocations)
  private curW1 = 1;
  private curW2 = 0;
  private curW3 = 0;
  private cachedViewportW = 1440;
  private cachedViewportH = 900;
  private readonly calloutState = {
    w1: 1,
    w2: 0,
    w3: 0,
    rigSide: 1,
    avatar: { x: 0, y: 0 },
  };
  private readonly cFloorDay = new THREE.Color('#eaecef');
  private readonly cFloorNight = new THREE.Color('#131928');
  private readonly cFloorCinema = new THREE.Color('#1a1514');
  private readonly cHemiSkyDay = new THREE.Color('#ffffff');
  private readonly cHemiSkyNight = new THREE.Color('#4d68a8');
  private readonly cHemiSkyCinema = new THREE.Color('#473530');
  private readonly cScreenDay = new THREE.Color('#d8ebff');
  private readonly cScreenNight = new THREE.Color('#38bdf8');
  private readonly cScreenCinemaA = new THREE.Color('#fca311');
  private readonly cScreenCinemaB = new THREE.Color('#ff7b47');

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;

    // 1. Renderer setup (capped DPR <= 1.5 + soft realistic shadows)
    this.currentDpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(this.currentDpr);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    // 2. Scene & Camera (Architectural 3/4 Diorama View)
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(35, 1, 0.1, 60);
    this.camera.position.set(0, 1.42, 6.45);
    this.camera.lookAt(0, -0.05, 0);

    // 3. Procedural PMREM Studio Environment Map
    this.envRT = this.buildStudioEnvironment();
    this.scene.environment = this.envRT.texture;

    // 4. Dynamic 3-Stage Lighting System
    this.hemiLight = new THREE.HemisphereLight('#ffffff', '#cfd6e2', 1.1);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#ffffff', 2.05);
    this.keyLight.position.set(3.8, 6.5, 4.8);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 1.0;
    this.keyLight.shadow.camera.far = 16.0;
    this.keyLight.shadow.camera.left = -2.6;
    this.keyLight.shadow.camera.right = 2.6;
    this.keyLight.shadow.camera.top = 2.6;
    this.keyLight.shadow.camera.bottom = -2.6;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    // 5. Generate All Procedural PBR & Animated Display Textures
    this.walnutTex = createWalnutWoodTextures();
    this.couchFabricTex = createWovenFabricTextures('#2a3548');
    this.beanFabricTex = createWovenFabricTextures('#3a3e4a');
    this.aluminumRoughTex = createBrushedAluminumRoughness();
    this.macbookTex = createMacBookMobileTexture();
    this.mobileCardTex = createMobileUiCardTexture();
    this.ultrawideTex = createUltrawideAiTexture();
    this.verticalCodeTex = createVerticalCodeTexture();
    this.movieTex = createCinemaMovieTexture();

    // 6. Scene Root Hierarchy
    this.scene.add(this.rigGroup);
    this.rigGroup.add(this.dioramaGroup);

    // Dynamic Local Bounce Lights attached to diorama space
    this.screenBounceLight = new THREE.PointLight('#d8ebff', 1.5, 5.2, 1.6);
    this.screenBounceLight.position.set(0.0, 0.25, 0.12);
    this.dioramaGroup.add(this.screenBounceLight);

    this.overheadBarLight = new THREE.PointLight('#ffd299', 0.0, 3.6, 1.7);
    this.overheadBarLight.position.set(0.08, 0.62, -0.18);
    this.dioramaGroup.add(this.overheadBarLight);

    this.pcGlowLight = new THREE.PointLight('#38bdf8', 0.0, 3.0, 1.8);
    this.pcGlowLight.position.set(0.85, 0.05, 0.08);
    this.dioramaGroup.add(this.pcGlowLight);

    this.floorLampLight = new THREE.PointLight(PALETTE.amberGold, 0.0, 5.5, 1.5);
    this.floorLampLight.position.set(-1.18, 0.34, 0.56);
    this.dioramaGroup.add(this.floorLampLight);

    // Shared Realistic PBR Materials
    const walnutMat = new THREE.MeshStandardMaterial({
      map: this.walnutTex.map,
      roughnessMap: this.walnutTex.roughnessMap,
      roughness: 0.72,
      metalness: 0.04,
      envMapIntensity: 0.85,
    });

    const spaceGrayMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#6b7280'),
      roughnessMap: this.aluminumRoughTex,
      roughness: 0.3,
      metalness: 0.84,
      envMapIntensity: 1.35,
    });

    const brushedSilverMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#cfd5de'),
      roughnessMap: this.aluminumRoughTex,
      roughness: 0.26,
      metalness: 0.86,
      envMapIntensity: 1.4,
    });

    const matteBlackMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#13161e'),
      roughness: 0.48,
      metalness: 0.65,
      envMapIntensity: 1.0,
    });

    const couchFabricMat = new THREE.MeshStandardMaterial({
      map: this.couchFabricTex.map,
      roughnessMap: this.couchFabricTex.roughnessMap,
      roughness: 0.9,
      metalness: 0.02,
    });

    const beanFabricMat = new THREE.MeshStandardMaterial({
      map: this.beanFabricTex.map,
      roughnessMap: this.beanFabricTex.roughnessMap,
      roughness: 0.92,
      metalness: 0.02,
    });

    const pillowAmberMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#e09319'),
      roughnessMap: this.couchFabricTex.roughnessMap,
      roughness: 0.88,
      metalness: 0.02,
    });

    const pillowCreamMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#e5e3de'),
      roughnessMap: this.couchFabricTex.roughnessMap,
      roughness: 0.88,
      metalness: 0.02,
    });

    // STRICTLY ONE MeshPhysicalMaterial in the entire scene: Tempered Glass PC Tower Side Panel!
    const temperedGlassMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#182438'),
      roughness: 0.07,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      reflectivity: 1.0,
      envMapIntensity: 1.85,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    });

    // =========================================================================
    // A. FLOOR PLINTH & SUBTLE ARCHITECTURAL REAR WALL (For OLED TV & Mood Glow)
    // =========================================================================
    this.floorPlinthMat = new THREE.MeshStandardMaterial({
      color: this.cFloorDay.clone(),
      roughness: 0.78,
      metalness: 0.05,
    });
    const floorPlinth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.68, 1.72, 0.05, 64),
      this.floorPlinthMat
    );
    floorPlinth.position.set(0, -1.065, 0.08);
    floorPlinth.receiveShadow = true;
    this.dioramaGroup.add(floorPlinth);

    // Subtle matte architectural backing wall panel (emerges smoothly in Stage 2 & 3 for wall-mounted TV!)
    this.rearWallMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#141926'),
      roughness: 0.84,
      metalness: 0.05,
      transparent: true,
      opacity: 0.0,
    });
    const rearWallMesh = new THREE.Mesh(
      new RoundedBoxGeometry(3.2, 2.25, 0.06, 3, 0.02),
      this.rearWallMat
    );
    rearWallMesh.position.set(0, 0.08, -0.82);
    rearWallMesh.receiveShadow = true;
    this.rearWallGroup.add(rearWallMesh);
    this.dioramaGroup.add(this.rearWallGroup);

    // =========================================================================
    // B. MOTORIZED WALNUT STANDING DESK -> WIDENED TECH DESK -> MEDIA CONSOLE
    // =========================================================================
    this.tableTopMesh = new THREE.Mesh(
      new RoundedBoxGeometry(2.2, 0.058, 1.02, 3, 0.018),
      walnutMat
    );
    this.tableTopMesh.castShadow = true;
    this.tableTopMesh.receiveShadow = true;
    this.dioramaGroup.add(this.tableTopMesh);

    // Minimalist media console slatted cabinet emerging cleanly under top in Stage 3
    this.consoleCabinetMesh = new THREE.Mesh(
      new RoundedBoxGeometry(2.45, 0.24, 0.42, 3, 0.016),
      matteBlackMat
    );
    this.consoleCabinetMesh.castShadow = true;
    this.consoleCabinetMesh.receiveShadow = true;
    this.dioramaGroup.add(this.consoleCabinetMesh);

    // Telescoping Matte-Black Motorized Desk Legs (Lower Outer + Upper Inner Columns)
    const lowerLegGeo = mergeBaked([
      bakePart(new THREE.BoxGeometry(0.068, 0.56, 0.068), [0, 0.28, 0]),
      bakePart(new RoundedBoxGeometry(0.085, 0.032, 0.72, 2, 0.01), [0, 0.016, 0]),
    ]);
    const upperLegGeo = new THREE.BoxGeometry(0.052, 0.58, 0.052);

    this.leftLegLower = new THREE.Mesh(lowerLegGeo, matteBlackMat);
    this.rightLegLower = new THREE.Mesh(lowerLegGeo, matteBlackMat);
    this.leftLegUpper = new THREE.Mesh(upperLegGeo, matteBlackMat);
    this.rightLegUpper = new THREE.Mesh(upperLegGeo, matteBlackMat);
    for (const m of [this.leftLegLower, this.rightLegLower, this.leftLegUpper, this.rightLegUpper]) {
      m.castShadow = true;
      m.receiveShadow = true;
      this.dioramaGroup.add(m);
    }

    // =========================================================================
    // C. DISPLAYS: MACBOOK PRO -> CURVED ULTRAWIDE + VERTICAL -> 4K OLED TV + SOUNDBAR
    // =========================================================================
    // Morphing Deck: MacBook Base (Stage 1) -> Wireless Keyboard (Stage 2) -> Soundbar (Stage 3)!
    this.deckMorphMesh = new THREE.Mesh(
      new RoundedBoxGeometry(1.0, 0.04, 1.0, 3, 0.012),
      spaceGrayMat
    );
    this.deckMorphMesh.castShadow = true;
    this.deckMorphMesh.receiveShadow = true;
    this.dioramaGroup.add(this.deckMorphMesh);

    // Primary Curved Display (MacBook Screen -> Curved Ultrawide -> Wall-Mounted 4K OLED TV)
    const primaryBezelGeo = createCurvedDisplayGeometry(1.06, 0.62, 0.09, 20);
    const primaryBezelMesh = new THREE.Mesh(primaryBezelGeo, matteBlackMat);
    primaryBezelMesh.position.set(0, 0, -0.014);
    primaryBezelMesh.castShadow = true;
    this.primaryDisplayGroup.add(primaryBezelMesh);

    // Extruded back housing shell for realistic thickness
    const primaryBackMesh = new THREE.Mesh(
      new RoundedBoxGeometry(1.04, 0.6, 0.024, 2, 0.01),
      spaceGrayMat
    );
    primaryBackMesh.position.set(0, 0, -0.026);
    primaryBackMesh.castShadow = true;
    this.primaryDisplayGroup.add(primaryBackMesh);

    this.primaryScreenMat = new THREE.ShaderMaterial({
      vertexShader: PRIMARY_SCREEN_VERTEX_SHADER,
      fragmentShader: PRIMARY_SCREEN_FRAGMENT_SHADER,
      uniforms: {
        uTexMobile: { value: this.macbookTex },
        uTexWebAi: { value: this.ultrawideTex },
        uTexMovie: { value: this.movieTex },
        uW1: { value: 1.0 },
        uW2: { value: 0.0 },
        uW3: { value: 0.0 },
        uTime: { value: 0.0 },
        uFlicker: { value: 0.0 },
      },
    });
    const primaryScreenMesh = new THREE.Mesh(
      createCurvedDisplayGeometry(1.0, 0.56, 0.09, 20),
      this.primaryScreenMat
    );
    primaryScreenMesh.position.set(0, 0, 0.002);
    this.primaryDisplayGroup.add(primaryScreenMesh);

    // Warm Overhead Monitor Light Bar mounted along top of ultrawide in Stage 2
    const lightBarBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 0.52, 16),
      matteBlackMat
    );
    lightBarBody.rotation.z = Math.PI * 0.5;
    this.monitorLightBarGroup.add(lightBarBody);

    const lightBarStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.008, 0.014),
      new THREE.MeshBasicMaterial({ color: '#ffdfad' })
    );
    lightBarStrip.position.set(0, -0.014, 0.008);
    this.monitorLightBarGroup.add(lightBarStrip);
    this.monitorLightBarGroup.position.set(0, 0.335, 0.05);
    this.primaryDisplayGroup.add(this.monitorLightBarGroup);

    this.dioramaGroup.add(this.primaryDisplayGroup);

    // Secondary Vertical Code Monitor (Splits smoothly from MacBook at t12, fuses into TV at t23!)
    const vertFrame = new THREE.Mesh(
      new RoundedBoxGeometry(0.48, 0.84, 0.032, 2, 0.012),
      matteBlackMat
    );
    vertFrame.castShadow = true;
    this.verticalMonitorGroup.add(vertFrame);

    this.verticalScreenMat = new THREE.ShaderMaterial({
      vertexShader: VERTICAL_CODE_VERTEX_SHADER,
      fragmentShader: VERTICAL_CODE_FRAGMENT_SHADER,
      uniforms: {
        uMap: { value: this.verticalCodeTex },
        uTime: { value: 0.0 },
        uOpacity: { value: 0.0 },
      },
      transparent: true,
    });
    const vertScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.43, 0.78), this.verticalScreenMat);
    vertScreen.position.set(0, 0, 0.018);
    this.verticalMonitorGroup.add(vertScreen);
    this.dioramaGroup.add(this.verticalMonitorGroup);

    // =========================================================================
    // D. PHONE ON ALUMINUM DOCK -> TEMPERED-GLASS PC TOWER -> SLOUCHY BEAN BAG
    // =========================================================================
    // Stage 1: Smartphone resting on angled brushed-aluminum dock
    const dockParts = mergeBaked([
      bakePart(new RoundedBoxGeometry(0.14, 0.014, 0.16, 2, 0.005), [0, 0.007, 0]),
      bakePart(new RoundedBoxGeometry(0.11, 0.16, 0.014, 2, 0.005), [0, 0.08, -0.02], [-0.34, 0, 0]),
    ]);
    const dockMesh = new THREE.Mesh(dockParts, brushedSilverMat);
    dockMesh.castShadow = true;
    this.phoneDockGroup.add(dockMesh);

    const phoneBody = new THREE.Mesh(
      new RoundedBoxGeometry(0.105, 0.21, 0.016, 3, 0.012),
      spaceGrayMat
    );
    phoneBody.position.set(0, 0.115, 0.0);
    phoneBody.rotation.x = -0.34;
    phoneBody.castShadow = true;
    this.phoneDockGroup.add(phoneBody);

    const phoneScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.092, 0.192),
      new THREE.MeshBasicMaterial({ map: this.mobileCardTex })
    );
    phoneScreen.position.set(0, 0.115, 0.01);
    phoneScreen.rotation.x = -0.34;
    this.phoneDockGroup.add(phoneScreen);
    this.dioramaGroup.add(this.phoneDockGroup);

    // Stage 2: Sleek Tempered-Glass PC Tower with understated cyan/indigo LED interior
    const towerChassis = new THREE.Mesh(
      new RoundedBoxGeometry(0.32, 0.62, 0.54, 3, 0.018),
      matteBlackMat
    );
    towerChassis.position.set(0, 0.31, 0);
    towerChassis.castShadow = true;
    towerChassis.receiveShadow = true;
    this.pcTowerGroup.add(towerChassis);

    // Tempered Glass Left-Side Window (facing viewer — our ONLY MeshPhysicalMaterial!)
    const towerGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.54), temperedGlassMat);
    towerGlass.rotation.y = -Math.PI * 0.5;
    towerGlass.position.set(-0.163, 0.31, 0);
    this.pcTowerGroup.add(towerGlass);

    // Internal understated cyan/indigo LED strips & twin spinning cooling fan rings
    this.pcLedMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#38bdf8'),
      emissive: new THREE.Color('#4f46e5'),
      emissiveIntensity: 1.6,
      roughness: 0.2,
    });
    const gpuBar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.025, 0.32), this.pcLedMat);
    gpuBar.position.set(-0.145, 0.26, 0.02);
    this.pcTowerGroup.add(gpuBar);

    const fanGeo = new THREE.TorusGeometry(0.068, 0.009, 10, 24);
    for (let f = 0; f < 2; f++) {
      const fan = new THREE.Mesh(fanGeo, this.pcLedMat);
      fan.rotation.y = -Math.PI * 0.5;
      fan.position.set(-0.145, 0.44 - f * 0.22, -0.11);
      this.pcFans.push(fan);
      this.pcTowerGroup.add(fan);
    }
    this.dioramaGroup.add(this.pcTowerGroup);

    // Stage 3: Slouchy Textured-Fabric Bean Bag Chair
    const beanBagMesh = new THREE.Mesh(createBeanBagGeometry(), beanFabricMat);
    beanBagMesh.castShadow = true;
    beanBagMesh.receiveShadow = true;
    this.beanBagGroup.add(beanBagMesh);
    this.dioramaGroup.add(this.beanBagGroup);

    // =========================================================================
    // E. FLAT TABLET -> LOW WALNUT COFFEE TABLE (POPCORN BOWL + DRINK) + FLOOR LAMP
    // =========================================================================
    const tabletBody = new THREE.Mesh(
      new RoundedBoxGeometry(0.32, 0.014, 0.23, 2, 0.008),
      spaceGrayMat
    );
    tabletBody.castShadow = true;
    this.tabletGroup.add(tabletBody);

    const tabletScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.285, 0.195),
      new THREE.MeshBasicMaterial({ map: this.mobileCardTex })
    );
    tabletScreen.rotation.x = -Math.PI * 0.5;
    tabletScreen.position.set(0, 0.008, 0);
    this.tabletGroup.add(tabletScreen);
    this.dioramaGroup.add(this.tabletGroup);

    // Low Walnut Coffee Table with Ceramic Popcorn Bowl & Chilled Drink (Stage 3)
    const ctTop = new THREE.Mesh(
      new RoundedBoxGeometry(0.92, 0.04, 0.48, 3, 0.014),
      walnutMat
    );
    ctTop.position.set(0, 0.24, 0);
    ctTop.castShadow = true;
    ctTop.receiveShadow = true;
    this.coffeeTableGroup.add(ctTop);

    const ctLegs = mergeBaked([
      bakePart(new THREE.CylinderGeometry(0.014, 0.01, 0.23, 10), [-0.38, 0.115, -0.18]),
      bakePart(new THREE.CylinderGeometry(0.014, 0.01, 0.23, 10), [0.38, 0.115, -0.18]),
      bakePart(new THREE.CylinderGeometry(0.014, 0.01, 0.23, 10), [-0.38, 0.115, 0.18]),
      bakePart(new THREE.CylinderGeometry(0.014, 0.01, 0.23, 10), [0.38, 0.115, 0.18]),
    ]);
    const ctLegsMesh = new THREE.Mesh(ctLegs, matteBlackMat);
    ctLegsMesh.castShadow = true;
    this.coffeeTableGroup.add(ctLegsMesh);

    // Ceramic Popcorn Bowl + Fluffy Popcorn Kernels (InstancedMesh — 1 Draw Call!)
    const bowlMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.078, 0.1, 24),
      new THREE.MeshStandardMaterial({ color: '#ece9e2', roughness: 0.25 })
    );
    bowlMesh.position.set(-0.14, 0.31, 0.02);
    bowlMesh.castShadow = true;
    this.coffeeTableGroup.add(bowlMesh);

    const kernelInst = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(0.024, 0),
      new THREE.MeshStandardMaterial({ color: '#f7dfa4', roughness: 0.78 }),
      18
    );
    for (let k = 0; k < 18; k++) {
      const a = (k / 18) * Math.PI * 2 * 2.2;
      const r = (k % 3) * 0.034;
      this.scratchDummy.position.set(
        -0.14 + Math.cos(a) * r,
        0.365 + (k % 2) * 0.018,
        0.02 + Math.sin(a) * r
      );
      this.scratchDummy.rotation.set(k * 0.6, k * 0.9, 0);
      this.scratchDummy.scale.setScalar(0.8 + (k % 3) * 0.22);
      this.scratchDummy.updateMatrix();
      kernelInst.setMatrixAt(k, this.scratchDummy.matrix);
    }
    kernelInst.instanceMatrix.needsUpdate = true;
    this.coffeeTableGroup.add(kernelInst);

    // Chilled Drink Tumbler + Straw beside Popcorn Bowl
    const drinkMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.044, 0.036, 0.125, 20),
      new THREE.MeshStandardMaterial({ color: '#3b2418', roughness: 0.16, metalness: 0.12 })
    );
    drinkMesh.position.set(0.14, 0.322, -0.02);
    drinkMesh.castShadow = true;
    this.coffeeTableGroup.add(drinkMesh);
    this.dioramaGroup.add(this.coffeeTableGroup);

    // Warm Ambient Standing Floor Lamp beside Couch (Stage 3)
    const lampStem = mergeBaked([
      bakePart(new THREE.CylinderGeometry(0.14, 0.15, 0.026, 24), [0, 0.013, 0]),
      bakePart(new THREE.CylinderGeometry(0.014, 0.016, 1.38, 12), [0, 0.7, 0]),
    ]);
    const lampStemMesh = new THREE.Mesh(lampStem, matteBlackMat);
    lampStemMesh.castShadow = true;
    this.floorLampGroup.add(lampStemMesh);

    this.floorLampShadeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#fff2d6'),
      emissive: new THREE.Color(PALETTE.amberGold),
      emissiveIntensity: 0.85,
      roughness: 0.78,
      side: THREE.DoubleSide,
    });
    const lampShade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.2, 0.26, 24, 1, true),
      this.floorLampShadeMat
    );
    lampShade.position.set(0, 1.44, 0);
    this.floorLampGroup.add(lampShade);
    this.dioramaGroup.add(this.floorLampGroup);

    // =========================================================================
    // F. FLOATING VISUAL CUES: 4 MOBILE UI CARDS (Stage 1) -> 3D NEURAL GRAPH (Stage 2)
    // =========================================================================
    this.mobileCardMat = new THREE.ShaderMaterial({
      vertexShader: FLOATING_UI_VERTEX_SHADER,
      fragmentShader: FLOATING_UI_FRAGMENT_SHADER,
      uniforms: {
        uMap: { value: this.mobileCardTex },
        uOpacity: { value: 1.0 },
        uTime: { value: 0.0 },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const cardSpecs: Array<[number, number, number, number]> = [
      [-0.58, 0.76, -0.05, 0.26],
      [-0.14, 0.94, -0.18, 0.06],
      [0.44, 0.82, -0.1, -0.22],
      [0.74, 0.56, 0.12, -0.38],
    ];
    const cardGeo = new THREE.PlaneGeometry(0.24, 0.34);
    for (const [cx, cy, cz, ry] of cardSpecs) {
      const m = new THREE.Mesh(cardGeo, this.mobileCardMat);
      m.position.set(cx, cy, cz);
      m.rotation.y = ry;
      this.mobileCardMeshes.push(m);
      this.mobileCardsGroup.add(m);
    }
    this.dioramaGroup.add(this.mobileCardsGroup);

    // Stage 2: 3D Neural Network Node Graph (16 glowing cyan/indigo nodes + pulsing connections)
    this.neuralNodeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#38bdf8'),
      emissive: new THREE.Color('#6366f1'),
      emissiveIntensity: 1.25,
      roughness: 0.2,
      transparent: true,
      opacity: 0.0,
    });
    this.neuralNodesInstanced = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.036, 14, 12),
      this.neuralNodeMat,
      16
    );
    const layerX = [-0.62, -0.22, 0.22, 0.62];
    let nIdx = 0;
    for (let l = 0; l < 4; l++) {
      for (let j = 0; j < 4; j++) {
        const ny = 0.78 + (j - 1.5) * 0.18 + Math.sin(l * 1.4 + j) * 0.05;
        const nz = -0.24 + Math.cos(l * 1.1 + j * 1.7) * 0.18;
        const p = new THREE.Vector3(layerX[l], ny, nz);
        this.neuralNodePositions.push(p);
        this.scratchDummy.position.copy(p);
        this.scratchDummy.rotation.set(0, 0, 0);
        this.scratchDummy.scale.setScalar(1.0);
        this.scratchDummy.updateMatrix();
        this.neuralNodesInstanced.setMatrixAt(nIdx++, this.scratchDummy.matrix);
      }
    }
    this.neuralNodesInstanced.instanceMatrix.needsUpdate = true;
    this.neuralGroup.add(this.neuralNodesInstanced);

    // Connect adjacent neural network layers with clean luminous lines
    const linePts: number[] = [];
    for (let l = 0; l < 3; l++) {
      for (let a = 0; a < 4; a++) {
        const pA = this.neuralNodePositions[l * 4 + a];
        for (let b = 0; b < 4; b++) {
          if ((a + b) % 2 === 0 || a === b) {
            const pB = this.neuralNodePositions[(l + 1) * 4 + b];
            linePts.push(pA.x, pA.y, pA.z, pB.x, pB.y, pB.z);
          }
        }
      }
    }
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePts, 3));
    this.neuralLineMat = new THREE.LineBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.0,
    });
    this.neuralGroup.add(new THREE.LineSegments(lineGeo, this.neuralLineMat));
    this.dioramaGroup.add(this.neuralGroup);

    // =========================================================================
    // G. SEATING MORPH: ERGONOMIC MESH CHAIR (Stage 2) -> PLUSH FABRIC COUCH (Stage 3)
    // =========================================================================
    const chairParts = mergeBaked([
      // 5-star caster base & pneumatic cylinder
      bakePart(new THREE.CylinderGeometry(0.028, 0.032, 0.42, 14), [0, 0.21, 0]),
      bakePart(new THREE.BoxGeometry(0.62, 0.03, 0.04), [0, 0.02, 0], [0, 0.25, 0]),
      bakePart(new THREE.BoxGeometry(0.62, 0.03, 0.04), [0, 0.02, 0], [0, 1.45, 0]),
      bakePart(new THREE.BoxGeometry(0.62, 0.03, 0.04), [0, 0.02, 0], [0, 2.45, 0]),
      // Contoured seat & breathable mesh backrest + armrests
      bakePart(new RoundedBoxGeometry(0.5, 0.068, 0.46, 3, 0.024), [0, 0.44, 0]),
      bakePart(new RoundedBoxGeometry(0.45, 0.58, 0.045, 3, 0.02), [0, 0.78, 0.22], [-0.08, 0, 0]),
      bakePart(new RoundedBoxGeometry(0.045, 0.22, 0.045, 2, 0.015), [-0.26, 0.56, 0.03]),
      bakePart(new RoundedBoxGeometry(0.045, 0.22, 0.045, 2, 0.015), [0.26, 0.56, 0.03]),
      bakePart(new RoundedBoxGeometry(0.062, 0.028, 0.28, 2, 0.012), [-0.26, 0.67, -0.02]),
      bakePart(new RoundedBoxGeometry(0.062, 0.028, 0.28, 2, 0.012), [0.26, 0.67, -0.02]),
    ]);
    const chairMesh = new THREE.Mesh(chairParts, matteBlackMat);
    chairMesh.castShadow = true;
    chairMesh.receiveShadow = true;
    this.officeChairGroup.add(chairMesh);
    this.dioramaGroup.add(this.officeChairGroup);

    // Stage 3: Plush Textured-Fabric Couch with Walnut Legs & 2 Throw Pillows
    const couchBaseParts = mergeBaked([
      bakePart(new RoundedBoxGeometry(1.86, 0.22, 0.76, 4, 0.06), [0, 0.22, 0]), // Base deck
      bakePart(new RoundedBoxGeometry(0.84, 0.14, 0.68, 4, 0.05), [-0.43, 0.37, 0.02]), // Left cushion
      bakePart(new RoundedBoxGeometry(0.84, 0.14, 0.68, 4, 0.05), [0.43, 0.37, 0.02]), // Right cushion
      bakePart(new RoundedBoxGeometry(1.74, 0.52, 0.2, 4, 0.07), [0, 0.62, 0.29], [-0.14, 0, 0]), // Backrest
      bakePart(new RoundedBoxGeometry(0.2, 0.4, 0.78, 4, 0.07), [-0.88, 0.42, 0.02]), // Left bolster arm
      bakePart(new RoundedBoxGeometry(0.2, 0.4, 0.78, 4, 0.07), [0.88, 0.42, 0.02]), // Right bolster arm
    ]);
    const couchBodyMesh = new THREE.Mesh(couchBaseParts, couchFabricMat);
    couchBodyMesh.castShadow = true;
    couchBodyMesh.receiveShadow = true;
    this.couchGroup.add(couchBodyMesh);

    const couchLegs = mergeBaked([
      bakePart(new THREE.CylinderGeometry(0.024, 0.016, 0.13, 10), [-0.8, 0.065, -0.28]),
      bakePart(new THREE.CylinderGeometry(0.024, 0.016, 0.13, 10), [0.8, 0.065, -0.28]),
      bakePart(new THREE.CylinderGeometry(0.024, 0.016, 0.13, 10), [-0.8, 0.065, 0.28]),
      bakePart(new THREE.CylinderGeometry(0.024, 0.016, 0.13, 10), [0.8, 0.065, 0.28]),
    ]);
    this.couchGroup.add(new THREE.Mesh(couchLegs, walnutMat));

    // Two soft textured throw pillows nestled into the couch corners
    const pillowGeo = new RoundedBoxGeometry(0.28, 0.26, 0.11, 4, 0.045);
    const pillowLeft = new THREE.Mesh(pillowGeo, pillowAmberMat);
    pillowLeft.position.set(-0.62, 0.54, 0.12);
    pillowLeft.rotation.set(-0.24, 0.38, 0.16);
    pillowLeft.castShadow = true;
    this.couchGroup.add(pillowLeft);

    const pillowRight = new THREE.Mesh(pillowGeo, pillowCreamMat);
    pillowRight.position.set(0.64, 0.54, 0.12);
    pillowRight.rotation.set(-0.22, -0.42, -0.15);
    pillowRight.castShadow = true;
    this.couchGroup.add(pillowRight);

    this.dioramaGroup.add(this.couchGroup);

    // =========================================================================
    // H. ARTICULATED REALISTIC DEVELOPER AVATAR (Standing -> Seated -> Couch Lounge!)
    // =========================================================================
    const sweaterMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(PALETTE.oxfordNavy),
      roughness: 0.86,
      metalness: 0.02,
    });
    const trouserMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#1d2433'),
      roughness: 0.84,
      metalness: 0.04,
    });
    const skinMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#d6a686'),
      roughness: 0.68,
      metalness: 0.02,
    });
    const hairMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#191716'),
      roughness: 0.8,
      metalness: 0.04,
    });
    const crispWhiteMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(PALETTE.white),
      roughness: 0.3,
    });

    this.dioramaGroup.add(this.avatarRoot);

    // Pelvis bridge connecting torso & hip joints
    const pelvisMesh = new THREE.Mesh(
      new RoundedBoxGeometry(0.32, 0.14, 0.19, 3, 0.06),
      trouserMat
    );
    pelvisMesh.castShadow = true;
    this.avatarRoot.add(pelvisMesh);

    // Articulated Legs (Hip -> Thigh -> Knee -> Shin -> Sneaker)
    const buildLeg = (
      side: -1 | 1,
      hipGroup: THREE.Group,
      kneeGroup: THREE.Group
    ): void => {
      hipGroup.position.set(side * 0.105, -0.04, 0);
      this.avatarRoot.add(hipGroup);

      const thigh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.074, 0.058, 0.42, 16),
        trouserMat
      );
      thigh.position.set(0, -0.21, 0);
      thigh.castShadow = true;
      hipGroup.add(thigh);

      const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), trouserMat);
      kneeCap.position.set(0, -0.42, 0);
      hipGroup.add(kneeCap);

      kneeGroup.position.set(0, -0.42, 0);
      hipGroup.add(kneeGroup);

      const shin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.056, 0.04, 0.42, 16),
        trouserMat
      );
      shin.position.set(0, -0.21, 0);
      shin.castShadow = true;
      kneeGroup.add(shin);

      const shoe = new THREE.Mesh(
        new RoundedBoxGeometry(0.09, 0.062, 0.2, 2, 0.024),
        crispWhiteMat
      );
      shoe.position.set(0, -0.43, -0.045);
      shoe.castShadow = true;
      kneeGroup.add(shoe);
    };
    buildLeg(-1, this.leftHip, this.leftKnee);
    buildLeg(1, this.rightHip, this.rightKnee);

    // Articulated Torso (Pivots at waist)
    this.torsoGroup.position.set(0, 0.02, 0);
    this.avatarRoot.add(this.torsoGroup);

    const torsoMesh = new THREE.Mesh(createRealisticTorsoGeometry(), sweaterMat);
    torsoMesh.castShadow = true;
    torsoMesh.receiveShadow = true;
    this.torsoGroup.add(torsoMesh);

    const collarMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.07, 0.013, 10, 22),
      crispWhiteMat
    );
    collarMesh.rotation.x = Math.PI * 0.52;
    collarMesh.position.set(0, 0.625, 0.004);
    this.torsoGroup.add(collarMesh);

    // Articulated Realistic Head (Full fitted hair crown + delicate glasses)
    this.headGroup.position.set(0, 0.625, -0.01);
    this.torsoGroup.add(this.headGroup);

    const headSkin = new THREE.Mesh(
      mergeBaked([
        bakePart(new THREE.CylinderGeometry(0.045, 0.054, 0.095, 16), [0, 0.045, 0.005]),
        bakePart(createRealisticHeadGeometry(), [0, 0.072, -0.006]),
        bakePart(new THREE.ConeGeometry(0.014, 0.042, 8), [0, 0.17, -0.086], [-0.45, 0, 0]),
        bakePart(new THREE.SphereGeometry(0.02, 10, 10), [-0.072, 0.178, 0.008], [0, 0, 0], [0.45, 1.12, 0.7]),
        bakePart(new THREE.SphereGeometry(0.02, 10, 10), [0.072, 0.178, 0.008], [0, 0, 0], [0.45, 1.12, 0.7]),
      ]),
      skinMat
    );
    headSkin.castShadow = true;
    this.headGroup.add(headSkin);

    const hairAndGlasses = new THREE.Mesh(
      mergeBaked([
        bakePart(
          new THREE.SphereGeometry(0.083, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.62),
          [0, 0.215, 0.004],
          [0.12, 0, 0],
          [0.98, 1.06, 1.15]
        ),
        bakePart(
          new THREE.CylinderGeometry(0.074, 0.06, 0.08, 18, 1, false, -Math.PI * 0.68, Math.PI * 1.36),
          [0, 0.184, 0.01],
          [0, 0, 0],
          [0.97, 1.0, 1.1]
        ),
        bakePart(new THREE.TorusGeometry(0.024, 0.003, 8, 20), [-0.031, 0.182, -0.084]),
        bakePart(new THREE.TorusGeometry(0.024, 0.003, 8, 20), [0.031, 0.182, -0.084]),
        bakePart(new THREE.BoxGeometry(0.016, 0.0038, 0.004), [0, 0.185, -0.084]),
      ]),
      hairMat
    );
    hairAndGlasses.castShadow = true;
    this.headGroup.add(hairAndGlasses);

    // Articulated Arms (Shoulder -> Elbow -> Sculpted Realistic Hand)
    const buildArm = (
      side: -1 | 1,
      shGroup: THREE.Group,
      elGroup: THREE.Group
    ): void => {
      shGroup.position.set(side * 0.192, 0.532, -0.01);
      this.torsoGroup.add(shGroup);

      const upper = new THREE.Mesh(
        mergeBaked([
          bakePart(new THREE.SphereGeometry(0.05, 12, 10), [0, 0, 0]),
          bakePart(new THREE.CylinderGeometry(0.046, 0.038, 0.24, 14), [0, -0.12, 0]),
          bakePart(new THREE.SphereGeometry(0.038, 10, 10), [0, -0.24, 0]),
        ]),
        sweaterMat
      );
      upper.castShadow = true;
      shGroup.add(upper);

      elGroup.position.set(0, -0.245, 0);
      shGroup.add(elGroup);

      const forearm = new THREE.Mesh(
        new THREE.CylinderGeometry(0.037, 0.027, 0.23, 14),
        sweaterMat
      );
      forearm.position.set(0, -0.115, 0);
      forearm.castShadow = true;
      elGroup.add(forearm);

      const cuff = new THREE.Mesh(
        new THREE.CylinderGeometry(0.029, 0.027, 0.02, 14),
        crispWhiteMat
      );
      cuff.position.set(0, -0.228, 0);
      elGroup.add(cuff);

      const hand = new THREE.Mesh(createRealisticHandGeometry(side), skinMat);
      hand.position.set(0, -0.238, 0);
      hand.castShadow = true;
      elGroup.add(hand);
    };
    buildArm(-1, this.leftShoulder, this.leftElbow);
    buildArm(1, this.rightShoulder, this.rightElbow);

    // =========================================================================
    // I. SUBTLE STUDIO / CINEMA ATMOSPHERE MOTES (1 Draw Call)
    // =========================================================================
    const { points: dustPoints, material: dustMat } = this.buildDustMotes();
    this.dustMat = dustMat;
    this.scene.add(dustPoints);

    // Initial sizing, Stage 1 morph state & shader pre-compilation
    this.handleResize();
    this.applyMorphState(0, 0);
    this.renderer.compile(this.scene, this.camera);
  }

  private buildStudioEnvironment(): THREE.WebGLRenderTarget {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();

    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color('#dfe4ec');

    const panelGeo = new THREE.PlaneGeometry(1, 1);
    const boxes: Array<{ pos: [number, number, number]; scale: [number, number, number]; color: string }> = [
      { pos: [0, 8, 2], scale: [14, 5, 1], color: '#ffffff' },
      { pos: [7, 4, 3], scale: [5, 7, 1], color: '#fff0d4' },
      { pos: [-8, 3, -1], scale: [6, 8, 1], color: '#c8daf7' },
      { pos: [0, -6, 3], scale: [12, 4, 1], color: '#2b3347' },
    ];

    const mats: THREE.MeshBasicMaterial[] = [];
    for (const b of boxes) {
      const m = new THREE.MeshBasicMaterial({ color: b.color, side: THREE.DoubleSide });
      mats.push(m);
      const mesh = new THREE.Mesh(panelGeo, m);
      mesh.position.set(b.pos[0], b.pos[1], b.pos[2]);
      mesh.scale.set(b.scale[0], b.scale[1], b.scale[2]);
      mesh.lookAt(0, 0, 0);
      envScene.add(mesh);
    }

    const rt = pmrem.fromScene(envScene, 0.04);
    panelGeo.dispose();
    for (const m of mats) m.dispose();
    pmrem.dispose();
    return rt;
  }

  private buildDustMotes(): { points: THREE.Points; material: THREE.ShaderMaterial } {
    const count = 80;
    const positions = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    const phases = new Float32Array(count);

    let seed = 6131;
    const rand = (): number => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rand() - 0.5) * 9.0;
      positions[i * 3 + 1] = (rand() - 0.5) * 4.8;
      positions[i * 3 + 2] = (rand() - 0.5) * 4.0 - 0.8;
      scales[i] = 0.55 + rand() * 1.15;
      phases[i] = rand() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    const material = new THREE.ShaderMaterial({
      vertexShader: DUST_VERTEX_SHADER,
      fragmentShader: DUST_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: this.currentDpr },
        uColorA: { value: new THREE.Color(PALETTE.amberGold) },
        uColorB: { value: new THREE.Color(PALETTE.oxfordNavy) },
      },
      transparent: true,
      depthWrite: false,
    });

    return { points: new THREE.Points(geo, material), material };
  }

  /**
   * 100% Continuous, Scrubbable 3-Stage Morphing Driver mapped cleanly to the 5 sections:
   * - Sections 00 & 01 (s = 0.00, 0.25): Stage 1 — Mobile Application Development
   * - Transition 1 -> 2: 0.32 .. 0.45
   * - Sections 02 & 03 (s = 0.50, 0.75): Stage 2 — AI Automations & Web Solutions
   * - Transition 2 -> 3: 0.81 .. 0.94
   * - Section 04 (s = 1.00): Stage 3 — Netflix & Chill
   */
  private applyMorphState(s: number, elapsed: number): void {
    const t12 = smoothstep(0.32, 0.45, s);
    const t23 = smoothstep(0.81, 0.94, s);

    const w1 = 1.0 - t12; // Stage 1: Mobile App Development
    const w2 = t12 * (1.0 - t23); // Stage 2: Web & AI Development
    const w3 = t23; // Stage 3: Movies & Chilling Out
    this.curW1 = w1;
    this.curW2 = w2;
    this.curW3 = w3;

    const floorY = -1.04;

    // -------------------------------------------------------------------------
    // 1. DESK -> WIDENED TECH DESK -> MINIMALIST MEDIA CONSOLE
    // -------------------------------------------------------------------------
    const deskY = 0.02 * w1 + -0.26 * w2 + -0.72 * w3;
    const deskZ = -0.1 * w1 + -0.12 * w2 + -0.62 * w3;
    const deskScaleX = 0.82 * w1 + 1.16 * w2 + 1.18 * w3;
    const deskScaleY = 1.0 * w1 + 1.0 * w2 + 1.25 * w3;
    const deskScaleZ = 0.86 * w1 + 1.04 * w2 + 0.46 * w3;

    this.tableTopMesh.position.set(0, deskY - 0.029, deskZ);
    this.tableTopMesh.scale.set(deskScaleX, deskScaleY, deskScaleZ);

    // Media console cabinet body smoothly extrudes under top during Stage 3
    this.consoleCabinetMesh.visible = w3 > 0.01;
    this.consoleCabinetMesh.position.set(0, deskY - 0.16, deskZ);
    this.consoleCabinetMesh.scale.set(Math.max(0.01, w3), Math.max(0.01, w3), Math.max(0.01, w3));

    // Telescoping Matte-Black Desk Legs (retract seamlessly inside lower tubes!)
    const legHalfX = 0.76 * w1 + 1.08 * w2 + 1.06 * w3;
    const legScaleY = Math.max(0.18, (deskY - floorY) / 1.06);
    this.leftLegLower.position.set(-legHalfX, floorY, deskZ);
    this.rightLegLower.position.set(legHalfX, floorY, deskZ);
    this.leftLegLower.scale.set(1, Math.min(1, legScaleY * 1.45), 1 - w3 * 0.45);
    this.rightLegLower.scale.set(1, Math.min(1, legScaleY * 1.45), 1 - w3 * 0.45);

    const upperY = (deskY + floorY) * 0.5 + 0.18 * w1;
    this.leftLegUpper.position.set(-legHalfX, upperY, deskZ);
    this.rightLegUpper.position.set(legHalfX, upperY, deskZ);
    this.leftLegUpper.scale.set(1, Math.max(0.02, (1.0 - w3) * legScaleY), 1);
    this.rightLegUpper.scale.set(1, Math.max(0.02, (1.0 - w3) * legScaleY), 1);

    // Subtle architectural rear wall emerges softly in Stage 2 & Stage 3 for OLED TV mount
    const wallVis = clamp01(t12 * 0.85 + w3 * 0.15);
    this.rearWallGroup.visible = wallVis > 0.01;
    this.rearWallMat.opacity = wallVis * 0.92;
    this.rearWallGroup.scale.set(1, Math.max(0.05, wallVis), 1);

    // -------------------------------------------------------------------------
    // 2. DISPLAYS: MACBOOK PRO -> CURVED ULTRAWIDE + VERTICAL -> 4K OLED TV + SOUNDBAR
    // -------------------------------------------------------------------------
    // Deck Morph: MacBook Pro Base -> Wireless Keyboard -> Soundbar
    const deckX = -0.02 * w1 + 0.02 * w2 + 0.0 * w3;
    const deckY = (deskY + 0.014) * w1 + (deskY + 0.014) * w2 + (deskY + 0.045) * w3;
    const deckZ = 0.06 * w1 + 0.12 * w2 + -0.56 * w3;
    this.deckMorphMesh.position.set(deckX, deckY, deckZ);
    this.deckMorphMesh.scale.set(
      0.74 * w1 + 0.66 * w2 + 1.56 * w3,
      0.65 * w1 + 0.55 * w2 + 2.2 * w3,
      0.52 * w1 + 0.24 * w2 + 0.14 * w3
    );

    // Primary Curved Display: MacBook Lid -> Curved Ultrawide -> Wall-Mounted 4K OLED TV
    const dispX = -0.02 * w1 + 0.12 * w2 + 0.0 * w3;
    const dispY = (deskY + 0.27) * w1 + (deskY + 0.54) * w2 + 0.22 * w3;
    const dispZ = -0.2 * w1 + -0.44 * w2 + -0.74 * w3;
    this.primaryDisplayGroup.position.set(dispX, dispY, dispZ);
    this.primaryDisplayGroup.rotation.x = -0.14 * w1 + 0.0 * w2 + 0.0 * w3;
    this.primaryDisplayGroup.scale.set(
      0.72 * w1 + 1.58 * w2 + 2.38 * w3,
      0.8 * w1 + 1.16 * w2 + 2.16 * w3,
      0.22 * w1 + 1.0 * w2 + 0.14 * w3 // Full curved ultrawide depth in Stage 2, flat in Stage 1 & 3!
    );

    // Warm overhead monitor light bar visible smoothly in Stage 2
    this.monitorLightBarGroup.visible = w2 > 0.02;
    this.monitorLightBarGroup.scale.setScalar(Math.max(0.01, w2));

    // Vertical Secondary Code Monitor: splits out from MacBook at t12, slides & fuses into OLED TV at t23!
    const vertScale = smoothstep(0.05, 0.95, w2);
    this.verticalMonitorGroup.visible = vertScale > 0.01;
    const vertX = dispX * (1.0 - vertScale) + -0.96 * vertScale;
    const vertY = dispY * (1.0 - vertScale) + (deskY + 0.55) * vertScale;
    const vertZ = (dispZ - 0.04) * (1.0 - vertScale) + -0.26 * vertScale;
    this.verticalMonitorGroup.position.set(vertX, vertY, vertZ);
    this.verticalMonitorGroup.rotation.y = 0.38 * vertScale;
    this.verticalMonitorGroup.scale.set(
      Math.max(0.01, vertScale),
      Math.max(0.01, vertScale),
      Math.max(0.01, vertScale)
    );
    this.verticalScreenMat.uniforms.uOpacity.value = vertScale;

    // Cinematic warm subtle TV flicker (synced cleanly to Stage 3 TV bounce light!)
    const tvFlicker =
      0.5 +
      0.28 * Math.sin(elapsed * 2.3) +
      0.14 * Math.sin(elapsed * 5.7 + 1.2) +
      0.08 * Math.cos(elapsed * 9.1);

    this.primaryScreenMat.uniforms.uW1.value = w1;
    this.primaryScreenMat.uniforms.uW2.value = w2;
    this.primaryScreenMat.uniforms.uW3.value = w3;
    this.primaryScreenMat.uniforms.uTime.value = elapsed;
    this.primaryScreenMat.uniforms.uFlicker.value = tvFlicker;
    this.verticalScreenMat.uniforms.uTime.value = elapsed;

    // -------------------------------------------------------------------------
    // 3. PHONE DOCK -> TEMPERED-GLASS PC TOWER -> SLOUCHY BEAN BAG
    // -------------------------------------------------------------------------
    // Phone on angled aluminum dock (Stage 1 -> glides smoothly toward PC tower position during t12)
    this.phoneDockGroup.visible = w1 > 0.01;
    this.phoneDockGroup.position.set(
      0.56 * w1 + 1.04 * (1.0 - w1),
      deskY + 0.002,
      0.04 * w1 + -0.06 * (1.0 - w1)
    );
    this.phoneDockGroup.scale.setScalar(Math.max(0.01, w1));

    // Tempered-Glass PC Tower (emerges from phone dock during t12 -> morphs toward bean bag during t23)
    this.pcTowerGroup.visible = w2 > 0.01;
    this.pcTowerGroup.position.set(
      0.56 * w1 + 1.06 * w2 + 1.06 * w3,
      deskY * (1.0 - w3) + floorY * w3,
      0.04 * w1 + -0.06 * w2 + 0.64 * w3
    );
    this.pcTowerGroup.scale.setScalar(Math.max(0.01, w2));
    for (const fan of this.pcFans) {
      fan.rotation.x = elapsed * 4.5;
    }

    // Slouchy Textured-Fabric Bean Bag Chair (expands cleanly from PC tower during t23)
    this.beanBagGroup.visible = w3 > 0.01;
    this.beanBagGroup.position.set(1.06, floorY, 0.64 * w3 + 0.1 * (1.0 - w3));
    this.beanBagGroup.rotation.y = -0.55;
    this.beanBagGroup.scale.setScalar(Math.max(0.01, w3));

    // -------------------------------------------------------------------------
    // 4. FLAT TABLET -> LOW COFFEE TABLE (POPCORN & DRINK) + FLOOR LAMP
    // -------------------------------------------------------------------------
    this.tabletGroup.visible = w1 > 0.01;
    this.tabletGroup.position.set(-0.56, deskY + 0.008, 0.08);
    this.tabletGroup.rotation.y = 0.16;
    this.tabletGroup.scale.setScalar(Math.max(0.01, w1));

    // Low Walnut Coffee Table with Popcorn Bowl & Drink
    this.coffeeTableGroup.visible = w3 > 0.01;
    this.coffeeTableGroup.position.set(
      -0.56 * (1.0 - w3) + -0.04 * w3,
      floorY,
      0.08 * (1.0 - w3) + 0.14 * w3
    );
    this.coffeeTableGroup.scale.setScalar(Math.max(0.01, w3));

    // Warm Ambient Floor Lamp beside Couch
    this.floorLampGroup.visible = w3 > 0.01;
    this.floorLampGroup.position.set(-1.26, floorY, 0.56);
    this.floorLampGroup.scale.set(Math.max(0.01, w3), Math.max(0.01, w3), Math.max(0.01, w3));
    this.floorLampShadeMat.emissiveIntensity = 0.9 * w3 + tvFlicker * 0.12 * w3;

    // -------------------------------------------------------------------------
    // 5. FLOATING MOBILE UI CARDS (Stage 1) -> 3D NEURAL NETWORK GRAPH (Stage 2)
    // -------------------------------------------------------------------------
    this.mobileCardsGroup.visible = w1 > 0.01;
    this.mobileCardMat.uniforms.uOpacity.value = w1;
    this.mobileCardMat.uniforms.uTime.value = elapsed;
    if (this.mobileCardsGroup.visible) {
      for (let i = 0; i < this.mobileCardMeshes.length; i++) {
        const card = this.mobileCardMeshes[i];
        const baseY = i === 0 ? 0.72 : i === 1 ? 0.88 : i === 2 ? 0.78 : 0.54;
        card.position.y = baseY + Math.sin(elapsed * 1.5 + i * 1.3) * 0.045;
        card.scale.setScalar(0.5 + w1 * 0.5);
      }
    }

    this.neuralGroup.visible = w2 > 0.01;
    if (this.neuralGroup.visible) {
      this.neuralNodeMat.opacity = w2 * 0.95;
      this.neuralLineMat.opacity = w2 * (0.45 + 0.25 * Math.sin(elapsed * 2.8));
      this.neuralGroup.position.y = Math.sin(elapsed * 1.2) * 0.035;
      this.neuralGroup.scale.setScalar(0.65 + w2 * 0.35);
    }

    // -------------------------------------------------------------------------
    // 6. SEATING: ERGONOMIC MESH CHAIR (Stage 2) -> PLUSH FABRIC COUCH (Stage 3)
    // -------------------------------------------------------------------------
    this.officeChairGroup.visible = w2 > 0.01;
    this.officeChairGroup.position.set(0, floorY, 0.62);
    this.officeChairGroup.scale.set(
      Math.max(0.01, w2),
      Math.max(0.01, w2),
      Math.max(0.01, w2)
    );

    this.couchGroup.visible = w3 > 0.01;
    this.couchGroup.position.set(0, floorY, 0.78);
    this.couchGroup.scale.set(
      Math.max(0.01, 0.45 + w3 * 0.55) * Math.min(1, w3 * 3.5),
      Math.max(0.01, w3),
      Math.max(0.01, w3)
    );

    // -------------------------------------------------------------------------
    // 7. ARTICULATED REALISTIC AVATAR (Standing -> Seated Typing -> Couch Lounging!)
    //    Continuous, 100% scrubbable kinematics — ZERO desk/hand clipping!
    // -------------------------------------------------------------------------
    const breath = Math.sin(elapsed * 2.1) * 0.012;
    const typingActive = clamp01(w1 + w2);
    const typeL = Math.sin(elapsed * 9.5) * 0.025 * typingActive;
    const typeR = Math.cos(elapsed * 10.6 + 1.1) * 0.025 * typingActive;

    // Pelvis height & depth:
    // Stage 1 (Standing): y = -0.105, z = +0.58 (white sneakers cleanly flush ON TOP of floor y = -1.04!)
    // Stage 2 (Seated):   y = -0.52,  z = +0.58 (hips cleanly on chair seat, feet flush on floor!)
    // Stage 3 (Lounging): y = -0.59,  z = +0.82 (relaxed deep into plush couch!)
    this.avatarRoot.position.set(
      0,
      -0.105 * w1 + -0.52 * w2 + -0.59 * w3,
      0.58 * w1 + 0.58 * w2 + 0.82 * w3
    );

    // Legs: Straight standing (0) -> 88° seated chair bend -> Relaxed outstretched couch lounge!
    const thighPitch = 0.0 * w1 + 1.52 * w2 + 1.18 * w3;
    const kneeBend = 0.0 * w1 + -1.48 * w2 + -0.92 * w3;
    this.leftHip.rotation.set(thighPitch, 0.05 * w3, 0.04 * w3);
    this.rightHip.rotation.set(thighPitch, -0.08 * w3, -0.05 * w3);
    this.leftKnee.rotation.set(kneeBend, 0, 0);
    this.rightKnee.rotation.set(kneeBend, 0, 0);

    // Torso: Slight upright focus (Stage 1/2) -> Relaxed recline onto couch backrest (Stage 3)
    this.torsoGroup.rotation.set(
      0.05 * w1 + 0.07 * w2 + -0.34 * w3 + breath,
      0.04 * w3,
      0
    );

    // Head: Gently scanning code/simulator -> dual monitors -> relaxed upward gaze at 4K OLED TV
    const scanY = Math.sin(elapsed * 0.75) * 0.14 * w2 + Math.sin(elapsed * 0.55) * 0.08 * w1;
    this.headGroup.rotation.set(
      0.1 * w1 + 0.02 * w2 + 0.14 * w3,
      scanY,
      -0.04 * w3
    );

    // Arms:
    // Stage 1 (Standing): Shoulders at y=+0.42 (+40cm above standing desk!) -> elbows +0.18 -> hands cleanly over MacBook!
    // Stage 2 (Seated):   Shoulders at y=+0.05 (+31cm above seated desk!) -> elbows -0.18 -> hands cleanly over keyboard!
    // Stage 3 (Lounging): Left arm relaxes out along couch armrest/back; right arm relaxes comfortably near lap!
    this.leftShoulder.rotation.set(
      0.34 * w1 + 0.42 * w2 + 0.18 * w3 + typeL * 0.4,
      0.04 * typingActive - 0.12 * w3,
      -0.08 * w1 + -0.1 * w2 + -0.46 * w3
    );
    this.leftElbow.rotation.set(
      1.02 * w1 + 1.1 * w2 + 0.78 * w3 + typeL,
      0.16 * typingActive,
      0
    );

    this.rightShoulder.rotation.set(
      0.34 * w1 + 0.42 * w2 + 0.28 * w3 + typeR * 0.4,
      -0.04 * typingActive + 0.15 * w3,
      0.08 * w1 + 0.1 * w2 + 0.34 * w3
    );
    this.rightElbow.rotation.set(
      1.02 * w1 + 1.1 * w2 + 0.88 * w3 + typeR,
      -0.16 * typingActive,
      0
    );

    // -------------------------------------------------------------------------
    // 8. DYNAMIC 3-STAGE MOOD LIGHTING (Daylight -> Late-Night Tech -> Cozy Cinema!)
    // -------------------------------------------------------------------------
    // Floor Plinth & Hemisphere Sky Color
    this.scratchColorA.copy(this.cFloorDay).multiplyScalar(w1);
    this.scratchColorB.copy(this.cFloorNight).multiplyScalar(w2);
    this.scratchColorA.add(this.scratchColorB);
    this.scratchColorB.copy(this.cFloorCinema).multiplyScalar(w3);
    this.floorPlinthMat.color.copy(this.scratchColorA).add(this.scratchColorB);

    this.scratchColorA.copy(this.cHemiSkyDay).multiplyScalar(w1);
    this.scratchColorB.copy(this.cHemiSkyNight).multiplyScalar(w2);
    this.scratchColorA.add(this.scratchColorB);
    this.scratchColorB.copy(this.cHemiSkyCinema).multiplyScalar(w3);
    this.hemiLight.color.copy(this.scratchColorA).add(this.scratchColorB);
    this.hemiLight.intensity = 1.15 * w1 + 0.58 * w2 + 0.38 * w3;

    // Main studio key dims dramatically from bright daylight -> moody tech -> dim cozy cinema
    this.keyLight.intensity = 2.15 * w1 + 0.68 * w2 + 0.36 * w3;

    // Dynamic Screen Bounce Light (MacBook neutral -> Dual-Monitor cyan/indigo -> Flickering warm cinema TV!)
    this.scratchColorB
      .copy(this.cScreenCinemaA)
      .lerp(this.cScreenCinemaB, Math.sin(elapsed * 0.7) * 0.5 + 0.5);
    this.scratchColorA.setRGB(
      this.cScreenDay.r * w1 + this.cScreenNight.r * w2 + this.scratchColorB.r * w3,
      this.cScreenDay.g * w1 + this.cScreenNight.g * w2 + this.scratchColorB.g * w3,
      this.cScreenDay.b * w1 + this.cScreenNight.b * w2 + this.scratchColorB.b * w3
    );
    this.screenBounceLight.color.copy(this.scratchColorA);
    this.screenBounceLight.intensity =
      1.1 * w1 + (3.6 + this.pulseEnergy * 1.4) * w2 + (3.2 + tvFlicker * 2.2) * w3;
    this.screenBounceLight.position.set(0.0, 0.22, 0.14 * w1 + 0.08 * w2 + -0.1 * w3);

    // Stage 2 Overhead Warm Monitor Light Bar + PC Tower Cyan/Indigo Glow
    this.overheadBarLight.intensity = 2.4 * w2;
    this.pcGlowLight.intensity = 2.1 * w2;

    // Stage 3 Cozy Amber Standing Floor Lamp
    this.floorLampLight.intensity = 4.6 * w3;
  }

  // =========================================================================
  // PUBLIC API (Scroll, Pointer Parallax, Drag-to-Orbit, Pulse)
  // =========================================================================
  public setScrollProgress(progress: number): void {
    this.targetScroll = clamp01(progress);
  }

  public setPointer(normX: number, normY: number): void {
    this.pointerX = normX;
    this.pointerY = normY;
  }

  public beginDrag(): void {
    this.isDragging = true;
  }

  public dragDelta(dx: number, dy: number): void {
    if (!this.isDragging) return;
    const sens = 0.007;
    this.dragRotY += dx * sens;
    this.dragRotX += dy * sens;
    this.dragVelY = dx * sens * 11.0;
    this.dragVelX = dy * sens * 11.0;
  }

  public endDrag(): void {
    this.isDragging = false;
  }

  public triggerPulse(strength = 0.8): void {
    this.pulseEnergy = Math.min(1.2, Math.max(this.pulseEnergy, strength));
  }

  public handleResize(): void {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.cachedViewportW = width;
    this.cachedViewportH = height;

    this.isDesktop = width >= 900;
    this.isMobile = width < 768;

    this.camera.aspect = width / Math.max(height, 1);

    if (this.isMobile) {
      this.camera.position.set(0, 1.65, 8.8);
      this.camera.lookAt(0, -0.06, 0);
    } else if (!this.isDesktop) {
      this.camera.position.set(0, 1.5, 7.5);
      this.camera.lookAt(0, -0.05, 0);
    } else {
      this.camera.position.set(0, 1.42, 6.45);
      this.camera.lookAt(0, -0.05, 0);
    }

    this.camera.updateProjectionMatrix();

    if (!this.dprSteppedDown) {
      this.currentDpr = Math.min(window.devicePixelRatio || 1, 1.5);
    }
    this.renderer.setPixelRatio(this.currentDpr);
    this.renderer.setSize(width, height, false);
    this.dustMat.uniforms.uPixelRatio.value = this.currentDpr;
  }

  private computeRigTargetX(s: number): number {
    if (!this.isDesktop) return 0;

    // Aspect-aware horizontal amplitude so the diorama fills the outer right/left studio space cleanly
    // across both 16:10 (~1.63) and 16:9 (~1.81) screens without clipping edges or overlapping cards.
    const amp = Math.min(2.05, Math.max(1.5, this.camera.aspect * 1.02));
    const toApproach = smoothstep(0.08, 0.21, s);
    const toProjects = smoothstep(0.32, 0.45, s);
    const toStack = smoothstep(0.58, 0.7, s);
    const toContact = smoothstep(0.8, 0.91, s);

    let side = 1.0;
    side -= 2.0 * toApproach;
    side += 2.0 * toProjects;
    side -= 2.0 * toStack;
    side += 2.0 * toContact;

    return side * amp;
  }

  public update(dt: number, elapsed: number): void {
    if (document.hidden) return;

    // Adaptive DPR monitor (>22ms for 60 consecutive frames -> step down to 1.0)
    if (!this.dprSteppedDown && this.currentDpr > 1.0) {
      if (dt > 0.022) {
        this.slowFrameCount++;
        if (this.slowFrameCount >= 60) {
          this.dprSteppedDown = true;
          this.currentDpr = 1.0;
          this.renderer.setPixelRatio(1.0);
          this.dustMat.uniforms.uPixelRatio.value = 1.0;
        }
      } else {
        this.slowFrameCount = 0;
      }
    }

    const safeDt = Math.min(dt, 0.05);

    // Tight scroll tracking (dt * 20)
    this.smoothScroll += (this.targetScroll - this.smoothScroll) * Math.min(1, safeDt * 20);
    const s = this.smoothScroll;

    // Smooth pointer parallax & drag inertia
    const pLerp = Math.min(1, safeDt * 7);
    this.smoothPointerX += (this.pointerX - this.smoothPointerX) * pLerp;
    this.smoothPointerY += (this.pointerY - this.smoothPointerY) * pLerp;

    if (!this.isDragging) {
      this.dragRotY += this.dragVelY * safeDt;
      this.dragRotX += this.dragVelX * safeDt;
      const damp = Math.exp(-3.8 * safeDt);
      this.dragVelY *= damp;
      this.dragVelX *= damp;
      this.dragRotY *= Math.exp(-0.85 * safeDt);
      this.dragRotX *= Math.exp(-1.0 * safeDt);
    }
    this.dragRotX = THREE.MathUtils.clamp(this.dragRotX, -0.45, 0.55);

    if (this.pulseEnergy > 0.001) {
      this.pulseEnergy = Math.max(0, this.pulseEnergy - safeDt * 2.0);
    }

    // Snappy horizontal rig glide (dt * 12) + clean framing clearance
    const targetX = this.computeRigTargetX(s);
    const rigLerp = Math.min(1, safeDt * 12);
    this.rigGroup.position.x += (targetX - this.rigGroup.position.x) * rigLerp;
    this.rigGroup.position.y = -0.06 + Math.sin(elapsed * 0.75) * 0.018;

    // Architectural 3/4 rotation angle:
    // Gently turns so the screens, avatar, and morphing furniture stay 100% readable on both left & right sides!
    const baseRotY = targetX >= 0 ? -0.68 : 0.62;
    const targetRotY = baseRotY + this.dragRotY + this.smoothPointerX * 0.14;
    const targetRotX = 0.03 + this.dragRotX - this.smoothPointerY * 0.05;

    this.dioramaGroup.rotation.y += (targetRotY - this.dioramaGroup.rotation.y) * rigLerp;
    this.dioramaGroup.rotation.x += (targetRotX - this.dioramaGroup.rotation.x) * rigLerp;

    const desiredScale = this.isDesktop ? 0.9 : 0.76;
    this.rigGroup.scale.setScalar(desiredScale);

    // Apply continuous 3-stage scroll morphing & dynamic mood lighting
    this.applyMorphState(s, elapsed);

    this.dustMat.uniforms.uTime.value = elapsed;

    this.renderer.render(this.scene, this.camera);
  }

  private projectLocalPoint(
    parent: THREE.Object3D,
    lx: number,
    ly: number,
    lz: number,
    out: { x: number; y: number }
  ): void {
    this.scratchVecA.set(lx, ly, lz);
    parent.localToWorld(this.scratchVecA);
    this.scratchVecA.project(this.camera);
    out.x = (this.scratchVecA.x * 0.5 + 0.5) * this.cachedViewportW;
    out.y = (-this.scratchVecA.y * 0.5 + 0.5) * this.cachedViewportH;
  }

  public getCalloutAnchors(): {
    w1: number;
    w2: number;
    w3: number;
    rigSide: number;
    avatar: { x: number; y: number };
  } {
    this.rigGroup.updateMatrixWorld(true);
    this.calloutState.w1 = this.curW1;
    this.calloutState.w2 = this.curW2;
    this.calloutState.w3 = this.curW3;
    this.calloutState.rigSide = this.rigGroup.position.x >= 0 ? 1 : -1;

    // Live point directly above avatar's shoulder/head (moves seamlessly standing -> seated -> couch!)
    this.projectLocalPoint(this.headGroup, 0.04, 0.24, 0.0, this.calloutState.avatar);

    return this.calloutState;
  }

  public getDrawCalls(): number {
    return this.renderer.info.render.calls;
  }

  public dispose(): void {
    this.walnutTex.dispose();
    this.couchFabricTex.dispose();
    this.beanFabricTex.dispose();
    this.aluminumRoughTex.dispose();
    this.macbookTex.dispose();
    this.mobileCardTex.dispose();
    this.ultrawideTex.dispose();
    this.verticalCodeTex.dispose();
    this.movieTex.dispose();
    this.envRT.dispose();

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.LineSegments) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
    this.renderer.dispose();
  }
}
