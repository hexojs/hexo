import BluebirdPromise from 'bluebird';
import Hexo from '../../../lib/hexo';
import tagAssetPath from '../../../lib/plugins/tag/asset_path';
import chai from 'chai';
const should = chai.should();

describe('asset_path', () => {
  const hexo = new Hexo(__dirname);
  const assetPathTag = tagAssetPath(hexo);
  const Post = hexo.model('Post');
  const PostAsset = hexo.model('PostAsset');
  let post;

  hexo.config.permalink = ':title/';

  function assetPath(args) {
    return assetPathTag.call(post, args.split(' '));
  }

  before(() => hexo.init().then(() => Post.insert({
    source: 'foo.md',
    slug: 'foo'
  })).then(post_ => {
    post = post_;

    return BluebirdPromise.all([
      PostAsset.insert({
        _id: 'bar',
        slug: 'bar',
        post: post._id
      }),
      PostAsset.insert({
        _id: 'bár',
        slug: 'bár',
        post: post._id
      }),
      PostAsset.insert({
        _id: 'spaced asset',
        slug: 'spaced asset',
        post: post._id
      })
    ]);
  }));

  it('default', () => {
    assetPath('bar').should.eql('/foo/bar');
  });

  it('uses the rendered extension for a nested asset', async () => {
    const slug = 'files/资料.yml';
    await PostAsset.insert({ _id: slug, slug, post: post._id });
    assetPath(slug).should.eql('/foo/files/%E8%B5%84%E6%96%99.json');
  });

  it('keeps the original extension when rendering is skipped', async () => {
    const slug = 'raw.yml';
    await PostAsset.insert({ _id: slug, slug, post: post._id, renderable: false });
    assetPath(slug).should.eql('/foo/raw.yml');
  });

  it('should encode path', () => {
    assetPath('bár').should.eql('/foo/b%C3%A1r');
  });

  it('with space', () => {
    // {% asset_path "spaced asset" %}
    assetPathTag.call(post, ['spaced asset'])
      .should.eql('/foo/spaced%20asset');
  });

  it('no slug', () => {
    should.not.exist(assetPath(''));
  });

  it('asset not found', () => {
    should.not.exist(assetPath('boo'));
  });
});
