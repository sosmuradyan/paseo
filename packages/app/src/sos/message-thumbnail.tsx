import { useEffect, useMemo, useState } from "react";
import { Image, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { AttachmentMetadata } from "@/attachments/types";
import { useAttachmentPreviewUrl } from "@/attachments/use-attachment-preview-url";

// SOS: Air shows an image you sent whole, not as a 48px cropped square. Sent images keep
// their aspect ratio inside this box; clicking still opens upstream's lightbox (message.tsx).
const MAX_HEIGHT = 112;
const MAX_WIDTH = 320;
const MIN_WIDTH = 48;

function fit(width: number, height: number) {
  if (width <= 0 || height <= 0) return { width: MAX_HEIGHT, height: MAX_HEIGHT };
  const ratio = width / height;
  const h = Math.min(MAX_HEIGHT, height);
  const w = h * ratio;
  if (w > MAX_WIDTH) return { width: MAX_WIDTH, height: Math.max(24, MAX_WIDTH / ratio) };
  return { width: Math.max(MIN_WIDTH, w), height: h };
}

/** Whole-image preview for a sent message (Electron shell only). */
export function SosMessageThumbnail({ metadata }: { metadata: AttachmentMetadata }) {
  const preview = useAttachmentPreviewUrl(metadata);
  const uri = preview.status === "ready" ? preview.url : null;
  const [natural, setNatural] = useState<{ width: number; height: number } | null>(null);
  useEffect(() => {
    if (!uri) return;
    let live = true;
    Image.getSize(
      uri,
      (width, height) => live && setNatural({ width, height }),
      () => live && setNatural({ width: MAX_HEIGHT, height: MAX_HEIGHT }),
    );
    return () => {
      live = false;
    };
  }, [uri]);
  const size = useMemo(() => (natural ? fit(natural.width, natural.height) : null), [natural]);
  const source = useMemo(() => (uri ? { uri } : null), [uri]);
  if (!source || !size) {
    return <SosMessageThumbnailPlaceholder />;
  }
  return <Image source={source} resizeMode="contain" style={[styles.image, size]} />;
}

export function SosMessageThumbnailPlaceholder() {
  return <View style={styles.placeholder} />;
}

const styles = StyleSheet.create((theme) => ({
  image: {
    backgroundColor: theme.colors.surface1,
  },
  placeholder: {
    width: MAX_HEIGHT,
    height: MAX_HEIGHT,
    backgroundColor: theme.colors.surface1,
  },
}));
