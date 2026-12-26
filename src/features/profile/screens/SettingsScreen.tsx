import React, {useState, useCallback} from 'react';
import {
  StyleSheet,
  Text,
  View,
  Pressable,
  ScrollView,
  Switch,
  Modal,
  Alert,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import type {RootStackParamList} from '../../../app/navigation/types';
import {useNavigation,useFocusEffect} from '@react-navigation/native';
import {colors, typography, fontFamily, borderRadius} from '../../../core/theme';
import {Icon,PinLock} from '../../../core/components';
import {useSettings} from '../hooks/useSettings';

type ExpandedSection = 'apariencia' | 'datos' | 'acerca' | null;

export function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const navigation=useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {
    storageStats,
    hasPin,
    notificationsEnabled,
    load,
    toggleNotifications,
  } = useSettings();

  const [expanded, setExpanded] = useState<ExpandedSection>(null);
  const [pinAction,setPinAction]=useState<'change'|'remove'|null>(null);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const toggleSection = (section: ExpandedSection) => {
    setExpanded(prev => (prev === section ? null : section));
  };

  function openPinModal() {
    if(!hasPin) return setPinAction('change');
    Alert.alert('Seguridad', 'El PIN protege tus datos privados.', [
      {text:'Cancelar',style:'cancel'},
      {text:'Eliminar PIN',style:'destructive',onPress:()=>setPinAction('remove')},
      {text:'Cambiar PIN',onPress:()=>setPinAction('change')},
    ]);
  }

  function completed() {
    setPinAction(null);
    load();
    Alert.alert(pinAction==='remove'?'PIN eliminado':'PIN guardado');
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, {paddingBottom: insets.bottom + 24}]}>

      <View style={styles.list}>
        {/* 1. Apariencia */}
        <Pressable
          style={styles.item}
          onPress={() => toggleSection('apariencia')}>
          <View style={styles.itemIcon}>
            <Icon name="palette" size={22} color={colors.primary} />
          </View>
          <View style={styles.itemInfo}>
            <Text style={styles.itemLabel}>Apariencia</Text>
            <Text style={styles.itemDesc}>Eclipse · Modo oscuro</Text>
          </View>
          <Icon
            name={expanded === 'apariencia' ? 'expand-less' : 'chevron-right'}
            size={20}
            color={colors.textMuted}
          />
        </Pressable>
        {expanded === 'apariencia' && (
          <View style={styles.expandedContent}>
            <View style={styles.infoRow}>
              <Icon name="dark-mode" size={18} color={colors.primary} />
              <Text style={styles.infoText}>
                Fondo azul noche, acentos lavanda y tipografía DM Sans.
              </Text>
            </View>
          </View>
        )}

        {/* 2. Notificaciones */}
        <View style={styles.item}>
          <View style={styles.itemIcon}>
            <Icon name="notifications" size={22} color={colors.primary} />
          </View>
          <View style={styles.itemInfo}>
            <Text style={styles.itemLabel}>Notificaciones</Text>
            <Text style={styles.itemDesc}>
              {notificationsEnabled ? 'Activadas' : 'Desactivadas'}
            </Text>
          </View>
          <Switch
            value={notificationsEnabled}
            onValueChange={toggleNotifications}
            trackColor={{
              false: colors.neutralDark,
              true: 'rgba(191, 203, 255, 0.4)',
            }}
            thumbColor={notificationsEnabled ? colors.primary : colors.textMuted}
          />
        </View>

        {/* 3. Seguridad */}
        <Pressable style={styles.item} onPress={openPinModal}>
          <View style={styles.itemIcon}>
            <Icon name="lock" size={22} color={colors.primary} />
          </View>
          <View style={styles.itemInfo}>
            <Text style={styles.itemLabel}>Seguridad</Text>
            <Text style={styles.itemDesc}>
              {hasPin ? 'PIN configurado' : 'Configurar PIN'}
            </Text>
          </View>
          <Icon name="chevron-right" size={20} color={colors.textMuted} />
        </Pressable>

        <Pressable style={styles.item} onPress={()=>navigation.navigate('Backup')}>
          <View style={styles.itemIcon}>
            <Icon name="shield" size={22} color={colors.primary} />
          </View>
          <View style={styles.itemInfo}>
            <Text style={styles.itemLabel}>Copia local</Text>
            <Text style={styles.itemDesc}>Guardar un ZIP cifrado</Text>
          </View>
          <Icon name="chevron-right" size={20} color={colors.textMuted} />
        </Pressable>

        {/* 4. Datos */}
        <Pressable
          style={styles.item}
          onPress={() => toggleSection('datos')}>
          <View style={styles.itemIcon}>
            <Icon name="storage" size={22} color={colors.primary} />
          </View>
          <View style={styles.itemInfo}>
            <Text style={styles.itemLabel}>Datos</Text>
            <Text style={styles.itemDesc}>
              {storageStats
                ? `${storageStats.totalRecords} registros`
                : 'Almacenamiento local'}
            </Text>
          </View>
          <Icon
            name={expanded === 'datos' ? 'expand-less' : 'chevron-right'}
            size={20}
            color={colors.textMuted}
          />
        </Pressable>
        {expanded === 'datos' && storageStats && (
          <View style={styles.expandedContent}>
            <Text style={styles.statsTitle}>ALMACENAMIENTO LOCAL</Text>
            <View style={styles.statsGrid}>
              <StatRow
                icon="content-paste"
                label="Clipboard público"
                value={`${storageStats.clipboardLinks} items · ${storageStats.clipboardFolders} carpetas · ${storageStats.clipboardTags} tags`}
              />
              <StatRow
                icon="email"
                label="Gmail"
                value={`${storageStats.gmailAccounts} cuentas · ${storageStats.platforms} plataformas`}
              />
              <StatRow
                icon="check-circle"
                label="Enfoque"
                value={`${storageStats.focusTasks} tareas · ${storageStats.focusSessions} sesiones`}
              />
              <StatRow
                icon="account-balance-wallet"
                label="Finanzas"
                value={`${storageStats.financeTransactions} transacciones · ${storageStats.financeCategories} categorías`}
              />
              <StatRow
                icon="image-search"
                label="Buscador"
                value={`${storageStats.sourceSearches} búsquedas · ${storageStats.sourceResults} resultados`}
              />
              <StatRow
                icon="radar"
                label="Radar"
                value={`${storageStats.radarSearches} búsquedas · ${storageStats.radarQueries} queries`}
              />
            </View>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalValue}>
                {storageStats.totalRecords} registros
              </Text>
            </View>
          </View>
        )}

        {/* 5. Acerca de */}
        <Pressable
          style={styles.item}
          onPress={() => toggleSection('acerca')}>
          <View style={styles.itemIcon}>
            <Icon name="info" size={22} color={colors.primary} />
          </View>
          <View style={styles.itemInfo}>
            <Text style={styles.itemLabel}>Acerca de</Text>
            <Text style={styles.itemDesc}>Aureus · Eclipse</Text>
          </View>
          <Icon
            name={expanded === 'acerca' ? 'expand-less' : 'chevron-right'}
            size={20}
            color={colors.textMuted}
          />
        </Pressable>
        {expanded === 'acerca' && (
          <View style={styles.expandedContent}>
            <View style={styles.aboutHeader}>
              <Text style={styles.aboutAppName}>AUREUS</Text>
              <Text style={styles.aboutVersion}>Eclipse</Text>
            </View>
            <Text style={styles.aboutDesc}>
              Tus cuentas, notas y herramientas en un solo lugar.
            </Text>
            <View style={styles.aboutDetails}>
              <AboutRow label="Plataforma" value="Android" />
              <AboutRow label="Framework" value="React Native" />
              <AboutRow label="Base de datos" value="SQLite (local)" />
              <AboutRow label="Desarrollador" value="Pablo Ortiz" />
            </View>
          </View>
        )}
      </View>

      {pinAction && <Modal visible statusBarTranslucent navigationBarTranslucent onRequestClose={()=>setPinAction(null)}>
        <PinLock action={pinAction} onExit={()=>setPinAction(null)} onUnlock={completed}/>
      </Modal>}
    </ScrollView>
  );
}

