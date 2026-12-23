// Only Windows needs koffi, so the Mac app is built without it.
const MAC = process.platform === 'darwin' || process.argv.includes('--mac');
const brand = require('./src/main/brand'), [owner, repo] = brand.repo.split('/'), signed = !!process.env.CSC_LINK, file = brand.name.replace(/ /g, '-');
module.exports = {
  appId: brand.id, productName: brand.name, copyright: `Copyright © ${new Date().getFullYear()} ${brand.name}`, directories: { output: 'dist', buildResources: 'build' }, electronLanguages: ['en', 'en-US'],
  files: ['src/**/*', '!src/stage/*.js', 'src/stage/bundle.js', '!src/stage/styles/**', 'brand.json', 'package.json', ...(MAC ? ['!node_modules/koffi/**', '!node_modules/@koromix/**'] : [])], publish: { provider: 'github', owner, repo },
  mac: { category: 'public.app-category.music', icon: 'build/icon.png', target: [{ target: 'dmg', arch: ['universal'] }, { target: 'zip', arch: ['arm64', 'x64'] }], artifactName: file + '-${version}-mac-${arch}.${ext}', identity: signed ? undefined : '-', hardenedRuntime: signed, notarize: signed && !!process.env.APPLE_ID, gatekeeperAssess: false, minimumSystemVersion: '13.0',
    extendInfo: { LSUIElement: true, NSAppleEventsUsageDescription: `${brand.name} reads the current song so the lyrics can follow it.` }, entitlements: 'build/mac.plist', entitlementsInherit: 'build/mac.plist' },
  dmg: { artifactName: file + '-mac.${ext}', title: brand.name, window: { width: 560, height: 380 }, iconSize: 112, contents: [{ x: 160, y: 170 }, { x: 400, y: 170, type: 'link', path: '/Applications' }] },
  win: { icon: 'build/icon-win.png', target: [{ target: 'nsis', arch: ['x64'] }], asarUnpack: ['src/main/media-win.ps1', 'node_modules/koffi/**', 'node_modules/@koromix/**'] }, nsis: { artifactName: file + '-windows.${ext}', oneClick: true, perMachine: false, deleteAppDataOnUninstall: false },
};
