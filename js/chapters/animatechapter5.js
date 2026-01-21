// ============================================================================
// CHAPTER 5 ANIMATION - FALCON: AIS Spoofing for Russian LPG
// Story: Cameroon-flagged LPG tanker FALCON spoofed AIS 25 May - 31 May 2025.
// Broadcast fake position 50km NE of Tallinn, Estonia while actually at
// Luga Bay / Ust-Luga Port, Russia to load Russian LPG.
// ============================================================================

function animateChapter5(map, chapterConfig) {
    console.log('Chapter 5: Init - FALCON');

    // ============================================================================
    // CUSTOMIZATION OPTIONS
    // ============================================================================

    const CONFIG = {
        // --- COLORS ---
        LINE_COLOR: '#00ff88',           // Neon green AIS track (consistent with other chapters)
        GLOW_COLOR: '#00ff88',           // Track glow
        LIGHT_DET_COLOR: '#00a3e3',      // Blue for light detection
        DARK_DET_COLOR: '#FFA500',       // Orange/Yellow for dark detection
        UNATTR_COLOR: '#ff4d4d',         // Red for unattributed detection
        SPOOF_COLOR: '#ff4d4d',          // Red for spoofing marker

        // --- ANIMATION ---
        MAIN_DURATION: 4000,             // Animation speed (ms) - single scroll

        // --- SVG MARKER FILES ---
        SVG_LIGHT: 'lightdetection.svg',
        SVG_DARK: 'darkdetection.svg',
        SVG_UNATTR: 'unattributed.svg',
        SVG_SPOOF: 'spoofing.svg',

        // --- MARKER SIZES ---
        LIGHT_MARKER_SIZE: 32,
        DARK_MARKER_SIZE: 40,
        UNATTR_MARKER_SIZE: 38,
        SPOOF_MARKER_SIZE: 38,

        // --- VESSEL MARKER ---
        VESSEL_SIZE: 14,
        VESSEL_BORDER: 0,
    };

    // ============================================================================
    // MARKER LOCATIONS (in sequence order as the line animates)
    // ============================================================================

    // MARKER 1: Light Detection - Baltic Sea (24 May 2025)
    const LIGHT_DET = {
        COORDS: [14.5427, 55.3255],       // [lng, lat] - Baltic Sea
        IMAGE: 'images/chapter5/chapter5A.png',
        IMG_WIDTH: 200,
        IMG_HEIGHT: 200,
        IMG_OFFSET: [0, 0],
    };

    // MARKER 2: Spoofing Zone (near Tallinn, Estonia - fake AIS position)
    const SPOOF = {
        COORDS: [25.3229, 59.7881],             // [lng, lat] - 50km NE of Tallinn
    };

    // MARKER 3: Dark Detection at Luga Bay (actual position)
    const DARK_DET = {
        COORDS: [28.4296, 59.8162],       // [lng, lat] - Luga Bay, Russia
    };

    // MARKER 4: Unattributed Detection (near dark detection)
    const UNATTR_DET = {
        COORDS: [28.3799, 59.6754],       // [lng, lat] - Ust-Luga
    };

    // Combined satellite images for Dark + Unattributed (horizontally stacked)
    const RUSSIA_IMAGES = {
        IMAGE_DARK: 'images/chapter5/chapter5B.png',      // Yellow/orange glow
        IMAGE_UNATTR: 'images/chapter5/chapter5C.png',    // Red glow
        IMG_WIDTH: 180,
        IMG_HEIGHT: 150,
        IMG_OFFSET: [-140, 0],
    };

    // MARKER 5: Final Light Detection (on return journey)
    const LIGHT_DET_FINAL = {
        COORDS: [11.4556, 56.3483],       // [lng, lat] - Return journey
        IMAGE: 'images/chapter5/chapter5D.png',
        IMG_WIDTH: 200,
        IMG_HEIGHT: 200,
        IMG_OFFSET: [0, 0],
    };

    // ============================================================================
    // STATE VARIABLES
    // ============================================================================

    const SOURCE_ID = 'ch5-src';
    const LAYER_ID = 'ch5-line';
    const GLOW_ID = 'ch5-glow';

    let coords = null;
    let total = 0;
    let animId = null;
    let progress = 0;
    let startT = null;
    let running = false;

    // Markers
    let vesselMkr = null;
    let lightDetMkr = null;
    let lightDetPopup = null;
    let spoofMkr = null;
    let darkDetMkr = null;
    let unattrDetMkr = null;
    let russiaPopup = null;
    let lightDetFinalMkr = null;
    let lightDetFinalPopup = null;

    // Percentage thresholds for marker appearance during animation
    const PCT_LIGHT = 0.20;      // Light detection at 20%
    const PCT_SPOOF = 0.35;      // Spoofing marker at 35%
    const PCT_DARK = 0.40;       // Dark detection at 40%
    const PCT_UNATTR = 0.45;     // Unattributed at 45%
    const PCT_LIGHT_FINAL = 0.85; // Final light detection at 85%

    // ============================================================================
    // INJECT STYLES
    // ============================================================================

    if (!document.getElementById('ch5-css')) {
        const css = document.createElement('style');
        css.id = 'ch5-css';
        css.textContent = `
            /* === VESSEL MARKER === */
            .ch5-vessel {
                width: ${CONFIG.VESSEL_SIZE}px;
                height: ${CONFIG.VESSEL_SIZE}px;
                background: ${CONFIG.LINE_COLOR};
                border: ${CONFIG.VESSEL_BORDER}px solid #fff;
                border-radius: 50%;
                box-shadow: 0 0 15px ${CONFIG.LINE_COLOR}, 0 0 30px ${CONFIG.LINE_COLOR}40;
            }

            /* === LIGHT DETECTION MARKER (Blue Glow) === */
            .ch5-light-marker {
                cursor: pointer;
                transition: transform 0.3s ease, opacity 0.4s ease;
            }
            .ch5-light-marker:hover {
                transform: scale(1.15);
            }
            .ch5-light-marker img {
                width: ${CONFIG.LIGHT_MARKER_SIZE}px;
                height: auto;
                filter: drop-shadow(0 0 12px rgba(0, 163, 227, 0.9))
                        drop-shadow(0 0 20px rgba(0, 163, 227, 0.6))
                        drop-shadow(0 0 30px rgba(0, 163, 227, 0.4));
            }

            /* === DARK DETECTION MARKER (Orange/Yellow Glow) === */
            .ch5-dark-marker {
                cursor: pointer;
                transition: transform 0.3s ease, opacity 0.4s ease;
            }
            .ch5-dark-marker:hover {
                transform: scale(1.15);
            }
            .ch5-dark-marker img {
                width: ${CONFIG.DARK_MARKER_SIZE}px;
                height: auto;
                filter: drop-shadow(0 0 8px rgba(255, 165, 0, 0.7))
                        drop-shadow(0 0 15px rgba(255, 165, 0, 0.4));
            }

            /* === UNATTRIBUTED DETECTION MARKER (Red Glow) === */
            .ch5-unattr-marker {
                cursor: pointer;
                transition: transform 0.3s ease, opacity 0.4s ease;
            }
            .ch5-unattr-marker:hover {
                transform: scale(1.15);
            }
            .ch5-unattr-marker img {
                width: ${CONFIG.UNATTR_MARKER_SIZE}px;
                height: auto;
                filter: drop-shadow(0 0 12px rgba(255, 77, 77, 0.9))
                        drop-shadow(0 0 20px rgba(255, 77, 77, 0.6))
                        drop-shadow(0 0 30px rgba(255, 77, 77, 0.4));
            }

            /* === SPOOFING MARKER (Red Glow) === */
            .ch5-spoof-marker {
                cursor: pointer;
                transition: transform 0.3s ease, opacity 0.4s ease;
            }
            .ch5-spoof-marker:hover {
                transform: scale(1.15);
            }
            .ch5-spoof-marker img {
                width: ${CONFIG.SPOOF_MARKER_SIZE}px;
                height: auto;
                filter: drop-shadow(0 0 12px rgba(255, 77, 77, 0.9))
                        drop-shadow(0 0 20px rgba(255, 77, 77, 0.6))
                        drop-shadow(0 0 30px rgba(255, 77, 77, 0.4));
            }

            /* === POPUP BASE === */
            .ch5-pop .mapboxgl-popup-tip { display: none !important; }
            .ch5-pop .mapboxgl-popup-content {
                padding: 0 !important;
                background: transparent !important;
                box-shadow: none !important;
                border: none !important;
                outline: none !important;
            }

            /* === LIGHT DETECTION SATELLITE IMAGE (Blue Glow) === */
            .ch5-light-img-holder {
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
            .ch5-light-img {
                display: block;
                max-width: ${LIGHT_DET.IMG_WIDTH}px;
                height: auto;
                border-radius: 6px;
                border: none !important;
                border-width: 0 !important;
                outline: none !important;
                box-shadow: none !important;
            }

            /* === RUSSIA COMBINED SATELLITE IMAGES (Horizontal Stack) === */
            .ch5-russia-img-holder {
                display: flex;
                flex-direction: row;
                gap: 12px;
                padding: 0 !important;
                background: transparent !important;
                border: none !important;
                outline: none !important;
            }

            /* Dark detection image - Yellow/Orange glow */
            .ch5-dark-img-wrapper {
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
            .ch5-dark-img {
                display: block;
                max-width: ${RUSSIA_IMAGES.IMG_WIDTH}px;
                height: auto;
                border-radius: 6px;
                border: none !important;
                border-width: 0 !important;
                outline: none !important;
                box-shadow: none !important;
            }

            /* Unattributed image - Red glow */
            .ch5-unattr-img-wrapper {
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
            .ch5-unattr-img {
                display: block;
                max-width: ${RUSSIA_IMAGES.IMG_WIDTH}px;
                height: auto;
                border-radius: 6px;
                border: none !important;
                border-width: 0 !important;
                outline: none !important;
                box-shadow: none !important;
            }

            /* === FINAL LIGHT DETECTION IMAGE (Blue Glow) === */
            .ch5-light-final-img-holder {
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
            .ch5-light-final-img {
                display: block;
                max-width: ${LIGHT_DET_FINAL.IMG_WIDTH}px;
                height: auto;
                border-radius: 6px;
                border: none !important;
                border-width: 0 !important;
                outline: none !important;
                box-shadow: none !important;
            }

            /* === RESPONSIVE - TABLET === */
            @media (max-width: 1024px) {
                .ch5-light-marker {
                    width: ${Math.round(CONFIG.LIGHT_MARKER_SIZE * 0.9)}px;
                    height: ${Math.round(CONFIG.LIGHT_MARKER_SIZE * 0.9)}px;
                }
                .ch5-dark-marker {
                    width: ${Math.round(CONFIG.DARK_MARKER_SIZE * 0.9)}px;
                    height: ${Math.round(CONFIG.DARK_MARKER_SIZE * 0.9)}px;
                }
                .ch5-unattr-marker {
                    width: ${Math.round(CONFIG.UNATTR_MARKER_SIZE * 0.9)}px;
                    height: ${Math.round(CONFIG.UNATTR_MARKER_SIZE * 0.9)}px;
                }
                .ch5-spoof-marker {
                    width: ${Math.round(CONFIG.SPOOF_MARKER_SIZE * 0.9)}px;
                    height: ${Math.round(CONFIG.SPOOF_MARKER_SIZE * 0.9)}px;
                }
                .ch5-light-img {
                    max-width: ${Math.round(LIGHT_DET.IMG_WIDTH * 0.85)}px;
                }
                .ch5-dark-img, .ch5-unattr-img {
                    max-width: ${Math.round(RUSSIA_IMAGES.IMG_WIDTH * 0.85)}px;
                }
                .ch5-light-final-img {
                    max-width: ${Math.round(LIGHT_DET_FINAL.IMG_WIDTH * 0.85)}px;
                }
            }

            /* === RESPONSIVE - MOBILE === */
            @media (max-width: 768px) {
                .ch5-light-marker {
                    width: ${Math.round(CONFIG.LIGHT_MARKER_SIZE * 0.8)}px;
                    height: ${Math.round(CONFIG.LIGHT_MARKER_SIZE * 0.8)}px;
                }
                .ch5-dark-marker {
                    width: ${Math.round(CONFIG.DARK_MARKER_SIZE * 0.8)}px;
                    height: ${Math.round(CONFIG.DARK_MARKER_SIZE * 0.8)}px;
                }
                .ch5-unattr-marker {
                    width: ${Math.round(CONFIG.UNATTR_MARKER_SIZE * 0.8)}px;
                    height: ${Math.round(CONFIG.UNATTR_MARKER_SIZE * 0.8)}px;
                }
                .ch5-spoof-marker {
                    width: ${Math.round(CONFIG.SPOOF_MARKER_SIZE * 0.8)}px;
                    height: ${Math.round(CONFIG.SPOOF_MARKER_SIZE * 0.8)}px;
                }
                .ch5-light-img {
                    max-width: ${Math.round(LIGHT_DET.IMG_WIDTH * 0.7)}px;
                }
                .ch5-dark-img, .ch5-unattr-img {
                    max-width: ${Math.round(RUSSIA_IMAGES.IMG_WIDTH * 0.7)}px;
                }
                .ch5-light-final-img {
                    max-width: ${Math.round(LIGHT_DET_FINAL.IMG_WIDTH * 0.7)}px;
                }
                .ch5-russia-img-holder {
                    flex-direction: column;
                    gap: 8px;
                }
            }

            /* === RESPONSIVE - SMALL MOBILE === */
            @media (max-width: 480px) {
                .ch5-light-marker {
                    width: ${Math.round(CONFIG.LIGHT_MARKER_SIZE * 0.7)}px;
                    height: ${Math.round(CONFIG.LIGHT_MARKER_SIZE * 0.7)}px;
                }
                .ch5-dark-marker {
                    width: ${Math.round(CONFIG.DARK_MARKER_SIZE * 0.7)}px;
                    height: ${Math.round(CONFIG.DARK_MARKER_SIZE * 0.7)}px;
                }
                .ch5-unattr-marker {
                    width: ${Math.round(CONFIG.UNATTR_MARKER_SIZE * 0.7)}px;
                    height: ${Math.round(CONFIG.UNATTR_MARKER_SIZE * 0.7)}px;
                }
                .ch5-spoof-marker {
                    width: ${Math.round(CONFIG.SPOOF_MARKER_SIZE * 0.7)}px;
                    height: ${Math.round(CONFIG.SPOOF_MARKER_SIZE * 0.7)}px;
                }
                .ch5-light-img {
                    max-width: ${Math.round(LIGHT_DET.IMG_WIDTH * 0.55)}px;
                }
                .ch5-dark-img, .ch5-unattr-img {
                    max-width: ${Math.round(RUSSIA_IMAGES.IMG_WIDTH * 0.55)}px;
                }
                .ch5-light-final-img {
                    max-width: ${Math.round(LIGHT_DET_FINAL.IMG_WIDTH * 0.55)}px;
                }
                .ch5-vessel {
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
        if (lightDetMkr) { lightDetMkr.remove(); lightDetMkr = null; }
        if (lightDetPopup) { lightDetPopup.remove(); lightDetPopup = null; }
        if (spoofMkr) { spoofMkr.remove(); spoofMkr = null; }
        if (darkDetMkr) { darkDetMkr.remove(); darkDetMkr = null; }
        if (unattrDetMkr) { unattrDetMkr.remove(); unattrDetMkr = null; }
        if (russiaPopup) { russiaPopup.remove(); russiaPopup = null; }
        if (lightDetFinalMkr) { lightDetFinalMkr.remove(); lightDetFinalMkr = null; }
        if (lightDetFinalPopup) { lightDetFinalPopup.remove(); lightDetFinalPopup = null; }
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
        el.className = 'ch5-light-marker';
        el.innerHTML = `<img src="${svgFile}" alt="Light detection marker">`;
        return el;
    }

    // Create dark detection marker (orange/yellow glow)
    function createDarkMarker(svgFile) {
        const el = document.createElement('div');
        el.className = 'ch5-dark-marker';
        el.innerHTML = `<img src="${svgFile}" alt="Dark detection marker">`;
        return el;
    }

    // Create unattributed detection marker (red glow)
    function createUnattrMarker(svgFile) {
        const el = document.createElement('div');
        el.className = 'ch5-unattr-marker';
        el.innerHTML = `<img src="${svgFile}" alt="Unattributed detection marker">`;
        return el;
    }

    // Create spoofing marker (red glow)
    function createSpoofMarker(svgFile) {
        const el = document.createElement('div');
        el.className = 'ch5-spoof-marker';
        el.innerHTML = `<img src="${svgFile}" alt="Spoofing marker">`;
        return el;
    }

    // ============================================================================
    // LOAD DATA
    // ============================================================================

    async function loadData() {
        if (coords) return true;
        try {
            const res = await fetch(chapterConfig?.dataFile || 'data/chapter5-falcon.geojson');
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
    // SHOW MAIN (Single scroll - full FALCON track with sequential markers)
    // ============================================================================

    async function showMain() {
        console.log('  → showMain (FALCON - Baltic Sea to Russia)');
        clearAll();

        await loadData();
        if (!coords || !coords.length) {
            console.error('No coordinates loaded');
            return;
        }

        // Setup source & layers for line animation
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
        vel.className = 'ch5-vessel';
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

            // Calculate progress percentage
            const mainPct = progress / (total - 1);

            // === LIGHT DETECTION (first, at Baltic Sea) ===
            if (mainPct >= PCT_LIGHT && !lightDetMkr) {
                const el = createLightMarker(CONFIG.SVG_LIGHT);
                lightDetMkr = new mapboxgl.Marker({ element: el, anchor: 'center' })
                    .setLngLat(LIGHT_DET.COORDS)
                    .addTo(map);

                lightDetPopup = new mapboxgl.Popup({
                    closeButton: false,
                    closeOnClick: false,
                    className: 'ch5-pop',
                    offset: LIGHT_DET.IMG_OFFSET
                })
                    .setLngLat(LIGHT_DET.COORDS)
                    .setHTML(`
                        <div class="ch5-light-img-holder">
                            <img class="ch5-light-img" src="${LIGHT_DET.IMAGE}">
                        </div>
                    `)
                    .addTo(map);
            }

            // === SPOOFING MARKER (red glow - fake AIS position near Tallinn) ===
            if (mainPct >= PCT_SPOOF && !spoofMkr) {
                const spoofEl = createSpoofMarker(CONFIG.SVG_SPOOF);
                spoofMkr = new mapboxgl.Marker({ element: spoofEl, anchor: 'center' })
                    .setLngLat(SPOOF.COORDS)
                    .addTo(map);
            }

            // === DARK DETECTION (yellow/orange glow - actual position in Russia) ===
            if (mainPct >= PCT_DARK && !darkDetMkr) {
                const darkEl = createDarkMarker(CONFIG.SVG_DARK);
                darkDetMkr = new mapboxgl.Marker({ element: darkEl, anchor: 'center' })
                    .setLngLat(DARK_DET.COORDS)
                    .addTo(map);
            }

            // === UNATTRIBUTED DETECTION + Combined Satellite Images ===
            if (mainPct >= PCT_UNATTR && !unattrDetMkr) {
                const unattrEl = createUnattrMarker(CONFIG.SVG_UNATTR);
                unattrDetMkr = new mapboxgl.Marker({ element: unattrEl, anchor: 'center' })
                    .setLngLat(UNATTR_DET.COORDS)
                    .addTo(map);

                // Combined satellite images popup (horizontally stacked - yellow + red glow)
                russiaPopup = new mapboxgl.Popup({
                    closeButton: false,
                    closeOnClick: false,
                    className: 'ch5-pop',
                    offset: RUSSIA_IMAGES.IMG_OFFSET
                })
                    .setLngLat(DARK_DET.COORDS)  // Anchor to dark detection location
                    .setHTML(`
                        <div class="ch5-russia-img-holder">
                            <div class="ch5-dark-img-wrapper">
                                <img class="ch5-dark-img" src="${RUSSIA_IMAGES.IMAGE_DARK}">
                            </div>
                            <div class="ch5-unattr-img-wrapper">
                                <img class="ch5-unattr-img" src="${RUSSIA_IMAGES.IMAGE_UNATTR}">
                            </div>
                        </div>
                    `)
                    .addTo(map);
            }

            // === FINAL LIGHT DETECTION (on return journey) ===
            if (mainPct >= PCT_LIGHT_FINAL && !lightDetFinalMkr) {
                const el = createLightMarker(CONFIG.SVG_LIGHT);
                lightDetFinalMkr = new mapboxgl.Marker({ element: el, anchor: 'center' })
                    .setLngLat(LIGHT_DET_FINAL.COORDS)
                    .addTo(map);

                lightDetFinalPopup = new mapboxgl.Popup({
                    closeButton: false,
                    closeOnClick: false,
                    className: 'ch5-pop',
                    offset: LIGHT_DET_FINAL.IMG_OFFSET
                })
                    .setLngLat(LIGHT_DET_FINAL.COORDS)
                    .setHTML(`
                        <div class="ch5-light-final-img-holder">
                            <img class="ch5-light-final-img" src="${LIGHT_DET_FINAL.IMAGE}">
                        </div>
                    `)
                    .addTo(map);
            }
        }

        if (pct < 1) {
            animId = requestAnimationFrame(animateMain);
        } else {
            // Complete - ensure full track is drawn
            const src = map.getSource(SOURCE_ID);
            if (src) {
                src.setData({ type: 'Feature', geometry: { type: 'LineString', coordinates: coords } });
            }
            if (vesselMkr) vesselMkr.setLngLat(coords[total - 1]);

            // Ensure all markers exist (fallback if not created during animation)
            if (!lightDetMkr) {
                const el = createLightMarker(CONFIG.SVG_LIGHT);
                lightDetMkr = new mapboxgl.Marker({ element: el, anchor: 'center' }).setLngLat(LIGHT_DET.COORDS).addTo(map);
                lightDetPopup = new mapboxgl.Popup({ closeButton: false, closeOnClick: false, className: 'ch5-pop', offset: LIGHT_DET.IMG_OFFSET })
                    .setLngLat(LIGHT_DET.COORDS).setHTML(`<div class="ch5-light-img-holder"><img class="ch5-light-img" src="${LIGHT_DET.IMAGE}"></div>`).addTo(map);
            }

            if (!spoofMkr) {
                const spoofEl = createSpoofMarker(CONFIG.SVG_SPOOF);
                spoofMkr = new mapboxgl.Marker({ element: spoofEl, anchor: 'center' }).setLngLat(SPOOF.COORDS).addTo(map);
            }

            if (!darkDetMkr) {
                const darkEl = createDarkMarker(CONFIG.SVG_DARK);
                darkDetMkr = new mapboxgl.Marker({ element: darkEl, anchor: 'center' }).setLngLat(DARK_DET.COORDS).addTo(map);
            }

            if (!unattrDetMkr) {
                const unattrEl = createUnattrMarker(CONFIG.SVG_UNATTR);
                unattrDetMkr = new mapboxgl.Marker({ element: unattrEl, anchor: 'center' }).setLngLat(UNATTR_DET.COORDS).addTo(map);

                if (!russiaPopup) {
                    russiaPopup = new mapboxgl.Popup({ closeButton: false, closeOnClick: false, className: 'ch5-pop', offset: RUSSIA_IMAGES.IMG_OFFSET })
                        .setLngLat(DARK_DET.COORDS)
                        .setHTML(`
                            <div class="ch5-russia-img-holder">
                                <div class="ch5-dark-img-wrapper"><img class="ch5-dark-img" src="${RUSSIA_IMAGES.IMAGE_DARK}"></div>
                                <div class="ch5-unattr-img-wrapper"><img class="ch5-unattr-img" src="${RUSSIA_IMAGES.IMAGE_UNATTR}"></div>
                            </div>
                        `)
                        .addTo(map);
                }
            }

            if (!lightDetFinalMkr) {
                const el = createLightMarker(CONFIG.SVG_LIGHT);
                lightDetFinalMkr = new mapboxgl.Marker({ element: el, anchor: 'center' }).setLngLat(LIGHT_DET_FINAL.COORDS).addTo(map);
                lightDetFinalPopup = new mapboxgl.Popup({ closeButton: false, closeOnClick: false, className: 'ch5-pop', offset: LIGHT_DET_FINAL.IMG_OFFSET })
                    .setLngLat(LIGHT_DET_FINAL.COORDS).setHTML(`<div class="ch5-light-final-img-holder"><img class="ch5-light-final-img" src="${LIGHT_DET_FINAL.IMAGE}"></div>`).addTo(map);
            }

            running = false;
            console.log('  ✓ Main animation complete (FALCON)');
        }
    }

    // ============================================================================
    // CLEANUP
    // ============================================================================

    function cleanup() {
        console.log('  🧹 Ch5 cleanup');
        clearAll();
        coords = null;
        total = 0;
    }

    // ============================================================================
    // RETURN CONTROLLER
    // ============================================================================

    return {
        showMain,
        cleanup,
        stop: clearAll,
        pause: stopAnim,
        resume: () => {
            if (!running && progress > 0 && coords) {
                running = true;
                startT = performance.now() - (progress / total) * CONFIG.MAIN_DURATION;
                animateMain();
            }
        },
        getProgress: () => total ? progress / total : 0,
        isComplete: () => progress >= total - 1
    };
}

window.animateChapter5 = animateChapter5;
