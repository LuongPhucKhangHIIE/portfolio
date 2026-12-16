import * as THREE from './vendor/three/three.module.js';
import './project-journey.js';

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
    new THREE.MeshStandardMaterial({
      color: 0x60527f, metalness: 0.18, roughness: 0.7, flatShading: true,
      emissive: 0x0a071b, emissiveIntensity: 0.25
    })
  );
  planet.add(surface);

  const facetEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(surface.geometry, 1),
    new THREE.LineBasicMaterial({ color: 0xbba3ee, transparent: true, opacity: 0.19 })
  );
  planet.add(facetEdges);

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
  const projectTitles = ['Conveyor Belt Buffet', 'Freelance game (to be selected)', 'Personal game (to be selected)', 'Selected game four', 'Selected game five', 'Selected game six'];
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
      const popupMeta = document.createElement('span');
      popupMeta.className = 'popup-meta';
      popupMeta.textContent = 'GAME SHOWCASE / SELECT TO EXPLORE';
      const popupTitle = document.createElement('span');
      popupTitle.className = 'popup-title';
      Array.from(hit.dataset.label).forEach((letter, charIndex) => {
        const character = document.createElement('span');
        character.className = 'popup-char'; character.textContent = letter;
        character.style.setProperty('--char-index', charIndex);
        popupTitle.append(character);
      });
      const cursor = document.createElement('span'); cursor.className = 'popup-cursor';
      popupTitle.append(cursor); popup.append(popupMeta, popupTitle); hit.append(popup);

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
  const targetRotation = new THREE.Vector2();

  function placeObjects() {
    planet.rotation.y = elapsed * 0.09;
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
    const smoothing = 1 - Math.exp(-dt * 3);
    pointer.lerp(targetRotation, smoothing);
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
  const raycaster = new THREE.Raycaster();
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
      satellite.pivot.getWorldPosition(worldPoint);
      const distance = camera.position.distanceTo(worldPoint);
      raycaster.set(camera.position, worldPoint.clone().sub(camera.position).normalize());
      const obstruction = raycaster.intersectObject(surface, false)[0];
      const hidden = satellite.detached || (obstruction && obstruction.distance < distance - satellite.radius);
      satellite.hit.hidden = Boolean(hidden);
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
    if (paused || hoverIsPaused() || event.pointerType === 'touch') return;
    const bounds = host.getBoundingClientRect();
    targetRotation.set(
      ((event.clientX - bounds.left) / bounds.width - 0.5) * 0.22,
      ((event.clientY - bounds.top) / bounds.height - 0.5) * 0.14
    );
  }
  function resetPointer() { targetRotation.set(0, 0); }
  function motionChanged(event) {
    paused = event.detail.paused;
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
    glowTexture.dispose(); renderer.dispose();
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
  host.dataset.orbitHighlightFraction = '0.30';
  updatePlayback();
}
