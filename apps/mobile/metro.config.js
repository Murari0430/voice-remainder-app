const path = require('path');
const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

const projectRoot = __dirname;
const monorepoRoot = path.resolve(projectRoot, '../..');

/**
 * Metro configuration — monorepo watch folders (aligned with ratham-employee-app Metro setup).
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const monorepoNodeModules = path.resolve(monorepoRoot, 'node_modules');

const config = {
  watchFolders: [monorepoRoot],
  resolver: {
    nodeModulesPaths: [
      path.resolve(projectRoot, 'node_modules'),
      monorepoNodeModules,
    ],
    disableHierarchicalLookup: true,
    // Hoisted workspace deps (e.g. datetimepicker) live at repo root only.
    extraNodeModules: new Proxy(
      {},
      {
        get: (_, name) => path.join(monorepoNodeModules, String(name)),
      },
    ),
  },
};

module.exports = mergeConfig(getDefaultConfig(projectRoot), config);