import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';

const FARM_REGIONS = [
  { name: '晨雾田园区', color: 0xD4E6B3, center: { x: -15, z: -15 } },
  { name: '风车磨坊旁', color: 0xE8D5A3, center: { x: 15, z: -15 } },
  { name: '星光湖畔区', color: 0xB3D4E6, center: { x: 0, z: 15 } },
  { name: '老面包的果园', color: 0xE6C3B3, center: { x: -25, z: 10 } },
  { name: '秘密隧道入口', color: 0xC3B3E6, center: { x: 25, z: 10 } },
];

const AVATAR_ICONS = {
  '兔子村民': { icon: '🐰', color: 0xF5E6D3 },
  '小熊村民': { icon: '🐻', color: 0xC17B4E },
  '狐狸村民': { icon: '🦊', color: 0xE87D2F },
  '经典农场主': { icon: '🧑‍🌾', color: 0x8B7355 },
  '神秘稻草人': { icon: '🎭', color: 0xC4A45A },
  '猫咪旅人': { icon: '🐱', color: 0x9E9E9E },
};

class FarmScene {
  constructor() {
    this.scene = new THREE.Scene();
    this.houseMeshes = new Map();
    this.trees = [];
    this.isNight = false;
    this.weather = 'clear';
    this.petalParticles = null;
    this.rainParticles = null;
    this.clock = new THREE.Clock();
    this.windmillBlades = null;
    this.wheatStalks = [];
    this.lamps = [];
    this.moonGroup = null;
    this._lastMoonDay = '';
    this.interactables = [];
    this.clickables = [];
    this.onInteract = null;

    this.initRenderer();
    this.initCamera();
    this.initLights();
    this.createGround();
    this.createSky();
    this.createCentralStatue();
    this.createSecretGarden();
    this.createTrees();
    this.createOrchard();
    this.createZoo();
    this.createLake();
    this.createWindmill();
    this.createWishingWell();
    this.createSwing();
    this.createWheatField();
    this.createPaths();
    this.createClouds();
    this.createLamps();
    this.createMoon();
    this.initControls();
    this.setupInteraction();

    window.addEventListener('resize', () => this.onResize());
    this.animate();
  }