function StatRow({
  icon,
  label,
  value,
}: {
  icon: string;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.statRow}>
      <Icon name={icon} size={16} color={colors.primary} />
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

function AboutRow({label, value}: {label: string; value: string}) {
  return (
    <View style={styles.aboutRow}>
      <Text style={styles.aboutRowLabel}>{label}</Text>
      <Text style={styles.aboutRowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.backgroundDark,
  },
  content: {
    paddingTop: 16,
    paddingHorizontal: 24,
  },
  title: {
    ...typography.h1,
    color: colors.textPrimary,
    marginBottom: 24,
  },
  list: {
    gap: 0,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  itemIcon: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemInfo: {
    flex: 1,
  },
  itemLabel: {
    fontFamily: fontFamily.semiBold,
    fontSize: 16,
    color: colors.textPrimary,
  },
  itemDesc: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },

  // Expanded sections
  expandedContent: {
    backgroundColor: colors.surfaceDark,
    borderRadius: borderRadius.lg,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  infoText: {
    flex: 1,
    fontFamily: fontFamily.regular,
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 20,
  },

  // Storage stats
  statsTitle: {
    fontFamily: fontFamily.bold,
    fontSize: 11,
    letterSpacing: 2,
    color: 'rgba(191, 203, 255, 0.6)',
    textTransform: 'uppercase',
    marginBottom: 12,
  },
  statsGrid: {
    gap: 10,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  statLabel: {
    fontFamily: fontFamily.semiBold,
    fontSize: 13,
    color: colors.textPrimary,
    width: 72,
  },
  statValue: {
    flex: 1,
    fontFamily: fontFamily.regular,
    fontSize: 12,
    color: colors.textSecondary,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  totalLabel: {
    fontFamily: fontFamily.bold,
    fontSize: 14,
    color: colors.textPrimary,
  },
  totalValue: {
    fontFamily: fontFamily.bold,
    fontSize: 14,
    color: colors.primary,
  },

  // About
  aboutHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginBottom: 8,
  },
  aboutAppName: {
    fontFamily: fontFamily.extraBold,
    fontSize: 20,
    color: colors.primary,
    letterSpacing: 2,
  },
  aboutVersion: {
    fontFamily: fontFamily.medium,
    fontSize: 13,
    color: colors.textSecondary,
  },
  aboutDesc: {
    fontFamily: fontFamily.regular,
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: 16,
  },
  aboutDetails: {
    gap: 8,
  },
  aboutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  aboutRowLabel: {
    fontFamily: fontFamily.medium,
    fontSize: 13,
    color: colors.textMuted,
  },
  aboutRowValue: {
    fontFamily: fontFamily.semiBold,
    fontSize: 13,
    color: colors.textPrimary,
  },
});
