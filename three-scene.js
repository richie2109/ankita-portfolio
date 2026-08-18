/* =========================================================
   THREE.JS -  Animated particle network background
   Renders a field of glowing points with connecting lines
   that drift slowly and react to mouse movement / scroll.
========================================================= */
(function initThreeScene() {
  const canvas = document.getElementById('bg-canvas');
  if (!canvas || typeof THREE === 'undefined') return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let width = window.innerWidth;
  let height = window.innerHeight;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
  camera.position.z = 60;

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  // ---- Particle field ----
  const PARTICLE_COUNT = window.innerWidth < 700 ? 90 : 180;
  const RANGE = 90;

  const positions = new Float32Array(PARTICLE_COUNT * 3);
  const velocities = [];

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    positions[i * 3]     = (Math.random() - 0.5) * RANGE * 2;
    positions[i * 3 + 1] = (Math.random() - 0.5) * RANGE * 1.2;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 60;

    velocities.push({
      x: (Math.random() - 0.5) * 0.03,
      y: (Math.random() - 0.5) * 0.03,
      z: (Math.random() - 0.5) * 0.02,
    });
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const material = new THREE.PointsMaterial({
    color: 0x22d3ee,
    size: 1.4,
    transparent: true,
    opacity: 0.75,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const points = new THREE.Points(geometry, material);
  scene.add(points);

  // ---- Connecting lines between nearby particles ----
  const lineMaterial = new THREE.LineBasicMaterial({
    color: 0x3b82f6,
    transparent: true,
    opacity: 0.12,
    blending: THREE.AdditiveBlending,
  });

  const maxLineDistance = 16;
  let lineGeometry = new THREE.BufferGeometry();
  let lineMesh = new THREE.LineSegments(lineGeometry, lineMaterial);
  scene.add(lineMesh);

  function updateLines() {
    const linePositions = [];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      for (let j = i + 1; j < PARTICLE_COUNT; j++) {
        const dx = positions[i * 3] - positions[j * 3];
        const dy = positions[i * 3 + 1] - positions[j * 3 + 1];
        const dz = positions[i * 3 + 2] - positions[j * 3 + 2];
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (dist < maxLineDistance) {
          linePositions.push(
            positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2],
            positions[j * 3], positions[j * 3 + 1], positions[j * 3 + 2]
          );
        }
      }
    }
    lineGeometry.dispose();
    lineGeometry = new THREE.BufferGeometry();
    lineGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(linePositions), 3));
    lineMesh.geometry = lineGeometry;
  }

  updateLines();

  // ---- Mouse parallax ----
  let mouseX = 0, mouseY = 0;
  let targetRotX = 0, targetRotY = 0;

  window.addEventListener('mousemove', (e) => {
    mouseX = (e.clientX / width) * 2 - 1;
    mouseY = (e.clientY / height) * 2 - 1;
    targetRotY = mouseX * 0.15;
    targetRotX = mouseY * 0.1;
  });

  // ---- Scroll fade: fade background as user scrolls past hero ----
  let scrollFade = 1;
  function updateScrollFade() {
    const heroHeight = window.innerHeight;
    const scrollY = window.scrollY;
    scrollFade = Math.max(0, 1 - scrollY / (heroHeight * 0.9));
    canvas.style.opacity = scrollFade.toFixed(2);
  }
  window.addEventListener('scroll', updateScrollFade, { passive: true });
  updateScrollFade();

  // ---- Resize ----
  window.addEventListener('resize', () => {
    width = window.innerWidth;
    height = window.innerHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
  });

  // ---- Animation loop ----
  let frame = 0;
  let lineUpdateCounter = 0;

  function animate() {
    requestAnimationFrame(animate);
    if (scrollFade <= 0.01) return; // skip work once scrolled past hero

    frame++;

    if (!prefersReducedMotion) {
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        positions[i * 3]     += velocities[i].x;
        positions[i * 3 + 1] += velocities[i].y;
        positions[i * 3 + 2] += velocities[i].z;

        if (positions[i * 3] > RANGE || positions[i * 3] < -RANGE) velocities[i].x *= -1;
        if (positions[i * 3 + 1] > RANGE * 0.7 || positions[i * 3 + 1] < -RANGE * 0.7) velocities[i].y *= -1;
        if (positions[i * 3 + 2] > 30 || positions[i * 3 + 2] < -30) velocities[i].z *= -1;
      }
      geometry.attributes.position.needsUpdate = true;

      lineUpdateCounter++;
      if (lineUpdateCounter % 4 === 0) updateLines();

      points.rotation.y += 0.0006;
      lineMesh.rotation.y += 0.0006;
    }

    // smooth mouse parallax
    points.rotation.x += (targetRotX - points.rotation.x) * 0.03;
    points.rotation.y += (targetRotY - points.rotation.y) * 0.03 * 0 + 0; // handled above
    lineMesh.rotation.x = points.rotation.x;

    renderer.render(scene, camera);
  }

  animate();
})();
