/* ============================================
   THEIA YEAR IN REVIEW 2025 - MAP.JS
   Main Map Controller & Scrollytelling Engine
   
   STRUCTURE:
   1. Global State Management
   2. Configuration Objects
   3. Map Initialization
   4. Cleanup Functions (Critical!)
   5. Layer Management
   6. Marker Management
   7. Chapter Handlers
   8. Scroll Controllers
   9. Event Listeners
   10. Initialization
   ============================================ */

   'use strict';

   /* ============================================
      1. GLOBAL STATE MANAGEMENT
      Purpose: centralized-state-tracking
      ============================================ */
   const STATE = {
       // Map instances
       map: null,
       miniMap: null,
       miniMarker: null,
       introMap: null,

       // Current position
       currentChapter: null,
       previousChapter: null,

       // Transition control
       isTransitioning: false,
       pendingChapter: null,        // Latest chapter to transition to (replaces queue)
       debounceTimeout: null,       // Debounce timer for fast scrolling
       flyToCallbackId: null,       // Track flyTo callback to cancel if needed

       // Animation tracking
       activeAnimations: [],
       activeTimeouts: [],
       activeIntervals: [],

       // Markers tracking (also accessible as activeMarkers/activePopups for cleanup)
       markers: {
           main: [],
           mini: [],
           detection: [],
           vessel: []
       },
       activeMarkers: [],           // Flat list for easy cleanup
       activePopups: [],            // Flat list for easy cleanup

       // Popups tracking
       popups: [],

       // Layers tracking
       activeLayers: [],
       activeSources: [],

       // Scroll type (vertical/horizontal)
       scrollType: 'vertical',
       horizontalProgress: 0,

       // Horizontal scroll mode
       isHorizontalMode: false,
       currentHorizontalChapter: null,

       // Data cache
       dataCache: {},

       // Cleanup flags
       cleanupInProgress: false
   };
   
   
   /* ============================================
      2. CONFIGURATION OBJECTS
      Purpose: chapter-definitions-data
      ============================================ */
   
   // Mapbox access token
   const MAPBOX_TOKEN = 'pk.eyJ1Ijoidml2ZWtwYXRpbDE3IiwiYSI6ImNtOTBhc2E1ZTA1cTEyanBxaWJ0M2NkOTcifQ.hkIZBo-Qa-U651UubO87fw';
   
   // Map style
   const MAP_STYLE = 'mapbox://styles/vivekpatil17/cmk2wc0ze007701s58d7q9kgl';
   
   // Initial map view
   const INITIAL_VIEW = {
       center: [0, 20],
       zoom: 1.5,
       pitch: 0,
       bearing: 0
   };
   
   // Chapter configurations - DUMMY COORDS (replace with actual)
   const CHAPTERS = {
       // === INTRO ===
       intro: {
           id: 'intro',
           month: null,
           title: 'Global Maritime Intelligence Coverage',
           dateRange: { start: 'JAN 2025', end: 'DEC 2025' },
           camera: {
               center: [0, 20],
               zoom: 1.8,
               pitch: 0,
               bearing: 0,
               duration: 2000
           },
           scrollType: 'vertical',
           layers: [],
           legend: [],
           vessels: [],
           dataFile: null,
           animateFile: 'animatechapter-intro'
       },
       
       // === JANUARY: TASCA ===
       january: {
           id: 'january',
           month: '01',
           title: 'TASCA',
           subtitle: 'Sanctions Evasion: STS Transfer & Deck Repainting',
           region: 'Malacca Strait',
           dateRange: { start: 'NOV 14, 2024', end: 'FEB 10, 2025' },
           camera: {
               center: [101.917, 2.3433],  // STS location
               zoom: 9.4,
               pitch: 19,
               bearing: 0,
               duration: 2500
           },
           scrollType: 'vertical',
           layers: [],
           legend: [
               { type: 'svg', icon: 'lightstsdectection.svg', label: 'Light STS Detection' }
           ],
           vesselInfo: {
               vessel1: {
                   name: 'TASCA',
                   imo: '9313149',
                   cargo: 'CRUDE OIL',
                   operation: 'STS TRANSFER'
               }
           },
           dataFile: 'data/chapter1-tasca.geojson',
           animateFile: 'animatechapter1',
           hasHorizontal: false,  // Disabled - using vertical sub-chapters (january-h1, january-h2) instead
           horizontalChapter: null
       },

       // === JANUARY H1: Shadow Fleet Operations ===
       'january-h1': {
           id: 'january-h1',
           month: '01',
           title: 'Shadow Fleet Operations',
           subtitle: 'STS Transfer West of Malaysia',
           region: 'Malacca Strait',
           dateRange: { start: 'NOV 14, 2024', end: 'NOV 15, 2024' },
           camera: {
               center: [103.298, 1.931],
               zoom: 7.52,
               pitch: 0,
               bearing: -29.6,
               duration: 1800
           },
           scrollType: 'vertical',
           isSubChapter: true,
           parentChapter: 'january',
           subChapterAction: 'showPath',
           layers: [],
           legend: [
               { type: 'line', color: '#00ff88', label: 'TASCA AIS Track' },
               { type: 'svg', icon: 'lightstsdectection.svg', label: 'Light STS Detection' }
           ],
           vesselInfo: {
               vessel1: {
                   name: 'TASCA',
                   imo: '9313149',
                   cargo: 'CRUDE OIL',
                   operation: 'STS TRANSFER'
               },
               vessel2: {
                   name: 'VERONICA III',
                   imo: 'N/A',
                   cargo: 'CRUDE OIL',
                   operation: 'STS TRANSFER'
               }
           },
           dataFile: 'data/chapter1-tasca.geojson',
           animateFile: 'animatechapter1'
       },

       // === JANUARY H2: Deck Repainting Detection ===
       'january-h2': {
           id: 'january-h2',
           month: '01',
           title: 'Deck Repainting Evasion',
           subtitle: 'Post-STS Identity Modification',
           region: 'South China Sea',
           dateRange: { start: 'DEC 01, 2024', end: 'FEB 10, 2025' },
           camera: {
               center: [104.7135, 2.0003],
               zoom: 9.2,
               pitch: 0,
               bearing: 0,
               duration: 1800
           },
           scrollType: 'vertical',
           isSubChapter: true,
           parentChapter: 'january',
           subChapterAction: 'showGalleryKeepPath',  // Shows gallery + keeps path from Part 1
           layers: [],
           legend: [
               { type: 'line', color: '#00ff88', label: 'TASCA AIS Track' },
               { type: 'svg', icon: 'darkdetection.svg', label: 'Dark Detection' }
           ],
           vesselInfo: {
               vessel1: {
                   name: 'TASCA',
                   imo: '9313149',
                   cargo: 'CRUDE OIL',
                   operation: 'DECK REPAINTING'
               }
           },
           dataFile: 'data/chapter1-tasca.geojson',
           animateFile: 'animatechapter1'
       },

       // === FEBRUARY: CHINESE JACK-UP BARGES ===
       february: {
           id: 'february',
           month: '02',
           title: 'Chinese Jack-Up Barges',
           subtitle: 'Guangzhou Shipyard to Nansan Island',
           region: 'South China Sea',
           dateRange: { start: 'FEB 25, 2025', end: 'MAR 13, 2025' },
           camera: {
               center: [113.645, 22.705],  // Guangzhou/Shenzhen area - AOI 1
               zoom: 9,
               pitch: 45,
               bearing: 20,
               duration: 2500
           },
           scrollType: 'vertical',
           layers: [],
           legend: [
               { type: 'svg', icon: 'unattributed.svg', label: 'Unattributed Detection' },
               { type: 'area', color: '#ffaa00', label: 'Area of Interest' }
           ],
           vesselInfo: {
               vessel1: {
                   name: 'JACK-UP BARGES',
                   imo: 'UNATTRIBUTED',
                   cargo: 'CONSTRUCTION',
                   operation: 'DARK TRANSIT'
               }
           },
           dataFile: 'data/chapter2-barges.geojson',
           animateFile: 'animatechapter2',
           hasHorizontal: false,  // Disabled - using vertical sub-chapter (february-h1) instead
           horizontalChapter: null
       },

       // === FEBRUARY H1: Detection & Artificial Dock ===
       'february-h1': {
           id: 'february-h1',
           month: '02',
           title: 'Detection & Artificial Dock',
           subtitle: 'Nansan Island Beach Operations',
           region: 'Nansan Island, China',
           dateRange: { start: 'FEB 27, 2025', end: 'MAR 13, 2025' },
           camera: {
               center: [110.60, 21.13],  // Nansan Island area - centered on markers
               zoom: 10,
               pitch: 25,
               bearing: -5,
               duration: 2000
           },
           scrollType: 'vertical',
           isSubChapter: true,
           parentChapter: 'february',
           sameFamily: false,  // Changed to false - let it create fresh controller
           subChapterAction: 'showCourse',  // Triggers showCourse() in animatechapter2
           layers: [],
           legend: [
               { type: 'svg', icon: 'unattributed.svg', label: 'Unattributed Detection' },
               { type: 'line', color: '#E8A0A0', label: 'Assessed Course' },
               { type: 'area', color: '#ffaa00', label: 'Area of Interest' }
           ],
           vesselInfo: {
               vessel1: {
                   name: 'JACK-UP BARGES',
                   imo: 'UNATTRIBUTED',
                   cargo: 'BAILEY BRIDGES',
                   operation: 'DOCK CREATION'
               }
           },
           dataFile: 'data/chapter2-barges.geojson',
           animateFile: 'animatechapter2'
       },

       // === FEBRUARY DETAIL: Horizontal Sub-Chapter (DEPRECATED) ===
       'february-detail': {
           id: 'february-detail',
           month: '02',
           title: 'Barges Transit Tracking',
           subtitle: 'Assessed Course to Nansan Island',
           region: 'Zhanjiang, China',
           dateRange: { start: 'FEB 27, 2025', end: 'MAR 13, 2025' },
           camera: null,
           scrollType: 'horizontal',
           isSubChapter: true,
           parentChapter: 'february',
           horizontalConfig: {
               totalSlides: 1,
               slideData: [
                   {
                       id: 'assessed-course',
                       camera: { center: [111.5, 21.8], zoom: 8.0, pitch: 40, bearing: 15 },
                       action: 'showCourse'
                   }
               ]
           },
           layers: [],
           legend: [
               { type: 'dot', color: '#ff4466', label: 'Barge Detection' },
               { type: 'area', color: '#ffaa00', label: 'Area of Interest' },
               { type: 'line', color: '#ff6b9d', label: 'Assessed Course' }
           ],
           vesselInfo: {
               vessel1: {
                   name: 'JACK-UP BARGES',
                   imo: 'UNATTRIBUTED',
                   cargo: 'CONSTRUCTION',
                   operation: 'ARTIFICIAL DOCK'
               }
           },
           dataFile: null,
           animateFile: null
       },
       
       // === MARCH: OCEANA ROSE ===
       march: {
           id: 'march',
           month: '03',
           title: 'OCEANA ROSE',
           subtitle: 'AIS Spoofing to Load Cargo in Iran',
           region: 'Kuwait to Fujairah',
           dateRange: { start: 'MAR 15, 2025', end: 'APR 22, 2025' },
           camera: {
               center: [53.762, 27.722],  // Persian Gulf focus: Kuwait to Iran coast
               zoom: 5.21,
               pitch: 0,
               bearing: 3,
               duration: 2500
           },
           scrollType: 'vertical',
           layers: [],
           legend: [
               { type: 'svg', icon: 'lightdetection.svg', label: 'Light Detection' },
               { type: 'svg', icon: 'darkdetection.svg', label: 'Dark Detection' },
               { type: 'svg', icon: 'spoofing.svg', label: 'AIS Spoofing' }
           ],
           vesselInfo: {
               vessel1: {
                   name: 'OCEANA ROSE',
                   imo: '9293966',
                   cargo: 'AGGREGATE',
                   operation: 'AIS SPOOFING'
               }
           },
           dataFile: 'data/chapter3-oceana-rose.geojson',
           animateFile: 'animatechapter3',
           hasHorizontal: false,  // Disabled - using vertical sub-chapter (march-h1) instead
           horizontalChapter: null
       },

       // === MARCH H1: Transit to Vietnam ===
       'march-h1': {
           id: 'march-h1',
           month: '03',
           title: 'Transit to Vietnam',
           subtitle: 'Fujairah → Ha Long Bay',
           region: 'Indian Ocean to Vietnam',
           dateRange: { start: 'APR 22, 2025', end: 'MAY 10, 2025' },
           camera: {
               center: [87.03, 18.19],  // Wide view showing full transit
               zoom: 3.62,
               pitch: 0,
               bearing: 1,
               duration: 2000
           },
           scrollType: 'vertical',
           isSubChapter: true,
           parentChapter: 'march',
           sameFamily: false,
           subChapterAction: 'showH1',  // Triggers showH1() in animatechapter3
           layers: [],
           legend: [
               { type: 'line', color: '#00ff88', label: 'Vessel Track' },
               { type: 'svg', icon: 'lightdetection.svg', label: 'Light Detection' }
           ],
           vesselInfo: {
               vessel1: {
                   name: 'OCEANA ROSE',
                   imo: '9293966',
                   cargo: 'AGGREGATE',
                   operation: 'BARGE UNLOAD'
               }
           },
           dataFile: 'data/chapter3-oceana-rose.geojson',
           animateFile: 'animatechapter3'
       },
       
       // === APRIL: KIBA ===
       april: {
           id: 'april',
           month: '04',
           title: 'KIBA',
           subtitle: 'AIS Spoofing for Iran Cargo',
           region: 'Strait of Hormuz',
           dateRange: { start: 'APR 30, 2025', end: 'MAY 20, 2025' },
           camera: {
               center: [54.5, 26.5],    // Strait of Hormuz focus
               zoom: 5,
               pitch: 0,
               bearing: 20,
               duration: 2000
           },
           scrollType: 'vertical',
           layers: [],
           legend: [
               { type: 'line', color: '#00ff88', label: 'AIS Track' },
               { type: 'svg', icon: 'spoofing.svg', label: 'AIS Spoof Location' },
               { type: 'svg', icon: 'darkdetection.svg', label: 'Dark Detection' }
           ],
           vesselInfo: {
               vessel1: {
                   name: 'KIBA',
                   imo: '9315407',
                   cargo: 'BULK',
                   operation: 'AIS SPOOFING'
               }
           },
           dataFile: 'data/chapter4-kiba.geojson',
           animateFile: 'animatechapter4',
           hasHorizontal: false,
           horizontalChapter: null
       },

       // === APRIL H1: KIBA Transit to Mozambique ===
       'april-h1': {
           id: 'april-h1',
           month: '04',
           title: 'Transit to Mozambique',
           subtitle: 'Gulf of Oman → Beira Port',
           region: 'Arabian Sea to East Africa',
           dateRange: { start: 'MAY 21, 2025', end: 'JUL 07, 2025' },
           camera: {
               center: [30.73, -0.39],
               zoom: 3.14,
               pitch: 4,
               bearing: -34.4,
               duration: 2000
           },
           scrollType: 'vertical',
           isSubChapter: true,
           parentChapter: 'april',
           sameFamily: false,
           subChapterAction: 'showH1',  // Triggers showH1() in animatechapter4
           layers: [],
           legend: [
               { type: 'line', color: '#00ff88', label: 'Vessel Track' },
               { type: 'svg', icon: 'lightdetection.svg', label: 'Light Detection' }
           ],
           vesselInfo: {
               vessel1: {
                   name: 'KIBA',
                   imo: '9315407',
                   cargo: 'BULK',
                   operation: 'TRANSIT'
               }
           },
           dataFile: 'data/chapter4-kiba.geojson',
           animateFile: 'animatechapter4'
       },
       
       // === MAY: FALCON ===
       may: {
           id: 'may',
           month: '05',
           title: 'FALCON',
           subtitle: 'Russian LPG Spoofing Operation',
           region: 'Baltic Sea / Gulf of Finland',
           dateRange: { start: 'MAY 24, 2025', end: 'JUN 03, 2025' },
           hideChapterInfo: true,  // Hide the chapter info box on top-left
           camera: {
               center: [14.48, 58.96],  // Baltic Sea region - centered view
               zoom: 4.4,
               pitch: 0,
               bearing: 0,
               duration: 2500
           },
           scrollType: 'vertical',
           layers: [],
           legend: [
               { type: 'line', color: '#e855c5', label: 'FALCON AIS Track' },
               { type: 'svg', icon: 'lightdetection.svg', label: 'Light Detection' },
               { type: 'svg', icon: 'darkdetection.svg', label: 'Dark Detection' },
               { type: 'svg', icon: 'unattributed.svg', label: 'Unattributed Detection' },
               { type: 'svg', icon: 'spoofing.svg', label: 'Spoofing Zone' }
           ],
           vesselInfo: {
               vessel1: {
                   name: 'FALCON',
                   imo: '9014432',
                   cargo: 'LPG',
                   operation: 'AIS SPOOFING'
               }
           },
           dataFile: 'data/chapter5-falcon.geojson',
           animateFile: 'animatechapter5'
       },
       
       // === JUNE: ETERNITY C ===
       june: {
           id: 'june',
           month: '06',
           title: 'ETERNITY C',
           subtitle: 'Houthi Targeting in Red Sea',
           region: 'Red Sea',
           dateRange: { start: 'JUN 22, 2025', end: 'JUL 09, 2025' },
           hideChapterInfo: true,  // Hide the chapter info box on top-left
           camera: {
               center: [38, 22],  // Red Sea - centered on track
               zoom: 4.5,
               pitch: 35,
               bearing: 15,
               duration: 2500
           },
           scrollType: 'vertical',
           layers: [],
           legend: [
               { type: 'line', color: '#e855c5', label: 'ETERNITY C AIS Track' },
               { type: 'line', color: '#e855c5', label: 'ETERNITY C Assessed Track', style: 'dotted' },
               { type: 'svg', icon: 'lightdetection.svg', label: 'Light Detection' },
               { type: 'svg', icon: 'darkdetection.svg', label: 'Dark Detection' }
           ],
           vesselInfo: {
               vessel1: {
                   name: 'ETERNITY C',
                   imo: '9588249',
                   cargo: 'BULK',
                   operation: 'HOUTHI TARGET'
               }
           },
           dataFile: 'data/chapter6-eternity.geojson',
           animateFile: 'animatechapter6'
       },
       
       // === JULY: MATROS SHEVCHENKO ===
       july: {
           id: 'july',
           month: '07',
           title: 'MATROS SHEVCHENKO',
           subtitle: 'Crimea to Egypt Dark Transit',
           region: 'Black Sea to Mediterranean',
           dateRange: { start: 'JUL 20, 2025', end: 'SEP 17, 2025' },
           hideChapterInfo: true,  // Hide the chapter info box on top-left
           camera: {
               center: [29.71, 39.73],  // Centered view: Black Sea to Egypt
               zoom: 4,
               pitch: 0,
               bearing: 0,
               duration: 2500
           },
           scrollType: 'vertical',
           layers: [],
           legend: [
               { type: 'line', color: '#00ff88', label: 'MATROS SHEVCHENKO AIS Track' },
               { type: 'line', color: '#00ff88', label: 'MATROS SHEVCHENKO Assessed Course', style: 'dotted' },
               { type: 'svg', icon: 'lightdetection.svg', label: 'Light Detection' },
               { type: 'svg', icon: 'darkdetection.svg', label: 'Dark Detection' },
               { type: 'svg', icon: 'humintdetection.svg', label: 'HUMINT Detection' }
           ],
           vesselInfo: {
               vessel1: {
                   name: 'MATROS SHEVCHENKO',
                   imo: '9574195',
                   cargo: 'GRAIN',
                   operation: 'DARK TRANSIT'
               }
           },
           dataFile: 'data/chapter7-matros.geojson',
           animateFile: 'animatechapter7'
       },
       
       // === AUGUST: ZHU HAI YUN ===
       august: {
           id: 'august',
           month: '08',
           title: 'ZHU HAI YUN',
           subtitle: 'Autonomous Drone Mothership Transit',
           region: 'South China Sea / Spratly Islands',
           dateRange: { start: 'JUL 29, 2025', end: 'AUG 16, 2025' },
           camera: {
               center: [114.5, 9.8],  // Spratly Islands area
               zoom: 6.5,
               pitch: 30,
               bearing: 0,
               duration: 2500
           },
           scrollType: 'vertical',
           layers: [],
           legend: [
               { type: 'line', color: '#00ff88', label: 'ZHU HAI YUN AIS Track' },
               { type: 'svg', icon: 'lightdetection.svg', label: 'Theia Detection' }
           ],
           vesselInfo: {
               vessel1: {
                   name: 'ZHU HAI YUN',
                   imo: '9947055',
                   cargo: 'AUTONOMOUS DRONES',
                   operation: 'REEF SURVEY'
               }
           },
           dataFile: 'data/chapter8-zhuhaiyun.geojson',
           animateFile: 'animatechapter8'
       },
       
       // === SEPTEMBER: ARCTIC VOSTOK ===
       september: {
           id: 'september',
           month: '09',
           title: 'ARCTIC VOSTOK',
           subtitle: 'Sanctioned Russian LNG to China',
           region: 'Koryak FSU, Russia',
           dateRange: { start: 'SEP 01, 2025', end: 'OCT 02, 2025' },
           hideChapterInfo: true,
           camera: {
               center: [160.44, 53.58],  // Koryak FSU location
               zoom: 4.69,
               pitch: 35,
               bearing: 15,
               duration: 2500
           },
           scrollType: 'vertical',
           layers: [],
           legend: [
               { type: 'line', color: '#00ff88', label: 'ARCTIC VOSTOK AIS Track' },
               { type: 'svg', icon: 'lightdetection.svg', label: 'Light Detection' },
               { type: 'svg', icon: 'bunkering.svg', label: 'Bunkering Detection' }
           ],
           vesselInfo: {
               vessel1: {
                   name: 'ARCTIC VOSTOK',
                   imo: '9216298',
                   cargo: 'LNG',
                   operation: 'SANCTIONED TRANSIT'
               }
           },
           dataFile: 'data/chapter9-arcticvostok.geojson',
           animateFile: 'animatechapter9',
           hasHorizontal: false,
           horizontalChapter: null
       },

       // === SEPTEMBER H1: Erratic Transit Pattern ===
       'september-h1': {
           id: 'september-h1',
           month: '09',
           title: 'Erratic Transit Pattern',
           subtitle: 'Gulf of Tonkin Holding',
           region: 'South China Sea → Beihai',
           dateRange: { start: 'SEP 16, 2025', end: 'SEP 30, 2025' },
           camera: {
               center: [110.5, 17.905],  // Gulf of Tonkin area
               zoom: 5.98,
               pitch: 0,
               bearing: 101.6,
               duration: 2000
           },
           scrollType: 'vertical',
           isSubChapter: true,
           parentChapter: 'september',
           subChapterAction: 'showH1',
           layers: [],
           legend: [
               { type: 'line', color: '#00ff88', label: 'AIS Track' },
               { type: 'svg', icon: 'lightdetection.svg', label: 'Light Detection' }
           ],
           vesselInfo: {
               vessel1: {
                   name: 'ARCTIC VOSTOK',
                   imo: '9216298',
                   cargo: 'LNG',
                   operation: 'BEIHAI DELIVERY'
               }
           },
           dataFile: null,
           animateFile: null
       },
       
       // === OCTOBER: LNG PHECDA ===
       october: {
           id: 'october',
           month: '10',
           title: 'LNG PHECDA',
           subtitle: 'Critical Infrastructure Loitering',
           region: 'Irish Sea / Bay of Biscay',
           dateRange: { start: 'AUG 29, 2025', end: 'OCT 02, 2025' },
           camera: {
               center: [-8, 50],  // Irish Sea / Bay of Biscay
               zoom: 5,
               pitch: 35,
               bearing: 15,
               duration: 2500
           },
           scrollType: 'vertical',
           layers: ['october-ais-track', 'october-loiter-zones'],
           legend: [
               { type: 'line', color: '#eff379', label: 'AIS Track' },
               { type: 'area', color: 'rgba(255, 215, 0, 0.3)', label: 'Loiter Zone' }
           ],
           vessels: [
               { name: 'LNG PHECDA', color: '#eff379', status: 'Loitering' }
           ],
           dataFile: 'data/chapter10-october.geojson',
           animateFile: 'animatechapter10'
       },
       
       // === NOVEMBER: DUNE & STELLAR ORACLE ===
       november: {
           id: 'november',
           month: '11',
           title: 'DUNE & STELLAR ORACLE',
           subtitle: 'Iranian Oil Export via Identity Spoofing',
           region: 'Iran to China',
           dateRange: { start: 'JUL 2025', end: 'NOV 2025' },
           hideChapterInfo: true,
           camera: {
               center: [75.81, 22.04],  // Jask, Iran
               zoom: 3.44,
               pitch: 0,
               bearing: 0,
               duration: 2500
           },
           scrollType: 'vertical',
           layers: [],
           legend: [
               { type: 'line', color: '#00ff88', label: 'DUNE Assessed Path', style: 'dotted' },
               { type: 'svg', icon: 'darkdetection.svg', label: 'Dark Detection' }
           ],
           vesselInfo: {
               vessel1: {
                   name: 'DUNE',
                   imo: '9236804',
                   cargo: 'CRUDE OIL',
                   operation: 'DARK LOADING'
               }
           },
           dataFile: 'data/chapter11-dune-assessed.geojson',
           animateFile: 'animatechapter11',
           hasHorizontal: false,
           horizontalChapter: null
       },

       // === NOVEMBER H1: STS Transfer ===
       'november-h1': {
           id: 'november-h1',
           month: '11',
           title: 'STS Transfer Operation',
           subtitle: 'DUNE meets STELLAR ORACLE',
           region: 'South China Sea',
           dateRange: { start: 'AUG 2025', end: 'SEP 2025' },
           camera: {
               center: [111.95, 4.25],  // STS location
               zoom: 4.55,
               pitch: 0,
               bearing: 0,
               duration: 2000
           },
           scrollType: 'vertical',
           isSubChapter: true,
           parentChapter: 'november',
           subChapterAction: 'showH1',
           layers: [],
           legend: [
               { type: 'line', color: '#00ff88', label: 'DUNE AIS Track' },
               { type: 'line', color: '#00ff88', label: 'DUNE Assessed Path', style: 'dotted' },
               { type: 'line', color: '#e855c5', label: 'STELLAR ORACLE (KSECOND) Track' },
               { type: 'svg', icon: 'lightdetection.svg', label: 'Light Detection' },
               { type: 'svg', icon: 'bunkering.svg', label: 'STS Detection' }
           ],
           vesselInfo: {
               vessel1: {
                   name: 'DUNE',
                   imo: '9236804',
                   cargo: 'CRUDE OIL',
                   operation: 'STS DISCHARGE'
               },
               vessel2: {
                   name: 'STELLAR ORACLE',
                   imo: '9194127',
                   cargo: 'CRUDE OIL',
                   operation: 'AS KSECOND'
               }
           },
           dataFile: 'data/chapter11-dune.geojson',
           animateFile: 'animatechapter11'
       },

       // === NOVEMBER H2: Identity Spoofing ===
       'november-h2': {
           id: 'november-h2',
           month: '11',
           title: 'Identity Spoofing',
           subtitle: 'STELLAR ORACLE becomes SINCON',
           region: 'Taiwan to Yellow Sea',
           dateRange: { start: 'OCT 2025', end: 'NOV 2025' },
           camera: {
               center: [122.116583, 30],  // Near Taiwan / Yellow Sea
               zoom: 4.5,
               pitch: 0,
               bearing: 0,
               duration: 2000
           },
           scrollType: 'vertical',
           isSubChapter: true,
           parentChapter: 'november',
           subChapterAction: 'showH2',
           layers: [],
           legend: [
               { type: 'line', color: '#00ff88', label: 'DUNE AIS Track' },
               { type: 'line', color: '#00ff88', label: 'DUNE Assessed Path', style: 'dotted' },
               { type: 'line', color: '#e855c5', label: 'STELLAR ORACLE (KSECOND) Track' },
               { type: 'line', color: '#e855c5', label: 'STELLAR ORACLE (SINCON) Track' },
               { type: 'svg', icon: 'lightdetection.svg', label: 'Light Detection' },
               { type: 'svg', icon: 'transmissionchange.svg', label: 'Transmission Change' }
           ],
           vesselInfo: {
               vessel1: {
                   name: 'STELLAR ORACLE',
                   imo: '9194127',
                   cargo: 'CRUDE OIL',
                   operation: 'AS SINCON'
               }
           },
           dataFile: 'data/chapter11-sincon.geojson',
           animateFile: 'animatechapter11'
       },
       
       // === DECEMBER: SKIPPER ===
       december: {
           id: 'december',
           month: '12',
           title: 'SKIPPER',
           subtitle: 'Venezuelan Oil Seizure',
           region: 'Venezuela / Caribbean',
           dateRange: { start: 'NOV 14, 2025', end: 'DEC 11, 2025' },
           hideChapterInfo: true,
           camera: {
               center: [-59.989, 10.562],  // Venezuela / Caribbean
               zoom: 5.35,
               pitch: 2,
               bearing: 14.4,
               duration: 2500
           },
           scrollType: 'vertical',
           layers: [],
           legend: [
               { type: 'line', color: '#00ff88', label: 'SKIPPER AIS Track' },
               { type: 'line', color: '#00ff88', label: 'SKIPPER Assessed Course', style: 'dotted' },
               { type: 'svg', icon: 'darkdetection.svg', label: 'Dark Detection' },
               { type: 'svg', icon: 'lightdarkstsdetection.svg', label: 'Light-Dark STS Detection' },
               { type: 'svg', icon: 'spoofing.svg', label: 'AIS Spoofing' }
           ],
           vesselInfo: {
               vessel1: {
                   name: 'SKIPPER',
                   imo: '9220772',
                   cargo: 'CRUDE OIL',
                   operation: 'US SEIZURE'
               }
           },
           dataFile: 'data/chapter12-skipper.geojson',
           animateFile: 'animatechapter12'
       }
   };

   // Chapter order for navigation (includes sub-chapters)
   const CHAPTER_ORDER = [
       'intro',
       'january',
       'january-h1',
       'january-h2',
       'february',
       'february-h1',
       'march',
       'march-h1',
       'april',
       'april-h1',
       'may',
       'june',
       'july',
       'august',
       'september',
       'october',
       'november',
       'november-h1',
       'november-h2',
       'december'
   ];
   
   
   /* ============================================
      3. MAP INITIALIZATION
      Purpose: setup-map-instances
      ============================================ */
   
   /**
    * Initialize main map
    * Purpose: create-main-mapbox
    */
   function initMainMap() {
       mapboxgl.accessToken = MAPBOX_TOKEN;
       
       STATE.map = new mapboxgl.Map({
           container: 'map',
           style: MAP_STYLE,
           center: INITIAL_VIEW.center,
           zoom: INITIAL_VIEW.zoom,
           pitch: INITIAL_VIEW.pitch,
           bearing: INITIAL_VIEW.bearing,
           interactive: false,  // Disable user interaction
           attributionControl: false,
           logoPosition: 'bottom-left',
           dragPan: false,
           dragRotate: false,
           scrollZoom: false,
           touchZoomRotate: false,
           doubleClickZoom: false,
           keyboard: false
       });
       
       STATE.map.on('load', () => {
           console.log('[MAP] Main map loaded');
           onMainMapReady();
       });
       
       STATE.map.on('error', (e) => {
           console.error('[MAP] Map error:', e);
       });
   }
   
   /**
    * Initialize mini map
    * Purpose: create-overview-minimap
    * Uses light style for better contrast
    */
   function initMiniMap() {
       const container = document.getElementById('mini-map');
       if (!container) {
           console.warn('[MAP] Mini map container not found');
           return;
       }
       
       // Use light map style for better contrast
       STATE.miniMap = new mapboxgl.Map({
           container: 'mini-map',
           style: 'mapbox://styles/mapbox/light-v11',
           center: [0, 20],
           zoom: 1.5,
           interactive: false,
           attributionControl: false,
           preserveDrawingBuffer: true
       });
       
       STATE.miniMap.on('load', () => {
           console.log('[MAP] Mini map loaded with light style');
           
           // Create pulsing marker element
           const markerEl = document.createElement('div');
           markerEl.className = 'mini-marker-dot';
           markerEl.style.cssText = `
               width: 14px;
               height: 14px;
               border-radius: 50%;
               background: #00ff88;
               border: 3px solid white;
               box-shadow: 0 0 20px rgba(0, 255, 136, 1), 
                           0 0 12px rgba(0, 255, 136, 0.8),
                           inset 0 0 8px rgba(0, 255, 136, 0.6);
               position: relative;
               z-index: 100;
           `;
           
           // Add pulse ring
           const pulseRing = document.createElement('div');
           pulseRing.style.cssText = `
               position: absolute;
               top: 50%;
               left: 50%;
               transform: translate(-50%, -50%);
               width: 100%;
               height: 100%;
               border-radius: 50%;
               border: 2px solid #00ff88;
               opacity: 0.8;
               animation: miniPulse 2s ease-out infinite;
               pointer-events: none;
           `;
           markerEl.appendChild(pulseRing);
           
           // Add pulse animation if not exists
           if (!document.getElementById('miniPulseAnimation')) {
               const style = document.createElement('style');
               style.id = 'miniPulseAnimation';
               style.textContent = `
                   @keyframes miniPulse {
                       0% {
                           transform: translate(-50%, -50%) scale(1);
                           opacity: 0.9;
                       }
                       100% {
                           transform: translate(-50%, -50%) scale(3);
                           opacity: 0;
                       }
                   }
               `;
               document.head.appendChild(style);
           }
           
           // Create marker and store reference
           STATE.miniMarker = new mapboxgl.Marker(markerEl)
               .setLngLat([0, 20])
               .addTo(STATE.miniMap);
           
           // Initial update
           updateMiniMapMarker(INITIAL_VIEW.center);
       });
   }
   
   /**
    * Initialize intro section map
    * Purpose: create-intro-background
    * NOTE: Removed - intro text now shows on main map during intro chapter
    */
   function initIntroMap() {
       // No longer needed - intro content moved to main map overlay
       console.log('[MAP] Intro map skipped - using main map with overlay');
   }
   
   /**
    * Called when main map is ready
    * Purpose: post-load-setup
    */
   function onMainMapReady() {
       console.log('[MAP] onMainMapReady called');
       console.log('[MAP] STATE.map is:', STATE.map ? 'set' : 'null');
       
       // Initialize scrollytelling
       initScrollama();
       
       // Setup event listeners
       setupEventListeners();
       
       // Preload first chapter data
       preloadChapterData('intro');
       preloadChapterData('january');
       
       console.log('[MAP] Post-load setup complete');
   }
   
   
   /* ============================================
      4. CLEANUP FUNCTIONS (CRITICAL!)
      Purpose: prevent-layer-residue
      ============================================ */
   
   /**
    * Master cleanup function - ALWAYS FULL CLEANUP
    * Purpose: clean-slate-for-every-scroll
    * ENHANCED: More thorough cleanup to prevent memory leaks
    */
   function masterCleanup() {
       if (STATE.cleanupInProgress) return;

       STATE.cleanupInProgress = true;
       console.log('[CLEANUP] Full cleanup starting...');

       const cleanupStats = {
           timeouts: 0,
           intervals: 0,
           animations: 0,
           markers: 0,
           popups: 0,
           layers: 0,
           sources: 0,
           domElements: 0
       };

       try {
           // Cancel any pending flyTo callback (but NOT debounce - that's handled separately)
           if (STATE.flyToCallbackId) {
               clearTimeout(STATE.flyToCallbackId);
               STATE.flyToCallbackId = null;
           }

           // Clear all timeouts
           STATE.activeTimeouts.forEach(id => {
               try {
                   clearTimeout(id);
                   cleanupStats.timeouts++;
               } catch(e) {}
           });
           STATE.activeTimeouts = [];

           // Clear all intervals
           STATE.activeIntervals.forEach(id => {
               try {
                   clearInterval(id);
                   cleanupStats.intervals++;
               } catch(e) {}
           });
           STATE.activeIntervals = [];

           // Stop all animation controllers - try multiple methods
           STATE.activeAnimations.forEach(anim => {
               if (anim) {
                   try {
                       // Try stop first
                       if (typeof anim.stop === 'function') {
                           anim.stop();
                       }
                       // Then cleanup
                       if (typeof anim.cleanup === 'function') {
                           anim.cleanup();
                       }
                       // Then destroy (for GSAP-like)
                       if (typeof anim.kill === 'function') {
                           anim.kill();
                       }
                       // Clear any internal references
                       if (typeof anim.clear === 'function') {
                           anim.clear();
                       }
                       cleanupStats.animations++;
                   } catch(e) {
                       console.warn('[CLEANUP] Animation cleanup error:', e.message);
                   }
               }
           });
           STATE.activeAnimations = [];

           // Kill all GSAP animations if present
           if (typeof gsap !== 'undefined') {
               try {
                   gsap.killTweensOf('*');
               } catch(e) {}
           }

           // Remove all markers - flat list first
           STATE.activeMarkers.forEach(m => {
               try {
                   if (m && typeof m.remove === 'function') {
                       // Get element before removal to clean up listeners
                       const el = m.getElement ? m.getElement() : null;
                       if (el) {
                           // Remove event listeners by cloning
                           const clone = el.cloneNode(true);
                           if (el.parentNode) {
                               el.parentNode.replaceChild(clone, el);
                           }
                       }
                       m.remove();
                       cleanupStats.markers++;
                   }
               } catch(e) {}
           });
           STATE.activeMarkers = [];

           // Clean nested markers structure
           Object.keys(STATE.markers).forEach(key => {
               STATE.markers[key].forEach(m => {
                   try {
                       if (m && typeof m.remove === 'function') {
                           m.remove();
                           cleanupStats.markers++;
                       }
                   } catch(e) {}
               });
               STATE.markers[key] = [];
           });

           // Remove all popups - flat list first
           STATE.activePopups.forEach(p => {
               try {
                   if (p && typeof p.remove === 'function') {
                       p.remove();
                       cleanupStats.popups++;
                   }
               } catch(e) {}
           });
           STATE.activePopups = [];

           // Clean old popups array
           STATE.popups.forEach(p => {
               try {
                   if (p && typeof p.remove === 'function') {
                       p.remove();
                       cleanupStats.popups++;
                   }
               } catch(e) {}
           });
           STATE.popups = [];

           // Remove any orphaned popup DOM elements
           document.querySelectorAll('.mapboxgl-popup').forEach(el => {
               try {
                   el.remove();
                   cleanupStats.domElements++;
               } catch(e) {}
           });

           // Remove orphaned marker DOM elements
           document.querySelectorAll('.mapboxgl-marker').forEach(el => {
               // Only remove markers that aren't the mini-map marker
               if (!el.closest('#mini-map')) {
                   try {
                       el.remove();
                       cleanupStats.domElements++;
                   } catch(e) {}
               }
           });

           // Remove chapter-specific CSS injected styles (except the ones we want to keep)
           for (let i = 1; i <= 12; i++) {
               const css = document.getElementById(`ch${i}-css`);
               if (css) {
                   css.remove();
                   cleanupStats.domElements++;
               }
           }

           // Remove chapter layers and sources from map
           if (STATE.map) {
               try {
                   const style = STATE.map.getStyle();
                   if (style && style.layers) {
                       // Create list first to avoid modifying while iterating
                       const layersToRemove = style.layers.filter(layer =>
                           layer.id.startsWith('ch1-') || layer.id.startsWith('ch2-') ||
                           layer.id.startsWith('ch3-') || layer.id.startsWith('ch4-') ||
                           layer.id.startsWith('ch5-') || layer.id.startsWith('ch6-') ||
                           layer.id.startsWith('ch7-') || layer.id.startsWith('ch8-') ||
                           layer.id.startsWith('ch9-') || layer.id.startsWith('ch10-') ||
                           layer.id.startsWith('ch11-') || layer.id.startsWith('ch12-') ||
                           layer.id.startsWith('chapter-') || layer.id.startsWith('intro-')
                       ).map(l => l.id);

                       layersToRemove.forEach(layerId => {
                           try {
                               if (STATE.map.getLayer(layerId)) {
                                   STATE.map.removeLayer(layerId);
                                   cleanupStats.layers++;
                               }
                           } catch(e) {}
                       });
                   }

                   if (style && style.sources) {
                       // Create list first to avoid modifying while iterating
                       const sourcesToRemove = Object.keys(style.sources).filter(src =>
                           src.startsWith('ch1-') || src.startsWith('ch2-') ||
                           src.startsWith('ch3-') || src.startsWith('ch4-') ||
                           src.startsWith('ch5-') || src.startsWith('ch6-') ||
                           src.startsWith('ch7-') || src.startsWith('ch8-') ||
                           src.startsWith('ch9-') || src.startsWith('ch10-') ||
                           src.startsWith('ch11-') || src.startsWith('ch12-') ||
                           src.startsWith('chapter-') || src.startsWith('intro-')
                       );

                       sourcesToRemove.forEach(sourceId => {
                           try {
                               if (STATE.map.getSource(sourceId)) {
                                   STATE.map.removeSource(sourceId);
                                   cleanupStats.sources++;
                               }
                           } catch(e) {}
                       });
                   }
               } catch (mapError) {
                   console.warn('[CLEANUP] Map style access error:', mapError.message);
               }
           }

           // Clear tracked layers/sources arrays
           STATE.activeLayers = [];
           STATE.activeSources = [];

           console.log(`[CLEANUP] Done: ${cleanupStats.timeouts} timeouts, ${cleanupStats.intervals} intervals, ${cleanupStats.animations} animations, ${cleanupStats.markers} markers, ${cleanupStats.popups} popups, ${cleanupStats.layers} layers, ${cleanupStats.sources} sources, ${cleanupStats.domElements} DOM elements`);

       } catch (error) {
           console.error('[CLEANUP] Error during cleanup:', error);
       } finally {
           STATE.cleanupInProgress = false;
       }
   }
   
   /**
    * Clear all tracked timeouts
    * Purpose: prevent-delayed-execution
    */
   function clearAllTimeouts() {
       STATE.activeTimeouts.forEach(id => {
           clearTimeout(id);
       });
       STATE.activeTimeouts = [];
       console.log('[CLEANUP] Cleared all timeouts');
   }
   
   /**
    * Clear all tracked intervals
    * Purpose: stop-repeating-operations
    */
   function clearAllIntervals() {
       STATE.activeIntervals.forEach(id => {
           clearInterval(id);
       });
       STATE.activeIntervals = [];
       console.log('[CLEANUP] Cleared all intervals');
   }
   
   /**
    * Cancel active animations
    * Purpose: stop-ongoing-animations
    */
   function cancelActiveAnimations() {
       STATE.activeAnimations.forEach(anim => {
           if (anim && typeof anim.stop === 'function') {
               anim.stop();
           }
           if (anim && typeof anim.cancel === 'function') {
               anim.cancel();
           }
           if (anim && typeof anim.kill === 'function') {
               anim.kill();
           }
       });
       STATE.activeAnimations = [];
       
       // Also kill GSAP animations if present
       if (typeof gsap !== 'undefined') {
           gsap.killTweensOf('*');
       }
       
       console.log('[CLEANUP] Cancelled all animations');
   }
   
   /**
    * Remove all markers from all maps
    * Purpose: clear-marker-elements
    */
   function removeAllMarkers() {
       // Main map markers
       STATE.markers.main.forEach(marker => {
           if (marker && typeof marker.remove === 'function') {
               marker.remove();
           }
       });
       STATE.markers.main = [];
       
       // Mini map markers
       STATE.markers.mini.forEach(marker => {
           if (marker && typeof marker.remove === 'function') {
               marker.remove();
           }
       });
       STATE.markers.mini = [];
       
       // Detection markers
       STATE.markers.detection.forEach(marker => {
           if (marker && typeof marker.remove === 'function') {
               marker.remove();
           }
       });
       STATE.markers.detection = [];
       
       // Vessel markers
       STATE.markers.vessel.forEach(marker => {
           if (marker && typeof marker.remove === 'function') {
               marker.remove();
           }
       });
       STATE.markers.vessel = [];
       
       console.log('[CLEANUP] Removed all markers');
   }
   
   /**
    * Remove all popups
    * Purpose: clear-popup-elements
    */
   function removeAllPopups() {
       STATE.popups.forEach(popup => {
           if (popup && typeof popup.remove === 'function') {
               popup.remove();
           }
       });
       STATE.popups = [];
       
       // Also remove any orphaned popup DOM elements
       document.querySelectorAll('.mapboxgl-popup').forEach(el => el.remove());
       
       console.log('[CLEANUP] Removed all popups');
   }
   
   /**
    * Remove custom DOM elements added by chapters
    * Purpose: clear-chapter-dom
    */
   function removeCustomDOMElements() {
       // Remove chapter-specific elements by common classes
       const selectors = [
           '.chapter-marker',
           '.detection-marker',
           '.vessel-marker',
           '.sts-zone',
           '.sat-image-popup',
           '.annotation-label',
           '.path-animation',
           '.custom-popup',
           '.chapter-overlay',
           '[class*="chapter-"]',
           '[data-chapter]'
       ];
       
       selectors.forEach(selector => {
           document.querySelectorAll(selector).forEach(el => {
               // Don't remove step elements or main UI
               if (!el.classList.contains('step') && 
                   !el.classList.contains('chapter-card') &&
                   !el.closest('.scrolly-steps')) {
                   el.remove();
               }
           });
       });
       
       console.log('[CLEANUP] Removed custom DOM elements');
   }
   
   /**
    * Remove all map layers
    * Purpose: clear-visual-layers
    */
   function removeAllLayers() {
       if (!STATE.map) return;
       
       // Get all layers to remove
       const layersToRemove = [...STATE.activeLayers];
       
       layersToRemove.forEach(layerId => {
           try {
               if (STATE.map.getLayer(layerId)) {
                   STATE.map.removeLayer(layerId);
               }
           } catch (e) {
               console.warn(`[CLEANUP] Could not remove layer ${layerId}:`, e.message);
           }
       });
       
       STATE.activeLayers = [];
       console.log('[CLEANUP] Removed all layers');
   }
   
   /**
    * Remove all map sources
    * Purpose: clear-data-sources
    */
   function removeAllSources() {
       if (!STATE.map) return;
       
       // Get all sources to remove
       const sourcesToRemove = [...STATE.activeSources];
       
       sourcesToRemove.forEach(sourceId => {
           try {
               if (STATE.map.getSource(sourceId)) {
                   STATE.map.removeSource(sourceId);
               }
           } catch (e) {
               console.warn(`[CLEANUP] Could not remove source ${sourceId}:`, e.message);
           }
       });
       
       STATE.activeSources = [];
       console.log('[CLEANUP] Removed all sources');
   }
   
   /**
    * Call previous chapter's cleanup function if it exists
    * Purpose: chapter-specific-cleanup
    */
   function cleanupPreviousChapter() {
       if (!STATE.previousChapter) return;
       
       // Map chapter IDs to cleanup function names
       const chapterNumberMap = {
           'intro': 'Intro',
           'january': '1',
           'february': '2',
           'march': '3',
           'april': '4',
           'may': '5',
           'june': '6',
           'july': '7',
           'august': '8',
           'september': '9',
           'october': '10',
           'november': '11',
           'december': '12'
       };
       
       const chapterSuffix = chapterNumberMap[STATE.previousChapter] || STATE.previousChapter.charAt(0).toUpperCase() + STATE.previousChapter.slice(1);
       const cleanupFunctionName = `clearChapter${chapterSuffix}`;
       
       if (typeof window[cleanupFunctionName] === 'function') {
           try {
               window[cleanupFunctionName](STATE.map);
               console.log(`[CLEANUP] Called ${cleanupFunctionName}`);
           } catch (e) {
               console.warn(`[CLEANUP] Error in ${cleanupFunctionName}:`, e);
           }
       }
   }
   
   /**
    * Clear legend container
    * Purpose: reset-legend-ui
    */
   function clearLegend() {
       const legendContainer = document.getElementById('legend-container');
       if (legendContainer) {
           legendContainer.innerHTML = '';
           legendContainer.classList.add('hidden');
       }
   }
   
   /**
    * Clear vessel panel
    * Purpose: reset-vessel-ui
    */
   function clearVesselPanel() {
       // Legacy function - vessel panel was removed
       // Keeping as no-op for backward compatibility
       return;
   }
   
   
   /* ============================================
      5. LAYER MANAGEMENT
      Purpose: add-remove-layers
      ============================================ */
   
   /**
    * Add a GeoJSON source to the map
    * Purpose: register-data-source
    * ENHANCED: Better error handling and validation
    */
   function addSource(sourceId, data) {
       if (!STATE.map) {
           console.warn(`[LAYER] Cannot add source ${sourceId}: Map not initialized`);
           return false;
       }

       if (!sourceId || typeof sourceId !== 'string') {
           console.error(`[LAYER] Invalid source ID: ${sourceId}`);
           return false;
       }

       try {
           // Check if source already exists
           if (STATE.map.getSource(sourceId)) {
               console.log(`[LAYER] Source already exists: ${sourceId}`);
               return true;
           }

           // Validate data
           if (!data) {
               console.warn(`[LAYER] No data provided for source: ${sourceId}`);
               data = { type: 'FeatureCollection', features: [] };
           }

           // Ensure valid GeoJSON structure
           if (!data.type) {
               console.warn(`[LAYER] Invalid GeoJSON for source ${sourceId}, creating empty FeatureCollection`);
               data = { type: 'FeatureCollection', features: [] };
           }

           STATE.map.addSource(sourceId, {
               type: 'geojson',
               data: data
           });

           STATE.activeSources.push(sourceId);
           console.log(`[LAYER] Added source: ${sourceId}`);
           return true;

       } catch (e) {
           console.error(`[LAYER] Error adding source ${sourceId}:`, e.message);
           return false;
       }
   }

   /**
    * Add a layer to the map
    * Purpose: register-visual-layer
    * ENHANCED: Better error handling and validation
    */
   function addLayer(layerConfig) {
       if (!STATE.map) {
           console.warn(`[LAYER] Cannot add layer: Map not initialized`);
           return false;
       }

       if (!layerConfig || !layerConfig.id) {
           console.error(`[LAYER] Invalid layer config: missing id`);
           return false;
       }

       try {
           // Check if layer already exists
           if (STATE.map.getLayer(layerConfig.id)) {
               console.log(`[LAYER] Layer already exists: ${layerConfig.id}`);
               return true;
           }

           // Check if source exists (if layer references one)
           if (layerConfig.source && typeof layerConfig.source === 'string') {
               if (!STATE.map.getSource(layerConfig.source)) {
                   console.warn(`[LAYER] Source ${layerConfig.source} not found for layer ${layerConfig.id}`);
                   return false;
               }
           }

           STATE.map.addLayer(layerConfig);
           STATE.activeLayers.push(layerConfig.id);
           console.log(`[LAYER] Added layer: ${layerConfig.id}`);
           return true;

       } catch (e) {
           console.error(`[LAYER] Error adding layer ${layerConfig.id}:`, e.message);
           return false;
       }
   }
   
   /**
    * Set layer visibility
    * Purpose: show-hide-layer
    */
   function setLayerVisibility(layerId, visible) {
       if (!STATE.map) return;
       
       try {
           if (STATE.map.getLayer(layerId)) {
               STATE.map.setLayoutProperty(
                   layerId,
                   'visibility',
                   visible ? 'visible' : 'none'
               );
           }
       } catch (e) {
           console.warn(`[LAYER] Could not set visibility for ${layerId}:`, e.message);
       }
   }
   
   /**
    * Remove specific layer
    * Purpose: delete-single-layer
    */
   function removeLayer(layerId) {
       if (!STATE.map) return;
       
       try {
           if (STATE.map.getLayer(layerId)) {
               STATE.map.removeLayer(layerId);
               STATE.activeLayers = STATE.activeLayers.filter(id => id !== layerId);
           }
       } catch (e) {
           console.warn(`[LAYER] Could not remove layer ${layerId}:`, e.message);
       }
   }
   
   /**
    * Remove specific source
    * Purpose: delete-single-source
    */
   function removeSource(sourceId) {
       if (!STATE.map) return;
       
       try {
           if (STATE.map.getSource(sourceId)) {
               STATE.map.removeSource(sourceId);
               STATE.activeSources = STATE.activeSources.filter(id => id !== sourceId);
           }
       } catch (e) {
           console.warn(`[LAYER] Could not remove source ${sourceId}:`, e.message);
       }
   }
   
   
   /* ============================================
      6. MARKER MANAGEMENT
      Purpose: create-manage-markers
      ENHANCED: Better tracking and memory management
      ============================================ */

   /**
    * Register a marker for cleanup tracking
    * Purpose: track-marker-for-cleanup
    */
   function registerMarker(marker, category = 'default') {
       if (!marker) return marker;

       // Add to flat list for easy cleanup
       STATE.activeMarkers.push(marker);

       // Add to categorized structure
       if (!STATE.markers[category]) {
           STATE.markers[category] = [];
       }
       STATE.markers[category].push(marker);

       return marker;
   }

   /**
    * Register a popup for cleanup tracking
    * Purpose: track-popup-for-cleanup
    */
   function registerPopup(popup, category = 'default') {
       if (!popup) return popup;

       // Add to flat list
       STATE.activePopups.push(popup);

       // Add to legacy array
       STATE.popups.push(popup);

       return popup;
   }

   /**
    * Safe marker removal
    * Purpose: safely-remove-single-marker
    */
   function safeRemoveMarker(marker) {
       if (!marker) return;

       try {
           // Remove from tracking arrays
           STATE.activeMarkers = STATE.activeMarkers.filter(m => m !== marker);
           Object.keys(STATE.markers).forEach(key => {
               STATE.markers[key] = STATE.markers[key].filter(m => m !== marker);
           });

           // Actually remove the marker
           if (typeof marker.remove === 'function') {
               marker.remove();
           }
       } catch (e) {
           console.warn('[MARKER] Error removing marker:', e.message);
       }
   }

   /**
    * Safe popup removal
    * Purpose: safely-remove-single-popup
    */
   function safeRemovePopup(popup) {
       if (!popup) return;

       try {
           // Remove from tracking arrays
           STATE.activePopups = STATE.activePopups.filter(p => p !== popup);
           STATE.popups = STATE.popups.filter(p => p !== popup);

           // Actually remove the popup
           if (typeof popup.remove === 'function') {
               popup.remove();
           }
       } catch (e) {
           console.warn('[POPUP] Error removing popup:', e.message);
       }
   }

   /**
    * Create a vessel marker
    * Purpose: add-vessel-indicator
    */
   function createVesselMarker(coordinates, options = {}) {
       const {
           color = '#00ff88',
           name = '',
           size = 12,
           pulse = true
       } = options;

       const el = document.createElement('div');
       el.className = 'vessel-marker';
       el.style.cssText = `
           width: ${size}px;
           height: ${size}px;
           background: ${color};
           border: 2px solid white;
           border-radius: 50%;
           cursor: pointer;
           box-shadow: 0 0 10px ${color};
           ${pulse ? 'animation: pulse 2s ease-in-out infinite;' : ''}
       `;
       
       if (name) {
           el.setAttribute('data-vessel', name);
           el.title = name;
       }
       
       const marker = new mapboxgl.Marker({ element: el })
           .setLngLat(coordinates)
           .addTo(STATE.map);
       
       STATE.markers.vessel.push(marker);
       return marker;
   }
   
   /**
    * Create a detection marker
    * Purpose: add-detection-indicator
    */
   function createDetectionMarker(coordinates, options = {}) {
       const {
           color = '#00b4ff',
           type = 'default',
           onClick = null
       } = options;
       
       const el = document.createElement('div');
       el.className = 'detection-marker';
       el.style.cssText = `
           width: 10px;
           height: 10px;
           background: ${color};
           border-radius: 50%;
           cursor: pointer;
           box-shadow: 0 0 8px ${color};
       `;
       
       if (onClick) {
           el.addEventListener('click', onClick);
       }
       
       const marker = new mapboxgl.Marker({ element: el })
           .setLngLat(coordinates)
           .addTo(STATE.map);
       
       STATE.markers.detection.push(marker);
       return marker;
   }
   
   /**
    * Update mini map marker position and sync view
    * Purpose: sync-minimap-view
    */
   function updateMiniMapMarker(coordinates) {
       if (!STATE.miniMap || !STATE.miniMarker) return;
       
       try {
           const [lng, lat] = coordinates;
           
           // Update marker position
           STATE.miniMarker.setLngLat(coordinates);
           
           // Calculate dynamic zoom based on region
           let targetZoom = 2.0;
           
           // Atlantic/Caribbean (zoom out for context)
           if (lng < -40 && lng > -90 && lat > 10 && lat < 35) {
               targetZoom = 1.5;
           }
           // Europe/Baltic region
           else if (lng > -10 && lng < 40 && lat > 40 && lat < 70) {
               targetZoom = 2.8;
           }
           // Asia Pacific
           else if (lng > 90 && lng < 180) {
               targetZoom = 1.8;
           }
           // Middle East / Suez
           else if (lng > 25 && lng < 60 && lat > 10 && lat < 40) {
               targetZoom = 2.5;
           }
           // Global view (intro)
           else if (lng === 0 && lat === 20) {
               targetZoom = 1.0;
           }
           
           // Pan mini map to follow marker
           STATE.miniMap.jumpTo({
               center: coordinates,
               zoom: targetZoom
           });
           
       } catch (error) {
           console.warn('[MAP] Mini map update error:', error);
       }
   }
   
   
   /* ============================================
      7. CHAPTER HANDLERS
      Purpose: manage-chapter-transitions
      ============================================ */
   
   /**
    * Handle chapter enter - DEBOUNCED for fast scrolling
    * When user scrolls fast, we only transition to the final destination
    */
   function handleChapterEnter(chapterId) {
       console.log(`[CHAPTER] Enter: ${chapterId}`);

       // Handle horizontal trigger immediately (no debounce for these)
       if (chapterId.includes('-detail')) {
           // Cancel any pending debounce
           if (STATE.debounceTimeout) {
               clearTimeout(STATE.debounceTimeout);
               STATE.debounceTimeout = null;
           }
           handleHorizontalChapterEnter(chapterId);
           return;
       }

       // Skip if already at this chapter
       if (chapterId === STATE.currentChapter && !STATE.isTransitioning) return;

       // Store as pending destination (overwrites any previous pending)
       STATE.pendingChapter = chapterId;

       // Clear existing debounce timer
       if (STATE.debounceTimeout) {
           clearTimeout(STATE.debounceTimeout);
       }

       // Debounce: wait 150ms for scrolling to settle before transitioning
       // This prevents triggering transitions for chapters we scroll past quickly
       STATE.debounceTimeout = setTimeout(() => {
           STATE.debounceTimeout = null;
           executeChapterTransition(STATE.pendingChapter);
       }, 150);
   }

   /**
    * Execute the actual chapter transition (called after debounce)
    */
   function executeChapterTransition(chapterId) {
       if (!chapterId) return;
       if (chapterId === STATE.currentChapter) return;

       console.log(`[CHAPTER] Executing transition to: ${chapterId}`);

       // Cancel any in-flight flyTo callback
       if (STATE.flyToCallbackId) {
           clearTimeout(STATE.flyToCallbackId);
           STATE.flyToCallbackId = null;
       }

       const previousChapterId = STATE.currentChapter;
       STATE.isTransitioning = true;
       STATE.previousChapter = previousChapterId;
       STATE.currentChapter = chapterId;
       STATE.pendingChapter = null;

       const chapter = CHAPTERS[chapterId];
       const prevChapter = CHAPTERS[previousChapterId];

       // Check if we're transitioning between sub-chapters of the same parent
       // or between parent and its sub-chapters - skip cleanup to preserve data layers
       const isSameFamily = (
           // Both are sub-chapters of the same parent
           (chapter?.isSubChapter && prevChapter?.isSubChapter &&
            chapter.parentChapter === prevChapter.parentChapter) ||
           // Current is sub-chapter of previous (parent -> child)
           (chapter?.isSubChapter && chapter.parentChapter === previousChapterId) ||
           // Previous was sub-chapter of current (child -> parent)
           (prevChapter?.isSubChapter && prevChapter.parentChapter === chapterId)
       );

       if (isSameFamily) {
           console.log(`[CHAPTER] Same family transition (${previousChapterId} -> ${chapterId}), skipping cleanup`);
           // Only clear markers/popups, not map layers - let the animation handle it
       } else {
           // Full cleanup for transitions between different chapter families
           masterCleanup();
       }
       if (!chapter) {
           STATE.isTransitioning = false;
           return;
       }

       // Handle intro overlay
       const introOverlay = document.getElementById('intro-overlay');
       if (introOverlay) {
           introOverlay.classList.toggle('hidden', chapterId !== 'intro');
       }

       // Handle mini map
       const miniMapContainer = document.getElementById('mini-map-container');
       if (miniMapContainer) {
           miniMapContainer.classList.toggle('hidden', chapterId === 'intro');
           if (chapterId !== 'intro' && STATE.miniMap) {
               setTimeout(() => STATE.miniMap.resize(), 100);
           }
       }

       // Handle vessel info panel
       const vesselInfoPanel = document.getElementById('vessel-info-panel');
       if (vesselInfoPanel) {
           vesselInfoPanel.classList.toggle('hidden', chapterId === 'intro');
           if (chapterId !== 'intro') {
               updateVesselInfoPanel(chapterId, chapter);
           }
       }

       // Update UI
       if (typeof updateTimeline === 'function') {
           updateTimeline(chapterId, chapter.dateRange);
       }
       updateLegend(chapter.legend);
       updateVesselPanel(chapter.vessels);
       updateChapterInfo(chapter);

       if (chapterId !== 'intro' && chapter.camera) {
           updateMiniMapMarker(chapter.camera.center);
       }

       // Fly and activate - pass isSameFamily to reuse animation controller when appropriate
       flyToChapter(chapter.camera, () => {
           // Only activate if this is still the current chapter
           // (user might have scrolled again during flyTo)
           if (STATE.currentChapter === chapterId) {
               // For same-family transitions, reuse existing controller to preserve data layers
               activateChapterAnimation(chapterId, 'showMain', isSameFamily);
           }
           STATE.isTransitioning = false;
       });
   }
   
   
   /**
    * Handle horizontal chapter enter - SIMPLE: cleanup + show this slide's content
    * Detects scroll direction to start at correct slide (first or last)
    */
   function handleHorizontalChapterEnter(chapterId) {
       console.log(`[H-CHAPTER] Enter: ${chapterId}`);
       
       const chapter = CHAPTERS[chapterId];
       if (!chapter) return;
       
       const parentChapterId = chapter.parentChapter;
       const previousChapter = STATE.currentChapter;
       
       // Detect scroll direction by comparing chapter order
       const chapterOrder = ['intro', 'january', 'january-h1', 'january-h2', 'february', 'february-h1', 'march', 'march-h1', 'april', 'april-h1', 'may', 'may-detail', 'june', 'june-detail', 'july', 'july-detail', 'august', 'august-detail', 'september', 'september-h1', 'october', 'october-detail', 'november', 'november-h1', 'november-h2', 'december', 'december-detail'];
       
       const prevIndex = chapterOrder.indexOf(previousChapter);
       const currIndex = chapterOrder.indexOf(chapterId);
       const scrollingBackward = prevIndex > currIndex;
       
       console.log(`[H-CHAPTER] Direction: ${scrollingBackward ? 'BACKWARD' : 'FORWARD'} (from ${previousChapter})`);
       
       // Update state
       STATE.previousChapter = STATE.currentChapter;
       STATE.currentChapter = chapterId;
       
       // Always full cleanup
       masterCleanup();
       
       // Create fresh animation controller for parent chapter
       // Pass null to prevent auto-trigger of showMain - we'll call the slide action explicitly
       activateChapterAnimation(parentChapterId, null);
       
       // Initialize horizontal scroll
       if (typeof HorizontalScroll !== 'undefined') {
           const initialized = HorizontalScroll.init(parentChapterId);
           
           if (initialized) {
               // Update UI
               if (typeof updateTimeline === 'function') {
                   updateTimeline(parentChapterId, chapter.dateRange);
               }
               updateLegend(chapter.legend);
               
               // Determine which slide to show
               const totalSlides = chapter.horizontalConfig?.totalSlides || 1;
               const startSlideIndex = scrollingBackward ? (totalSlides - 1) : 0;
               const slideData = chapter.horizontalConfig?.slideData?.[startSlideIndex];
               const camera = slideData?.camera || chapter.camera;
               
               console.log(`[H-CHAPTER] Starting at slide ${startSlideIndex + 1} of ${totalSlides}`);
               
               if (camera) {
                   flyToChapter(camera, () => {
                       HorizontalScroll.activate(startSlideIndex);
                       STATE.isHorizontalMode = true;
                       STATE.currentHorizontalChapter = parentChapterId;
                       
                       // Trigger slide action
                       setTimeout(() => {
                           if (slideData?.action && STATE.activeAnimations.length > 0) {
                               const anim = STATE.activeAnimations[STATE.activeAnimations.length - 1];
                               if (typeof anim[slideData.action] === 'function') {
                                   anim[slideData.action]();
                               }
                           }
                       }, 100);
                   });
               } else {
                   HorizontalScroll.activate(startSlideIndex);
                   STATE.isHorizontalMode = true;
                   STATE.currentHorizontalChapter = parentChapterId;
               }
           }
       }
   }
   
   
   /**
    * Handle horizontal slide changes - just call the action
    */
   function handleHorizontalSlideChange(event) {
       const { chapterId, slideIndex, direction } = event.detail;
       console.log(`[H-SLIDE] Slide ${slideIndex}, chapter: ${chapterId}`);
       
       const detailChapterId = `${chapterId}-detail`;
       const chapter = CHAPTERS[detailChapterId];
       
       if (!chapter?.horizontalConfig?.slideData?.[slideIndex]) return;
       
       const slideData = chapter.horizontalConfig.slideData[slideIndex];
       
       // Fly to slide camera
       if (slideData.camera && STATE.map) {
           STATE.map.flyTo({
               center: slideData.camera.center,
               zoom: slideData.camera.zoom || 8,
               pitch: slideData.camera.pitch || 45,
               bearing: slideData.camera.bearing || 0,
               duration: 400,
               essential: true
           });
           updateMiniMapMarker(slideData.camera.center);
       }
       
       // Call slide action
       if (slideData.action && STATE.activeAnimations.length > 0) {
           const anim = STATE.activeAnimations[STATE.activeAnimations.length - 1];
           if (typeof anim[slideData.action] === 'function') {
               anim[slideData.action]();
           }
       }
       
       // Update counter
       const counter = document.querySelector('.h-slide-counter .current');
       if (counter) counter.textContent = slideIndex + 1;
   }
   
   
   /**
    * Handle exit from horizontal scroll - cleanup and restore main chapter view
    */
   function handleHorizontalExit(event) {
       const { chapterId, direction } = event.detail;
       console.log(`[H-EXIT] ${chapterId}, dir: ${direction}`);
       
       STATE.isHorizontalMode = false;
       STATE.currentHorizontalChapter = null;
       
       if (typeof HorizontalScroll !== 'undefined') {
           HorizontalScroll.destroy();
       }
       
       if (direction === 'up') {
           // Going back to main chapter - full cleanup and re-init
           STATE.currentChapter = chapterId;
           
           // Full cleanup
           masterCleanup();
           
           // Re-activate chapter animation
           activateChapterAnimation(chapterId);
           
           const parentChapter = CHAPTERS[chapterId];
           
           // Fly back to main chapter camera
           if (parentChapter?.camera && STATE.map) {
               STATE.map.flyTo({
                   center: parentChapter.camera.center,
                   zoom: parentChapter.camera.zoom || 9,
                   pitch: parentChapter.camera.pitch || 45,
                   bearing: parentChapter.camera.bearing || 0,
                   duration: 500,
                   essential: true
               });
               updateMiniMapMarker(parentChapter.camera.center);
           }
           
           updateLegend(parentChapter?.legend);
           
           // Scroll DOM
           setTimeout(() => {
               const parentStep = document.querySelector(`[data-chapter="${chapterId}"]`);
               if (parentStep) {
                   parentStep.scrollIntoView({ behavior: 'smooth' });
               }
           }, 100);
       }
   }
   
   /**
    * Handle chapter exit
    * Purpose: deactivate-chapter-content
    */
   function handleChapterExit(chapterId) {
       console.log(`[CHAPTER] Exiting: ${chapterId}`);
       // Most cleanup happens on enter, but can add exit-specific logic here
   }
   
   /**
    * Fly to chapter camera position
    * Purpose: animate-camera-movement
    * UPDATED: Faster transitions, cancellable callbacks for fast scrolling
    */
   function flyToChapter(camera, callback) {
       if (!STATE.map) {
           console.error('[FLY] No map instance!');
           if (callback) callback();
           return;
       }

       if (!camera) {
           console.error('[FLY] No camera config!');
           if (callback) callback();
           return;
       }

       // Cancel any previous flyTo callback
       if (STATE.flyToCallbackId) {
           clearTimeout(STATE.flyToCallbackId);
           STATE.flyToCallbackId = null;
       }

       // Use faster duration for responsive feel (max 1000ms)
       const duration = Math.min(camera.duration || 1000, 1000);

       console.log(`[FLY] Flying to: [${camera.center}], zoom: ${camera.zoom}, duration: ${duration}ms`);

       STATE.map.flyTo({
           center: camera.center,
           zoom: camera.zoom,
           pitch: camera.pitch || 0,
           bearing: camera.bearing || 0,
           duration: duration,
           essential: true,
           easing: (t) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2 // ease-in-out
       });

       // Track the callback so it can be cancelled if user scrolls again
       STATE.flyToCallbackId = setTimeout(() => {
           STATE.flyToCallbackId = null;
           console.log(`[FLY] Flight animation complete`);
           if (callback) callback();
       }, duration);
   }
   
   /**
    * Activate chapter animation
    * Purpose: run-chapter-visuals
    * @param {string} chapterId - Chapter to activate
    * @param {string|null} initialAction - Action to call after init ('showMain', 'showH1', null for none)
    * @param {boolean} reuseExisting - If true, reuse existing animation controller (for same-family transitions)
    */
   function activateChapterAnimation(chapterId, initialAction = 'showMain', reuseExisting = false) {
       const chapter = CHAPTERS[chapterId];
       if (!chapter) return;

       // Map chapter IDs to animation function names
       // Files are named animatechapter1.js, animatechapter2.js, etc.
       const chapterNumberMap = {
           'intro': 'Intro',
           'january': '1',
           'february': '2',
           'march': '3',
           'april': '4',
           'may': '5',
           'june': '6',
           'july': '7',
           'august': '8',
           'september': '9',
           'october': '10',
           'november': '11',
           'december': '12'
       };

       // Handle sub-chapters: use parent chapter's animation with subChapterAction
       let lookupChapterId = chapterId;
       let actionToCall = initialAction;

       if (chapter.isSubChapter && chapter.parentChapter) {
           lookupChapterId = chapter.parentChapter;
           // If chapter has a specific subChapterAction, use that instead
           if (chapter.subChapterAction) {
               actionToCall = chapter.subChapterAction;
           }
           console.log(`[CHAPTER] Sub-chapter detected: ${chapterId} -> parent: ${lookupChapterId}, action: ${actionToCall}`);
       }

       // If reusing existing controller, just call the action on it
       if (reuseExisting && STATE.activeAnimations.length > 0) {
           const existingController = STATE.activeAnimations[STATE.activeAnimations.length - 1];
           if (existingController && actionToCall && typeof existingController[actionToCall] === 'function') {
               console.log(`[CHAPTER] Reusing existing controller, calling action: ${actionToCall}`);
               existingController[actionToCall]();
               return;
           }
       }

       const chapterSuffix = chapterNumberMap[lookupChapterId] || lookupChapterId.charAt(0).toUpperCase() + lookupChapterId.slice(1);
       const functionName = `animateChapter${chapterSuffix}`;

       console.log(`[CHAPTER] Looking for animation function: ${functionName}`);

       if (typeof window[functionName] === 'function') {
           try {
               console.log(`[CHAPTER] Calling animation: ${functionName}`);
               const animController = window[functionName](STATE.map, chapter);

               // Store animation controller for later access (horizontal slides, cleanup)
               if (animController) {
                   STATE.activeAnimations.push(animController);
                   console.log(`[CHAPTER] Animation controller stored, total: ${STATE.activeAnimations.length}`);

                   // Call the determined action
                   if (actionToCall && typeof animController[actionToCall] === 'function') {
                       console.log(`[CHAPTER] Calling action: ${actionToCall}`);
                       animController[actionToCall]();
                   }
               }
           } catch (e) {
               console.error(`[CHAPTER] Error in ${functionName}:`, e);
           }
       } else {
           console.warn(`[CHAPTER] No animation function found: ${functionName}`);
           console.log(`[CHAPTER] Available window functions:`, Object.keys(window).filter(k => k.startsWith('animate')));
       }
   }
   
   /**
    * Cancel any pending transitions (debounce + flyTo)
    * Purpose: abort-in-flight-transitions
    */
   function cancelPendingTransitions() {
       if (STATE.debounceTimeout) {
           clearTimeout(STATE.debounceTimeout);
           STATE.debounceTimeout = null;
       }
       if (STATE.flyToCallbackId) {
           clearTimeout(STATE.flyToCallbackId);
           STATE.flyToCallbackId = null;
       }
       STATE.pendingChapter = null;
   }
   
   
   /* ============================================
      8. SCROLL CONTROLLERS
      Purpose: scrollama-integration
      ============================================ */
   
   /**
    * Initialize Scrollama
    * Purpose: setup-scroll-triggers
    */
   function initScrollama() {
       console.log('[SCROLL] Setting up Scrollama...');
       
       // Check if steps exist
       const steps = document.querySelectorAll('.step');
       console.log(`[SCROLL] Found ${steps.length} step elements`);
       
       if (steps.length === 0) {
           console.error('[SCROLL] No .step elements found!');
           return;
       }
       
       try {
           const scroller = scrollama();
           
           scroller
               .setup({
                   step: '.step',
                   offset: 0.5,
                   progress: false,
                   debug: false
               })
               .onStepEnter(response => {
                   const chapterId = response.element.dataset.chapter;
                   const scrollType = response.element.dataset.scrollType;
                   
                   console.log(`[SCROLL] Step Enter: ${chapterId}, direction: ${response.direction}`);
                   
                   // Update scroll type
                   STATE.scrollType = scrollType || 'vertical';
                   
                   // Handle chapter enter
                   handleChapterEnter(chapterId);
                   
                   // Add active class
                   response.element.classList.add('is-active');
               })
               .onStepExit(response => {
                   const chapterId = response.element.dataset.chapter;
                   console.log(`[SCROLL] Step Exit: ${chapterId}, direction: ${response.direction}`);
                   
                   // Handle chapter exit
                   handleChapterExit(chapterId);
                   
                   // Remove active class
                   response.element.classList.remove('is-active');
               });
           
           // Handle resize
           window.addEventListener('resize', scroller.resize);
           
           console.log('[SCROLL] Scrollama initialized successfully');
       } catch (e) {
           console.error('[SCROLL] Scrollama initialization error:', e);
       }
   }
   
   /**
    * Handle horizontal scroll progress
    * Purpose: manage-horizontal-slides
    */
   function handleHorizontalProgress(progress, element) {
       STATE.horizontalProgress = progress;
       
       const slidesContainer = element.querySelector('.horizontal-slides');
       if (!slidesContainer) return;
       
       const slides = slidesContainer.children;
       const totalSlides = slides.length;
       
       if (totalSlides <= 1) return;
       
       // Calculate which slide to show
       const slideIndex = Math.min(
           Math.floor(progress * totalSlides),
           totalSlides - 1
       );
       
       // Translate slides
       const translateX = -slideIndex * 100;
       slidesContainer.style.transform = `translateX(${translateX}vw)`;
   }
   
   
   /* ============================================
      9. UI UPDATE FUNCTIONS
      Purpose: sync-interface-state
      ============================================ */
   
   /**
    * Update vessel info panel with chapter data
    * Purpose: show-chapter-context-info
    */
   function updateVesselInfoPanel(chapterId, chapter) {
       const panel = document.getElementById('vessel-info-panel');
       const vesselBlock1 = document.getElementById('vessel-block-1');
       const vesselBlock2 = document.getElementById('vessel-block-2');
       
       if (!panel) return;
       
       // Check for explicit vesselInfo first, then fall back to vessels array
       let vesselData = chapter?.vesselInfo || null;
       
       // Convert from old vessels array format if needed
       if (!vesselData && chapter?.vessels && chapter.vessels.length > 0) {
           vesselData = {
               vessel1: {
                   name: chapter.vessels[0]?.name || '—',
                   imo: chapter.vessels[0]?.imo || 'IMO N/A',
                   cargo: chapter.vessels[0]?.cargo || chapter.vessels[0]?.status || '—',
                   operation: chapter.vessels[0]?.operation || 'TRACKING'
               }
           };
           
           // Add second vessel if exists
           if (chapter.vessels.length > 1) {
               vesselData.vessel2 = {
                   name: chapter.vessels[1]?.name || '—',
                   imo: chapter.vessels[1]?.imo || 'IMO N/A',
                   cargo: chapter.vessels[1]?.cargo || chapter.vessels[1]?.status || '—',
                   operation: chapter.vessels[1]?.operation || 'TRACKING'
               };
           }
       }
       
       // If still no vessel data, show default state
       if (!vesselData || !vesselData.vessel1) {
           const defaultVesselData = getDefaultVesselData(chapterId, chapter);
           populateVesselBlock(1, defaultVesselData.vessel1);
           
           // Hide second vessel block
           if (vesselBlock2) {
               vesselBlock2.classList.add('hidden');
           }
           panel.classList.remove('two-vessels');
           return;
       }
       
       // Populate primary vessel
       populateVesselBlock(1, vesselData.vessel1);
       
       // Handle secondary vessel
       if (vesselData.vessel2 && vesselBlock2) {
           vesselBlock2.classList.remove('hidden');
           populateVesselBlock(2, vesselData.vessel2);
           panel.classList.add('two-vessels');
       } else if (vesselBlock2) {
           vesselBlock2.classList.add('hidden');
           panel.classList.remove('two-vessels');
       }
       
       console.log(`[UI] Vessel info panel updated for: ${chapterId}`);
   }
   
   /**
    * Populate a vessel block with data
    */
   function populateVesselBlock(blockNum, data) {
       const vesselEl = document.getElementById(`info-vessel-${blockNum}`);
       const imoEl = document.getElementById(`info-imo-${blockNum}`);
       const cargoEl = document.getElementById(`info-cargo-${blockNum}`);
       const operationEl = document.getElementById(`info-operation-${blockNum}`);
       
       if (vesselEl) vesselEl.textContent = data?.name || '—';
       if (imoEl) imoEl.textContent = data?.imo || '—';
       if (cargoEl) cargoEl.textContent = data?.cargo || '—';
       if (operationEl) operationEl.textContent = data?.operation || '—';
   }
   
   /**
    * Get default vessel data for chapters without explicit vessel info
    */
   function getDefaultVesselData(chapterId, chapter) {
       // Default data based on chapter month or region
       const defaults = {
           'intro': {
               vessel1: { name: '—', imo: '—', cargo: '—', operation: '—' }
           },
           'january': {
               vessel1: { name: 'THEIA COVERAGE', imo: 'GLOBAL', cargo: 'MARITIME DATA', operation: 'MONITORING' }
           },
           'february': {
               vessel1: { name: 'THEIA COVERAGE', imo: 'GLOBAL', cargo: 'MARITIME DATA', operation: 'TRACKING' }
           },
           'march': {
               vessel1: { name: 'THEIA COVERAGE', imo: 'GLOBAL', cargo: 'MARITIME DATA', operation: 'ANALYSIS' }
           },
           'april': {
               vessel1: { name: 'THEIA COVERAGE', imo: 'GLOBAL', cargo: 'MARITIME DATA', operation: 'DETECTION' }
           },
           'may': {
               vessel1: { name: 'THEIA COVERAGE', imo: 'GLOBAL', cargo: 'MARITIME DATA', operation: 'SURVEILLANCE' }
           },
           'june': {
               vessel1: { name: 'THEIA COVERAGE', imo: 'GLOBAL', cargo: 'MARITIME DATA', operation: 'INTEL' }
           },
           'july': {
               vessel1: { name: 'THEIA COVERAGE', imo: 'GLOBAL', cargo: 'MARITIME DATA', operation: 'TRACKING' }
           },
           'august': {
               vessel1: { name: 'THEIA COVERAGE', imo: 'GLOBAL', cargo: 'MARITIME DATA', operation: 'MONITORING' }
           },
           'september': {
               vessel1: { name: 'THEIA COVERAGE', imo: 'GLOBAL', cargo: 'MARITIME DATA', operation: 'ANALYSIS' }
           },
           'october': {
               vessel1: { name: 'THEIA COVERAGE', imo: 'GLOBAL', cargo: 'MARITIME DATA', operation: 'DETECTION' }
           },
           'november': {
               vessel1: { name: 'THEIA COVERAGE', imo: 'GLOBAL', cargo: 'MARITIME DATA', operation: 'TRACKING' }
           },
           'december': {
               vessel1: { name: 'THEIA COVERAGE', imo: 'GLOBAL', cargo: 'MARITIME DATA', operation: 'REVIEW' }
           }
       };
       
       return defaults[chapterId] || defaults['january'];
   }
   
   /**
    * Update legend display
    * Purpose: show-chapter-legend
    */
   function updateLegend(legendItems) {
       const container = document.getElementById('legend-container');
       if (!container) return;
       
       container.innerHTML = '';
       
       if (!legendItems || legendItems.length === 0) {
           container.classList.add('hidden');
           return;
       }
       
       // Add title
       const title = document.createElement('div');
       title.className = 'legend-title';
       title.textContent = 'LEGEND';
       container.appendChild(title);
       
       // Add items
       legendItems.forEach(item => {
           const itemEl = document.createElement('div');
           itemEl.className = 'legend-item';

           const iconEl = document.createElement('div');
           iconEl.className = 'legend-icon';

           if (item.type === 'line') {
               const line = document.createElement('div');
               line.className = 'legend-line';
               line.style.background = item.color;
               iconEl.appendChild(line);
           } else if (item.type === 'dot') {
               const dot = document.createElement('div');
               dot.className = 'legend-dot';
               dot.style.background = item.color;
               iconEl.appendChild(dot);
           } else if (item.type === 'area') {
               const area = document.createElement('div');
               area.className = 'legend-dot';
               area.style.background = item.color;
               area.style.borderRadius = '2px';
               iconEl.appendChild(area);
           } else if (item.type === 'svg') {
               // SVG marker icon - use actual SVG file
               const img = document.createElement('img');
               img.src = item.icon;
               img.alt = item.label;
               img.style.width = '22px';
               img.style.height = 'auto';
               img.style.display = 'block';
               iconEl.appendChild(img);
           }

           const labelEl = document.createElement('span');
           labelEl.className = 'legend-label';
           labelEl.textContent = item.label;

           itemEl.appendChild(iconEl);
           itemEl.appendChild(labelEl);
           container.appendChild(itemEl);
       });
       
       container.classList.remove('hidden');
   }
   
   /**
    * Update vessel panel
    * Purpose: show-tracked-vessels
    */
   function updateVesselPanel(vessels) {
       // Legacy function - vessel panel was replaced by vessel-info-panel
       // Keeping as no-op for backward compatibility
       return;
   }
   
   /**
    * Update chapter info box
    * Purpose: show-chapter-context
    */
   function updateChapterInfo(chapter) {
       const infoBox = document.getElementById('chapter-info');
       const monthEl = document.getElementById('chapter-month');
       const titleEl = document.getElementById('chapter-title');
       const challengeEl = document.getElementById('chapter-challenge');

       if (!infoBox) return;

       // Hide for intro or if chapter has hideChapterInfo: true
       if (!chapter || chapter.id === 'intro' || chapter.hideChapterInfo) {
           infoBox.classList.add('hidden');
           return;
       }

       if (monthEl) monthEl.textContent = chapter.region || '';
       if (titleEl) titleEl.textContent = chapter.title || '';
       if (challengeEl) challengeEl.textContent = chapter.subtitle || '';

       infoBox.classList.remove('hidden');
   }
   
   /**
    * Update detection counter
    * Purpose: animate-detection-count
    */
   function updateDetectionCounter(count, animate = true) {
       const counter = document.getElementById('detection-counter');
       const valueEl = document.getElementById('counter-value');
       
       if (!counter || !valueEl) return;
       
       if (count <= 0) {
           counter.classList.add('hidden');
           return;
       }
       
       counter.classList.remove('hidden');
       
       if (animate && typeof gsap !== 'undefined') {
           gsap.to({ val: 0 }, {
               val: count,
               duration: 1.5,
               ease: 'power2.out',
               onUpdate: function() {
                   valueEl.textContent = Math.round(this.targets()[0].val).toLocaleString();
               }
           });
       } else {
           valueEl.textContent = count.toLocaleString();
       }
   }
   
   
   /* ============================================
      10. DATA LOADING
      Purpose: fetch-chapter-data
      ============================================ */
   
   /**
    * Preload chapter data
    * Purpose: cache-geojson-data
    * ENHANCED: Better error handling with retries and fallback
    */
   async function preloadChapterData(chapterId) {
       const chapter = CHAPTERS[chapterId];

       if (!chapter) {
           console.warn(`[DATA] Unknown chapter: ${chapterId}`);
           return createEmptyGeoJSON();
       }

       if (!chapter.dataFile) {
           console.log(`[DATA] No data file for ${chapterId}`);
           return createEmptyGeoJSON();
       }

       // Return cached data if available
       if (STATE.dataCache[chapterId]) {
           console.log(`[DATA] Using cached data for ${chapterId}`);
           return STATE.dataCache[chapterId];
       }

       // Try to fetch with retries
       const maxRetries = 2;
       const retryDelay = 1000;

       for (let attempt = 0; attempt <= maxRetries; attempt++) {
           try {
               const controller = new AbortController();
               const timeoutId = setTimeout(() => controller.abort(), 30000);

               const response = await fetch(chapter.dataFile, {
                   signal: controller.signal
               });

               clearTimeout(timeoutId);

               if (!response.ok) {
                   throw new Error(`HTTP ${response.status} ${response.statusText}`);
               }

               const data = await response.json();

               // Validate GeoJSON
               if (!data || !data.type) {
                   console.warn(`[DATA] Invalid GeoJSON for ${chapterId}, using empty fallback`);
                   STATE.dataCache[chapterId] = createEmptyGeoJSON();
                   return STATE.dataCache[chapterId];
               }

               STATE.dataCache[chapterId] = data;
               console.log(`[DATA] Loaded data for ${chapterId} (${data.features?.length || 0} features)`);
               return data;

           } catch (e) {
               const isTimeout = e.name === 'AbortError';
               const isLastAttempt = attempt === maxRetries;

               console.warn(`[DATA] ${isTimeout ? 'Timeout' : 'Error'} loading ${chapter.dataFile} (attempt ${attempt + 1}/${maxRetries + 1}):`, e.message);

               if (isLastAttempt) {
                   console.error(`[DATA] Failed to load ${chapterId} after ${maxRetries + 1} attempts, using empty fallback`);
                   STATE.dataCache[chapterId] = createEmptyGeoJSON();
                   return STATE.dataCache[chapterId];
               }

               // Wait before retry
               await new Promise(resolve => setTimeout(resolve, retryDelay * (attempt + 1)));
           }
       }

       return createEmptyGeoJSON();
   }

   /**
    * Get chapter data (from cache or load)
    * Purpose: retrieve-chapter-geojson
    */
   async function getChapterData(chapterId) {
       if (STATE.dataCache[chapterId]) {
           return STATE.dataCache[chapterId];
       }
       return await preloadChapterData(chapterId);
   }

   /**
    * Create empty GeoJSON fallback
    * Purpose: graceful-fallback-for-missing-data
    */
   function createEmptyGeoJSON() {
       return {
           type: 'FeatureCollection',
           features: []
       };
   }
   
   
   /* ============================================
      11. EVENT LISTENERS
      Purpose: handle-user-interactions
      ============================================ */
   
   /**
    * Setup all event listeners
    * Purpose: bind-ui-events
    */
   function setupEventListeners() {
       // Keyboard navigation
       document.addEventListener('keydown', handleKeyboard);
       
       // Map move sync with mini map
       if (STATE.map) {
           STATE.map.on('move', () => {
               const center = STATE.map.getCenter();
               updateMiniMapMarker([center.lng, center.lat]);
           });
       }
       
       console.log('[EVENTS] Event listeners setup complete');
   }
   
   /**
    * Handle keyboard navigation
    * Purpose: keyboard-accessibility
    */
   function handleKeyboard(e) {
       // Arrow down or space - scroll to next section
       if (e.key === 'ArrowDown' || e.key === ' ') {
           // Let default scroll behavior handle it
       }
       
       // Escape - close vessel info panel on mobile or hide other UI
       if (e.key === 'Escape') {
           document.getElementById('vessel-info-panel')?.classList.add('hidden');
       }
   }
   
   
   /* ============================================
      12. UTILITY FUNCTIONS
      Purpose: helper-methods
      ============================================ */
   
   /**
    * Register a timeout for cleanup tracking
    * Purpose: track-timeout-ids
    */
   function registerTimeout(callback, delay) {
       const id = setTimeout(callback, delay);
       STATE.activeTimeouts.push(id);
       return id;
   }
   
   /**
    * Register an interval for cleanup tracking
    * Purpose: track-interval-ids
    */
   function registerInterval(callback, delay) {
       const id = setInterval(callback, delay);
       STATE.activeIntervals.push(id);
       return id;
   }
   
   /**
    * Register an animation for cleanup tracking
    * Purpose: track-animation-refs
    */
   function registerAnimation(animation) {
       STATE.activeAnimations.push(animation);
       return animation;
   }
   
   /**
    * Expose utility functions globally for chapter scripts
    * Purpose: global-api-access
    * ENHANCED: Added new memory management helpers
    */
   window.MapUtils = {
       // Layer management
       addSource,
       addLayer,
       removeLayer,
       removeSource,
       setLayerVisibility,

       // Marker management
       createVesselMarker,
       createDetectionMarker,
       registerMarker,
       safeRemoveMarker,

       // Popup management
       registerPopup,
       safeRemovePopup,

       // Timer management
       registerTimeout,
       registerInterval,
       registerAnimation,

       // UI updates
       updateDetectionCounter,
       updateLegend,
       updateVesselPanel,

       // Data
       getChapterData,
       createEmptyGeoJSON,

       // State access
       getState: () => STATE,
       getMap: () => STATE.map
   };
   
   
   /* ============================================
      13. INITIALIZATION
      Purpose: startup-sequence
      ============================================ */
   
   /**
    * Main initialization
    * Purpose: app-entry-point
    */
   function init() {
       console.log('[INIT] Starting Theia Year in Review 2025');
       
       // Initialize opening animations
       if (typeof initOpening === 'function') {
           initOpening();
       }
       
       // Initialize timeline
       if (typeof initTimeline === 'function') {
           initTimeline();
       }
       
       // Initialize maps
       initMainMap();
       initMiniMap();
       initIntroMap();
       
       // Initialize buttons
       if (typeof initButtons === 'function') {
           initButtons();
       }
       
       // Setup horizontal scroll event listeners
       setupHorizontalScrollListeners();
       
       console.log('[INIT] Initialization complete');
   }
   
   
   /**
    * Setup event listeners for horizontal scroll module
    */
   function setupHorizontalScrollListeners() {
       // Listen for slide changes
       document.addEventListener('hslide:change', handleHorizontalSlideChange);
       
       // Listen for horizontal scroll exit
       document.addEventListener('hslide:exit', handleHorizontalExit);
       
       console.log('[INIT] Horizontal scroll listeners registered');
   }
   
   // Start when DOM is ready
   if (document.readyState === 'loading') {
       document.addEventListener('DOMContentLoaded', init);
   } else {
       init();
   }
   
   
   /* ============================================
      EXPORTS FOR MODULES
      ============================================ */
   window.STATE = STATE;
   window.CHAPTERS = CHAPTERS;
   window.CHAPTER_ORDER = CHAPTER_ORDER;
   window.masterCleanup = masterCleanup;
   window.handleChapterEnter = handleChapterEnter;
   window.handleChapterExit = handleChapterExit;