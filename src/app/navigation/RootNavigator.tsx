import React from 'react';
import {PrivateClipboardGuard} from '../../features/clipboard/components/PrivateClipboardGuard';
import {NavigationContainer, useNavigationContainerRef} from '@react-navigation/native';
import {createNativeStackNavigator,type NativeStackHeaderProps} from '@react-navigation/native-stack';
import {Header} from '../../core/components/Header';
import {colors, fontFamily} from '../../core/theme';
import {BackupScreen} from '../../features/backup/BackupView';
import {SettingsScreen} from '../../features/profile/screens/SettingsScreen';
import {ProfileScreen} from '../../features/profile/screens/ProfileScreen';
import {RecentActivityScreen} from '../../features/home/screens/RecentActivityScreen';
import {useClipboardStore} from '../../features/clipboard/store/useClipboardStore';
import {MainTabNavigator} from './MainTabNavigator';
import {AddGmailScreen} from '../../features/gmail-accounts/screens/AddGmailScreen';
import {AddPlatformScreen} from '../../features/gmail-accounts/screens/AddPlatformScreen';
import {ManagePlatformsScreen} from '../../features/gmail-accounts/screens/ManagePlatformsScreen';
import {AddLinkScreen} from '../../features/clipboard/screens/AddLinkScreen';
import {AddItemScreen} from '../../features/clipboard/screens/AddItemScreen';
import {EditItemScreen} from '../../features/clipboard/screens/EditItemScreen';
import {ManageFoldersScreen} from '../../features/clipboard/screens/ManageFoldersScreen';
import {ManageTagsScreen} from '../../features/clipboard/screens/ManageTagsScreen';
import {FocusScreen} from '../../features/focus/screens/FocusScreen';
import {ReportImportScreen} from '../../features/finance/screens/ReportImportScreen';
import {FinanceScreen} from '../../features/finance/screens/FinanceScreen';
import {AddTransactionScreen} from '../../features/finance/screens/AddTransactionScreen';
import {FinanceSettingsScreen} from '../../features/finance/screens/FinanceSettingsScreen';
import {ManageRecurringScreen} from '../../features/finance/screens/ManageRecurringScreen';
import {AddRecurringScreen} from '../../features/finance/screens/AddRecurringScreen';
import {FinanceStatsScreen} from '../../features/finance/screens/FinanceStatsScreen';
import {PendingForecastScreen} from '../../features/finance/screens/PendingForecastScreen';
import {SourceFinderScreen} from '../../features/source-finder/screens/SourceFinderScreen';
import {SearchResultScreen} from '../../features/source-finder/screens/SearchResultScreen';
import {GalleryScreen} from '../../features/gallery/screens/GalleryScreen';
import {MediaViewerScreen} from '../../features/gallery/screens/MediaViewerScreen';
import {ManageGalleryCategoriesScreen} from '../../features/gallery/screens/ManageGalleryCategoriesScreen';
import {GalleryTrashScreen} from '../../features/gallery/screens/GalleryTrashScreen';
import {RadarScreen} from '../../features/radar/screens/RadarScreen';
import {RadarResultsScreen} from '../../features/radar/screens/RadarResultsScreen';
import {RadarSavedScreen} from '../../features/radar/screens/RadarSavedScreen';
import {TasksScreen} from '../../features/tasks/screens/TasksScreen';
import {AddTaskScreen} from '../../features/tasks/screens/AddTaskScreen';
import {EditTaskScreen} from '../../features/tasks/screens/EditTaskScreen';
import {ManageTaskCategoriesScreen} from '../../features/tasks/screens/ManageTaskCategoriesScreen';
import type {RootStackParamList} from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

const linking = {
  prefixes: ['aureus://'],
  config: {
    screens: {
      Tasks: 'tasks',
      AddTask: 'add-task',
      EditTask: 'edit-task/:taskId',
    },
  },
};

function sectionHeader({options,navigation}:NativeStackHeaderProps) {
  return <Header title={options.title||'Aureus'} onBack={()=>navigation.goBack()}/>;
}

