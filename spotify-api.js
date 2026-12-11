/**
 * Spotify API Module - PKCE Flow (sans serveur backend)
 * 
 * Ce module permet de :
 * 1. Générer un code de vérification PKCE
 * 2. Rediriger vers Spotify pour l'authentification
 * 3. Échanger le code contre un token (via /api/token)
 * 4. Récupérer le morceau en cours (via /me/player/currently-playing)
 * 5. Rafraîchir le token automatiquement
 * 
 * Utilise le flux PKCE (Proof Key for Code Exchange) recommandé par Spotify
 * pour les applications côté client (sans serveur backend).
 * 
 * @see https://developer.spotify.com/documentation/general/guides/authorization/code-flow/
 */

class SpotifyAPI {
    constructor(config) {
        this.config = {
            clientId: config.clientId || '',
            redirectUri: config.redirectUri || 'http://localhost/callback',
            scopes: config.scopes || [
                'user-read-currently-playing',
                'user-read-playback-state'
            ],
            authEndpoint: 'https://accounts.spotify.com/authorize',
            tokenEndpoint: 'https://accounts.spotify.com/api/token',
            apiEndpoint: 'https://api.spotify.com/v1',
            ...config
        };
        
        this.codeVerifier = '';
        this.codeChallenge = '';
        this.accessToken = '';
        this.refreshToken = '';
        this.tokenExpiresAt = 0;
        this.isAuthenticated = false;
        
        // Charger le token depuis localStorage si disponible
        this.loadTokenFromStorage();
    }
    
    /**
     * Génère un code de vérification PKCE et son challenge
     * @returns {Promise<{verifier: string, challenge: string}>}
     */
    async generateCodeVerifier() {
        const verifier = this.generateRandomString(64);
        const challenge = await this.sha256(verifier);
        
        this.codeVerifier = verifier;
        this.codeChallenge = challenge;
        
        return { verifier, challenge };
    }
    
    /**
     * Génère une chaîne aléatoire
     * @param {number} length - Longueur de la chaîne
     * @returns {string}
     */
    generateRandomString(length) {
        const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        let text = '';
        for (let i = 0; i < length; i++) {
            text += possible.charAt(Math.floor(Math.random() * possible.length));
        }
        return text;
    }
    
    /**
     * Hash une chaîne en SHA-256 (pour PKCE)
     * @param {string} plain - Chaîne à hasher
     * @returns {Promise<string>} - Chaîne hashée en base64 URL-safe
     */
    async sha256(plain) {
        const encoder = new TextEncoder();
        const data = encoder.encode(plain);
        const hash = await crypto.subtle.digest('SHA-256', data);
        
        // Convertir en base64 URL-safe
        const base64 = btoa(String.fromCharCode(...new Uint8Array(hash)))
            .replace(/\+/g, '-')
            .replace(/\//g, '_')
            .replace(/=+$/, '');
        
        return base64;
    }
    
    /**
     * Construit l'URL d'authentification Spotify
     * @returns {string}
     */
    getAuthUrl() {
        const state = this.generateRandomString(16);
        const scopes = this.config.scopes.join(' ');
        
        // Sauvegarder le state dans sessionStorage
        sessionStorage.setItem('spotify_auth_state', state);
        
        const params = new URLSearchParams({
            client_id: this.config.clientId,
            response_type: 'code',
            redirect_uri: this.config.redirectUri,
            scope: scopes,
            state: state,
            code_challenge: this.codeChallenge,
            code_challenge_method: 'S256'
        });
        
        return `${this.config.authEndpoint}?${params.toString()}`;
    }
    
    /**
     * Échange le code d'autorisation contre un token
     * @param {string} code - Code d'autorisation reçu de Spotify
     * @returns {Promise<Object>} - Token et infos
     */
    async exchangeCodeForToken(code) {
        try {
            const params = new URLSearchParams({
                client_id: this.config.clientId,
                grant_type: 'authorization_code',
                code: code,
                redirect_uri: this.config.redirectUri,
                code_verifier: this.codeVerifier
            });
            
            const response = await fetch(this.config.tokenEndpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded'
                },
                body: params.toString()
            });
            
            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Échec de l'échange de code: ${error}`);
            }
            
            const data = await response.json();
            
            // Sauvegarder le token
            this.accessToken = data.access_token;
            this.refreshToken = data.refresh_token || '';
            this.tokenExpiresAt = Date.now() + (data.expires_in * 1000);
            this.isAuthenticated = true;
            
            // Sauvegarder dans localStorage
            this.saveTokenToStorage();
            
