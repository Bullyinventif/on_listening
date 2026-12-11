/**
 * VINYL MUSIC PLAYER - VERSION DÉTECTION UNIQUEMENT
 * 
 * Cette version se concentre UNIQUEMENT sur :
 * 1. La détection de la musique en cours (Spotify, YouTube, etc.)
 * 2. L'affichage des informations sur l'interface vinyle
 * 3. La synchronisation des couleurs avec la pochette
 * 4. Les animations du vinyle
 * 
 * Elle NE lance PAS de musique, elle ne fait que DÉTECTER et AFFICHER.
 */

// ============================================
// VARIABLES GLOBALES
// ============================================
let currentTrack = null;
let isPlaying = false;
let detectionInterval = null;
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
const tonearmHead = document.getElementById('tonearmHead');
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
    console.log('🎵 Initialisation de Vinyl Music Player (Détection uniquement)...');
    
    // Initialiser les particules de fond
    initParticles();
    
    // Initialiser la poussière sur le vinyle
    initDustParticles();
    
    // Configurer les contrôles (pour la démo uniquement)
    setupControls();
    
    // Initialiser la détection de la musique
    initMusicDetection();
    
    // Démarrer la boucle de détection
    startDetectionLoop();
    
    console.log('✅ Initialisation terminée !');
    console.log('🎵 Attente de la détection d\'une musique...');
}

// ============================================
// INITIALISATION DES PARTICULES
// ============================================
function initParticles() {
    particles = [];
    const particleCount = 30;
    
    for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        
        particle.style.left = `${Math.random() * 100}%`;
        particle.style.top = `${Math.random() * 100}%`;
        
        const size = Math.random() * 3 + 1;
        particle.style.width = `${size}px`;
        particle.style.height = `${size}px`;
        
        particle.style.opacity = Math.random() * 0.5 + 0.2;
        particle.style.animationDuration = `${Math.random() * 20 + 10}s`;
        particle.style.animationDelay = `${Math.random() * 10}s`;
        
        particlesContainer.appendChild(particle);
        particles.push(particle);
    }
}

// ============================================
// INITIALISATION DE LA POUSSIÈRE
// ============================================
function initDustParticles() {
    dustParticles = [];
    const dustCount = 15;
    
    for (let i = 0; i < dustCount; i++) {
        const dust = document.createElement('div');
        dust.className = 'dust-particle';
        
        const angle = Math.random() * Math.PI * 2;
        const distance = Math.random() * 120 + 20;
        dust.style.left = `calc(50% + ${Math.cos(angle) * distance}px)`;
        dust.style.top = `calc(50% + ${Math.sin(angle) * distance}px)`;
        
        const size = Math.random() * 3 + 1;
        dust.style.width = `${size}px`;
        dust.style.height = `${size}px`;
        
        dust.style.opacity = Math.random() * 0.6 + 0.2;
        dust.style.animationDuration = `${Math.random() * 10 + 5}s`;
        dust.style.animationDelay = `${Math.random() * 5}s`;
        
        dustParticlesContainer.appendChild(dust);
        dustParticles.push(dust);
    }
}

// ============================================
// INITIALISATION DE LA DÉTECTION
// ============================================
function initMusicDetection() {
    console.log('🔍 Initialisation de la détection de musique...');
    
    // Vérifier si l'API MediaSession est disponible
    if ('mediaSession' in navigator) {
        console.log('✅ MediaSession API disponible');
        
        // Écouter les changements d'état
        if (navigator.mediaSession.setActionHandler) {
            navigator.mediaSession.setActionHandler('play', () => {
                console.log('▶ Lecture démarrée');
                isPlaying = true;
                updatePlayState();
            });
            
            navigator.mediaSession.setActionHandler('pause', () => {
                console.log('⏸ Lecture en pause');
                isPlaying = false;
                updatePlayState();
            });
            
            navigator.mediaSession.setActionHandler('previoustrack', () => {
                console.log('⏮ Morceau précédent');
                // Le morceau va changer, on va le détecter automatiquement
            });
            
            navigator.mediaSession.setActionHandler('nexttrack', () => {
                console.log('⏭ Morceau suivant');
                // Le morceau va changer, on va le détecter automatiquement
            });
        }
    } else {
        console.log('⚠️ MediaSession API non disponible');
    }
}

// ============================================
// BOUCLE DE DÉTECTION
// ============================================
function startDetectionLoop() {
    console.log('🔄 Démarrage de la boucle de détection...');
    
    // Vérifier immédiatement
    detectCurrentMusic();
    
    // Puis vérifier régulièrement
    detectionInterval = setInterval(detectCurrentMusic, 2000);
}

