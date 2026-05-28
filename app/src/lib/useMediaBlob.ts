import { useEffect, useState } from 'react';
import { getBlob } from '../db/media';

export function useMediaBlob(blobKey: string | undefined | null): string | null {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let createdUrl: string | null = null;

    if (!blobKey) {
      setUrl(null);
      return;
    }

    void getBlob(blobKey).then((blob) => {
      if (cancelled || !blob) return;
      createdUrl = URL.createObjectURL(blob);
      setUrl(createdUrl);
    });

    return () => {
      cancelled = true;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [blobKey]);

  return url;
}
