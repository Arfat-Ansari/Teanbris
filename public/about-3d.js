/**
 * Teanbris Studio — Neural Core & Distributed Node Lattice 3D Engine
 * 
 * Features:
 * 1. Multi-layered 3D Quantum Core: Pulsating inner diamond crystal + wireframe lattice + double gyroscopic gimbal rings.
 * 2. 5 Distributed Operational Nodes with laser filaments & dynamic particle pulses.
 * 3. 360° Drag-to-Rotate Physics with kinetic momentum and damping.
 * 4. Interactive Node Inspection: Raycaster hover + programmatic node focus with camera lerp.
 * 5. Real-Time Status Updates: Dynamic status updates on hover/focus.
 * 6. Magnetic UI Physics: Cursor attraction on pills and action buttons.
 * 7. 3D Card Tilt with specular light reflection.
 * 8. Smooth Exponential Number Counters.
 */

(function () {
    'use strict';

    document.addEventListener('DOMContentLoaded', () => {
        initNeuralCoreScene();
        init3DTiltCards();
        initMagneticButtons();
        initCounterStats();
    });

    /* ==========================================================
       1. NEURAL CORE & DISTRIBUTED LATTICE 3D SCENE
       ========================================================== */
    function initNeuralCoreScene() {
        const container = document.getElementById('about-3d-canvas');
        if (!container || typeof THREE === 'undefined') return;

        const width = container.clientWidth || 500;
        const height = container.clientHeight || 440;

        // Scene, Camera, Renderer
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
        camera.position.set(0, 1.8, 9.2);
        camera.lookAt(0, 0, 0);

        const renderer = new THREE.WebGLRenderer({
            alpha: true,
            antialias: true,
            powerPreference: 'high-performance'
        });
        renderer.setSize(width, height);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        container.appendChild(renderer.domElement);

        // Lighting Rig
        const ambientLight = new THREE.AmbientLight(0x0a0518, 2.0);
        scene.add(ambientLight);

        const violetLight = new THREE.PointLight(0xa855f7, 4.0, 30);
        violetLight.position.set(4, 5, 5);
        scene.add(violetLight);

        const cyanLight = new THREE.PointLight(0x38bdf8, 3.2, 25);
        cyanLight.position.set(-5, -3, 4);
        scene.add(cyanLight);

        const topHighlight = new THREE.DirectionalLight(0xffffff, 1.2);
        topHighlight.position.set(0, 10, 2);
        scene.add(topHighlight);

        // Master Orbit Group
        const orbitGroup = new THREE.Group();
        scene.add(orbitGroup);

        // --- LAYER A: Central Dynamic Quantum Core ---
        const coreGroup = new THREE.Group();
        orbitGroup.add(coreGroup);

        // 1. Inner Breathing Diamond Core
        const innerGeo = new THREE.OctahedronGeometry(0.85, 0);
        const innerMat = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(0x130a2a),
            emissive: new THREE.Color(0xa855f7),
            emissiveIntensity: 0.8,
            roughness: 0.1,
            metalness: 0.9,
            transmission: 0.8,
            thickness: 1.2,
            transparent: true,
            opacity: 0.95
        });
        const innerMesh = new THREE.Mesh(innerGeo, innerMat);
        coreGroup.add(innerMesh);

        // 2. Outer Faceted Glass Icosahedron Shell
        const outerGeo = new THREE.IcosahedronGeometry(1.25, 0);
        const outerMat = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(0x1a103c),
            emissive: new THREE.Color(0x38bdf8),
            emissiveIntensity: 0.25,
            roughness: 0.15,
            metalness: 0.8,
            transmission: 0.85,
            thickness: 0.5,
            transparent: true,
            opacity: 0.65
        });
        const outerMesh = new THREE.Mesh(outerGeo, outerMat);
        coreGroup.add(outerMesh);

        // 3. Glowing Outer Wireframe Cage
        const wireMat = new THREE.MeshBasicMaterial({
            color: 0xe0e7ff,
            wireframe: true,
            transparent: true,
            opacity: 0.7
        });
        const wireMesh = new THREE.Mesh(outerGeo, wireMat);
        coreGroup.add(wireMesh);

        // 4. Core Glowing Vertex Stars
        const vertPos = outerGeo.attributes.position.array;
        const vertexStarGeo = new THREE.BufferGeometry();
        vertexStarGeo.setAttribute('position', new THREE.BufferAttribute(vertPos, 3));
        const vertexStarMat = new THREE.PointsMaterial({
            color: 0xc084fc,
            size: 0.09,
            transparent: true,
            opacity: 0.95,
            blending: THREE.AdditiveBlending
        });
        const vertexStars = new THREE.Points(vertexStarGeo, vertexStarMat);
        coreGroup.add(vertexStars);

        // --- LAYER B: Double Gyroscopic Gimbal Rings ---
        const gyroGroup = new THREE.Group();
        orbitGroup.add(gyroGroup);

        // Ring 1 (Tilted Equator)
        const ring1Geo = new THREE.TorusGeometry(1.85, 0.018, 16, 120);
        const ringMat1 = new THREE.MeshStandardMaterial({
            color: 0x8b5cf6,
            emissive: 0xa855f7,
            emissiveIntensity: 0.7,
            roughness: 0.2,
            metalness: 0.85
        });
        const ring1 = new THREE.Mesh(ring1Geo, ringMat1);
        ring1.rotation.x = Math.PI * 0.35;
        gyroGroup.add(ring1);

        // Satellite on Ring 1
        const sat1Geo = new THREE.SphereGeometry(0.08, 16, 16);
        const sat1Mat = new THREE.MeshBasicMaterial({ color: 0xffffff, blending: THREE.AdditiveBlending });
        const sat1 = new THREE.Mesh(sat1Geo, sat1Mat);
        ring1.add(sat1);

        // Ring 2 (Counter-Tilted Polar)
        const ring2Geo = new THREE.TorusGeometry(2.35, 0.014, 16, 120);
        const ringMat2 = new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            emissive: 0x0284c7,
            emissiveIntensity: 0.6,
            roughness: 0.2,
            metalness: 0.85
        });
        const ring2 = new THREE.Mesh(ring2Geo, ringMat2);
        ring2.rotation.y = Math.PI * 0.4;
        ring2.rotation.z = Math.PI * 0.25;
        gyroGroup.add(ring2);

        // Satellite on Ring 2
        const sat2 = new THREE.Mesh(sat1Geo, new THREE.MeshBasicMaterial({ color: 0x38bdf8, blending: THREE.AdditiveBlending }));
        ring2.add(sat2);

        // --- LAYER C: 5 Distributed Helical Operational Nodes ---
        const PIPELINE_NODES = [
            {
                id: 1,
                name: "Intake & Taxonomy Architecture",
                shortName: "INTAKE",
                color: 0xc084fc,
                metric: "SPECS: 100% BOUNDED",
                angle: 0,
                radius: 3.5,
                height: 0.8
            },
            {
                id: 2,
                name: "SOP & Review Hierarchy",
                shortName: "SOP ENGINE",
                color: 0xa855f7,
                metric: "GATEKEEPING: 3-TIER QA",
                angle: (1 / 5) * Math.PI * 2,
                radius: 3.8,
                height: -0.4
            },
            {
                id: 3,
                name: "Multimodal Data Operations",
                shortName: "EXECUTION",
                color: 0x818cf8,
                metric: "THROUGHPUT: 48K UNITS/DAY",
                angle: (2 / 5) * Math.PI * 2,
                radius: 3.6,
                height: 0.9
            },
            {
                id: 4,
                name: "Multi-Tier Quality Validation",
                shortName: "AUDIT QA",
                color: 0x38bdf8,
                metric: "DEFECT ESCALATION: <0.05%",
                angle: (3 / 5) * Math.PI * 2,
                radius: 3.7,
                height: -0.7
            },
            {
                id: 5,
                name: "Verified Handoff & Versioning",
                shortName: "DELIVERY",
                color: 0x34d399,
                metric: "AUDIT TRAIL: 100% TRACEABLE",
                angle: (4 / 5) * Math.PI * 2,
                radius: 3.5,
                height: 0.5
            }
        ];

        const nodeObjects = [];
        const filaments = [];

        // Laser Filament Tube Material
        const filamentMat = new THREE.MeshPhysicalMaterial({
            color: 0xa855f7,
            emissive: 0x9333ea,
            emissiveIntensity: 0.35,
            transparent: true,
            opacity: 0.35,
            roughness: 0.2,
            transmission: 0.85
        });

        // Glowing Flow Particle Material
        const pulseParticleMat = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.95,
            blending: THREE.AdditiveBlending
        });

        PIPELINE_NODES.forEach((nodeData, idx) => {
            const x = Math.cos(nodeData.angle) * nodeData.radius;
            const z = Math.sin(nodeData.angle) * (nodeData.radius * 0.75);
            const y = nodeData.height;
            const nodePos = new THREE.Vector3(x, y, z);

            // 1. Curving Catmull-Rom Laser Filament
            const midArc = new THREE.Vector3(x * 0.5, y * 0.5 + 0.8, z * 0.5);
            const curve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(0, 0, 0),
                midArc,
                nodePos
            ]);

            const tubeGeo = new THREE.TubeGeometry(curve, 50, 0.028, 8, false);
            const tubeMesh = new THREE.Mesh(tubeGeo, filamentMat);
            orbitGroup.add(tubeMesh);

            // 2. Flowing Neon Pulse Particles
            const pGroup = new THREE.Group();
            const pCount = 4;
            for (let p = 0; p < pCount; p++) {
                const pMesh = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), pulseParticleMat);
                pMesh.userData = { t: (p / pCount) + (Math.random() * 0.05) };
                pGroup.add(pMesh);
            }
            orbitGroup.add(pGroup);

            filaments.push({ curve, particles: pGroup });

            // 3. Operational Node Diamond
            const nodeGroup = new THREE.Group();
            nodeGroup.position.copy(nodePos);

            // Inner Crystal
            const diamondGeo = new THREE.OctahedronGeometry(0.35, 0);
            const diamondMat = new THREE.MeshStandardMaterial({
                color: 0x0c0718,
                emissive: new THREE.Color(nodeData.color),
                emissiveIntensity: 0.7,
                metalness: 0.85,
                roughness: 0.15
            });
            const diamondMesh = new THREE.Mesh(diamondGeo, diamondMat);
            nodeGroup.add(diamondMesh);

            // Outer Orbit Halo
            const haloGeo = new THREE.RingGeometry(0.48, 0.52, 32);
            const haloMat = new THREE.MeshBasicMaterial({
                color: nodeData.color,
                side: THREE.DoubleSide,
                transparent: true,
                opacity: 0.45
            });
            const haloMesh = new THREE.Mesh(haloGeo, haloMat);
            nodeGroup.add(haloMesh);

            // Pulsing Glow Disc
            const glowDiscGeo = new THREE.SphereGeometry(0.12, 12, 12);
            const glowDiscMat = new THREE.MeshBasicMaterial({
                color: nodeData.color,
                transparent: true,
                opacity: 0.85,
                blending: THREE.AdditiveBlending
            });
            const glowDisc = new THREE.Mesh(glowDiscGeo, glowDiscMat);
            nodeGroup.add(glowDisc);

            nodeGroup.userData = {
                data: nodeData,
                index: idx,
                diamond: diamondMesh,
                halo: haloMesh,
                originalScale: 1
            };

            orbitGroup.add(nodeGroup);
            nodeObjects.push(nodeGroup);
        });

        // --- LAYER D: Ambient Starfield (220 particles) ---
        const starGeo = new THREE.BufferGeometry();
        const starCount = 220;
        const starPositions = new Float32Array(starCount * 3);
        for (let s = 0; s < starCount * 3; s += 3) {
            starPositions[s] = (Math.random() - 0.5) * 16;
            starPositions[s + 1] = (Math.random() - 0.5) * 12;
            starPositions[s + 2] = (Math.random() - 0.5) * 10;
        }
        starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
        const starFieldMat = new THREE.PointsMaterial({
            color: 0xc084fc,
            size: 0.04,
            transparent: true,
            opacity: 0.65,
            blending: THREE.AdditiveBlending
        });
        const starField = new THREE.Points(starGeo, starFieldMat);
        scene.add(starField);

        // ==========================================================
        // 360° DRAG & INTERACTION PHYSICS
        // ==========================================================
        let isDragging = false;
        let previousMouseX = 0;
        let previousMouseY = 0;
        let velX = 0;
        let velY = 0;
        const friction = 0.935;
        let autoRotate = true;
        let activeNodeIndex = -1;

        // Mouse Drag Controls
        container.addEventListener('pointerdown', (e) => {
            isDragging = true;
            autoRotate = false;
            previousMouseX = e.clientX;
            previousMouseY = e.clientY;
            velX = 0;
            velY = 0;
        });

        window.addEventListener('pointermove', (e) => {
            if (!isDragging) return;
            const deltaX = e.clientX - previousMouseX;
            const deltaY = e.clientY - previousMouseY;

            velX = deltaX * 0.006;
            velY = deltaY * 0.006;

            orbitGroup.rotation.y += velX;
            orbitGroup.rotation.x += velY;

            previousMouseX = e.clientX;
            previousMouseY = e.clientY;
        });

        window.addEventListener('pointerup', () => {
            isDragging = false;
            // Auto-rotate gently resumes after 4s idle
            setTimeout(() => {
                if (!isDragging) autoRotate = true;
            }, 4000);
        });

        // Hover Raycasting for Node Highlighting
        const raycaster = new THREE.Raycaster();
        const mouseVector = new THREE.Vector2();
        const hudMetricEl = document.getElementById('hud-metric-display');
        const hudStatusEl = document.getElementById('hud-pipeline-status');

        container.addEventListener('mousemove', (e) => {
            const rect = container.getBoundingClientRect();
            mouseVector.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            mouseVector.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

            raycaster.setFromCamera(mouseVector, camera);
            const diamonds = nodeObjects.map(n => n.userData.diamond);
            const intersects = raycaster.intersectObjects(diamonds);

            if (intersects.length > 0) {
                const hit = intersects[0].object.parent;
                if (hit && hit.userData && hit.userData.data) {
                    highlightNode(hit.userData.index);
                }
            } else if (!isDragging && activeNodeIndex === -1) {
                resetNodeHighlights();
            }
        });

        function highlightNode(index) {
            nodeObjects.forEach((nodeGroup, i) => {
                if (i === index) {
                    nodeGroup.scale.lerp(new THREE.Vector3(1.35, 1.35, 1.35), 0.2);
                    nodeGroup.userData.diamond.material.emissiveIntensity = 1.8;
                    nodeGroup.userData.halo.scale.set(1.4, 1.4, 1.4);

                    const data = nodeGroup.userData.data;
                    if (hudStatusEl) hudStatusEl.textContent = "NODE 0" + data.id + ": " + data.shortName;
                    if (hudMetricEl) hudMetricEl.textContent = data.metric;
                } else {
                    nodeGroup.scale.lerp(new THREE.Vector3(0.9, 0.9, 0.9), 0.2);
                    nodeGroup.userData.diamond.material.emissiveIntensity = 0.4;
                    nodeGroup.userData.halo.scale.set(1, 1, 1);
                }
            });
        }

        function resetNodeHighlights() {
            nodeObjects.forEach(nodeGroup => {
                nodeGroup.scale.lerp(new THREE.Vector3(1, 1, 1), 0.1);
                nodeGroup.userData.diamond.material.emissiveIntensity = 0.7;
                nodeGroup.userData.halo.scale.set(1, 1, 1);
            });
            if (hudStatusEl) hudStatusEl.textContent = "OPERATIONAL DATA PIPELINE";
            if (hudMetricEl) hudMetricEl.textContent = "VERIFIED QUALITY THRESHOLD";
        }

        // Cycle Node Button (Interactive HUD Control)
        const cycleBtn = document.getElementById('btn-cycle-node');
        if (cycleBtn) {
            cycleBtn.addEventListener('click', () => {
                activeNodeIndex = (activeNodeIndex + 1) % PIPELINE_NODES.length;
                focusOnNode(activeNodeIndex);
            });
        }

        let targetRotY = 0;
        let isFocusing = false;

        function focusOnNode(index) {
            const node = PIPELINE_NODES[index];
            targetRotY = -node.angle + (Math.PI / 2);
            isFocusing = true;
            highlightNode(index);

            setTimeout(() => {
                isFocusing = false;
            }, 1800);
        }

        // Resize Listener
        window.addEventListener('resize', () => {
            const w = container.clientWidth;
            const h = container.clientHeight;
            if (w && h) {
                camera.aspect = w / h;
                camera.updateProjectionMatrix();
                renderer.setSize(w, h);
            }
        });

        // Visibility Observer
        let isVisible = true;
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => { isVisible = entry.isIntersecting; });
        }, { threshold: 0.1 });
        observer.observe(container);

        // Main Animation Loop
        const clock = new THREE.Clock();

        function animate() {
            requestAnimationFrame(animate);
            if (!isVisible) return;

            const time = clock.getElapsedTime();

            // Smooth momentum deceleration after drag
            if (!isDragging) {
                velX *= friction;
                velY *= friction;
                orbitGroup.rotation.y += velX;
                orbitGroup.rotation.x += velY;

                // Smoothly focus on node if requested
                if (isFocusing) {
                    orbitGroup.rotation.y += (targetRotY - orbitGroup.rotation.y) * 0.06;
                    orbitGroup.rotation.x += (0 - orbitGroup.rotation.x) * 0.06;
                } else if (autoRotate && Math.abs(velX) < 0.0005 && Math.abs(velY) < 0.0005) {
                    orbitGroup.rotation.y += 0.004;
                    orbitGroup.rotation.x = Math.sin(time * 0.4) * 0.12;
                }
            }

            // Core Breathing Pulse
            const pulse = 1 + Math.sin(time * 2.8) * 0.08;
            innerMesh.scale.set(pulse, pulse, pulse);
            innerMat.emissiveIntensity = 0.7 + Math.sin(time * 2.8) * 0.35;

            // Counter-rotation of crystalline shells
            innerMesh.rotation.x = time * 0.45;
            innerMesh.rotation.y = time * 0.6;
            outerMesh.rotation.y = -time * 0.25;
            wireMesh.rotation.z = time * 0.3;

            // Gyroscopic Ring Rotations & Satellites
            ring1.rotation.z = time * 0.5;
            sat1.position.x = Math.cos(time * 1.5) * 1.85;
            sat1.position.y = Math.sin(time * 1.5) * 1.85;

            ring2.rotation.x = -time * 0.35;
            sat2.position.x = Math.cos(-time * 1.2) * 2.35;
            sat2.position.y = Math.sin(-time * 1.2) * 2.35;

            // Flow Neon Pulses Along Filaments
            filaments.forEach(f => {
                const curve = f.curve;
                f.particles.children.forEach(p => {
                    p.userData.t += 0.0075;
                    if (p.userData.t > 1) p.userData.t = 0;
                    p.position.copy(curve.getPointAt(p.userData.t));
                });
            });

            // Node Halos Rotation
            nodeObjects.forEach((n, i) => {
                n.userData.halo.rotation.z = time * (0.8 + i * 0.2);
                n.userData.diamond.rotation.y = time * 0.9;
            });

            // Gentle Starfield Rotation
            starField.rotation.y = time * 0.015;

            renderer.render(scene, camera);
        }

        animate();
    }

    /* ==========================================================
       2. MAGNETIC UI PHYSICS (Cursor Attraction)
       ========================================================== */
    function initMagneticButtons() {
        const magneticElements = document.querySelectorAll('.pill-badge, .hud-focus-btn, .metric-chip, .btn-primary, .btn-secondary');
        if (!magneticElements.length) return;

        magneticElements.forEach(el => {
            el.style.transition = 'transform 0.25s cubic-bezier(0.25, 1, 0.5, 1)';

            el.addEventListener('mousemove', (e) => {
                const rect = el.getBoundingClientRect();
                const centerX = rect.left + rect.width / 2;
                const centerY = rect.top + rect.height / 2;
                const deltaX = (e.clientX - centerX) * 0.28;
                const deltaY = (e.clientY - centerY) * 0.28;

                el.style.transform = `translate(${deltaX}px, ${deltaY}px)`;
            });

            el.addEventListener('mouseleave', () => {
                el.style.transform = 'translate(0px, 0px)';
            });
        });
    }

    /* ==========================================================
       3. 3D CARD TILT WITH DYNAMIC GLARE
       ========================================================== */
    function init3DTiltCards() {
        const cards = document.querySelectorAll('[data-tilt-card], .metric-chip');
        if (!cards.length) return;

        cards.forEach(card => {
            card.addEventListener('mousemove', (e) => {
                const rect = card.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;

                const centerX = rect.width / 2;
                const centerY = rect.height / 2;

                const rotateX = ((y - centerY) / centerY) * -6;
                const rotateY = ((x - centerX) / centerX) * 6;

                card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-3px)`;

                const glare = card.querySelector('.tilt-glare');
                if (glare) {
                    const percentX = (x / rect.width) * 100;
                    const percentY = (y / rect.height) * 100;
                    glare.style.background = `radial-gradient(circle at ${percentX}% ${percentY}%, rgba(192,132,252,0.16) 0%, transparent 65%)`;
                }
            });

            card.addEventListener('mouseleave', () => {
                card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px)';
                const glare = card.querySelector('.tilt-glare');
                if (glare) glare.style.background = 'transparent';
            });
        });
    }

    /* ==========================================================
       4. EXPONENTIAL COUNTER STATS
       ========================================================== */
    function initCounterStats() {
        const counters = document.querySelectorAll('[data-counter-target]');
        if (!counters.length) return;

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting && !entry.target.classList.contains('counted')) {
                    entry.target.classList.add('counted');
                    const target = parseInt(entry.target.getAttribute('data-counter-target'), 10);
                    const suffix = entry.target.getAttribute('data-counter-suffix') || '';
                    animateCounter(entry.target, target, suffix);
                }
            });
        }, { threshold: 0.3 });

        counters.forEach(c => observer.observe(c));

        function animateCounter(el, target, suffix) {
            const duration = 1600;
            const startTime = performance.now();

            function update(now) {
                const elapsed = now - startTime;
                const progress = Math.min(elapsed / duration, 1);
                const easeVal = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
                const current = Math.floor(easeVal * target);

                el.textContent = current + suffix;

                if (progress < 1) {
                    requestAnimationFrame(update);
                } else {
                    el.textContent = target + suffix;
                }
            }

            requestAnimationFrame(update);
        }
    }

})();
