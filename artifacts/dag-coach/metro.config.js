const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Prevent Metro from watching jest/istanbul temp directories that are created
// and immediately deleted during test runs, which causes ENOENT watch errors.
config.watchFolders = config.watchFolders ?? [];
config.resolver = {
  ...config.resolver,
  blockList: [
    /.*_tmp_\d+.*/,
    /.*istanbul-lib-source-maps_tmp.*/,
  ],
};

module.exports = config;
