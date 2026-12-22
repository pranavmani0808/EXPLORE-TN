import React, { useState } from "react";

const knownFailedUrls = new Set<string>();

// Never a stock picture: it would look like a photo of the place.
const PHOTO_COMING_SOON = "/images/photo-coming-soon.svg";

export interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  category?: string;
  fallbackSrc?: string;
}

export function SafeImage({ src, category: _category, fallbackSrc, alt = "", className, width = 800, height = 500, ...props }: SafeImageProps) {
  const defaultFallback = fallbackSrc || PHOTO_COMING_SOON;
  const initialSrc = (src && !knownFailedUrls.has(src)) ? src : defaultFallback;
  const [imgSrc, setImgSrc] = useState<string>(initialSrc);

  const handleError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    if (src) {
      knownFailedUrls.add(src);
    }
    if (imgSrc !== defaultFallback) {
      setImgSrc(defaultFallback);
    }
  };

  return (
    <img
      src={imgSrc}
      alt={alt}
      width={width}
      height={height}
      loading={props.loading || "lazy"}
      decoding={props.decoding || "async"}
      className={className}
      onError={handleError}
      {...props}
    />
  );
}
