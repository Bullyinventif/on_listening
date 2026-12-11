module.exports = {
    appId: 'com.vinyl.music.player',
    productName: 'Vinyl Music Player',
    directories: {
        output: 'dist'
    },
    files: [
        '**/*',
        'node_modules/**/*'
    ],
    win: {
        target: 'nsis',
        icon: 'icon.ico',
        requestedExecutionLevel: 'asInvoker'
    },
    nsis: {
        oneClick: false,
        allowToChangeInstallationDirectory: true,
        installerIcon: 'icon.ico',
        uninstallerIcon: 'icon.ico',
        installerHeaderIcon: 'icon.ico',
        createDesktopShortcut: true,
        createStartMenuShortcut: true
    },
    mac: {
        target: 'dmg',
        icon: 'icon.icns'
    },
    linux: {
        target: 'AppImage',
        icon: 'icon.png'
    }
};
