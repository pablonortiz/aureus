import React, {useState} from 'react';
import {FlatList, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import Feather from 'react-native-vector-icons/Feather';
import {colors, fontFamily} from '../../../core/theme';
import {EclipseHeader, RoundButton} from '../../../core/components/EclipseHeader';
import {FilterPill} from '../../../core/components/FilterPill';
import {SearchBar} from '../../../core/components/SearchBar';
import type {RootStackParamList} from '../../../app/navigation/types';
import {useAccounts} from '../hooks/useAccounts';
import {AccountCarousel} from '../components/AccountCarousel';
import {AccountSheets, type AccountSheet} from '../components/AccountSheets';
import {EmptyAccounts} from '../components/EmptyAccounts';
import {PlatformRow} from '../components/PlatformRow';

const filters = [
  ['all', 'Todas'],
  ['created', 'Creadas'],
  ['pending', 'Pendientes'],
  ['finished', 'Finalizadas'],
] as const;

export function AccountsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {
    accounts,
    account,
    loading,
    current,
    setIndex,
    hidden,
    toggleHidden,
    query,
    setQuery,
    status,
    setStatus,
    matches,
  } = useAccounts();
  const [sheet, setSheet] = useState<AccountSheet | null>(null);
  const searching = query !== null;
  const header = (
    <>
      <EclipseHeader
        title="Cuentas"
        onAdd={() => setSheet({type: 'new', account})}
        addLabel="Agregar cuenta o plataforma"
      >
        <RoundButton
          icon={hidden ? 'eye' : 'eye-off'}
          label={hidden ? 'Mostrar correos' : 'Ocultar correos'}
          tone="plain"
          onPress={toggleHidden}
        />
      </EclipseHeader>
      {!account ? (
        !loading && <EmptyAccounts onAdd={() => navigation.navigate('AddGmail')} />
      ) : (
        <>
          {searching ? (
            <>
              <SearchBar
                value={query}
                onChange={setQuery}
                onClose={() => setQuery(null)}
                placeholder="Buscar plataforma, alias o correo"
              />
              <Text style={styles.count}>
                En todas las cuentas · {matches.length}{' '}
                {matches.length === 1 ? 'resultado' : 'resultados'}
              </Text>
            </>
          ) : (
            <>
              <AccountCarousel
                accounts={accounts}
                current={current}
                hidden={hidden}
                onChange={setIndex}
                onMenu={selected => setSheet({type: 'menu', account: selected})}
                onBrowse={() => setSheet({type: 'browse'})}
              />
              <View style={styles.heading}>
                <Text accessibilityRole="header" style={styles.title}>
                  Plataformas
                </Text>
                <RoundButton
                  icon="search"
                  label="Buscar en todas las cuentas"
                  onPress={() => setQuery('')}
                />
              </View>
            </>
          )}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filters}
            keyboardShouldPersistTaps="handled"
          >
            {filters.map(([value, title]) => (
              <FilterPill
                key={value}
                title={title}
                active={status === value}
                onPress={() => setStatus(value)}
              />
            ))}
          </ScrollView>
        </>
      )}
    </>
  );

  return (
    <View style={styles.page}>
      <FlatList
        data={matches}
        ListHeaderComponent={header}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyExtractor={match => `${match.account.id}-${match.platform.platform_id}`}
        renderItem={({item, index}) => (
          <PlatformRow
            match={item}
            first={index === 0}
            last={index === matches.length - 1}
            searching={searching}
            hidden={hidden}
            onSelect={match => setSheet({type: 'platform', match})}
          />
        )}
        ListEmptyComponent={
          account ? (
            <Text style={styles.empty}>
              {status !== 'all' || searching
                ? 'Sin resultados para este filtro.'
                : 'Todavía no hay plataformas en esta cuenta.'}
            </Text>
          ) : null
        }
        ListFooterComponent={
          account ? (
            <Pressable
              style={styles.add}
              accessibilityRole="button"
              onPress={() => setSheet({type: searching ? 'new' : 'add', account})}
            >
              <Feather name="plus" color={colors.primary} size={18} />
              <Text style={styles.label}>
                {searching ? 'Agregar cuenta o plataforma' : 'Agregar plataforma'}
              </Text>
            </Pressable>
          ) : null
        }
      />
      {sheet && (
        <AccountSheets
          sheet={sheet}
          hidden={hidden}
          onChange={setSheet}
          onChoose={setIndex}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: {flex: 1, backgroundColor: colors.backgroundDark},
  content: {paddingBottom: 20},
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 20,
    marginRight: 17,
    marginBottom: 8,
  },
  title: {
    flex: 1,
    fontSize: 22,
    fontFamily: fontFamily.bold,
    letterSpacing: -0.6,
    color: colors.textPrimary,
  },
  filters: {paddingHorizontal: 20, gap: 7, paddingBottom: 17},
  add: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 7,
    padding: 18,
  },
  label: {fontSize: 14, fontFamily: fontFamily.medium, color: colors.primary},
  count: {
    marginHorizontal: 20,
    fontFamily: fontFamily.regular,
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 18,
  },
  empty: {
    fontFamily: fontFamily.regular,
    fontSize: 15,
    textAlign: 'center',
    color: colors.textSecondary,
    padding: 20,
  },
});
