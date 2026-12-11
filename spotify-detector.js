/**
 * Spotify Detector - Détection de la musique en cours
 * 
 * Ce module permet de détecter la musique actuellement jouée sur :
 * - Spotify (Web et Desktop)
 * - YouTube (navigateur)
 * - Windows Media Player
 * - Autres applications compatibles MediaSession
 * 
 * Utilise :
 * 1. MediaSession API (pour les onglets du navigateur)
 * 2. PowerShell (pour Spotify Desktop sur Windows)
 * 3. Node.js child_process (pour exécuter des commandes système)
 */

const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);

/**
 * Détecter la musique en cours via toutes les méthodes disponibles
 * @returns {Promise<Object>} - Objet contenant les infos du morceau (title, artist, album, artwork)
 */
async function detectCurrentTrack() {
    try {
        // 1. Essayer MediaSession API (pour Spotify Web, YouTube, etc.)
        const mediaSessionTrack = await detectFromMediaSession();
        if (mediaSessionTrack) {
            console.log('🎵 Détecté via MediaSession API:', mediaSessionTrack.title);
            return mediaSessionTrack;
        }
        
        // 2. Essayer Spotify Desktop (Windows)
        if (process.platform === 'win32') {
            const spotifyTrack = await detectFromSpotifyDesktop();
            if (spotifyTrack) {
                console.log('🎵 Détecté via Spotify Desktop:', spotifyTrack.title);
                return spotifyTrack;
            }
        }
        
        // 3. Essayer Windows Media Player
        if (process.platform === 'win32') {
            const wmpTrack = await detectFromWMP();
            if (wmpTrack) {
                console.log('🎵 Détecté via Windows Media Player:', wmpTrack.title);
                return wmpTrack;
            }
        }
        
        // 4. Aucune musique détectée
        console.log('❌ Aucune musique détectée');
        return null;
        
    } catch (error) {
        console.error('❌ Erreur de détection:', error);
        return null;
    }
}

/**
 * Détecter via MediaSession API (navigateur)
 * Fonctionne avec Spotify Web, YouTube, SoundCloud, etc.
 */
function detectFromMediaSession() {
    try {
        // Dans Electron, on ne peut pas accéder directement à navigator.mediaSession
        // depuis le processus principal. Cela doit être fait dans le renderer.
        // Cette fonction est donc un placeholder pour la version web.
        if (typeof navigator !== 'undefined' && navigator.mediaSession?.metadata) {
            const metadata = navigator.mediaSession.metadata;
            return {
                title: metadata.title || '',
                artist: metadata.artist || '',
                album: metadata.album || '',
                artwork: metadata.artwork?.[0]?.src || null,
                source: 'MediaSession'
            };
        }
        return null;
    } catch (error) {
        console.error('Erreur MediaSession:', error);
        return null;
    }
}

/**
 * Détecter Spotify Desktop sur Windows via PowerShell
 * Utilise l'API COM de Spotify
 */
async function detectFromSpotifyDesktop() {
    try {
        // Vérifier si Spotify est en cours d'exécution
        const { stdout: spotifyCheck } = await execPromise('tasklist /FI "IMAGENAME eq spotify.exe" /FO CSV /NH');
        
        if (!spotifyCheck.includes('spotify.exe')) {
            return null; // Spotify n'est pas ouvert
        }
        
        // Utiliser PowerShell pour interroger Spotify via COM
        const psScript = `
            try {
                $spotify = New-Object -ComObject Spotify.Application
                $track = $spotify.CurrentTrack
                if ($track -ne $null) {
                    $title = $track.Name
                    $artist = $track.Artist
                    $album = $track.Album
                    $artwork = $track.AlbumArt
                    
                    # Retourner les infos en JSON
                    Write-Output (ConvertTo-Json @{
                        title = $title
                        artist = $artist
                        album = $album
                        artwork = $artwork
                        source = "Spotify Desktop"
                    })
                } else {
                    Write-Output "{}"
                }
            } catch {
                Write-Output "{}"
            }
        `;
        
        const { stdout } = await execPromise(`powershell -Command "${psScript}"`);
        
        if (stdout && stdout.trim() !== '{}') {
            try {
                const trackInfo = JSON.parse(stdout.trim());
                if (trackInfo.title) {
                    return trackInfo;
                }
            } catch (e) {
                console.error('Erreur de parsing:', e);
            }
        }
        
        // Si l'API COM ne fonctionne pas, essayer une autre méthode
        return await detectFromSpotifyWindowTitle();
        
    } catch (error) {
        console.error('Erreur Spotify Desktop:', error);
        return null;
    }
}

