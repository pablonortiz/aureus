import React, {useCallback, useEffect, useRef, useState} from 'react';
import {FlatList, Pressable, StyleSheet, useWindowDimensions, View} from 'react-native';
import {useNavigation, useRoute, type RouteProp} from '@react-navigation/native';
import {colors} from '../../../core/theme';
import type {RootStackParamList} from '../../../app/navigation/types';
import type {GalleryMedia} from '../../../core/types';
import {useGalleryStore} from '../store/useGalleryStore';
import {ViewerPage} from '../components/ViewerPage';
import {ViewerControls} from '../components/ViewerControls';
import {ViewerSheets, type ViewerPanel} from '../components/ViewerSheets';

export function MediaViewerScreen() {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<RootStackParamList, 'MediaViewer'>>();
  const {width} = useWindowDimensions();
  const {isUnlocked, media} = useGalleryStore();
  const [selected, setSelected] = useState(route.params.mediaId);
  const [panel, setPanel] = useState<ViewerPanel | null>(null);
  const [visible, setVisible] = useState(true);
  const [zoomed, setZoomed] = useState(false);
  const pager = useRef<FlatList<GalleryMedia>>(null);
  const index = media.findIndex(file => file.id === selected);
  const current = media[index];

  useEffect(() => {
    if (!isUnlocked || !current) navigation.goBack();
  }, [current, isUnlocked, navigation]);

  useEffect(() => {
    if (current?.media_type !== 'video' || !visible || panel) return;
    const timer = setTimeout(() => setVisible(false), 3500);
    return () => clearTimeout(timer);
  }, [visible, current, panel]);

  const toggle = useCallback(() => setVisible(shown => !shown), []);
  const select = (next: number) => {
    const file = media[next];
    if (!file || file.id === selected) return;
    setSelected(file.id);
    setZoomed(false);
    setVisible(true);
  };

  const step = (delta: number) => {
    const next = index + delta;
    select(next);
    pager.current?.scrollToIndex({index: next, animated: true});
  };

  if (!isUnlocked || !current) return null;
  return (
    <View style={styles.container}>
      <FlatList
        ref={pager}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        data={media}
        key={width}
        initialScrollIndex={index}
        keyExtractor={item => String(item.id)}
        getItemLayout={(_media, position) => ({
          length: width,
          offset: position * width,
          index: position,
        })}
        onMomentumScrollEnd={event =>
          select(Math.round(event.nativeEvent.contentOffset.x / width))
        }
        scrollEnabled={!zoomed}
        windowSize={3}
        initialNumToRender={3}
        maxToRenderPerBatch={3}
        renderItem={({item}) => (
          <ViewerPage
            file={item}
            active={current.id === item.id}
            paused={!!panel}
            onTap={toggle}
            onZoom={setZoomed}
          />
        )}
      />
      {visible && (
        <ViewerControls
          file={current}
          index={index}
          onOpen={setPanel}
          onBack={() => navigation.goBack()}
          onStep={step}
        />
      )}
      {!visible && current.media_type === 'video' && (
        <Pressable
          accessibilityLabel="Mostrar opciones"
          style={styles.show}
          onPress={toggle}
        />
      )}
      {panel && <ViewerSheets file={current} panel={panel} onChange={setPanel} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: colors.black},
  show: {position: 'absolute', top: 0, left: 0, right: 0, height: '18%'},
});
