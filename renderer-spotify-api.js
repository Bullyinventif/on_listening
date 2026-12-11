/**
 * VINYL MUSIC DISPLAY - Avec API Spotify
 * 
 * Ce renderer combine :
 * 1. Détection via API Spotify (si authentifié)
 * 2. Détection via MediaSession API (fallback)
 * 3. Synchronisation des couleurs avec la pochette
 * 4. Animations fluides avec anime.js
 * 
 * Priorité : API Spotify > MediaSession > Message "Aucune musique"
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
let spotifyApi = null;
let isCheckingAuth = false;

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
const musicInfo = document.getElementById('musicInfo');

// ============================================
// INITIALISATION
// ============================================
async function init() {
    console.log('🎵 Initialisation de Vinyl Music Display avec API Spotify...');
    
    // Initialiser les particules
    initParticles();
    initDustParticles();
    
    // Configurer les contrôles
    setupControls();
    
    // Initialiser l'API Spotify
    await initSpotifyAPI();
    
    // Démarrer la boucle de détection
    startDetectionLoop();
    
    console.log('✅ Initialisation terminée !');
}

// ============================================
// INITIALISATION DE L'API SPOTIFY
// ============================================
async function initSpotifyAPI() {
    try {
        // Vérifier si on a déjà un token valide
        const config = getSpotifyConfig();
        spotifyApi = new SpotifyAPI(config);
        
        // Vérifier si on a un code d'authentification en attente
        const authCode = sessionStorage.getItem('spotify_auth_code');
        if (authCode) {
            console.log('🔑 Code d\'authentification trouvé, échange en cours...');
            await exchangeAuthCode(authCode);
            sessionStorage.removeItem('spotify_auth_code');
        }
        
        // Vérifier si on est déjà authentifié
        if (spotifyApi.isAuthenticatedUser()) {
            console.log('✅ Déjà authentifié avec Spotify');
            showAuthenticatedUI();
        } else {
            console.log('⚠️ Non authentifié avec Spotify');
            showUnauthenticatedUI();
        }
        
    } catch (error) {
        console.error('❌ Erreur initSpotifyAPI:', error);
        spotifyApi = null;
    }
}

// ============================================
// RÉCUPÉRER LA CONFIGURATION SPOTIFY
// ============================================
function getSpotifyConfig() {
    // Essayer de charger depuis config.js
    if (typeof window !== 'undefined' && window.spotifyConfig) {
        return window.spotifyConfig;
    }
    
    // Sinon, utiliser les valeurs par défaut
    return {
        clientId: '', // À configurer par l'utilisateur
        redirectUri: getRedirectUri(),
        scopes: ['user-read-currently-playing', 'user-read-playback-state']
    };
}

// ============================================
// OBTENIR L'URL DE REDIRECTION
// ============================================
function getRedirectUri() {
    // Si on est sur GitHub Pages
    if (window.location.hostname.includes('github.io')) {
        return `${window.location.origin}/on_listening/callback.html`;
    }
    // Sinon, utiliser localhost
    return 'http://localhost/callback.html';
}

// ============================================
// ÉCHANGER LE CODE CONTRE UN TOKEN
// ============================================
async function exchangeAuthCode(code) {
    try {
        if (!spotifyApi) {
            const config = getSpotifyConfig();
            spotifyApi = new SpotifyAPI(config);
        }
        
        const data = await spotifyApi.exchangeCodeForToken(code);
        console.log('✅ Token obtenu:', data);
        showAuthenticatedUI();
        
        // Forcer une détection immédiate
        await detectCurrentMusic();
        
    } catch (error) {
        console.error('❌ Erreur exchangeAuthCode:', error);
        showUnauthenticatedUI();
    }
}

// ============================================
// CONNEXION À SPOTIFY
// ============================================
async function connectToSpotify() {
    if (isCheckingAuth) return;
    isCheckingAuth = true;
    
    try {
        if (!spotifyApi) {
            const config = getSpotifyConfig();
            spotifyApi = new SpotifyAPI(config);
        }
        
        // Générer le code verifier pour PKCE
        await spotifyApi.generateCodeVerifier();
        
        // Rediriger vers Spotify
        const authUrl = spotifyApi.getAuthUrl();
        window.location.href = authUrl;
        
    } catch (error) {
        console.error('❌ Erreur connectToSpotify:', error);
        isCheckingAuth = false;
    }
}

// ============================================
// DÉCONNEXION DE SPOTIFY
// ============================================
function disconnectFromSpotify() {
    if (spotifyApi) {
        spotifyApi.logout();
    }
    currentTrack = null;
    isPlaying = false;
    showUnauthenticatedUI();
    updateUI();
}

// ============================================
// AFFICHER L'INTERFACE AUTHENTIFIÉE
// ============================================
function showAuthenticatedUI() {
    // Masquer le bouton de connexion
    const connectBtn = document.getElementById('connectSpotifyBtn');
    if (connectBtn) {
        connectBtn.style.display = 'none';
    }
    
    // Afficher le bouton de déconnexion
    const disconnectBtn = document.getElementById('disconnectSpotifyBtn');
    if (disconnectBtn) {
        disconnectBtn.style.display = 'inline-block';
    }
    
    // Mettre à jour l'état
    updateUI();
}

// ============================================
// AFFICHER L'INTERFACE NON AUTHENTIFIÉE
// ============================================
function showUnauthenticatedUI() {
    // Afficher le bouton de connexion
    const connectBtn = document.getElementById('connectSpotifyBtn');
    if (connectBtn) {
        connectBtn.style.display = 'inline-block';
    }
    
    // Masquer le bouton de déconnexion
    const disconnectBtn = document.getElementById('disconnectSpotifyBtn');
    if (disconnectBtn) {
        disconnectBtn.style.display = 'none';
    }
    
    // Afficher un message
    trackTitle.textContent = 'Connectez-vous à Spotify';
    artistName.textContent = 'Pour détecter votre musique';
    albumName.textContent = '';
    albumArt.src = '';
    albumArt.style.display = 'none';
    resetToDefaultColors();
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
        particle.style.width = `${Math.random() * 3 + 1}px`;
        particle.style.height = `${Math.random() * 3 + 1}px`;
        particle.style.opacity = Math.random() * 0.5 + 0.2;
        particle.style.animationDuration = `${Math.random() * 20 + 10}s`;
        particle.style.animationDelay = `${Math.random() * 10}s`;
        particlesContainer.appendChild(particle);
        particles.push(particle);
    }
}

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
        dust.style.width = `${Math.random() * 3 + 1}px`;
        dust.style.height = `${Math.random() * 3 + 1}px`;
        dust.style.opacity = Math.random() * 0.6 + 0.2;
        dust.style.animationDuration = `${Math.random() * 10 + 5}s`;
        dust.style.animationDelay = `${Math.random() * 5}s`;
        dustParticlesContainer.appendChild(dust);
        dustParticles.push(dust);
    }
}

// ============================================
// CONFIGURATION DES CONTRÔLES
// ============================================
function setupControls() {
    // Bouton de connexion Spotify
    const connectSpotifyBtn = document.createElement('button');
    connectSpotifyBtn.id = 'connectSpotifyBtn';
    connectSpotifyBtn.className = 'connect-spotify-btn';
    connectSpotifyBtn.innerHTML = `
        <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.36 9.9 14.7 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.42 1.56-.299.421-1.02.599-1.559.3z"/>
        </svg>
        Se connecter à Spotify
    `;
    connectSpotifyBtn.onclick = connectToSpotify;
    
    // Bouton de déconnexion Spotify
    const disconnectSpotifyBtn = document.createElement('button');
    disconnectSpotifyBtn.id = 'disconnectSpotifyBtn';
    disconnectSpotifyBtn.className = 'disconnect-spotify-btn';
    disconnectSpotifyBtn.innerHTML = `
        <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.36 9.9 14.7 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.42 1.56-.299.421-1.02.599-1.559.3z"/>
        </svg>
        Déconnecter
    `;
    disconnectSpotifyBtn.onclick = disconnectFromSpotify;
    disconnectSpotifyBtn.style.display = 'none';
    
    // Ajouter les boutons avant les contrôles
    const controlsContainer = document.querySelector('.controls-container');
    if (controlsContainer) {
        const spotifyAuthDiv = document.createElement('div');
        spotifyAuthDiv.className = 'spotify-auth-buttons';
        spotifyAuthDiv.appendChild(connectSpotifyBtn);
        spotifyAuthDiv.appendChild(disconnectSpotifyBtn);
        controlsContainer.insertBefore(spotifyAuthDiv, controlsContainer.firstChild);
    }
    
    // Animation au survol des boutons
    [prevBtn, playPauseBtn, nextBtn, connectSpotifyBtn, disconnectSpotifyBtn].forEach(btn => {
        if (btn) {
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
        }
    });
}

// ============================================
// BOUCLE DE DÉTECTION
// ============================================
function startDetectionLoop() {
    console.log('🔄 Démarrage de la boucle de détection...');
    detectCurrentMusic();
    detectionInterval = setInterval(detectCurrentMusic, 2000);
}

// ============================================
// DÉTECTION DE LA MUSIQUE EN COURS
// ============================================
async function detectCurrentMusic() {
    try {
        let newTrack = null;
        let newIsPlaying = false;
        
        // 1. Essayer l'API Spotify en premier (si authentifié)
        if (spotifyApi && spotifyApi.isAuthenticatedUser()) {
            console.log('🎵 Vérification via API Spotify...');
            const spotifyTrack = await spotifyApi.getCurrentlyPlaying();
            const spotifyState = await spotifyApi.getPlaybackState();
            
            if (spotifyTrack) {
                newTrack = spotifyTrack;
                newIsPlaying = spotifyState.isPlaying;
                console.log('✅ Morceau détecté via Spotify API:', newTrack.title);
            }
        }
        
        // 2. Si pas de résultat avec Spotify, essayer MediaSession
        if (!newTrack) {
            console.log('🎵 Vérification via MediaSession...');
            if (navigator.mediaSession && navigator.mediaSession.metadata) {
                const metadata = navigator.mediaSession.metadata;
                newTrack = {
                    title: metadata.title || '',
                    artist: metadata.artist || '',
                    album: metadata.album || '',
                    artwork: metadata.artwork ? metadata.artwork[0]?.src : null,
                    source: 'MediaSession'
                };
                newIsPlaying = navigator.mediaSession.playbackState === 'playing';
                console.log('✅ Morceau détecté via MediaSession:', newTrack.title);
            }
        }
        
        // 3. Vérifier si le morceau a changé
        if (newTrack) {
            if (!currentTrack || 
                currentTrack.title !== newTrack.title || 
                currentTrack.artist !== newTrack.artist) {
                
                currentTrack = newTrack;
                isPlaying = newIsPlaying;
                console.log('🎵 Nouveau morceau:', currentTrack.title, 'par', currentTrack.artist);
                updateUI();
                animateTrackChange();
                return;
            }
            
            // Mettre à jour l'état de lecture
            isPlaying = newIsPlaying;
            updatePlayState();
            return;
        }
        
        // 4. Aucune musique détectée
        if (!currentTrack) {
            showNoMusicMessage();
        }
        
    } catch (error) {
        console.error('❌ Erreur detectCurrentMusic:', error);
    }
}

// ============================================
// AFFICHER UN MESSAGE SI AUCUNE MUSIQUE
// ============================================
function showNoMusicMessage() {
    if (!currentTrack) {
        if (spotifyApi && !spotifyApi.isAuthenticatedUser()) {
            trackTitle.textContent = 'Connectez-vous à Spotify';
            artistName.textContent = 'Pour détecter votre musique';
        } else {
            trackTitle.textContent = 'Aucune musique détectée';
            artistName.textContent = 'Ouvrez Spotify ou YouTube';
        }
        albumName.textContent = '';
        albumArt.src = '';
        albumArt.style.display = 'none';
        resetToDefaultColors();
        
        anime.remove(trackTitle);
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
        
        if (currentTrack.artwork) {
            loadAlbumArt(currentTrack.artwork);
        } else {
            albumArt.src = '';
            albumArt.style.display = 'none';
            resetToDefaultColors();
        }
        
        if (currentTrack.title) {
            vinylLabel.textContent = currentTrack.title.substring(0, 20);
        }
        
        // Mettre à jour la barre de progression si on a la position
        if (currentTrack.progress !== undefined && currentTrack.duration) {
            const progress = (currentTrack.progress / currentTrack.duration) * 100;
            progressBar.style.setProperty('--progress', `${progress}%`);
            progressThumb.style.left = `${progress}%`;
            
            const currentMinutes = Math.floor(currentTrack.progress / 60);
            const currentSeconds = Math.floor(currentTrack.progress % 60);
            currentTimeEl.textContent = `${currentMinutes}:${currentSeconds.toString().padStart(2, '0')}`;
            
            const durationMinutes = Math.floor(currentTrack.duration / 60);
            const durationSeconds = Math.floor(currentTrack.duration % 60);
            durationEl.textContent = `${durationMinutes}:${durationSeconds.toString().padStart(2, '0')}`;
        }
        
        musicInfo.classList.add('fade-in');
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
        playPauseBtn.title = 'État: En lecture';
        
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
        playPauseBtn.title = 'État: En pause';
        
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
            easing: 'easeOutElastic'
        });
    } else {
        anime({
            targets: tonearm,
            rotate: -30,
            duration: 500,
            easing: 'easeInOutSine'
        });
    }
}

// ============================================
// ANIMATION DE CHANGEMENT DE MORCEAU
// ============================================
function animateTrackChange() {
    anime({
        targets: vinylRecord,
        scale: [1, 0.95, 1],
        duration: 500,
        easing: 'easeInOutSine'
    });
    
    anime({
        targets: trackTitle,
        translateY: [20, 0],
        opacity: [0, 1],
        duration: 500,
        easing: 'easeOutSine'
    });
    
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
        console.error('❌ Erreur:', error);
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
        palette.push({ r: sortedColors[i].r, g: sortedColors[i].g, b: sortedColors[i].b });
    }
    
    if (palette.length === 0) {
        palette.push({ r: 29, g: 185, b: 84 }); // Couleur Spotify par défaut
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
// INITIALISATION AU CHARGEMENT
// ============================================
document.addEventListener('DOMContentLoaded', init);

// Exporter pour le débogage
window.connectToSpotify = connectToSpotify;
window.disconnectFromSpotify = disconnectFromSpotify;
window.detectCurrentMusic = detectCurrentMusic;
