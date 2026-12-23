/**
 * Google's public sample-video bucket (used by some templates) now answers 403,
 * so those addresses are swapped for free (CC0) sample clips that still play.
 */
const DEAD_SAMPLE = /^https:\/\/commondatastorage\.googleapis\.com\/gtv-videos-bucket\/sample\/([^/?#]+)/i

const REPLACEMENTS: Record<string, string> = {
  'BigBuckBunny.mp4': 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
  'ElephantsDream.mp4': 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/friday.mp4',
  'ForBiggerBlazes.mp4': 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
  'WeAreGoingOnBullrun.mp4': 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/friday.mp4',
  'TearsOfSteel.mp4': 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
}

export function fixSampleMediaUrl(url: string): string {
  const m = DEAD_SAMPLE.exec(url || '')
  if (!m) return url
  return REPLACEMENTS[m[1]] ?? 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4'
}

/** Unsplash photos templates used that have since been deleted, each with a live photo of the same subject */
const DEAD_PHOTOS: Record<string, string> = {
  '1540518614846-7ede433c4ef9': '1555041469-a586c61ea9bc', // furniture magazine -> mid-century lounge
  '1477959858617-67f30bc75b82': '1505666287802-931dc83948e9', // storyboard shot
  '1519766304817-4f37bda74a29': '1519861531473-9200262188bf', // storyboard shot
  '1580481077195-c3a821a58875': '1567538096630-e0c55bd6374c', // chair
  '1541888946425-d0fbb186156f': '1512917774080-9991f1c4c750', // desert modernist architecture
  '1524813686514-a57563d77d66': '1576013551627-0cc20b96c2a7', // pool
  '1534943441045-1009d7c0ac9b': '1504674900247-0877df9cc836', // food
  '1556742049-0a67e557224f': '1580519542036-c47de6196ba5', // cash
  '1513519245088-02929401500b': '1538688525198-9b88f6f53126', // interior
}

export function fixSampleImageUrl(url: string): string {
  const m = /images\.unsplash\.com\/photo-([0-9a-f]+-[0-9a-f]+)/i.exec(url || '')
  const live = m && DEAD_PHOTOS[m[1]]
  return live ? url.replace(m[1], live) : url
}
