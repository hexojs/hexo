import { join } from 'path';
import { mkdirs, rmdir, unlink, writeFile } from 'hexo-fs';
import { readStream } from '../../util';
import Hexo from '../../../lib/hexo';
import codeGenerator from '../../../lib/plugins/generator/code';
import defaults from '../../../lib/hexo/default_config';
import chai from 'chai';
const should = chai.should();
type CodeParams = Parameters<typeof codeGenerator>
type CodeReturn = ReturnType<typeof codeGenerator>

function readStreamBuffer(stream): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];

    stream.on('data', chunk => {
      chunks.push(Buffer.from(chunk));
    }).on('end', () => {
      resolve(Buffer.concat(chunks));
    }).on('error', reject);
  });
}

describe('code', () => {
  const hexo = new Hexo(join(__dirname, 'code_test'), {silent: true});
  const generator: (...args: CodeParams) => CodeReturn = codeGenerator.bind(hexo);
  const Code = hexo.model('Code');
  const codeDir = defaults.code_dir;

  before(async () => {
    await mkdirs(hexo.base_dir);
    await hexo.init();
  });

  after(() => rmdir(hexo.base_dir));

  it('renderable', async () => {
    const path = 'test.j2';
    const source = join(hexo.base_dir, defaults.source_dir, defaults.code_dir, path);
    const content = '{{ 1 }}';

    await Promise.all([
      Code.insert({
        _id: `${defaults.source_dir}/${codeDir}/${path}`,
        slug: `${codeDir}/${path}`,
        path: `${codeDir}/${path}`,
        content
      }),
      writeFile(source, content)
    ]);
    const data = await generator();
    const item = data.find(d => d.path === `${codeDir}/${path}`);
    should.exist(item);
    item.path.should.eql(`${codeDir}/${path}`);
    item.data.modified.should.be.true;

    const result = await readStream(await item.data.data());
    result.should.eql(content);

    await Promise.all([
      Code.removeById(`${defaults.source_dir}/${codeDir}/${path}`),
      unlink(source)
    ]);
  });

  it('not renderable', async () => {
    const path = 'test.txt';
    const source = join(hexo.base_dir, defaults.source_dir, defaults.code_dir, path);
    const content = 'test content';

    await Promise.all([
      Code.insert({
        _id: `${defaults.source_dir}/${codeDir}/${path}`,
        slug: `${codeDir}/${path}`,
        path: `${codeDir}/${path}`,
        content
      }),
      writeFile(source, content)
    ]);
    const data = await generator();
    const item = data.find(d => d.path === `${codeDir}/${path}`);
    should.exist(item);
    item.path.should.eql(`${codeDir}/${path}`);
    item.data.modified.should.be.true;

    const result = await readStream(await item.data.data());
    result.should.eql(content);

    await Promise.all([
      Code.removeById(`${defaults.source_dir}/${codeDir}/${path}`),
      unlink(source)
    ]);
  });

  it('preserve raw file bytes', async () => {
    const path = 'test.png';
    const source = join(hexo.base_dir, defaults.source_dir, defaults.code_dir, path);
    const content = Buffer.from([
      0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
      0xEF, 0xBB, 0xBF, 0xE9, 0x0D, 0x0A, 0x00
    ]);

    await Promise.all([
      Code.insert({
        _id: `${defaults.source_dir}/${codeDir}/${path}`,
        slug: `${codeDir}/${path}`,
        path: `${codeDir}/${path}`,
        content: content.toString('utf8')
      }),
      writeFile(source, content)
    ]);
    const data = await generator();
    const item = data.find(d => d.path === `${codeDir}/${path}`);
    should.exist(item);
    item.path.should.eql(`${codeDir}/${path}`);
    item.data.modified.should.be.true;

    const result = await readStreamBuffer(await item.data.data());
    result.equals(content).should.be.true;

    await Promise.all([
      Code.removeById(`${defaults.source_dir}/${codeDir}/${path}`),
      unlink(source)
    ]);
  });

  it('remove codes which does not exist', async () => {
    const path = 'test.js';

    await Code.insert({
      _id: `${defaults.source_dir}/${codeDir}/${path}`,
      slug: `${codeDir}/${path}`,
      path: `${codeDir}/${path}`
    });
    await generator();
    should.not.exist(Code.findById(`${defaults.source_dir}/${codeDir}/${path}`));
  });

  it('don\'t remove extension name', async () => {
    const path = 'test.min.js';
    const source = join(hexo.base_dir, defaults.source_dir, defaults.code_dir, path);

    await Promise.all([
      Code.insert({
        _id: `${defaults.source_dir}/${codeDir}/${path}`,
        slug: `${codeDir}/${path}`,
        path: `${codeDir}/${path}`
      }),
      writeFile(source, '')
    ]);
    const data = await generator();
    const item = data.find(d => d.path === `${codeDir}/${path}`);
    should.exist(item);
    item.path.should.eql(`${codeDir}/${path}`);

    await Promise.all([
      Code.removeById(`${defaults.source_dir}/${codeDir}/${path}`),
      unlink(source)
    ]);
  });
});
