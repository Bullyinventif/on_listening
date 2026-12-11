/**
 * Module pour détecter la musique en cours sur Windows
 * Utilise l'API Windows Media Session via un module natif
 * 
 * NOTE: Ce module nécessite un module natif Node.js pour accéder
 * à l'API Windows Media Session. Pour une solution complète, il faudrait
 * compiler un module C++ qui utilise l'API Windows.
 * 
 * Alternative: Utiliser l'API Spotify Web ou l'API MediaSession du navigateur
 */

const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);

/**
 * Essayer de détecter la musique en cours via PowerShell
 * Cela fonctionne avec Spotify, Windows Media Player, etc.
 */
async function getCurrentTrackWindows() {
    try {
        // Utiliser PowerShell pour interroger l'API Windows Media Session
        // Cette commande nécessite PowerShell 5.1 ou supérieur
        const psCommand = `
            Add-Type -TypeDefinition @'
            using System;
            using System.Runtime.InteropServices;
            
            [Guid("24921639-6795-4774-8396-CE0152F7334B")]
            [ComImport]
            public class WindowsMediaSession { }
            
            [Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")]
            [InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
            public interface IWindowsMediaSession {
                void GetCurrentMedia([Out, MarshalAs(UnmanagedType.Interface)] out IMediaItem mediaItem);
            }
            
            [Guid("45B4E700-89F2-4448-87C7-677674D23C8C")]
            [InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
            public interface IMediaItem {
                string GetTitle();
                string GetArtist();
                string GetAlbum();
                string GetThumbnailPath();
            }
            '@
            
            try {
                $session = New-Object WindowsMediaSession
                $mediaSession = [System.Activator]::CreateInstance([type]"WindowsMediaSession")
                Write-Output "Session créée"
            } catch {
                Write-Output "Erreur: " + $_.Exception.Message
            }
        `;
        
        // Pour l'instant, on va utiliser une approche plus simple
        // en vérifiant les processus en cours
        
        // Vérifier si Spotify est en cours d'exécution
        const { stdout: spotifyCheck } = await execPromise('tasklist /FI "IMAGENAME eq spotify.exe" /FO CSV /NH');
        
        if (spotifyCheck.includes('spotify.exe')) {
            console.log('Spotify est en cours d\'exécution');
            // Essayer de récupérer les informations via l'API Spotify
            // Cela nécessite que l'utilisateur ait Spotify Premium et soit connecté
            return await getSpotifyCurrentTrack();
        }
        
        // Vérifier Windows Media Player
        const { stdout: wmpCheck } = await execPromise('tasklist /FI "IMAGENAME eq wmplayer.exe" /FO CSV /NH');
        
        if (wmpCheck.includes('wmplayer.exe')) {
            console.log('Windows Media Player est en cours d\'exécution');
            return await getWMPCurrentTrack();
        }
        
        // Vérifier d'autres lecteurs
        const { stdout: chromeCheck } = await execPromise('tasklist /FI "IMAGENAME eq chrome.exe" /FO CSV /NH');
        if (chromeCheck.includes('chrome.exe')) {
            console.log('Chrome est en cours d\'exécution, vérification de l\'API MediaSession');
            // L'API MediaSession devrait fonctionner avec Chrome
            return null;
        }
        
        return null;
        
    } catch (error) {
        console.error('Erreur lors de la détection Windows:', error);
        return null;
    }
}

/**
 * Récupérer le morceau en cours sur Spotify via l'API Web
 * Nécessite que l'utilisateur ait autorisé l'accès
 */
async function getSpotifyCurrentTrack() {
    try {
        // Pour utiliser l'API Spotify, il faut:
        // 1. Créer une application sur https://developer.spotify.com/dashboard
        // 2. Obtenir un token d'accès
        // 3. Appeler l'API /me/player/currently-playing
        
        // Pour l'instant, on retourne null car cela nécessite une configuration
        console.log('API Spotify non configurée');
        return null;
        
    } catch (error) {
        console.error('Erreur avec l\'API Spotify:', error);
        return null;
    }
}

/**
 * Récupérer le morceau en cours sur Windows Media Player
 */
async function getWMPCurrentTrack() {
    try {
        // Utiliser PowerShell pour interroger WMP
        const psCommand = `
            $wmp = New-Object -ComObject WMPlayer.OCX.7
            $currentMedia = $wmp.currentMedia
            if ($currentMedia -ne $null) {
                $title = $currentMedia.name
                $artist = $currentMedia.getItemInfo("Artist")
                $album = $currentMedia.getItemInfo("Album")
                Write-Output (ConvertTo-Json @{title=$title; artist=$artist; album=$album})
            } else {
                Write-Output "{}"
            }
        `;
        
        const { stdout } = await execPromise(`powershell -Command "${psCommand}"`);
        
        if (stdout && stdout.trim()) {
            try {
                const trackInfo = JSON.parse(stdout.trim());
                return {
                    title: trackInfo.title || '',
                    artist: trackInfo.artist || '',
                    album: trackInfo.album || '',
                    artwork: null
                };
            } catch (e) {
                console.error('Erreur de parsing:', e);
                return null;
            }
        }
        
        return null;
        
    } catch (error) {
        console.error('Erreur avec WMP:', error);
        return null;
    }
}

/**
 * Récupérer le morceau en cours via l'API MediaSession du navigateur
 */
function getMediaSessionTrack() {
    try {
        if (navigator.mediaSession && navigator.mediaSession.metadata) {
            const metadata = navigator.mediaSession.metadata;
            return {
                title: metadata.title || '',
                artist: metadata.artist || '',
                album: metadata.album || '',
                artwork: metadata.artwork ? metadata.artwork[0]?.src : null,
                duration: metadata.duration || 0
            };
        }
        return null;
    } catch (error) {
        console.error('Erreur avec MediaSession:', error);
        return null;
    }
}

/**
 * Contrôler la lecture via l'API MediaSession
 */
function controlMediaSession(action) {
    try {
        if (navigator.mediaSession) {
            switch (action) {
                case 'play':
                    navigator.mediaSession.playbackState = 'playing';
                    break;
                case 'pause':
                    navigator.mediaSession.playbackState = 'paused';
                    break;
                case 'previous':
                    if (navigator.mediaSession.setActionHandler) {
                        navigator.mediaSession.setActionHandler('previoustrack', () => {});
                    }
                    break;
                case 'next':
                    if (navigator.mediaSession.setActionHandler) {
                        navigator.mediaSession.setActionHandler('nexttrack', () => {});
                    }
                    break;
            }
        }
    } catch (error) {
        console.error('Erreur de contrôle MediaSession:', error);
    }
}

module.exports = {
    getCurrentTrackWindows,
    getSpotifyCurrentTrack,
    getWMPCurrentTrack,
    getMediaSessionTrack,
    controlMediaSession
};
