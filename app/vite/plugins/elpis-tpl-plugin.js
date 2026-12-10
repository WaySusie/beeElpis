const fs = require('fs');
const path = require('path');

const DEV = 'http://127.0.0.1:9002';
const PROD_PUBLIC_PATH = '/dist/prod/';

function toEntryModulePath(file) {
  const relative = path.relative(process.cwd(), file).split(path.sep).join('/');
  if (!relative.startsWith('..')) {
    return `/${relative}`;
  }
  const absolute = path.resolve(file).split(path.sep).join('/');
  return `/@fs${absolute.startsWith('/') ? absolute : `/${absolute}`}`;
}

function writeDevTpls(allEntries) {
  const templatePath = path.resolve(__dirname, '../../view/entry.tpl');
  const template = fs.readFileSync(templatePath, 'utf-8');
  const distDir = path.resolve(process.cwd(), './app/public/dist');

  fs.mkdirSync(distDir, { recursive: true });

  Object.entries(allEntries).forEach(([entryName, file]) => {
    const entryModulePath = toEntryModulePath(file);
    const scripts = [
      `<script type="module" src="${DEV}/@vite/client"></script>`,
      `<script type="module" src="${DEV}${entryModulePath}"></script>`,
    ].join('\n');

    const html = template.includes('</body>')
      ? template.replace('</body>', `${scripts}\n</body>`)
      : `${template}\n${scripts}\n`;

    fs.writeFileSync(path.join(distDir, `${entryName}.tpl`), html, 'utf-8');
  });
}

function collectEntryChunks(bundle, fileName, seen = new Set()) {
  if (!fileName || seen.has(fileName)) {
    return [];
  }
  seen.add(fileName);
  const item = bundle[fileName];
  if (!item || item.type !== 'chunk') {
    return [];
  }

  const chunks = [];
  (item.imports || []).forEach(imported => {
    chunks.push(...collectEntryChunks(bundle, imported, seen));
  });
  chunks.push(item);
  return chunks;
}

function collectEntryCss(chunks) {
  const cssFiles = [];
  const seen = new Set();
  chunks.forEach(chunk => {
    const importedCss = chunk.viteMetadata && chunk.viteMetadata.importedCss;
    if (!importedCss) {
      return;
    }
    Array.from(importedCss).forEach(cssFile => {
      if (!seen.has(cssFile)) {
        seen.add(cssFile);
        cssFiles.push(cssFile);
      }
    });
  });
  return cssFiles;
}

function writeProdTpls(allEntries, bundle) {
  const templatePath = path.resolve(__dirname, '../../view/entry.tpl');
  const template = fs.readFileSync(templatePath, 'utf-8');
  const distDir = path.resolve(process.cwd(), './app/public/dist');

  fs.mkdirSync(distDir, { recursive: true });

  Object.keys(allEntries).forEach(entryName => {
    const entryChunk = Object.values(bundle).find(
      item => item.type === 'chunk' && item.isEntry && item.name === entryName,
    );
    const chunks = entryChunk ? collectEntryChunks(bundle, entryChunk.fileName) : [];
    const cssFiles = collectEntryCss(chunks);

    const links = cssFiles
      .map(cssFile => `<link rel="stylesheet" href="${PROD_PUBLIC_PATH}${cssFile}">`)
      .join('\n');
    const scripts = chunks
      .filter(chunk => chunk.fileName.startsWith('js/'))
      .map(chunk => {
        const chunkFile = chunk.fileName.replace(/^js\//, '');
        return `<script type="module" src="${PROD_PUBLIC_PATH}js/${chunkFile}" crossorigin></script>`;
      })
      .join('\n');

    let html = template;
    if (links) {
      html = html.includes('</head>')
        ? html.replace('</head>', `${links}\n</head>`)
        : `${links}\n${html}`;
    }
    html = html.includes('</body>')
      ? html.replace('</body>', `${scripts}\n</body>`)
      : `${html}\n${scripts}\n`;

    fs.writeFileSync(path.join(distDir, `${entryName}.tpl`), html, 'utf-8');
  });
}

function elpisTplPlugin() {
  return {
    name: 'elpis-tpl-plugin',
    configureServer() {
      const { allEntries } = require('../config/vite.base.js');
      writeDevTpls(allEntries);
    },
    generateBundle(options, bundle) {
      const { allEntries } = require('../config/vite.base.js');
      writeProdTpls(allEntries, bundle);
    },
  };
}

module.exports = elpisTplPlugin;