            return data;
            
        } catch (error) {
            console.error('Erreur exchangeCodeForToken:', error);
            throw error;
        }
    }
    
    /**
     * Rafraîchit le token d'accès
     * @returns {Promise<Object>} - Nouveau token
     */
    async refreshAccessToken() {
        if (!this.refreshToken) {
            throw new Error('Pas de refresh token disponible');
        }
        
        try {
            const params = new URLSearchParams({
                client_id: this.config.clientId,
                grant_type: 'refresh_token',
                refresh_token: this.refreshToken
            });
            
            const response = await fetch(this.config.tokenEndpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded'
                },
                body: params.toString()
            });
            
            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Échec du rafraîchissement: ${error}`);
            }
            
            const data = await response.json();
            
            // Mettre à jour le token
            this.accessToken = data.access_token;
            this.tokenExpiresAt = Date.now() + (data.expires_in * 1000);
            
            // Sauvegarder dans localStorage
            this.saveTokenToStorage();
            
            return data;
            
        } catch (error) {
            console.error('Erreur refreshAccessToken:', error);
            throw error;
        }
    }
    
    /**
     * Vérifie si le token est valide et le rafraîchit si nécessaire
     * @returns {Promise<string>} - Token valide
     */
    async getValidAccessToken() {
        // Vérifier si le token est valide
        if (this.accessToken && Date.now() < this.tokenExpiresAt - 30000) {
            return this.accessToken;
        }
        
        // Si le token a expiré ou va expirer, le rafraîchir
        if (this.refreshToken) {
            try {
                await this.refreshAccessToken();
                return this.accessToken;
            } catch (error) {
                console.error('Erreur getValidAccessToken:', error);
                // Si le rafraîchissement échoue, déconnecter
                this.logout();
                throw error;
            }
        }
        
        // Pas de token valide
        throw new Error('Pas de token valide disponible');
    }
    
    /**
     * Récupère le morceau actuellement joué
     * @returns {Promise<Object|null>} - Infos du morceau ou null
     */
    async getCurrentlyPlaying() {
        try {
            const token = await this.getValidAccessToken();
            
            const response = await fetch(`${this.config.apiEndpoint}/me/player/currently-playing`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (response.status === 204) {
                // Pas de musique en cours
                return null;
            }
            
            if (!response.ok) {
                const error = await response.text();
                console.error('Erreur getCurrentlyPlaying:', error);
                return null;
            }
            
            const data = await response.json();
            
            // Formater les données pour notre application
            if (data.item) {
                return {
                    title: data.item.name,
                    artist: data.item.artists.map(a => a.name).join(', '),
                    album: data.item.album.name,
                    artwork: data.item.album.images[0]?.url || null,
                    duration: data.item.duration_ms / 1000,
                    progress: data.progress_ms / 1000,
                    isPlaying: data.is_playing,
                    source: 'Spotify API'
                };
            }
            
            return null;
            
        } catch (error) {
            console.error('Erreur getCurrentlyPlaying:', error);
            return null;
        }
    }
    
    /**
     * Vérifie l'état de lecture
     * @returns {Promise<Object>} - État de lecture
     */
    async getPlaybackState() {
        try {
            const token = await this.getValidAccessToken();
            
            const response = await fetch(`${this.config.apiEndpoint}/me/player`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (response.status === 204) {
                return { isPlaying: false };
            }
            
            if (!response.ok) {
                return { isPlaying: false };
            }
            
            const data = await response.json();
            return {
                isPlaying: data.is_playing,
                device: data.device?.name || 'Unknown'
            };
            
        } catch (error) {
            console.error('Erreur getPlaybackState:', error);
            return { isPlaying: false };
        }
    }
    
    /**
     * Sauvegarde le token dans localStorage
     */
    saveTokenToStorage() {
        try {
            localStorage.setItem('spotify_access_token', this.accessToken);
            localStorage.setItem('spotify_refresh_token', this.refreshToken);
            localStorage.setItem('spotify_token_expires_at', this.tokenExpiresAt.toString());
        } catch (error) {
            console.error('Erreur saveTokenToStorage:', error);
        }
    }
    
    /**
     * Charge le token depuis localStorage
     */
    loadTokenFromStorage() {
        try {
            this.accessToken = localStorage.getItem('spotify_access_token') || '';
            this.refreshToken = localStorage.getItem('spotify_refresh_token') || '';
            this.tokenExpiresAt = parseInt(localStorage.getItem('spotify_token_expires_at') || '0');
            this.isAuthenticated = !!this.accessToken;
        } catch (error) {
            console.error('Erreur loadTokenFromStorage:', error);
        }
    }
    
    /**
     * Supprime le token et déconnecte
     */
    logout() {
        this.accessToken = '';
        this.refreshToken = '';
        this.tokenExpiresAt = 0;
        this.isAuthenticated = false;
        this.codeVerifier = '';
        this.codeChallenge = '';
        
        try {
            localStorage.removeItem('spotify_access_token');
            localStorage.removeItem('spotify_refresh_token');
            localStorage.removeItem('spotify_token_expires_at');
        } catch (error) {
            console.error('Erreur logout:', error);
        }
    }
    
    /**
     * Vérifie si l'utilisateur est authentifié
     * @returns {boolean}
     */
    isAuthenticatedUser() {
        return this.isAuthenticated && this.accessToken && Date.now() < this.tokenExpiresAt;
    }
}

// Exporter pour utilisation dans le navigateur
if (typeof window !== 'undefined') {
    window.SpotifyAPI = SpotifyAPI;
}

// Exporter pour Node.js
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SpotifyAPI;
}