  initRenderer() {
    this.renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('farm-canvas'), antialias: true, alpha: false });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
  }

  initCamera() {
    this.camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.5, 200);
    this.camera.position.set(30, 25, 35);
    this.camera.lookAt(0, 0, 0);
  }

  initControls() {
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 0, 0);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 5;
    this.controls.maxDistance = 80;
    this.controls.maxPolarAngle = Math.PI / 2.2;
    this.controls.minPolarAngle = 0.3;
    this.controls.update();
  }

  initLights() {
    this.ambientLight = new THREE.AmbientLight(0xffeedd, 0.6);
    this.scene.add(this.ambientLight);
    this.sunLight = new THREE.DirectionalLight(0xfff5e0, 2.5);
    this.sunLight.position.set(30, 40, 20);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 0.5;
    this.sunLight.shadow.camera.far = 150;
    this.sunLight.shadow.camera.left = -50;
    this.sunLight.shadow.camera.right = 50;
    this.sunLight.shadow.camera.top = 50;
    this.sunLight.shadow.camera.bottom = -50;
    this.sunLight.shadow.bias = -0.0001;
    this.scene.add(this.sunLight);
    this.hemiLight = new THREE.HemisphereLight(0x87CEEB, 0x4a7c3f, 0.4);
    this.scene.add(this.hemiLight);
  }

  createGround() {
    const geo = new THREE.PlaneGeometry(100, 100);
    const mat = new THREE.MeshStandardMaterial({ color: 0x7EBF5C, roughness: 0.8, metalness: 0.0 });
    const ground = new THREE.Mesh(geo, mat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);
    for (let i = 0; i < FARM_REGIONS.length; i++) {
      const r = FARM_REGIONS[i];
      const rg = new THREE.CircleGeometry(8, 32);
      const rm = new THREE.MeshStandardMaterial({ color: r.color, roughness: 0.9, opacity: 0.25, transparent: true, depthWrite: false });
      const rmesh = new THREE.Mesh(rg, rm);
      rmesh.rotation.x = -Math.PI / 2;
      rmesh.position.set(r.center.x, 0.01, r.center.z);
      rmesh.receiveShadow = true;
      this.scene.add(rmesh);
    }
  }

  createSky() {
    const geo = new THREE.SphereGeometry(60, 32, 32);
    const mat = new THREE.ShaderMaterial({
      uniforms: { topColor: { value: new THREE.Color(0x87CEEB) }, bottomColor: { value: new THREE.Color(0xE0F0FF) }, offset: { value: 20 }, exponent: { value: 0.4 } },
      vertexShader: 'varying vec3 vWorldPosition; void main() { vec4 worldPosition = modelMatrix * vec4(position, 1.0); vWorldPosition = worldPosition.xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 topColor; uniform vec3 bottomColor; uniform float offset; uniform float exponent; varying vec3 vWorldPosition; void main() { float h = normalize(vWorldPosition + offset).y; gl_FragColor = vec4(mix(bottomColor, topColor, max(pow(max(h, 0.0), exponent), 0.0)), 1.0); }',
      side: THREE.BackSide,
    });
    this.sky = new THREE.Mesh(geo, mat);
    this.scene.add(this.sky);
  }

  createCentralStatue() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.5, 2.5, 16), new THREE.MeshStandardMaterial({ color: 0xD4A04A, roughness: 0.4 }));
    body.position.y = 1.25; body.castShadow = true; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(1.0, 24, 24), new THREE.MeshStandardMaterial({ color: 0xE8B960, roughness: 0.3 }));
    head.position.y = 3.0; head.scale.set(1, 0.8, 1); head.castShadow = true; g.add(head);
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 0.6, 16), new THREE.MeshStandardMaterial({ color: 0x8B6914, roughness: 0.5 }));
    hat.position.y = 3.6; hat.castShadow = true; g.add(hat);
    const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.5, 0.8, 12), new THREE.MeshStandardMaterial({ color: 0x8B6914, roughness: 0.5 }));
    hatTop.position.y = 4.2; hatTop.castShadow = true; g.add(hatTop);
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x2c1810, roughness: 0.1 });
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), eyeMat)).position.set(-0.35, 3.1, 0.85);
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), eyeMat)).position.set(0.35, 3.1, 0.85);
    const smile = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.04, 8, 8, Math.PI), eyeMat);
    smile.position.set(0, 2.85, 0.85); smile.rotation.z = Math.PI; g.add(smile);
    this.centralStatue = g; this.centralStatue.position.set(0, 0, 0); this.scene.add(g);
    this.statueGlow = new THREE.Mesh(new THREE.SphereGeometry(1.8, 32, 32), new THREE.MeshBasicMaterial({ color: 0xFFE082, transparent: true, opacity: 0.15, depthWrite: false }));
    this.statueGlow.position.set(0, 2.0, 0); this.scene.add(this.statueGlow);
  }

  createSecretGarden() {
    const g = new THREE.Group(); g.position.set(-35, 0, 15);
    const m = new THREE.MeshStandardMaterial({ color: 0x5D4037, roughness: 0.6 });
    const f = new THREE.Mesh(new THREE.BoxGeometry(3, 4, 0.3), m); f.position.y = 2; f.castShadow = true; g.add(f);
    const a = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.15, 8, 16, Math.PI), m); a.position.y = 4; a.rotation.z = Math.PI; g.add(a);
    for (let i = 0; i < 15; i++) {
      const v = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5 + Math.random() * 2, 6), new THREE.MeshStandardMaterial({ color: 0x4A7C3F, roughness: 0.9 }));
      v.position.set((Math.random() - 0.5) * 2.8, Math.random() * 4, (Math.random() - 0.5) * 0.3);
      v.rotation.z = (Math.random() - 0.5) * 0.5; v.rotation.x = (Math.random() - 0.5) * 0.5; g.add(v);
    }
    this.gardenLock = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 8), new THREE.MeshStandardMaterial({ color: 0xFFD700, roughness: 0.2, metalness: 0.8, emissive: 0xFFD700, emissiveIntensity: 0.3 }));
    this.gardenLock.position.set(0, 2.5, 0.2); g.add(this.gardenLock);
    this.secretGarden = g; this.scene.add(g);
  }

  createTrees() {
    const tMat = new THREE.MeshStandardMaterial({ color: 0x8B6914, roughness: 0.8 });
    const lColors = [0x4CAF50, 0x388E3C, 0x2E7D32, 0x66BB6A, 0x81C784];
    for (let i = 0; i < 150; i++) {
      const x = (Math.random() - 0.5) * 85, z = (Math.random() - 0.5) * 85;
      if (Math.abs(x) < 4 && Math.abs(z) < 4) continue;
      if (Math.sqrt((x + 10) ** 2 + (z + 25) ** 2) < 6.5) continue;
      if (Math.abs(x - 8) < 5 && Math.abs(z + 22) < 4) continue;
      let near = false;
      for (const [_, h] of this.houseMeshes) { if (Math.sqrt((x - h.position.x) ** 2 + (z - h.position.z) ** 2) < 3) { near = true; break; } }
      if (near) continue;
      const tree = new THREE.Group();
      const th = 1.5 + Math.random() * 2;
      const tk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, th, 8), tMat);
      tk.position.y = th / 2; tk.castShadow = true; tk.receiveShadow = true; tree.add(tk);
      const lMat = new THREE.MeshStandardMaterial({ color: lColors[Math.floor(Math.random() * lColors.length)], roughness: 0.7 });
      for (let j = 0; j < 2 + Math.floor(Math.random() * 2); j++) {
        const l = new THREE.Mesh(new THREE.ConeGeometry(0.8 - j * 0.2, 1.2 - j * 0.2, 8), lMat);
        l.position.y = th + j * 0.8; l.castShadow = true; l.receiveShadow = true; tree.add(l);
      }
      tree.position.set(x, 0, z); tree.rotation.y = Math.random() * Math.PI * 2;
      this.scene.add(tree); this.trees.push(tree);
    }
  }

  createOrchard() {
    const orchard = new THREE.Group();
    orchard.position.set(-30, 0, -10);

    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(9, 32),
      new THREE.MeshStandardMaterial({ color: 0x8BC34A, roughness: 0.9 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = 0.012;
    ground.receiveShadow = true;
    orchard.add(ground);

    const fruitTypes = [
      { name: '苹果', color: 0xE53935, leaf: 0x3F8F3F },
      { name: '橙子', color: 0xFF9800, leaf: 0x388E3C },
      { name: '柠檬', color: 0xFDD835, leaf: 0x66BB6A },
      { name: '樱桃', color: 0xC62828, leaf: 0x2E7D32 },
    ];
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x795548, roughness: 0.8 });

    for (let i = 0; i < 16; i++) {
      const row = Math.floor(i / 4);
      const col = i % 4;
      const fruit = fruitTypes[row];
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.4, 8), trunkMat);
      trunk.position.y = 0.7;
      trunk.castShadow = true;
      tree.add(trunk);

      const leaves = new THREE.Mesh(
        new THREE.SphereGeometry(0.75, 14, 12),
        new THREE.MeshStandardMaterial({ color: fruit.leaf, roughness: 0.65 })
      );
      leaves.position.y = 1.65;
      leaves.scale.set(1.05, 0.85, 1.05);
      leaves.castShadow = true;
      tree.add(leaves);

      for (let j = 0; j < 6; j++) {
        const angle = (j / 6) * Math.PI * 2 + row * 0.35;
        const radius = 0.35 + (j % 2) * 0.18;
        const fruitMesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.08, 8, 8),
          new THREE.MeshStandardMaterial({ color: fruit.color, roughness: 0.4 })
        );
        fruitMesh.position.set(Math.cos(angle) * radius, 1.55 + (j % 3) * 0.15, Math.sin(angle) * radius);
        tree.add(fruitMesh);
      }

      tree.position.set(-4.5 + col * 3, 0, -4.5 + row * 3);
      tree.userData = { type: 'orchardTree', treeId: i + 1, treeType: fruit.name };
      orchard.add(tree);
      this.interactables.push(tree);
    }

    this._addSimpleSign(orchard, '果园', -7.5, 0, 7.5);
    this.scene.add(orchard);
  }

  createZoo() {
    const zoo = new THREE.Group();
    zoo.position.set(35, 0, -18);
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(10, 32),
      new THREE.MeshStandardMaterial({ color: 0xD7C38A, roughness: 0.9 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = 0.012;
    ground.receiveShadow = true;
    zoo.add(ground);

    const fenceMat = new THREE.MeshStandardMaterial({ color: 0x6D4C41, roughness: 0.7 });
    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * Math.PI * 2;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.2, 6), fenceMat);
      post.position.set(Math.cos(angle) * 10, 0.6, Math.sin(angle) * 10);
      post.castShadow = true;
      zoo.add(post);
    }

    const animalMats = [
      new THREE.MeshStandardMaterial({ color: 0xF5F5F5, roughness: 0.5 }),
      new THREE.MeshStandardMaterial({ color: 0x8D6E63, roughness: 0.5 }),
      new THREE.MeshStandardMaterial({ color: 0xFFC107, roughness: 0.5 }),
      new THREE.MeshStandardMaterial({ color: 0xB0BEC5, roughness: 0.5 }),
    ];
    for (let i = 0; i < 12; i++) {
      const animal = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 10), animalMats[i % animalMats.length]);
      body.scale.set(1.25, 0.75, 0.9);
      body.position.y = 0.45;
      body.castShadow = true;
      animal.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), animalMats[i % animalMats.length]);
      head.position.set(0, 0.65, 0.42);
      animal.add(head);
      const angle = (i / 12) * Math.PI * 2;
      animal.position.set(Math.cos(angle) * (3 + (i % 3)), 0, Math.sin(angle) * (3 + (i % 3)));
      animal.rotation.y = angle + Math.PI / 2;
      zoo.add(animal);
    }

    this._addSimpleSign(zoo, '动物乐园', -5, 0, -8.5);
    this.scene.add(zoo);
  }

  createLake() {
    const lake = new THREE.Group();
    lake.position.set(-10, 0, -25);
    const water = new THREE.Mesh(
      new THREE.CircleGeometry(5, 40),
      new THREE.MeshStandardMaterial({ color: 0x4A90D9, roughness: 0.25, metalness: 0.2, transparent: true, opacity: 0.82 })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.025;
    lake.add(water);

    const shore = new THREE.Mesh(
      new THREE.RingGeometry(5, 5.5, 40),
      new THREE.MeshStandardMaterial({ color: 0xC4A882, roughness: 0.85 })
    );
    shore.rotation.x = -Math.PI / 2;
    shore.position.y = 0.015;
    lake.add(shore);

    for (let i = 0; i < 3; i++) {
      const swan = new THREE.Group();
      const white = new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.35 });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), white);
      body.scale.set(1, 0.55, 1.45);
      body.position.y = 0.12;
      swan.add(body);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.42, 8), white);
      neck.position.set(0, 0.32, 0.25);
      neck.rotation.x = -0.55;
      swan.add(neck);
      const angle = (i / 3) * Math.PI * 2;
      swan.position.set(Math.cos(angle) * 2.5, 0.04, Math.sin(angle) * 2.2);
      swan.rotation.y = angle;
      lake.add(swan);
    }

    this._addSimpleSign(lake, '星光湖', 5.5, 0, 3.5);
    this.scene.add(lake);
  }

  createWindmill() {
    const windmill = new THREE.Group();
    windmill.position.set(16, 0, -14);
    const baseMat = new THREE.MeshStandardMaterial({ color: 0xE8D5A3, roughness: 0.7 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xB55335, roughness: 0.65 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.6, 4.2, 8), baseMat);
    base.position.y = 2.1;
    base.castShadow = true;
    windmill.add(base);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.45, 1.1, 8), roofMat);
    roof.position.y = 4.75;
    roof.castShadow = true;
    windmill.add(roof);

    this.windmillBlades = new THREE.Group();
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0xFFF8E7, roughness: 0.45 });
    for (let i = 0; i < 4; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.8, 0.08), bladeMat);
      blade.position.y = 0.9;
      blade.rotation.z = (i * Math.PI) / 2;
      this.windmillBlades.add(blade);
    }
    this.windmillBlades.position.set(0, 3.35, 1.23);
    windmill.add(this.windmillBlades);
    this.scene.add(windmill);
  }

  createWishingWell() {
    const well = new THREE.Group();
    well.position.set(-3, 0, -3);
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x9E9E9E, roughness: 0.8 });
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.9, 0.8, 18), stoneMat);
    rim.position.y = 0.4;
    rim.castShadow = true;
    well.add(rim);
    const water = new THREE.Mesh(
      new THREE.CircleGeometry(0.62, 18),
      new THREE.MeshStandardMaterial({ color: 0x5CAFE8, roughness: 0.25, transparent: true, opacity: 0.8 })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.82;
    well.add(water);
    well.userData = { type: 'wishingWell' };
    this.interactables.push(well);
    this.scene.add(well);
  }

  createSwing() {
    const swing = new THREE.Group();
    swing.position.set(28, 0, 25);
    const wood = new THREE.MeshStandardMaterial({ color: 0x795548, roughness: 0.7 });
    const leaf = new THREE.MeshStandardMaterial({ color: 0x4CAF50, roughness: 0.6 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.42, 4, 8), wood);
    trunk.position.y = 2;
    trunk.castShadow = true;
    swing.add(trunk);
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(1.6, 14, 12), leaf);
    canopy.position.y = 4.1;
    canopy.scale.set(1.1, 0.72, 1.1);
    canopy.castShadow = true;
    swing.add(canopy);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.1, 0.1), wood);
    topBar.position.y = 3.2;
    swing.add(topBar);
    [-0.42, 0.42].forEach((x) => {
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.55, 6), new THREE.MeshStandardMaterial({ color: 0xD4A04A, roughness: 0.8 }));
      rope.position.set(x, 2.35, 0);
      swing.add(rope);
    });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.28), wood);
    seat.position.y = 1.55;
    swing.add(seat);
    swing.userData = { type: 'swing' };
    this.interactables.push(swing);
    this.scene.add(swing);
  }

  createWheatField() {
    const wheat = new THREE.Group();
    wheat.position.set(8, 0, -22);
    const mat = new THREE.MeshStandardMaterial({ color: 0xD6A632, roughness: 0.8 });
    for (let i = 0; i < 100; i++) {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.7 + Math.random() * 0.4, 5), mat);
      stalk.position.set((Math.random() - 0.5) * 10, 0.35, (Math.random() - 0.5) * 6);
      stalk.rotation.z = (Math.random() - 0.5) * 0.18;
      wheat.add(stalk);
      this.wheatStalks.push(stalk);
    }
    this.scene.add(wheat);
  }

  createPaths() {
    const pathMat = new THREE.MeshStandardMaterial({ color: 0xD4A04A, roughness: 0.9 });
    const points = [
      [0, 0, -30],
      [-30, -10, 22],
      [35, -18, 25],
      [16, -14, 18],
    ];
    for (const [x, z, length] of points) {
      const path = new THREE.Mesh(new THREE.PlaneGeometry(1.3, length), pathMat);
      path.rotation.x = -Math.PI / 2;
      path.position.set(x / 2, 0.018, z / 2);
      path.rotation.z = Math.atan2(x, z);
      path.receiveShadow = true;
      this.scene.add(path);
    }
  }

  createClouds() {
    this.clouds = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.6, transparent: true, opacity: 0.85 });
    for (let i = 0; i < 8; i++) {
      const cloud = new THREE.Group();
      for (let j = 0; j < 4; j++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.65 + Math.random() * 0.25, 10, 8), mat);
        puff.position.set(j * 0.55, Math.random() * 0.25, (Math.random() - 0.5) * 0.4);
        cloud.add(puff);
      }
      cloud.position.set(-35 + i * 10, 14 + Math.random() * 6, -20 + Math.random() * 40);
      this.clouds.add(cloud);
    }
    this.scene.add(this.clouds);
  }

  createLamps() {
    const mat = new THREE.MeshStandardMaterial({ color: 0x5D4037, roughness: 0.6 });
    for (const [x, z] of [[-6, -6], [6, -6], [-6, 6], [6, 6], [0, -12], [0, 12]]) {
      const lamp = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 2.2, 8), mat);
      pole.position.y = 1.1;
      lamp.add(pole);
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 12, 8),
        new THREE.MeshStandardMaterial({ color: 0xFFE082, emissive: 0xFFE082, emissiveIntensity: 0.6 })
      );
      bulb.position.y = 2.25;
      lamp.add(bulb);
      lamp.position.set(x, 0, z);
      this.lamps.push(lamp);
      this.scene.add(lamp);
    }
  }

  createMoon() {
    this.moonGroup = new THREE.Group();
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(1.1, 24, 16),
      new THREE.MeshBasicMaterial({ color: 0xFFF6C4 })
    );
    moon.position.set(0, 0, 0);
    this.moonGroup.add(moon);
    this.moonGroup.position.set(-18, 24, -32);
    this.moonGroup.visible = false;
    this.scene.add(this.moonGroup);
  }

  setupInteraction() {
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.renderer.domElement.addEventListener('click', (event) => {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(this.interactables, true);
      if (!hits.length) return;
      let obj = hits[0].object;
      while (obj && !obj.userData.type) obj = obj.parent;
      if (obj && obj.userData.type && this.onInteract) {
        this.onInteract(obj.userData.type, obj.userData);
      }
    });
  }

  _addSimpleSign(parent, label, x, y, z) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFF8E7';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#C17B4E';
    ctx.lineWidth = 5;
    ctx.strokeRect(3, 3, canvas.width - 6, canvas.height - 6);
    ctx.fillStyle = '#4A3728';
    ctx.font = 'bold 32px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, canvas.width / 2, canvas.height / 2);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Group();
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.065, 1.8, 8),
      new THREE.MeshStandardMaterial({ color: 0x8B6914, roughness: 0.65 })
    );
    post.position.y = 0.9;
    sign.add(post);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 0.48, 0.05),
      new THREE.MeshStandardMaterial({ map: texture, roughness: 0.5 })
    );
    board.position.y = 1.85;
    sign.add(board);
    sign.position.set(x, y, z);
    parent.add(sign);
  }

