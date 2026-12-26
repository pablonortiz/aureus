import React, {useEffect, useState} from 'react';
import {StatusBar, LogBox, AppState, StyleSheet} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {RootNavigator} from './navigation/RootNavigator';
import {getDatabase} from '../core/database';
import {needsUpgrade} from '../core/database/beforeUpdate';
import {useShareReceiver} from '../features/gallery/hooks/useShareReceiver';
import {createNotificationChannel} from '../features/tasks/services/notificationService';
import {updateTasksWidget} from '../features/tasks/services/widgetBridge';
import {BackupView} from '../features/backup/BackupView';
import {StartupScreen} from './StartupScreen';

LogBox.ignoreLogs(['Non-serializable values were found in the navigation state']);

type Startup = 'update' | 'backup' | 'error' | 'ready';

function openApp(confirmed = false): Startup {
  try {
    if (!confirmed && needsUpgrade()) return 'update';
    getDatabase();
    return 'ready';
  } catch {
    return 'error';
  }
}

function ReadyApp() {
  useShareReceiver();
  useEffect(() => {
    createNotificationChannel();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') updateTasksWidget();
    });
    return () => subscription.remove();
  }, []);
  return <RootNavigator />;
}

function Startup() {
  const [step, setStep] = useState(() => openApp());
  const proceed = () => setStep(openApp(true));
  if (step === 'ready') return <ReadyApp />;
  if (step === 'backup')
    return <BackupView onExit={() => setStep('update')} onComplete={proceed} />;
  return (
    <StartupScreen
      failed={step === 'error'}
      onRetry={() => setStep(openApp())}
      onProceed={proceed}
      onBackup={() => setStep('backup')}
    />
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
        <Startup />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({root: {flex: 1}});