// ============================================
// DÉTECTION DE LA MUSIQUE EN COURS
// ============================================
async function detectCurrentMusic() {
    try {
        // 1. Vérifier l'API MediaSession (Spotify Web, YouTube, etc.)
        if (navigator.mediaSession && navigator.mediaSession.metadata) {
            const metadata = navigator.mediaSession.metadata;
            const newTrack = {
                title: metadata.title || '',
                artist: metadata.artist || '',
                album: metadata.album || '',
                artwork: metadata.artwork ? metadata.artwork[0]?.src : null,
                source: 'MediaSession'
            };
            
            // Vérifier si le morceau a changé
            if (!currentTrack || 
                currentTrack.title !== newTrack.title || 
                currentTrack.artist !== newTrack.artist) {
                
                currentTrack = newTrack;
                isPlaying = navigator.mediaSession.playbackState === 'playing';
                
                console.log('🎵 Nouveau morceau détecté:', currentTrack.title, 'par', currentTrack.artist);
                updateUI();
                return;
            }
            
            // Mettre à jour l'état de lecture
            isPlaying = navigator.mediaSession.playbackState === 'playing';
            updatePlayState();
            return;
        }
        
        // 2. Si MediaSession n'est pas disponible, afficher un message
        if (!currentTrack) {
            console.log('⚠️ Aucune musique détectée via MediaSession');
            
            // Afficher un message après un délai
            setTimeout(() => {
                if (!currentTrack) {
                    showNoMusicMessage();
                }
            }, 3000);
        }
        
    } catch (error) {
        console.error('❌ Erreur lors de la détection:', error);
    }
}

// ============================================
// AFFICHER UN MESSAGE SI AUCUNE MUSIQUE
// ============================================
function showNoMusicMessage() {
    if (!currentTrack) {
        trackTitle.textContent = 'Aucune musique détectée';
        artistName.textContent = 'Ouvrez Spotify, YouTube ou Windows Media Player';
        albumName.textContent = 'La détection est automatique';
        albumArt.src = '';
        albumArt.style.display = 'none';
        resetToDefaultColors();
        
        // Animation pour attirer l'attention
        anime({
            targets: trackTitle,
            opacity: [0.5, 1, 0.5],
            duration: 2000,
            easing: 'easeInOutSine',
            loop: true
        });
    }
}

// ============================================
// MISE À JOUR DE L'INTERFACE
// ============================================
function updateUI() {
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
        
        // Arrêter l'animation du message
        anime.remove(trackTitle);
        
    } else {
        showNoMusicMessage();
    }
    
    updatePlayState();
}

// ============================================
// MISE À JOUR DE L'ÉTAT DE LECTURE
// ============================================
function updatePlayState() {
    if (isPlaying) {
        vinylRecord.classList.add('playing');
        vinylRecord.classList.remove('paused');
        tonearm.classList.add('playing');
        tonearmHead.classList.add('playing');
        needleLight.style.opacity = '1';
        audioVisualizer.classList.add('active');
        
        playPauseBtn.classList.add('playing');
        playPauseBtn.classList.remove('paused');
        vinylPlayBtn.innerHTML = '⏸';
        
        // Animation du bras
        animateTonearm('play');
    } else {
        vinylRecord.classList.remove('playing');
        vinylRecord.classList.add('paused');
        tonearm.classList.remove('playing');
        tonearmHead.classList.remove('playing');
        needleLight.style.opacity = '0';
        audioVisualizer.classList.remove('active');
        
        playPauseBtn.classList.remove('playing');
        playPauseBtn.classList.add('paused');
        vinylPlayBtn.innerHTML = '▶';
        
        // Animation du bras
        animateTonearm('pause');
    }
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
                needleLight.style.opacity = '0';
            }
        });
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
    vinylLabel.style.color = 'rgba(255, 255, 255, 0.3)';
    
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
                    reject(new Error('Erreur de chargement'));
                };
                img2.src = url;
            };
            img.src = url;
        });
        
        await extractColorsFromImage(albumArt);
        applyColorsToVinyl();
        
    } catch (error) {
        console.error('❌ Erreur lors du chargement de l\'image:', error);
        albumArt.src = '';
        albumArt.style.display = 'none';
        resetToDefaultColors();
    }
}

// ============================================
// EXTRACTION DES COULEURS
// ============================================
async function extractColorsFromImage(img) {
    return new Promise((resolve) => {
        if (!img.complete) {
            img.onload = () => extractColorsFromImage(img).then(resolve);
            return;
        }
        
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        const width = Math.min(img.naturalWidth || img.width, 100);
        const height = Math.min(img.naturalHeight || img.height, 100);
        canvas.width = width;
        canvas.height = height;
        
        ctx.drawImage(img, 0, 0, width, height);
        
        const imageData = ctx.getImageData(0, 0, width, height);
        const data = imageData.data;
        
        colorPalette = extractColorPalette(data, width, height);
        resolve();
    });
}

