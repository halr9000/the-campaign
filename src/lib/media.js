const ensureLeadingSlash = (value) => value.startsWith('/') ? value : `/${value}`;

export function normalizeMediaItem(item, baseUrl = '/') {
  const base = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const resolve = (value) => `${base}${ensureLeadingSlash(value).slice(1)}`;
  const type = item.type === 'panorama' ? 'panorama' : 'image';
  const src = resolve(item.src);
  return {
    src,
    preview: resolve(item.preview ?? item.src),
    alt: item.alt ?? '',
    type,
    title: item.title ?? '',
    author: item.author ?? '',
    caption: item.caption ?? '',
  };
}

export function normalizeMediaItems(items = [], baseUrl = '/') {
  return items.map((item) => normalizeMediaItem(item, baseUrl));
}

export function getPanoramaConfig(item) {
  return {
    type: 'equirectangular',
    panorama: item.src,
    preview: item.preview,
    ...(item.title ? { title: item.title } : {}),
    ...(item.author ? { author: item.author } : {}),
    autoLoad: true,
    orientationOnByDefault: true,
    showControls: false,
    compass: false,
  };
}