addHouse(user, houseData) {
    if (this.houseMeshes.has(user.id)) return;

    const houseGroup = new THREE.Group();
    const style = houseData.house_style || '温馨小木屋';
    const seed = user.id * 137;

    const styles = {
      '温馨小木屋': {
        bodyColor: 0xC17B4E, roofColor: 0x8B4513, scale: 1.0, roofType: 'cone',
        bodyW: 1.2, bodyH: 1.0, bodyD: 1.2, roofH: 0.7,
      },
      '红砖小屋': {
        bodyColor: 0xC0392B, roofColor: 0x7B241C, scale: 1.0, roofType: 'sloped',
        bodyW: 1.2, bodyH: 1.1, bodyD: 1.0, roofH: 0.7,
      },
      '白墙蓝顶': {
        bodyColor: 0xF5F5F5, roofColor: 0x3498DB, scale: 1.0, roofType: 'cone',
        bodyW: 1.1, bodyH: 1.1, bodyD: 1.1, roofH: 0.8,
      },
      '带烟囱的石屋': {
        bodyColor: 0x9E9E9E, roofColor: 0x616161, scale: 1.05, roofType: 'cone',
        bodyW: 1.3, bodyH: 1.0, bodyD: 1.3, roofH: 0.65,
      },
      '蘑菇小屋': {
        bodyColor: 0xF0D5B0, roofColor: 0xE74C3C, scale: 0.9, roofType: 'dome',
        bodyW: 1.0, bodyH: 0.8, bodyD: 1.0, roofH: 0.8,
      },
      '童话塔楼': {
        bodyColor: 0xFAD7A1, roofColor: 0x6C3483, scale: 1.0, roofType: 'spire',
        bodyW: 0.9, bodyH: 1.5, bodyD: 0.9, roofH: 1.0,
      },
      '带小花园的农舍': {
        bodyColor: 0xE8D5A3, roofColor: 0xC17B4E, scale: 1.0, roofType: 'cone',
        bodyW: 1.3, bodyH: 1.0, bodyD: 1.3, roofH: 0.7,
      },
    };

    const s = styles[style] || styles['温馨小木屋'];
    const bw = s.bodyW * s.scale, bh = s.bodyH * s.scale, bd = s.bodyD * s.scale;

    // Body
    const bodyGeo = new THREE.BoxGeometry(bw, bh, bd);
    const bodyMat = new THREE.MeshStandardMaterial({ color: s.bodyColor, roughness: 0.6 });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = bh / 2;
    body.castShadow = true; body.receiveShadow = true;
    houseGroup.add(body);

    // Roof
    const roofColor = s.roofColor;
    const roofMat = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.7 });
    if (s.roofType === 'cone') {
      const roof = new THREE.Mesh(new THREE.ConeGeometry(bw * 0.85, s.roofH * s.scale, 4), roofMat);
      roof.position.y = bh + s.roofH * s.scale / 2;
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = true;
      houseGroup.add(roof);
    } else if (s.roofType === 'sloped') {
      const roofShape = new THREE.Shape();
      roofShape.moveTo(-bw * 0.65, 0); roofShape.lineTo(0, s.roofH * s.scale); roofShape.lineTo(bw * 0.65, 0);
      const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: bd * 1.1, bevelEnabled: false });
      const roof = new THREE.Mesh(roofGeo, roofMat);
      roof.position.set(0, bh, -bd * 0.55);
      roof.castShadow = true;
      houseGroup.add(roof);
    } else if (s.roofType === 'dome') {
      const roof = new THREE.Mesh(new THREE.SphereGeometry(bw * 0.6, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2), roofMat);
      roof.position.y = bh;
      roof.scale.set(1.2, 0.7, 1.2);
      roof.castShadow = true;
      houseGroup.add(roof);
      // White dots on mushroom
      if (style === '蘑菇小屋') {
        for (let i = 0; i < 6; i++) {
          const dot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6),
            new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.3 }));
          dot.position.set((Math.random() - 0.5) * 0.8, bh + Math.random() * 0.4, (Math.random() - 0.5) * 0.8);
          houseGroup.add(dot);
        }
      }
    } else if (s.roofType === 'spire') {
      const roof = new THREE.Mesh(new THREE.ConeGeometry(bw * 0.55, s.roofH * s.scale, 6), roofMat);
      roof.position.y = bh + s.roofH * s.scale / 2;
      roof.castShadow = true;
      houseGroup.add(roof);
      // Flag on top
      const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 6),
        new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.5 }));
      flagPole.position.y = bh + s.roofH * s.scale + 0.15;
      houseGroup.add(flagPole);
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.12),
        new THREE.MeshStandardMaterial({ color: 0xE74C3C, roughness: 0.4, side: THREE.DoubleSide }));
      flag.position.set(0.1, bh + s.roofH * s.scale + 0.2, 0);
      flag.rotation.y = 0.3;
      houseGroup.add(flag);
    }

    // Chimney
    if (style === '带烟囱的石屋' || style === '红砖小屋' || style === '带小花园的农舍') {
      const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.8, 8),
        new THREE.MeshStandardMaterial({ color: 0x8B4513, roughness: 0.7 }));
      chimney.position.set(bw * 0.25, bh + 0.2, bd * 0.15);
      chimney.castShadow = true;
      houseGroup.add(chimney);
    }

    // Garden flowers
    if (style === '带小花园的农舍' || style === '白墙蓝顶') {
      for (let i = 0; i < 6; i++) {
        const flower = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6),
          new THREE.MeshStandardMaterial({ color: [0xFF6B6B, 0xFFE66D, 0x4ECDC4, 0xFF8A5C, 0xA37DCF, 0xFFB7B2][i], roughness: 0.5 }));
        flower.position.set(-0.5 + i * 0.2, 0.08, bd * 0.65);
        houseGroup.add(flower);
      }
    }

    // Windows varied by style
    const windowGeo = new THREE.BoxGeometry(0.25, style === '童话塔楼' ? 0.35 : 0.25, 0.02);
    const windowMat = new THREE.MeshStandardMaterial({
      color: 0xFFE082, roughness: 0.3, emissive: 0xFFE082, emissiveIntensity: 0.2,
    });
    if (style === '童话塔楼') {
      for (let wy = 0.4; wy < bh; wy += 0.55) {
        const win = new THREE.Mesh(windowGeo, windowMat);
        win.position.set(0, wy, bd * 0.51);
        houseGroup.add(win);
      }
    } else {
      [-0.3, 0.3].forEach(wx => {
        const win = new THREE.Mesh(windowGeo, windowMat);
        win.position.set(wx, bh * 0.7, bd * 0.51);
        houseGroup.add(win);
      });
    }

    // Round window for certain styles
    if (style === '蘑菇小屋' || style === '白墙蓝顶') {
      const rWin = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.03, 8, 12),
        new THREE.MeshStandardMaterial({ color: 0xFFE082, roughness: 0.3, emissive: 0xFFE082, emissiveIntensity: 0.3 }));
      rWin.position.set(0, bh * 0.65, bd * 0.52);
      houseGroup.add(rWin);
    }

    // Door
    const doorColor = style === '白墙蓝顶' ? 0x3498DB : style === '蘑菇小屋' ? 0x8B4513 : 0x5D4037;
    const doorHeight = style === '童话塔楼' ? 0.6 : 0.5;
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.3, doorHeight, 0.05),
      new THREE.MeshStandardMaterial({ color: doorColor, roughness: 0.3 }));
    door.position.set(0, doorHeight / 2, bd * 0.51);
    houseGroup.add(door);

    const signGroup = new THREE.Group();
    const signPostGeo = new THREE.CylinderGeometry(0.05, 0.06, 1.5, 8);
    const signPostMat = new THREE.MeshStandardMaterial({ color: 0x8B6914, roughness: 0.5 });
    const signPost = new THREE.Mesh(signPostGeo, signPostMat);
    signPost.position.y = 0.75;
    signPost.castShadow = true;
    signGroup.add(signPost);

    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFF8E7';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#C17B4E';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, canvas.width - 6, canvas.height - 6);
    ctx.fillStyle = '#4A3728';
    ctx.font = 'bold 36px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const displayName = user.username.length > 6 ? user.username.slice(0, 6) + '..' : user.username;
    ctx.fillText(displayName, canvas.width / 2, canvas.height / 2 - 8);
    ctx.font = '20px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#8B7355';
    ctx.fillText('#' + (houseData.house_number || '?'), canvas.width / 2, canvas.height / 2 + 28);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    const signBoardMat = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.4 });
    const signBoardGeo = new THREE.BoxGeometry(0.7, 0.35, 0.05);
    const signBoard = new THREE.Mesh(signBoardGeo, signBoardMat);
    signBoard.position.y = 1.6;
    signGroup.add(signBoard);

    signGroup.position.set(0.8, 0, 0.6);
    signGroup.userData = { userId: user.id, username: user.username, avatar: user.avatar_type, profession: user.profession, motto: user.motto, status: user.status_message };
    houseGroup.add(signGroup);

        // Small fence around house
    const pfSize = 1.5;
    const pfWhite = new THREE.MeshStandardMaterial({ color: 0xF5F5F0, roughness: 0.4 });
    for (let fx = -pfSize; fx <= pfSize; fx += 0.5) {
      for (let side = -1; side <= 1; side += 2) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.4, 0.04), pfWhite);
        post.position.set(fx, 0.2, side * pfSize); post.castShadow = true; houseGroup.add(post);
        if (fx < pfSize) {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.025, 0.025), pfWhite);
          rail.position.set(fx + 0.25, 0.3, side * pfSize); houseGroup.add(rail);
        }
      }
      if (fx < pfSize) {
        for (let side = -1; side <= 1; side += 2) {
          const rail2 = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 0.5), pfWhite);
          rail2.position.set(side * pfSize, 0.3, fx + 0.25); houseGroup.add(rail2);
        }
      }
    }

    // Random pet
    const petType = Math.floor(Math.random() * 4);
    const pet = new THREE.Group();
    if (petType === 0) {
      // Dog
      const dMat = new THREE.MeshStandardMaterial({ color: 0xC17B4E, roughness: 0.35 });
      const bMat = new THREE.MeshStandardMaterial({ color: 0xF5DEB3, roughness: 0.35 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.14), dMat);
      body.position.y = 0.14; body.castShadow = true; pet.add(body);
      const chest = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), bMat);
      chest.position.set(0, 0.1, 0.1); pet.add(chest);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), dMat);
      head.position.set(0, 0.24, 0.14); pet.add(head);
      const snout = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), bMat);
      snout.position.set(0, 0.22, 0.2); pet.add(snout);
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.02, 4, 4),
        new THREE.MeshStandardMaterial({ color: 0x333, roughness: 0.3 }));
      nose.position.set(0, 0.22, 0.25); pet.add(nose);
      for (let e = -1; e <= 1; e += 2) {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), dMat);
        ear.position.set(e * 0.07, 0.3, 0.08); ear.scale.set(0.6, 1, 0.5); pet.add(ear);
      }
      for (let l = 0; l < 4; l++) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.025, 0.12, 6), dMat);
        leg.position.set((l < 2 ? -1 : 1) * 0.09, 0.07, (l % 2 === 0 ? -1 : 1) * 0.05); pet.add(leg);
      }
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.01, 0.15, 6), dMat);
      tail.position.set(0, 0.18, -0.1); tail.rotation.x = -1.2; tail.rotation.z = 0.3; pet.add(tail);
    } else if (petType === 1) {
      // Tiger
      const tMat = new THREE.MeshStandardMaterial({ color: 0xF57C00, roughness: 0.35 });
      const wMat = new THREE.MeshStandardMaterial({ color: 0xFFFDE7, roughness: 0.3 });
      const sMat = new THREE.MeshStandardMaterial({ color: 0x222, roughness: 0.5 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.15, 0.16), tMat);
      body.position.y = 0.14; body.castShadow = true; pet.add(body);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), wMat);
      belly.position.set(0, 0.08, 0.08); pet.add(belly);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), tMat);
      head.position.set(0, 0.25, 0.15); pet.add(head);
      for (let e = -1; e <= 1; e += 2) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.05, 4), tMat);
        ear.position.set(e * 0.07, 0.32, 0.1); ear.rotation.z = e * 0.3; pet.add(ear);
      }
      for (let s = 0; s < 6; s++) {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.18), sMat);
        stripe.position.set((Math.random() - 0.5) * 0.12, 0.09 + Math.random() * 0.1, 0); pet.add(stripe);
      }
      for (let l = 0; l < 4; l++) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.1, 6), tMat);
        leg.position.set((l < 2 ? -1 : 1) * 0.1, 0.06, (l % 2 === 0 ? -1 : 1) * 0.06); pet.add(leg);
        if (l >= 2) {
          for (let s2 = 0; s2 < 2; s2++) {
            const ls = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.06, 0.02), sMat);
            ls.position.set((l < 2 ? -1 : 1) * 0.1, 0.03 + s2 * 0.04, (l % 2 === 0 ? -1 : 1) * 0.06); pet.add(ls);
          }
        }
      }
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.008, 0.2, 6), tMat);
      tail.position.set(0, 0.17, -0.14); tail.rotation.x = -1.0; tail.rotation.z = 0.4; pet.add(tail);
    } else if (petType === 2) {
      // Ostrich
      const oMat = new THREE.MeshStandardMaterial({ color: 0x5D4037, roughness: 0.4 });
      const gMat = new THREE.MeshStandardMaterial({ color: 0xBCAAA4, roughness: 0.4 });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), oMat);
      body.scale.set(1, 0.85, 1); body.position.y = 0.25; body.castShadow = true; pet.add(body);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.4, 8), gMat);
      neck.position.set(0, 0.45, 0.03); neck.rotation.x = -0.15; pet.add(neck);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), gMat);
      head.position.set(0, 0.7, 0.1); pet.add(head);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.06, 4),
        new THREE.MeshStandardMaterial({ color: 0xFF9800, roughness: 0.3 }));
      beak.position.set(0, 0.71, 0.15); beak.rotation.x = Math.PI / 2; pet.add(beak);
      for (let w = -1; w <= 1; w += 2) {
        const wing = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), oMat);
        wing.scale.set(0.8, 0.5, 0.3); wing.position.set(w * 0.12, 0.25, 0); pet.add(wing);
      }
      for (let l = 0; l < 2; l++) {
        const thigh = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), oMat);
        thigh.position.set(l === 0 ? -0.06 : 0.06, 0.1, 0); pet.add(thigh);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.3, 6), oMat);
        leg.position.set(l === 0 ? -0.06 : 0.06, 0.05, 0); pet.add(leg);
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 0.06), oMat);
        foot.position.set(l === 0 ? -0.06 : 0.06, 0.01, 0.03); pet.add(foot);
      }
    } else {
      // Dinosaur (Stegosaurus style)
      const diMat = new THREE.MeshStandardMaterial({ color: 0x66BB6A, roughness: 0.35 });
      const di2 = new THREE.MeshStandardMaterial({ color: 0x8BC34A, roughness: 0.35 });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), diMat);
      body.scale.set(1.5, 0.75, 0.9); body.position.y = 0.16; body.castShadow = true; pet.add(body);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), di2);
      head.position.set(0, 0.2, 0.2); head.rotation.x = 0.2; pet.add(head);
      const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.08, 6), di2);
      snout.position.set(0, 0.16, 0.28); snout.rotation.x = Math.PI / 2; pet.add(snout);
      for (let s = 0; s < 5; s++) {
        const plate = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.1, 4),
          new THREE.MeshStandardMaterial({ color: 0xE53935, roughness: 0.3 }));
        plate.position.set(0, 0.28, -0.04 - s * 0.045); plate.rotation.x = -0.3; pet.add(plate);
      }
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.2, 6), diMat);
      tail.position.set(0, 0.14, -0.22); tail.rotation.x = -Math.PI / 2; pet.add(tail);
      for (let l = 0; l < 4; l++) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 6), diMat);
        leg.position.set((l < 2 ? -1 : 1) * 0.1, 0.06, (l % 2 === 0 ? -1 : 1) * 0.05); pet.add(leg);
      }
    }
    const angle = user.id * 2.4 + petType * 1.1;
    pet.position.set(Math.cos(angle) * (pfSize - 0.2), 0, Math.sin(angle) * (pfSize - 0.2));
    pet.rotation.y = angle + Math.PI / 2;
    houseGroup.add(pet);

    houseGroup.position.set(houseData.pos_x || 0, 0, houseData.pos_z || 0);
    houseGroup.userData = {
      userId: user.id,
      username: user.username,
      houseData: houseData,
      signGroup: signGroup,
      avatarType: user.avatar_type,
    };

    this.scene.add(houseGroup);
    this.houseMeshes.set(user.id, houseGroup);

    this.spawnHouseAnimation(houseGroup);
  }

  spawnHouseAnimation(group) {
    const targetY = group.position.y;
    group.position.y = -3;
    group.scale.set(0.1, 0.1, 0.1);

    const startTime = performance.now();
    const duration = 1500;

    const animate = (time) => {
      const elapsed = time - startTime;
      const t = Math.min(elapsed / duration, 1.0);
      const ease = 1 - Math.pow(1 - t, 3);
      group.position.y = -3 + (targetY + 3) * ease;
      group.scale.setScalar(0.1 + 0.9 * ease);

      if (t < 1.0) {
        requestAnimationFrame(animate);
      } else {
        group.position.y = targetY;
        group.scale.setScalar(1.0);
      }
    };
    requestAnimationFrame(animate);
  }

  focusOnHouse(userId) {
    const house = this.houseMeshes.get(userId);
    if (!house) return;
    const pos = house.position.clone();
    const targetPos = new THREE.Vector3(pos.x + 5, pos.y + 8, pos.z + 5);
    const startPos = this.camera.position.clone();
    const startTarget = this.controls.target.clone();
    const startTime = performance.now();

    const animate = (time) => {
      const elapsed = time - startTime;
      const t = Math.min(elapsed / 1200, 1.0);
      const ease = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(startPos, targetPos, ease);
      this.controls.target.lerpVectors(startTarget, pos.clone(), ease);
      this.controls.update();
      if (t < 1.0) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }

  flyTo(x, y, z) {
    const targetLook = new THREE.Vector3(x, 0, z);
    const targetPos = new THREE.Vector3(x + 8, y + 12, z + 8);
    const startPos = this.camera.position.clone();
    const startTarget = this.controls.target.clone();
    const startTime = performance.now();

    const animate = (time) => {
      const t = Math.min((time - startTime) / 1500, 1);
      const ease = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(startPos, targetPos, ease);
      this.controls.target.lerpVectors(startTarget, targetLook, ease);
      this.controls.update();
      if (t < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }




  focusOnHouse(userId) {
    const house = this.houseMeshes.get(userId);
    if (!house) return;
    const pos = house.position.clone();
    const targetPos = new THREE.Vector3(pos.x + 5, pos.y + 8, pos.z + 5);
    const startPos = this.camera.position.clone();
    const startTarget = this.controls.target.clone();
    const startTime = performance.now();

    const animate = (time) => {
      const elapsed = time - startTime;
      const t = Math.min(elapsed / 1200, 1.0);
      const ease = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(startPos, targetPos, ease);
      this.controls.target.lerpVectors(startTarget, pos.clone(), ease);
      this.controls.update();
      if (t < 1.0) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }

  flyTo(x, y, z) {
    const targetLook = new THREE.Vector3(x, 0, z);
    const targetPos = new THREE.Vector3(x + 8, y + 12, z + 8);
    const startPos = this.camera.position.clone();
    const startTarget = this.controls.target.clone();
    const startTime = performance.now();

    const animate = (time) => {
      const t = Math.min((time - startTime) / 1500, 1);
      const ease = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(startPos, targetPos, ease);
      this.controls.target.lerpVectors(startTarget, targetLook, ease);
      this.controls.update();
      if (t < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }

  updateDayNight() {
    const cycleMinutes = 30;
    const elapsedMs = Date.now() % (cycleMinutes * 60000);
    const halfCycle = cycleMinutes * 30000;
    const isNight = elapsedMs > halfCycle;

    if (isNight !== this.isNight) {
      this.isNight = isNight;
      if (isNight) {
        this.ambientLight.intensity = 0.5;
        this.ambientLight.color.set(0x445577);
        this.sunLight.intensity = 0.4;
        this.sunLight.color.set(0x8899cc);
        this.hemiLight.intensity = 0.2;
        this.sky.material.uniforms.topColor.value.set(0x1a1a3e);
        this.sky.material.uniforms.bottomColor.value.set(0x2a2a4e);
        this.renderer.toneMappingExposure = 0.85;
        if (!this.stars) this.createStars();
        this.stars.visible = true;
        if (this.statueGlow) this.statueGlow.material.opacity = 0.35;
      } else {
        this._setDayLighting();
      }
    }
  }

  _setDayLighting() {
    this.ambientLight.intensity = 0.6;
    this.ambientLight.color.set(0xffeedd);
    this.sunLight.intensity = 2.5;
    this.sunLight.color.set(0xfff5e0);
    this.hemiLight.intensity = 0.4;
    this.sky.material.uniforms.topColor.value.set(0x87CEEB);
    this.sky.material.uniforms.bottomColor.value.set(0xE0F0FF);
    this.renderer.toneMappingExposure = 1.0;
    if (this.stars) this.stars.visible = false;
    if (this.statueGlow) this.statueGlow.material.opacity = 0.15;
    if (this.rainParticles) {
      this.scene.remove(this.rainParticles);
      this.rainParticles = null;
      this.weather = 'clear';
    }
  }

  createStars() {
    const starsGeo = new THREE.BufferGeometry();
    const starCount = 500;
    const positions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount * 3; i += 3) {
      positions[i] = (Math.random() - 0.5) * 80;
      positions[i + 1] = 20 + Math.random() * 30;
      positions[i + 2] = (Math.random() - 0.5) * 80;
    }
    starsGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const starsMat = new THREE.PointsMaterial({
      color: 0xFFFFFF,
      size: 0.15,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    });
    this.stars = new THREE.Points(starsGeo, starsMat);
    this.scene.add(this.stars);
  }

  triggerPetals() {
    const count = 150;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const velocities = [];
    for (let i = 0; i < count * 3; i += 3) {
      positions[i] = (Math.random() - 0.5) * 60;
      positions[i + 1] = 15 + Math.random() * 20;
      positions[i + 2] = (Math.random() - 0.5) * 60;
      velocities.push({
        vx: (Math.random() - 0.5) * 2,
        vy: -0.5 - Math.random() * 1.5,
        vz: (Math.random() - 0.5) * 2,
        rotSpeed: (Math.random() - 0.5) * 0.1,
      });
    }
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const colors = [0xFFB7B2, 0xFFDAC1, 0xE2F0CB, 0xB5EAD7, 0xFFC6FF, 0xFFF1C1];
    const mat = new THREE.PointsMaterial({
      color: colors[Math.floor(Math.random() * colors.length)],
      size: 0.4,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    this.petalParticles = new THREE.Points(geo, mat);
    this.petalParticles.userData = { velocities, birthTime: performance.now(), lifespan: 8000 };
    this.scene.add(this.petalParticles);
  }

  triggerRain() {
    if (this.rainParticles) return;
    this.weather = 'rain';

    const count = 300;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    this.rainVelocities = [];
    for (let i = 0; i < count * 3; i += 3) {
      positions[i] = (Math.random() - 0.5) * 60;
      positions[i + 1] = 2 + Math.random() * 25;
      positions[i + 2] = (Math.random() - 0.5) * 60;
      this.rainVelocities.push(-2 - Math.random() * 3);
    }
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xAACCFF,
      size: 0.15,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
    });
    this.rainParticles = new THREE.Points(geo, mat);
    this.scene.add(this.rainParticles);

    this.ambientLight.intensity = 0.4;
    this.sunLight.intensity = 0.8;
    this.sky.material.uniforms.topColor.value.set(0x8899AA);
    this.sky.material.uniforms.bottomColor.value.set(0xBBCCDD);
  }

  stopRain() {
    if (this.rainParticles) {
      this.scene.remove(this.rainParticles);
      this.rainParticles = null;
      this.weather = 'clear';
      this.updateDayNight();
    }
  }

  updateWeather() {
    if (this.petalParticles) {
      const data = this.petalParticles.userData;
      const positions = this.petalParticles.geometry.attributes.position.array;
      const vel = data.velocities;
      for (let i = 0; i < positions.length; i += 3) {
        positions[i] += vel[i / 3].vx * 0.02;
        positions[i + 1] += vel[i / 3].vy * 0.03;
        positions[i + 2] += vel[i / 3].vz * 0.02;
        if (positions[i + 1] < -2) positions[i + 1] = 20;
      }
      this.petalParticles.geometry.attributes.position.needsUpdate = true;
      if (performance.now() - data.birthTime > data.lifespan) {
        this.scene.remove(this.petalParticles);
        this.petalParticles = null;
      }
    }

    if (this.rainParticles) {
      const positions = this.rainParticles.geometry.attributes.position.array;
      for (let i = 0; i < positions.length; i += 3) {
        positions[i + 1] += this.rainVelocities[i / 3] * 0.05;
        if (positions[i + 1] < -2) {
          positions[i + 1] = 25;
          positions[i] = (Math.random() - 0.5) * 60;
          positions[i + 2] = (Math.random() - 0.5) * 60;
        }
      }
      this.rainParticles.geometry.attributes.position.needsUpdate = true;
    }
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    const dt = Math.min(this.clock.getDelta(), 0.1);

    this.controls.update();
    this.updateDayNight();
    this.updateWeather();

    if (this.clouds) {
      for (const cloud of this.clouds.children) {
        cloud.position.x += 0.01;
        if (cloud.position.x > 45) cloud.position.x = -45;
      }
    }

    if (this.centralStatue) {
      this.centralStatue.rotation.y += 0.003;
    }

    if (this.windmillBlades) {
      this.windmillBlades.rotation.z += 0.018;
    }

    for (const stalk of this.wheatStalks) {
      stalk.rotation.z += Math.sin(Date.now() * 0.002 + stalk.position.x) * 0.0004;
    }

    if (this.statueGlow) {
      this.statueGlow.material.opacity = 0.15 + Math.sin(Date.now() * 0.001) * 0.05;
    }


    if (this.secretGarden && this.gardenLock) {
      this.gardenLock.material.emissiveIntensity = 0.3 + Math.sin(Date.now() * 0.002) * 0.2;
    }


    for (const [_, house] of this.houseMeshes) {
    }

    
    this.renderer.render(this.scene, this.camera);
  }

  onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  setLowQuality() {
    this.renderer.setPixelRatio(1);
    this.renderer.shadowMap.enabled = false;
  }

  setHighQuality() {
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
  }




  setLowQuality() { this.renderer.setPixelRatio(1); this.renderer.shadowMap.enabled = false; }

  setHighQuality() { this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); this.renderer.shadowMap.enabled = true; }

}

export { FarmScene, AVATAR_ICONS };
