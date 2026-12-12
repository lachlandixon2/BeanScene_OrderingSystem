import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { colors } from '../../theme/colors';
import { theme } from '../../theme/theme';

type MenuPhotoProps = {
  photoUrl?: string;
  name: string;
  large?: boolean;
  thumbnail?: boolean;
  compact?: boolean;
};

function isDocumentedPhotoUrl(photoUrl?: string): photoUrl is string {
  if (!photoUrl) return false;
  try {
    const url = new URL(photoUrl);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export function MenuPhoto({
  photoUrl,
  name,
  large = false,
  thumbnail = false,
  compact = false,
}: MenuPhotoProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const failed = failedUrl === photoUrl;
  const canLoad = isDocumentedPhotoUrl(photoUrl) && !failed;

  return (
    <View style={[
      styles.photo,
      large ? styles.large : null,
      thumbnail ? styles.thumbnail : null,
      compact ? styles.compactThumbnail : null,
    ]}>
      {canLoad ? (
        <Image
          source={{ uri: photoUrl }}
          style={styles.image}
          resizeMode="cover"
          accessibilityLabel={`${name} photo`}
          onError={() => setFailedUrl(photoUrl)}
        />
      ) : (
        <View style={styles.fallback} accessibilityLabel={`${name} photo unavailable`}>
          <Text style={[styles.initial, thumbnail ? styles.thumbnailInitial : null]}>
            {name.trim().charAt(0).toUpperCase() || '?'}
          </Text>
          <Text style={[styles.fallbackText, thumbnail ? styles.thumbnailFallbackText : null]}>
            Photo unavailable
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  photo: {
    height: 140,
    backgroundColor: colors.beanPaleGold,
  },
  large: { height: 280 },
  thumbnail: { width: 128, height: 72, borderRadius: theme.radii.md, overflow: 'hidden' },
  compactThumbnail: { width: 80, height: 68 },
  image: { width: '100%', height: '100%' },
  fallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
  },
  initial: {
    color: colors.beanDarkBlue,
    fontFamily: theme.fonts.bold,
    fontSize: 36,
  },
  thumbnailInitial: { fontSize: 24 },
  fallbackText: {
    color: colors.textMuted,
    fontFamily: theme.fonts.regular,
    fontSize: 13,
  },
  thumbnailFallbackText: { fontSize: 10 },
});
