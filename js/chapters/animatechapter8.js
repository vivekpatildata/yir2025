// ============================================================================
// CHAPTER 8 ANIMATION - ZHU HAI YUN: Autonomous Drone Mothership
// Story: China's first autonomous drone mothership ZHU HAI YUN (IMO: 9947055)
// conducted a systematic transit through the disputed Spratly Islands in the
// South China Sea between late July and mid-August 2025.
// Route: Irving Reef (29-31 Jul) → Subi Reef (31 Jul - 3 Aug) →
// North Gaven Reef (3-4 Aug) → Union Banks (4-8 Aug) →
// Mischief Reef (5-8 Aug) → Fiery Cross Reef (10-16 Aug)
// ============================================================================

function animateChapter8(map, chapterConfig) {
    console.log('Chapter 8: Init - ZHU HAI YUN');

    // ============================================================================
    // CUSTOMIZATION OPTIONS
    // ============================================================================

    const CONFIG = {
        // --- COLORS ---
        LINE_COLOR: '#00ff88',               // Neon green for AIS track
        GLOW_COLOR: '#00ff88',               // Track glow
        REEF_MARKER_COLOR: '#00b4ff',        // Theia blue for reef markers
        LIGHT_DET_COLOR: '#00a3e3',          // Blue for light detection

        // --- ANIMATION ---
        MAIN_DURATION: 5000,                 // Total animation duration (ms)

        // --- SVG MARKER FILES ---
        SVG_LIGHT: 'lightdetection.svg',

        // --- MARKER SIZES ---
        LIGHT_MARKER_SIZE: 32,
        REEF_MARKER_SIZE: 24,

        // --- VESSEL MARKER ---
        VESSEL_SIZE: 14,
        VESSEL_BORDER: 0,

        // --- IMAGE SETTINGS ---
        IMG_WIDTH: 200,
        IMG_HEIGHT: 200,
    };

    // ============================================================================
    // REEF WAYPOINTS (in sequence order)
    // ZHU HAI YUN's systematic transit through Spratly Islands
    // ============================================================================

    const REEFS = {
        // Irving Reef (29-31 Jul) - administered by Philippines
        IRVING: {
            COORDS: [114.9, 10.9],
            LABEL: 'Irving Reef',
            DATE: '29-31 JUL',
            NOTES: 'Philippines-administered',
            IMAGE: 'images/chapter8/irving-reef.png',
            IMG_OFFSET: [180, 0],
        },
        // Subi Reef (31 Jul - 3 Aug) - China artificial islands
        SUBI: {
            COORDS: [114.08, 10.92],
            LABEL: 'Subi Reef',
            DATE: '31 JUL - 3 AUG',
            NOTES: 'Chinese military facilities',
            IMAGE: 'images/chapter8/subi-reef.png',
            IMG_OFFSET: [-180, 0],
        },
        // North Gaven Reef (3-4 Aug) - Tizard Bank
        NORTH_GAVEN: {
            COORDS: [114.22, 10.2],
            LABEL: 'North Gaven Reef',
            DATE: '3-4 AUG',
            NOTES: 'Tizard Bank area',
            IMAGE: 'images/chapter8/north-gaven.png',
            IMG_OFFSET: [180, 0],
        },
        // Union Banks (4-8 Aug)
        UNION: {
            COORDS: [114.0, 9.8],
            LABEL: 'Union Banks',
            DATE: '4-8 AUG',
            NOTES: 'Large atoll formation',
            IMAGE: 'images/chapter8/union-banks.png',
            IMG_OFFSET: [-180, 0],
        },
        // Mischief Reef (5-8 Aug) - 3,000m runway
        MISCHIEF: {
            COORDS: [115.53, 9.9],
            LABEL: 'Mischief Reef',
            DATE: '5-8 AUG',
            NOTES: '3,000m runway facility',
            IMAGE: 'images/chapter8/mischief-reef.png',
            IMG_OFFSET: [180, 0],
        },
        // Fiery Cross Reef (10-16 Aug)
        FIERY_CROSS: {
            COORDS: [112.89, 9.55],
            LABEL: 'Fiery Cross Reef',
            DATE: '10-16 AUG',
            NOTES: 'Northwest Investigator Reef',
            IMAGE: 'images/chapter8/fiery-cross.png',
            IMG_OFFSET: [-180, 0],
        },
    };

    // Build track coordinates from reef waypoints
    const TRACK_COORDS = [
        REEFS.IRVING.COORDS,
        REEFS.SUBI.COORDS,
        REEFS.NORTH_GAVEN.COORDS,
        REEFS.UNION.COORDS,
        REEFS.MISCHIEF.COORDS,
        REEFS.FIERY_CROSS.COORDS,
    ];

    // ============================================================================
    // STATE VARIABLES
    // ============================================================================

    const SOURCE_TRACK = 'ch8-track-src';
    const LAYER_TRACK = 'ch8-track-line';
    const LAYER_TRACK_GLOW = 'ch8-track-glow';

    let allCoords = null;
    let total = 0;

    let animId = null;
    let progress = 0;
    let startT = null;
    let running = false;

    // Markers
    let vesselMkr = null;
    let reefMarkers = [];
    let reefPopups = [];

    // Percentage thresholds for marker appearance during animation
    const PCT_IRVING = 0.15;
    const PCT_SUBI = 0.30;
    const PCT_NORTH_GAVEN = 0.45;
    const PCT_UNION = 0.60;
    const PCT_MISCHIEF = 0.75;
    const PCT_FIERY_CROSS = 0.90;

    // ============================================================================
    // INJECT STYLES
    // ============================================================================

    if (!document.getElementById('ch8-css')) {
        const css = document.createElement('style');
        css.id = 'ch8-css';
        css.textContent = `
            /* === VESSEL MARKER === */
            .ch8-vessel {
                width: ${CONFIG.VESSEL_SIZE}px;
                height: ${CONFIG.VESSEL_SIZE}px;
                background: ${CONFIG.LINE_COLOR};
                border: ${CONFIG.VESSEL_BORDER}px solid #fff;
                border-radius: 50%;
                box-shadow: 0 0 15px ${CONFIG.LINE_COLOR}, 0 0 30px ${CONFIG.LINE_COLOR}40;
            }

            /* === LIGHT DETECTION MARKER (Blue Glow) === */
            .ch8-light-marker {
                cursor: pointer;
                transition: transform 0.3s ease, opacity 0.4s ease;
            }
            .ch8-light-marker:hover {
                transform: scale(1.15);
            }
            .ch8-light-marker img {
                width: ${CONFIG.LIGHT_MARKER_SIZE}px;
                height: auto;
                filter: drop-shadow(0 0 12px rgba(0, 163, 227, 0.9))
                        drop-shadow(0 0 20px rgba(0, 163, 227, 0.6))
                        drop-shadow(0 0 30px rgba(0, 163, 227, 0.4));
            }

            /* === REEF LABEL MARKER === */
            .ch8-reef-label {
                background: rgba(13, 18, 32, 0.9);
                border: 1px solid ${CONFIG.REEF_MARKER_COLOR};
                border-radius: 4px;
                padding: 4px 8px;
                font-family: 'JetBrains Mono', monospace;
                font-size: 10px;
                color: #fff;
                white-space: nowrap;
                box-shadow: 0 0 10px rgba(0, 180, 255, 0.3);
            }
            .ch8-reef-label .reef-name {
                color: ${CONFIG.REEF_MARKER_COLOR};
                font-weight: 600;
            }
            .ch8-reef-label .reef-date {
                color: rgba(255, 255, 255, 0.6);
                font-size: 9px;
                margin-top: 2px;
            }

            /* === POPUP BASE === */
            .ch8-pop .mapboxgl-popup-tip { display: none !important; }
            .ch8-pop .mapboxgl-popup-content {
                padding: 0 !important;
                background: transparent !important;
                box-shadow: none !important;
                border: none !important;
                outline: none !important;
            }

            /* === DETECTION SATELLITE IMAGE (Blue Glow) === */
            .ch8-img-holder {
                display: inline-block;
                padding: 0 !important;
                border-radius: 10px;
                background: transparent !important;
                border: none !important;
                outline: none !important;
                box-shadow:
                    0 0 25px rgba(0, 163, 227, 0.35),
                    0 0 50px rgba(0, 163, 227, 0.15);
            }
            .ch8-img {
                display: block;
                max-width: ${CONFIG.IMG_WIDTH}px;
                height: auto;
                border-radius: 6px;
                border: none !important;
                outline: none !important;
                box-shadow: none !important;
            }

            /* === RESPONSIVE - TABLET === */
            @media (max-width: 1024px) {
                .ch8-light-marker img {
                    width: ${Math.round(CONFIG.LIGHT_MARKER_SIZE * 0.9)}px;
                }
                .ch8-img {
                    max-width: ${Math.round(CONFIG.IMG_WIDTH * 0.85)}px;
                }
            }

            /* === RESPONSIVE - MOBILE === */
            @media (max-width: 768px) {
                .ch8-light-marker img {
                    width: ${Math.round(CONFIG.LIGHT_MARKER_SIZE * 0.8)}px;
                }
                .ch8-img {
                    max-width: ${Math.round(CONFIG.IMG_WIDTH * 0.7)}px;
                }
                .ch8-reef-label {
                    font-size: 9px;
                    padding: 3px 6px;
                }
            }

            /* === RESPONSIVE - SMALL MOBILE === */
            @media (max-width: 480px) {
                .ch8-light-marker img {
                    width: ${Math.round(CONFIG.LIGHT_MARKER_SIZE * 0.7)}px;
                }
                .ch8-img {
                    max-width: ${Math.round(CONFIG.IMG_WIDTH * 0.55)}px;
                }
                .ch8-vessel {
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
        try { if (map.getLayer(LAYER_TRACK_GLOW)) map.removeLayer(LAYER_TRACK_GLOW); } catch(e) {}
        try { if (map.getLayer(LAYER_TRACK)) map.removeLayer(LAYER_TRACK); } catch(e) {}
        try { if (map.getSource(SOURCE_TRACK)) map.removeSource(SOURCE_TRACK); } catch(e) {}
    }

    function clearMarkers() {
        if (vesselMkr) { vesselMkr.remove(); vesselMkr = null; }
        reefMarkers.forEach(m => m && m.remove());
        reefMarkers = [];
        reefPopups.forEach(p => p && p.remove());
        reefPopups = [];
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
        el.className = 'ch8-light-marker';
        el.innerHTML = `<img src="${svgFile}" alt="Detection marker">`;
        return el;
    }

    // Create reef label marker
    function createReefLabel(reef) {
        const el = document.createElement('div');
        el.className = 'ch8-reef-label';
        el.innerHTML = `
            <div class="reef-name">${reef.LABEL}</div>
            <div class="reef-date">${reef.DATE}</div>
        `;
        return el;
    }

    // Interpolate between track waypoints
    function interpolateTrack(waypoints, segments = 50) {
        const coords = [];
        for (let i = 0; i < waypoints.length - 1; i++) {
            const start = waypoints[i];
            const end = waypoints[i + 1];
            for (let j = 0; j < segments; j++) {
                const t = j / segments;
                coords.push([
                    start[0] + (end[0] - start[0]) * t,
                    start[1] + (end[1] - start[1]) * t
                ]);
            }
        }
        coords.push(waypoints[waypoints.length - 1]);
        return coords;
    }

    // ============================================================================
    // LOAD DATA
    // ============================================================================

    async function loadData() {
        if (allCoords) return true;
        try {
            // Try to load from GeoJSON file first
            const res = await fetch(chapterConfig?.dataFile || 'data/chapter8-zhuhaiyun.geojson');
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
                total = allCoords.length;
                console.log(`  ✓ ${total} points loaded from GeoJSON`);
                return true;
            }
        } catch(e) {
            console.log('  ⚠ GeoJSON not found, using waypoint interpolation');
        }

        // Fallback: interpolate between reef waypoints
        allCoords = interpolateTrack(TRACK_COORDS, 30);
        total = allCoords.length;
        console.log(`  ✓ ${total} points generated from waypoints`);
        return true;
    }

    // ============================================================================
    // SHOW MAIN
    // ============================================================================

    async function showMain() {
        console.log('  → showMain (ZHU HAI YUN - Spratly Islands)');
        clearAll();

        await loadData();
        if (!allCoords || !allCoords.length) {
            console.error('No coordinates loaded');
            return;
        }

        // Setup track source
        map.addSource(SOURCE_TRACK, {
            type: 'geojson',
            data: { type: 'Feature', geometry: { type: 'LineString', coordinates: [allCoords[0]] } }
        });

        // Track Glow
        map.addLayer({
            id: LAYER_TRACK_GLOW, type: 'line', source: SOURCE_TRACK,
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: { 'line-color': CONFIG.GLOW_COLOR, 'line-width': 10, 'line-opacity': 0.4, 'line-blur': 5 }
        });

        // Track Main (solid)
        map.addLayer({
            id: LAYER_TRACK, type: 'line', source: SOURCE_TRACK,
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: { 'line-color': CONFIG.LINE_COLOR, 'line-width': 3, 'line-opacity': 0.95 }
        });

        // Vessel marker
        const vel = document.createElement('div');
        vel.className = 'ch8-vessel';
        vesselMkr = new mapboxgl.Marker({ element: vel, anchor: 'center' })
            .setLngLat(allCoords[0]).addTo(map);

        // Start animation
        progress = 0;
        running = true;
        startT = performance.now();
        animateMain();
    }

    function addReefMarker(reef, index) {
        const el = createLightMarker(CONFIG.SVG_LIGHT);
        const mkr = new mapboxgl.Marker({ element: el, anchor: 'center' })
            .setLngLat(reef.COORDS)
            .addTo(map);
        reefMarkers[index] = mkr;

        // Add label popup
        const popup = new mapboxgl.Popup({
            closeButton: false,
            closeOnClick: false,
            className: 'ch8-pop',
            offset: [0, -20]
        })
            .setLngLat(reef.COORDS)
            .setHTML(`
                <div class="ch8-reef-label">
                    <div class="reef-name">${reef.LABEL}</div>
                    <div class="reef-date">${reef.DATE}</div>
                </div>
            `)
            .addTo(map);
        reefPopups[index] = popup;
    }

    function animateMain() {
        if (!running || !allCoords) return;

        const elapsed = performance.now() - startT;
        const pct = Math.min(elapsed / CONFIG.MAIN_DURATION, 1);

        const idx = Math.floor(pct * (total - 1));

        if (idx > progress) {
            progress = idx;

            // Update track
            const src = map.getSource(SOURCE_TRACK);
            if (src) {
                src.setData({
                    type: 'Feature',
                    geometry: { type: 'LineString', coordinates: allCoords.slice(0, progress + 1) }
                });
            }

            // Update vessel position
            if (vesselMkr) vesselMkr.setLngLat(allCoords[progress]);

            // Add reef markers at thresholds
            if (pct >= PCT_IRVING && !reefMarkers[0]) {
                addReefMarker(REEFS.IRVING, 0);
            }
            if (pct >= PCT_SUBI && !reefMarkers[1]) {
                addReefMarker(REEFS.SUBI, 1);
            }
            if (pct >= PCT_NORTH_GAVEN && !reefMarkers[2]) {
                addReefMarker(REEFS.NORTH_GAVEN, 2);
            }
            if (pct >= PCT_UNION && !reefMarkers[3]) {
                addReefMarker(REEFS.UNION, 3);
            }
            if (pct >= PCT_MISCHIEF && !reefMarkers[4]) {
                addReefMarker(REEFS.MISCHIEF, 4);
            }
            if (pct >= PCT_FIERY_CROSS && !reefMarkers[5]) {
                addReefMarker(REEFS.FIERY_CROSS, 5);
            }
        }

        if (pct < 1) {
            animId = requestAnimationFrame(animateMain);
        } else {
            // Complete - ensure full track is drawn
            const src = map.getSource(SOURCE_TRACK);
            if (src) {
                src.setData({ type: 'Feature', geometry: { type: 'LineString', coordinates: allCoords } });
            }
            if (vesselMkr) {
                vesselMkr.setLngLat(allCoords[allCoords.length - 1]);
            }

            // Ensure all reef markers exist
            const reefList = [REEFS.IRVING, REEFS.SUBI, REEFS.NORTH_GAVEN, REEFS.UNION, REEFS.MISCHIEF, REEFS.FIERY_CROSS];
            reefList.forEach((reef, i) => {
                if (!reefMarkers[i]) {
                    addReefMarker(reef, i);
                }
            });

            running = false;
            console.log('  ✓ Main animation complete (ZHU HAI YUN)');
        }
    }

    // ============================================================================
    // CLEANUP
    // ============================================================================

    function cleanup() {
        console.log('  🧹 Ch8 cleanup');
        clearAll();
        allCoords = null;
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

window.animateChapter8 = animateChapter8;
