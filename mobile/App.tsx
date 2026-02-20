import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View, Text } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';

// Context
import { LanguageProvider } from './src/contexts/LanguageContext';

// Screens
import SplashScreen from './src/screens/SplashScreen';
import AuthScreen from './src/screens/AuthScreen';
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import { WelcomeScreen } from './src/screens/WelcomeScreen';
import { BrailleHomeScreen } from './src/screens/BrailleHomeScreen';
import { BrailleAlphabetScreen } from './src/screens/BrailleAlphabetScreen';
import BrailleDotTutorialScreen from './src/screens/BrailleDotTutorialScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { EditProfileScreen } from './src/screens/EditProfileScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import ProgressReportScreen from './src/screens/ProgressReportScreen';
import Colors from './src/constants/Colors';
import BrailleNumbersScreen from './src/screens/BrailleNumbersScreen';
import AnimalPracticeScreen from './src/screens/AnimalPracticeScreen';
import { BrailleStoryScreen } from './src/screens/BrailleStoryScreen';
import { HearingHomeScreen } from './src/screens/HearingHomeScreen';
import { HearingAlphabetScreen } from './src/screens/HearingAlphabetScreen';
import { HearingNumbersScreen } from './src/screens/HearingNumbersScreen';
import { LanguageSelectionScreen } from './src/screens/LanguageSelectionScreen';

// Types
type RootStackParamList = {
  LanguageSelection: undefined;
  Splash: undefined;
  Auth: undefined;
  Login: undefined;
  Register: undefined;
  Welcome: undefined;
  BrailleHome: undefined;
  BrailleAlphabet: undefined;
  BrailleDotTutorial: undefined;
  BrailleNumbers: undefined;
  Profile: undefined;
  EditProfile: undefined;
  Settings: undefined;
  ProgressReport: undefined;
  SignLanguageHome: undefined;
  HearingHome: undefined;
  HearingProfile: undefined;
  HearingAlphabet: undefined;
  HearingNumbers: undefined;
  AnimalPractice: { word: string; soundUrl: string; sourceUrl?: string };
  BrailleStory: undefined;
};

const Stack = createStackNavigator<RootStackParamList>();

export default function App() {
  // Placeholder screens - sonraki adımlarda geliştirilecek
  const SignLanguageHomeScreen = () => (
    <View style={styles.placeholderContainer}>
      <Text style={styles.placeholderText}>
        🔴 İşaret Dili Ana Sayfa
      </Text>
      <Text style={styles.placeholderSubtext}>
        TİD Video ve Görseller burada olacak
      </Text>
    </View>
  );

  return (
    <LanguageProvider>
      <NavigationContainer>
        <StatusBar style="auto" />
        <Stack.Navigator
          initialRouteName="LanguageSelection"
          screenOptions={{
            headerShown: false,
            cardOverlayEnabled: false,
            cardShadowEnabled: false,
          }}
        >
          <Stack.Screen name="LanguageSelection" component={LanguageSelectionScreen} />
          <Stack.Screen name="Splash" component={SplashScreen} />
          <Stack.Screen name="Auth" component={AuthScreen} />
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
          <Stack.Screen name="Welcome" component={WelcomeScreen} />
          <Stack.Screen name="BrailleHome" component={BrailleHomeScreen} />
          <Stack.Screen name="BrailleAlphabet" component={BrailleAlphabetScreen} />
          <Stack.Screen name="BrailleNumbers" component={BrailleNumbersScreen} />
          <Stack.Screen name="BrailleDotTutorial" component={BrailleDotTutorialScreen} />
          <Stack.Screen name="Profile" component={ProfileScreen} />
          <Stack.Screen name="EditProfile" component={EditProfileScreen} />
          <Stack.Screen name="Settings" component={SettingsScreen} />
          <Stack.Screen name="ProgressReport" component={ProgressReportScreen} />
          <Stack.Screen name="SignLanguageHome" component={SignLanguageHomeScreen} />
          <Stack.Screen name="HearingHome" component={HearingHomeScreen} />
          <Stack.Screen name="HearingProfile" component={ProfileScreen} />
          <Stack.Screen name="HearingAlphabet" component={HearingAlphabetScreen} />
          <Stack.Screen name="HearingNumbers" component={HearingNumbersScreen} />
          <Stack.Screen name="AnimalPractice" component={AnimalPracticeScreen} />
          <Stack.Screen name="BrailleStory" component={BrailleStoryScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </LanguageProvider>
  );
}

const styles = StyleSheet.create({
  placeholderContainer: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  placeholderText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: Colors.accent,
    textAlign: 'center',
    marginBottom: 20,
  },
  placeholderSubtext: {
    fontSize: 16,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },
});
