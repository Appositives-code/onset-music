// Both Mac versions as plain folders; build.sh merges, signs and packs them.
const c = require('../../electron-builder.config.js');
module.exports = { ...c, directories: { ...c.directories, output: process.env.MAC_WORK + '/out' }, mac: { ...c.mac, identity: null, target: [{ target: 'dir', arch: ['arm64', 'x64'] }] } };
