import { Image, ImageProps } from "react-native";
import { AuthedSource } from "../../utils/authedImage";

export type AuthedImageProps = Omit<ImageProps, "onError" | "source"> & { onError?: () => void; source: AuthedSource };

/**
 * An image that may need the login token. Android sends the headers itself. The web build ignores them, so it has its
 * own loader in `AuthedImage.web.tsx`.
 */
export function AuthedImage(props: AuthedImageProps) {
  return <Image {...props} />;
}
