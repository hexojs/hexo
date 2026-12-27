import { join } from 'path';
import { rmdir, writeFile } from 'hexo-fs';
import { escapeHTML, highlight, prismHighlight } from 'hexo-util';
import BluebirdPromise from 'bluebird';
import Hexo from '../../../lib/hexo';
import tagIncludeCode from '../../../lib/plugins/tag/include_code';
import chai from 'chai';
const should = chai.should();

describe('include_code_js', () => {
  const hexo = new Hexo(join(__dirname, 'include_code_test'));
  require('../../../lib/plugins/highlight/')(hexo);
  const includeCode = BluebirdPromise.method(tagIncludeCode(hexo)) as (arg1: string[]) => BluebirdPromise<string>;
  const path = join(hexo.source_dir, hexo.config.code_dir, 'test.js');
  const defaultCfg = JSON.parse(JSON.stringify(hexo.config));

  const fixture = [
    'if (tired && night) {',
    '  sleep();',
    '}'
  ].join('\n');

  const code = args => includeCode(args.split(' '));

  before(async () => {
    await writeFile(path, fixture);
    await hexo.init();
    await hexo.load();
  });

  beforeEach(() => {
    hexo.config = JSON.parse(JSON.stringify(defaultCfg));
  });

  after(() => rmdir(hexo.base_dir));

  describe('highlightjs', () => {
    it('default', async () => {
      hexo.config.syntax_highlighter = 'highlight.js';

      const expected = highlight(fixture, {
        lang: 'js',
        caption: '<span>test.js</span><a href="/downloads/code/test.js">view raw</a>'
      });

      const result = await code('test.js');
      result.should.eql(expected);
    });

    it('title', async () => {
      const expected = highlight(fixture, {
        lang: 'js',
        caption: '<span>Hello world</span><a href="/downloads/code/test.js">view raw</a>'
      });

      const result = await code('Hello world test.js');
      result.should.eql(expected);
    });

    it('uses html tag in title', async () => {
      const expected = highlight(fixture, {
        lang: 'js',
        caption: `<span>${escapeHTML('<strong>Bold</strong>')}</span><a href="/downloads/code/test.js">view raw</a>`
      });

      const result = await code('<strong>Bold</strong> test.js');
      result.should.eql(expected);
    });

    it('lang', async () => {
      const expected = highlight(fixture, {
        lang: 'js',
        caption: '<span>Hello world</span><a href="/downloads/code/test.js">view raw</a>'
      });

      const result = await code('Hello world lang:js test.js');
      result.should.eql(expected);
    });

    it('language_attr', async () => {
      const original = hexo.config.highlight.language_attr;
      hexo.config.highlight.language_attr = true;

      const expected = highlight(fixture, {
        lang: 'js',
        caption: '<span>Hello world</span><a href="/downloads/code/test.js">view raw</a>',
        languageAttr: true
      });

      const result = await code('Hello world lang:js test.js');
      result.should.eql(expected);

      hexo.config.highlight.language_attr = original;
    });

    it('from', async () => {
      const fixture = [
        '}'
      ].join('\n');
      const expected = highlight(fixture, {
        lang: 'js',
        caption: '<span>Hello world</span><a href="/downloads/code/test.js">view raw</a>'
      });

      const result = await code('Hello world lang:js from:3 test.js');
      result.should.eql(expected);
    });

    it('to', async () => {
      const fixture = [
        'if (tired && night) {',
        '  sleep();'
      ].join('\n');
      const expected = highlight(fixture, {
        lang: 'js',
        caption: '<span>Hello world</span><a href="/downloads/code/test.js">view raw</a>'
      });

      const result = await code('Hello world lang:js to:2 test.js');
      result.should.eql(expected);
    });

    it('from and to', async () => {
      const fixture = [
        'sleep();'
      ].join('\n');
      const expected = highlight(fixture, {
        lang: 'js',
        caption: '<span>Hello world</span><a href="/downloads/code/test.js">view raw</a>'
      });

      const result = await code('Hello world lang:js from:2 to:2 test.js');
      result.should.eql(expected);
    });

    it('file not found', async () => {
      const result = await code('nothing');
      should.not.exist(result);
    });

    it('disabled', async () => {
      hexo.config.syntax_highlighter = '';

      const result = await code('test.js');
      result.should.eql('<pre><code>' + fixture + '</code></pre>');
    });
  });

  describe('prismjs', () => {
    beforeEach(() => {
      hexo.config.syntax_highlighter = 'prismjs';
    });

    it('default', async () => {
      const expected = prismHighlight(fixture, {
        lang: 'js',
        caption: '<span>test.js</span><a href="/downloads/code/test.js">view raw</a>'
      });

      const result = await code('test.js');
      result.should.eql(expected);
    });

    it('lang', async () => {
      const expected = prismHighlight(fixture, {
        lang: 'js',
        caption: '<span>Hello world</span><a href="/downloads/code/test.js">view raw</a>'
      });

      const result = await code('Hello world lang:js test.js');
      result.should.eql(expected);
    });

    it('from', async () => {
      const fixture = [
        '}'
      ].join('\n');
      const expected = prismHighlight(fixture, {
        lang: 'js',
        caption: '<span>Hello world</span><a href="/downloads/code/test.js">view raw</a>'
      });

      const result = await code('Hello world lang:js from:3 test.js');
      result.should.eql(expected);
    });

    it('to', async () => {
      const fixture = [
        'if (tired && night) {',
        '  sleep();'
      ].join('\n');
      const expected = prismHighlight(fixture, {
        lang: 'js',
        caption: '<span>Hello world</span><a href="/downloads/code/test.js">view raw</a>'
      });

      const result = await code('Hello world lang:js to:2 test.js');
      result.should.eql(expected);
    });

    it('from and to', async () => {
      const fixture = [
        'sleep();'
      ].join('\n');
      const expected = prismHighlight(fixture, {
        lang: 'js',
        caption: '<span>Hello world</span><a href="/downloads/code/test.js">view raw</a>'
      });

      const result = await code('Hello world lang:js from:2 to:2 test.js');
      result.should.eql(expected);
    });

    it('title', async () => {
      const expected = prismHighlight(fixture, {
        lang: 'js',
        caption: '<span>Hello world</span><a href="/downloads/code/test.js">view raw</a>'
      });

      const result = await code('Hello world test.js');
      result.should.eql(expected);
    });

    it('uses html tag in title', async () => {
      const expected = prismHighlight(fixture, {
        lang: 'js',
        caption: `<span>${escapeHTML('<strong>Bold</strong>')}</span><a href="/downloads/code/test.js">view raw</a>`
      });

      const result = await code('<strong>Bold</strong> test.js');
      result.should.eql(expected);
    });

    it('file not found', async () => {
      const result = await code('nothing');
      should.not.exist(result);
    });

    it('disabled', async () => {
      hexo.config.syntax_highlighter = '';

      const result = await code('test.js');
      result.should.eql('<pre><code>' + fixture + '</code></pre>');
    });
  });
});

