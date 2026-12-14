import type Hexo from '../../hexo';
import Promise from 'bluebird';
import { createReadStream, exists } from 'hexo-fs';
import type { CodeSchema } from '../../types';
import type Document from 'warehouse/dist/document';

interface CodeData {
  modified: boolean;
  data: () => any;
}

function codeGenerator(this: Hexo): Promise<any[]> {
  return Promise.filter(this.model('Code').toArray(), (code: Document<CodeSchema>) => exists(code.source).tap(exist => {
    if (!exist) return code.remove();
  })).map((code: Document<CodeSchema>) => {
    const { path } = code;
    const data: CodeData = {
      modified: code.modified,
      data: () => createReadStream(code.source)
    };

    return { path, data };
  });

}

export = codeGenerator;
