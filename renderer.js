/**
 * VINYL MUSIC PLAYER - ULTRA EDITION
 * Gestion avancée de l'audio, animations avec anime.js, synchronisation des couleurs
 * 
 * Technologies utilisées:
 * - anime.js: Animations fluides et avancées
 * - Howler.js: Gestion audio professionnelle
 * - MediaSession API: Détection de la musique
 * - Canvas: Extraction des couleurs dominantes
 */

// ============================================
// VARIABLES GLOBALES
// ============================================
let currentTrack = null;
let isPlaying = false;
let mediaSession = null;
let updateInterval = null;
let rotationAngle = 0;
let lastRotationUpdate = 0;
let sound = null;
let analyzer = null;
let audioContext = null;
let colorPalette = [];
let particles = [];
let dustParticles = [];

// ============================================
// ÉLÉMENTS DOM
// ============================================
const vinylRecord = document.getElementById('vinylRecord');
const vinylGrooves = document.getElementById('vinylGrooves');
const vinylLabel = document.getElementById('vinylLabel');
const vinylHole = document.getElementById('vinylHole');
const vinylHighlight = document.getElementById('vinylHighlight');
const vinylReflection = document.getElementById('vinylReflection');
const albumArt = document.getElementById('albumArt');
const trackTitle = document.getElementById('trackTitle');
const artistName = document.getElementById('artistName');
const albumName = document.getElementById('albumName');
const playPauseBtn = document.getElementById('playPauseBtn');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const progressBar = document.getElementById('progressBar');
const progressThumb = document.getElementById('progressThumb');
const currentTimeEl = document.getElementById('currentTime');
const durationEl = document.getElementById('duration');
const tonearm = document.getElementById('tonearm');
const tonearmArm = document.getElementById('tonearmArm');
const tonearmHead = document.getElementById('tonearmHead');
const needle = document.getElementById('needle');
const needleLight = document.getElementById('needleLight');
const gradientBg = document.getElementById('gradientBg');
const particlesContainer = document.getElementById('particles');
const dustParticlesContainer = document.getElementById('dustParticles');
const audioVisualizer = document.getElementById('audioVisualizer');
const vinylPlayBtn = document.getElementById('vinylPlayBtn');
const musicInfo = document.getElementById('musicInfo');

// ============================================
// INITIALISATION
// ============================================
async function init() {
    console.log('🎵 Initialisation de Vinyl Music Player - Ultra Edition...');
    
    // Initialiser les particules de fond
    initParticles();
    
    // Initialiser la poussière sur le vinyle
    initDustParticles();
    
    // Configurer les contrôles
    setupControls();
    
    // Initialiser la détection de la musique
    await initMusicDetection();
    
    // Démarrer la boucle de mise à jour
    startUpdateLoop();
    
    // Vérifier immédiatement
    await detectCurrentMusic();
    
    // Initialiser l'API Audio pour l'analyse
    initAudioContext();
    
    console.log('✅ Initialisation terminée !');
}

// ============================================
// INITIALISATION DES PARTICULES DE FOND
// ============================================
function initParticles() {
    particles = [];
    const particleCount = 30;
    
    for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        
        // Position aléatoire
        particle.style.left = `${Math.random() * 100}%`;
        particle.style.top = `${Math.random() * 100}%`;
        
        // Taille aléatoire
        const size = Math.random() * 3 + 1;
        particle.style.width = `${size}px`;
        particle.style.height = `${size}px`;
        
        // Opacité aléatoire
        particle.style.opacity = Math.random() * 0.5 + 0.2;
        
        // Animation aléatoire
        particle.style.animationDuration = `${Math.random() * 20 + 10}s`;
        particle.style.animationDelay = `${Math.random() * 10}s`;
        
        particlesContainer.appendChild(particle);
        particles.push(particle);
    }
}