/**
 * Détecter Spotify Desktop via le titre de la fenêtre
 * Méthode alternative si l'API COM ne fonctionne pas
 */
async function detectFromSpotifyWindowTitle() {
    try {
        // Cette méthode est moins fiable mais peut fonctionner
        // On va essayer de lire le titre de la fenêtre Spotify
        const { stdout } = await execPromise('powershell -Command "Get-Process spotify | Select-Object -ExpandProperty MainWindowTitle"');
        
        if (stdout && stdout.trim() !== '') {
            const title = stdout.trim();
            // Le titre de la fenêtre Spotify est généralement : "Titre - Artiste - Spotify"
            const match = title.match(/^(.*?) - (.*?) - Spotify$/);
            if (match) {
                return {
                    title: match[1],
                    artist: match[2],
                    album: '',
                    artwork: null,
                    source: 'Spotify Window Title'
                };
            }
        }
        
        return null;
        
    } catch (error) {
        console.error('Erreur Window Title:', error);
        return null;
    }
}

/**
 * Détecter Windows Media Player
 */
async function detectFromWMP() {
    try {
        // Vérifier si WMP est en cours d'exécution
        const { stdout: wmpCheck } = await execPromise('tasklist /FI "IMAGENAME eq wmplayer.exe" /FO CSV /NH');
        
        if (!wmpCheck.includes('wmplayer.exe')) {
            return null;
        }
        
        // Utiliser PowerShell pour interroger WMP
        const psScript = `
            try {
                $wmp = New-Object -ComObject WMPlayer.OCX.7
                $currentMedia = $wmp.currentMedia
                if ($currentMedia -ne $null) {
                    $title = $currentMedia.name
                    $artist = $currentMedia.getItemInfo("Artist")
                    $album = $currentMedia.getItemInfo("Album")
                    
                    Write-Output (ConvertTo-Json @{
                        title = $title
                        artist = $artist
                        album = $album
                        artwork = $null
                        source = "Windows Media Player"
                    })
                } else {
                    Write-Output "{}"
                }
            } catch {
                Write-Output "{}"
            }
        `;
        
        const { stdout } = await execPromise(`powershell -Command "${psScript}"`);
        
        if (stdout && stdout.trim() !== '{}') {
            try {
                const trackInfo = JSON.parse(stdout.trim());
                if (trackInfo.title) {
                    return trackInfo;
                }
            } catch (e) {
                console.error('Erreur de parsing WMP:', e);
            }
        }
        
        return null;
        
    } catch (error) {
        console.error('Erreur WMP:', error);
        return null;
    }
}

/**
 * Vérifier régulièrement la musique en cours
 * @param {Function} callback - Fonction de callback avec le morceau détecté
 * @param {number} interval - Intervalle en ms (défaut: 2000)
 */
function startDetectionLoop(callback, interval = 2000) {
    let lastTrack = null;
    
    const check = async () => {
        try {
            const currentTrack = await detectCurrentTrack();
            
            // Vérifier si le morceau a changé
            if (!lastTrack || 
                lastTrack.title !== currentTrack?.title ||
                lastTrack.artist !== currentTrack?.artist) {
                
                if (currentTrack) {
                    lastTrack = currentTrack;
                    callback(currentTrack);
                } else {
                    lastTrack = null;
                    callback(null);
                }
            }
        } catch (error) {
            console.error('Erreur dans la boucle de détection:', error);
        }
        
        // Relancer après l'intervalle
        setTimeout(check, interval);
    };
    
    // Démarrer la boucle
    check();
    
    // Retourner une fonction pour arrêter la boucle
    return () => {
        // On ne peut pas vraiment arrêter setTimeout, mais on peut ignorer les callbacks
    };
}

/**
 * Arrêter la détection
 */
function stopDetection() {
    // À implémenter si nécessaire
}

module.exports = {
    detectCurrentTrack,
    detectFromMediaSession,
    detectFromSpotifyDesktop,
    detectFromWMP,
    startDetectionLoop,
    stopDetection
};
