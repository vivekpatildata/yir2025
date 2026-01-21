// ============================================================================
// CHAPTER 1 ANIMATION - TASCA: STS Transfer & Deck Repainting
// Premium UX with SVG markers, gradient rings, and polished visuals
// ============================================================================

function animateChapter1(map, chapterConfig) {
    console.log('Chapter 1: Init - TASCA');

    // ============================================================================
    // CUSTOMIZATION OPTIONS
    // ============================================================================

    const CONFIG = {
        // --- COLORS ---
        LINE_COLOR: '#00ff88',           // Neon green track
        GLOW_COLOR: '#00ff88',           // Track glow
        STS_COLOR: '#00a3e3',            // Blue for STS/Light detection
        DARK_DET_COLOR: '#FFA500',       // Orange for dark detection (matches SVG)

        // --- ANIMATION ---
        ANIMATION_DURATION: 3000,        // Track animation speed (ms)

        // --- SVG MARKER FILES (from main directory) ---
        SVG_LIGHT: 'lightstsdectection.svg',
        SVG_DARK: 'darkdetection.svg',
        MARKER_SIZE: 32,                 // SVG marker width in pixels (reduced from 40)
        DARK_MARKER_SIZE: 40,            // Dark detection marker size

        // --- STS MARKER (Main Chapter - Blue) ---
        STS_COORDS: [102.0161, 2.3028],  // STS location
        STS_IMAGE: 'images/chapter1/chapter1A.png',
        STS_IMG_OFFSET: [-150, 150],     // Position offset [x, y]

        // --- DARK DETECTION MARKERS (Part 2 - Yellow/Orange) ---
        // 4 satellite detection points
        DARK_DET_1: [104.7135, 2.0003],  // First detection
        DARK_DET_2: [104.7110, 2.0013],  // Second detection
        DARK_DET_3: [104.6815, 1.9293],  // Third detection
        DARK_DET_4: [104.6679, 1.8887],  // Fourth detection

        // --- GALLERY IMAGES (Part 2) ---
        GALLERY_IMAGES: [
            'images/chapter1/chapter1B.png',
            'images/chapter1/chapter1C.png',
            'images/chapter1/chapter1D.png',
            'images/chapter1/chapter1E.png'
        ],
        GAL_OFFSET: [-150, -30],           // Gallery position offset [x, y]

        // --- VESSEL MARKER ---
        VESSEL_SIZE: 14,
        VESSEL_BORDER: 0,
    };

    // ============================================================================
    // STATE
    // ============================================================================

    const SOURCE_ID = 'ch1-src';
    const LAYER_ID = 'ch1-line';
    const GLOW_ID = 'ch1-glow';

    let coords = null;
    let total = 0;
    let animId = null;
    let progress = 0;
    let startT = null;
    let running = false;

    let vesselMkr = null;
    let stsMkr = null;
    let stsPopup = null;
    let darkMkrs = [];
    let galPopup = null;

    // ============================================================================
    // INJECT STYLES
    // ============================================================================

    if (!document.getElementById('ch1-css')) {
        const css = document.createElement('style');
        css.id = 'ch1-css';
        css.textContent = `
            /* === VESSEL MARKER === */
            .ch1-vessel {
                width: ${CONFIG.VESSEL_SIZE}px;
                height: ${CONFIG.VESSEL_SIZE}px;
                background: ${CONFIG.LINE_COLOR};
                border: ${CONFIG.VESSEL_BORDER}px solid #fff;
                border-radius: 50%;
                box-shadow: 0 0 15px ${CONFIG.LINE_COLOR}, 0 0 30px ${CONFIG.LINE_COLOR}40;
            }

            /* === SVG MARKER CONTAINER (Light Detection - Blue Glow) === */
            .ch1-svg-marker {
                cursor: pointer;
                transition: transform 0.3s ease, opacity 0.4s ease;
            }
            .ch1-svg-marker:hover {
                transform: scale(1.15);
            }
            .ch1-svg-marker img {
                width: ${CONFIG.MARKER_SIZE}px;
                height: auto;
                filter: drop-shadow(0 0 12px rgba(0, 163, 227, 0.9))
                        drop-shadow(0 0 20px rgba(0, 163, 227, 0.6))
                        drop-shadow(0 0 30px rgba(0, 163, 227, 0.4));
            }

            /* === SVG MARKER CONTAINER (Dark Detection - Yellow Glow) === */
            .ch1-svg-marker-dark {
                cursor: pointer;
                transition: transform 0.3s ease, opacity 0.4s ease;
            }
            .ch1-svg-marker-dark:hover {
                transform: scale(1.15);
            }
            .ch1-svg-marker-dark img {
                width: ${CONFIG.DARK_MARKER_SIZE}px;
                height: auto;
                filter: drop-shadow(0 0 8px rgba(255, 165, 0, 0.7))
                        drop-shadow(0 0 15px rgba(255, 165, 0, 0.4));
            }

            /* === PULSING RING (Blue - STS/Light Detection) === */
            .ch1-ring-blue {
                position: absolute;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                width: ${CONFIG.MARKER_SIZE + 24}px;
                height: ${CONFIG.MARKER_SIZE + 24}px;
                border-radius: 50%;
                border: 2px solid ${CONFIG.STS_COLOR};
                opacity: 0;
                z-index: 1;
                animation: ch1-ring-pulse-blue 2.5s ease-out infinite;
                background: radial-gradient(circle, ${CONFIG.STS_COLOR}30 0%, ${CONFIG.STS_COLOR}10 50%, transparent 70%);
            }
            .ch1-ring-blue:nth-child(2) {
                animation-delay: 0.8s;
            }

            @keyframes ch1-ring-pulse-blue {
                0% {
                    transform: translate(-50%, -50%) scale(0.6);
                    opacity: 0.9;
                    border-color: ${CONFIG.STS_COLOR};
                    box-shadow: 0 0 15px ${CONFIG.STS_COLOR}80, inset 0 0 10px ${CONFIG.STS_COLOR}40;
                }
                100% {
                    transform: translate(-50%, -50%) scale(2.2);
                    opacity: 0;
                    border-color: transparent;
                    box-shadow: 0 0 30px transparent;
                }
            }

            /* === PULSING RING (Orange - Dark Detection) === */
            .ch1-ring-orange {
                position: absolute;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                width: ${CONFIG.MARKER_SIZE + 24}px;
                height: ${CONFIG.MARKER_SIZE + 24}px;
                border-radius: 50%;
                border: 2px solid ${CONFIG.DARK_DET_COLOR};
                opacity: 0;
                z-index: 1;
                animation: ch1-ring-pulse-orange 2.5s ease-out infinite;
                background: radial-gradient(circle, ${CONFIG.DARK_DET_COLOR}30 0%, ${CONFIG.DARK_DET_COLOR}10 50%, transparent 70%);
            }
            .ch1-ring-orange:nth-child(2) {
                animation-delay: 0.8s;
            }

            @keyframes ch1-ring-pulse-orange {
                0% {
                    transform: translate(-50%, -50%) scale(0.6);
                    opacity: 0.9;
                    border-color: ${CONFIG.DARK_DET_COLOR};
                    box-shadow: 0 0 15px ${CONFIG.DARK_DET_COLOR}80, inset 0 0 10px ${CONFIG.DARK_DET_COLOR}40;
                }
                100% {
                    transform: translate(-50%, -50%) scale(2.2);
                    opacity: 0;
                    border-color: transparent;
                    box-shadow: 0 0 30px transparent;
                }
            }

            /* === POPUP BASE === */
            .ch1-pop .mapboxgl-popup-tip { display: none !important; }
            .ch1-pop .mapboxgl-popup-content {
                padding: 0 !important;
                background: transparent !important;
                box-shadow: none !important;
                border: none !important;
                outline: none !important;
            }

            /* === STS IMAGE HOLDER (Blue glow only - no border/outline) === */
            .ch1-sts-img-holder {
                display: inline-block;
                padding: 0 !important;
                border-radius: 10px;
                background: transparent !important;
                border: none !important;
                border-width: 0 !important;
                outline: none !important;
                box-shadow:
                    0 0 25px rgba(0, 163, 227, 0.35),
                    0 0 50px rgba(0, 163, 227, 0.15);
            }
            .ch1-sts-img {
                display: block;
                max-width: 240px;
                height: auto;
                border-radius: 6px;
                border: none !important;
                border-width: 0 !important;
                outline: none !important;
                box-shadow: none !important;
            }

            /* === GALLERY CONTAINER (4 separate holders in a row) === */
            .ch1-gal {
                display: flex;
                gap: 12px;
            }

            /* === INDIVIDUAL GALLERY IMAGE HOLDER (Yellow glow only - no border/outline) === */
            .ch1-gal-img-holder {
                display: inline-block;
                padding: 0 !important;
                border-radius: 10px;
                background: transparent !important;
                border: none !important;
                border-width: 0 !important;
                outline: none !important;
                box-shadow:
                    0 0 25px rgba(255, 165, 0, 0.35),
                    0 0 50px rgba(255, 165, 0, 0.15);
                transition: transform 0.3s ease, box-shadow 0.3s ease;
                min-width: 180px;
                min-height: 120px;
            }
            .ch1-gal-img-holder:hover {
                transform: scale(1.05);
                box-shadow:
                    0 0 35px rgba(255, 165, 0, 0.45),
                    0 0 60px rgba(255, 165, 0, 0.25);
            }
            .ch1-gal-img-holder img {
                display: block;
                width: 180px;
                height: auto;
                border-radius: 6px;
                border: none !important;
                border-width: 0 !important;
                outline: none !important;
                box-shadow: none !important;
            }
            /* Placeholder text when image fails to load */
            .ch1-gal-img-holder .placeholder {
                display: none;
                width: 180px;
                height: 120px;
                border-radius: 6px;
                background: rgba(255, 165, 0, 0.1);
                color: rgba(255, 165, 0, 0.6);
                font-size: 11px;
                text-align: center;
                line-height: 120px;
            }
            .ch1-gal-img-holder img.hidden + .placeholder {
                display: block;
            }

            /* === RESPONSIVE - TABLET === */
            @media (max-width: 1024px) {
                .ch1-svg-marker {
                    width: ${Math.round(CONFIG.MARKER_SIZE * 0.9)}px;
                    height: ${Math.round(CONFIG.MARKER_SIZE * 0.9)}px;
                }
                .ch1-svg-marker-dark {
                    width: ${Math.round(CONFIG.DARK_MARKER_SIZE * 0.9)}px;
                    height: ${Math.round(CONFIG.DARK_MARKER_SIZE * 0.9)}px;
                }
                .ch1-sts-img {
                    max-width: 200px;
                }
                .ch1-gal-img-holder img {
                    width: 150px;
                }
                .ch1-gal-img-holder {
                    min-width: 150px;
                    min-height: 100px;
                }
                .ch1-gal { gap: 10px; }
            }

            /* === RESPONSIVE - MOBILE === */
            @media (max-width: 768px) {
                .ch1-svg-marker {
                    width: ${Math.round(CONFIG.MARKER_SIZE * 0.8)}px;
                    height: ${Math.round(CONFIG.MARKER_SIZE * 0.8)}px;
                }
                .ch1-svg-marker-dark {
                    width: ${Math.round(CONFIG.DARK_MARKER_SIZE * 0.8)}px;
                    height: ${Math.round(CONFIG.DARK_MARKER_SIZE * 0.8)}px;
                }
                .ch1-sts-img {
                    max-width: 160px;
                }
                .ch1-gal {
                    flex-wrap: wrap;
                    justify-content: center;
                    max-width: 380px;
                }
                .ch1-gal-img-holder img {
                    width: 120px;
                }
                .ch1-gal-img-holder {
                    min-width: 120px;
                    min-height: 80px;
                }
                .ch1-gal { gap: 8px; }
            }

            /* === RESPONSIVE - SMALL MOBILE === */
            @media (max-width: 480px) {
                .ch1-svg-marker {
                    width: ${Math.round(CONFIG.MARKER_SIZE * 0.7)}px;
                    height: ${Math.round(CONFIG.MARKER_SIZE * 0.7)}px;
                }
                .ch1-svg-marker-dark {
                    width: ${Math.round(CONFIG.DARK_MARKER_SIZE * 0.7)}px;
                    height: ${Math.round(CONFIG.DARK_MARKER_SIZE * 0.7)}px;
                }
                .ch1-sts-img {
                    max-width: 130px;
                }
                .ch1-gal {
                    max-width: 280px;
                }
                .ch1-gal-img-holder img {
                    width: 90px;
                }
                .ch1-gal-img-holder {
                    min-width: 90px;
                    min-height: 60px;
                }
                .ch1-gal { gap: 6px; }
                .ch1-vessel {
                    width: ${Math.round(CONFIG.VESSEL_SIZE * 0.8)}px;
                    height: ${Math.round(CONFIG.VESSEL_SIZE * 0.8)}px;
                }
            }
        `;
        document.head.appendChild(css);
    }

    // ============================================================================
    // HELPER FUNCTIONS
    // ============================================================================

    function clearLayers() {
        try { if (map.getLayer(GLOW_ID)) map.removeLayer(GLOW_ID); } catch(e) {}
        try { if (map.getLayer(LAYER_ID)) map.removeLayer(LAYER_ID); } catch(e) {}
        try { if (map.getSource(SOURCE_ID)) map.removeSource(SOURCE_ID); } catch(e) {}
    }

    function clearMarkers() {
        if (vesselMkr) { vesselMkr.remove(); vesselMkr = null; }
        if (stsMkr) { stsMkr.remove(); stsMkr = null; }
        if (stsPopup) { stsPopup.remove(); stsPopup = null; }
        darkMkrs.forEach(m => m.remove());
        darkMkrs = [];
        if (galPopup) { galPopup.remove(); galPopup = null; }
    }

    function stopAnim() {
        if (animId) { cancelAnimationFrame(animId); animId = null; }
        running = false;
    }

    function clearAll() {
        stopAnim();
        clearMarkers();
        clearLayers();
        progress = 0;
    }

    // Create SVG marker element - light detection (blue glow, no ring)
    function createLightMarker(svgFile) {
        const el = document.createElement('div');
        el.className = 'ch1-svg-marker';
        el.innerHTML = `<img src="${svgFile}" alt="Light detection marker">`;
        return el;
    }

    // Create SVG marker element - dark detection (yellow glow, no ring)
    function createDarkMarker(svgFile) {
        const el = document.createElement('div');
        el.className = 'ch1-svg-marker-dark';
        el.innerHTML = `<img src="${svgFile}" alt="Dark detection marker">`;
        return el;
    }

    // ============================================================================
    // LOAD DATA
    // ============================================================================

    async function loadData() {
        if (coords) return true;
        try {
            const res = await fetch(chapterConfig?.dataFile || 'data/chapter1-tasca.geojson');
            const data = await res.json();
            if (data?.features?.[0]?.geometry?.coordinates) {
                coords = data.features[0].geometry.coordinates;
                total = coords.length;
                console.log(`  ✓ ${total} points loaded`);
                return true;
            }
        } catch(e) { console.error('Load error:', e); }
        return false;
    }

    // ============================================================================
    // SHOW STS (Main Chapter - Blue Light Detection Marker)
    // ============================================================================

    function showSTS() {
        console.log('  → showSTS');
        clearAll();

        // Create STS marker with external SVG and blue glow (no ring)
        const el = createLightMarker(CONFIG.SVG_LIGHT);
        stsMkr = new mapboxgl.Marker({ element: el, anchor: 'center' })
            .setLngLat(CONFIG.STS_COORDS)
            .addTo(map);

        // Create popup with satellite image (blue glow, fits naturally)
        stsPopup = new mapboxgl.Popup({
            closeButton: false,
            closeOnClick: false,
            className: 'ch1-pop',
            offset: CONFIG.STS_IMG_OFFSET
        })
            .setLngLat(CONFIG.STS_COORDS)
            .setHTML(`
                <div class="ch1-sts-img-holder">
                    <img class="ch1-sts-img" src="${CONFIG.STS_IMAGE}"
                         onerror="this.parentElement.style.display='none';">
                </div>
            `)
            .addTo(map);
    }

    // ============================================================================
    // SHOW PATH (Part 1 - Animated Track)
    // ============================================================================

    async function showPath() {
        console.log('  → showPath');
        clearAll();

        await loadData();
        if (!coords || !coords.length) return;

        // Setup source & layers
        map.addSource(SOURCE_ID, {
            type: 'geojson',
            data: { type: 'Feature', geometry: { type: 'LineString', coordinates: [coords[0]] } }
        });

        map.addLayer({
            id: GLOW_ID, type: 'line', source: SOURCE_ID,
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: { 'line-color': CONFIG.GLOW_COLOR, 'line-width': 10, 'line-opacity': 0.4, 'line-blur': 5 }
        });

        map.addLayer({
            id: LAYER_ID, type: 'line', source: SOURCE_ID,
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: { 'line-color': CONFIG.LINE_COLOR, 'line-width': 3, 'line-opacity': 0.95 }
        });

        // Vessel marker
        const vel = document.createElement('div');
        vel.className = 'ch1-vessel';
        vesselMkr = new mapboxgl.Marker({ element: vel, anchor: 'center' })
            .setLngLat(coords[0]).addTo(map);

        // Start animation
        progress = 0;
        running = true;
        startT = performance.now();
        animate();
    }

    function animate() {
        if (!running || !coords) return;

        const elapsed = performance.now() - startT;
        const pct = Math.min(elapsed / CONFIG.ANIMATION_DURATION, 1);
        const idx = Math.floor(pct * (total - 1));

        if (idx > progress) {
            progress = idx;

            const src = map.getSource(SOURCE_ID);
            if (src) {
                src.setData({
                    type: 'Feature',
                    geometry: { type: 'LineString', coordinates: coords.slice(0, progress + 1) }
                });
            }

            if (vesselMkr) vesselMkr.setLngLat(coords[progress]);
        }

        if (pct < 1) {
            animId = requestAnimationFrame(animate);
        } else {
            // Complete
            const src = map.getSource(SOURCE_ID);
            if (src) {
                src.setData({ type: 'Feature', geometry: { type: 'LineString', coordinates: coords } });
            }
            if (vesselMkr) vesselMkr.setLngLat(coords[total - 1]);
            running = false;
            console.log('  ✓ Path complete');
        }
    }

    // ============================================================================
    // SHOW GALLERY (Part 2 - 4 Dark Detection Markers + Gallery)
    // ============================================================================

    function showGallery() {
        console.log('  → showGallery');

        // Clear STS markers but keep path
        if (stsMkr) { stsMkr.remove(); stsMkr = null; }
        if (stsPopup) { stsPopup.remove(); stsPopup = null; }

        // Clear existing dark markers and gallery
        darkMkrs.forEach(m => m.remove());
        darkMkrs = [];
        if (galPopup) { galPopup.remove(); galPopup = null; }

        // Create 4 dark detection markers (yellow glow, no ring) using external SVG
        const darkCoords = [
            CONFIG.DARK_DET_1,
            CONFIG.DARK_DET_2,
            CONFIG.DARK_DET_3,
            CONFIG.DARK_DET_4
        ];

        darkCoords.forEach((coord, i) => {
            const el = createDarkMarker(CONFIG.SVG_DARK);
            const marker = new mapboxgl.Marker({ element: el, anchor: 'center' })
                .setLngLat(coord)
                .addTo(map);
            darkMkrs.push(marker);
        });

        // Gallery with 4 separate image holders (each with own yellow glow)
        const imgs = CONFIG.GALLERY_IMAGES.map((s, i) =>
            `<div class="ch1-gal-img-holder">
                <img src="${s}" alt="Satellite capture ${i+1}"
                     onerror="this.classList.add('hidden');">
                <div class="placeholder">SAT ${i+1}</div>
            </div>`
        ).join('');

        galPopup = new mapboxgl.Popup({
            closeButton: false,
            closeOnClick: false,
            className: 'ch1-pop',
            offset: CONFIG.GAL_OFFSET
        })
            .setLngLat(CONFIG.DARK_DET_1)
            .setHTML(`<div class="ch1-gal">${imgs}</div>`)
            .addTo(map);
    }

    // ============================================================================
    // SHOW GALLERY WITH PATH (Part 2 - Preserves Path from Part 1)
    // ============================================================================

    async function showGalleryKeepPath() {
        console.log('  → showGalleryKeepPath');

        // First, ensure path data is loaded and drawn (instantly, no animation)
        await loadData();
        if (coords && coords.length) {
            // Check if path layers already exist
            if (!map.getSource(SOURCE_ID)) {
                // Draw complete path instantly (no animation)
                map.addSource(SOURCE_ID, {
                    type: 'geojson',
                    data: { type: 'Feature', geometry: { type: 'LineString', coordinates: coords } }
                });

                map.addLayer({
                    id: GLOW_ID, type: 'line', source: SOURCE_ID,
                    layout: { 'line-join': 'round', 'line-cap': 'round' },
                    paint: { 'line-color': CONFIG.GLOW_COLOR, 'line-width': 10, 'line-opacity': 0.4, 'line-blur': 5 }
                });

                map.addLayer({
                    id: LAYER_ID, type: 'line', source: SOURCE_ID,
                    layout: { 'line-join': 'round', 'line-cap': 'round' },
                    paint: { 'line-color': CONFIG.LINE_COLOR, 'line-width': 3, 'line-opacity': 0.95 }
                });

                // Vessel marker at end of path
                const vel = document.createElement('div');
                vel.className = 'ch1-vessel';
                vesselMkr = new mapboxgl.Marker({ element: vel, anchor: 'center' })
                    .setLngLat(coords[coords.length - 1]).addTo(map);

                console.log('  ✓ Path drawn instantly for Part 2');
            }
        }

        // Now show the gallery with dark detection markers
        // Clear any STS markers
        if (stsMkr) { stsMkr.remove(); stsMkr = null; }
        if (stsPopup) { stsPopup.remove(); stsPopup = null; }

        // Clear existing dark markers and gallery
        darkMkrs.forEach(m => m.remove());
        darkMkrs = [];
        if (galPopup) { galPopup.remove(); galPopup = null; }

        // Create 4 dark detection markers (yellow glow, no ring) using external SVG
        const darkCoords = [
            CONFIG.DARK_DET_1,
            CONFIG.DARK_DET_2,
            CONFIG.DARK_DET_3,
            CONFIG.DARK_DET_4
        ];

        darkCoords.forEach((coord, i) => {
            const el = createDarkMarker(CONFIG.SVG_DARK);
            const marker = new mapboxgl.Marker({ element: el, anchor: 'center' })
                .setLngLat(coord)
                .addTo(map);
            darkMkrs.push(marker);
        });

        // Gallery with 4 separate image holders (each with own yellow glow)
        const imgs = CONFIG.GALLERY_IMAGES.map((s, i) =>
            `<div class="ch1-gal-img-holder">
                <img src="${s}" alt="Satellite capture ${i+1}"
                     onerror="this.classList.add('hidden');">
                <div class="placeholder">SAT ${i+1}</div>
            </div>`
        ).join('');

        galPopup = new mapboxgl.Popup({
            closeButton: false,
            closeOnClick: false,
            className: 'ch1-pop',
            offset: CONFIG.GAL_OFFSET
        })
            .setLngLat(CONFIG.DARK_DET_1)
            .setHTML(`<div class="ch1-gal">${imgs}</div>`)
            .addTo(map);

        console.log('  ✓ Gallery shown with path preserved');
    }

    // ============================================================================
    // CLEANUP
    // ============================================================================

    function cleanup() {
        console.log('  🧹 Ch1 cleanup');
        clearAll();
        coords = null;
        total = 0;
    }

    // ============================================================================
    // RETURN CONTROLLER
    // ============================================================================

    return {
        stop: cleanup,
        showSTS,
        showMain: showSTS,
        showPath,
        showGallery,
        showGalleryKeepPath,
        pause: stopAnim,
        resume: () => {
            if (coords && !running && progress < total - 1) {
                running = true;
                startT = performance.now() - (progress/total) * CONFIG.ANIMATION_DURATION;
                animate();
            }
        },
        getProgress: () => total ? progress / total : 0,
        isComplete: () => progress >= total - 1
    };
}

window.animateChapter1 = animateChapter1;
