const cache = new Map();

export function mediaSrc(name, width) {
  return `/media/${name}-${width}.webp`;
}

export function mediaSrcSet(name, widths) {
  if (!cache.has(name)) {
    cache.set(
      name,
      widths.map((width) => `${mediaSrc(name, width)} ${width}w`).join(", "),
    );
  }
  return cache.get(name);
}