// ============================================
// INITIALISATION DE LA POUSSIÈRE SUR LE VINYLE
// ============================================
function initDustParticles() {
    dustParticles = [];
    const dustCount = 15;
    
    for (let i = 0; i < dustCount; i++) {
        const dust = document.createElement('div');
        dust.className = 'dust-particle';
        
        // Position aléatoire sur le vinyle
        const angle = Math.random() * Math.PI * 2;
        const distance = Math.random() * 120 + 20; // Entre 20px et 140px du centre
        dust.style.left = `calc(50% + ${Math.cos(angle) * distance}px)`;
        dust.style.top = `calc(50% + ${Math.sin(angle) * distance}px)`;
        
        // Taille aléatoire
        const size = Math.random() * 3 + 1;
        dust.style.width = `${size}px`;
        dust.style.height = `${size}px`;
        
        // Opacité aléatoire
        dust.style.opacity = Math.random() * 0.6 + 0.2;
        
        // Animation aléatoire
        dust.style.animationDuration = `${Math.random() * 10 + 5}s`;
        dust.style.animationDelay = `${Math.random() * 5}s`;
        
        dustParticlesContainer.appendChild(dust);
        dustParticles.push(dust);
    }
}

// ============================================
// INITIALISATION DE L'AUDIO CONTEXT
// ============================================
function initAudioContext() {
    try {
        // Créer le contexte audio
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
        
        // Créer un analyseur
        analyzer = audioContext.createAnalyser();
        analyzer.fftSize = 256;
        
        console.log('🎧 AudioContext initialisé');
    } catch (error) {
        console.error('❌ Erreur AudioContext:', error);
    }
}

// ============================================
// INITIALISATION DE LA DÉTECTION DE MUSIQUE
// ============================================
async function initMusicDetection() {
    try {
        // Vérifier si l'API MediaSession est disponible
        if ('mediaSession' in navigator) {
            mediaSession = navigator.mediaSession;
            console.log('🎵 MediaSession API disponible');
            
            // Configurer les gestionnaires d'actions
            if (mediaSession.setActionHandler) {
                mediaSession.setActionHandler('play', () => {
                    console.log('▶ Action play');
                    handlePlay();
                });
                
                mediaSession.setActionHandler('pause', () => {
                    console.log('⏸ Action pause');
                    handlePause();
                });
                
                mediaSession.setActionHandler('previoustrack', () => {
                    console.log('⏮ Action previous');
                    simulateTrackChange('previous');
                });
                
                mediaSession.setActionHandler('nexttrack', () => {
                    console.log('⏭ Action next');
                    simulateTrackChange('next');
                });
            }
        }
        
        // Pour Windows, essayer d'utiliser l'API native
        if (navigator.userAgent.includes('Windows')) {
            console.log('🪟 Plateforme Windows détectée');
        }
        
    } catch (error) {
        console.error('❌ Erreur lors de l\'initialisation:', error);
    }
}

// ============================================
// GESTIONNAIRES DES ACTIONS
// ============================================
function handlePlay() {
    isPlaying = true;
    updateUI();
    if (mediaSession) {
        mediaSession.playbackState = 'playing';
    }
    
    // Reprendre l'animation du vinyle
    if (vinylRecord.classList.contains('paused')) {
        vinylRecord.classList.remove('paused');
        vinylRecord.classList.add('playing');
    }
    
    // Animation du bras
    animateTonearm('play');
}

function handlePause() {
    isPlaying = false;
    updateUI();
    if (mediaSession) {
        mediaSession.playbackState = 'paused';
    }
    
    // Mettre en pause l'animation du vinyle
    if (vinylRecord.classList.contains('playing')) {
        vinylRecord.classList.remove('playing');
        vinylRecord.classList.add('paused');
        
        // Sauvegarder l'angle de rotation actuel
        const computedStyle = window.getComputedStyle(vinylRecord);
        const transform = computedStyle.transform;
        if (transform !== 'none') {
            const matrix = transform.match(/^matrix\((.+)\)$/);
            if (matrix) {
                const values = matrix[1].split(', ');
                const angle = Math.round(Math.asin(parseFloat(values[1])) * (180/Math.PI));
                vinylRecord.style.setProperty('--current-rotation', `${angle}deg`);
            }
        }
    }
    
    // Animation du bras
    animateTonearm('pause');
}

// ============================================
// ANIMATION DU BRAS DE LECTURE
// ============================================
function animateTonearm(action) {
    if (action === 'play') {
        anime({
            targets: tonearm,
            rotate: 0,
            duration: 800,
            easing: 'easeOutElastic',
            complete: function() {
                tonearmHead.classList.add('playing');
                needleLight.style.opacity = '1';
            }
        });
    } else {
        anime({
            targets: tonearm,
            rotate: -30,
            duration: 500,
            easing: 'easeInOutSine',
            complete: function() {
                tonearmHead.classList.remove('playing');
                needleLight.style.opacity = '0';
            }
        });
    }
}

