// The merging library only checks that it runs on a Mac because it needs lipo, which bin/lipo stands in for.
Object.defineProperty(process, 'platform', { value: 'darwin' }); const W = process.env.MAC_WORK, N = require('../../brand.json').name;
require('@electron/universal').makeUniversalApp({ x64AppPath: `${W}/out/mac/${N}.app`, arm64AppPath: `${W}/out/mac-arm64/${N}.app`, outAppPath: `${W}/u/${N}.app`, force: true }).catch(e => { console.error(e); process.exit(1); });
