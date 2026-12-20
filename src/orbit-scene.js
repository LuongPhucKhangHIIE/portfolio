import * as THREE from './vendor/three/three.module.js';
import './project-journey.js';
import frogShape from './frog-shape.js';

// All geometry and the small glow texture are generated at runtime.
// The scene has genuine perspective, lighting and depth occlusion.
const host = document.querySelector('.orbit-scene');
if (host) {
  try { createOrbitalScene(host); }
  catch (error) {
    host.dataset.sceneState = 'fallback';
    console.warn('3D scene unavailable; retaining the CSS illustration.', error);
  }
}

function createOrbitalScene(host) {
  const renderer = new THREE.WebGLRenderer({
    alpha: true, antialias: true, powerPreference: 'low-power'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.domElement.className = 'webgl-canvas';
  renderer.domElement.setAttribute('aria-hidden', 'true');
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 30);
  camera.position.set(0, 0, 8.2);
  const system = new THREE.Group();
  scene.add(system);

  scene.add(new THREE.AmbientLight(0x8e91c9, 0.65));
  const violet = new THREE.DirectionalLight(0xc7a5ff, 4.5);
  violet.position.set(-3, 3.2, 2.5);
  scene.add(violet);
  const cyan = new THREE.DirectionalLight(0x78d9ef, 3.2);
  cyan.position.set(3.5, -0.3, 0.5);
  scene.add(cyan);
  const pink = new THREE.DirectionalLight(0xe19bda, 2.4);
  pink.position.set(0.5, -2, -3);
  scene.add(pink);

  const planet = new THREE.Group();
  planet.rotation.z = -0.25;
  system.add(planet);
  const surface = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.02, 1),
    new THREE.MeshPhysicalMaterial({
      color: 0x8174aa, metalness: 0, roughness: 0.19, flatShading: true,
      transparent: true, opacity: 0.30, depthWrite: false,
      side: THREE.DoubleSide, forceSinglePass: true,
      ior: 1.45, clearcoat: 0.65, clearcoatRoughness: 0.16,
      envMapIntensity: 0.45, emissive: 0x0a071b, emissiveIntensity: 0.12
    })
  );
  // Separate vertices let each triangle translate rigidly along its face normal.
  const facetGeometry = surface.geometry.index ? surface.geometry.toNonIndexed() : surface.geometry;
  surface.geometry = facetGeometry;
  const facetPositions = facetGeometry.getAttribute('position');
  facetPositions.setUsage(THREE.DynamicDrawUsage);
  const restPositions = facetPositions.array.slice();
  const faces = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let vertex = 0; vertex < facetPositions.count; vertex += 3) {
    a.fromBufferAttribute(facetPositions, vertex);
    b.fromBufferAttribute(facetPositions, vertex + 1);
    c.fromBufferAttribute(facetPositions, vertex + 2);
    const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    faces.push({vertex, normal, phase: Math.random()*Math.PI*2,
      speed: 0.65 + Math.random()*1.05, amplitude: 0.035 + Math.random()*0.055,
      variation: Math.random()*Math.PI*2});
  }
  facetGeometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.4);
  planet.add(surface);
  // Procedural studio light panels supply subtle real environment reflections.
  // No opaque inner body: the facets remain visibly translucent.
  const reflectionScene = new THREE.Scene();
  reflectionScene.background = new THREE.Color(0x080910);
  const panelGeometry = new THREE.PlaneGeometry(5, 2);
  const panelMaterials = [];
  for (const [color, x, y, z] of [[0xbca4ed,-4,3,2],[0x72cbdc,4,0,-2],[0xbda1d0,0,-4,1]]) {
    const material = new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide});
    panelMaterials.push(material);
    const panel = new THREE.Mesh(panelGeometry, material);
    panel.position.set(x,y,z); panel.lookAt(0,0,0); reflectionScene.add(panel);
  }
  const reflectionGenerator = new THREE.PMREMGenerator(renderer);
  const reflectionMap = reflectionGenerator.fromScene(reflectionScene,0.04,0.1,20,{size:128});
  surface.material.envMap = reflectionMap.texture;
  reflectionGenerator.dispose(); panelGeometry.dispose();
  panelMaterials.forEach(material=>material.dispose());

  // A solid, bevelled emblem with actual eye cutouts and visible side walls.
  const logoShape = new THREE.Shape(frogShape.outline.map(([x,y])=>new THREE.Vector2(x,y)));
  for(const hole of frogShape.holes) logoShape.holes.push(new THREE.Path(hole.map(([x,y])=>new THREE.Vector2(x,y))));
  const logoGeometry = new THREE.ExtrudeGeometry(logoShape,{
    depth:0.18,bevelEnabled:true,bevelThickness:0.012,bevelSize:0.006,bevelSegments:4,steps:1,curveSegments:8
  });
  // ExtrudeGeometry duplicates vertices and otherwise shades side triangles flat.
  // Weld only their shading normals; keep the two planar caps crisp and flat.
  const sideGroup=logoGeometry.groups.find(group=>group.materialIndex===1);
  const positions=logoGeometry.getAttribute('position');
  const normals=logoGeometry.getAttribute('normal');
  const normalSums=new Map();
  const vertexKey=i=>[positions.getX(i),positions.getY(i),positions.getZ(i)]
    .map(value=>Math.round(value*100000)).join(',');
  if(sideGroup){
    const triangle=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()];
    const u=new THREE.Vector3(),v=new THREE.Vector3(),faceNormal=new THREE.Vector3();
    for(let i=sideGroup.start;i<sideGroup.start+sideGroup.count;i+=3){
      triangle.forEach((point,corner)=>point.fromBufferAttribute(positions,i+corner));
      faceNormal.crossVectors(u.subVectors(triangle[1],triangle[0]),v.subVectors(triangle[2],triangle[0])).normalize();
      for(let corner=0;corner<3;corner++){
        u.subVectors(triangle[(corner+1)%3],triangle[corner]).normalize();
        v.subVectors(triangle[(corner+2)%3],triangle[corner]).normalize();
        const weight=Math.acos(THREE.MathUtils.clamp(u.dot(v),-1,1));
        const key=vertexKey(i+corner);
        if(!normalSums.has(key))normalSums.set(key,new THREE.Vector3());
        normalSums.get(key).addScaledVector(faceNormal,weight);
      }
    }
    for(let i=sideGroup.start;i<sideGroup.start+sideGroup.count;i++){
      const normal=normalSums.get(vertexKey(i)).clone().normalize();
      normals.setXYZ(i,normal.x,normal.y,normal.z);
    }
    normals.needsUpdate=true;
  }
  logoGeometry.translate(0,0,-0.09);
  const logoPositions = logoGeometry.getAttribute('position');
  const logoColors = new Float32Array(logoPositions.count*3);
  const purpleColor = new THREE.Color(0xc7adff), cyanColor = new THREE.Color(0x7adfea);
  const mixedColor = new THREE.Color();
  for(let i=0;i<logoPositions.count;i++){
    const mix=THREE.MathUtils.clamp((logoPositions.getX(i)-logoPositions.getY(i)+1.1)/2.2,0,1);
    mixedColor.copy(purpleColor).lerp(cyanColor,mix);
    mixedColor.toArray(logoColors,i*3);
  }
  logoGeometry.setAttribute('color',new THREE.BufferAttribute(logoColors,3));
  const logo = new THREE.Mesh(logoGeometry,new THREE.MeshPhysicalMaterial({
    vertexColors:true,metalness:0.22,roughness:0.26,clearcoat:0.5,clearcoatRoughness:0.22,
    envMap:reflectionMap.texture,envMapIntensity:0.5,emissive:0x171024,emissiveIntensity:0.24
  }));
  system.add(logo);

  const edgeGeometry = new THREE.BufferGeometry();
  const edgePositions = new THREE.Float32BufferAttribute(new Float32Array(faces.length*18),3);
  edgePositions.setUsage(THREE.DynamicDrawUsage);
  edgeGeometry.setAttribute('position',edgePositions);
  edgeGeometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(),1.4);
  const facetEdges = new THREE.LineSegments(edgeGeometry,
    new THREE.LineBasicMaterial({color:0xbba3ee,transparent:true,opacity:0.10}));
  planet.add(facetEdges);
  function moveFacets(time) {
    for (let faceIndex=0;faceIndex<faces.length;faceIndex++) {
      const face=faces[faceIndex];
      // Independent, gently modulated pulses: no shared outward/inward beat.
      const wave=(Math.sin(time*face.speed+face.phase+
        Math.sin(time*0.29+face.variation)*0.8)+1)*0.5;
      const offset=face.amplitude*Math.pow(wave,3);
      for(let corner=0;corner<3;corner++) {
        const index=(face.vertex+corner)*3;
        facetPositions.array[index]=restPositions[index]+face.normal.x*offset;
        facetPositions.array[index+1]=restPositions[index+1]+face.normal.y*offset;
        facetPositions.array[index+2]=restPositions[index+2]+face.normal.z*offset;
      }
      for(let edge=0;edge<3;edge++) for(let end=0;end<2;end++) {
        const source=(face.vertex+(edge+end)%3)*3;
        const dest=faceIndex*18+edge*6+end*3;
        for(let axis=0;axis<3;axis++)edgePositions.array[dest+axis]=facetPositions.array[source+axis];
      }
    }
    facetPositions.needsUpdate=true;
    edgePositions.needsUpdate=true;
  }

  // A view-dependent atmospheric rim, rather than a flat CSS circle.
  const atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(1.085, 48, 32),
    new THREE.ShaderMaterial({
      uniforms: { tint: { value: new THREE.Color(0xb594ff) } },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vView;
        void main() {
          vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vView = normalize(-viewPosition.xyz);
          gl_Position = projectionMatrix * viewPosition;
        }
      `,
      fragmentShader: `
        uniform vec3 tint;
        varying vec3 vNormal;
        varying vec3 vView;
        void main() {
          float facing = max(dot(normalize(vNormal), normalize(vView)), 0.0);
          float rim = pow(1.0 - facing, 3.5);
          gl_FragColor = vec4(tint, rim * 0.13);
        }
      `,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
    })
  );
  system.add(atmosphere);

  // This texture is a procedural glow for 3D satellites, not a background image.
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = glowCanvas.height = 96;
  const context = glowCanvas.getContext('2d');
  const gradient = context.createRadialGradient(48, 48, 0, 48, 48, 48);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.13, 'rgba(255,255,255,0.8)');
  gradient.addColorStop(0.35, 'rgba(255,255,255,0.2)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 96, 96);
  const glowTexture = new THREE.CanvasTexture(glowCanvas);

  const orbitDefinitions = [
    { radius: 1.52, tilt: [1.02, 0.2, -0.38], color: 0xc4a2ff, speed: 0.28, phase: 0.4 },
    { radius: 1.70, tilt: [0.65, -0.7, 0.95], color: 0x83dbe9, speed: -0.23, phase: 1.4 },
    { radius: 1.88, tilt: [1.42, 0.5, 0.3], color: 0xe5a0d5, speed: 0.19, phase: 2.6 },
    { radius: 2.06, tilt: [0.45, 0.7, -0.8], color: 0xa8afff, speed: -0.16, phase: 3.7 },
    { radius: 2.24, tilt: [1.1, -0.3, 1.5], color: 0x8fc8ff, speed: 0.14, phase: 4.9 },
    { radius: 2.42, tilt: [0.8, 0.9, 0.55], color: 0xf2c5a3, speed: -0.12, phase: 5.8 }
  ];
  const projectTitles = ["Capy Express: Animal Delivery", "Deck Dish Dash", "Notigems", "Wetland Defense", "Cubic Magician", "Cubic Warfield"];
  const numerals = ['I', 'II', 'III', 'IV', 'V', 'VI'];
  const projectElements = [...document.querySelectorAll('.project')];
  let pointerHovered = null, focusedSatellite = null;
  const hoverIsPaused = () => Boolean(pointerHovered || focusedSatellite);
  function refreshHover() {
    host.dataset.hoverPaused = String(hoverIsPaused());
    satellites.forEach(satellite => satellite.hit.classList.toggle('popup-open', satellite.hit === pointerHovered || satellite.hit === focusedSatellite));
    updatePlayback();
  }
  const satellites = [];
  const satelliteGeometry = new THREE.SphereGeometry(1, 20, 14);
  for (const [orbitIndex, config] of orbitDefinitions.entries()) {
    const orbit = new THREE.Group();
    orbit.rotation.set(...config.tilt);
    system.add(orbit);
    // The bright/thick region occupies 30% of the orbit around its satellite.
    // The remaining 70% is a fine, dark path. Both thickness and light taper.
    function makeOrbitMaterial(halo = false) {
      return new THREE.ShaderMaterial({
        uniforms: {
          tint: { value: new THREE.Color(config.color) },
          orbitRadius: { value: config.radius },
          satelliteAngle: { value: config.phase },
          ringActive: { value: 1 },
          halo: { value: halo ? 1 : 0 }
        },
        vertexShader: `
          uniform float orbitRadius;
          uniform float satelliteAngle;
          uniform float ringActive;
          varying float vTrail;
          void main() {
            float angle = uv.x * 6.28318530718;
            float distanceToHead = abs(mod(angle - satelliteAngle + 3.14159265359, 6.28318530718) - 3.14159265359) / 6.28318530718;
            vTrail = (1.0 - smoothstep(0.0, 0.15, distanceToHead)) * ringActive;
            vec3 center = vec3(cos(angle), sin(angle), 0.0) * orbitRadius;
            vec3 tapered = center + (position - center) * mix(0.24, 1.0, vTrail);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(tapered, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 tint;
          uniform float halo;
          varying float vTrail;
          void main() {
            float brightness = mix(0.075, 1.2, vTrail);
            float alpha = mix(0.38, 1.0, vTrail);
            if (halo > 0.5) { brightness = 1.0; alpha = 0.07 * vTrail; }
            gl_FragColor = vec4(tint * brightness, alpha);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }
        `,
        transparent: true, depthWrite: false,
        blending: halo ? THREE.AdditiveBlending : THREE.NormalBlending
      });
    }
    const ringMaterial = makeOrbitMaterial();
    const ringHaloMaterial = makeOrbitMaterial(true);
    orbit.add(new THREE.Mesh(new THREE.TorusGeometry(config.radius, 0.006, 8, 240), ringMaterial));
    orbit.add(new THREE.Mesh(new THREE.TorusGeometry(config.radius, 0.022, 8, 240), ringHaloMaterial));
    // A soft 3D particle ribbon behind the moving satellite, separate from the ring.
    const trailGeometry = new THREE.BufferGeometry();
    const trailCount = 36;
    trailGeometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(trailCount * 3), 3));
    trailGeometry.setAttribute('fraction', new THREE.Float32BufferAttribute(Array.from({length:trailCount}, (_,i)=>i/(trailCount-1)), 1));
    const trailMaterial = new THREE.ShaderMaterial({
      uniforms: {
        tint: {value:new THREE.Color(config.color)},
        headAngle: {value:config.phase}, orbitRadius: {value:config.radius},
        direction: {value:Math.sign(config.speed)},
        pixelRatio: {value:renderer.getPixelRatio()}
      },
      vertexShader: `
        uniform float headAngle;
        uniform float orbitRadius;
        uniform float direction;
        uniform float pixelRatio;
        attribute float fraction;
        varying float vFade;
        void main() {
          float angle = headAngle - direction * fraction * 0.48;
          vec3 trailPosition = vec3(cos(angle),sin(angle),0.0) * orbitRadius;
          vec4 viewPosition = modelViewMatrix * vec4(trailPosition,1.0);
          vFade = pow(1.0-fraction,1.5);
          gl_PointSize = mix(1.5,7.0,1.0-fraction) * pixelRatio * (8.2 / max(2.0,-viewPosition.z));
          gl_Position = projectionMatrix * viewPosition;
        }
      `,
      fragmentShader: `
        uniform vec3 tint;
        varying float vFade;
        void main() {
          float radius = length(gl_PointCoord-vec2(0.5))*2.0;
          float glow = 1.0-smoothstep(0.0,1.0,radius);
          gl_FragColor = vec4(tint,glow*vFade*0.38);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
      transparent:true,depthWrite:false,blending:THREE.AdditiveBlending
    });
    const orbitTrail = new THREE.Points(trailGeometry,trailMaterial);
    orbitTrail.frustumCulled=false;
    orbit.add(orbitTrail);
    for (let index = 0; index < 1; index++) {
      const radius = 0.05;
      const pivot = new THREE.Group();
      orbit.add(pivot);
      const material = new THREE.MeshStandardMaterial({
        color: config.color, emissive: config.color,
        emissiveIntensity: 1.35, roughness: 0.25, metalness: 0.15
      });
      const core = new THREE.Mesh(satelliteGeometry, material);
      core.scale.setScalar(radius);
      pivot.add(core);
      const glowMaterial = new THREE.SpriteMaterial({
        map: glowTexture, color: config.color, transparent: true,
        blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.65
      });
      const glow = new THREE.Sprite(glowMaterial);
      const haloSize = 0.42;
      glow.scale.set(haloSize, haloSize, 1);
      pivot.add(glow);
      const hit = document.createElement('button');
      hit.className = 'satellite-hit';
      hit.dataset.label = `Project ${numerals[orbitIndex]}: ${projectTitles[orbitIndex]}`;
      hit.setAttribute('aria-label', hit.dataset.label);
      const popup = document.createElement('span');
      popup.className = 'satellite-popup';
      popup.setAttribute('aria-hidden', 'true');
      const popupGuide = document.createElement('span');
      popupGuide.className = 'popup-guide';
      popupGuide.textContent = 'GAME SHOWCASE / SELECT TO EXPLORE';
      const popupMeta = document.createElement('span');
      popupMeta.className = 'popup-meta';
      popupMeta.textContent = `Project ${numerals[orbitIndex]}`;
      const popupTitle = document.createElement('span');
      popupTitle.className = 'popup-title';
      let charIndex = 0;
      for (const token of projectTitles[orbitIndex].match(/\S+|\s+/g) || []) {
        if (/^\s+$/.test(token)) {
          popupTitle.append(document.createTextNode(token));
          charIndex += token.length;
          continue;
        }
        const word = document.createElement('span');
        word.className = 'popup-word';
        for (const letter of token) {
          const character = document.createElement('span');
          character.className = 'popup-char'; character.textContent = letter;
          character.style.setProperty('--char-index', charIndex++);
          word.append(character);
        }
        popupTitle.append(word);
      }
      const cursor = document.createElement('span'); cursor.className = 'popup-cursor';
      popupTitle.append(cursor); popup.append(popupGuide, popupMeta, popupTitle); hit.append(popup);

      hit.style.setProperty('--orbit-color', '#' + config.color.toString(16).padStart(6, '0'));
      hit.addEventListener('pointerenter', () => { pointerHovered = hit; refreshHover(); });
      hit.addEventListener('pointerleave', () => { if (pointerHovered === hit) pointerHovered = null; refreshHover(); });
      hit.addEventListener('focus', () => { focusedSatellite = hit; refreshHover(); });
      hit.addEventListener('blur', () => { if (focusedSatellite === hit) focusedSatellite = null; refreshHover(); });
      hit.addEventListener('click', () => {
        pointerHovered = null; focusedSatellite = null; hit.blur(); refreshHover();
        document.dispatchEvent(new CustomEvent('portfolio:project-select', { detail: { index: orbitIndex } }));
      });
      host.append(hit);
      satellites.push({
        pivot, core, glow, material, glowMaterial, radius, haloSize, hit, ringMaterial, ringHaloMaterial, orbitTrail, trailMaterial, detached: false,
        orbitRadius: config.radius, speed: config.speed,
        phase: config.phase + index * Math.PI * 1.1,
        pulsePhase: orbitIndex * 1.7 + index * 2.6
      });
    }
  }

  let elapsed = 0;
  let previousTime = null;
  let inView = true;
  let paused = document.body.classList.contains('motion-off');
  let lost = false;
  let disposed = false;
  const pointer = new THREE.Vector2();
  const angularVelocity = new THREE.Vector2();
  let lastPointer = null;
  let lastInteraction = -Infinity, quietSeconds = 0, returnProgress = 0;
  let returningHome = false;
  const returnOrigin = new THREE.Vector2();
  const INERTIA_STOP_SPEED = 0.015;
  const HOME_DELAY_SECONDS = 2;
  const HOME_RETURN_SECONDS = 1.6;

  function placeObjects() {
    moveFacets(elapsed);
    planet.rotation.y = elapsed * 0.09;
    logo.rotation.y = Math.sin(elapsed*0.22)*0.32;
    logo.rotation.z = Math.sin(elapsed*0.3)*0.035;
    system.position.y = Math.sin(elapsed * 0.35) * 0.055;
    system.rotation.x = pointer.y;
    system.rotation.y = pointer.x;
    for (const satellite of satellites) {
      // The satellite and the torus share a parent and local orbit plane.
      const angle = satellite.phase + elapsed * satellite.speed;
      satellite.trailMaterial.uniforms.headAngle.value = angle;
      satellite.ringMaterial.uniforms.satelliteAngle.value = angle;
      satellite.ringHaloMaterial.uniforms.satelliteAngle.value = angle;
      satellite.pivot.position.set(
        Math.cos(angle) * satellite.orbitRadius,
        Math.sin(angle) * satellite.orbitRadius, 0
      );
      // Slow, low-amplitude pulses: no strobing and no sudden on/off flashes.
      const pulse = 0.86 + Math.sin(elapsed * 1.65 + satellite.pulsePhase) * 0.14;
      const bloom = satellite.haloSize * (0.96 + pulse * 0.07);
      satellite.material.emissiveIntensity = 1.05 + pulse * 0.55;
      satellite.glowMaterial.opacity = 0.43 + pulse * 0.27;
      satellite.glow.scale.set(bloom, bloom, 1);
      satellite.core.scale.setScalar(satellite.radius * (0.96 + pulse * 0.045));
    }
  }
  function draw() {
    if (disposed || lost) return;
    placeObjects();
    renderer.render(scene, camera);
    updateHitTargets();
  }
  function frame(time) {
    if (previousTime === null) previousTime = time;
    const dt = Math.min((time - previousTime) / 1000, 0.05);
    previousTime = time;
    elapsed += dt;
    const cursorActive = elapsed-lastInteraction < 0.12;
    if(returningHome){
      returnProgress=Math.min(1,returnProgress+dt/HOME_RETURN_SECONDS);
      const ease=returnProgress*returnProgress*(3-2*returnProgress);
      pointer.copy(returnOrigin).multiplyScalar(1-ease);
      if(returnProgress===1){pointer.set(0,0);returningHome=false;}
    }else{
      pointer.addScaledVector(angularVelocity,dt);
      angularVelocity.multiplyScalar(Math.exp(-1.65*dt));
      if(!cursorActive && angularVelocity.length()<INERTIA_STOP_SPEED){
        angularVelocity.set(0,0);
        quietSeconds+=dt;
        if(quietSeconds>=HOME_DELAY_SECONDS && pointer.lengthSq()>0.000001){
          // Equivalent nearest angles avoid unwinding several complete turns.
          pointer.set(THREE.MathUtils.euclideanModulo(pointer.x+Math.PI,Math.PI*2)-Math.PI,
            THREE.MathUtils.euclideanModulo(pointer.y+Math.PI,Math.PI*2)-Math.PI);
          returnOrigin.copy(pointer);returnProgress=0;returningHome=true;
        }
      }else quietSeconds=0;
    }
    host.dataset.spinSpeed = angularVelocity.length().toFixed(3);
    host.dataset.manualRotation = pointer.length().toFixed(4);
    host.dataset.quietSeconds = quietSeconds.toFixed(2);
    host.dataset.rotationState = returningHome?'returning':cursorActive?'cursor':
      angularVelocity.length()>0?'inertia':pointer.lengthSq()>0.000001?'waiting':'home';
    draw();
  }
  function updatePlayback() {
    if (disposed) return;
    const running = !paused && !hoverIsPaused() && inView && !document.hidden && !lost;
    previousTime = null;
    renderer.setAnimationLoop(running ? frame : null);
    host.dataset.sceneState = lost ? 'fallback' : paused ? 'paused' : hoverIsPaused() ? 'hover-paused' : running ? 'running' : 'idle';
    if (!running) draw();
  }
  const worldPoint = new THREE.Vector3();
  const screenPoint = new THREE.Vector3();
  function getScreenPoint(index) {
    const satellite = satellites[index];
    scene.updateMatrixWorld(true);
    satellite.pivot.getWorldPosition(worldPoint);
    screenPoint.copy(worldPoint).project(camera);
    const bounds = host.getBoundingClientRect();
    return { x: bounds.left + (screenPoint.x + 1) * bounds.width / 2,
      y: bounds.top + (1 - screenPoint.y) * bounds.height / 2 };
  }
  function updateHitTargets() {
    const bounds = host.getBoundingClientRect();
    scene.updateMatrixWorld(true);
    satellites.forEach((satellite, index) => {
      const point = getScreenPoint(index);
      // The glass planet does not block interaction with visible rear satellites.
      // Only a satellite travelling to a project loses its orbital hit target.
      satellite.hit.hidden = satellite.detached;
      satellite.hit.classList.toggle('popup-below', point.y < 260);
      satellite.hit.style.left = `${point.x - bounds.left}px`;
      satellite.hit.style.top = `${point.y - bounds.top}px`;
      const margin = Math.min(340, innerWidth - 32) / 2 + 10;
      const center = Math.max(margin, Math.min(innerWidth - margin, point.x));
      satellite.hit.style.setProperty('--tooltip-shift', `${center - point.x}px`);
    });
  }
  window.portfolioOrbit = {
    getScreenPoint,
    setDetached(index, detached) {
      const satellite = satellites[index];
      if (!satellite || satellite.detached === detached) return;
      satellite.detached = detached;
      satellite.core.visible = satellite.glow.visible = satellite.orbitTrail.visible = !detached;
      satellite.ringMaterial.uniforms.ringActive.value = detached ? 0 : 1;
      satellite.ringHaloMaterial.uniforms.ringActive.value = detached ? 0 : 1;
      if (detached) {
        if (pointerHovered === satellite.hit) pointerHovered = null;
        if (focusedSatellite === satellite.hit) { focusedSatellite = null; satellite.hit.blur(); }
      }
      updatePlayback();
      draw();
    }
  };
  function resize() {
    const width = host.clientWidth;
    const height = host.clientHeight;
    if (!width || !height || disposed) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.position.z = 8.2 * Math.max(1, 1.03 / camera.aspect);
    camera.updateProjectionMatrix();
    draw();
  }
  function handlePointer(event) {
    if (paused || hoverIsPaused() || event.pointerType === 'touch') {lastPointer=null;return;}
    const now=event.timeStamp;
    if(lastPointer && (event.clientX!==lastPointer.x || event.clientY!==lastPointer.y)){
      lastInteraction=elapsed;quietSeconds=0;returningHome=false;
      const dt=Math.max(0.008,Math.min((now-lastPointer.time)/1000,0.06));
      const bounds=host.getBoundingClientRect();
      const dx=(event.clientX-lastPointer.x)/bounds.width;
      const dy=(event.clientY-lastPointer.y)/bounds.height;
      // Movement speed controls angular velocity, independently of frame rate.
      angularVelocity.lerp(new THREE.Vector2(
        THREE.MathUtils.clamp(dx*3.6/dt,-5,5)*0.5,
        THREE.MathUtils.clamp(dy*3.6/dt,-5,5)*0.5),0.48);
    }
    lastPointer={x:event.clientX,y:event.clientY,time:now};
  }
  function resetPointer() {
    // Preserve momentum on leave; reset only the sample used for the next entry.
    lastPointer=null;
  }
  function motionChanged(event) {
    paused = event.detail.paused;
    lastPointer=null;
    if(paused)angularVelocity.set(0,0);
    updatePlayback();
  }
  function visibilityChanged() { updatePlayback(); }
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  const intersection = new IntersectionObserver(entries => {
    inView = entries[0].isIntersecting;
    updatePlayback();
  }, { threshold: 0 });
  intersection.observe(host);
  host.addEventListener('pointermove', handlePointer);
  host.addEventListener('pointerleave', resetPointer);
  document.addEventListener('portfolio:motion', motionChanged);
  document.addEventListener('visibilitychange', visibilityChanged);
  renderer.domElement.addEventListener('webglcontextlost', event => {
    event.preventDefault(); lost = true;
    host.classList.remove('webgl-ready');
    updatePlayback();
  });
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    lost = false; host.classList.add('webgl-ready');
    resize(); updatePlayback();
  });
  window.addEventListener('pagehide', event => {
    // Preserve resources when the browser uses its back-forward cache.
    if (event.persisted) return;
    disposed = true;
    renderer.setAnimationLoop(null);
    observer.disconnect(); intersection.disconnect();
    host.removeEventListener('pointermove', handlePointer);
    host.removeEventListener('pointerleave', resetPointer);
    document.removeEventListener('portfolio:motion', motionChanged);
    document.removeEventListener('visibilitychange', visibilityChanged);
    const geometries = new Set(), materials = new Set();
    scene.traverse(object => {
      if (object.geometry) geometries.add(object.geometry);
      if (object.material) materials.add(object.material);
    });
    geometries.forEach(geometry => geometry.dispose());
    materials.forEach(material => material.dispose());
    reflectionMap.dispose(); glowTexture.dispose(); renderer.dispose();
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) { resize(); updatePlayback(); }
  });

  host.append(renderer.domElement);
  resize();
  host.classList.add('webgl-ready');
  host.dataset.renderer = 'three.js';
  host.dataset.threeRevision = THREE.REVISION;
  host.dataset.orbitCount = String(orbitDefinitions.length);
  host.dataset.satelliteCount = String(satellites.length);
  host.dataset.planetGeometry = 'IcosahedronGeometry';
  host.dataset.facetMotion = 'independent-face-normals';
  host.dataset.facetOpacity = '0.30';
  host.dataset.facetMaterial = 'physical-glass';
  host.dataset.rearSatelliteInteraction = 'enabled';
  host.dataset.coreModel = 'extruded-mrfrog-logo';
  host.dataset.logoEdges = 'smooth-contour-angle-weighted-normals';
  host.dataset.pointerMotion = 'inertial';
  host.dataset.pointerSensitivity = '0.5';
  host.dataset.homeDelay = String(HOME_DELAY_SECONDS);
  host.dataset.homeDuration = String(HOME_RETURN_SECONDS);
  host.dataset.facetCount = String(faces.length);
  host.dataset.orbitHighlightFraction = '0.30';
  updatePlayback();
}

