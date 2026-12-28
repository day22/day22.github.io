// GitHub Pages only serves files that exist, so give every page besides the
// home page its own copy of index.html. Without it, opening or refreshing
// aidanday.com/scenes would show a 404.
const { copyFileSync, mkdirSync } = require('fs');
const { join } = require('path');

const build = join(__dirname, '..', 'build');

['scenes'].forEach((page) => {
  mkdirSync(join(build, page), { recursive: true });
  copyFileSync(join(build, 'index.html'), join(build, page, 'index.html'));
});