describe('include_code_j2', () => {
  const hexo = new Hexo(join(__dirname, 'include_code_test'));
  require('../../../lib/plugins/highlight/')(hexo);
  const includeCode = BluebirdPromise.method(tagIncludeCode(hexo)) as (arg1: string[]) => BluebirdPromise<string>;
  const path = join(hexo.source_dir, hexo.config.code_dir, 'test.j2');
  const defaultCfg = JSON.parse(JSON.stringify(hexo.config));

  const fixture = [
    '{{ 1 }}'
  ].join('\n');

  const code = args => includeCode(args.split(' '));

  before(async () => {
    await writeFile(path, fixture);
    await hexo.init();
    await hexo.load();
  });

  beforeEach(() => {
    hexo.config = JSON.parse(JSON.stringify(defaultCfg));
  });

  after(() => rmdir(hexo.base_dir));

  it('default', async () => {
    const expected = highlight(fixture, {
      lang: 'jinja2',
      caption: '<span>test.j2</span><a href="/downloads/code/test.j2">view raw</a>'
    });

    const result = await code('test.j2');
    result.should.eql(expected);
  });
});

describe('include_code_js with custom code_dir', () => {
  const hexo = new Hexo(join(__dirname, 'include_code_custom_code_dir_test'));
  require('../../../lib/plugins/highlight/')(hexo);
  const includeCode = BluebirdPromise.method(tagIncludeCode(hexo)) as (arg1: string[]) => BluebirdPromise<string>;

  const fixture = 'console.log(123);';

  const code = args => includeCode(args.split(' '));

  before(async () => {
    await writeFile(join(hexo.base_dir, 'package.json'), '{"hexo": {"version": "0.0.0"}}\n');
    await writeFile(join(hexo.base_dir, '_config.yml'), 'code_dir: snippets\n');
    await writeFile(join(hexo.source_dir, 'snippets', 'test.js'), fixture);
    await hexo.init();
    await hexo.load();
  });

  after(() => rmdir(hexo.base_dir));

  it('renders code from custom code_dir', async () => {
    const expected = highlight(fixture, {
      lang: 'js',
      caption: '<span>test.js</span><a href="/snippets/test.js">view raw</a>'
    });

    const result = await code('test.js');
    result.should.eql(expected);
  });
});

