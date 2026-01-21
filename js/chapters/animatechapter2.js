// ============================================================================
// CHAPTER 2 ANIMATION - Chinese Jack-Up Barges: Guangzhou to Nansan Island
// ============================================================================

function animateChapter2(map, chapterConfig) {
    console.log('Chapter 2: Init - Chinese Jack-Up Barges');

    // ============================================================================
    // CUSTOMIZATION - COLORS
    // ============================================================================

    const COLORS = {
        AOI_BORDER: '#ffaa00',              // Orange for Area of Interest border
        COURSE_LINE: '#E8A0A0',             // Pastel red for assessed course
        COURSE_GLOW: '#D88888',             // Pastel red glow
        IMG_RED_GLOW: 'rgba(255, 80, 80, 0.4)',      // Red glow for images
        IMG_WHITE_GLOW: 'rgba(255, 255, 255, 0.5)', // White glow for wide image
    };

    // ============================================================================
    // CUSTOMIZATION - SVG MARKER CONFIG
    // ============================================================================

    const CONFIG = {
        SVG_UNATTRIBUTED: 'unattributed.svg',  // SVG file in main directory
        MARKER_SIZE: 36,                    // Slightly smaller marker size
        RING_SIZE: 50,                      // Pulsing ring size
    };

    // ============================================================================
    // CUSTOMIZATION - AOI 1 (Guangzhou/Shenzhen - Main Chapter)
    // ============================================================================

    const AOI1 = {
        // Center point for popup positioning
        CENTER: [113.645, 22.705],

        // Unattributed detection markers - exact positions from user
        DETECTIONS: [
            { lng: 113.6455, lat: 22.7095 },  // Detection 1
            { lng: 113.6419, lat: 22.7042 },  // Detection 2
        ],

        // Image popup settings
        IMAGES: [
            'images/chapter2/chapter2A.png',
            'images/chapter2/chapter2B.png'
        ],
        IMG_WIDTH: 220,                 // Image width (px) - increased for better visibility
        IMG_HEIGHT: 220,                // Image height (px) - increased for better visibility
        IMG_GAP: 12,                    // Gap between images (px)
        IMG_OFFSET_X: 180,              // Popup X offset (+ = right)
        IMG_OFFSET_Y: -140,             // Popup Y offset (+ = down)
    };

    // ============================================================================
    // CUSTOMIZATION - AOI 2 (Nansan Island - Scroll 2)
    // Updated coordinates to include all 4 detection points
    // ============================================================================

    const AOI2 = {
        // Center point for popup positioning
        CENTER: [110.60, 21.13],

        // 4 Unattributed detection markers - exact positions from user
        DETECTIONS: [
            { lng: 110.5930, lat: 21.1348 },  // Detection 1
            { lng: 110.6037, lat: 21.1307 },  // Detection 2
            { lng: 110.6119, lat: 21.1283 },  // Detection 3
            { lng: 110.6200, lat: 21.1255 },  // Detection 4
        ],

        // Gallery settings - wide SAR image on TOP, 3 smaller below
        WIDE_IMG: 'images/chapter2/chapter2F.png',
        WIDE_WIDTH: 360,                // Wide image width (px)
        WIDE_HEIGHT: 260,               // Wide image height (px) - matches 1104:800 aspect ratio
        WIDE_OFFSET_X: 20,               // Wide image X offset (+ = right, - = left) relative to gallery
        WIDE_OFFSET_Y: -150,               // Wide image Y offset (+ = down, - = up) relative to gallery

        ROW_IMAGES: [
            'images/chapter2/chapter2C.png',
            'images/chapter2/chapter2D.png',
            'images/chapter2/chapter2E.png'
        ],
        ROW_IMG_WIDTH: 150,             // Row image width (px)
        ROW_IMG_HEIGHT: 150,            // Row image height (px)
        ROW_IMG_GAP: 10,                // Gap between row images (px)

        GALLERY_OFFSET_X: -250,         // Gallery X offset (+ = right)
        GALLERY_OFFSET_Y: -100,         // Gallery Y offset (+ = down)
    };

    // ============================================================================
    // CUSTOMIZATION - ANIMATION
    // ============================================================================

    const ANIM = {
        COURSE_DURATION: 1500,          // Path animation speed (ms)
        MARKER_DELAY: 800,              // Delay before showing markers after line completes
        AOI_DASH: [8, 4],               // AOI border dash pattern
        COURSE_DASH: [4, 6],            // Course line dash pattern (dotted)
    };

    // ============================================================================
    // STATE VARIABLES
    // ============================================================================

    const SRC_AOI1 = 'ch2-aoi1-src';
    const SRC_AOI2 = 'ch2-aoi2-src';
    const SRC_COURSE = 'ch2-course-src';
    const LYR_AOI1 = 'ch2-aoi1-line';
    const LYR_AOI2 = 'ch2-aoi2-line';
    const LYR_COURSE = 'ch2-course-line';
    const LYR_COURSE_GLOW = 'ch2-course-glow';

    let geojsonData = null;
    let courseCoords = null;
    let animId = null;
    let progress = 0;
    let total = 0;
    let startT = null;
    let running = false;
    let dataLoaded = false;

    let aoi1Markers = [];
    let aoi2Markers = [];
    let mainPopup = null;
    let hscrollPopup = null;

    // ============================================================================
    // INJECT STYLES
    // ============================================================================

    function injectStyles() {
        if (document.getElementById('ch2-css')) return;

        const css = document.createElement('style');
        css.id = 'ch2-css';
        css.textContent = `
            /* === SVG MARKER CONTAINER === */
            .ch2-svg-marker {
                cursor: pointer;
                transition: transform 0.3s ease, opacity 0.4s ease;
            }
            .ch2-svg-marker:hover {
                transform: scale(1.15);
            }
            .ch2-svg-marker img {
                width: ${CONFIG.MARKER_SIZE}px;
                height: auto;
                filter: drop-shadow(0 0 8px rgba(255, 80, 80, 0.7))
                        drop-shadow(0 0 15px rgba(255, 80, 80, 0.4));
            }

            /* === PULSING RING === */
            .ch2-marker-ring {
                position: absolute;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                width: ${CONFIG.RING_SIZE}px;
                height: ${CONFIG.RING_SIZE}px;
                border-radius: 50%;
                background: radial-gradient(circle, rgba(255, 80, 80, 0.4) 0%, rgba(255, 80, 80, 0) 70%);
                animation: ch2-ring-pulse 2s ease-out infinite;
                pointer-events: none;
            }

            @keyframes ch2-ring-pulse {
                0% {
                    transform: translate(-50%, -50%) scale(0.5);
                    opacity: 0.8;
                }
                100% {
                    transform: translate(-50%, -50%) scale(2);
                    opacity: 0;
                }
            }

            /* === WHITE GLOW MARKER (for top marker in h1 scroll) === */
            .ch2-svg-marker-white img {
                filter: drop-shadow(0 0 12px rgba(255, 255, 255, 0.9))
                        drop-shadow(0 0 20px rgba(255, 255, 255, 0.6))
                        drop-shadow(0 0 30px rgba(255, 255, 255, 0.4)) !important;
            }

            .ch2-svg-marker-white .ch2-marker-ring {
                background: radial-gradient(circle, rgba(255, 255, 255, 0.5) 0%, rgba(255, 255, 255, 0) 70%) !important;
            }

            @keyframes ch2-ring-pulse-white {
                0% {
                    transform: translate(-50%, -50%) scale(0.5);
                    opacity: 1;
                }
                100% {
                    transform: translate(-50%, -50%) scale(2.5);
                    opacity: 0;
                }
            }

            .ch2-svg-marker-white .ch2-marker-ring {
                animation: ch2-ring-pulse-white 1.8s ease-out infinite !important;
            }

            /* === POPUP === */
            .ch2-pop .mapboxgl-popup-tip { display: none !important; }
            .ch2-pop .mapboxgl-popup-content {
                padding: 0 !important;
                background: transparent !important;
                box-shadow: none !important;
                border: none !important;
            }

            /* === MAIN GALLERY (2 vertical) - RED GLOW === */
            .ch2-main-gal {
                display: flex;
                flex-direction: column;
                gap: ${AOI1.IMG_GAP}px;
            }
            .ch2-main-gal img {
                width: ${AOI1.IMG_WIDTH}px;
                height: ${AOI1.IMG_HEIGHT}px;
                object-fit: contain;
                border-radius: 8px;
                padding: 0 !important;
                background: rgba(10, 22, 40, 0.8) !important;
                border: 1px solid rgba(255, 80, 80, 0.3) !important;
                box-shadow: 0 0 25px ${COLORS.IMG_RED_GLOW},
                            0 0 50px rgba(255, 80, 80, 0.2);
            }

            /* === SCROLL 2 GALLERY === */
            .ch2-hgal {
                display: flex;
                flex-direction: column;
                gap: 14px;
                align-items: center;
            }

            /* Wide SAR image at TOP - WHITE GLOW */
            .ch2-hgal-wide {
                width: ${AOI2.WIDE_WIDTH}px;
                height: ${AOI2.WIDE_HEIGHT}px;
                object-fit: cover;
                border-radius: 8px;
                box-shadow: 0 0 25px ${COLORS.IMG_WHITE_GLOW},
                            0 0 50px rgba(255, 255, 255, 0.2);
                position: relative;
                left: ${AOI2.WIDE_OFFSET_X}px;
                top: ${AOI2.WIDE_OFFSET_Y}px;
            }

            /* Bottom 3 images - RED GLOW */
            .ch2-hgal-row {
                display: flex;
                gap: ${AOI2.ROW_IMG_GAP}px;
            }
            .ch2-hgal-row img {
                width: ${AOI2.ROW_IMG_WIDTH}px;
                height: ${AOI2.ROW_IMG_HEIGHT}px;
                object-fit: contain;
                border-radius: 6px;
                padding: 0 !important;
                background: rgba(10, 22, 40, 0.8) !important;
                border: 1px solid rgba(255, 80, 80, 0.3) !important;
                box-shadow: 0 0 20px ${COLORS.IMG_RED_GLOW},
                            0 0 40px rgba(255, 80, 80, 0.15);
            }

            /* === RESPONSIVE === */
            @media (max-width: 1024px) {
                .ch2-svg-marker {
                    width: ${Math.round(CONFIG.MARKER_SIZE * 0.85)}px;
                    height: ${Math.round(CONFIG.MARKER_SIZE * 0.85)}px;
                }
                .ch2-marker-ring {
                    width: ${Math.round(CONFIG.RING_SIZE * 0.85)}px;
                    height: ${Math.round(CONFIG.RING_SIZE * 0.85)}px;
                }
                .ch2-main-gal img {
                    width: ${Math.round(AOI1.IMG_WIDTH * 0.85)}px;
                    height: ${Math.round(AOI1.IMG_HEIGHT * 0.85)}px;
                }
                .ch2-hgal-wide {
                    width: ${Math.round(AOI2.WIDE_WIDTH * 0.8)}px;
                    height: ${Math.round(AOI2.WIDE_HEIGHT * 0.8)}px;
                }
                .ch2-hgal-row img {
                    width: ${Math.round(AOI2.ROW_IMG_WIDTH * 0.85)}px;
                    height: ${Math.round(AOI2.ROW_IMG_HEIGHT * 0.85)}px;
                }
            }

            @media (max-width: 768px) {
                .ch2-svg-marker {
                    width: ${Math.round(CONFIG.MARKER_SIZE * 0.75)}px;
                    height: ${Math.round(CONFIG.MARKER_SIZE * 0.75)}px;
                }
                .ch2-marker-ring {
                    width: ${Math.round(CONFIG.RING_SIZE * 0.75)}px;
                    height: ${Math.round(CONFIG.RING_SIZE * 0.75)}px;
                }
                .ch2-main-gal img {
                    width: ${Math.round(AOI1.IMG_WIDTH * 0.7)}px;
                    height: ${Math.round(AOI1.IMG_HEIGHT * 0.7)}px;
                }
                .ch2-hgal-wide {
                    width: ${Math.round(AOI2.WIDE_WIDTH * 0.65)}px;
                    height: ${Math.round(AOI2.WIDE_HEIGHT * 0.65)}px;
                }
                .ch2-hgal-row img {
                    width: ${Math.round(AOI2.ROW_IMG_WIDTH * 0.7)}px;
                    height: ${Math.round(AOI2.ROW_IMG_HEIGHT * 0.7)}px;
                }
            }

            @media (max-width: 480px) {
                .ch2-svg-marker {
                    width: ${Math.round(CONFIG.MARKER_SIZE * 0.65)}px;
                    height: ${Math.round(CONFIG.MARKER_SIZE * 0.65)}px;
                }
                .ch2-marker-ring {
                    width: ${Math.round(CONFIG.RING_SIZE * 0.65)}px;
                    height: ${Math.round(CONFIG.RING_SIZE * 0.65)}px;
                }
                .ch2-main-gal {
                    flex-direction: row;
                    gap: 8px;
                }
                .ch2-main-gal img {
                    width: ${Math.round(AOI1.IMG_WIDTH * 0.5)}px;
                    height: ${Math.round(AOI1.IMG_HEIGHT * 0.5)}px;
                }
                .ch2-hgal-wide {
                    width: 280px;
                    height: 120px;
                }
                .ch2-hgal-row {
                    flex-wrap: wrap;
                    justify-content: center;
                    gap: 8px;
                    max-width: 300px;
                }
                .ch2-hgal-row img {
                    width: 90px;
                    height: 90px;
                }
            }
        `;
        document.head.appendChild(css);
    }

    // ============================================================================
    // HELPERS
    // ============================================================================

    function clearLayers() {
        [LYR_COURSE_GLOW, LYR_COURSE, LYR_AOI1, LYR_AOI2].forEach(id => {
            try { if (map.getLayer(id)) map.removeLayer(id); } catch(e) {}
        });
        [SRC_COURSE, SRC_AOI1, SRC_AOI2].forEach(id => {
            try { if (map.getSource(id)) map.removeSource(id); } catch(e) {}
        });
    }

    function clearMarkers() {
        aoi1Markers.forEach(m => { try { m.remove(); } catch(e) {} });
        aoi1Markers = [];
        aoi2Markers.forEach(m => { try { m.remove(); } catch(e) {} });
        aoi2Markers = [];
        if (mainPopup) { try { mainPopup.remove(); } catch(e) {} mainPopup = null; }
        if (hscrollPopup) { try { hscrollPopup.remove(); } catch(e) {} hscrollPopup = null; }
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

    // ============================================================================
    // LOAD DATA
    // ============================================================================

    async function loadData() {
        if (dataLoaded && geojsonData) return true;

        try {
            const res = await fetch(chapterConfig?.dataFile || 'data/chapter2-barges.geojson');
            geojsonData = await res.json();

            const courseFeat = geojsonData.features.find(f => f.properties.type === 'assessed-course');
            if (courseFeat) {
                courseCoords = courseFeat.geometry.coordinates;
                total = courseCoords.length;
            }

            dataLoaded = true;
            console.log(`  Ch2 data loaded, ${total} course points`);
            return true;
        } catch(e) {
            console.error('Ch2 Load error:', e);
            return false;
        }
    }

    // ============================================================================
    // CREATE SVG MARKER WITH PULSING RING
    // ============================================================================

    function createSVGMarker(lng, lat, isWhiteGlow = false) {
        const el = document.createElement('div');
        el.className = isWhiteGlow ? 'ch2-svg-marker ch2-svg-marker-white' : 'ch2-svg-marker';
        el.innerHTML = `
            <div class="ch2-marker-ring"></div>
            <img src="${CONFIG.SVG_UNATTRIBUTED}" alt="Detection">
        `;
        return new mapboxgl.Marker({ element: el, anchor: 'center' })
            .setLngLat([lng, lat]).addTo(map);
    }

    // ============================================================================
    // ADD AOI LAYER
    // ============================================================================

    function addAOILayer(sourceId, layerId, polygonCoords) {
        if (map.getSource(sourceId)) {
            try { map.removeLayer(layerId); } catch(e) {}
            try { map.removeSource(sourceId); } catch(e) {}
        }

        map.addSource(sourceId, {
            type: 'geojson',
            data: {
                type: 'Feature',
                geometry: { type: 'Polygon', coordinates: polygonCoords }
            }
        });

        map.addLayer({
            id: layerId,
            type: 'line',
            source: sourceId,
            paint: {
                'line-color': COLORS.AOI_BORDER,
                'line-width': 2,
                'line-opacity': 0.9,
                'line-dasharray': ANIM.AOI_DASH
            }
        });
    }

    // ============================================================================
    // SHOW AOI1 - MAIN CHAPTER (Main Scroll)
    // ============================================================================

    async function showAOI1() {
        console.log('  -> showAOI1 (Main Scroll)');
        clearAll();

        await loadData();
        injectStyles();

        // Add AOI1 polygon
        const aoi1Feat = geojsonData?.features?.find(f => f.id === 'aoi-1');
        if (aoi1Feat) {
            addAOILayer(SRC_AOI1, LYR_AOI1, aoi1Feat.geometry.coordinates);
        }

        // Create SVG markers with pulsing rings at exact positions
        AOI1.DETECTIONS.forEach(det => {
            const marker = createSVGMarker(det.lng, det.lat);
            aoi1Markers.push(marker);
        });

        // Create image popup with RED GLOW
        const imgsHtml = AOI1.IMAGES.map(src =>
            `<img src="${src}" onerror="this.style.background='linear-gradient(135deg, #0a1628 0%, #1a2844 100%)'">`
        ).join('');

        mainPopup = new mapboxgl.Popup({
            closeButton: false,
            closeOnClick: false,
            className: 'ch2-pop',
            offset: [AOI1.IMG_OFFSET_X, AOI1.IMG_OFFSET_Y]
        })
            .setLngLat(AOI1.CENTER)
            .setHTML(`<div class="ch2-main-gal">${imgsHtml}</div>`)
            .addTo(map);

        console.log('  AOI1 displayed with SVG markers');
    }

    // ============================================================================
    // SHOW COURSE - SCROLL 2 (Deep Dive)
    // Sequence: 1) Line animation -> 2) Plot markers -> 3) Show gallery
    // ============================================================================

    async function showCourse() {
        console.log('  -> showCourse (Scroll 2)');
        clearAll();

        await loadData();
        injectStyles();

        if (!courseCoords || !courseCoords.length) {
            console.error('  No course coords');
            return;
        }

        // Add AOI2 polygon (expanded to include all markers)
        const aoi2Feat = geojsonData?.features?.find(f => f.id === 'aoi-2');
        if (aoi2Feat) {
            addAOILayer(SRC_AOI2, LYR_AOI2, aoi2Feat.geometry.coordinates);
        }

        // Add course source for animation
        map.addSource(SRC_COURSE, {
            type: 'geojson',
            data: {
                type: 'Feature',
                geometry: { type: 'LineString', coordinates: [courseCoords[0]] }
            }
        });

        // Glow layer - pastel red
        map.addLayer({
            id: LYR_COURSE_GLOW,
            type: 'line',
            source: SRC_COURSE,
            paint: {
                'line-color': COLORS.COURSE_GLOW,
                'line-width': 10,
                'line-opacity': 0.3,
                'line-blur': 5
            }
        });

        // Main dotted line - pastel red
        map.addLayer({
            id: LYR_COURSE,
            type: 'line',
            source: SRC_COURSE,
            paint: {
                'line-color': COLORS.COURSE_LINE,
                'line-width': 3,
                'line-opacity': 0.9,
                'line-dasharray': ANIM.COURSE_DASH
            }
        });

        // Start line animation
        progress = 0;
        running = true;
        startT = performance.now();
        animateCourse();

        console.log('  Course animation started');
    }

    // ============================================================================
    // COURSE ANIMATION - then trigger markers and gallery
    // ============================================================================

    function animateCourse() {
        if (!running || !courseCoords) return;

        const elapsed = performance.now() - startT;
        const pct = Math.min(elapsed / ANIM.COURSE_DURATION, 1);
        const idx = Math.floor(pct * (total - 1));

        if (idx > progress) {
            progress = idx;

            const src = map.getSource(SRC_COURSE);
            if (src) {
                src.setData({
                    type: 'Feature',
                    geometry: { type: 'LineString', coordinates: courseCoords.slice(0, progress + 1) }
                });
            }
        }

        if (pct < 1) {
            animId = requestAnimationFrame(animateCourse);
        } else {
            // Line animation complete - show full line
            const src = map.getSource(SRC_COURSE);
            if (src) {
                src.setData({
                    type: 'Feature',
                    geometry: { type: 'LineString', coordinates: courseCoords }
                });
            }
            running = false;
            console.log('  Course line complete');

            // After delay, show markers and gallery
            setTimeout(() => {
                showMarkersAndGallery();
            }, ANIM.MARKER_DELAY);
        }
    }

    // ============================================================================
    // SHOW MARKERS AND GALLERY (after line animation)
    // ============================================================================

    function showMarkersAndGallery() {
        console.log('  -> Showing markers and gallery');

        // Create 4 SVG markers with pulsing rings at exact positions
        // First marker (top) gets white glow, rest get default orange glow
        AOI2.DETECTIONS.forEach((det, index) => {
            const isTopMarker = index === 0;  // First marker is the top one
            const marker = createSVGMarker(det.lng, det.lat, isTopMarker);
            aoi2Markers.push(marker);
        });

        // Create gallery popup
        // Wide image on top (WHITE glow, no background), 3 smaller below (RED glow)
        const wideImg = `<img class="ch2-hgal-wide" src="${AOI2.WIDE_IMG}">`;
        const rowImgs = AOI2.ROW_IMAGES.map(src =>
            `<img src="${src}" onerror="this.style.background='linear-gradient(135deg, #0a1628 0%, #1a2844 100%)'">`
        ).join('');

        hscrollPopup = new mapboxgl.Popup({
            closeButton: false,
            closeOnClick: false,
            className: 'ch2-pop',
            offset: [AOI2.GALLERY_OFFSET_X, AOI2.GALLERY_OFFSET_Y]
        })
            .setLngLat(AOI2.CENTER)
            .setHTML(`<div class="ch2-hgal">${wideImg}<div class="ch2-hgal-row">${rowImgs}</div></div>`)
            .addTo(map);

        console.log('  Markers and gallery displayed');
    }

    // ============================================================================
    // CLEANUP
    // ============================================================================

    function cleanup() {
        console.log('  Ch2 cleanup');
        clearAll();
    }

    // ============================================================================
    // INIT
    // ============================================================================

    injectStyles();

    // ============================================================================
    // RETURN CONTROLLER
    // ============================================================================

    return {
        stop: cleanup,
        showAOI1,
        showMain: showAOI1,
        showCourse,
        pause: stopAnim,
        resume: () => {
            if (courseCoords && !running && progress < total - 1) {
                running = true;
                startT = performance.now() - (progress / total) * ANIM.COURSE_DURATION;
                animateCourse();
            }
        },
        getProgress: () => total ? progress / total : 0,
        isComplete: () => progress >= total - 1
    };
}

window.animateChapter2 = animateChapter2;
