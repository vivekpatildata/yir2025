// ============================================================================
// CHAPTER 4 ANIMATION - KIBA: AIS Spoofing Iran to Mozambique
// Story: Barbados-flagged bulk carrier conducted AIS spoofing 30 Apr - 20 May 2025.
// While broadcasting AIS along Oman shores, detected at Asalouyeh Port, Iran.
// Ceased spoofing 21 May, transited to Beira Port, Mozambique arriving ~30 Jun.
// ============================================================================

function animateChapter4(map, chapterConfig) {
    console.log('Chapter 4: Init - KIBA');

    // ============================================================================
    // CUSTOMIZATION OPTIONS
    // ============================================================================

    const CONFIG = {
        // --- COLORS ---
        LINE_COLOR: '#00ff88',           // Neon green track
        GLOW_COLOR: '#00ff88',           // Track glow
        LIGHT_DET_COLOR: '#00a3e3',      // Blue for light detection
        DARK_DET_COLOR: '#FFA500',       // Orange for dark detection
        SPOOF_COLOR: '#ff4d4d',          // Red for spoofing marker

        // --- ANIMATION ---
        MAIN_DURATION: 2500,             // Main chapter animation speed (ms)
        H1_DURATION: 3000,               // H1 scroll animation speed (ms)

        // --- SVG MARKER FILES ---
        SVG_LIGHT: 'lightdetection.svg',
        SVG_DARK: 'darkdetection.svg',
        SVG_SPOOF: 'spoofing.svg',

        // --- MARKER SIZES ---
        LIGHT_MARKER_SIZE: 32,
        DARK_MARKER_SIZE: 40,
        SPOOF_MARKER_SIZE: 38,

        // --- VESSEL MARKER ---
        VESSEL_SIZE: 14,
        VESSEL_BORDER: 0,
    };

    // ============================================================================
    // MAIN SCROLL MARKERS
    // ============================================================================

    // Dark Detection - Asalouyeh Port, Iran (first marker)
    const DARK_DETECTION = {
        COORDS: [52.5571, 27.5303],      // [lng, lat] - Your specified coordinates
        IMAGE: 'images/chapter4/chapter4A.png',
        IMG_WIDTH: 200,
        IMG_HEIGHT: 200,
        IMG_OFFSET: [0, -10],          // [x, y] offset - ADJUST AS NEEDED
    };

    // Spoofing Marker - Near Strait of Hormuz (second marker)
    const SPOOF = {
        COORDS: [55.1433, 26.1225],      // [lng, lat] - Your specified coordinates
        IMAGE: 'images/chapter4/chapter4B.png',
        IMG_WIDTH: 200,
        IMG_HEIGHT: 200,
        IMG_OFFSET: [10, 300],         // [x, y] offset - ADJUST AS NEEDED
    };

    // Light Detection - Exit point (third marker, after line animation starts)
    const LIGHT_DETECTION = {
        COORDS: [59.4570, 23.2565],      // [lng, lat] - Your specified coordinates
    };

    // ============================================================================
    // H1 SCROLL MARKERS (Transit to Mozambique)
    // ============================================================================

    const H1_MARKERS = {
        // Mozambique endpoint - last point of track
        MOZAMBIQUE: { lng: 34.822966666666666, lat: -19.865033333333333 },

        // Satellite image for Mozambique
        MOZAMBIQUE_IMAGE: 'images/chapter4/chapter4C.png',
        MOZAMBIQUE_IMG_WIDTH: 220,
        MOZAMBIQUE_IMG_HEIGHT: 180,
        MOZAMBIQUE_IMG_OFFSET: [0, -50],  // [x, y] offset - ADJUST AS NEEDED
    };

    // ============================================================================
    // STATE VARIABLES
    // ============================================================================

    const SOURCE_ID = 'ch4-src';
    const LAYER_ID = 'ch4-line';
    const GLOW_ID = 'ch4-glow';

    let coords = null;
    let total = 0;
    let animId = null;
    let progress = 0;
    let startT = null;
    let running = false;

    // Main scroll markers
    let vesselMkr = null;
    let darkDetMkr = null;
    let darkDetPopup = null;
    let spoofMkr = null;
    let spoofPopup = null;
    let lightDetMkr = null;

    // H1 scroll markers
    let mozambiqueMkr = null;
    let mozambiquePopup = null;

    // Track where main animation ends (for H1 to continue from)
    let mainEndIndex = 0;
    const MAIN_STOP_PCT = 0.30;  // Stop at 30% of track (exit Gulf of Oman)

    // ============================================================================
    // INJECT STYLES
    // ============================================================================

    if (!document.getElementById('ch4-css')) {
        const css = document.createElement('style');
        css.id = 'ch4-css';
        css.textContent = `
            /* === VESSEL MARKER === */
            .ch4-vessel {
                width: ${CONFIG.VESSEL_SIZE}px;
                height: ${CONFIG.VESSEL_SIZE}px;
                background: ${CONFIG.LINE_COLOR};
                border: ${CONFIG.VESSEL_BORDER}px solid #fff;
                border-radius: 50%;
                box-shadow: 0 0 15px ${CONFIG.LINE_COLOR}, 0 0 30px ${CONFIG.LINE_COLOR}40;
            }

            /* === LIGHT DETECTION MARKER (Blue Glow) === */
            .ch4-light-marker {
                cursor: pointer;
                transition: transform 0.3s ease, opacity 0.4s ease;
            }
            .ch4-light-marker:hover {
                transform: scale(1.15);
            }
            .ch4-light-marker img {
                width: ${CONFIG.LIGHT_MARKER_SIZE}px;
                height: auto;
                filter: drop-shadow(0 0 12px rgba(0, 163, 227, 0.9))
                        drop-shadow(0 0 20px rgba(0, 163, 227, 0.6))
                        drop-shadow(0 0 30px rgba(0, 163, 227, 0.4));
            }

            /* === DARK DETECTION MARKER (Orange Glow) === */
            .ch4-dark-marker {
                cursor: pointer;
                transition: transform 0.3s ease, opacity 0.4s ease;
            }
            .ch4-dark-marker:hover {
                transform: scale(1.15);
            }
            .ch4-dark-marker img {
                width: ${CONFIG.DARK_MARKER_SIZE}px;
                height: auto;
                filter: drop-shadow(0 0 8px rgba(255, 165, 0, 0.7))
                        drop-shadow(0 0 15px rgba(255, 165, 0, 0.4));
            }

            /* === SPOOFING MARKER (Red Glow) === */
            .ch4-spoof-marker {
                cursor: pointer;
                transition: transform 0.3s ease, opacity 0.4s ease;
            }
            .ch4-spoof-marker:hover {
                transform: scale(1.15);
            }
            .ch4-spoof-marker img {
                width: ${CONFIG.SPOOF_MARKER_SIZE}px;
                height: auto;
                filter: drop-shadow(0 0 12px rgba(255, 77, 77, 0.9))
                        drop-shadow(0 0 20px rgba(255, 77, 77, 0.6))
                        drop-shadow(0 0 30px rgba(255, 77, 77, 0.4));
            }

            /* === POPUP BASE === */
            .ch4-pop .mapboxgl-popup-tip { display: none !important; }
            .ch4-pop .mapboxgl-popup-content {
                padding: 0 !important;
                background: transparent !important;
                box-shadow: none !important;
                border: none !important;
                outline: none !important;
            }

            /* === DARK DETECTION SATELLITE IMAGE (Orange Glow) === */
            .ch4-dark-img-holder {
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
            }
            .ch4-dark-img {
                display: block;
                max-width: ${DARK_DETECTION.IMG_WIDTH}px;
                height: auto;
                border-radius: 6px;
                border: none !important;
                border-width: 0 !important;
                outline: none !important;
                box-shadow: none !important;
            }

            /* === SPOOFING SATELLITE IMAGE (Red Glow) === */
            .ch4-spoof-img-holder {
                display: inline-block;
                padding: 0 !important;
                border-radius: 10px;
                background: transparent !important;
                border: none !important;
                border-width: 0 !important;
                outline: none !important;
                box-shadow:
                    0 0 25px rgba(255, 77, 77, 0.35),
                    0 0 50px rgba(255, 77, 77, 0.15);
            }
            .ch4-spoof-img {
                display: block;
                max-width: ${SPOOF.IMG_WIDTH}px;
                height: auto;
                border-radius: 6px;
                border: none !important;
                border-width: 0 !important;
                outline: none !important;
                box-shadow: none !important;
            }

            /* === MOZAMBIQUE SATELLITE IMAGE (Blue Glow) === */
            .ch4-mozambique-img-holder {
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
            .ch4-mozambique-img {
                display: block;
                max-width: ${H1_MARKERS.MOZAMBIQUE_IMG_WIDTH}px;
                height: auto;
                border-radius: 6px;
                border: none !important;
                border-width: 0 !important;
                outline: none !important;
                box-shadow: none !important;
            }

            /* === RESPONSIVE - TABLET === */
            @media (max-width: 1024px) {
                .ch4-light-marker {
                    width: ${Math.round(CONFIG.LIGHT_MARKER_SIZE * 0.9)}px;
                    height: ${Math.round(CONFIG.LIGHT_MARKER_SIZE * 0.9)}px;
                }
                .ch4-dark-marker {
                    width: ${Math.round(CONFIG.DARK_MARKER_SIZE * 0.9)}px;
                    height: ${Math.round(CONFIG.DARK_MARKER_SIZE * 0.9)}px;
                }
                .ch4-spoof-marker {
                    width: ${Math.round(CONFIG.SPOOF_MARKER_SIZE * 0.9)}px;
                    height: ${Math.round(CONFIG.SPOOF_MARKER_SIZE * 0.9)}px;
                }
                .ch4-dark-img {
                    max-width: ${Math.round(DARK_DETECTION.IMG_WIDTH * 0.85)}px;
                }
                .ch4-spoof-img {
                    max-width: ${Math.round(SPOOF.IMG_WIDTH * 0.85)}px;
                }
                .ch4-mozambique-img {
                    max-width: ${Math.round(H1_MARKERS.MOZAMBIQUE_IMG_WIDTH * 0.85)}px;
                }
            }

            /* === RESPONSIVE - MOBILE === */
            @media (max-width: 768px) {
                .ch4-light-marker {
                    width: ${Math.round(CONFIG.LIGHT_MARKER_SIZE * 0.8)}px;
                    height: ${Math.round(CONFIG.LIGHT_MARKER_SIZE * 0.8)}px;
                }
                .ch4-dark-marker {
                    width: ${Math.round(CONFIG.DARK_MARKER_SIZE * 0.8)}px;
                    height: ${Math.round(CONFIG.DARK_MARKER_SIZE * 0.8)}px;
                }
                .ch4-spoof-marker {
                    width: ${Math.round(CONFIG.SPOOF_MARKER_SIZE * 0.8)}px;
                    height: ${Math.round(CONFIG.SPOOF_MARKER_SIZE * 0.8)}px;
                }
                .ch4-dark-img {
                    max-width: ${Math.round(DARK_DETECTION.IMG_WIDTH * 0.7)}px;
                }
                .ch4-spoof-img {
                    max-width: ${Math.round(SPOOF.IMG_WIDTH * 0.7)}px;
                }
                .ch4-mozambique-img {
                    max-width: ${Math.round(H1_MARKERS.MOZAMBIQUE_IMG_WIDTH * 0.7)}px;
                }
            }

            /* === RESPONSIVE - SMALL MOBILE === */
            @media (max-width: 480px) {
                .ch4-light-marker {
                    width: ${Math.round(CONFIG.LIGHT_MARKER_SIZE * 0.7)}px;
                    height: ${Math.round(CONFIG.LIGHT_MARKER_SIZE * 0.7)}px;
                }
                .ch4-dark-marker {
                    width: ${Math.round(CONFIG.DARK_MARKER_SIZE * 0.7)}px;
                    height: ${Math.round(CONFIG.DARK_MARKER_SIZE * 0.7)}px;
                }
                .ch4-spoof-marker {
                    width: ${Math.round(CONFIG.SPOOF_MARKER_SIZE * 0.7)}px;
                    height: ${Math.round(CONFIG.SPOOF_MARKER_SIZE * 0.7)}px;
                }
                .ch4-dark-img {
                    max-width: ${Math.round(DARK_DETECTION.IMG_WIDTH * 0.55)}px;
                }
                .ch4-spoof-img {
                    max-width: ${Math.round(SPOOF.IMG_WIDTH * 0.55)}px;
                }
                .ch4-mozambique-img {
                    max-width: ${Math.round(H1_MARKERS.MOZAMBIQUE_IMG_WIDTH * 0.55)}px;
                }
                .ch4-vessel {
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
        if (darkDetMkr) { darkDetMkr.remove(); darkDetMkr = null; }
        if (darkDetPopup) { darkDetPopup.remove(); darkDetPopup = null; }
        if (spoofMkr) { spoofMkr.remove(); spoofMkr = null; }
        if (spoofPopup) { spoofPopup.remove(); spoofPopup = null; }
        if (lightDetMkr) { lightDetMkr.remove(); lightDetMkr = null; }
        if (mozambiqueMkr) { mozambiqueMkr.remove(); mozambiqueMkr = null; }
        if (mozambiquePopup) { mozambiquePopup.remove(); mozambiquePopup = null; }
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

    // Create light detection marker (blue glow)
    function createLightMarker(svgFile) {
        const el = document.createElement('div');
        el.className = 'ch4-light-marker';
        el.innerHTML = `<img src="${svgFile}" alt="Light detection marker">`;
        return el;
    }

    // Create dark detection marker (orange glow)
    function createDarkMarker(svgFile) {
        const el = document.createElement('div');
        el.className = 'ch4-dark-marker';
        el.innerHTML = `<img src="${svgFile}" alt="Dark detection marker">`;
        return el;
    }

    // Create spoofing marker (red glow)
    function createSpoofMarker(svgFile) {
        const el = document.createElement('div');
        el.className = 'ch4-spoof-marker';
        el.innerHTML = `<img src="${svgFile}" alt="Spoofing marker">`;
        return el;
    }

    // ============================================================================
    // LOAD DATA
    // ============================================================================

    async function loadData() {
        if (coords) return true;
        try {
            const res = await fetch(chapterConfig?.dataFile || 'data/chapter4-kiba.geojson');
            const data = await res.json();

            let coordinates;
            if (data.type === 'Feature' && data.geometry?.coordinates) {
                coordinates = data.geometry.coordinates;
            } else if (data.type === 'LineString' && data.coordinates) {
                coordinates = data.coordinates;
            } else if (data.features?.[0]?.geometry?.coordinates) {
                coordinates = data.features[0].geometry.coordinates;
            }

            if (coordinates && coordinates.length) {
                coords = coordinates;
                total = coords.length;
                console.log(`  ✓ ${total} points loaded`);
                return true;
            }
        } catch(e) { console.error('Load error:', e); }
        return false;
    }

    // ============================================================================
    // SHOW MAIN (Main Chapter - Strait of Hormuz area with spoofing detection)
    // ============================================================================

    async function showMain() {
        console.log('  → showMain (Strait of Hormuz - Spoofing)');
        clearAll();

        await loadData();
        if (!coords || !coords.length) {
            console.error('No coordinates loaded for main scroll');
            return;
        }

        // Calculate end index for main scroll
        mainEndIndex = Math.floor(total * MAIN_STOP_PCT);

        // === FIRST: Place Dark Detection marker + satellite image ===
        const darkEl = createDarkMarker(CONFIG.SVG_DARK);
        darkDetMkr = new mapboxgl.Marker({ element: darkEl, anchor: 'center' })
            .setLngLat(DARK_DETECTION.COORDS)
            .addTo(map);

        darkDetPopup = new mapboxgl.Popup({
            closeButton: false,
            closeOnClick: false,
            className: 'ch4-pop',
            offset: DARK_DETECTION.IMG_OFFSET
        })
            .setLngLat(DARK_DETECTION.COORDS)
            .setHTML(`
                <div class="ch4-dark-img-holder">
                    <img class="ch4-dark-img" src="${DARK_DETECTION.IMAGE}">
                </div>
            `)
            .addTo(map);

        // === SECOND: Place Spoofing marker + satellite image ===
        const spoofEl = createSpoofMarker(CONFIG.SVG_SPOOF);
        spoofMkr = new mapboxgl.Marker({ element: spoofEl, anchor: 'center' })
            .setLngLat(SPOOF.COORDS)
            .addTo(map);

        spoofPopup = new mapboxgl.Popup({
            closeButton: false,
            closeOnClick: false,
            className: 'ch4-pop',
            offset: SPOOF.IMG_OFFSET
        })
            .setLngLat(SPOOF.COORDS)
            .setHTML(`
                <div class="ch4-spoof-img-holder">
                    <img class="ch4-spoof-img" src="${SPOOF.IMAGE}">
                </div>
            `)
            .addTo(map);

        // === THIRD: Setup source & layers for line animation ===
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
        vel.className = 'ch4-vessel';
        vesselMkr = new mapboxgl.Marker({ element: vel, anchor: 'center' })
            .setLngLat(coords[0]).addTo(map);

        // Start animation
        progress = 0;
        running = true;
        startT = performance.now();
        animateMain();
    }

    function animateMain() {
        if (!running || !coords) return;

        const elapsed = performance.now() - startT;
        const pct = Math.min(elapsed / CONFIG.MAIN_DURATION, 1);
        const idx = Math.floor(pct * mainEndIndex);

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

            // Calculate progress as percentage of MAIN portion
            const mainPct = progress / mainEndIndex;

            // Light Detection marker at ~80% of main animation
            if (mainPct >= 0.8 && !lightDetMkr) {
                const lightEl = createLightMarker(CONFIG.SVG_LIGHT);
                lightDetMkr = new mapboxgl.Marker({ element: lightEl, anchor: 'center' })
                    .setLngLat(LIGHT_DETECTION.COORDS)
                    .addTo(map);
            }
        }

        if (pct < 1) {
            animId = requestAnimationFrame(animateMain);
        } else {
            // Complete main animation
            const src = map.getSource(SOURCE_ID);
            if (src) {
                src.setData({
                    type: 'Feature',
                    geometry: { type: 'LineString', coordinates: coords.slice(0, mainEndIndex + 1) }
                });
            }
            if (vesselMkr) vesselMkr.setLngLat(coords[mainEndIndex]);

            // Ensure light detection marker exists
            if (!lightDetMkr) {
                const lightEl = createLightMarker(CONFIG.SVG_LIGHT);
                lightDetMkr = new mapboxgl.Marker({ element: lightEl, anchor: 'center' })
                    .setLngLat(LIGHT_DETECTION.COORDS)
                    .addTo(map);
            }

            running = false;
            console.log('  ✓ Main animation complete');
        }
    }

    // ============================================================================
    // SHOW H1 (H1 Scroll - Continue animation to Mozambique)
    // ============================================================================

    async function showH1() {
        console.log('  → showH1 (Continue to Mozambique)');
        clearAll();

        await loadData();
        if (!coords || !coords.length) return;

        // Recalculate mainEndIndex in case showMain wasn't called
        if (mainEndIndex === 0) {
            mainEndIndex = Math.floor(total * MAIN_STOP_PCT);
        }

        // Setup source & layers - start with the track up to where main left off
        map.addSource(SOURCE_ID, {
            type: 'geojson',
            data: { type: 'Feature', geometry: { type: 'LineString', coordinates: coords.slice(0, mainEndIndex + 1) } }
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

        // Vessel marker - start where main left off
        const vel = document.createElement('div');
        vel.className = 'ch4-vessel';
        vesselMkr = new mapboxgl.Marker({ element: vel, anchor: 'center' })
            .setLngLat(coords[mainEndIndex]).addTo(map);

        // Start animation from mainEndIndex
        progress = mainEndIndex;
        running = true;
        startT = performance.now();
        animateH1();
    }

    function animateH1() {
        if (!running || !coords) return;

        const elapsed = performance.now() - startT;
        const pct = Math.min(elapsed / CONFIG.H1_DURATION, 1);

        // Animate from mainEndIndex to end of track
        const remainingPoints = total - mainEndIndex;
        const idx = mainEndIndex + Math.floor(pct * remainingPoints);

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

            // Calculate progress within H1 portion
            const h1Pct = (progress - mainEndIndex) / remainingPoints;

            // At 90% of H1 animation, show Mozambique marker + satellite image
            if (h1Pct >= 0.9 && !mozambiqueMkr) {
                // Light detection marker at last point of track
                const lightEl = createLightMarker(CONFIG.SVG_LIGHT);
                mozambiqueMkr = new mapboxgl.Marker({ element: lightEl, anchor: 'center' })
                    .setLngLat([H1_MARKERS.MOZAMBIQUE.lng, H1_MARKERS.MOZAMBIQUE.lat])
                    .addTo(map);

                // Mozambique satellite image popup (blue glow)
                mozambiquePopup = new mapboxgl.Popup({
                    closeButton: false,
                    closeOnClick: false,
                    className: 'ch4-pop',
                    offset: H1_MARKERS.MOZAMBIQUE_IMG_OFFSET
                })
                    .setLngLat([H1_MARKERS.MOZAMBIQUE.lng, H1_MARKERS.MOZAMBIQUE.lat])
                    .setHTML(`
                        <div class="ch4-mozambique-img-holder">
                            <img class="ch4-mozambique-img" src="${H1_MARKERS.MOZAMBIQUE_IMAGE}">
                        </div>
                    `)
                    .addTo(map);
            }
        }

        if (pct < 1) {
            animId = requestAnimationFrame(animateH1);
        } else {
            // Complete - ensure full track is drawn
            const src = map.getSource(SOURCE_ID);
            if (src) {
                src.setData({ type: 'Feature', geometry: { type: 'LineString', coordinates: coords } });
            }
            if (vesselMkr) vesselMkr.setLngLat(coords[total - 1]);

            // Ensure marker + popup exist (fallback if not created during animation)
            if (!mozambiqueMkr) {
                const lightEl = createLightMarker(CONFIG.SVG_LIGHT);
                mozambiqueMkr = new mapboxgl.Marker({ element: lightEl, anchor: 'center' })
                    .setLngLat([H1_MARKERS.MOZAMBIQUE.lng, H1_MARKERS.MOZAMBIQUE.lat])
                    .addTo(map);
            }
            if (!mozambiquePopup) {
                mozambiquePopup = new mapboxgl.Popup({
                    closeButton: false,
                    closeOnClick: false,
                    className: 'ch4-pop',
                    offset: H1_MARKERS.MOZAMBIQUE_IMG_OFFSET
                })
                    .setLngLat([H1_MARKERS.MOZAMBIQUE.lng, H1_MARKERS.MOZAMBIQUE.lat])
                    .setHTML(`
                        <div class="ch4-mozambique-img-holder">
                            <img class="ch4-mozambique-img" src="${H1_MARKERS.MOZAMBIQUE_IMAGE}">
                        </div>
                    `)
                    .addTo(map);
            }

            running = false;
            console.log('  ✓ H1 animation complete (Mozambique)');
        }
    }

    // ============================================================================
    // CLEANUP
    // ============================================================================

    function cleanup() {
        console.log('  🧹 Ch4 cleanup');
        clearAll();
        coords = null;
        total = 0;
    }

    // ============================================================================
    // RETURN CONTROLLER
    // ============================================================================

    return {
        stop: cleanup,
        showMain,
        showH1,
        pause: stopAnim,
        resume: () => {
            if (coords && !running && progress < total - 1) {
                running = true;
                startT = performance.now() - (progress/total) * CONFIG.H1_DURATION;
                animateH1();
            }
        },
        getProgress: () => total ? progress / total : 0,
        isComplete: () => progress >= total - 1
    };
}

window.animateChapter4 = animateChapter4;
