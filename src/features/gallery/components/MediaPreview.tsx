import React, {useRef, useState} from 'react';
import {Image, StyleSheet, Text, View} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import {colors, fontFamily} from '../../../core/theme';
import type {GalleryMedia} from '../../../core/types';
import {vaultService} from '../services/vaultService';

export function MediaPreview({file}: {file: GalleryMedia}) {
  const video = file.media_type === 'video';
  const attempt = useRef(false);
  const [revision, setRevision] = useState(0);
  const [failed, setFailed] = useState(false);
  const uri = video
    ? vaultService.getThumbnailUri(file.filename)
    : vaultService.getFileUri(file.vault_path);

  const onError = async () => {
    if (video && !attempt.current) {
      attempt.current = true;
      if (await vaultService.generateThumbnail(file.filename)) {
        setRevision(1);
        return;
      }
    }
    setFailed(true);
  };

  if (failed)
    return (
      <View style={styles.missing}>
        <Feather name={video ? 'video' : 'image'} size={23} color={colors.textSecondary} />
        <Text style={styles.hint}>{video ? 'Video' : 'Sin vista previa'}</Text>
      </View>
    );
  return (
    <Image
      key={revision}
      source={{uri}}
      style={styles.image}
      resizeMode="cover"
      onError={onError}
    />
  );
}

const styles = StyleSheet.create({
  image: {height: '100%', width: '100%'},
  missing: {flex: 1, justifyContent: 'center', alignItems: 'center', gap: 7},
  hint: {fontFamily: fontFamily.medium, fontSize: 11, color: colors.textSecondary},
});
