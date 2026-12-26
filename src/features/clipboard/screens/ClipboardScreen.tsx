import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import type {RootStackParamList} from '../../../app/navigation/types';
import {colors, fontFamily} from '../../../core/theme';
import {EclipseHeader, RoundButton} from '../../../core/components/EclipseHeader';
import {SearchBar} from '../../../core/components/SearchBar';
import {ActionSheet} from '../../../core/components/ActionSheet';
import {PinLock} from '../../../core/components';
import {FilterPill} from '../../../core/components/FilterPill';
import type {ClipboardLink} from '../../../core/types';
import {EntryCard} from '../components/EntryCard';
import {EntrySheet} from '../components/EntrySheet';
import {matchesEntry} from '../utils/entries';
import {useClipboardStore} from '../store/useClipboardStore';

function ClipboardFilters() {
  const {folders, activeFolder, setActiveFolder, tags, activeTags, toggleTag} =
    useClipboardStore();
  if (!folders.length && !tags.length) return null;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.filters}
      keyboardShouldPersistTaps="handled"
    >
      <FilterPill
        title="Todo"
        active={activeFolder === null && !activeTags.length}
        onPress={() => setActiveFolder(null)}
      />
      {folders.map(folder => (
        <FilterPill
          key={folder.id}
          title={folder.name}
          active={activeFolder === folder.id}
          onPress={() => setActiveFolder(activeFolder === folder.id ? null : folder.id)}
        />
      ))}
      {tags.map(tag => (
        <FilterPill
          key={`tag-${tag.id}`}
          title={`#${tag.name}`}
          active={activeTags.includes(tag.id)}
          onPress={() => toggleTag(tag.id)}
        />
      ))}
    </ScrollView>
  );
}

function SavedEntries() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {links, activeFolder, activeTags, isPrivateMode, setPrivateMode, loading} =
    useClipboardStore();
  const [query, setQuery] = useState('');
  const [target, setTarget] = useState<ClipboardLink | null>(null);
  const [organize, setOrganize] = useState(false);
  const [prompt, setPrompt] = useState(false);
  const entries = useMemo(
    () => (query.trim() ? links.filter(entry => matchesEntry(entry, query)) : links),
    [links, query],
  );
  const filtered = !!query || activeFolder !== null || !!activeTags.length;

  const changeMode = () => {
    if (isPrivateMode) setPrivateMode(false);
    else setPrompt(true);
  };
  const add = () =>
    navigation.navigate('AddItem', {
      isPrivate: isPrivateMode,
      folderId: activeFolder ?? undefined,
    });
  const unlock = () => {
    useClipboardStore.setState({isVaultUnlocked: true});
    setPrivateMode(true);
  };

  return (
    <View style={styles.page}>
      <FlatList
        data={entries}
        keyExtractor={entry => String(entry.id)}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <>
            <EclipseHeader
              title="Clipboard"
              onAdd={add}
              addLabel="Guardar un enlace o una nota"
            >
              <RoundButton
                icon={isPrivateMode ? 'unlock' : 'lock'}
                tone={isPrivateMode ? 'accent' : 'plain'}
                label={isPrivateMode ? 'Bloquear y volver' : 'Abrir Clipboard privado'}
                onPress={changeMode}
              />
            </EclipseHeader>
            <SearchBar
              placeholder="Buscar texto, links o notas"
              value={query}
              onChange={setQuery}
            />
            <ClipboardFilters />
            <View style={styles.heading}>
              <Text accessibilityRole="header" style={styles.title}>
                {isPrivateMode ? 'Privados' : 'Guardados'}
              </Text>
              <Text style={styles.count}>{entries.length}</Text>
              <RoundButton
                icon="sliders"
                tone="plain"
                label="Organizar Clipboard"
                onPress={() => setOrganize(true)}
              />
            </View>
          </>
        }
        renderItem={({item}) => <EntryCard entry={item} onOpen={() => setTarget(item)} />}
        ListEmptyComponent={
          !loading ? (
            <View style={styles.empty}>
              <Text style={styles.hint}>
                {filtered
                  ? 'No encontramos coincidencias.'
                  : 'Guardá notas o enlaces para copiarlos cuando los necesites.'}
              </Text>
              {!filtered && (
                <Pressable onPress={add}>
                  <Text style={styles.action}>Crear el primero</Text>
                </Pressable>
              )}
            </View>
          ) : null
        }
      />
      {target && <EntrySheet entry={target} onClose={() => setTarget(null)} />}
      {organize && (
        <ActionSheet
          title="Organizar"
          onClose={() => setOrganize(false)}
          actions={[
            {
              title: 'Carpetas',
              icon: 'folder',
              onPress: () => navigation.navigate('ManageFolders'),
            },
            {
              title: 'Etiquetas',
              icon: 'tag',
              onPress: () => navigation.navigate('ManageTags'),
            },
          ]}
        />
      )}
      {prompt && (
        <Modal
          visible
          statusBarTranslucent
          navigationBarTranslucent
          onRequestClose={() => setPrompt(false)}
        >
          <PinLock onExit={() => setPrompt(false)} onUnlock={unlock} />
        </Modal>
      )}
    </View>
  );
}

export function ClipboardScreen() {
  const {isPrivateMode, isVaultUnlocked, loadLinks, loadFolders, loadTags, lockVault} =
    useClipboardStore();
  useEffect(() => lockVault, [lockVault]);
  useFocusEffect(
    useCallback(() => {
      if (!useClipboardStore.getState().isPrivateMode) {
        loadLinks();
        loadFolders();
        loadTags();
      }
    }, [loadLinks, loadFolders, loadTags]),
  );
  if (isPrivateMode && !isVaultUnlocked) return null;
  return <SavedEntries key={isPrivateMode ? 'private' : 'public'} />;
}

const styles = StyleSheet.create({
  page: {flex: 1, backgroundColor: colors.backgroundDark},
  content: {paddingBottom: 24},
  filters: {paddingHorizontal: 20, gap: 7},
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    marginBottom: 8,
    marginLeft: 20,
    marginRight: 10,
    gap: 9,
  },
  title: {
    flex: 1,
    fontFamily: fontFamily.bold,
    fontSize: 22,
    letterSpacing: -0.6,
    color: colors.textPrimary,
  },
  count: {color: colors.textSecondary, fontFamily: fontFamily.medium, fontSize: 14},
  empty: {padding: 32, alignItems: 'center', gap: 16},
  hint: {
    fontFamily: fontFamily.regular,
    color: colors.textSecondary,
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
  },
  action: {fontFamily: fontFamily.semiBold, color: colors.primary, fontSize: 15, padding: 12},
});
