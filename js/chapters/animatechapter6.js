// ============================================================================
// CHAPTER 6 ANIMATION - ETERNITY C: Houthi Attack & Sinking in Red Sea
// Story: Liberia-flagged bulk carrier ETERNITY C (IMO: 9588249) was targeted
// by Houthi militia on 07 July 2025 while transiting the Red Sea dark.
// The vessel was observed drifting on 08 July as UI small vessels departed.
// By 09 July, ETERNITY C had sunk, leaving only a visible oil slick.
// Prior: Loaded cargo at Berbera Port, Somalia from 30 Jun - 06 Jul 2025.
// The vessel had a history of dark transits in Red Sea to avoid targeting.
// ============================================================================

function animateChapter6(map, chapterConfig) {
    console.log('Chapter 6: Init - ETERNITY C');

    // ============================================================================
    // CUSTOMIZATION OPTIONS
    // ============================================================================

    const CONFIG = {
        // --- COLORS ---
        LINE_COLOR: '#00ff88',               // Neon green for AIS track (solid)
        GLOW_COLOR: '#00ff88',               // Track glow
        ASSESSED_LINE_COLOR: '#00ff88',      // Same color but dotted for assessed track
        ASSESSED_GLOW_COLOR: '#00ff88',
        LIGHT_DET_COLOR: '#00a3e3',          // Blue for light detection
        DARK_DET_COLOR: '#FFA500',           // Orange/Yellow for dark detection

        // --- ANIMATION ---
        MAIN_DURATION: 4000,                 // Total animation duration (ms)

        // --- AIS CUTOFF ---
        AIS_CUTOFF_INDEX: 9573,              // Index where AIS goes dark

        // --- SVG MARKER FILES ---
        SVG_LIGHT: 'lightdetection.svg',
        SVG_DARK: 'darkdetection.svg',

        // --- MARKER SIZES ---
        LIGHT_MARKER_SIZE: 32,
        DARK_MARKER_SIZE: 40,

        // --- VESSEL MARKER ---
        VESSEL_SIZE: 14,
        VESSEL_BORDER: 0,

        // --- IMAGE SETTINGS ---
        IMG_WIDTH: 200,
        IMG_HEIGHT: 200,

        // --- DOTTED LINE SETTINGS ---
        DASH_ARRAY: [8, 6],
    };

    // ============================================================================
    // MARKER LOCATIONS (in sequence order as the line animates)
    // ============================================================================

    // MARKER 1: Light Detection - Near Suez (25 June 2025)
    const LIGHT_DET_1 = {
        COORDS: [34.9224, 26.3817],           // [lng, lat]
        IMAGE: 'images/chapter6/chapter6A.png',
        IMG_WIDTH: 200,
        IMG_HEIGHT: 200,
        IMG_OFFSET: [-180, 0],
    };

    // MARKER 2: Light Detection - Near Berbera Port (on track)
    const LIGHT_DET_2 = {
        COORDS: [44.61, 10.946667],           // [lng, lat] - exact track point
        IMAGE: 'images/chapter6/chapter6B.png',
        IMG_WIDTH: 200,
        IMG_HEIGHT: 200,
        IMG_OFFSET: [180, 0],
    };

    // MARKER 3: Light Detection - Near Berbera Port (on track)
    const LIGHT_DET_3 = {
        COORDS: [44.64, 10.905],              // [lng, lat] - exact track point
        IMAGE: 'images/chapter6/chapter6C.png',
        IMG_WIDTH: 200,
        IMG_HEIGHT: 200,
        IMG_OFFSET: [180, 0],
    };

    // MARKER 4: Dark Detection - Imaged while AIS dark (27 June 2025)
    const DARK_DET = {
        COORDS: [40.1585, 17.4346],           // [lng, lat]
        IMAGE: 'images/chapter6/chapter6D.png',
        IMG_WIDTH: 200,
        IMG_HEIGHT: 200,
        IMG_OFFSET: [-180, 0],
    };

    // MARKER 5: Final Light Detection - Attack site (08-09 July 2025)
    const LIGHT_DET_FINAL = {
        COORDS: [42.2636, 14.4226],           // [lng, lat]
        IMAGE: 'images/chapter6/chapter6A.png',  // Reusing A for now - add chapter6E.png if needed
        IMG_WIDTH: 200,
        IMG_HEIGHT: 200,
        IMG_OFFSET: [180, 0],
    };

    // ============================================================================
    // STATE VARIABLES
    // ============================================================================

    const SOURCE_AIS = 'ch6-ais-src';
    const SOURCE_ASSESSED = 'ch6-assessed-src';
    const LAYER_AIS = 'ch6-ais-line';
    const LAYER_AIS_GLOW = 'ch6-ais-glow';
    const LAYER_ASSESSED = 'ch6-assessed-line';
    const LAYER_ASSESSED_GLOW = 'ch6-assessed-glow';

    let allCoords = null;
    let aisCoords = null;
    let assessedCoords = null;
    let total = 0;

    let animId = null;
    let progress = 0;
    let startT = null;
    let running = false;

    // Markers
    let vesselMkr = null;
    let lightDet1Mkr = null;
    let lightDet1Popup = null;
    let lightDet2Mkr = null;
    let lightDet2Popup = null;
    let lightDet3Mkr = null;
    let lightDet3Popup = null;
    let darkDetMkr = null;
    let darkDetPopup = null;
    let lightDetFinalMkr = null;
    let lightDetFinalPopup = null;

    // Percentage thresholds for marker appearance during animation
    const PCT_LIGHT_1 = 0.45;        // First light detection at 45%
    const PCT_DARK = 0.60;           // Dark detection at 60%
    const PCT_LIGHT_2 = 0.88;        // Second light detection at 88% (Berbera)
    const PCT_LIGHT_3 = 0.90;        // Third light detection at 90% (Berbera)
    const PCT_LIGHT_FINAL = 0.96;    // Final light detection at 96%

    // ============================================================================
    // INJECT STYLES
    // ============================================================================

    if (!document.getElementById('ch6-css')) {
        const css = document.createElement('style');
        css.id = 'ch6-css';
        css.textContent = `
            /* === VESSEL MARKER === */
            .ch6-vessel {
                width: ${CONFIG.VESSEL_SIZE}px;
                height: ${CONFIG.VESSEL_SIZE}px;
                background: ${CONFIG.LINE_COLOR};
                border: ${CONFIG.VESSEL_BORDER}px solid #fff;
                border-radius: 50%;
                box-shadow: 0 0 15px ${CONFIG.LINE_COLOR}, 0 0 30px ${CONFIG.LINE_COLOR}40;
            }

            /* === LIGHT DETECTION MARKER (Blue Glow) === */
            .ch6-light-marker {
                cursor: pointer;
                transition: transform 0.3s ease, opacity 0.4s ease;
            }
            .ch6-light-marker:hover {
                transform: scale(1.15);
            }
            .ch6-light-marker img {
                width: ${CONFIG.LIGHT_MARKER_SIZE}px;
                height: auto;
                filter: drop-shadow(0 0 12px rgba(0, 163, 227, 0.9))
                        drop-shadow(0 0 20px rgba(0, 163, 227, 0.6))
                        drop-shadow(0 0 30px rgba(0, 163, 227, 0.4));
            }

            /* === DARK DETECTION MARKER (Orange/Yellow Glow) === */
            .ch6-dark-marker {
                cursor: pointer;
                transition: transform 0.3s ease, opacity 0.4s ease;
            }
            .ch6-dark-marker:hover {
                transform: scale(1.15);
            }
            .ch6-dark-marker img {
                width: ${CONFIG.DARK_MARKER_SIZE}px;
                height: auto;
                filter: drop-shadow(0 0 8px rgba(255, 165, 0, 0.7))
                        drop-shadow(0 0 15px rgba(255, 165, 0, 0.4));
            }

            /* === POPUP BASE === */
            .ch6-pop .mapboxgl-popup-tip { display: none !important; }
            .ch6-pop .mapboxgl-popup-content {
                padding: 0 !important;
                background: transparent !important;
                box-shadow: none !important;
                border: none !important;
                outline: none !important;
            }

            /* === LIGHT DETECTION SATELLITE IMAGE (Blue Glow) === */
            .ch6-light-img-holder {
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
            .ch6-light-img {
                display: block;
                max-width: ${CONFIG.IMG_WIDTH}px;
                height: auto;
                border-radius: 6px;
                border: none !important;
                border-width: 0 !important;
                outline: none !important;
                box-shadow: none !important;
            }

            /* === DARK DETECTION SATELLITE IMAGE (Orange/Yellow Glow) === */
            .ch6-dark-img-holder {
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
            .ch6-dark-img {
                display: block;
                max-width: ${CONFIG.IMG_WIDTH}px;
                height: auto;
                border-radius: 6px;
                border: none !important;
                border-width: 0 !important;
                outline: none !important;
                box-shadow: none !important;
            }

            /* === RESPONSIVE - TABLET === */
            @media (max-width: 1024px) {
                .ch6-light-marker {
                    width: ${Math.round(CONFIG.LIGHT_MARKER_SIZE * 0.9)}px;
                    height: ${Math.round(CONFIG.LIGHT_MARKER_SIZE * 0.9)}px;
                }
                .ch6-dark-marker {
                    width: ${Math.round(CONFIG.DARK_MARKER_SIZE * 0.9)}px;
                    height: ${Math.round(CONFIG.DARK_MARKER_SIZE * 0.9)}px;
                }
                .ch6-light-img, .ch6-dark-img {
                    max-width: ${Math.round(CONFIG.IMG_WIDTH * 0.85)}px;
                }
            }

            /* === RESPONSIVE - MOBILE === */
            @media (max-width: 768px) {
                .ch6-light-marker {
                    width: ${Math.round(CONFIG.LIGHT_MARKER_SIZE * 0.8)}px;
                    height: ${Math.round(CONFIG.LIGHT_MARKER_SIZE * 0.8)}px;
                }
                .ch6-dark-marker {
                    width: ${Math.round(CONFIG.DARK_MARKER_SIZE * 0.8)}px;
                    height: ${Math.round(CONFIG.DARK_MARKER_SIZE * 0.8)}px;
                }
                .ch6-light-img, .ch6-dark-img {
                    max-width: ${Math.round(CONFIG.IMG_WIDTH * 0.7)}px;
                }
            }

            /* === RESPONSIVE - SMALL MOBILE === */
            @media (max-width: 480px) {
                .ch6-light-marker {
                    width: ${Math.round(CONFIG.LIGHT_MARKER_SIZE * 0.7)}px;
                    height: ${Math.round(CONFIG.LIGHT_MARKER_SIZE * 0.7)}px;
                }
                .ch6-dark-marker {
                    width: ${Math.round(CONFIG.DARK_MARKER_SIZE * 0.7)}px;
                    height: ${Math.round(CONFIG.DARK_MARKER_SIZE * 0.7)}px;
                }
                .ch6-light-img, .ch6-dark-img {
                    max-width: ${Math.round(CONFIG.IMG_WIDTH * 0.55)}px;
                }
                .ch6-vessel {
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
        try { if (map.getLayer(LAYER_AIS_GLOW)) map.removeLayer(LAYER_AIS_GLOW); } catch(e) {}
        try { if (map.getLayer(LAYER_AIS)) map.removeLayer(LAYER_AIS); } catch(e) {}
        try { if (map.getLayer(LAYER_ASSESSED_GLOW)) map.removeLayer(LAYER_ASSESSED_GLOW); } catch(e) {}
        try { if (map.getLayer(LAYER_ASSESSED)) map.removeLayer(LAYER_ASSESSED); } catch(e) {}
        try { if (map.getSource(SOURCE_AIS)) map.removeSource(SOURCE_AIS); } catch(e) {}
        try { if (map.getSource(SOURCE_ASSESSED)) map.removeSource(SOURCE_ASSESSED); } catch(e) {}
    }

    function clearMarkers() {
        if (vesselMkr) { vesselMkr.remove(); vesselMkr = null; }
        if (lightDet1Mkr) { lightDet1Mkr.remove(); lightDet1Mkr = null; }
        if (lightDet1Popup) { lightDet1Popup.remove(); lightDet1Popup = null; }
        if (lightDet2Mkr) { lightDet2Mkr.remove(); lightDet2Mkr = null; }
        if (lightDet2Popup) { lightDet2Popup.remove(); lightDet2Popup = null; }
        if (lightDet3Mkr) { lightDet3Mkr.remove(); lightDet3Mkr = null; }
        if (lightDet3Popup) { lightDet3Popup.remove(); lightDet3Popup = null; }
        if (darkDetMkr) { darkDetMkr.remove(); darkDetMkr = null; }
        if (darkDetPopup) { darkDetPopup.remove(); darkDetPopup = null; }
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
        el.className = 'ch6-light-marker';
        el.innerHTML = `<img src="${svgFile}" alt="Light detection marker">`;
        return el;
    }

    // Create dark detection marker (orange/yellow glow)
    function createDarkMarker(svgFile) {
        const el = document.createElement('div');
        el.className = 'ch6-dark-marker';
        el.innerHTML = `<img src="${svgFile}" alt="Dark detection marker">`;
        return el;
    }

    // ============================================================================
    // LOAD DATA
    // ============================================================================

    async function loadData() {
        if (allCoords) return true;
        try {
            const res = await fetch(chapterConfig?.dataFile || 'data/chapter6-eternity.geojson');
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
                allCoords = coordinates;
                aisCoords = allCoords.slice(0, CONFIG.AIS_CUTOFF_INDEX + 1);
                assessedCoords = allCoords.slice(CONFIG.AIS_CUTOFF_INDEX);
                total = allCoords.length;
                console.log(`  ✓ ${total} points loaded (AIS: ${aisCoords.length}, Assessed: ${assessedCoords.length})`);
                return true;
            }
        } catch(e) { console.error('Load error:', e); }
        return false;
    }

    // ============================================================================
    // SHOW MAIN
    // ============================================================================

    async function showMain() {
        console.log('  → showMain (ETERNITY C - Red Sea)');
        clearAll();

        await loadData();
        if (!allCoords || !allCoords.length) {
            console.error('No coordinates loaded');
            return;
        }

        // Setup AIS track source (solid line)
        map.addSource(SOURCE_AIS, {
            type: 'geojson',
            data: { type: 'Feature', geometry: { type: 'LineString', coordinates: [aisCoords[0]] } }
        });

        // AIS Glow
        map.addLayer({
            id: LAYER_AIS_GLOW, type: 'line', source: SOURCE_AIS,
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: { 'line-color': CONFIG.GLOW_COLOR, 'line-width': 10, 'line-opacity': 0.4, 'line-blur': 5 }
        });

        // AIS Main (solid)
        map.addLayer({
            id: LAYER_AIS, type: 'line', source: SOURCE_AIS,
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: { 'line-color': CONFIG.LINE_COLOR, 'line-width': 3, 'line-opacity': 0.95 }
        });

        // Setup assessed track source (dotted)
        map.addSource(SOURCE_ASSESSED, {
            type: 'geojson',
            data: { type: 'Feature', geometry: { type: 'LineString', coordinates: [] } }
        });

        // Assessed Glow
        map.addLayer({
            id: LAYER_ASSESSED_GLOW, type: 'line', source: SOURCE_ASSESSED,
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: { 'line-color': CONFIG.ASSESSED_GLOW_COLOR, 'line-width': 8, 'line-opacity': 0.3, 'line-blur': 4 }
        });

        // Assessed Main (dotted)
        map.addLayer({
            id: LAYER_ASSESSED, type: 'line', source: SOURCE_ASSESSED,
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: { 'line-color': CONFIG.ASSESSED_LINE_COLOR, 'line-width': 3, 'line-opacity': 0.9, 'line-dasharray': CONFIG.DASH_ARRAY }
        });

        // Vessel marker
        const vel = document.createElement('div');
        vel.className = 'ch6-vessel';
        vesselMkr = new mapboxgl.Marker({ element: vel, anchor: 'center' })
            .setLngLat(aisCoords[0]).addTo(map);

        // Start animation
        progress = 0;
        running = true;
        startT = performance.now();
        animateMain();
    }

    function animateMain() {
        if (!running || !allCoords) return;

        const elapsed = performance.now() - startT;
        const pct = Math.min(elapsed / CONFIG.MAIN_DURATION, 1);

        // Calculate which coordinate index we're at
        const totalCoords = aisCoords.length + assessedCoords.length;
        const idx = Math.floor(pct * (totalCoords - 1));

        // Determine if we're in AIS or assessed phase
        const inAISPhase = idx < aisCoords.length;

        if (idx > progress) {
            progress = idx;

            if (inAISPhase) {
                // Update AIS track
                const src = map.getSource(SOURCE_AIS);
                if (src) {
                    src.setData({
                        type: 'Feature',
                        geometry: { type: 'LineString', coordinates: aisCoords.slice(0, progress + 1) }
                    });
                }
                if (vesselMkr) vesselMkr.setLngLat(aisCoords[progress]);
            } else {
                // Ensure full AIS track is drawn
                const aisSrc = map.getSource(SOURCE_AIS);
                if (aisSrc) {
                    aisSrc.setData({
                        type: 'Feature',
                        geometry: { type: 'LineString', coordinates: aisCoords }
                    });
                }

                // Update assessed track
                const assessedIdx = progress - aisCoords.length;
                const src = map.getSource(SOURCE_ASSESSED);
                if (src && assessedIdx >= 0 && assessedIdx < assessedCoords.length) {
                    src.setData({
                        type: 'Feature',
                        geometry: { type: 'LineString', coordinates: assessedCoords.slice(0, assessedIdx + 1) }
                    });
                }
                if (vesselMkr && assessedIdx >= 0 && assessedIdx < assessedCoords.length) {
                    vesselMkr.setLngLat(assessedCoords[assessedIdx]);
                }
            }

            // Calculate main percentage for marker triggering
            const mainPct = progress / (totalCoords - 1);

            // === LIGHT DETECTION 1 (Near Suez) ===
            if (mainPct >= PCT_LIGHT_1 && !lightDet1Mkr) {
                const el = createLightMarker(CONFIG.SVG_LIGHT);
                lightDet1Mkr = new mapboxgl.Marker({ element: el, anchor: 'center' })
                    .setLngLat(LIGHT_DET_1.COORDS)
                    .addTo(map);

                lightDet1Popup = new mapboxgl.Popup({
                    closeButton: false,
                    closeOnClick: false,
                    className: 'ch6-pop',
                    offset: LIGHT_DET_1.IMG_OFFSET
                })
                    .setLngLat(LIGHT_DET_1.COORDS)
                    .setHTML(`
                        <div class="ch6-light-img-holder">
                            <img class="ch6-light-img" src="${LIGHT_DET_1.IMAGE}">
                        </div>
                    `)
                    .addTo(map);
            }

            // === LIGHT DETECTION 2 (Near Berbera) ===
            if (mainPct >= PCT_LIGHT_2 && !lightDet2Mkr) {
                const el = createLightMarker(CONFIG.SVG_LIGHT);
                lightDet2Mkr = new mapboxgl.Marker({ element: el, anchor: 'center' })
                    .setLngLat(LIGHT_DET_2.COORDS)
                    .addTo(map);

                lightDet2Popup = new mapboxgl.Popup({
                    closeButton: false,
                    closeOnClick: false,
                    className: 'ch6-pop',
                    offset: LIGHT_DET_2.IMG_OFFSET
                })
                    .setLngLat(LIGHT_DET_2.COORDS)
                    .setHTML(`
                        <div class="ch6-light-img-holder">
                            <img class="ch6-light-img" src="${LIGHT_DET_2.IMAGE}">
                        </div>
                    `)
                    .addTo(map);
            }

            // === LIGHT DETECTION 3 (Near Berbera) ===
            if (mainPct >= PCT_LIGHT_3 && !lightDet3Mkr) {
                const el = createLightMarker(CONFIG.SVG_LIGHT);
                lightDet3Mkr = new mapboxgl.Marker({ element: el, anchor: 'center' })
                    .setLngLat(LIGHT_DET_3.COORDS)
                    .addTo(map);

                lightDet3Popup = new mapboxgl.Popup({
                    closeButton: false,
                    closeOnClick: false,
                    className: 'ch6-pop',
                    offset: LIGHT_DET_3.IMG_OFFSET
                })
                    .setLngLat(LIGHT_DET_3.COORDS)
                    .setHTML(`
                        <div class="ch6-light-img-holder">
                            <img class="ch6-light-img" src="${LIGHT_DET_3.IMAGE}">
                        </div>
                    `)
                    .addTo(map);
            }

            // === DARK DETECTION (while AIS dark) ===
            if (mainPct >= PCT_DARK && !darkDetMkr) {
                const darkEl = createDarkMarker(CONFIG.SVG_DARK);
                darkDetMkr = new mapboxgl.Marker({ element: darkEl, anchor: 'center' })
                    .setLngLat(DARK_DET.COORDS)
                    .addTo(map);

                darkDetPopup = new mapboxgl.Popup({
                    closeButton: false,
                    closeOnClick: false,
                    className: 'ch6-pop',
                    offset: DARK_DET.IMG_OFFSET
                })
                    .setLngLat(DARK_DET.COORDS)
                    .setHTML(`
                        <div class="ch6-dark-img-holder">
                            <img class="ch6-dark-img" src="${DARK_DET.IMAGE}">
                        </div>
                    `)
                    .addTo(map);
            }

            // === FINAL LIGHT DETECTION (Attack site - 08-09 July) ===
            if (mainPct >= PCT_LIGHT_FINAL && !lightDetFinalMkr) {
                const el = createLightMarker(CONFIG.SVG_LIGHT);
                lightDetFinalMkr = new mapboxgl.Marker({ element: el, anchor: 'center' })
                    .setLngLat(LIGHT_DET_FINAL.COORDS)
                    .addTo(map);

                lightDetFinalPopup = new mapboxgl.Popup({
                    closeButton: false,
                    closeOnClick: false,
                    className: 'ch6-pop',
                    offset: LIGHT_DET_FINAL.IMG_OFFSET
                })
                    .setLngLat(LIGHT_DET_FINAL.COORDS)
                    .setHTML(`
                        <div class="ch6-light-img-holder">
                            <img class="ch6-light-img" src="${LIGHT_DET_FINAL.IMAGE}">
                        </div>
                    `)
                    .addTo(map);
            }
        }

        if (pct < 1) {
            animId = requestAnimationFrame(animateMain);
        } else {
            // Complete - ensure full tracks are drawn
            const aisSrc = map.getSource(SOURCE_AIS);
            if (aisSrc) {
                aisSrc.setData({ type: 'Feature', geometry: { type: 'LineString', coordinates: aisCoords } });
            }
            const assessedSrc = map.getSource(SOURCE_ASSESSED);
            if (assessedSrc) {
                assessedSrc.setData({ type: 'Feature', geometry: { type: 'LineString', coordinates: assessedCoords } });
            }
            if (vesselMkr && assessedCoords.length > 0) {
                vesselMkr.setLngLat(assessedCoords[assessedCoords.length - 1]);
            }

            // Ensure all markers exist (fallback)
            if (!lightDet1Mkr) {
                const el = createLightMarker(CONFIG.SVG_LIGHT);
                lightDet1Mkr = new mapboxgl.Marker({ element: el, anchor: 'center' }).setLngLat(LIGHT_DET_1.COORDS).addTo(map);
                lightDet1Popup = new mapboxgl.Popup({ closeButton: false, closeOnClick: false, className: 'ch6-pop', offset: LIGHT_DET_1.IMG_OFFSET })
                    .setLngLat(LIGHT_DET_1.COORDS).setHTML(`<div class="ch6-light-img-holder"><img class="ch6-light-img" src="${LIGHT_DET_1.IMAGE}"></div>`).addTo(map);
            }

            if (!lightDet2Mkr) {
                const el = createLightMarker(CONFIG.SVG_LIGHT);
                lightDet2Mkr = new mapboxgl.Marker({ element: el, anchor: 'center' }).setLngLat(LIGHT_DET_2.COORDS).addTo(map);
                lightDet2Popup = new mapboxgl.Popup({ closeButton: false, closeOnClick: false, className: 'ch6-pop', offset: LIGHT_DET_2.IMG_OFFSET })
                    .setLngLat(LIGHT_DET_2.COORDS).setHTML(`<div class="ch6-light-img-holder"><img class="ch6-light-img" src="${LIGHT_DET_2.IMAGE}"></div>`).addTo(map);
            }

            if (!lightDet3Mkr) {
                const el = createLightMarker(CONFIG.SVG_LIGHT);
                lightDet3Mkr = new mapboxgl.Marker({ element: el, anchor: 'center' }).setLngLat(LIGHT_DET_3.COORDS).addTo(map);
                lightDet3Popup = new mapboxgl.Popup({ closeButton: false, closeOnClick: false, className: 'ch6-pop', offset: LIGHT_DET_3.IMG_OFFSET })
                    .setLngLat(LIGHT_DET_3.COORDS).setHTML(`<div class="ch6-light-img-holder"><img class="ch6-light-img" src="${LIGHT_DET_3.IMAGE}"></div>`).addTo(map);
            }

            if (!darkDetMkr) {
                const darkEl = createDarkMarker(CONFIG.SVG_DARK);
                darkDetMkr = new mapboxgl.Marker({ element: darkEl, anchor: 'center' }).setLngLat(DARK_DET.COORDS).addTo(map);
                darkDetPopup = new mapboxgl.Popup({ closeButton: false, closeOnClick: false, className: 'ch6-pop', offset: DARK_DET.IMG_OFFSET })
                    .setLngLat(DARK_DET.COORDS).setHTML(`<div class="ch6-dark-img-holder"><img class="ch6-dark-img" src="${DARK_DET.IMAGE}"></div>`).addTo(map);
            }

            if (!lightDetFinalMkr) {
                const el = createLightMarker(CONFIG.SVG_LIGHT);
                lightDetFinalMkr = new mapboxgl.Marker({ element: el, anchor: 'center' }).setLngLat(LIGHT_DET_FINAL.COORDS).addTo(map);
                lightDetFinalPopup = new mapboxgl.Popup({ closeButton: false, closeOnClick: false, className: 'ch6-pop', offset: LIGHT_DET_FINAL.IMG_OFFSET })
                    .setLngLat(LIGHT_DET_FINAL.COORDS).setHTML(`<div class="ch6-light-img-holder"><img class="ch6-light-img" src="${LIGHT_DET_FINAL.IMAGE}"></div>`).addTo(map);
            }

            running = false;
            console.log('  ✓ Main animation complete (ETERNITY C)');
        }
    }

    // ============================================================================
    // CLEANUP
    // ============================================================================

    function cleanup() {
        console.log('  🧹 Ch6 cleanup');
        clearAll();
        allCoords = null;
        aisCoords = null;
        assessedCoords = null;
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
            if (!running && progress > 0 && allCoords) {
                running = true;
                startT = performance.now() - (progress / total) * CONFIG.MAIN_DURATION;
                animateMain();
            }
        },
        getProgress: () => total ? progress / total : 0,
        isComplete: () => progress >= total - 1
    };
}

window.animateChapter6 = animateChapter6;