// ============================================
// MISE À JOUR DE L'INTERFACE
// ============================================
function updateUI() {
    // Mettre à jour l'état de lecture
    if (isPlaying) {
        vinylRecord.classList.add('playing');
        vinylRecord.classList.remove('paused');
        tonearm.classList.add('playing');
        tonearmHead.classList.add('playing');
        needleLight.style.opacity = '1';
        audioVisualizer.classList.add('active');
        
        // Afficher l'icône pause
        playPauseBtn.querySelector('.play-icon').style.display = 'none';
        playPauseBtn.querySelector('.pause-icon').style.display = 'block';
        vinylPlayBtn.innerHTML = '⏸';
    } else {
        vinylRecord.classList.remove('playing');
        tonearm.classList.remove('playing');
        tonearmHead.classList.remove('playing');
        needleLight.style.opacity = '0';
        audioVisualizer.classList.remove('active');
        
        // Afficher l'icône play
        playPauseBtn.querySelector('.play-icon').style.display = 'block';
        playPauseBtn.querySelector('.pause-icon').style.display = 'none';
        vinylPlayBtn.innerHTML = '▶';
    }
    
    // Mettre à jour les informations de la musique
    if (currentTrack) {
        trackTitle.textContent = currentTrack.title || 'Titre inconnu';
        artistName.textContent = currentTrack.artist || 'Artiste inconnu';
        albumName.textContent = currentTrack.album || 'Album inconnu';
        
        // Charger l'image de l'album
        if (currentTrack.artwork) {
            loadAlbumArt(currentTrack.artwork);
        } else {
            albumArt.src = '';
            albumArt.style.display = 'none';
            resetToDefaultColors();
        }
        
        // Mettre à jour le label du vinyle
        if (currentTrack.title) {
            vinylLabel.textContent = currentTrack.title.substring(0, 20);
        }
        
        // Animation d'apparition
        musicInfo.classList.add('fade-in');
        
    } else {
        trackTitle.textContent = 'Aucune musique détectée';
        artistName.textContent = '';
        albumName.textContent = '';
        albumArt.src = '';
        albumArt.style.display = 'none';
        vinylLabel.textContent = '';
        resetToDefaultColors();
    }
}

// ============================================
// RÉINITIALISER AUX COULEURS PAR DÉFAUT
// ============================================
function resetToDefaultColors() {
    gradientBg.style.background = 'linear-gradient(135deg, #0a0a1a 0%, #1a1a2e 50%, #0f0f23 100%)';
    
    vinylGrooves.style.background = `
        repeating-conic-gradient(
            from 0deg,
            transparent 0deg,
            transparent 1deg,
            rgba(255, 255, 255, 0.03) 1deg,
            rgba(255, 255, 255, 0.03) 2deg
        )
    `;
    
    vinylHighlight.style.background = 'linear-gradient(135deg, rgba(255, 255, 255, 0.1), transparent)';
    vinylReflection.style.background = 'linear-gradient(-45deg, rgba(255, 255, 255, 0.05), transparent)';
    vinylHole.style.background = 'linear-gradient(145deg, #05050a, #1a1a2e)';
    vinylLabel.style.background = 'radial-gradient(circle, rgba(255, 255, 255, 0.1) 0%, transparent 70%)';
    
    // Réinitialiser les particules
    particles.forEach(p => {
        p.style.background = 'rgba(255, 255, 255, 0.3)';
    });
    
    dustParticles.forEach(d => {
        d.style.background = 'rgba(255, 255, 255, 0.4)';
    });
}

// ============================================
// CHARGEMENT DE L'IMAGE DE L'ALBUM
// ============================================
async function loadAlbumArt(url) {
    try {
        albumArt.src = url;
        albumArt.style.display = 'block';
        
        // Attendre que l'image soit chargée
        await new Promise((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => {
                albumArt.src = url;
                resolve();
            };
            img.onerror = () => {
                const img2 = new Image();
                img2.onload = resolve;
                img2.onerror = () => {
                    albumArt.src = '';
                    albumArt.style.display = 'none';
                    reject(new Error('Erreur de chargement de l\'image'));
                };
                img2.src = url;
            };
            img.src = url;
        });
        
        // Extraire les couleurs dominantes de l'image
        await extractColorsFromImage(albumArt);
        
        // Appliquer les couleurs au vinyle
        applyColorsToVinyl();
        
    } catch (error) {
        console.error('❌ Erreur lors du chargement de l\'image:', error);
        albumArt.src = '';
        albumArt.style.display = 'none';
        resetToDefaultColors();
    }
}

