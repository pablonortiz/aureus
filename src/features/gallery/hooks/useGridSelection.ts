import {useCallback, useEffect, useRef, useState} from 'react';
import {type FlatList, type GestureResponderEvent, View} from 'react-native';
import {useGalleryStore} from '../store/useGalleryStore';
import {mediaIndex, type MediaRow} from '../utils/mediaRows';

export function useGridSelection(rows: MediaRow[], stride: number, selectionMode: boolean) {
  const list = useRef<FlatList<MediaRow>>(null);
  const wrapper = useRef<View>(null);
  const [dragging, setDragging] = useState(false);
  const offset = useRef(0);
  const bounds = useRef({top: 0, left: 0, height: 0});
  const touch = useRef({horizontal: 0, vertical: 0});
  const visited = useRef(new Set<number>());
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const direction = useRef(0);

  const stopScroll = useCallback(() => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  }, []);

  const finish = useCallback(() => {
    stopScroll();
    visited.current.clear();
    setDragging(false);
  }, [stopScroll]);

  useEffect(() => {
    if (!selectionMode) finish();
    return stopScroll;
  }, [selectionMode, finish, stopScroll]);

  function measure() {
    wrapper.current?.measureInWindow((left, top, _width, height) => {
      bounds.current = {left, top, height};
    });
  }

  function start(index: number) {
    visited.current.add(index);
    const {toggleSelection, media} = useGalleryStore.getState();
    toggleSelection(media[index].id);
    setDragging(true);
  }

  function select() {
    const {horizontal, vertical} = touch.current;
    const index = mediaIndex(rows, stride, horizontal, vertical + offset.current);
    if (index < 0 || visited.current.has(index)) return;
    visited.current.add(index);
    const {media, toggleSelection, selectedIds} = useGalleryStore.getState();
    const file = media[index];
    if (file && !selectedIds.includes(file.id)) toggleSelection(file.id);
  }

  function move(event: GestureResponderEvent) {
    if (!visited.current.size) return;
    const {pageX, pageY} = event.nativeEvent;
    const {left, top, height} = bounds.current;
    const vertical = pageY - top;
    touch.current = {horizontal: pageX - left, vertical};
    select();
    direction.current = vertical < 55 ? -1 : vertical > height - 65 ? 1 : 0;
    if (!direction.current) stopScroll();
    else if (!timer.current) {
      timer.current = setInterval(() => {
        list.current?.scrollToOffset({
          offset: Math.max(0, offset.current + direction.current * 8),
          animated: false,
        });
        select();
      }, 20);
    }
  }

  return {list, wrapper, dragging, offset, start, measure, move, finish};
}
