import { useEffect, useRef, useState } from "react";
import { Image } from "react-native";
import { appFetch } from "../../api/transport";
import { AuthedSource } from "../../utils/authedImage";
import type { AuthedImageProps } from "./AuthedImage";

/**
 * Loads an image that needs headers and hands out an address for its bytes, which is released again when the image
 * changes or goes away. While a new token only reloads the same picture, the old one stays on screen.
 */
function useBlobUrl({ headers, uri }: AuthedSource, onError?: () => void) {
  const [loaded, setLoaded] = useState<{ blobUrl: string; uri: string } | null>(null);
  const authorization = headers?.Authorization;
  const failed = useRef(onError);
  failed.current = onError;

  useEffect(() => {
    if (!authorization) return;
    let current = true;

    appFetch(uri, { headers: { Authorization: authorization } })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Status ${response.status}`);
        const blob = await response.blob();
        if (current) setLoaded({ blobUrl: URL.createObjectURL(blob), uri });
      })
      .catch((error: unknown) => {
        console.warn("Bild konnte nicht geladen werden", error);
        if (current) failed.current?.();
      });

    return () => {
      current = false;
    };
  }, [authorization, uri]);

  // Runs when another picture replaced this address, and when the image goes away.
  useEffect(() => {
    if (!loaded) return;
    return () => URL.revokeObjectURL(loaded.blobUrl);
  }, [loaded]);

  return loaded?.uri === uri ? loaded.blobUrl : null;
}

/** The web version of `AuthedImage`: React Native for web drops the `headers` of an image. */
export function AuthedImage({ onError, source, ...props }: AuthedImageProps) {
  const blobUrl = useBlobUrl(source, onError);
  const uri = source.headers ? blobUrl : source.uri;

  // Without an address the picture is still loading. The empty image keeps its place and size.
  return <Image {...props} onError={onError} source={uri ? { uri } : undefined} />;
}