// ============================================
// EXTRACTION DES COULEURS DOMINANTES
// ============================================
async function extractColorsFromImage(img) {
    return new Promise((resolve) => {
        try {
            if (!img.complete) {
                img.onload = () => extractColorsFromImage(img).then(resolve);
                return;
            }
            
            // Créer un canvas pour analyser l'image
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            
            // Définir la taille du canvas (plus petit pour des raisons de performance)
            const width = Math.min(img.naturalWidth || img.width, 100);
            const height = Math.min(img.naturalHeight || img.height, 100);
            canvas.width = width;
            canvas.height = height;
            
            // Dessiner l'image sur le canvas
            ctx.drawImage(img, 0, 0, width, height);
            
            const imageData = ctx.getImageData(0, 0, width, height);
            const data = imageData.data;
            
            // Extraire plusieurs couleurs dominantes
            colorPalette = extractColorPalette(data, width, height);
            
            console.log('🎨 Couleurs extraites:', colorPalette);
            resolve();
            
        } catch (error) {
            console.error('❌ Erreur lors de l\'extraction des couleurs:', error);
            colorPalette = [];
            resolve();
        }
    });
}

// ============================================
// EXTRACTION DE LA PALETTE DE COULEURS
// ============================================
function extractColorPalette(data, width, height) {
    const palette = [];
    const colorCounts = {};
    const step = Math.max(1, Math.floor(width / 5));
    
    // Compter les couleurs
    for (let y = 0; y < height; y += step) {
        for (let x = 0; x < width; x += step) {
            const i = (y * width + x) * 4;
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            
            // Ignorer les couleurs trop sombres ou trop claires
            const brightness = (r + g + b) / 3;
            if (brightness < 20 || brightness > 240) continue;
            
            // Créer une clé pour cette couleur (arrondie)
            const key = `${Math.floor(r / 10) * 10},${Math.floor(g / 10) * 10},${Math.floor(b / 10) * 10}`;
            
            if (!colorCounts[key]) {
                colorCounts[key] = { r, g, b, count: 0 };
            }
            colorCounts[key].count++;
        }
    }
    
    // Trier par nombre d'occurrences
    const sortedColors = Object.values(colorCounts).sort((a, b) => b.count - a.count);
    
    // Prendre les 5 couleurs les plus fréquentes
    for (let i = 0; i < Math.min(5, sortedColors.length); i++) {
        palette.push({
            r: sortedColors[i].r,
            g: sortedColors[i].g,
            b: sortedColors[i].b,
            count: sortedColors[i].count
        });
    }
    
    // Si pas de couleurs trouvées, utiliser une palette par défaut
    if (palette.length === 0) {
        palette.push({ r: 100, g: 100, b: 100 });
    }
    
    return palette;
}

