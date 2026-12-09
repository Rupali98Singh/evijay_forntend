import { useEffect, useState } from "react";
import API from "../services/api";

function AuthenticatedImage({ src, alt, ...imageProps }) {
  const [loadedImage, setLoadedImage] = useState(null);
  const imageUrl = src ? new URL(src, window.location.origin) : null;
  const isProtectedFile = Boolean(imageUrl?.pathname.includes("/files/"));

  useEffect(() => {
    if (!isProtectedFile) return undefined;
    let objectUrl;
    let active = true;
    const requestPath = imageUrl.pathname.replace(/^\/api/, "");
    API.get(requestPath, { responseType: "blob" })
      .then((response) => {
        objectUrl = URL.createObjectURL(response.data);
        if (active) setLoadedImage({ src, url: objectUrl });
        else URL.revokeObjectURL(objectUrl);
      })
      .catch((error) => console.error("Unable to load profile image:", error.message));

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [imageUrl?.pathname, isProtectedFile, src]);

  const displayUrl = isProtectedFile
    ? loadedImage?.src === src ? loadedImage.url : ""
    : src;
  return displayUrl ? <img src={displayUrl} alt={alt} {...imageProps} /> : null;
}

export default AuthenticatedImage;
