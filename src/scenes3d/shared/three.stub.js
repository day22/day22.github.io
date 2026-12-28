// Stands in for three.js in tests only (see "jest" in package.json). The test
// runner cannot read the real one, and has no WebGL to draw with: scenes fail to
// start there and show their still picture, as they would in an old browser.
module.exports = {};
