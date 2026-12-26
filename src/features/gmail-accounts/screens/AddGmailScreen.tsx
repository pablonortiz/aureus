import React, {useState} from 'react';
import {StyleSheet, Text, View, Alert, ScrollView} from 'react-native';
import {useNavigation, useRoute, type RouteProp} from '@react-navigation/native';
import {colors, fontFamily} from '../../../core/theme';
import {Button, Input, Header} from '../../../core/components';
import type {RootStackParamList} from '../../../app/navigation/types';
import {useGmailStore} from '../store/useGmailStore';
import {accountEmail, gmailPrefix} from '../utils/accountSearch';

export function AddGmailScreen() {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<RootStackParamList, 'AddGmail'>>();
  const {accounts, addAccount, setAccountLabel} = useGmailStore();
  const account = accounts.find(entry => entry.id === route.params?.accountId);
  const [address, setAddress] = useState('');
  const [label, setLabel] = useState(account?.label || '');
  const [loading, setLoading] = useState(false);
  const prefix = gmailPrefix(address);

  const save = async () => {
    if (!account && !prefix) {
      Alert.alert('Revisá la dirección', 'Usá tu usuario o la dirección completa de Gmail.');
      return;
    }
    setLoading(true);
    try {
      if (account) await setAccountLabel(account.id, label);
      else await addAccount(address, label);
      navigation.goBack();
    } catch (error) {
      Alert.alert(
        'No se pudo guardar',
        String(error).includes('UNIQUE') ? 'Esta cuenta ya existe.' : 'Intentá de nuevo.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Header
        title={account ? 'Editar alias' : 'Agregar cuenta'}
        onBack={() => navigation.goBack()}
      />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {!account && (
          <>
            <Text style={styles.label}>Gmail</Text>
            <Input
              value={address}
              placeholder="usuario@gmail.com"
              onChangeText={setAddress}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
            <Text style={styles.hint}>
              {prefix
                ? accountEmail(prefix)
                : 'Podés pegar la dirección completa o escribir solo el usuario.'}
            </Text>
          </>
        )}
        <Text style={styles.label}>Alias opcional</Text>
        <Input
          value={label}
          placeholder="Personal, trabajo, proyectos…"
          onChangeText={setLabel}
          maxLength={40}
        />
        <Text style={styles.hint}>
          {account
            ? 'El alias cambia el nombre de la tarjeta. Tu dirección y plataformas se conservan.'
            : 'Este registro se guarda en tu teléfono. No requiere contraseña ni acceso a tu correo.'}
        </Text>
        <Button
          title={account ? 'Guardar alias' : 'Agregar cuenta'}
          onPress={save}
          loading={loading}
          fullWidth
          style={styles.save}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: colors.backgroundDark},
  content: {padding: 22, gap: 11},
  label: {
    color: colors.textPrimary,
    fontFamily: fontFamily.semiBold,
    fontSize: 16,
    marginTop: 10,
  },
  hint: {
    color: colors.textSecondary,
    fontFamily: fontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  save: {marginTop: 20},
});
