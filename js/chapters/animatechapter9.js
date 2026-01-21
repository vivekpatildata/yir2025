// ============================================================================
// CHAPTER 9 ANIMATION - ARCTIC VOSTOK: Sanctioned Russian LNG to China
// Two-phase animation: Main scroll (Koryak FSU) + H1 (transit to Beihai)
// ============================================================================

function animateChapter9(map, chapterConfig) {
    console.log('Chapter 9: Init - ARCTIC VOSTOK');

    // ============================================================================
    // CUSTOMIZATION OPTIONS
    // ============================================================================

    const CONFIG = {
        // --- COLORS ---
        LINE_COLOR: '#00ff88',           // Green for AIS track
        GLOW_COLOR: '#00ff88',

        // --- ANIMATION TIMING ---
        AIS_ANIMATION_DURATION: 3500,    // Track animation speed (ms) - faster
        MARKER_DELAY: 300,               // Delay between marker appearances

        // --- SVG MARKER SIZE ---
        MARKER_SIZE: 40,

        // --- MARKER LOCATIONS [lng, lat] ---

        // Bunkering Detection: Koryak FSU - Aug 29 - Sep 5, 2025 - Loading LNG (Ship-to-Ship)
        BUNKERING_MKR: [159.8411, 53.2713],
        BUNKERING_MKR_LABEL: '29 Aug - 05 Sep 2025',
        BUNKERING_MKR_SUBLABEL: 'Loading LNG from KORYAK FSU',

        // Light Detection 2: Gulf of Tonkin holding - 20-25 Sep 2025
        LIGHT_MKR_2: [108.5, 18.5],
        LIGHT_MKR_2_LABEL: '20-25 Sep 2025',
        LIGHT_MKR_2_SUBLABEL: 'Holding south of Hainan Island',

        // Light Detection 3: Beihai LNG Terminal - 28-30 Sep 2025
        LIGHT_MKR_3: [109.1, 21.45],
        LIGHT_MKR_3_LABEL: '28-30 Sep 2025',
        LIGHT_MKR_3_SUBLABEL: 'Docked at Beihai LNG Terminal',

        // --- SATELLITE IMAGE LOCATIONS [lng, lat] ---
        BUNKERING_IMG: [159.8411, 53.2713],
        BUNKERING_IMG_PATH: 'images/chapter9/chapter9A.png',
        BUNKERING_IMG_OFFSET: [200, 0],

        LIGHT_IMG_2: [108.5, 18.5],
        LIGHT_IMG_2_PATH: 'images/chapter9/chapter9B.png',
        LIGHT_IMG_2_OFFSET: [-200, 0],

        LIGHT_IMG_3: [109.1, 21.45],
        LIGHT_IMG_3_PATH: 'images/chapter9/chapter9C.png',
        LIGHT_IMG_3_OFFSET: [-200, 60],

        // --- IMAGE PLACEHOLDER SETTINGS ---
        IMG_WIDTH: 200,
        IMG_HEIGHT: 130,

        // --- VESSEL MARKER ---
        VESSEL_SIZE: 12,
    };

    // ============================================================================
    // STATE
    // ============================================================================

    const SOURCE_AIS = 'ch9-ais-src';
    const LAYER_AIS = 'ch9-ais-line';
    const LAYER_AIS_GLOW = 'ch9-ais-glow';

    let aisCoords = null;

    let animId = null;
    let progress = 0;
    let startT = null;
    let running = false;
    let phase = 'main';  // 'main' -> 'h1' -> 'complete'

    // Markers and popups
    let vesselMkr = null;
    let bunkeringMkr = null;
    let lightMkr2 = null;
    let lightMkr3 = null;

    let bunkeringPopup = null;
    let lightPopup2 = null;
    let lightPopup3 = null;

    // Track which markers have been shown
    let bunkeringMkrShown = false;
    let lightMkr2Shown = false;
    let lightMkr3Shown = false;

    // Track if H1 animation has started
    let h1AnimationStarted = false;

    // ============================================================================
    // INJECT STYLES
    // ============================================================================

    if (!document.getElementById('ch9-css')) {
        const css = document.createElement('style');
        css.id = 'ch9-css';
        css.textContent = `
            /* === VESSEL MARKER === */
            .ch9-vessel {
                width: ${CONFIG.VESSEL_SIZE}px;
                height: ${CONFIG.VESSEL_SIZE}px;
                background: ${CONFIG.LINE_COLOR};
                border-radius: 50%;
                box-shadow: 0 0 15px ${CONFIG.LINE_COLOR}, 0 0 30px ${CONFIG.LINE_COLOR}40;
                transition: transform 0.1s ease;
            }

            /* === BUNKERING DETECTION MARKER (Cyan Glow) === */
            .ch9-bunkering-marker {
                cursor: pointer;
                transition: transform 0.3s ease, opacity 0.4s ease;
                opacity: 0;
            }
            .ch9-bunkering-marker.visible {
                opacity: 1;
            }
            .ch9-bunkering-marker:hover {
                transform: scale(1.15);
            }
            .ch9-bunkering-marker img {
                width: ${CONFIG.MARKER_SIZE}px;
                height: auto;
                filter: drop-shadow(0 0 12px rgba(0, 163, 227, 0.9))
                        drop-shadow(0 0 20px rgba(0, 163, 227, 0.6))
                        drop-shadow(0 0 30px rgba(0, 163, 227, 0.4));
            }

            /* === LIGHT DETECTION MARKER (Blue Glow) === */
            .ch9-light-marker {
                cursor: pointer;
                transition: transform 0.3s ease, opacity 0.4s ease;
                opacity: 0;
            }
            .ch9-light-marker.visible {
                opacity: 1;
            }
            .ch9-light-marker:hover {
                transform: scale(1.15);
            }
            .ch9-light-marker img {
                width: ${CONFIG.MARKER_SIZE}px;
                height: auto;
                filter: drop-shadow(0 0 12px rgba(0, 163, 227, 0.9))
                        drop-shadow(0 0 20px rgba(0, 163, 227, 0.6))
                        drop-shadow(0 0 30px rgba(0, 163, 227, 0.4));
            }

            /* === POPUP BASE === */
            .ch9-pop .mapboxgl-popup-tip { display: none !important; }
            .ch9-pop .mapboxgl-popup-content {
                padding: 0 !important;
                background: transparent !important;
                box-shadow: none !important;
                border: none !important;
                outline: none !important;
            }

            /* === SATELLITE IMAGES (Direct - No Container) === */
            .ch9-sat-img {
                display: block;
                max-width: ${CONFIG.IMG_WIDTH}px;
                height: auto;
                border-radius: 6px;
                box-shadow:
                    0 0 25px rgba(0, 163, 227, 0.35),
                    0 0 50px rgba(0, 163, 227, 0.15);
            }

            /* === IMAGE PLACEHOLDER (shown while loading) === */
            .ch9-img-placeholder {
                width: ${CONFIG.IMG_WIDTH}px;
                height: ${CONFIG.IMG_HEIGHT}px;
                border-radius: 6px;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                font-family: 'Inter', sans-serif;
                font-size: 10px;
                font-weight: 500;
                letter-spacing: 0.5px;
                text-transform: uppercase;
                opacity: 0;
                transition: opacity 0.4s ease;
                gap: 4px;
            }

            .ch9-img-placeholder.visible {
                opacity: 1;
            }

            /* Blue placeholder */
            .ch9-img-placeholder.blue {
                background: rgba(0, 163, 227, 0.15);
                border: 2px solid rgba(0, 163, 227, 0.6);
                color: rgba(0, 163, 227, 0.9);
                box-shadow: 0 0 20px rgba(0, 163, 227, 0.3);
            }

            .ch9-popup-label {
                font-size: 11px;
                font-weight: 600;
                margin-bottom: 2px;
            }

            .ch9-popup-sublabel {
                font-size: 8px;
                opacity: 0.7;
                text-align: center;
                max-width: 180px;
            }

            /* === LEGEND === */
            .ch9-legend {
                position: absolute;
                bottom: 30px;
                left: 30px;
                background: rgba(17, 19, 38, 0.9);
                backdrop-filter: blur(10px);
                border-radius: 8px;
                padding: 16px 20px;
                font-family: 'Inter', sans-serif;
                z-index: 100;
                border: 1px solid rgba(255,255,255,0.1);
                opacity: 0;
                transform: translateY(20px);
                transition: opacity 0.5s ease, transform 0.5s ease;
            }

            .ch9-legend.visible {
                opacity: 1;
                transform: translateY(0);
            }

            .ch9-legend-title {
                font-size: 11px;
                font-weight: 600;
                letter-spacing: 1px;
                text-transform: uppercase;
                color: rgba(255,255,255,0.6);
                margin-bottom: 12px;
            }

            .ch9-legend-item {
                display: flex;
                align-items: center;
                gap: 10px;
                margin-bottom: 8px;
                font-size: 12px;
                color: rgba(255,255,255,0.85);
            }

            .ch9-legend-item:last-child {
                margin-bottom: 0;
            }

            .ch9-legend-line {
                width: 24px;
                height: 3px;
                border-radius: 2px;
                background: ${CONFIG.LINE_COLOR};
            }

            .ch9-legend-icon {
                width: 20px;
                height: auto;
            }

            /* === RESPONSIVE - TABLET === */
            @media (max-width: 1024px) {
                .ch9-bunkering-marker img,
                .ch9-light-marker img {
                    width: ${Math.round(CONFIG.MARKER_SIZE * 0.9)}px;
                }
                .ch9-sat-img {
                    max-width: ${Math.round(CONFIG.IMG_WIDTH * 0.85)}px;
                }
                .ch9-legend {
                    padding: 14px 18px;
                }
            }

            /* === RESPONSIVE - MOBILE === */
            @media (max-width: 768px) {
                .ch9-bunkering-marker img,
                .ch9-light-marker img {
                    width: ${Math.round(CONFIG.MARKER_SIZE * 0.8)}px;
                }
                .ch9-sat-img {
                    max-width: ${Math.round(CONFIG.IMG_WIDTH * 0.7)}px;
                }
                .ch9-legend {
                    bottom: 20px;
                    left: 20px;
                    padding: 12px 16px;
                }
                .ch9-legend-item {
                    font-size: 11px;
                }
            }

            /* === RESPONSIVE - SMALL MOBILE === */
            @media (max-width: 480px) {
                .ch9-bunkering-marker img,
                .ch9-light-marker img {
                    width: ${Math.round(CONFIG.MARKER_SIZE * 0.7)}px;
                }
                .ch9-sat-img {
                    max-width: ${Math.round(CONFIG.IMG_WIDTH * 0.55)}px;
                }
                .ch9-vessel {
                    width: ${Math.round(CONFIG.VESSEL_SIZE * 0.8)}px;
                    height: ${Math.round(CONFIG.VESSEL_SIZE * 0.8)}px;
                }
                .ch9-legend {
                    bottom: 15px;
                    left: 15px;
                    padding: 10px 14px;
                }
                .ch9-legend-title {
                    font-size: 10px;
                    margin-bottom: 10px;
                }
                .ch9-legend-item {
                    font-size: 10px;
                    gap: 8px;
                    margin-bottom: 6px;
                }
                .ch9-legend-line {
                    width: 20px;
                }
                .ch9-legend-icon {
                    width: 16px;
                }
            }
        `;
        document.head.appendChild(css);
    }

    // ============================================================================
    // CLEANUP
    // ============================================================================

    function stopAnim() {
        if (animId) { cancelAnimationFrame(animId); animId = null; }
        running = false;
    }

    function clearMarkers() {
        [vesselMkr, bunkeringMkr, lightMkr2, lightMkr3].forEach(m => m?.remove());
        vesselMkr = bunkeringMkr = lightMkr2 = lightMkr3 = null;

        [bunkeringPopup, lightPopup2, lightPopup3].forEach(p => p?.remove());
        bunkeringPopup = lightPopup2 = lightPopup3 = null;

        bunkeringMkrShown = lightMkr2Shown = lightMkr3Shown = false;

        const legend = document.querySelector('.ch9-legend');
        if (legend) legend.remove();
    }

    function clearLayers() {
        [LAYER_AIS, LAYER_AIS_GLOW].forEach(id => {
            if (map.getLayer(id)) map.removeLayer(id);
        });
        [SOURCE_AIS].forEach(id => {
            if (map.getSource(id)) map.removeSource(id);
        });
    }

    function clearAll() {
        stopAnim();
        clearMarkers();
        clearLayers();
        progress = 0;
        phase = 'main';
        h1AnimationStarted = false;
    }

    // ============================================================================
    // LOAD DATA
    // ============================================================================

    async function loadData() {
        if (aisCoords) return true;
        try {
            const res = await fetch(chapterConfig?.dataFile || 'data/chapter9-arcticvostok.geojson');
            const data = await res.json();
            if (data?.features?.[0]?.geometry?.coordinates) {
                aisCoords = data.features[0].geometry.coordinates;
                console.log(`  Loaded ${aisCoords.length} AIS coordinates`);
                return true;
            }
        } catch (e) {
            console.error('Chapter 9 load error:', e);
        }
        return false;
    }

    // ============================================================================
    // MARKER HELPERS
    // ============================================================================

    function createBunkeringMarker(svgPath) {
        const el = document.createElement('div');
        el.className = 'ch9-bunkering-marker';
        el.innerHTML = `<img src="${svgPath}" alt="Bunkering Detection">`;
        return el;
    }

    function createLightMarker(svgPath) {
        const el = document.createElement('div');
        el.className = 'ch9-light-marker';
        el.innerHTML = `<img src="${svgPath}" alt="Light Detection">`;
        return el;
    }

    function showMarker(marker) {
        if (marker?.getElement) {
            marker.getElement().classList.add('visible');
        }
    }

    function createImagePopup(lngLat, imagePath, colorType, offset, label, sublabel) {
        const uniqueId = `ph-${Date.now()}-${Math.random().toString(36).substr(2,5)}`;
        return new mapboxgl.Popup({
            closeButton: false,
            closeOnClick: false,
            className: 'ch9-pop',
            offset: offset
        })
            .setLngLat(lngLat)
            .setHTML(`
                <div class="ch9-img-placeholder ${colorType}" id="${uniqueId}">
                    <span class="ch9-popup-label">${label}</span>
                    <span class="ch9-popup-sublabel">${sublabel || 'SAT IMAGE'}</span>
                </div>
                <img class="ch9-sat-img" src="${imagePath}"
                     style="display:none;"
                     onload="this.style.display='block'; this.previousElementSibling.style.display='none';"
                     onerror="this.style.display='none';">
            `)
            .addTo(map);
    }

    function showPopup(popup) {
        if (popup) {
            const el = popup.getElement();
            if (el) {
                const placeholder = el.querySelector('.ch9-img-placeholder');
                if (placeholder) placeholder.classList.add('visible');
            }
        }
    }

    // ============================================================================
    // CREATE LEGEND
    // ============================================================================

    function createLegend() {
        const existing = document.querySelector('.ch9-legend');
        if (existing) existing.remove();

        const legend = document.createElement('div');
        legend.className = 'ch9-legend';
        legend.innerHTML = `
            <div class="ch9-legend-title">Legend</div>
            <div class="ch9-legend-item">
                <div class="ch9-legend-line"></div>
                <span>ARCTIC VOSTOK AIS Track</span>
            </div>
            <div class="ch9-legend-item">
                <img class="ch9-legend-icon" src="lightdetection.svg" alt="">
                <span>Light Detection</span>
            </div>
            <div class="ch9-legend-item">
                <img class="ch9-legend-icon" src="bunkering.svg" alt="">
                <span>Bunkering Detection</span>
            </div>
        `;

        document.body.appendChild(legend);
        setTimeout(() => legend.classList.add('visible'), 100);
    }

    // ============================================================================
    // SHOW MAIN - Initial view at Koryak FSU with first light detection marker
    // ============================================================================

    async function showMain() {
        console.log('  showMain (ARCTIC VOSTOK - Koryak FSU)');
        clearAll();

        await loadData();
        if (!aisCoords?.length) return;

        // Add AIS track source - starts empty
        map.addSource(SOURCE_AIS, {
            type: 'geojson',
            data: { type: 'Feature', geometry: { type: 'LineString', coordinates: [] } }
        });

        // AIS Glow
        map.addLayer({
            id: LAYER_AIS_GLOW,
            type: 'line',
            source: SOURCE_AIS,
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: {
                'line-color': CONFIG.GLOW_COLOR,
                'line-width': 10,
                'line-opacity': 0.3,
                'line-blur': 5
            }
        });

        // AIS Main (solid)
        map.addLayer({
            id: LAYER_AIS,
            type: 'line',
            source: SOURCE_AIS,
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: {
                'line-color': CONFIG.LINE_COLOR,
                'line-width': 3,
                'line-opacity': 0.95
            }
        });

        // Create bunkering marker immediately (Koryak FSU - Ship-to-Ship transfer)
        const bunkeringEl = createBunkeringMarker('bunkering.svg');
        bunkeringMkr = new mapboxgl.Marker({ element: bunkeringEl, anchor: 'center' })
            .setLngLat(CONFIG.BUNKERING_MKR)
            .addTo(map);
        bunkeringPopup = createImagePopup(
            CONFIG.BUNKERING_IMG,
            CONFIG.BUNKERING_IMG_PATH,
            'blue',
            CONFIG.BUNKERING_IMG_OFFSET,
            CONFIG.BUNKERING_MKR_LABEL,
            CONFIG.BUNKERING_MKR_SUBLABEL
        );
        setTimeout(() => {
            showMarker(bunkeringMkr);
            showPopup(bunkeringPopup);
            bunkeringMkrShown = true;
        }, 300);

        // Create legend
        createLegend();

        phase = 'main';
        console.log('  Main scroll complete - Koryak FSU marker shown');
    }

    // ============================================================================
    // SHOW H1 - Animate vessel path with remaining detections
    // ============================================================================

    function showH1() {
        console.log('  showH1 (ARCTIC VOSTOK - Transit Animation)');

        if (h1AnimationStarted) {
            console.log('  H1 animation already started, skipping...');
            return;
        }
        h1AnimationStarted = true;

        if (!aisCoords?.length) {
            console.log('  No AIS coords, loading data...');
            loadData().then(() => {
                if (aisCoords?.length) startH1Animation();
            });
            return;
        }

        startH1Animation();
    }

    function startH1Animation() {
        console.log('  Starting H1 animation with', aisCoords.length, 'coordinates');

        // Ensure source exists - recreate if needed
        if (!map.getSource(SOURCE_AIS)) {
            console.log('  Recreating AIS source for H1...');
            map.addSource(SOURCE_AIS, {
                type: 'geojson',
                data: { type: 'Feature', geometry: { type: 'LineString', coordinates: [aisCoords[0]] } }
            });
        }

        // Ensure layers exist - recreate if needed
        if (!map.getLayer(LAYER_AIS_GLOW)) {
            console.log('  Recreating AIS glow layer for H1...');
            map.addLayer({
                id: LAYER_AIS_GLOW,
                type: 'line',
                source: SOURCE_AIS,
                layout: { 'line-join': 'round', 'line-cap': 'round' },
                paint: {
                    'line-color': CONFIG.GLOW_COLOR,
                    'line-width': 10,
                    'line-opacity': 0.3,
                    'line-blur': 5
                }
            });
        }

        if (!map.getLayer(LAYER_AIS)) {
            console.log('  Recreating AIS line layer for H1...');
            map.addLayer({
                id: LAYER_AIS,
                type: 'line',
                source: SOURCE_AIS,
                layout: { 'line-join': 'round', 'line-cap': 'round' },
                paint: {
                    'line-color': CONFIG.LINE_COLOR,
                    'line-width': 3,
                    'line-opacity': 0.95
                }
            });
        }

        // Start animation
        progress = 0;
        phase = 'h1';
        running = true;
        startT = performance.now();
        animate();
    }

    // ============================================================================
    // ANIMATION
    // ============================================================================

    function animate() {
        if (!running) return;

        const elapsed = performance.now() - startT;

        if (phase === 'h1') {
            animateH1(elapsed);
        }

        if (running) {
            animId = requestAnimationFrame(animate);
        }
    }

    function animateH1(elapsed) {
        // Two-phase timing: first 50% of line at normal speed, last 50% much slower
        // Time allocation: 30% of duration for first half, 70% for second half
        const FIRST_HALF_TIME_RATIO = 0.3;  // First 50% of line takes 30% of time
        const SECOND_HALF_TIME_RATIO = 0.7; // Last 50% of line takes 70% of time (much slower)

        const totalDuration = CONFIG.AIS_ANIMATION_DURATION;
        const firstHalfDuration = totalDuration * FIRST_HALF_TIME_RATIO;

        let pct;
        if (elapsed <= firstHalfDuration) {
            // First phase: 0-50% of line in first 40% of time
            const phaseProgress = elapsed / firstHalfDuration;
            pct = phaseProgress * 0.5; // Maps 0-1 to 0-0.5
        } else {
            // Second phase: 50-100% of line in remaining 60% of time (slower)
            const phaseElapsed = elapsed - firstHalfDuration;
            const secondHalfDuration = totalDuration * SECOND_HALF_TIME_RATIO;
            const phaseProgress = Math.min(phaseElapsed / secondHalfDuration, 1);
            pct = 0.5 + (phaseProgress * 0.5); // Maps 0-1 to 0.5-1.0
        }

        pct = Math.min(pct, 1);
        const total = aisCoords.length;
        const idx = Math.floor(pct * (total - 1));

        // Build line coordinates up to current index
        const lineCoords = aisCoords.slice(0, idx + 1);

        // Update line - every frame
        const src = map.getSource(SOURCE_AIS);
        if (src && lineCoords.length > 0) {
            src.setData({
                type: 'Feature',
                geometry: { type: 'LineString', coordinates: lineCoords }
            });
        }

        // Track progress for marker triggers
        progress = idx;

        // Light Detection 2: Gulf of Tonkin (~60% through track)
        if (!lightMkr2Shown && pct >= 0.60) {
            lightMkr2Shown = true;
            const lightEl2 = createLightMarker('lightdetection.svg');
            lightMkr2 = new mapboxgl.Marker({ element: lightEl2, anchor: 'center' })
                .setLngLat(CONFIG.LIGHT_MKR_2)
                .addTo(map);
            lightPopup2 = createImagePopup(
                CONFIG.LIGHT_IMG_2,
                CONFIG.LIGHT_IMG_2_PATH,
                'blue',
                CONFIG.LIGHT_IMG_2_OFFSET,
                CONFIG.LIGHT_MKR_2_LABEL,
                CONFIG.LIGHT_MKR_2_SUBLABEL
            );
            setTimeout(() => {
                showMarker(lightMkr2);
                showPopup(lightPopup2);
            }, 50);
        }

        // Light Detection 3: Beihai (~90% through track)
        if (!lightMkr3Shown && pct >= 0.90) {
            lightMkr3Shown = true;
            const lightEl3 = createLightMarker('lightdetection.svg');
            lightMkr3 = new mapboxgl.Marker({ element: lightEl3, anchor: 'center' })
                .setLngLat(CONFIG.LIGHT_MKR_3)
                .addTo(map);
            lightPopup3 = createImagePopup(
                CONFIG.LIGHT_IMG_3,
                CONFIG.LIGHT_IMG_3_PATH,
                'blue',
                CONFIG.LIGHT_IMG_3_OFFSET,
                CONFIG.LIGHT_MKR_3_LABEL,
                CONFIG.LIGHT_MKR_3_SUBLABEL
            );
            setTimeout(() => {
                showMarker(lightMkr3);
                showPopup(lightPopup3);
            }, 50);
        }

        if (pct >= 1) {
            // Complete H1 phase - ensure full path is drawn
            const src = map.getSource(SOURCE_AIS);
            if (src) {
                src.setData({
                    type: 'Feature',
                    geometry: { type: 'LineString', coordinates: aisCoords }
                });
            }

            // Ensure all markers are shown at completion (fallback)
            if (!lightMkr2Shown) {
                const lightEl2 = createLightMarker('lightdetection.svg');
                lightMkr2 = new mapboxgl.Marker({ element: lightEl2, anchor: 'center' })
                    .setLngLat(CONFIG.LIGHT_MKR_2)
                    .addTo(map);
                lightPopup2 = createImagePopup(
                    CONFIG.LIGHT_IMG_2,
                    CONFIG.LIGHT_IMG_2_PATH,
                    'blue',
                    CONFIG.LIGHT_IMG_2_OFFSET,
                    CONFIG.LIGHT_MKR_2_LABEL,
                    CONFIG.LIGHT_MKR_2_SUBLABEL
                );
                showMarker(lightMkr2);
                showPopup(lightPopup2);
                lightMkr2Shown = true;
            }

            if (!lightMkr3Shown) {
                const lightEl3 = createLightMarker('lightdetection.svg');
                lightMkr3 = new mapboxgl.Marker({ element: lightEl3, anchor: 'center' })
                    .setLngLat(CONFIG.LIGHT_MKR_3)
                    .addTo(map);
                lightPopup3 = createImagePopup(
                    CONFIG.LIGHT_IMG_3,
                    CONFIG.LIGHT_IMG_3_PATH,
                    'blue',
                    CONFIG.LIGHT_IMG_3_OFFSET,
                    CONFIG.LIGHT_MKR_3_LABEL,
                    CONFIG.LIGHT_MKR_3_SUBLABEL
                );
                showMarker(lightMkr3);
                showPopup(lightPopup3);
                lightMkr3Shown = true;
            }

            phase = 'complete';
            running = false;
            console.log('  ✓ Animation complete (ARCTIC VOSTOK)');
        }
    }

    // ============================================================================
    // PUBLIC API
    // ============================================================================

    return {
        showMain,
        showH1,
        stop: clearAll,
        cleanup: clearAll,
        pause: stopAnim,
        resume: () => {
            if (!running && aisCoords) {
                running = true;
                animate();
            }
        },
        getProgress: () => {
            if (!aisCoords) return 0;
            if (phase === 'main') return 0;
            if (phase === 'h1') return progress / aisCoords.length;
            return 1;
        },
        isComplete: () => phase === 'complete'
    };
}

window.animateChapter9 = animateChapter9;
