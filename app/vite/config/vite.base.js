const fs = require('fs');
const glob = require('glob');
const path = require('path');
const vue = require('@vitejs/plugin-vue');
const elpisTplPlugin = require('../plugins/elpis-tpl-plugin');
const elpisCjsPlugin = require('../plugins/elpis-cjs-plugin');

function scanEntries() {
  const glob1 = path.resolve(__dirname, '../../pages/**/entry.*.js');
  const glob2 = path.resolve(process.cwd(), './app/pages/**/entry.*.js');
  const allEntries = {};

  function handleFile(file) {
    const entryName = path.basename(file, '.js');
    allEntries[entryName] = file;
  }

  glob.sync(glob1).forEach(handleFile);
  glob.sync(glob2).forEach(handleFile);

  return allEntries;
}

function resolveAlias() {
  const blankModulePath = path.resolve(__dirname, '../libs/blank.js');

  const bussinessDashboardConfigRouterPath = path.resolve(
    process.cwd(),
    './app/pages/dashboard/router.js',
  );
  const bussinessComponentConfig = path.resolve(
    process.cwd(),
    './app/pages/dashboard/complex-view/schema-view/components/component-config.js',
  );
  const bussinessFormItemConfig = path.resolve(
    process.cwd(),
    './app/pages/widgets/schema-form/form-item-config.js',
  );
  const bussinessSearchItemConfig = path.resolve(
    process.cwd(),
    './app/pages/widgets/schema-search-bar/schema-item-config.js',
  );

  return {
    vue: require.resolve('vue'),
    '@babel/runtime/helpers/asyncToGenerator': require.resolve(
      '@babel/runtime/helpers/asyncToGenerator',
    ),
    '@babel/runtime/regenerator': require.resolve('@babel/runtime/regenerator'),

    $elipsPages: path.resolve(__dirname, '../../pages'),
    $elipsCommon: path.resolve(__dirname, '../../pages/common'),
    $elipsCurl: path.resolve(__dirname, '../../pages/common/curl.js'),
    $elipsUtils: path.resolve(__dirname, '../../pages/common/utils.js'),
    $elipsWidgets: path.resolve(__dirname, '../../pages/widgets'),
    $elipsHeaderContainer: path.resolve(
      __dirname,
      '../../pages/widgets/header-container/header-container.vue',
    ),
    $elipsSiderContainer: path.resolve(
      __dirname,
      '../../pages/widgets/sider-container/sider-container.vue',
    ),
    $elipsSchemaTable: path.resolve(
      __dirname,
      '../../pages/widgets/schema-table/schema-table.vue',
    ),
    $elipsSchemaForm: path.resolve(
      __dirname,
      '../../pages/widgets/schema-form/schema-form.vue',
    ),
    $elipsSchemaSearchBar: path.resolve(
      __dirname,
      '../../pages/widgets/schema-search-bar/schema-item-config.js',
    ),
    $elipsStore: path.resolve(__dirname, '../../pages/store'),
    $elipsBoot: path.resolve(__dirname, '../../pages/boot.js'),

    $bussinessDashboardConfigRouterPath: fs.existsSync(bussinessDashboardConfigRouterPath)
      ? bussinessDashboardConfigRouterPath
      : blankModulePath,
    $bussinessComponentConfig: fs.existsSync(bussinessComponentConfig)
      ? bussinessComponentConfig
      : blankModulePath,
    $bussinessFormItemConfig: fs.existsSync(bussinessFormItemConfig)
      ? bussinessFormItemConfig
      : blankModulePath,
    $bussinessSearchItemConfig: fs.existsSync(bussinessSearchItemConfig)
      ? bussinessSearchItemConfig
      : blankModulePath,
  };
}

function splitPackageId(source) {
  const parts = source.split('/');
  if (source.startsWith('@')) {
    return {
      name: parts.slice(0, 2).join('/'),
      subpath: parts.slice(2).join('/'),
    };
  }
  return {
    name: parts[0],
    subpath: parts.slice(1).join('/'),
  };
}

function existingFile(base) {
  const candidates = [
    base,
    `${base}.mjs`,
    `${base}.js`,
    `${base}.css`,
    `${base}.vue`,
    `${base}.json`,
    path.join(base, 'index.mjs'),
    path.join(base, 'index.js'),
  ];
  return candidates.find(file => fs.existsSync(file) && fs.statSync(file).isFile()) || null;
}

function findPackageDir(name, importer) {
  const starts = [];
  if (importer) {
    starts.push(path.dirname(importer.split('?')[0]));
  }
  starts.push(path.resolve(__dirname, '../../..'));
  starts.push(process.cwd());

  for (const start of starts) {
    let dir = start;
    while (dir !== path.dirname(dir)) {
      const candidate = path.join(dir, 'node_modules', name);
      if (fs.existsSync(path.join(candidate, 'package.json'))) {
        return candidate;
      }
      dir = path.dirname(dir);
    }
  }
  return null;
}

function resolvePackageEntry(pkgDir) {
  const pkg = JSON.parse(fs.readFileSync(path.join(pkgDir, 'package.json'), 'utf8'));
  const exp = pkg.exports && pkg.exports['.'];
  let entry = null;
  if (typeof exp === 'string') {
    entry = exp;
  } else if (exp && typeof exp === 'object') {
    entry = exp.import || exp.module || exp.default || exp.require;
    if (entry && typeof entry === 'object') {
      entry = entry.default || entry.import || entry.require;
    }
  }
  entry = entry || pkg.module || pkg.main || 'index.js';
  return existingFile(path.resolve(pkgDir, entry)) || path.resolve(pkgDir, entry);
}

function resolveFrameworkPackages() {
  return {
    name: 'elpis-resolve-framework-packages',
    async resolveId(source, importer, options) {
      if (!source || source.startsWith('.') || source.startsWith('/') || source.startsWith('\0') || source.startsWith('$')) {
        return null;
      }

      try {
        const resolved = await this.resolve(source, importer, {
          ...options,
          skipSelf: true,
        });
        if (resolved) {
          return resolved;
        }
      } catch (e) {}

      const { name, subpath } = splitPackageId(source);
      if (!name) {
        return null;
      }
      const pkgDir = findPackageDir(name, importer);
      if (!pkgDir) {
        return null;
      }
      if (!subpath) {
        return resolvePackageEntry(pkgDir);
      }
      return existingFile(path.resolve(pkgDir, subpath));
    },
  };
}

const allEntries = scanEntries();

const baseConfig = {
  plugins: [elpisCjsPlugin(), vue(), elpisTplPlugin(), resolveFrameworkPackages()],
  css: {
    preprocessorOptions: {
      less: {
        // less-loader 默认把 relativeUrls 打开，url() 相对当前 less 文件解析
        relativeUrls: true,
      },
    },
  },
  build: {
    rollupOptions: {
      input: allEntries,
    },
  },
  resolve: {
    alias: resolveAlias(),
    dedupe: ['vue', 'element-plus'],
    extensions: ['.js', '.vue', '.less', '.css'],
  },
  server: {
    fs: {
      allow: [
        path.resolve(process.cwd()),
        path.resolve(__dirname, '../../..'),
      ],
    },
  },
};

module.exports = {
  allEntries,
  baseConfig,
};