// ============================================
// APPLICATION DES COULEURS AU VINYLE
// ============================================
function applyColorsToVinyl() {
    if (colorPalette.length === 0) {
        resetToDefaultColors();
        return;
    }
    
    // Prendre la couleur dominante
    const primaryColor = colorPalette[0];
    const secondaryColor = colorPalette.length > 1 ? colorPalette[1] : { r: primaryColor.r, g: primaryColor.g, b: primaryColor.b };
    
    // Appliquer au fond
    const color1 = `rgb(${primaryColor.r}, ${primaryColor.g}, ${primaryColor.b})`;
    const color2 = `rgb(${Math.max(0, primaryColor.r - 50)}, ${Math.max(0, primaryColor.g - 50)}, ${Math.max(0, primaryColor.b - 50)})`;
    const color3 = `rgb(${Math.min(255, primaryColor.r + 50)}, ${Math.min(255, primaryColor.g + 50)}, ${Math.min(255, primaryColor.b + 50)})`;
    
    gradientBg.style.background = `linear-gradient(135deg, ${color2} 0%, ${color1} 50%, ${color3} 100%)`;
    
    // Appliquer aux sillons du vinyle
    vinylGrooves.style.background = `
        repeating-conic-gradient(
            from 0deg,
            transparent 0deg,
            transparent 1deg,
            rgba(${primaryColor.r}, ${primaryColor.g}, ${primaryColor.b}, 0.1) 1deg,
            rgba(${primaryColor.r}, ${primaryColor.g}, ${primaryColor.b}, 0.1) 2deg
        ),
        radial-gradient(circle, rgba(${primaryColor.r}, ${primaryColor.g}, ${primaryColor.b}, 0.2), transparent)
    `;
    
    // Appliquer les reflets
    vinylHighlight.style.background = `linear-gradient(135deg, rgba(${primaryColor.r}, ${primaryColor.g}, ${primaryColor.b}, 0.2), transparent)`;
    vinylReflection.style.background = `linear-gradient(-45deg, rgba(${primaryColor.r}, ${primaryColor.g}, ${primaryColor.b}, 0.1), transparent)`;
    
    // Appliquer au trou central
    vinylHole.style.background = `linear-gradient(145deg, rgba(${primaryColor.r}, ${primaryColor.g}, ${primaryColor.b}, 0.3), #0a0a1a)`;
    
    // Appliquer au label
    vinylLabel.style.background = `radial-gradient(circle, rgba(${primaryColor.r}, ${primaryColor.g}, ${primaryColor.b}, 0.3) 0%, transparent 70%)`;
    vinylLabel.style.color = `rgb(${255 - primaryColor.r}, ${255 - primaryColor.g}, ${255 - primaryColor.b})`;
    
    // Appliquer aux particules
    particles.forEach((p, i) => {
        const color = colorPalette[i % colorPalette.length];
        p.style.background = `rgba(${color.r}, ${color.g}, ${color.b}, ${Math.random() * 0.5 + 0.2})`;
    });
    
    // Appliquer à la poussière
    dustParticles.forEach((d, i) => {
        const color = colorPalette[i % colorPalette.length];
        d.style.background = `rgba(${color.r}, ${color.g}, ${color.b}, ${Math.random() * 0.4 + 0.3})`;
    });
    
    // Appliquer à la barre de progression
    progressBar.style.setProperty('--progress-color', `rgb(${primaryColor.r}, ${primaryColor.g}, ${primaryColor.b})`);
}

// ============================================
// CONFIGURATION DES CONTRÔLES
// ============================================
function setupControls() {
    // Bouton lecture/pause
    playPauseBtn.addEventListener('click', togglePlayPause);
    vinylPlayBtn.addEventListener('click', togglePlayPause);
    vinylRecord.addEventListener('click', togglePlayPause);
    
    // Bouton précédent
    prevBtn.addEventListener('click', () => {
        simulateTrackChange('previous');
        animateButton(prevBtn);
    });
    
    // Bouton suivant
    nextBtn.addEventListener('click', () => {
        simulateTrackChange('next');
        animateButton(nextBtn);
    });
    
    // Barre de progression
    progressBar.addEventListener('click', handleProgressClick);
    
    // Animation au survol des boutons
    [prevBtn, playPauseBtn, nextBtn].forEach(btn => {
        btn.addEventListener('mouseenter', () => {
            anime({
                targets: btn,
                scale: 1.1,
                duration: 200,
                easing: 'easeOutSine'
            });
        });
        
        btn.addEventListener('mouseleave', () => {
            anime({
                targets: btn,
                scale: 1,
                duration: 200,
                easing: 'easeInOutSine'
            });
        });
    });
}

// ============================================
// ANIMATION DES BOUTONS
// ============================================
function animateButton(btn) {
    anime({
        targets: btn,
        scale: [1, 0.9, 1],
        duration: 300,
        easing: 'easeInOutSine'
    });
}

// ============================================
// TOGGLE LECTURE/PAUSE
// ============================================
function togglePlayPause() {
    isPlaying = !isPlaying;
    
    if (isPlaying) {
        handlePlay();
    } else {
        handlePause();
    }
}

// ============================================
// GESTION DU CLIC SUR LA BARRE DE PROGRESSION
// ============================================
function handleProgressClick(e) {
    const rect = progressBar.getBoundingClientRect();
    const percent = (e.clientX - rect.left) / rect.width;
    
    if (currentTrack && currentTrack.duration) {
        const newTime = percent * currentTrack.duration;
        console.log('🎵 Changement du temps de lecture:', newTime);
        
        // Animation du thumb
        progressThumb.style.left = `${percent * 100}%`;
        
        // Animation de la barre
        anime({
            targets: progressBar,
            '--progress': `${percent * 100}%`,
            duration: 200,
            easing: 'easeOutSine'
        });
    }
}

