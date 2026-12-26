import React, {useState} from 'react';
import {Image, StyleSheet, Text, useWindowDimensions, View} from 'react-native';
import Video from 'react-native-video';
import type {GalleryMedia} from '../../../core/types';
import {colors, fontFamily} from '../../../core/theme';
import {vaultService} from '../services/vaultService';
import {ZoomableView} from './ZoomableView';

interface ViewerPageProps {
  file: GalleryMedia;
  active: boolean;
  paused: boolean;
  onTap: () => void;
  onZoom: (zoom: boolean) => void;
}

export function ViewerPage({file, active, paused, onTap, onZoom}: ViewerPageProps) {
  const {width, height} = useWindowDimensions();
  const [failed, setFailed] = useState(false);
  const video = file.media_type === 'video';
  const uri = vaultService.getFileUri(file.vault_path);
  const thumbnail = vaultService.getThumbnailUri(file.filename);

  return (
    <View style={[styles.page, {width, height}]}>
      {failed ? (
        <Text style={styles.hint}>
          No se pudo abrir este archivo. Su registro se conserva.
        </Text>
      ) : (
        <ZoomableView
          onTap={video ? undefined : onTap}
          onZoomChange={onZoom}
          isActive={active}
        >
          {video && active ? (
            <Video
              source={{uri}}
              controls
              paused={paused}
              resizeMode="contain"
              onError={() => setFailed(true)}
              style={styles.file}
              bufferConfig={{
                minBufferMs: 2000,
                maxBufferMs: 5000,
                bufferForPlaybackMs: 1000,
                bufferForPlaybackAfterRebufferMs: 2000,
              }}
            />
          ) : (
            <Image
              source={{uri: video ? thumbnail : uri}}
              resizeMode="contain"
              style={styles.file}
              onError={() => {
                if (!video) setFailed(true);
              }}
            />
          )}
        </ZoomableView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: {alignItems: 'center', justifyContent: 'center', backgroundColor: colors.black},
  file: {width: '100%', height: '100%'},
  hint: {
    fontFamily: fontFamily.medium,
    color: colors.textSecondary,
    textAlign: 'center',
    padding: 30,
  },
});
