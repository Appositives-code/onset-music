// The app's name, id and repository. brand.json is the one place to change them.
const brand = { ...require('../../brand.json') };
try { Object.assign(brand, require('../brand.gen.json')); } catch {} // written by the build with the real repository
module.exports = brand;
