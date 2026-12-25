import { extname } from 'path';
import type Hexo from '../hexo';
import type { AssetSchema } from '../types';
import type Document from 'warehouse/dist/document';

// Asset tags need the same output path as the generator, including skip_render.
export function getAssetOutput(ctx: Hexo, asset: Document<AssetSchema>): { path: string; renderable: boolean } {
  const { path } = asset;
  const renderable = asset.renderable && ctx.render.isRenderable(path);
  if (!renderable) return { path, renderable };

  const filename = path.substring(0, path.length - extname(path).length);
  return { path: `${filename}.${ctx.render.getOutput(path)}`, renderable };
}
