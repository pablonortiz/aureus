import React, {useEffect, useState} from 'react';
import {Image, StyleSheet, Text, View} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import {colors, fontFamily} from '../../../core/theme';
import type {GalleryMedia} from '../../../core/types';
import {vaultService} from '../services/vaultService';

export function MediaPreview({file}: {file: GalleryMedia}) {
  const video = file.media_type === 'video';
  const [phase, setPhase] = useState<'initial' | 'generating' | 'retry' | 'failed'>('initial');
  const uri = video
    ? vaultService.getThumbnailUri(file.filename)
    : vaultService.getFileUri(file.vault_path);

  useEffect(() => {
    if (phase !== 'generating') return;
    const controller = new AbortController();
    vaultService.generateThumbnail(file.filename, controller.signal).then(path => {
      if (!controller.signal.aborted) setPhase(path ? 'retry' : 'failed');
    });
    return () => controller.abort();
  }, [file.filename, phase]);

  if (phase === 'generating') return null;
  if (phase === 'failed')
    return (
      <View style={styles.missing}>
        <Feather name={video ? 'video' : 'image'} size={23} color={colors.textSecondary} />
        <Text style={styles.hint}>{video ? 'Video' : 'Sin vista previa'}</Text>
      </View>
    );
  return (
    <Image
      source={{uri}}
      style={styles.image}
      resizeMode="cover"
      onError={() => setPhase(video && phase === 'initial' ? 'generating' : 'failed')}
    />
  );
}

const styles = StyleSheet.create({
  image: {height: '100%', width: '100%'},
  missing: {flex: 1, justifyContent: 'center', alignItems: 'center', gap: 7},
  hint: {fontFamily: fontFamily.medium, fontSize: 11, color: colors.textSecondary},
});