// ============================================
// SIMULATION DU CHANGEMENT DE MORCEAU
// ============================================
function simulateTrackChange(direction) {
    const demoTracks = [
        {
            title: 'Blinding Lights',
            artist: 'The Weeknd',
            album: 'After Hours',
            artwork: 'https://i.scdn.co/image/ab67616d0000b2734863bc8e88a2372c9f48c624',
            duration: 200,
            audio: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'
        },
        {
            title: 'Save Your Tears',
            artist: 'The Weeknd',
            album: 'After Hours',
            artwork: 'https://i.scdn.co/image/ab67616d0000b2734863bc8e88a2372c9f48c624',
            duration: 215,
            audio: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3'
        },
        {
            title: 'Starboy',
            artist: 'The Weeknd ft. Daft Punk',
            album: 'Starboy',
            artwork: 'https://i.scdn.co/image/ab67616d0000b27391f393d0b9781516c554934f',
            duration: 238,
            audio: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3'
        },
        {
            title: 'Levitating',
            artist: 'Dua Lipa ft. DaBaby',
            album: 'Future Nostalgia',
            artwork: 'https://i.scdn.co/image/ab67616d0000b273bb94009f8548e78475798735',
            duration: 203,
            audio: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3'
        },
        {
            title: 'Stay',
            artist: 'The Kid LAROI, Justin Bieber',
            album: 'F*ck Love 3: Over You',
            artwork: 'https://i.scdn.co/image/ab67616d0000b273a962037478a89dd458398885',
            duration: 148,
            audio: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3'
        }
    ];
    
    let currentIndex = 0;
    
    if (currentTrack) {
        currentIndex = demoTracks.findIndex(t => 
            t.title === currentTrack.title && 
            t.artist === currentTrack.artist
        );
    }
    
    if (direction === 'next') {
        currentIndex = (currentIndex + 1) % demoTracks.length;
    } else if (direction === 'previous') {
        currentIndex = (currentIndex - 1 + demoTracks.length) % demoTracks.length;
    }
    
    currentTrack = demoTracks[currentIndex];
    isPlaying = true;
    
    // Charger l'audio
    if (currentTrack.audio) {
        loadAudio(currentTrack.audio);
    }
    
    updateUI();
    
    // Animation de transition
    animateTrackChange();
}

// ============================================
// ANIMATION DE CHANGEMENT DE MORCEAU
// ============================================
function animateTrackChange() {
    // Animation du vinyle
    anime({
        targets: vinylRecord,
        scale: [1, 0.95, 1],
        duration: 500,
        easing: 'easeInOutSine'
    });
    
    // Animation du titre
    anime({
        targets: trackTitle,
        translateY: [20, 0],
        opacity: [0, 1],
        duration: 500,
        easing: 'easeOutSine'
    });
    
    // Animation des infos
    anime({
        targets: [artistName, albumName],
        translateY: [10, 0],
        opacity: [0, 1],
        duration: 500,
        easing: 'easeOutSine',
        delay: 100
    });
}

// ============================================
// CHARGEMENT DE L'AUDIO
// ============================================
function loadAudio(url) {
    try {
        // Arrêter le son actuel
        if (sound) {
            sound.stop();
            sound.unload();
        }
        
        // Charger le nouveau son
        sound = new Howl({
            src: [url],
            html5: true,
            volume: 0.7,
            onplay: function() {
                isPlaying = true;
                updateUI();
                
                // Connecter à l'analyser
                if (audioContext && analyzer && sound._sounds[0] && sound._sounds[0]._node) {
                    const source = audioContext.createMediaElementSource(sound._sounds[0]._node);
                    source.connect(analyzer);
                    analyzer.connect(audioContext.destination);
                }
            },
            onpause: function() {
                isPlaying = false;
                updateUI();
            },
            onend: function() {
                isPlaying = false;
                updateUI();
                simulateTrackChange('next');
            },
            onstop: function() {
                isPlaying = false;
                updateUI();
            }
        });
        
        // Lire automatiquement
        sound.play();
        
        // Mettre à jour la durée
        if (currentTrack) {
            currentTrack.duration = sound.duration();
        }
        
    } catch (error) {
        console.error('❌ Erreur de chargement audio:', error);
    }
}

