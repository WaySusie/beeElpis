function elpisCjsPlugin() {
  return {
    name: 'elpis-cjs-plugin',
    enforce: 'pre',
    transform(code, id) {
      const file = id.split('?')[0];
      if (file.includes('node_modules')) {
        return null;
      }
      if (!/\.(js|vue)$/.test(file)) {
        return null;
      }
      if (!/\brequire\s*\(|\bmodule\.exports\b/.test(code)) {
        return null;
      }

      const imports = [];
      let next = code.replace(
        /(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*require\(\s*['"]([^'"]+)['"]\s*\)\s*;?/g,
        (_, name, source) => {
          imports.push(`import ${name} from ${JSON.stringify(source)};`);
          return '';
        },
      );
      next = next.replace(
        /(?:const|let|var)\s+\{([^}]+)\}\s*=\s*require\(\s*['"]([^'"]+)['"]\s*\)\s*;?/g,
        (_, names, source) => {
          imports.push(`import { ${names} } from ${JSON.stringify(source)};`);
          return '';
        },
      );
      next = next.replace(/module\.exports\s*=\s*/g, 'export default ');

      if (imports.length) {
        next = `${imports.join('\n')}\n${next}`;
      }
      if (next === code) {
        return null;
      }
      return { code: next, map: null };
    },
  };
}

module.exports = elpisCjsPlugin;