describe('include_code_js with normalized code_dir', () => {
  const fixture = 'console.log(123);';
  const cases = [
    { codeDir: 'downloads/code/', sourcePath: 'downloads/code/test.js' },
    { codeDir: './downloads/code', sourcePath: 'downloads/code/test.js' },
    { codeDir: './downloads/code/', sourcePath: 'downloads/code/test.js' },
    { codeDir: 'downloads//code', sourcePath: 'downloads/code/test.js' },
    { codeDir: 'downloads/./code', sourcePath: 'downloads/code/test.js' },
    { codeDir: 'downloads/code/.', sourcePath: 'downloads/code/test.js' },
    { codeDir: 'downloads\\code', sourcePath: 'downloads/code/test.js' },
    { codeDir: '.', sourcePath: 'test.js' },
    { codeDir: './', sourcePath: 'test.js' },
    { codeDir: './/', sourcePath: 'test.js' },
    { codeDir: '././', sourcePath: 'test.js' }
  ];

  for (const [index, { codeDir, sourcePath }] of cases.entries()) {
    it(`renders code with code_dir: ${codeDir}`, async () => {
      const hexo = new Hexo(join(__dirname, `include_code_normalized_code_dir_test_${index}`));
      require('../../../lib/plugins/highlight/')(hexo);
      const includeCode = BluebirdPromise.method(tagIncludeCode(hexo)) as (arg1: string[]) => BluebirdPromise<string>;
      const code = args => includeCode(args.split(' '));

      try {
        await writeFile(join(hexo.base_dir, 'package.json'), '{"hexo": {"version": "0.0.0"}}\n');
        await writeFile(join(hexo.base_dir, '_config.yml'), `code_dir: ${JSON.stringify(codeDir)}\n`);
        await writeFile(join(hexo.source_dir, sourcePath), fixture);
        await hexo.init();
        await hexo.load();

        should.exist(hexo.model('Code').findOne({ slug: sourcePath }));
        should.not.exist(hexo.model('Asset').findById(`source/${sourcePath}`));

        const expected = highlight(fixture, {
          lang: 'js',
          caption: `<span>test.js</span><a href="/${sourcePath}">view raw</a>`
        });

        const result = await code('test.js');
        result.should.eql(expected);
      } finally {
        await rmdir(hexo.base_dir);
      }
    });
  }
});