// ============================================
// EXTRACTION DE LA PALETTE
// ============================================
function extractColorPalette(data, width, height) {
    const palette = [];
    const colorCounts = {};
    const step = Math.max(1, Math.floor(width / 5));
    
    for (let y = 0; y < height; y += step) {
        for (let x = 0; x < width; x += step) {
            const i = (y * width + x) * 4;
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            
            const brightness = (r + g + b) / 3;
            if (brightness < 20 || brightness > 240) continue;
            
            const key = `${Math.floor(r / 10) * 10},${Math.floor(g / 10) * 10},${Math.floor(b / 10) * 10}`;
            
            if (!colorCounts[key]) {
                colorCounts[key] = { r, g, b, count: 0 };
            }
            colorCounts[key].count++;
        }
    }
    
    const sortedColors = Object.values(colorCounts).sort((a, b) => b.count - a.count);
    
    for (let i = 0; i < Math.min(5, sortedColors.length); i++) {
        palette.push({
            r: sortedColors[i].r,
            g: sortedColors[i].g,
            b: sortedColors[i].b
        });
    }
    
    if (palette.length === 0) {
        palette.push({ r: 100, g: 100, b: 100 });
    }
    
    return palette;
}

// ============================================
// APPLICATION DES COULEURS
// ============================================
function applyColorsToVinyl() {
    if (colorPalette.length === 0) {
        resetToDefaultColors();
        return;
    }
    
    const primaryColor = colorPalette[0];
    const secondaryColor = colorPalette.length > 1 ? colorPalette[1] : primaryColor;
    
    const color1 = `rgb(${primaryColor.r}, ${primaryColor.g}, ${primaryColor.b})`;
    const color2 = `rgb(${Math.max(0, primaryColor.r - 50)}, ${Math.max(0, primaryColor.g - 50)}, ${Math.max(0, primaryColor.b - 50)})`;
    const color3 = `rgb(${Math.min(255, primaryColor.r + 50)}, ${Math.min(255, primaryColor.g + 50)}, ${Math.min(255, primaryColor.b + 50)})`;
    
    gradientBg.style.background = `linear-gradient(135deg, ${color2} 0%, ${color1} 50%, ${color3} 100%)`;
    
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
    
    vinylHighlight.style.background = `linear-gradient(135deg, rgba(${primaryColor.r}, ${primaryColor.g}, ${primaryColor.b}, 0.2), transparent)`;
    vinylReflection.style.background = `linear-gradient(-45deg, rgba(${primaryColor.r}, ${primaryColor.g}, ${primaryColor.b}, 0.1), transparent)`;
    vinylHole.style.background = `linear-gradient(145deg, rgba(${primaryColor.r}, ${primaryColor.g}, ${primaryColor.b}, 0.3), #0a0a1a)`;
    vinylLabel.style.background = `radial-gradient(circle, rgba(${primaryColor.r}, ${primaryColor.g}, ${primaryColor.b}, 0.3) 0%, transparent 70%)`;
    vinylLabel.style.color = `rgb(${255 - primaryColor.r}, ${255 - primaryColor.g}, ${255 - primaryColor.b})`;
    
    particles.forEach((p, i) => {
        const color = colorPalette[i % colorPalette.length];
        p.style.background = `rgba(${color.r}, ${color.g}, ${color.b}, ${Math.random() * 0.5 + 0.2})`;
    });
    
    dustParticles.forEach((d, i) => {
        const color = colorPalette[i % colorPalette.length];
        d.style.background = `rgba(${color.r}, ${color.g}, ${color.b}, ${Math.random() * 0.4 + 0.3})`;
    });
}

// ============================================
// CONFIGURATION DES CONTRÔLES (pour la démo)
// ============================================
function setupControls() {
    // Ces boutons ne contrôlent pas la musique, ils servent juste pour la démo
    // Dans la vraie version, ils n'ont pas d'effet sur la musique en cours
    
    playPauseBtn.addEventListener('click', () => {
        // Simuler un changement d'état
        isPlaying = !isPlaying;
        updatePlayState();
        animateButton(playPauseBtn);
    });
    
    vinylPlayBtn.addEventListener('click', () => {
        isPlaying = !isPlaying;
        updatePlayState();
    });
    
    vinylRecord.addEventListener('click', () => {
        isPlaying = !isPlaying;
        updatePlayState();
    });
    
    prevBtn.addEventListener('click', () => {
        animateButton(prevBtn);
    });
    
    nextBtn.addEventListener('click', () => {
        animateButton(nextBtn);
    });
    
    progressBar.addEventListener('click', (e) => {
        const rect = progressBar.getBoundingClientRect();
        const percent = (e.clientX - rect.left) / rect.width;
        progressBar.style.setProperty('--progress', `${percent * 100}%`);
        progressThumb.style.left = `${percent * 100}%`;
    });
    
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
// INITIALISATION AU CHARGEMENT
// ============================================
document.addEventListener('DOMContentLoaded', init);

// Exposer les fonctions pour le débogage
window.detectCurrentMusic = detectCurrentMusic;
