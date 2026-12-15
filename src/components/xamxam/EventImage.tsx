export default function EventImage({
  imageUrl,
  alt,
  className,
}: {
  imageUrl?: string | null;
  alt: string;
  className: string;
}) {
  if (!imageUrl) return null;

  const image =
    // Arbitrary admin-provided hosts cannot be enumerated in next/image config.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={imageUrl}
      alt={alt}
      loading="lazy"
      decoding="async"
      className={className}
    />
  return image;
}