export function RootNavigator() {
  const navigation = useNavigationContainerRef<RootStackParamList>();
  return (
    <NavigationContainer
      ref={navigation}
      linking={linking}
      theme={{
        dark: true,
        colors: {
          primary: colors.primary,
          background: colors.backgroundDark,
          card: colors.cardDark,
          text: colors.textPrimary,
          border: colors.borderGoldLight,
          notification: colors.primary,
        },
        fonts: {
          regular: {fontFamily: fontFamily.regular, fontWeight: '400'},
          medium: {fontFamily: fontFamily.medium, fontWeight: '500'},
          bold: {fontFamily: fontFamily.bold, fontWeight: '700'},
          heavy: {fontFamily: fontFamily.extraBold, fontWeight: '800'},
        },
      }}>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          header:sectionHeader,
          contentStyle: {backgroundColor: colors.backgroundDark},
          animation: 'slide_from_right',
        }}>
        <Stack.Screen name="MainTabs" component={MainTabNavigator} />
        <Stack.Screen name="Backup" component={BackupScreen}/>
        <Stack.Screen name="Settings" component={SettingsScreen} options={{headerShown:true,title:'Configuración'}}/>
        <Stack.Screen name="Profile" component={ProfileScreen} options={{headerShown:true,title:'Perfil'}}/>
        <Stack.Screen name="RecentActivity" component={RecentActivityScreen} options={{headerShown:true,title:'Actividad reciente'}}/>
        <Stack.Screen name="AddGmail" component={AddGmailScreen} />
        <Stack.Screen name="AddPlatform" component={AddPlatformScreen} />
        <Stack.Screen name="ManagePlatforms" component={ManagePlatformsScreen} />
        <Stack.Screen name="AddLink" component={AddLinkScreen} />
        <Stack.Screen name="AddItem" component={AddItemScreen} />
        <Stack.Screen name="EditItem" component={EditItemScreen} />
        <Stack.Screen name="ManageFolders" component={ManageFoldersScreen} />
        <Stack.Screen name="ManageTags" component={ManageTagsScreen} />
        <Stack.Screen name="Focus" component={FocusScreen} />
        <Stack.Screen name="ReportImport" component={ReportImportScreen} />
        <Stack.Screen name="Finance" component={FinanceScreen} />
        <Stack.Screen name="FinanceSettings" component={FinanceSettingsScreen} />
        <Stack.Screen name="AddTransaction" component={AddTransactionScreen} />
        <Stack.Screen name="ManageRecurring" component={ManageRecurringScreen} />
        <Stack.Screen name="AddRecurring" component={AddRecurringScreen} />
        <Stack.Screen name="FinanceStats" component={FinanceStatsScreen} />
        <Stack.Screen name="PendingForecast" component={PendingForecastScreen} />
        <Stack.Screen name="SourceFinder" component={SourceFinderScreen} />
        <Stack.Screen name="SearchResult" component={SearchResultScreen} />
        <Stack.Screen name="Gallery" component={GalleryScreen} />
        <Stack.Screen name="MediaViewer" component={MediaViewerScreen} />
        <Stack.Screen name="ManageGalleryCategories" component={ManageGalleryCategoriesScreen} />
        <Stack.Screen name="GalleryTrash" component={GalleryTrashScreen} />
        <Stack.Screen name="Radar" component={RadarScreen} />
        <Stack.Screen name="RadarResults" component={RadarResultsScreen} />
        <Stack.Screen name="RadarSaved" component={RadarSavedScreen} />
        <Stack.Screen name="Tasks" component={TasksScreen} />
        <Stack.Screen name="AddTask" component={AddTaskScreen} />
        <Stack.Screen name="EditTask" component={EditTaskScreen} />
        <Stack.Screen name="ManageTaskCategories" component={ManageTaskCategoriesScreen} />
      </Stack.Navigator>
      <PrivateClipboardGuard
        onExit={() => {
          navigation.resetRoot({index: 0, routes: [{name: 'MainTabs'}]});
          useClipboardStore.getState().lockVault();
        }}
      />
    </NavigationContainer>
  );
}
