import { htmlTag, url_for } from 'hexo-util';
import moize from 'moize';
import type { LocalsType } from '../../types';

function addExtension(path: string) {
  const suffixIndex = path.search(/[?#]/);
  const base = suffixIndex === -1 ? path : path.slice(0, suffixIndex);
  if (base.endsWith('.js')) return path;
  return suffixIndex === -1 ? `${path}.js` : `${base}.js${path.slice(suffixIndex)}`;
}

let relative_link = true;
function jsHelper(this: LocalsType, ...args: any[]) {
  let result = '\n';

  relative_link = this.config.relative_link;

  args.flat(Infinity).forEach(item => {
    if (typeof item === 'string' || item instanceof String) {
      const path = addExtension(item as string);
      result += `<script src="${url_for.call(this, path)}"></script>\n`;
    } else {
      const newItem = { ...item };
      // Custom attributes
      newItem.src = addExtension(url_for.call(this, newItem.src));
      result += htmlTag('script', newItem, '') + '\n';
    }
  });
  return result;
}

export = moize(jsHelper, {
  maxSize: 10,
  isDeepEqual: true,
  updateCacheForKey() {
    return relative_link;
  }
});
