# Vinyl Music Display - Détection Spotify/YouTube

**Une application qui détecte la musique actuellement jouée sur ton appareil (Spotify, YouTube, etc.) et l'affiche sur une interface en forme de vinyle animé.**

⚠️ **IMPORTANT** : Cette application **NE LANCE PAS** de musique. Elle **DÉTECTE UNIQUEMENT** ce qui est déjà en cours de lecture sur ton appareil.

---

## 🎯 Fonctionnalités

- ✅ **Détection automatique** de la musique en cours (Spotify, YouTube, Windows Media Player)
- ✅ **Affichage en temps réel** sur un vinyle animé
- ✅ **Synchronisation des couleurs** avec la pochette de l'album
- ✅ **Animations fluides** avec anime.js
- ✅ **Effets visuels réalistes** (poussière, reflets, ombres)
- ✅ **Interface minimaliste** pour une concentration maximale
- ✅ **Fonctionne dans le navigateur** (Chrome, Edge) ou en application de bureau (Electron)

---

## 📥 Installation

### Option 1 : Version Web (Recommandée pour tester rapidement)

Ouvre simplement l'un de ces fichiers dans **Chrome** ou **Edge** :
- [`web-spotify-detector.html`](file:///F:/Bureau/Jeu%20code/on_listening/vinyl-music-app/web-spotify-detector.html) - Version complète avec détection automatique
- [`web-demo.html`](file:///F:/Bureau/Jeu%20code/on_listening/vinyl-music-app/web-demo.html) - Version alternative

**⚠️ Important** : Pour que la détection fonctionne, tu dois :
1. Ouvrir le fichier HTML dans **Chrome** ou **Edge** (pas Firefox)
2. **Lancer de la musique** sur Spotify (Web ou Desktop), YouTube, ou Windows Media Player
3. L'application détectera automatiquement le morceau en cours

---

### Option 2 : Version Electron (Application de bureau)

```bash
# Se placer dans le dossier
cd vinyl-music-app

# Installer les dépendances
npm install

# Démarrer l'application
npm start
```

**⚠️ Note** : La version Electron a les mêmes limitations que la version web pour la détection.

---

## 🎵 Comment ça marche ?

### Détection de la musique

L'application utilise **l'API MediaSession** du navigateur pour détecter la musique en cours. Cette API fonctionne avec :

| Application | Fonctionne ? | Remarques |
|-------------|--------------|-----------|
| **Spotify Web** (navigateur) | ✅ Oui | Détection complète (titre, artiste, album, image) |
| **YouTube** (navigateur) | ✅ Oui | Détection complète |
| **SoundCloud** (navigateur) | ✅ Oui | Détection complète |
| **Spotify Desktop** | ⚠️ Partiel | Détection via titre de la fenêtre (moins fiable) |
| **Windows Media Player** | ⚠️ Partiel | Détection via PowerShell |
| **Autres applications** | ❌ Non | Non compatible |

### Synchronisation des couleurs

1. L'application détecte la pochette de l'album
2. Elle extrait les **couleurs dominantes** de l'image
3. Elle applique ces couleurs à :
   - Le fond dégradé
   - Les sillons du vinyle
   - Les reflets et lumières
   - Les particules de poussière
   - Le label du vinyle

### Animations

- **Vinyle qui tourne** à 33 tours/minute (vitesse réelle)
- **Bras de lecture** qui se déplace vers le disque
- **Aiguille qui vibre** pendant la lecture
- **Poussière qui flotte** sur le vinyle
- **Particules de fond** qui créent une ambiance

---

## 🎨 Personnalisation

### Changer les couleurs par défaut

Modifie le fichier `styles.css` :
```css
.gradient-bg {
    background: linear-gradient(135deg, #0a0a1a 0%, #1a1a2e 50%, #0f0f23 100%);
}
```

### Modifier les animations

Utilise **anime.js** dans `renderer-simple.js` :
```javascript
anime({
    targets: '.vinyl-record',
    rotate: 360,
    duration: 33333, // 33 tours/minute
    easing: 'linear',
    loop: true
});
```

### Ajouter des effets visuels

Modifie le CSS pour ajouter de nouveaux effets :
```css
.vinyl-record {
    box-shadow: 
        0 0 0 5px #05050a,
        0 0 0 10px #0a0a1a,
        0 0 30px rgba(0, 0, 0, 0.8),
        inset 0 0 30px rgba(0, 0, 0, 0.5);
}
```

---

## ⚠️ Limitations

### Détection

- **Spotify Desktop** : La détection via l'API COM ne fonctionne pas toujours. L'application utilise le titre de la fenêtre comme solution de secours.
- **Applications mobiles** : Non détectables (l'API MediaSession ne fonctionne pas avec les apps mobiles)
- **Certains navigateurs** : Firefox a une implémentation limitée de MediaSession

### Performances

- L'extraction des couleurs peut prendre un peu de temps pour les grandes images
- Les animations peuvent être moins fluides sur les vieux ordinateurs

---

## 🛠 Dépannage

### "Aucune musique détectée"

1. **Vérifie que tu utilises Chrome ou Edge** (Firefox a des limitations)
2. **Ouvre Spotify/YouTube dans le même navigateur** que l'application
3. **Assure-toi que la musique est bien en cours de lecture**
4. **Vérifie que tu n'as pas de bloqueurs de scripts** (uBlock, etc.)

### "Les couleurs ne changent pas"

1. **Vérifie que l'image de l'album est accessible** (certains sites bloquent le CORS)
2. **Essaie avec un autre morceau** qui a une pochette claire

### "L'application est lente"

1. **Réduis le nombre de particules** dans `renderer-simple.js`
2. **Désactive les animations** en commentant les appels à `anime()`

---

## 📚 Tutoriel

Pour comprendre comment tout fonctionne et apprendre à personnaliser l'application, consulte :

**[TUTORIAL.md](file:///F:/Bureau/Jeu%20code/on_listening/vinyl-music-app/TUTORIAL.md)**

---

## 🎬 Exemples

### Avec Spotify Web
1. Ouvre Chrome
2. Ouvre [`web-spotify-detector.html`](file:///F:/Bureau/Jeu%20code/on_listening/vinyl-music-app/web-spotify-detector.html)
3. Dans un autre onglet, ouvre [Spotify Web](https://open.spotify.com/)
4. Lance un morceau
5. Reviens sur l'application → **La musique est détectée !**

### Avec YouTube
1. Ouvre Chrome
2. Ouvre [`web-spotify-detector.html`](file:///F:/Bureau/Jeu%20code/on_listening/vinyl-music-app/web-spotify-detector.html)
3. Dans un autre onglet, ouvre YouTube
4. Lance une vidéo musicale
5. Reviens sur l'application → **La musique est détectée !**

---

## 🔧 Technologies utilisées

- **anime.js** : Animations fluides et avancées
- **MediaSession API** : Détection de la musique dans le navigateur
- **Canvas** : Extraction des couleurs dominantes
- **CSS3** : Styles et animations de base
- **Electron** : Version application de bureau (optionnelle)

---

## 📜 Licence

ISC

---

## 💬 Support

Si tu as des questions ou des problèmes, n'hésite pas à demander !

**Amuse-toi bien avec ton Vinyl Music Display !** 🎵