// ============================================
// DÉTECTION DE LA MUSIQUE EN COURS
// ============================================
async function detectCurrentMusic() {
    try {
        // Vérifier l'API MediaSession en premier
        if (navigator.mediaSession && navigator.mediaSession.metadata) {
            const metadata = navigator.mediaSession.metadata;
            const newTrack = {
                title: metadata.title || '',
                artist: metadata.artist || '',
                album: metadata.album || '',
                artwork: metadata.artwork ? metadata.artwork[0]?.src : null,
                duration: metadata.duration || 0
            };
            
            // Vérifier si le morceau a changé
            if (!currentTrack || 
                currentTrack.title !== newTrack.title || 
                currentTrack.artist !== newTrack.artist) {
                currentTrack = newTrack;
                isPlaying = navigator.mediaSession.playbackState === 'playing';
                updateUI();
                return;
            }
            
            // Mettre à jour l'état de lecture
            isPlaying = navigator.mediaSession.playbackState === 'playing';
            updateUI();
            return;
        }
        
        // Si MediaSession n'est pas disponible, utiliser des données de démo
        if (!currentTrack) {
            setTimeout(() => {
                if (!currentTrack) {
                    simulateTrackChange('next');
                }
            }, 2000);
        }
        
    } catch (error) {
        console.error('❌ Erreur lors de la détection de la musique:', error);
    }
}

// ============================================
// BOUCLE DE MISE À JOUR
// ============================================
function startUpdateLoop() {
    // Mettre à jour la barre de progression et le visualiseur
    updateInterval = setInterval(() => {
        if (currentTrack && isPlaying) {
            // Mettre à jour le temps
            let currentTime = 0;
            
            if (sound) {
                currentTime = sound.seek();
            } else {
                // Simulation pour la démo
                currentTime = (Date.now() / 1000) % currentTrack.duration;
            }
            
            const progress = (currentTime / currentTrack.duration) * 100;
            
            // Mettre à jour la barre de progression
            progressBar.style.setProperty('--progress', `${progress}%`);
            progressThumb.style.left = `${progress}%`;
            
            // Mettre à jour le temps affiché
            const minutes = Math.floor(currentTime / 60);
            const seconds = Math.floor(currentTime % 60);
            currentTimeEl.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
            
            if (currentTrack.duration) {
                const durationMinutes = Math.floor(currentTrack.duration / 60);
                const durationSeconds = Math.floor(currentTrack.duration % 60);
                durationEl.textContent = `${durationMinutes}:${durationSeconds.toString().padStart(2, '0')}`;
            }
            
            // Mettre à jour le visualiseur audio
            updateAudioVisualizer();
        }
    }, 100);
    
    // Vérifier la musique régulièrement
    setInterval(detectCurrentMusic, 2000);
}

// ============================================
// MISE À JOUR DU VISUALISEUR AUDIO
// ============================================
function updateAudioVisualizer() {
    if (!analyzer || !isPlaying) return;
    
    const bufferLength = analyzer.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    analyzer.getByteFrequencyData(dataArray);
    
    const bars = audioVisualizer.querySelectorAll('.bar');
    const barCount = bars.length;
    
    for (let i = 0; i < barCount; i++) {
        const barIndex = Math.floor(i * bufferLength / barCount);
        const value = dataArray[barIndex] / 255;
        
        // Appliquer une couleur basée sur la palette
        const colorIndex = Math.floor(i * colorPalette.length / barCount) % colorPalette.length;
        const color = colorPalette[colorIndex];
        
        bars[i].style.height = `${value * 100}%`;
        bars[i].style.background = `rgb(${color.r}, ${color.g}, ${color.b})`;
    }
}

// ============================================
// TOGGLE PANNEAU D'INFORMATIONS
// ============================================
function toggleInfoPanel() {
    const infoContent = document.querySelector('.info-content');
    infoContent.style.opacity = infoContent.style.opacity === '1' ? '0' : '1';
    infoContent.style.visibility = infoContent.style.opacity === '1' ? 'visible' : 'hidden';
}

// ============================================
// INITIALISATION AU CHARGEMENT
// ============================================
document.addEventListener('DOMContentLoaded', init);

// Exposer les fonctions pour le débogage
window.togglePlayPause = togglePlayPause;
window.simulateTrackChange = simulateTrackChange;
window.detectCurrentMusic = detectCurrentMusic;
window.loadAlbumArt = loadAlbumArt;
