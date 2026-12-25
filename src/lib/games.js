import { statSync } from 'node:fs';
import { join } from 'node:path';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const IMAGE = /^[a-zA-Z0-9][a-zA-Z0-9._-]*\.(?:png|jpg|jpeg|webp|avif|gif)$/i;

function isFile(file) {
  try { return statSync(file).isFile(); } catch { return false; }
}

/** Validate catalog entries against the actual exported distributions. */
export function getGames(records, base, directory = join(process.cwd(), 'public', 'games')) {
  if (!Array.isArray(records)) throw new Error('The games catalog must be an array.');
  const seen = new Set();
  const prefix = base.endsWith('/') ? base : base + '/';
  return records.map((entry) => {
    const { slug, title, description, thumbnail } = entry ?? {};
    if (typeof slug !== 'string' || !SLUG.test(slug) || slug === 'index') {
      throw new Error(`Invalid game slug: ${slug}`);
    }
    if (seen.has(slug)) throw new Error(`Duplicate game slug: ${slug}`);
    seen.add(slug);
    if (typeof title !== 'string' || !title.trim() || typeof description !== 'string' || !description.trim()) {
      throw new Error(`Game ${slug} requires a title and description.`);
    }
    const folder = join(directory, slug);
    if (!isFile(join(folder, 'index.html'))) throw new Error(`Game ${slug} is missing its index.html export.`);
    if (thumbnail !== undefined && (typeof thumbnail !== 'string' || !IMAGE.test(thumbnail) || !isFile(join(folder, thumbnail)))) {
      throw new Error(`Game ${slug} needs an existing thumbnail image in its folder.`);
    }
    const href = `${prefix}games/${slug}/`;
    return { slug, title: title.trim(), description: description.trim(), href, image: thumbnail ? href + thumbnail : undefined };
  });
}
