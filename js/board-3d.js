// เอ็นจิน 3D แท้ด้วย Three.js สำหรับบอร์ดเกมนิราศภูเขาทอง
// รองรับ: กระดานเกาะ 3D 32 ช่อง (แปะภาพจริง), เจดีย์ภูเขาทอง 3D, บ้าน 3D 1-4 หลัง, ตัวละคร 3D จิบิ 6 แบบ, OrbitControls 360° และคลิกช่องดูโฉนด
window.Board3D = (() => {
  const CHARACTER_CATALOG = [
    { id: "sunthorn", label: "🙏 สุนทรภู่", color: "#e67e22" },
    { id: "explorer", label: "🧳 นักเดินทาง", color: "#d49b38" },
    { id: "cat", label: "🐱 แมวส้ม", color: "#f39c12" },
    { id: "elephant", label: "🐘 ช้างน้อย", color: "#5dade2" },
    { id: "frog", label: "🐸 กบใบบัว", color: "#2ecc71" },
    { id: "rabbit", label: "🐰 กระต่ายขาว", color: "#ec7063" },
  ];

  let container = null;
  let scene = null;
  let camera = null;
  let renderer = null;
  let controls = null;
  let raycaster = null;
  let pointer = null;
  let rafId = null;
  let initialized = false;
  let active = false;

  const TILE_STEP = 1.18;
  const HALF_SPAN = 4 * TILE_STEP; // 9x9 grid centered at 0 (-4..+4)
  let tileMeshes = [];
  let houseGroups = {}; // deedId -> THREE.Group
  let pawnGroups = []; // [{ group, curX, curZ, targetX, targetZ, hopPhase }]
  let waterMesh = null;
  let centerHero = null;
  let onTileClickCb = null;

  // แปลง index (0..31) เป็นพิกัดโลก 3D (x, z) ตรงกับผัง 9x9 ทวนเข็มนาฬิกา
  function tileIndexToXZ(index) {
    let row, col;
    if (index <= 8) {
      row = 8 - index;
      col = 8;
    } else if (index <= 16) {
      row = 0;
      col = 8 - (index - 8);
    } else if (index <= 24) {
      row = index - 16;
      col = 0;
    } else {
      row = 8;
      col = index - 24;
    }
    return {
      x: (col - 4) * TILE_STEP,
      z: (row - 4) * TILE_STEP,
    };
  }

  // สร้างโมเดลตัวละคร 3D จิบิแบบน่ารัก (คล้ายสไตล์เกาะเศรษฐี)
  function createChibiCharacter(charId, accentHex) {
    const T = window.THREE;
    const root = new T.Group();
    const accent = new T.Color(accentHex || "#d94e2a");

    // แท่นวงกลมสีประจำผู้เล่น
    const baseMat = new T.MeshStandardMaterial({ color: accent, roughness: 0.35, metalness: 0.15 });
    const base = new T.Mesh(new T.CylinderGeometry(0.36, 0.4, 0.12, 24), baseMat);
    base.position.y = 0.06;
    base.castShadow = true;
    base.receiveShadow = true;
    root.add(base);

    const ring = new T.Mesh(
      new T.TorusGeometry(0.37, 0.035, 10, 24),
      new T.MeshStandardMaterial({ color: 0xffd45c, roughness: 0.3, metalness: 0.4 }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.12;
    root.add(ring);

    const bodyGroup = new T.Group();
    bodyGroup.position.y = 0.12;
    root.add(bodyGroup);

    const skinMat = new T.MeshStandardMaterial({ color: 0xf9cfa5, roughness: 0.65 });
    const eyeMat = new T.MeshStandardMaterial({ color: 0x1c1410, roughness: 0.2 });
    const whiteMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });

    // สีเสื้อ/ตัวตามตัวละคร
    let bodyColor = accent;
    let headColor = 0xf9cfa5;
    if (charId === "sunthorn") {
      bodyColor = 0xe08b22; // จีวร
      headColor = 0xf7c797;
    } else if (charId === "explorer") {
      bodyColor = 0x2f7d4a;
      headColor = 0xf9cfa5;
    } else if (charId === "cat") {
      bodyColor = 0xf39c12;
      headColor = 0xf5b041;
    } else if (charId === "elephant") {
      bodyColor = 0x7fb3d5;
      headColor = 0x85c1e9;
    } else if (charId === "frog") {
      bodyColor = 0x2ecc71;
      headColor = 0x58d68d;
    } else if (charId === "rabbit") {
      bodyColor = 0xfdfefe;
      headColor = 0xfdfefe;
    }

    const bodyMat = new T.MeshStandardMaterial({ color: bodyColor, roughness: 0.55 });
    const headMat = new T.MeshStandardMaterial({ color: headColor, roughness: 0.55 });

    // ขา 2 ข้าง
    [-0.1, 0.1].forEach((lx) => {
      const leg = new T.Mesh(new T.CylinderGeometry(0.065, 0.065, 0.18, 12), new T.MeshStandardMaterial({ color: 0x5c3a21 }));
      leg.position.set(lx, 0.09, 0);
      leg.castShadow = true;
      bodyGroup.add(leg);
    });

    // ลำตัวกลมน่ารัก
    const torso = new T.Mesh(new T.CylinderGeometry(0.18, 0.23, 0.36, 18), bodyMat);
    torso.position.y = 0.34;
    torso.castShadow = true;
    bodyGroup.add(torso);

    // แขน 2 ข้าง
    [-0.23, 0.23].forEach((ax) => {
      const arm = new T.Mesh(new T.SphereGeometry(0.085, 12, 12), bodyMat);
      arm.scale.set(0.85, 1.4, 0.85);
      arm.position.set(ax, 0.36, 0.02);
      arm.castShadow = true;
      bodyGroup.add(arm);
    });

    // ศีรษะโตสไตล์จิบิ
    const head = new T.Mesh(new T.SphereGeometry(0.27, 20, 20), headMat);
    head.position.y = 0.72;
    head.castShadow = true;
    bodyGroup.add(head);

    // ตา 2 ข้าง + แก้มชมพู
    const cheekMat = new T.MeshStandardMaterial({ color: 0xff8fa3, roughness: 0.8 });
    [-0.09, 0.09].forEach((ex) => {
      const eye = new T.Mesh(new T.SphereGeometry(0.036, 10, 10), eyeMat);
      eye.position.set(ex, 0.74, 0.24);
      bodyGroup.add(eye);
      const cheek = new T.Mesh(new T.SphereGeometry(0.038, 10, 10), cheekMat);
      cheek.scale.set(1.2, 0.7, 0.5);
      cheek.position.set(ex * 1.55, 0.68, 0.22);
      bodyGroup.add(cheek);
    });

    // เครื่องประดับเฉพาะตัวละคร
    if (charId === "sunthorn") {
      // สังฆาฏิ + สมุดใบลาน
      const sash = new T.Mesh(new T.BoxGeometry(0.36, 0.08, 0.32), new T.MeshStandardMaterial({ color: 0xc2630e }));
      sash.position.set(0, 0.42, 0.04);
      sash.rotation.z = -0.35;
      bodyGroup.add(sash);
      const scroll = new T.Mesh(new T.BoxGeometry(0.18, 0.1, 0.04), new T.MeshStandardMaterial({ color: 0xfff8dc }));
      scroll.position.set(0.2, 0.34, 0.18);
      bodyGroup.add(scroll);
    } else if (charId === "explorer") {
      // หมวกนักเดินทางปีกกว้าง + ผ้าพันคอแดง
      const brim = new T.Mesh(new T.CylinderGeometry(0.36, 0.36, 0.04, 20), new T.MeshStandardMaterial({ color: 0xd4a359 }));
      brim.position.y = 0.93;
      bodyGroup.add(brim);
      const crown = new T.Mesh(new T.CylinderGeometry(0.2, 0.24, 0.16, 18), new T.MeshStandardMaterial({ color: 0xc48f45 }));
      crown.position.y = 1.01;
      bodyGroup.add(crown);
      const scarf = new T.Mesh(new T.TorusGeometry(0.18, 0.045, 8, 18), new T.MeshStandardMaterial({ color: 0xd94e2a }));
      scarf.rotation.x = Math.PI / 2;
      scarf.position.y = 0.52;
      bodyGroup.add(scarf);
    } else if (charId === "cat") {
      // หูแมวแหลม 2 ข้าง
      [-0.16, 0.16].forEach((ex) => {
        const ear = new T.Mesh(new T.ConeGeometry(0.09, 0.18, 12), headMat);
        ear.position.set(ex, 0.96, 0);
        ear.rotation.z = ex < 0 ? 0.25 : -0.25;
        bodyGroup.add(ear);
      });
    } else if (charId === "elephant") {
      // หูช้างใหญ่ + งวงช้าง
      [-0.27, 0.27].forEach((ex) => {
        const ear = new T.Mesh(new T.SphereGeometry(0.16, 14, 14), headMat);
        ear.scale.set(0.35, 1.1, 0.9);
        ear.position.set(ex, 0.72, -0.02);
        bodyGroup.add(ear);
      });
      const trunk = new T.Mesh(new T.CylinderGeometry(0.055, 0.035, 0.24, 12), headMat);
      trunk.position.set(0, 0.65, 0.28);
      trunk.rotation.x = 0.6;
      bodyGroup.add(trunk);
    } else if (charId === "frog") {
      // ตาโปนบนหัว + หมวกใบบัว
      [-0.13, 0.13].forEach((ex) => {
        const bulge = new T.Mesh(new T.SphereGeometry(0.09, 12, 12), headMat);
        bulge.position.set(ex, 0.94, 0.08);
        bodyGroup.add(bulge);
      });
      const leafHat = new T.Mesh(new T.ConeGeometry(0.32, 0.12, 16), new T.MeshStandardMaterial({ color: 0x1e8449 }));
      leafHat.position.y = 1.02;
      bodyGroup.add(leafHat);
    } else if (charId === "rabbit") {
      // หูกระต่ายยาว 2 ข้าง
      [-0.11, 0.11].forEach((ex) => {
        const ear = new T.Mesh(new T.CylinderGeometry(0.055, 0.065, 0.34, 12), whiteMat);
        ear.position.set(ex, 1.08, 0);
        ear.rotation.z = ex < 0 ? 0.12 : -0.12;
        bodyGroup.add(ear);
      });
    }

    root.userData.bodyGroup = bodyGroup;
    return root;
  }

  // สร้างเจดีย์ภูเขาทอง 3D กลางเกาะ
  function createGoldenPagoda3D() {
    const T = window.THREE;
    const g = new T.Group();
    const goldMat = new T.MeshStandardMaterial({ color: 0xf6c12b, roughness: 0.32, metalness: 0.5 });
    const whiteMat = new T.MeshStandardMaterial({ color: 0xfff8e7, roughness: 0.6 });

    const base1 = new T.Mesh(new T.BoxGeometry(2.3, 0.32, 2.3), whiteMat);
    base1.position.y = 0.16;
    base1.castShadow = true;
    base1.receiveShadow = true;
    g.add(base1);

    const base2 = new T.Mesh(new T.BoxGeometry(1.75, 0.36, 1.75), whiteMat);
    base2.position.y = 0.5;
    base2.castShadow = true;
    g.add(base2);

    const bell = new T.Mesh(new T.CylinderGeometry(0.45, 0.72, 0.95, 24), goldMat);
    bell.position.y = 1.15;
    bell.castShadow = true;
    g.add(bell);

    const spire = new T.Mesh(new T.ConeGeometry(0.42, 1.35, 24), goldMat);
    spire.position.y = 2.28;
    spire.castShadow = true;
    g.add(spire);

    const tip = new T.Mesh(new T.SphereGeometry(0.11, 14, 14), goldMat);
    tip.position.y = 2.98;
    g.add(tip);

    return g;
  }

  // สร้างบ้านทรงไทย 3D ขนาดจิ๋วสำหรับวางบนโฉนด
  function createMiniHouse3D(colorHex) {
    const T = window.THREE;
    const h = new T.Group();
    const wall = new T.Mesh(
      new T.BoxGeometry(0.24, 0.18, 0.24),
      new T.MeshStandardMaterial({ color: 0xfff4d6, roughness: 0.6 }),
    );
    wall.position.y = 0.09;
    wall.castShadow = true;
    h.add(wall);

    const roof = new T.Mesh(
      new T.ConeGeometry(0.21, 0.16, 4),
      new T.MeshStandardMaterial({ color: new T.Color(colorHex || "#d94e2a"), roughness: 0.45 }),
    );
    roof.position.y = 0.25;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    h.add(roof);
    return h;
  }

  function createTree3D(x, z, scale = 1) {
    const T = window.THREE;
    const tree = new T.Group();
    const trunk = new T.Mesh(
      new T.CylinderGeometry(0.06, 0.09, 0.35, 8),
      new T.MeshStandardMaterial({ color: 0x6b3f16 }),
    );
    trunk.position.y = 0.175;
    tree.add(trunk);

    const leaves = new T.Mesh(
      new T.ConeGeometry(0.28, 0.65, 10),
      new T.MeshStandardMaterial({ color: 0x2e8b47, roughness: 0.7 }),
    );
    leaves.position.y = 0.58;
    leaves.castShadow = true;
    tree.add(leaves);

    tree.position.set(x, 0.16, z);
    tree.scale.setScalar(scale);
    return tree;
  }

  function init(containerEl, tilesData, getTileImgFn, onTileClick) {
    if (initialized || !window.THREE) return;
    container = containerEl;
    onTileClickCb = onTileClick;
    const T = window.THREE;

    scene = new T.Scene();
    scene.background = new T.Color(0x2d7d96);
    scene.fog = new T.Fog(0x2d7d96, 24, 52);

    const w = Math.max(320, container.clientWidth || 800);
    const h = Math.max(320, container.clientHeight || 600);
    camera = new T.PerspectiveCamera(42, w / h, 0.1, 100);
    camera.position.set(0, 10.8, 9.6);

    renderer = new T.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(w, h);
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.88;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // แสงนุ่มสมดุล ไม่จ้าเกินไป เพื่อให้เห็นภาพและสีบนกระดานชัดเจน
    const hemi = new T.HemisphereLight(0xfff4dd, 0x1b4d63, 0.52);
    scene.add(hemi);

    const sun = new T.DirectionalLight(0xfff1d0, 0.58);
    sun.position.set(8, 15, 7);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 36;
    const d = 9.5;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    scene.add(sun);

    // ผืนน้ำทะเลรอบเกาะโทนสีฟ้าเข้มสบายตา
    waterMesh = new T.Mesh(
      new T.PlaneGeometry(80, 80),
      new T.MeshStandardMaterial({ color: 0x256d85, roughness: 0.55, metalness: 0.05 }),
    );
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.y = -0.58;
    waterMesh.receiveShadow = true;
    scene.add(waterMesh);

    // ฐานเกาะไม้และหาดทราย 3D
    const islandWidth = 9 * TILE_STEP + 0.8;
    const sandBase = new T.Mesh(
      new T.BoxGeometry(islandWidth + 0.6, 0.55, islandWidth + 0.6),
      new T.MeshStandardMaterial({ color: 0xc29b5c, roughness: 0.92 }),
    );
    sandBase.position.y = -0.34;
    sandBase.receiveShadow = true;
    scene.add(sandBase);

    const boardDeck = new T.Mesh(
      new T.BoxGeometry(islandWidth, 0.24, islandWidth),
      new T.MeshStandardMaterial({ color: 0x4d2a10, roughness: 0.85 }),
    );
    boardDeck.position.y = -0.02;
    boardDeck.receiveShadow = true;
    scene.add(boardDeck);

    // พื้นกลางกระดาน (แปะลายปกบอร์ดเกมจริงแบบคมชัดไม่สะท้อนจ้า)
    const texLoader = new T.TextureLoader();
    const centerSize = 7 * TILE_STEP - 0.1;
    const centerMat = new T.MeshStandardMaterial({ color: 0xd9c39a, roughness: 0.96, metalness: 0.0 });
    texLoader.load("assets/board/cover.jpg", (tex) => {
      tex.encoding = T.sRGBEncoding;
      centerMat.map = tex;
      centerMat.color.setHex(0xe8e0d0);
      centerMat.needsUpdate = true;
    });
    const centerPlane = new T.Mesh(new T.BoxGeometry(centerSize, 0.08, centerSize), centerMat);
    centerPlane.position.y = 0.12;
    centerPlane.receiveShadow = true;
    scene.add(centerPlane);

    // เจดีย์ภูเขาทอง 3D ตรงกลางเกาะ
    centerHero = createGoldenPagoda3D();
    centerHero.position.set(0, 0.16, 0);
    scene.add(centerHero);

    // ต้นไม้ตกแต่งรอบขอบเกาะ 4 มุม
    [
      [-3.1, -3.1, 1.1],
      [3.1, -3.1, 1.0],
      [-3.1, 3.1, 1.05],
      [3.1, 3.1, 1.1],
      [0, -3.1, 0.9],
      [0, 3.1, 0.9],
      [-3.1, 0, 0.95],
      [3.1, 0, 0.95],
    ].forEach(([tx, tz, sc]) => scene.add(createTree3D(tx, tz, sc)));

    // สร้างช่องเดิน 3D ครบ 32 ช่องพร้อมแปะภาพจริง (เนื้อด้านไม่สะท้อนแสงจ้า + สีสดคมชัด)
    tileMeshes = [];
    houseGroups = {};
    const sideMat = new T.MeshStandardMaterial({ color: 0x5c3412, roughness: 0.88 });

    tilesData.forEach((tile) => {
      const { x, z } = tileIndexToXZ(tile.index);
      const topMat = new T.MeshStandardMaterial({ color: 0xebd8b0, roughness: 0.96, metalness: 0.0 });
      const imgUrl = getTileImgFn(tile);
      if (imgUrl) {
        texLoader.load(imgUrl, (tex) => {
          tex.encoding = T.sRGBEncoding;
          tex.anisotropy = renderer.capabilities.getMaxAnisotropy ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4;
          topMat.map = tex;
          topMat.color.setHex(0xf2ece0);
          topMat.needsUpdate = true;
        });
      }

      const mats = [sideMat, sideMat, topMat, sideMat, sideMat, sideMat];
      const tileMesh = new T.Mesh(new T.BoxGeometry(TILE_STEP - 0.08, 0.16, TILE_STEP - 0.08), mats);
      tileMesh.position.set(x, 0.18, z);
      tileMesh.receiveShadow = true;
      tileMesh.castShadow = true;
      tileMesh.userData.tileIndex = tile.index;
      tileMesh.userData.tile = tile;
      scene.add(tileMesh);
      tileMeshes.push(tileMesh);

      if (tile.type === "deed") {
        const hg = new T.Group();
        hg.position.set(x, 0.27, z);
        scene.add(hg);
        houseGroups[tile.deedId] = hg;
      }
    });

    // OrbitControls หมุน 360° และเลื่อนลูกกลิ้งซูมได้
    if (T.OrbitControls) {
      controls = new T.OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.maxPolarAngle = Math.PI * 0.44;
      controls.minPolarAngle = 0.22;
      controls.minDistance = 6.5;
      controls.maxDistance = 24;
      controls.target.set(0, 0.4, 0);
      controls.update();
    }

    // Raycaster สำหรับคลิกที่ช่อง 3D เพื่อเปิดดูโฉนด
    raycaster = new T.Raycaster();
    pointer = new T.Vector2();
    let downX = 0;
    let downY = 0;
    renderer.domElement.addEventListener("pointerdown", (e) => {
      downX = e.clientX;
      downY = e.clientY;
    });
    renderer.domElement.addEventListener("pointerup", (e) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(tileMeshes, false);
      if (hits.length && onTileClickCb) {
        onTileClickCb(hits[0].object.userData.tile);
      }
    });

    window.addEventListener("resize", handleResize);
    initialized = true;
    animate();
  }

  function handleResize() {
    if (!initialized || !container || !renderer || !camera) return;
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (w < 10 || h < 10) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  function syncPlayersAndHouses(players, ownership, deedById) {
    if (!initialized || !scene) return;
    const T = window.THREE;

    // ซิงก์ตัวละคร 3D ของผู้เล่น
    if (pawnGroups.length !== players.length) {
      pawnGroups.forEach((p) => scene.remove(p.group));
      pawnGroups = players.map((p, idx) => {
        const charId = p.character || CHARACTER_CATALOG[idx % CHARACTER_CATALOG.length].id;
        const group = createChibiCharacter(charId, p.color);
        const { x, z } = tileIndexToXZ(p.pos || 0);
        group.position.set(x, 0.27, z);
        scene.add(group);
        return { group, curX: x, curZ: z, targetX: x, targetZ: z, hop: 0 };
      });
    }

    // จัดตำแหน่งตัวละคร (เยื้องเล็กน้อยถ้าอยู่ช่องเดียวกัน)
    const slotCount = {};
    players.forEach((p, idx) => {
      const entry = pawnGroups[idx];
      if (!entry) return;
      entry.group.visible = !p.bankrupt;
      if (p.bankrupt) return;
      const count = slotCount[p.pos] || 0;
      slotCount[p.pos] = count + 1;
      const offsets = [
        [0, 0],
        [-0.26, -0.22],
        [0.26, -0.22],
        [-0.26, 0.22],
        [0.26, 0.22],
      ];
      const [ox, oz] = offsets[count % offsets.length];
      const { x, z } = tileIndexToXZ(p.pos || 0);
      const nx = x + ox;
      const nz = z + oz;
      if (Math.hypot(nx - entry.targetX, nz - entry.targetZ) > 0.05) {
        entry.hop = 1.0;
      }
      entry.targetX = nx;
      entry.targetZ = nz;
    });

    // ซิงก์บ้าน 3D และป้ายสีเจ้าของบนโฉนด 24 แห่ง
    Object.entries(houseGroups).forEach(([deedIdStr, group]) => {
      while (group.children.length) group.remove(group.children[0]);
      const own = ownership[deedIdStr];
      if (!own) return;
      const owner = players[own.ownerIdx];
      if (!owner) return;

      // แถบสีเจ้าของที่ขอบช่อง
      const marker = new T.Mesh(
        new T.BoxGeometry(TILE_STEP - 0.14, 0.05, 0.14),
        new T.MeshStandardMaterial({ color: new T.Color(owner.color), roughness: 0.4 }),
      );
      marker.position.set(0, 0.02, -0.42);
      group.add(marker);

      // วางบ้าน 3D 1-4 หลัง
      const houseOffsets = [
        [-0.3, -0.24],
        [-0.1, -0.24],
        [0.1, -0.24],
        [0.3, -0.24],
      ];
      for (let i = 0; i < Math.min(4, own.houses || 0); i++) {
        const house = createMiniHouse3D(owner.color);
        house.position.set(houseOffsets[i][0], 0.03, houseOffsets[i][1]);
        group.add(house);
      }
    });
  }

  function resetCamera() {
    if (!camera || !controls) return;
    camera.position.set(0, 10.8, 9.6);
    controls.target.set(0, 0.4, 0);
    controls.update();
  }

  function rotateBy(deltaRad) {
    if (!camera || !controls) return;
    const offset = camera.position.clone().sub(controls.target);
    offset.applyAxisAngle(new window.THREE.Vector3(0, 1, 0), deltaRad);
    camera.position.copy(controls.target).add(offset);
    controls.update();
  }

  function zoomBy(factor) {
    if (!camera || !controls) return;
    const offset = camera.position.clone().sub(controls.target);
    const len = offset.length() * factor;
    if (len >= 6.5 && len <= 24) {
      offset.setLength(len);
      camera.position.copy(controls.target).add(offset);
      controls.update();
    }
  }

  function animate() {
    rafId = requestAnimationFrame(animate);
    if (!active || !renderer || !scene || !camera) return;

    const now = performance.now() * 0.003;
    pawnGroups.forEach((p, idx) => {
      if (!p.group.visible) return;
      p.curX += (p.targetX - p.curX) * 0.18;
      p.curZ += (p.targetZ - p.curZ) * 0.18;
      if (p.hop > 0.01) {
        p.hop *= 0.88;
      } else {
        p.hop = 0;
      }
      const bounceY = Math.sin(p.hop * Math.PI) * 0.55 + Math.sin(now + idx * 1.4) * 0.035;
      p.group.position.set(p.curX, 0.27 + bounceY, p.curZ);
      p.group.rotation.y = Math.atan2(camera.position.x - p.curX, camera.position.z - p.curZ);
    });

    if (controls) controls.update();
    renderer.render(scene, camera);
  }

  function setActive(isActive) {
    active = !!isActive;
    if (active) {
      setTimeout(handleResize, 40);
    }
  }

  return {
    CHARACTER_CATALOG,
    init,
    syncPlayersAndHouses,
    setActive,
    resetCamera,
    rotateBy,
    zoomBy,
    handleResize,
  };
})();
