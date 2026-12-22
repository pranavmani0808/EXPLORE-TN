import React, { useState } from "react";
import { NoPhoto } from "@/components/ui/no-photo";
import { isUsablePhoto, photoUrl } from "@/lib/place-photos";

const knownFailedUrls = new Set<string>();

export interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  category?: string | undefined;
}

/** A place's own photo, or the shared "No photo yet" stand-in when it has none or the link is dead. */
export function SafeImage({
  src,
  category,
  alt = "",
  className,
  width = 800,
  height = 500,
  loading = "lazy",
  decoding = "async",
  onError,
  ...props
}: SafeImageProps) {
  const [failed, setFailed] = useState<string>();
  const url = isUsablePhoto(src) ? photoUrl(src) : undefined;

  if (!url || failed === url || knownFailedUrls.has(url)) {
    return <NoPhoto category={category} className={className} decorative={alt === ""} />;
  }
  return (
    <img
      src={url}
      alt={alt}
      width={width}
      height={height}
      loading={loading}
      decoding={decoding}
      className={className}
      onError={(e) => {
        knownFailedUrls.add(url);
        setFailed(url);
        onError?.(e);
      }}
      {...props}
    />
  );
}
