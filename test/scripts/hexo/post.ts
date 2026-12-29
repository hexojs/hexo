import { join } from 'path';
import moment from 'moment';
import { readFile, mkdirs, unlink, rmdir, writeFile, exists, stat, listDir } from 'hexo-fs';
import { spy, useFakeTimers, stub } from 'sinon';
import { parse as yfm } from 'hexo-front-matter';
import { expected, content, expected_disable_nunjucks, content_for_issue_3346, expected_for_issue_3346, content_for_issue_4460 } from '../../fixtures/post_render';
import { highlight, deepMerge } from 'hexo-util';
import Hexo from '../../../lib/hexo';
import chai from 'chai';
import Bluebird from 'bluebird';
const should = chai.should();
const escapeSwigTag = str => str.replace(/{/g, '&#123;').replace(/}/g, '&#125;');

describe('Post', () => {
  const hexo = new Hexo(join(__dirname, 'post_test'));
  require('../../../lib/plugins/highlight/')(hexo);
  const { post } = hexo;
  const now = Date.now();
  let clock;
  let defaultCfg = {};

  before(async () => {
    clock = useFakeTimers(now);

    await mkdirs(hexo.base_dir);
    await hexo.init();

    // Load marked renderer for testing
    await hexo.loadPlugin(require.resolve('hexo-renderer-marked'));
    await hexo.scaffold.set('post', [
      '---',
      'title: {{ title }}',
      'date: {{ date }}',
      'tags:',
      '---'
    ].join('\n'));
    await hexo.scaffold.set('draft', [
      '---',
      'title: {{ title }}',
      'tags:',
      '---'
    ].join('\n'));

    defaultCfg = JSON.parse(JSON.stringify(hexo.config));
  });

  after(() => {
    clock.restore();
    return rmdir(hexo.base_dir);
  });

  afterEach(() => {
    hexo.config = JSON.parse(JSON.stringify(defaultCfg));
  });

  it('create()', async () => {
    const path = join(hexo.source_dir, '_posts', 'Hello-World.md');
    const date = moment(now);
    const listener = spy();

    const content = [
      '---',
      'title: Hello World',
      'date: ' + date.format('YYYY-MM-DD HH:mm:ss'),
      'tags:',
      '---'
    ].join('\n') + '\n';

    hexo.once('new', listener);

    const result = await post.create({
      title: 'Hello World'
    });
    result.path.should.eql(path);
    result.content.should.eql(content);
    listener.calledOnce.should.be.true;

    const data = await readFile(path);
    data.should.eql(content);
    await unlink(path);
  });

  it('create() - slug', async () => {
    const path = join(hexo.source_dir, '_posts', 'foo.md');
    const date = moment(now);

    const content = [
      '---',
      'title: Hello World',
      'date: ' + date.format('YYYY-MM-DD HH:mm:ss'),
      'tags:',
      '---'
    ].join('\n') + '\n';

    const result = await post.create({
      title: 'Hello World',
      slug: 'foo'
    });
    result.path.should.eql(path);
    result.content.should.eql(content);

    const data = await readFile(path);
    data.should.eql(content);
    await unlink(path);
  });

  it('create() - filename_case', async () => {
    hexo.config.filename_case = 1;

    const path = join(hexo.source_dir, '_posts', 'hello-world.md');
    const date = moment(now);

    const content = [
      '---',
      'title: Hello World',
      'date: ' + date.format('YYYY-MM-DD HH:mm:ss'),
      'tags:',
      '---'
    ].join('\n') + '\n';

    const result = await post.create({
      title: 'Hello World'
    });
    result.path.should.eql(path);
    result.content.should.eql(content);

    const data = await readFile(path);
    data.should.eql(content);
    await unlink(path);
  });

  it('create() - layout', async () => {
    const path = join(hexo.source_dir, '_posts', 'Hello-World.md');
    const date = moment(now);

    const content = [
      '---',
      'layout: photo',
      'title: Hello World',
      'date: ' + date.format('YYYY-MM-DD HH:mm:ss'),
      'tags:',
      '---'
    ].join('\n') + '\n';

    const result = await post.create({
      title: 'Hello World',
      layout: 'photo'
    });
    result.path.should.eql(path);
    result.content.should.eql(content);

    const data = await readFile(path);
    data.should.eql(content);
    await unlink(path);
  });

  it('create() - extra data', async () => {
    const path = join(hexo.source_dir, '_posts', 'Hello-World.md');
    const date = moment(now);

    const content = [
      '---',
      'title: Hello World',
      'foo: bar',
      'date: ' + date.format('YYYY-MM-DD HH:mm:ss'),
      'tags:',
      '---'
    ].join('\n') + '\n';

    const result = await post.create({
      title: 'Hello World',
      foo: 'bar'
    });
    result.path.should.eql(path);
    result.content.should.eql(content);

    const data = await readFile(path);
    data.should.eql(content);
    await unlink(path);
  });

  it('create() - rename if target existed', async () => {
    const path = join(hexo.source_dir, '_posts', 'Hello-World-1.md');

    await post.create({
      title: 'Hello World'
    });
    const result = await post.create({
      title: 'Hello World'
    });
    result.path.should.eql(path);
    const exist = await exists(path);
    exist.should.be.true;

    await Promise.all([
      unlink(path),
      unlink(join(hexo.source_dir, '_posts', 'Hello-World.md'))
    ]);
  });

  it('create() - replace existing files', async () => {
    const path = join(hexo.source_dir, '_posts', 'Hello-World.md');

    await post.create({
      title: 'Hello World'
    });
    const result = await post.create({
      title: 'Hello World'
    }, true);
    result.path.should.eql(path);
    await unlink(path);
  });

  it('create() - asset folder', async () => {
    const path = join(hexo.source_dir, '_posts', 'Hello-World');

    hexo.config.post_asset_folder = true;

    await post.create({
      title: 'Hello World'
    });
    const stats = await stat(path);
    stats.isDirectory().should.be.true;
    await unlink(path + '.md');
  });

  it('create() - page', async () => {
    const path = join(hexo.source_dir, 'Hello-World/index.md');
    hexo.config.post_asset_folder = true;
    const result = await post.create({
      title: 'Hello World',
      layout: 'page'
    });
    result.path.should.eql(path);

    try {
      await stat(join(hexo.source_dir, 'Hello-World/index'));
      should.fail();
    } catch (err) {
      err.code.should.eql('ENOENT');
    } finally {
      await unlink(path);
    }
  });

  it('create() - follow the separator style in the scaffold', async () => {
    const scaffold = [
      '---',
      'title: {{ title }}',
      '---'
    ].join('\n');

    await hexo.scaffold.set('test', scaffold);
    const result = await post.create({
      title: 'Hello World',
      layout: 'test'
    });
    result.content.should.eql([
      '---',
      'title: Hello World',
      '---'
    ].join('\n') + '\n');

    await Promise.all([
      unlink(result.path),
      hexo.scaffold.remove('test')
    ]);
  });

  // #4511
  it('create() - avoid quote if unnecessary', async () => {
    const scaffold = [
      '---',
      'title: {{ title }}',
      '---'
    ].join('\n');

    await hexo.scaffold.set('test', scaffold);
    const result = await post.create({
      title: 'Hello World',
      layout: 'test'
    });

    const data = await readFile(result.path);
    data.should.eql([
      '---',
      'title: Hello World',
      '---'
    ].join('\n') + '\n');

    await Promise.all([
      unlink(result.path),
      hexo.scaffold.remove('test')
    ]);
  });

  // #4511
  it('create() - wrap with quote when necessary', async () => {
    const scaffold = [
      '---',
      'title: {{ title }}',
      '---'
    ].join('\n');

    await hexo.scaffold.set('test', scaffold);
    const result = await post.create({
      title: 'Hello: World',
      layout: 'test'
    });

    const data = await readFile(result.path);
    data.should.eql([
      '---',
      'title: \'Hello: World\'',
      '---'
    ].join('\n') + '\n');

    await Promise.all([
      unlink(result.path),
      hexo.scaffold.remove('test')
    ]);
  });

  // #4511
  it('create() - wrap with quote when necessary - yaml tag', async () => {
    const scaffold = [
      '---',
      'title: {{ title }}',
      '---'
    ].join('\n');

    await hexo.scaffold.set('test', scaffold);
    const result = await post.create({
      // https://github.com/nodeca/js-yaml#supported-yaml-types
      title: '!!js/regexp /pattern/gim',
      layout: 'test'
    });

    const data = await readFile(result.path);
    data.should.eql([
      '---',
      'title: \'!!js/regexp /pattern/gim\'',
      '---'
    ].join('\n') + '\n');

    await Promise.all([
      unlink(result.path),
      hexo.scaffold.remove('test')
    ]);
  });

  it('create() - JSON front-matter', async () => {
    const scaffold = [
      '"title": {{ title }}',
      ';;;'
    ].join('\n');

    await hexo.scaffold.set('test', scaffold);
    const result = await post.create({
      title: 'Hello World',
      layout: 'test',
      lang: 'en'
    });
    result.content.should.eql([
      '"title": "Hello World",',
      '"lang": "en"',
      ';;;'
    ].join('\n') + '\n');

    await Promise.all([
      unlink(result.path),
      hexo.scaffold.remove('test')
    ]);
  });

  // #1100
  it('create() - non-string title', async () => {
    const path = join(hexo.source_dir, '_posts', '12345.md');

    const result = await post.create({
      title: 12345
    });
    result.path.should.eql(path);
    await unlink(path);
  });

  it('create() - escape title', async () => {
    const data = await post.create({
      title: 'Foo: Bar'
    });
    data.content.should.eql([
      // js-yaml use single-quotation for dumping since 3.3
      '---',
      'title: \'Foo: Bar\'',
      'date: ' + moment(now).format('YYYY-MM-DD HH:mm:ss'),
      'tags:',
      '---'
    ].join('\n') + '\n');
    await unlink(data.path);
  });

  it('create() - with content', async () => {
    const path = join(hexo.source_dir, '_posts', 'Hello-World.md');
    const date = moment(now);

    const content = [
      '---',
      'title: Hello World',
      'date: ' + date.format('YYYY-MM-DD HH:mm:ss'),
      'tags:',
      '---',
      '',
      'Hello hexo'
    ].join('\n');

    const result = await post.create({
      title: 'Hello World',
      content: 'Hello hexo'
    });
    result.path.should.eql(path);
    result.content.should.eql(content);

    const data = await readFile(path);
    data.should.eql(content);
    await unlink(path);
  });

  it('create() - with callback', done => {
    const path = join(hexo.source_dir, '_posts', 'Hello-World.md');
    const date = moment(now);

    const content = [
      '---',
      'title: Hello World',
      'date: ' + date.format('YYYY-MM-DD HH:mm:ss'),
      'tags:',
      '---'
    ].join('\n') + '\n';

    post.create({ title: 'Hello World' }, (err, post) => {
      if (err) {
        done(err);
        return;
      }
      try {
        post.path.should.eql(path);
        post.content.should.eql(content);
        readFile(path).asCallback((err, data: any) => {
          if (err) {
            done(err);
            return;
          }
          try {
            data.should.eql(content);
            unlink(path).asCallback(done);
          } catch (e) {
            done(e);
          }
        });
      } catch (e) {
        done(e);
      }
    });
  });

  it('publish()', async () => {
    const path = join(hexo.source_dir, '_posts', 'Hello-World.md');
    const date = moment(now);

    const content = [
      '---',
      'title: Hello World',
      'date: ' + date.format('YYYY-MM-DD HH:mm:ss'),
      'tags:',
      '---'
    ].join('\n') + '\n';

    const data = await post.create({
      title: 'Hello World',
      layout: 'draft'
    });
    const draftPath = data.path;
    const result = await post.publish({
      slug: 'Hello-World'
    });
    result.path.should.eql(path);
    result.content.should.eql(content);

    const exist = await exists(draftPath);
    exist.should.be.false;

    const newdata = await readFile(path);
    newdata.should.eql(content);

    await unlink(path);
  });

  // #1821
  it('publish() - full filename in a subdirectory', async () => {
    const draftDir = join(hexo.source_dir, '_drafts', 'nested-publish');
    const draftPath = join(draftDir, 'Issue-1821.mkd');
    const path = join(hexo.source_dir, '_posts', 'Issue-1821.md');

    await writeFile(draftPath, [
      '---',
      'title: Issue 1821',
      '---',
      'content'
    ].join('\n'));

    const result = await post.publish({
      slug: 'nested-publish/Issue-1821.mkd'
    });

    result.path.should.eql(path);
    (await exists(draftPath)).should.be.false;

    await unlink(path);
    await rmdir(draftDir);
  });

  it('publish() - does not match a filename prefix', async () => {
    const draftPath = join(hexo.source_dir, '_drafts', 'Issue-1821-prefix.md');
    const otherDraftPath = join(hexo.source_dir, '_drafts', 'Issue-1821-prefix-extra.md');
    const path = join(hexo.source_dir, '_posts', 'Issue-1821-prefix.md');
    const content = '---\ntitle: Issue 1821\n---\n';

    await Promise.all([
      writeFile(draftPath, content),
      writeFile(otherDraftPath, content)
    ]);

    await post.publish({ slug: 'Issue-1821-prefix' });

    (await exists(draftPath)).should.be.false;
    (await exists(otherDraftPath)).should.be.true;

    await Promise.all([
      unlink(otherDraftPath),
      unlink(path)
    ]);
  });

  it('publish() - rejects an ambiguous filename without an extension', async () => {
    const markdownPath = join(hexo.source_dir, '_drafts', 'Issue-1821-ambiguous.md');
    const mkdPath = join(hexo.source_dir, '_drafts', 'Issue-1821-ambiguous.mkd');
    const content = '---\ntitle: Issue 1821\n---\n';
    let error: Error | undefined;

    await Promise.all([
      writeFile(markdownPath, content),
      writeFile(mkdPath, content)
    ]);

    try {
      await post.publish({ slug: 'Issue-1821-ambiguous' });
    } catch (err) {
      error = err as Error;
    }

    should.exist(error);
    error!.message.should.eql('Draft "Issue-1821-ambiguous" is ambiguous. Please specify the full filename: Issue-1821-ambiguous.md, Issue-1821-ambiguous.mkd.');

    await Promise.all([
      unlink(markdownPath),
      unlink(mkdPath)
    ]);
  });

  it('publish() - layout', async () => {
    const path = join(hexo.source_dir, '_posts', 'Hello-World.md');
    const date = moment(now);

    const content = [
      '---',
      'layout: photo',
      'title: Hello World',
      'date: ' + date.format('YYYY-MM-DD HH:mm:ss'),
      'tags:',
      '---'
    ].join('\n') + '\n';

    await post.create({
      title: 'Hello World',
      layout: 'draft'
    });
    const result = await post.publish({
      slug: 'Hello-World',
      layout: 'photo'
    });
    result.path.should.eql(path);
    result.content.should.eql(content);

    const data = await readFile(path);
    data.should.eql(content);

    await unlink(path);
  });

  it('publish() - rename if target existed', async () => {
    const paths = [join(hexo.source_dir, '_posts', 'Hello-World-1.md')];

    const result = await Promise.all([
      post.create({ title: 'Hello World', layout: 'draft' }),
      post.create({ title: 'Hello World' })
    ]);
    paths.push(result[1].path);

    const data = await post.publish({
      slug: 'Hello-World'
    });
    data.path.should.eql(paths[0]);

    for (const path of paths) {
      await unlink(path);
    }
  });

  it('publish() - replace existing files', async () => {
    const path = join(hexo.source_dir, '_posts', 'Hello-World.md');

    await Promise.all([
      post.create({ title: 'Hello World', layout: 'draft' }),
      post.create({ title: 'Hello World' })
    ]);
    const data = await post.publish({
      slug: 'Hello-World'
    }, true);
    data.path.should.eql(path);
    await unlink(path);
  });

  it('publish() - asset folder', async () => {
    const assetDir = join(hexo.source_dir, '_drafts', 'Hello-World');
    const newAssetDir = join(hexo.source_dir, '_posts', 'Hello-World');
    hexo.config.post_asset_folder = true;

    await post.create({
      title: 'Hello World',
      layout: 'draft'
    });
    // Put some files into the asset folder
    await Promise.all([
      writeFile(join(assetDir, 'a.txt'), 'a'),
      writeFile(join(assetDir, 'b.txt'), 'b')
    ]);
    const result = await post.publish({
      slug: 'Hello-World'
    });

    const exist = await exists(assetDir);
    exist.should.be.false;
    const files = await listDir(newAssetDir);
    files.should.have.members(['a.txt', 'b.txt']);

    await unlink(result.path);

    await rmdir(newAssetDir);
  });

  // #5476
  it('publish() - filename with spaces and asset folder', async () => {
    const draftPath = join(hexo.source_dir, '_drafts', 'space file test.md');
    const assetDir = join(hexo.source_dir, '_drafts', 'space file test');
    const path = join(hexo.source_dir, '_posts', 'space-file-test.md');
    const newAssetDir = join(hexo.source_dir, '_posts', 'space-file-test');
    hexo.config.post_asset_folder = true;

    await Promise.all([
      writeFile(draftPath, [
        '---',
        'title: Space File Test',
        '---',
        'content'
      ].join('\n')),
      writeFile(join(assetDir, 'a.txt'), 'a')
    ]);

    const result = await post.publish({
      slug: 'space file test'
    });

    result.path.should.eql(path);
    (await exists(draftPath)).should.be.false;
    (await exists(assetDir)).should.be.false;
    (await listDir(newAssetDir)).should.eql(['a.txt']);

    await unlink(path);
    await rmdir(newAssetDir);
  });

  // #1100
  it('publish() - non-string title', async () => {
    const path = join(hexo.source_dir, '_posts', '12345.md');

    await post.create({
      title: 12345,
      layout: 'draft'
    });
    const data = await post.publish({
      slug: 12345
    });
    data.path.should.eql(path);
    await unlink(path);
  });

  it('publish() - with callback', async () => {
    const path = join(hexo.source_dir, '_posts', 'Hello-World.md');
    const date = moment(now);

    const content = [
      '---',
      'title: Hello World',
      'date: ' + date.format('YYYY-MM-DD HH:mm:ss'),
      'tags:',
      '---'
    ].join('\n') + '\n';

    const callback = spy();

    const data = await post.create({
      title: 'Hello World',
      layout: 'draft'
    });
    const draftPath = data.path;

    await post.publish({
      slug: 'Hello-World'
    }, callback);
    callback.calledOnce.should.be.true;
    callback.calledWithMatch(null, { path, content }).should.true;

    const exist = await exists(draftPath);
    exist.should.be.false;

    const newdata = await readFile(path);
    newdata.should.eql(content);

    await unlink(path);
  });

  // #1139
  it('publish() - preserve non-null data in drafts', async () => {
    await post.create({
      title: 'foo',
      layout: 'draft',
      tags: ['tag', 'test']
    });
    const data = await post.publish({
      slug: 'foo'
    });
    const meta = yfm(data.content);
    meta.tags.should.eql(['tag', 'test']);
    await unlink(data.path);
  });

  // https:// github.com/hexojs/hexo/issues/5155
  it('publish() - merge front-matter', async () => {
    const prefixTags = ['prefixTag1', 'fooo'];
    const customTags = ['customTag', 'fooo'];

    await hexo.scaffold.set('customscaff', [
      '---',
      'title: {{ title }}',
      'date: {{ date }}',
      `tags: ${JSON.stringify(prefixTags)}`,
      'qwe: 123',
      'zxc: zxc',
      '---'
    ].join('\n'));

    const path = join(hexo.source_dir, '_posts', 'fooo.md');
    await post.create({
      title: 'fooo',
      layout: 'draft',
      tags: customTags,
      qwe: 456,
      asd: 'asd'
    });
    const result = await post.publish({
      slug: 'fooo',
      layout: 'customscaff'
    });

    const fmt = yfm(result.content);
    fmt.tags.sort().should.eql(deepMerge(prefixTags, customTags).sort());
    fmt.qwe.should.eql(456);
    fmt.asd.should.eql('asd');
    fmt.zxc.should.eql('zxc');

    await unlink(path);
  });

  it('unpublish()', async () => {
    const postPath = join(hexo.source_dir, '_posts', 'Hello-World.md');
    const path = join(hexo.source_dir, '_drafts', 'Hello-World.md');

    const content = [
      '---',
      'title: Hello World',
      'tags:',
      '---'
    ].join('\n') + '\n';

    const data = await post.create({
      title: 'Hello World'
    });
    const result = await post.unpublish({
      slug: 'Hello-World'
    });
    result.path.should.eql(path);
    result.content.should.eql(content);

    const exist = await exists(data.path);
    exist.should.be.false;

    const newdata = await readFile(path);
    newdata.should.eql(content);

    await unlink(postPath).catch(() => {});
    await unlink(path);
  });

  it('unpublish() - full filename in a subdirectory', async () => {
    const postDir = join(hexo.source_dir, '_posts', 'nested-unpublish');
    const postPath = join(postDir, 'Issue-1821.mkd');
    const path = join(hexo.source_dir, '_drafts', 'Issue-1821.md');

    await writeFile(postPath, [
      '---',
      'title: Issue 1821',
      '---',
      'content'
    ].join('\n'));

    const result = await post.unpublish({
      slug: 'nested-unpublish/Issue-1821.mkd'
    });

    result.path.should.eql(path);
    (await exists(postPath)).should.be.false;

    await unlink(path);
    await rmdir(postDir);
  });

  it('unpublish() - does not match a filename prefix', async () => {
    const postPath = join(hexo.source_dir, '_posts', 'Issue-1821-unpublish-prefix.md');
    const otherPostPath = join(hexo.source_dir, '_posts', 'Issue-1821-unpublish-prefix-extra.md');
    const path = join(hexo.source_dir, '_drafts', 'Issue-1821-unpublish-prefix.md');
    const content = '---\ntitle: Issue 1821\n---\n';

    await Promise.all([
      writeFile(postPath, content),
      writeFile(otherPostPath, content)
    ]);

    await post.unpublish({ slug: 'Issue-1821-unpublish-prefix' });

    (await exists(postPath)).should.be.false;
    (await exists(otherPostPath)).should.be.true;

    await Promise.all([
      unlink(otherPostPath),
      unlink(path)
    ]);
  });

  it('unpublish() - rejects an ambiguous filename without an extension', async () => {
    const markdownPath = join(hexo.source_dir, '_posts', 'Issue-1821-unpublish-ambiguous.md');
    const mkdPath = join(hexo.source_dir, '_posts', 'Issue-1821-unpublish-ambiguous.mkd');
    const content = '---\ntitle: Issue 1821\n---\n';
    let error: Error | undefined;

    await Promise.all([
      writeFile(markdownPath, content),
      writeFile(mkdPath, content)
    ]);

    try {
      await post.unpublish({ slug: 'Issue-1821-unpublish-ambiguous' });
    } catch (err) {
      error = err as Error;
    }

    should.exist(error);
    error!.message.should.eql('Post "Issue-1821-unpublish-ambiguous" is ambiguous. Please specify the full filename: Issue-1821-unpublish-ambiguous.md, Issue-1821-unpublish-ambiguous.mkd.');

    await Promise.all([
      unlink(markdownPath),
      unlink(mkdPath)
    ]);
  });

  it('unpublish() - rename if target existed', async () => {
    const paths = [join(hexo.source_dir, '_drafts', 'Hello-World-1.md')];

    const result = await Promise.all([
      post.create({ title: 'Hello World' }),
      post.create({ title: 'Hello World', layout: 'draft' })
    ]);
    paths.push(result[1].path);

    const data = await post.unpublish({
      slug: 'Hello-World'
    });
    data.path.should.eql(paths[0]);

    for (const path of paths) {
      await unlink(path);
    }
  });

  it('unpublish() - replace existing files', async () => {
    const path = join(hexo.source_dir, '_drafts', 'Hello-World.md');

    await Promise.all([
      post.create({ title: 'Hello World' }),
      post.create({ title: 'Hello World', layout: 'draft' })
    ]);
    const data = await post.unpublish({
      slug: 'Hello-World'
    }, true);
    data.path.should.eql(path);
    await unlink(path);
  });

  it('unpublish() - asset folder', async () => {
    const assetDir = join(hexo.source_dir, '_posts', 'Hello-World');
    const newAssetDir = join(hexo.source_dir, '_drafts', 'Hello-World');
    hexo.config.post_asset_folder = true;

    await post.create({
      title: 'Hello World'
    });
    // Put some files into the asset folder
    await Promise.all([
      writeFile(join(assetDir, 'a.txt'), 'a'),
      writeFile(join(assetDir, 'b.txt'), 'b')
    ]);
    const result = await post.unpublish({
      slug: 'Hello-World'
    });

    const exist = await exists(assetDir);
    exist.should.be.false;
    const files = await listDir(newAssetDir);
    files.should.have.members(['a.txt', 'b.txt']);

    await unlink(result.path);

    await rmdir(newAssetDir);
  });

  // #1100
  it('unpublish() - non-string title', async () => {
    const path = join(hexo.source_dir, '_drafts', '12345.md');

    await post.create({
      title: 12345
    });
    const data = await post.unpublish({
      slug: 12345
    });
    data.path.should.eql(path);
    await unlink(path);
  });

  it('unpublish() - with callback', async () => {
    const postPath = join(hexo.source_dir, '_posts', 'Hello-World.md');
    const path = join(hexo.source_dir, '_drafts', 'Hello-World.md');

    const content = [
      '---',
      'title: Hello World',
      'tags:',
      '---'
    ].join('\n') + '\n';

    const callback = spy();

    const data = await post.create({
      title: 'Hello World'
    });

    await post.unpublish({
      slug: 'Hello-World'
    }, callback);
    callback.calledOnce.should.be.true;
    callback.calledWithMatch(null, { path, content }).should.true;

    const exist = await exists(data.path);
    exist.should.be.false;

    const newdata = await readFile(path);
    newdata.should.eql(content);

    await unlink(postPath).catch(() => {});
    await unlink(path);
  });

  // #1139
  it('unpublish() - preserve non-null data in posts', async () => {
    await post.create({
      title: 'foo',
      tags: ['tag', 'test']
    });
    const data = await post.unpublish({
      slug: 'foo'
    });
    const meta = yfm(data.content);
    meta.tags.should.eql(['tag', 'test']);
    await unlink(data.path);
  });

  it('render()', async () => {
    // TODO: validate data
    const beforeHook = spy();
    const afterHook = spy();

    hexo.extend.filter.register('before_post_render', beforeHook);
    hexo.extend.filter.register('after_post_render', afterHook);

    const data = await post.render('', {
      content,
      engine: 'markdown'
    });
    data.content.trim().should.eql(expected);
    beforeHook.calledOnce.should.be.true;
    afterHook.calledOnce.should.be.true;
  });

  it('render() - callback', done => {
    post.render('', {
      content,
      engine: 'markdown'
    }, err => {
      done(err);
    });
  });

  it('render() - file', async () => {
    const content = '**file test**';
    const path = join(hexo.base_dir, 'render_test.md');

    await writeFile(path, content);
    const data = await post.render(path);
    data.content.trim().should.eql('<p><strong>file test</strong></p>');
    await unlink(path);
  });

  it('render() - skip js', async () => {
    const content = 'let a = "{{ 1 + 1 }}"';

    const data = await post.render('', {
      content,
      source: 'render_test.js'
    });
    data.content.trim().should.eql(content);
  });

  it('render() - toString', async () => {
    const content = 'foo: 1';

    const data = await post.render('', {
      content,
      engine: 'yaml'
    });
    data.content.should.eql('{"foo":1}');
  });

  it('render() - skip render phase if it\'s nunjucks file', async () => {
    const content = [
      '{% quote Hello World %}',
      'quote content',
      '{% endquote %}'
    ].join('\n');

    const data = await post.render('', {
      content,
      engine: 'njk'
    });
    data.content.trim().should.eql([
      '<blockquote><p>quote content</p>\n',
      '<footer><strong>Hello World</strong></footer></blockquote>'
    ].join(''));
  });

  it('render() - escaping nunjucks blocks with similar names', async () => {
    const code = 'alert("Hello world")';
    const highlighted = highlight(code);

    const content = [
      '{% codeblock %}',
      code,
      '{% endcodeblock %}',
      '',
      '{% code %}',
      code,
      '{% endcode %}'
    ].join('\n');

    const data = await post.render('', {
      content
    });
    data.content.trim().should.eql([
      highlighted,
      '',
      highlighted
    ].join('\n'));
  });

  it('render() - recover escaped nunjucks blocks which is html escaped', async () => {
    const content = '`{% raw %}{{ test }}{% endraw %}`, {%raw%}{{ test }}{%endraw%}';

    const data = await post.render('', {
      content,
      engine: 'markdown'
    });
    data.content.trim().should.eql('<p><code>{{ test }}</code>, {{ test }}</p>');
  });

  it.skip('render() - recover escaped nunjucks blocks which is html escaped before post_render', async () => {
    const content = '`{% raw %}{{ test }}{% endraw %}`';

    const filter = spy();

    hexo.extend.filter.register('after_render:html', filter);

    await post.render('', {
      content,
      engine: 'markdown'
    });
    filter.calledOnce.should.be.true;
    filter.firstCall.args[0].trim().should.eql('<p><code>{{ test }}</code></p>');
    hexo.extend.filter.unregister('after_render:html', filter);
  });

  it('render() - callback - not path and file', callback => {
    post.render('', {}, (err, result) => {
      try {
        err.should.be.exist;
        err.should.be.instanceof(Error);
        err.should.be.have.property('message', 'No input file or string!');
        should.not.exist(result);
      } catch (e) {
        callback(e);
        return;
      }
      callback();
    });
  });

  // #3573
  it('render() - (disableNunjucks === true)', async () => {
    const renderer = hexo.render.renderer.get('markdown');
    renderer.disableNunjucks = true;

    try {
      const data = await post.render('', {
        content,
        engine: 'markdown'
      });
      data.content.trim().should.eql(expected_disable_nunjucks);
    } finally {
      renderer.disableNunjucks = false;
    }
  });

  // #3573
  it('render() - (disableNunjucks === false)', async () => {
    const renderer = hexo.render.renderer.get('markdown');
    renderer.disableNunjucks = false;

    try {
      const data = await post.render('', {
        content,
        engine: 'markdown'
      });
      data.content.trim().should.eql(expected);
    } finally {
      renderer.disableNunjucks = false;
    }
  });

  // #4498
  it('render() - (disableNunjucks === true) - sync', async () => {
    const content = '{% link foo http://bar.com %}';
    const loremFn = data => { return data.text.toUpperCase(); };
    loremFn.disableNunjucks = true;
    hexo.extend.renderer.register('coffee', 'js', loremFn, true);

    const data = await post.render('', { content, engine: 'coffee' });
    data.content.should.eql(content.toUpperCase());
  });

  // #4498
  it('render() - (disableNunjucks === false) - sync', async () => {
    const content = '{% link foo http://bar.com %}';
    const loremFn = data => { return data.text.toUpperCase(); };
    loremFn.disableNunjucks = false;
    hexo.extend.renderer.register('coffee', 'js', loremFn, true);

    const data = await post.render('', { content, engine: 'coffee' });
    data.content.should.not.eql(content.toUpperCase());
  });

  it('render() - (disableNunjucks === true) - front-matter', async () => {
    const renderer = hexo.render.renderer.get('markdown');
    renderer.disableNunjucks = true;

    try {
      const data = await post.render('', {
        content,
        engine: 'markdown',
        disableNunjucks: false
      });
      data.content.trim().should.eql(expected);
    } finally {
      renderer.disableNunjucks = false;
    }
  });

  it('render() - (disableNunjucks === false) - front-matter', async () => {
    const renderer = hexo.render.renderer.get('markdown');
    renderer.disableNunjucks = false;

    try {
      const data = await post.render('', {
        content,
        engine: 'markdown',
        disableNunjucks: true
      });
      data.content.trim().should.eql(expected_disable_nunjucks);
    } finally {
      renderer.disableNunjucks = false;
    }
  });

  // Only boolean type of front-matter's disableNunjucks is valid
  it('render() - (disableNunjucks === null) - front-matter', async () => {
    const renderer = hexo.render.renderer.get('markdown');
    renderer.disableNunjucks = true;

    try {
      const data = await post.render('', {
        content,
        engine: 'markdown',
        // @ts-ignore
        disableNunjucks: null
      });
      data.content.trim().should.eql(expected_disable_nunjucks);
    } finally {
      renderer.disableNunjucks = false;
    }
  });

  it('render() - nested swig tag', async () => {
    const content = [
      '{% blockquote %}',
      'test1',
      '{% quote test2 %}',
      'test3',
      '{% endquote %}',
      'test4',
      '{% endblockquote %}'
    ].join('\n');

    const data = await post.render('', {
      content,
      engine: 'markdown'
    });
    data.content.trim().should.eql([
      '<blockquote><p>test1</p>',
      '<blockquote><p>test3</p>',
      '<footer><strong>test2</strong></footer></blockquote>',
      'test4</blockquote>'
    ].join('\n'));
  });

  it('render() - swig comments', async () => {
    const content = '{# blockquote #}';

    const data = await post.render('', {
      content,
      engine: 'markdown'
    });
    data.content.trim().should.eql('');
  });

  it('render() - shouln\'t break curly brackets', async () => {
    hexo.config.syntax_highlighter = 'prismjs';

    const content = [
      '\\begin{equation}',
      'E=h\\nu',
      '\\end{equation}'
    ].join('\n');

    const data = await post.render('', {
      content,
      engine: 'markdown'
    });

    data.content.should.include('\\begin{equation}');
    data.content.should.include('\\end{equation}');

    hexo.config.syntax_highlighter = 'highlight.js';
  });

  // #2321
  it('render() - allow backtick code block in "blockquote" tag plugin', async () => {
    const code = 'alert("Hello world")';
    const highlighted = highlight(code);

    const content = [
      '{% blockquote %}',
      '```',
      code,
      '```',
      '{% endblockquote %}'
    ].join('\n');

    const data = await post.render('', {
      content
    });
    data.content.trim().should.eql([
      '<blockquote>' + highlighted + '</blockquote>'
    ].join('\n'));
  });

  // #2969
  it('render() - backtick cocde block in blockquote', async () => {
    const code = 'alert("Hello world")';
    const highlighted = highlight(code);
    const quotedContent = [
      'This is a code-block',
      '',
      '```',
      code,
      '```'
    ];

    const content = [
      'Hello',
      '',
      ...quotedContent.map(s => '> ' + s)
    ].join('\n');

    const data = await post.render('', {
      content,
      engine: 'markdown'
    });
    data.content.trim().should.eql([
      '<p>Hello</p>',
      '<blockquote>',
      '<p>This is a code-block</p>',
      highlighted + '</blockquote>'
    ].join('\n'));
  });

  // #2969
  it('render() - "lang=dos" backtick cocde block in blockquote', async () => {
    const code = '> dir';
    const highlighted = highlight(code);
    const quotedContent = [
      'This is a code-block',
      '',
      '```',
      code,
      '```'
    ];

    const content = [
      'Hello',
      '',
      ...quotedContent.map(s => '> ' + s)
    ].join('\n');

    const data = await post.render('', {
      content,
      engine: 'markdown'
    });
    data.content.trim().should.eql([
      '<p>Hello</p>',
      '<blockquote>',
      '<p>This is a code-block</p>',
      highlighted + '</blockquote>'
    ].join('\n'));
  });

  // #3767
  it('render() - backtick cocde block (followed by a paragraph) in blockquote', async () => {
    const code = 'alert("Hello world")';
    const highlighted = highlight(code);
    const quotedContent = [
      'This is a code-block',
      '',
      '```',
      code,
      '```',
      '',
      'This is a following paragraph'
    ];

    const content = [
      'Hello',
      '',
      ...quotedContent.map(s => '> ' + s)
    ].join('\n');

    const data = await post.render('', {
      content,
      engine: 'markdown'
    });
    data.content.trim().should.eql([
      '<p>Hello</p>',
      '<blockquote>',
      '<p>This is a code-block</p>',
      highlighted,
      '',
      '<p>This is a following paragraph</p>',
      '</blockquote>'
    ].join('\n'));
  });

  // #3769
  it('render() - blank lines in backtick cocde block in blockquote', async () => {
    const code = [
      '',
      '',
      '',
      '{',
      '  "test": 123',
      '',
      '',
      '}',
      ''
    ];
    const highlighted = highlight(code.join('\n'));
    const addQuote = s => '>' + (s ? ` ${s}` : '');
    const code2 = code.map((s, i) => {
      if (i === 0 || i === 2 || i === 6) return addQuote(s);
      return s;
    });
    const quotedContent = [
      'This is a code-block',
      '',
      '> ```',
      ...code2,
      '```',
      '',
      'This is a following paragraph'
    ];
    const content = [
      'Hello',
      '',
      ...quotedContent.map(addQuote)
    ].join('\n');

    const data = await post.render('', {
      content,
      engine: 'markdown'
    });
    data.content.trim().should.eql([
      '<p>Hello</p>',
      '<blockquote>',
      '<p>This is a code-block</p>',
      '<blockquote>',
      highlighted.replace('{', '&#123;').replace('}', '&#125;'),
      '</blockquote>',
      '<p>This is a following paragraph</p>',
      '</blockquote>'
    ].join('\n'));
  });

  // #4161
  it('render() - adjacent tags', async () => {
    const content = [
      '{% pullquote %}content1{% endpullquote %}',
      '',
      'This is a following paragraph',
      '',
      '{% pullquote %}content2{% endpullquote %}'
    ].join('\n');

    const data = await post.render('', {
      content,
      engine: 'markdown'
    });
    data.content.trim().should.eql([
      '<blockquote class="pullquote"><p>content1</p>\n</blockquote>\n\n',
      '<p>This is a following paragraph</p>\n',
      '<blockquote class="pullquote"><p>content2</p>\n</blockquote>'
    ].join(''));
  });

  // #4161
  it('render() - adjacent tags with args', async () => {
    const content = [
      '{% pullquote center %}content1{% endpullquote %}',
      '',
      'This is a following paragraph',
      '',
      '{% pullquote center %}content2{% endpullquote %}'
    ].join('\n');

    const data = await post.render('', {
      content,
      engine: 'markdown'
    });
    data.content.trim().should.eql([
      '<blockquote class="pullquote center"><p>content1</p>\n</blockquote>\n\n',
      '<p>This is a following paragraph</p>\n',
      '<blockquote class="pullquote center"><p>content2</p>\n</blockquote>'
    ].join(''));
  });

  // #3346
  it('render() - swig tag inside backtick code block', async () => {
    const content = content_for_issue_3346;

    const data = await post.render('', {
      content,
      engine: 'markdown'
    });

    data.content.trim().should.eql(expected_for_issue_3346);
  });

  // test for https://github.com/hexojs/hexo/pull/4171#issuecomment-594412367
  it('render() - markdown content right after swig tag', async () => {
    const content = [
      '{% pullquote warning %}',
      'Text',
      '{% endpullquote %}',
      '# Title 0',
      '{% pullquote warning %}',
      'Text',
      '{% endpullquote %}',
      '{% pullquote warning %}',
      'Text',
      '{% endpullquote %}',
      '# Title 1',
      '{% pullquote warning %}',
      'Text',
      '{% endpullquote %}',
      '{% pullquote warning %}Text{% endpullquote %}',
      '# Title 2',
      '{% pullquote warning %}Text{% endpullquote %}',
      '{% pullquote warning %}Text{% endpullquote %}',
      '# Title 3',
      '{% pullquote warning %}Text{% endpullquote %}'
    ].join('\n');

    const data = await post.render('', {
      content,
      engine: 'markdown'
    });

    // We only to make sure markdown content is rendered correctly
    data.content.trim().should.include('<h1 id="Title-0"><a href="#Title-0" class="headerlink" title="Title 0"></a>Title 0</h1>');
    data.content.trim().should.include('<h1 id="Title-1"><a href="#Title-1" class="headerlink" title="Title 1"></a>Title 1</h1>');
    data.content.trim().should.include('<h1 id="Title-2"><a href="#Title-2" class="headerlink" title="Title 2"></a>Title 2</h1>');
    data.content.trim().should.include('<h1 id="Title-3"><a href="#Title-3" class="headerlink" title="Title 3"></a>Title 3</h1>');
  });

  // #3259
  it('render() - "{{" & "}}" inside inline code', async () => {
    const content = 'In Go\'s templates, blocks look like this: `{{block "template name" .}} (content) {{end}}`.';

    const data = await post.render('', {
      content,
      engine: 'markdown'
    });

    data.content.trim().should.eql(`<p>In Go’s templates, blocks look like this: <code>${escapeSwigTag('{{block &quot;template name&quot; .}} (content) {{end}}')}</code>.</p>`);
  });

  // https://github.com/hexojs/hexo/issues/3346#issuecomment-595497849
  it('render() - swig var inside inline code', async () => {
    const content = '`{{ 1 + 1 }}` {{ 1 + 1 }}';

    const data = await post.render('', {
      content,
      engine: 'markdown'
    });

    data.content.trim().should.eql(`<p><code>${escapeSwigTag('{{ 1 + 1 }}')}</code> 2</p>`);
  });

  // #3543
  it('render() - issue #3543', async () => {
    // Adopted from #3459
    const js = 'alert("Foo")';
    const html = '<div></div>';
    const highlightedJs = highlight(js, { lang: 'js' });
    const highlightedHtml = highlight(html, { lang: 'html' });

    const content = [
      '```js',
      js,
      '```',
      '{% raw %}',
      '<p>Foo</p>',
      '{% endraw %}',
      '```html',
      html,
      '```'
    ].join('\n');

    const data = await post.render('', {
      content,
      engine: 'markdown'
    });

    data.content.trim().should.contains(highlightedJs);
    data.content.trim().should.contains('<p>Foo</p>');
    data.content.trim().should.not.contains('{% raw %}');
    data.content.trim().should.not.contains('{% endraw %}');
    data.content.trim().should.contains(highlightedHtml);
  });

  it('render() - escape & recover multi {% raw %} and backticks', async () => {
    const content = [
      '`{{ 1 + 1 }}` {{ 1 + 2 }} `{{ 2 + 2 }}`',
      'Text',
      '{% raw %}',
      'Raw 1',
      '{% endraw %}',
      'Another Text',
      '{% raw %}',
      'Raw 2',
      '{% endraw %}'
    ].join('\n');

    const data = await post.render('', {
      content,
      engine: 'markdown'
    });

    data.content.trim().should.eql([
      `<p><code>${escapeSwigTag('{{ 1 + 1 }}')}</code> 3 <code>${escapeSwigTag('{{ 2 + 2 }}')}</code><br>Text</p>`,
      '',
      'Raw 1',
      '',
      '<p>Another Text</p>',
      '',
      'Raw 2'
    ].join('\n'));
  });

  // #4087
  it('render() - issue #4087', async () => {
    // Adopted from https://github.com/hexojs/hexo/issues/4087#issuecomment-596999486
    const content = [
      '## Quote',
      '',
      '    {% pullquote %}foo foo foo{% endpullquote %}',
      '',
      'test001',
      '',
      '{% pullquote %}bar bar bar{% endpullquote %}',
      '',
      '## Insert',
      '',
      'test002',
      ''
    ].join('\n');

    const data = await post.render('', {
      content,
      engine: 'markdown'
    });

    // indented pullquote
    data.content.trim().should.contains(`<pre><code>${escapeSwigTag('{% pullquote %}foo foo foo{% endpullquote %}')}\n</code></pre>`);
    data.content.trim().should.contains('<p>test001</p>');
    // pullquote tag
    data.content.trim().should.contains('<blockquote class="pullquote"><p>bar bar bar</p>\n</blockquote>');
    data.content.trim().should.contains('<p>test002</p>');
  });

  // #4385
  it('render() - no double escape in code block (issue #4385)', async () => {
    const content = [
      '```rust',
      'fn main() {',
      '    println!("Hello, world!");',
      '}',
      '```'
    ].join('\n');

    const data = await post.render('', {
      content,
      engine: 'markdown'
    });

    data.content.should.contains('<figure class="highlight rust">');
    data.content.should.contains('&#123;');
    data.content.should.contains('&#125;');
    data.content.should.not.contains('&amp;#123');
    data.content.should.not.contains('&amp;#125');
  });

  it('render() - issue #4460', async () => {
    hexo.config.syntax_highlighter = 'prismjs';

    const content = content_for_issue_4460;

    const data = await post.render('', {
      content,
      engine: 'markdown'
    });

    data.content.should.not.include('hexoPostRenderEscape');

    hexo.config.syntax_highlighter = 'highlight.js';
  });

  it('render() - empty tag name', async () => {
    hexo.config.syntax_highlighter = 'prismjs';

    const content = 'Disable rendering of Nunjucks tag `{{ }}` / `{% %}`';

    const data = await post.render('', {
      content,
      engine: 'markdown'
    });

    data.content.should.include(escapeSwigTag('{{ }}'));
    data.content.should.include(escapeSwigTag('{% %}'));

    hexo.config.syntax_highlighter = 'highlight.js';
  });

  // https://github.com/hexojs/hexo/issues/5301
  it('render() - dont escape incomplete tags', async () => {
    const content = 'dont drop `{% }` 11111 `{# }` 22222 `{{ }` 33333';

    const data = await post.render('', {
      content,
      engine: 'markdown'
    });

    data.content.should.contains('11111');
    data.content.should.contains('22222');
    data.content.should.contains('33333');
    data.content.should.not.contains('&#96;'); // `
  });

  it('render() - should support quotes in tags', async () => {
    let content = '{{ "{{ }" }}';
    let data = await post.render('', {
      content,
      engine: 'markdown'
    });
    data.content.should.eql('{{ }');

    content = '{% blockquote "{% }"  %}test{% endblockquote %}';
    data = await post.render('', {
      content,
      engine: 'markdown'
    });
    data.content.should.eql('<blockquote><p>test</p>\n<footer><strong>{% }</strong></footer></blockquote>');
  });

  it('render() - dont escape incomplete tags with complete tags', async () => {
    // lost one character
    let content = '{{ 1 }} \n `{% "%}" }` 22222';
    let data = await post.render('', {
      content,
      engine: 'markdown'
    });
    data.content.should.contains('&#123;% &quot;%&#125;&quot; &#125;');
    data.content.should.contains('1');
    data.content.should.contains('22222');

    content = '{{ 1 }} \n `{% "%}" %` 22222';
    data = await post.render('', {
      content,
      engine: 'markdown'
    });
    data.content.should.contains('&#123;% &quot;%&#125;&quot; %');
    data.content.should.contains('1');
    data.content.should.contains('22222');

    content = '{{ 1 }} \n `{# }` 22222';
    data = await post.render('', {
      content,
      engine: 'markdown'
    });
    data.content.should.contains('&#123;# &#125;');
    data.content.should.contains('1');
    data.content.should.contains('22222');

    content = '{{ 1 }} \n `{{ "}}" }` 22222';
    data = await post.render('', {
      content,
      engine: 'markdown'
    });
    data.content.should.contains('&#123;&#123; &quot;&#125;&#125;&quot; &#125;');
    data.content.should.contains('1');
    data.content.should.contains('22222');

    content = '{{ 1 }} \n `{{ %}` 22222';
    data = await post.render('', {
      content,
      engine: 'markdown'
    });
    data.content.should.contains('&#123;&#123; %&#125;');
    data.content.should.contains('1');
    data.content.should.contains('22222');

    content = '{{ 1 }} \n `{% custom %}` 22222  `{% endcustom }`';
    data = await post.render('', {
      content,
      engine: 'markdown'
    });
    data.content.should.contains('1');
    data.content.should.contains('&#123;% custom %&#125;');
    data.content.should.contains('22222');
    data.content.should.contains('&#123;% endcustom &#125;');

    // lost two characters
    content = '{{ 1 }} \n `{#` \n 22222';
    data = await post.render('', {
      content,
      engine: 'markdown'
    });
    data.content.should.contains('&#123;#');
    data.content.should.contains('1');
    data.content.should.contains('22222');

    content = '{{ 1 }} \n `{%` \n 22222';
    data = await post.render('', {
      content,
      engine: 'markdown'
    });
    data.content.should.contains('&#123;%');
    data.content.should.contains('1');
    data.content.should.contains('22222');

    content = '{{ 1 }} \n `{{ ` 22222';
    data = await post.render('', {
      content,
      engine: 'markdown'
    });
    data.content.should.contains('1');
    data.content.should.contains('&#123;&#123; ');
    data.content.should.contains('22222');

    const tagRenderStub = stub(hexo.extend.tag, 'render').callsFake((content: string) => {
      return Bluebird.resolve(content);
    });

    content = '{{ 1 }} \n {% } 22222';
    data = await post.render('', {
      content,
      engine: 'markdown'
    });
    data.content.should.contains('{% }');
    data.content.should.contains('1');
    data.content.should.contains('22222');

    content = '{{ 1 }} \n {%  % 22222';
    data = await post.render('', {
      content,
      engine: 'markdown'
    });
    data.content.should.contains('{%  %');
    data.content.should.contains('1');
    data.content.should.contains('22222');

    content = '{{ 1 }} \n {%   22222';
    data = await post.render('', {
      content,
      engine: 'markdown'
    });
    data.content.should.contains('{%  ');
    data.content.should.contains('1');
    data.content.should.contains('22222');

    content = '{{ 1 }} \n {# } 22222';
    data = await post.render('', {
      content,
      engine: 'markdown'
    });
    data.content.should.contains('{# }');
    data.content.should.contains('1');
    data.content.should.contains('22222');

    content = '{{ 1 }} \n {# # 22222';
    data = await post.render('', {
      content,
      engine: 'markdown'
    });
    data.content.should.contains('{# #');
    data.content.should.contains('1');
    data.content.should.contains('22222');

    content = '{{ 1 }} \n {#  22222';
    data = await post.render('', {
      content,
      engine: 'markdown'
    });
    data.content.should.contains('{# ');
    data.content.should.contains('1');
    data.content.should.contains('22222');

    content = '{{ 1 }} \n {{ } 22222';
    data = await post.render('', {
      content,
      engine: 'markdown'
    });
    data.content.should.contains('{{ }');
    data.content.should.contains('1');
    data.content.should.contains('22222');

    content = '{{ 1 }} \n {{ } 22222';
    data = await post.render('', {
      content,
      engine: 'markdown'
    });
    data.content.should.contains('{{ }');
    data.content.should.contains('1');
    data.content.should.contains('22222');

    content = '{{ 1 }} \n {{  22222';
    data = await post.render('', {
      content,
      engine: 'markdown'
    });
    data.content.should.contains('{{ ');
    data.content.should.contains('1');
    data.content.should.contains('22222');

    content = '{{ 1 }} \n {{ #} 22222';
    data = await post.render('', {
      content,
      engine: 'markdown'
    });
    data.content.should.contains('{{ #}');
    data.content.should.contains('1');
    data.content.should.contains('22222');

    content = '{{ 1 }} \n {% #} 22222';
    data = await post.render('', {
      content,
      engine: 'markdown'
    });
    data.content.should.contains('{% #}');
    data.content.should.contains('1');
    data.content.should.contains('22222');

    content = '{{ 1 }} \n {% }} 22222';
    data = await post.render('', {
      content,
      engine: 'markdown'
    });
    data.content.should.contains('{% }}');
    data.content.should.contains('1');
    data.content.should.contains('22222');

    tagRenderStub.restore();
  });

  it('render() - tags with swig character', async () => {
    const tagSpy = spy();
    hexo.extend.tag.register('testTag', (args, content) => {
      tagSpy(args, content);
      return '';
    }, {
      ends: true
    });
    let content = '{% testTag 111 222 %}\n3333\n{% endtestTag %}';
    await post.render('', {
      content,
      engine: 'markdown'
    });
    tagSpy.calledOnce.should.be.true;
    tagSpy.firstCall.args[0].should.eql(['111', '222']);
    tagSpy.firstCall.args[1].should.eql('3333');

    content = '{% testTag 111% % 222 %}\n333\n{% endtestTag %}';
    await post.render('', {
      content,
      engine: 'markdown'
    });
    tagSpy.calledTwice.should.be.true;
    tagSpy.secondCall.args[0].should.eql(['111%', '%', '222']);
    tagSpy.secondCall.args[1].should.eql('333');

    content = '{% testTag 111 } 222} %}\n333\n{% endtestTag %}';
    await post.render('', {
      content,
      engine: 'markdown'
    });
    tagSpy.calledThrice.should.be.true;
    tagSpy.thirdCall.args[0].should.eql(['111', '}', '222}']);
    tagSpy.thirdCall.args[1].should.eql('333');

    content = '{% testTag 111 222 %}\n333% % } %}\n{% endtestTag %}';
    await post.render('', {
      content,
      engine: 'markdown'
    });
    tagSpy.callCount.should.eql(4);
    tagSpy.getCall(3).args[0].should.eql(['111', '222']);
    tagSpy.getCall(3).args[1].should.eql('333% % } %}');

    hexo.extend.tag.unregister('testTag');
  });

  it('render() - incomplete tags throw error', async () => {
    const content = 'nunjucks should throw {#  } error';

    try {
      await post.render('', {
        content,
        engine: 'markdown'
      });
      should.fail();
    } catch {}
  });

  // https://github.com/hexojs/hexo/issues/5401
  it('render() - tags in different lines', async () => {
    const content = [
      '{% link',
      'foobar',
      'https://hexo.io/',
      'tttitle',
      '%}'
    ].join('\n');

    const data = await post.render('', {
      content,
      engine: 'markdown'
    });

    data.content.should.eql('<a href="https://hexo.io/" title="tttitle" target="">foobar</a>');
  });

  // https://github.com/hexojs/hexo/issues/5433
  it('render() - nunjucks nesting in comments', async () => {
    const content = [
      'foo',
      '<!--',
      '{% raw %}',
      'test',
      '{% endraw %}',
      '-->',
      'bar'
    ].join('\n');

    const data = await post.render('', {
      content,
      engine: 'markdown'
    });

    data.content.should.eql([
      '<p>foo</p>',
      '<!--',
      '{% raw %}',
      'test',
      '{% endraw %}',
      '-->',
      '<p>bar</p>',
      ''
    ].join('\n'));
  });

  it('render() - incomplete comments', async () => {
    const content = [
      'foo',
      '<!--',
      'test',
      '{% raw %}',
      'bar',
      '{% endraw %}'
    ].join('\n');

    const data = await post.render('', {
      content,
      engine: 'markdown'
    });

    data.content.should.eql([
      '<p>foo</p>',
      '<!--',
      'test',
      '{% raw %}',
      'bar',
      '{% endraw %}'
    ].join('\n'));
  });

  // https://github.com/hexojs/hexo/issues/5716
  it('render() - comments nesting in nunjucks', async () => {
    const tagSpy = spy();
    hexo.extend.tag.register('testTag', (args, content) => {
      tagSpy(args, content);
      return '';
    }, {
      ends: true
    });
    let content = [
      '{% testTag %}',
      'foo',
      '<!--',
      'test',
      '-->',
      'bar',
      '{% endtestTag %}'
    ].join('\n');

    let data = await post.render('', {
      content,
      engine: 'markdown'
    });

    data.content.should.eql('');
    tagSpy.calledOnce.should.be.true;
    tagSpy.firstCall.args[1].should.eql([
      'foo',
      '<!--',
      'test',
      '-->',
      'bar'
    ].join('\n'));

    content = [
      '{% testTag %}',
      'foo',
      '<!-- test -->',
      'bar',
      '{% endtestTag %}'
    ].join('\n');

    data = await post.render('', {
      content,
      engine: 'markdown'
    });

    data.content.should.eql('');
    tagSpy.calledTwice.should.be.true;
    tagSpy.secondCall.args[1].should.eql([
      'foo',
      '<!-- test -->',
      'bar'
    ].join('\n'));

    hexo.extend.tag.unregister('testTag');
  });

  // https://github.com/hexojs/hexo/issues/5433
  it('render() - code fence nesting in comments', async () => {
    const code = 'alert("Hello world")';
    const content = [
      'foo',
      '<!--',
      '```',
      code,
      '```',
      '-->',
      'bar'
    ].join('\n');

    const data = await post.render('', {
      content,
      engine: 'markdown'
    });

    data.content.should.eql([
      '<p>foo</p>',
      '<!--',
      '```',
      code,
      '```',
      '-->',
      '<p>bar</p>',
      ''
    ].join('\n'));
  });

  // https://github.com/hexojs/hexo/issues/5715
  it('render() - comment nesting in code fence', async () => {
    const code = 'alert("Hello world")';
    const content = [
      'foo',
      '```',
      '<!--',
      code,
      '-->',
      '```',
      'bar'
    ].join('\n');

    const data = await post.render('', {
      content,
      engine: 'markdown'
    });

    data.content.should.eql([
      '<p>foo</p>',
      '<figure class="highlight plaintext"><table><tr><td class="gutter"><pre><span class="line">1</span><br><span class="line">2</span><br><span class="line">3</span><br></pre></td><td class="code"><pre><span class="line">&lt;!--</span><br><span class="line">alert(&quot;Hello world&quot;)</span><br><span class="line">--&gt;</span><br></pre></td></tr></table></figure>',
      '<p>bar</p>',
      ''
    ].join('\n'));
  });

  describe('inline code blocks', () => {
    it('render() - inline code with swig tags should not be processed', async () => {
      const content = '`{{ 1 + 1 }}` should output 2: {{ 1 + 1 }}';

      const data = await post.render('', {
        content,
        engine: 'markdown'
      });

      data.content.trim().should.eql(`<p><code>${escapeSwigTag('{{ 1 + 1 }}')}</code> should output 2: 2</p>`);
    });

    it('render() - inline code with swig comment', async () => {
      const content = 'This is `{# comment #}` inline code';

      const data = await post.render('', {
        content,
        engine: 'markdown'
      });

      data.content.trim().should.eql(`<p>This is <code>${escapeSwigTag('{# comment #}')}</code> inline code</p>`);
    });

    it('render() - inline code with swig tag', async () => {
      const content = 'This is `{% test %}test{% endtest %}` inline code';

      const data = await post.render('', {
        content,
        engine: 'markdown'
      });

      data.content.trim().should.eql(`<p>This is <code>${escapeSwigTag('{% test %}test{% endtest %}')}</code> inline code</p>`);
    });

    it('render() - inline code with raw tag', async () => {
      const content = 'This is `{% raw %}test`111`<!-- test -->\ntest`111`<!-- test -->{% endraw %}` inline code';

      const data = await post.render('', {
        content,
        engine: 'markdown'
      });

      data.content.trim().should.eql('<p>This is <code>test`111`<!-- test -->\ntest`111`<!-- test --></code> inline code</p>');
    });

    it('render() - inline code with multi raw tag', async () => {
      const content = 'This is `{% raw %}test`111`<!-- test -->{% endraw %}{% raw %}test`111`<!-- test -->{% endraw %}` inline code';

      const data = await post.render('', {
        content,
        engine: 'markdown'
      });

      data.content.trim().should.eql('<p>This is <code>test`111`<!-- test -->test`111`<!-- test --></code> inline code</p>');
    });

    it('render() - inline code with HTML comment', async () => {
      const content = 'This is `<!-- comment -->` inline code';

      const data = await post.render('', {
        content,
        engine: 'markdown'
      });

      data.content.trim().should.eql('<p>This is <code>&lt;!-- comment --&gt;</code> inline code</p>');
    });

    it('render() - multiple inline codes with different swig tags', async () => {
      const content = '`{{ var }}` and `{% tag %}` and `{# comment #}` test';

      const data = await post.render('', {
        content,
        engine: 'markdown'
      });

      data.content.trim().should.eql(`<p><code>${escapeSwigTag('{{ var }}')}</code> and <code>${escapeSwigTag('{% tag %}')}</code> and <code>${escapeSwigTag('{# comment #}')}</code> test</p>`);
    });

    it('render() - double backticks inline code', async () => {
      const content = '``code with ` backtick``';

      const data = await post.render('', {
        content,
        engine: 'markdown'
      });

      data.content.trim().should.eql('<p><code>code with ` backtick</code></p>');
    });

    it('render() - double backticks with swig tag', async () => {
      const content = '``{{ 1 + 1 }}``';

      const data = await post.render('', {
        content,
        engine: 'markdown'
      });

      data.content.trim().should.eql(`<p><code>${escapeSwigTag('{{ 1 + 1 }}')}</code></p>`);
    });

    it('render() - triple backticks inline code with double backticks inside', async () => {
      const content = '```code with `` inside```';

      const data = await post.render('', {
        content,
        engine: 'markdown'
      });

      data.content.trim().should.eql('<p><code>code with `` inside</code></p>');
    });

    it('render() - unclosed inline code backtick', async () => {
      const content = 'This is `unclosed code';

      const data = await post.render('', {
        content,
        engine: 'markdown'
      });

      data.content.trim().should.eql('<p>This is &#96;unclosed code</p>');
    });

    it('render() - unclosed inline code with swig tag after', async () => {
      let content = 'This is `unclosed {{ 1 + 1 }}';
      let data = await post.render('', {
        content,
        engine: 'markdown'
      });

      // The backtick is treated as plain text, swig tag should be processed
      data.content.trim().should.include('&#96;unclosed');
      data.content.trim().should.include('2');

      content = 'This is ``unclosed {{ 1 + 1 }}';
      data = await post.render('', {
        content,
        engine: 'markdown'
      });
      data.content.trim().should.include('&#96;&#96;unclosed');
      data.content.trim().should.include('2');
    });

    it('render() - inline code with empty newline should backtrack', async () => {
      let content = 'This is `code with {{ 1 }}\n\nnew\nline` test';
      let data = await post.render('', {
        content,
        engine: 'markdown'
      });
      data.content.trim().should.eql('<p>This is &#96;code with 1</p>\n<p>new<br>line&#96; test</p>');

      content = 'This is `code with {{ 1 }}\r\n\r\nnew\nline` test';
      data = await post.render('', {
        content,
        engine: 'markdown'
      });
      data.content.trim().should.eql('<p>This is &#96;code with 1</p>\n<p>new<br>line&#96; test</p>');

      content = 'This is `code with {{ 1 }}\r\n\nnew\nline` test';
      data = await post.render('', {
        content,
        engine: 'markdown'
      });
      data.content.trim().should.eql('<p>This is &#96;code with 1</p>\n<p>new<br>line&#96; test</p>');

      content = 'This is `code with {{ 1 }}\n\r\nnew\nline` test';
      data = await post.render('', {
        content,
        engine: 'markdown'
      });
      data.content.trim().should.eql('<p>This is &#96;code with 1</p>\n<p>new<br>line&#96; test</p>');
    });

    it('render() - inline code with newline', async () => {
      let content = 'This is `code with\nnewline` test';
      let data = await post.render('', {
        content,
        engine: 'markdown'
      });
      data.content.trim().should.eql('<p>This is <code>code with newline</code> test</p>');

      content = 'This is ``code with\n`newline`` test';
      data = await post.render('', {
        content,
        engine: 'markdown'
      });
      data.content.trim().should.eql('<p>This is <code>code with `newline</code> test</p>');
    });

    it('render() - inline code with newline and swig tag after', async () => {
      const content = 'Text `code\n{% tag %}test{% endtag %}';
      const tagSpy = spy();

      hexo.extend.tag.register('tag', (args, content) => {
        tagSpy(content);
        return content;
      }, {
        ends: true
      });

      const data = await post.render('', {
        content,
        engine: 'markdown'
      });

      // Backtick should be treated as plain text, swig tag processed
      data.content.trim().should.include('&#96;code');
      data.content.trim().should.include('test');
      data.content.should.not.include('{% tag %}');

      tagSpy.calledOnce.should.be.true;
      tagSpy.firstCall.args[0].should.eql('test');

      hexo.extend.tag.unregister('tag');
    });

    it('render() - inline code with newline and raw tag after', async () => {
      const content = 'Text `code\n{% raw %}test{% endraw %}';

      const data = await post.render('', {
        content,
        engine: 'markdown'
      });

      // Backtick should be treated as plain text, swig tag processed
      data.content.trim().should.include('&#96;code');
      data.content.trim().should.include('test');
      data.content.should.not.include('{% raw %}');
    });

    it('render() - mismatched backtick counts', async () => {
      const content = '``code` test';

      const data = await post.render('', {
        content,
        engine: 'markdown'
      });

      // The single backtick doesn't match double backticks
      data.content.trim().should.eql('<p>&#96;&#96;code&#96; test</p>');
    });

    it('render() - escaped backticks', async () => {
      let content = '\\`escaped code\\` test';
      let data = await post.render('', {
        content,
        engine: 'markdown'
      });

      data.content.trim().should.eql('<p>`escaped code` test</p>');

      content = '\\``escaped code`` test';
      data = await post.render('', {
        content,
        engine: 'markdown'
      });

      data.content.trim().should.eql('<p>`&#96;escaped code&#96;&#96; test</p>');

      content = '`code with \\` escaped backtick` test';
      data = await post.render('', {
        content,
        engine: 'markdown'
      });

      data.content.trim().should.eql('<p><code>code with \\</code> escaped backtick&#96; test</p>');
    });
  });

  describe('inline code with comments', () => {
    it('render() - comment containing inline code', async () => {
      const content = '<!-- `{{ test }}` --> outside';

      const data = await post.render('', {
        content,
        engine: 'markdown'
      });

      data.content.trim().should.include('<!-- `{{ test }}` -->');
      data.content.trim().should.include('outside');
    });

    it('render() - inline code containing comment start', async () => {
      const content = 'This is `<!-- comment` test';

      const data = await post.render('', {
        content,
        engine: 'markdown'
      });

      data.content.trim().should.eql('<p>This is <code>&lt;!-- comment</code> test</p>');
    });

    it('render() - inline code containing full comment', async () => {
      const content = 'This is `<!-- comment -->` test';

      const data = await post.render('', {
        content,
        engine: 'markdown'
      });

      data.content.trim().should.eql('<p>This is <code>&lt;!-- comment --&gt;</code> test</p>');
    });

    it('render() - comment then inline code', async () => {
      const content = '<!-- comment -->\n`{{ code }}`';

      const data = await post.render('', {
        content,
        engine: 'markdown'
      });
      data.content.trim().should.include('<!-- comment -->');
      data.content.trim().should.include(`<code>${escapeSwigTag('{{ code }}')}</code>`);
    });

    it('render() - inline code then comment', async () => {
      const content = '`{{ code }}`\n<!-- comment -->';

      const data = await post.render('', {
        content,
        engine: 'markdown'
      });

      data.content.trim().should.include(`<code>${escapeSwigTag('{{ code }}')}</code>`);
      data.content.trim().should.include('<!-- comment -->');
    });

    it('render() - unclosed comment with inline code', async () => {
      const content = '<!-- `{{ code }}` test';

      const data = await post.render('', {
        content,
        engine: 'markdown'
      });

      // Unclosed comment should escape everything to the end
      data.content.trim().should.include('<!-- `{{ code }}` test');
    });
  });

  describe('inline code with swig tags', () => {
    it('render() - swig tag containing inline code', async () => {
      const tagSpy = spy();
      hexo.extend.tag.register('testTag', (args, content) => {
        tagSpy(args, content);
        return content;
      }, {
        ends: true
      });

      const content = '{% testTag %}` test `{% endtestTag %}';

      await post.render('', {
        content,
        engine: 'markdown'
      });

      tagSpy.calledOnce.should.be.true;
      tagSpy.firstCall.args[1].should.include('` test `');

      hexo.extend.tag.unregister('testTag');
    });

    it('render() - swig tag containing html comments', async () => {
      const tagSpy = spy();
      hexo.extend.tag.register('testTag', (args, content) => {
        tagSpy(args, content);
        return content;
      }, {
        ends: true
      });

      const content = '{% testTag %}<!-- html -->{% endtestTag %}';

      await post.render('', {
        content,
        engine: 'markdown'
      });

      tagSpy.calledOnce.should.be.true;
      tagSpy.firstCall.args[1].should.include('<!-- html -->');

      hexo.extend.tag.unregister('testTag');
    });

    it('render() - inline code containing swig tag start', async () => {
      const content = 'This is `{% tag` test';

      const data = await post.render('', {
        content,
        engine: 'markdown'
      });

      data.content.trim().should.eql('<p>This is <code>{% tag</code> test</p>');
    });

    it('render() - inline code with unclosed swig tag', async () => {
      const content = 'This is `{% tag arg` test';

      const data = await post.render('', {
        content,
        engine: 'markdown'
      });

      data.content.trim().should.eql('<p>This is <code>{% tag arg</code> test</p>');
    });

    it('render() - unclosed inline code with swig tag', async () => {
      const content = 'This is `code {% tag %}test{% endtag %}';
      hexo.extend.tag.register('tag', () => {
        return '123';
      }, {
        ends: true
      });

      const data = await post.render('', {
        content,
        engine: 'markdown'
      });

      // Backtick becomes plain text, swig tag should be processed
      data.content.trim().should.include('&#96;code');
      data.content.trim().should.include('123');

      hexo.extend.tag.unregister('tag');
    });
  });

  describe('complex nesting scenarios', () => {
    it('render() - inline code, comment, and swig tag mixed', async () => {
      const content = '`{{ a }}` <!-- comment --> {{ b }} `{% c %}`';

      const data = await post.render('', {
        content,
        engine: 'markdown'
      });

      data.content.trim().should.include(`<code>${escapeSwigTag('{{ a }}')}</code>`);
      data.content.trim().should.include('<!-- comment -->');
      data.content.trim().should.include(`<code>${escapeSwigTag('{% c %}')}</code>`);
    });

    it('render() - multiple inline codes separated by swig tags', async () => {
      const content = '`{{ a }}` {{ b }} `{{ c }}`';

      const data = await post.render('', {
        content,
        engine: 'markdown'
      });

      data.content.trim().should.include(`<code>${escapeSwigTag('{{ a }}')}</code>`);
      data.content.trim().should.include(`<code>${escapeSwigTag('{{ c }}')}</code>`);
    });

    it('render() - inline code with complex swig tag inside', async () => {
      const content = '`{% if true %}{{ test }}{% endif %}`';

      const data = await post.render('', {
        content,
        engine: 'markdown'
      });

      data.content.trim().should.eql(`<p><code>${escapeSwigTag('{% if true %}{{ test }}{% endif %}')}</code></p>`);
    });

    it('render() - inline code with nested curly braces', async () => {
      const content = '`{{ { key: "value" } }}`';

      const data = await post.render('', {
        content,
        engine: 'markdown'
      });

      data.content.trim().should.eql(`<p><code>${escapeSwigTag('{{ { key: &quot;value&quot; } }}')}</code></p>`);
    });

    it('render() - empty inline code', async () => {
      const content = 'This is `` empty';

      const data = await post.render('', {
        content,
        engine: 'markdown'
      });

      data.content.trim().should.eql('<p>This is &#96;&#96; empty</p>');
    });


    it('render() - consecutive inline codes', async () => {
      const content = '`{{ a }}`<!-- -->`{{ b }}`';

      const data = await post.render('', {
        content,
        engine: 'markdown'
      });

      data.content.trim().should.include(`<code>${escapeSwigTag('{{ a }}')}</code>`);
      data.content.trim().should.include('<!-- -->');
      data.content.trim().should.include(`<code>${escapeSwigTag('{{ b }}')}</code>`);
    });

    it('render() - inline code at line boundaries', async () => {
      const content = 'line1 `{{ a }}`\n`{{ b }}` line2';

      const data = await post.render('', {
        content,
        engine: 'markdown'
      });

      data.content.trim().should.include(`<code>${escapeSwigTag('{{ a }}')}</code>`);
      data.content.trim().should.include(`<code>${escapeSwigTag('{{ b }}')}</code>`);
    });


    it('render() - inline code followed by unclosed comment', async () => {
      const content = '`{{ code }}` <!-- unclosed';

      const data = await post.render('', {
        content,
        engine: 'markdown'
      });

      data.content.trim().should.include(`<code>${escapeSwigTag('{{ code }}')}</code>`);
      data.content.trim().should.include('<!-- unclosed');
    });

    it('render() - multiple backtick counts mixed', async () => {
      const content = '`a` ``b`` ```c```';

      const data = await post.render('', {
        content,
        engine: 'markdown'
      });

      data.content.trim().should.include('<code>a</code>');
      data.content.trim().should.include('<code>b</code>');
      data.content.trim().should.include('<code>c</code>');
    });
  });
});
