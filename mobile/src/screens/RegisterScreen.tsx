import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StackNavigationProp } from '@react-navigation/stack';
import * as ImagePicker from 'expo-image-picker';
import Colors from '../constants/Colors';
import ApiService, { RegisterData } from '../services/ApiService';
import TTSService from '../services/TTSService';
import Modal from '../components/Modal';

type RegisterScreenNavigationProp = StackNavigationProp<any, 'Register'>;

interface Props {
  navigation: RegisterScreenNavigationProp;
}

const RegisterScreen: React.FC<Props> = ({ navigation }) => {
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [profileImageUri, setProfileImageUri] = useState<string | null>(null);
  const [profileImageBase64, setProfileImageBase64] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [registeredUsername, setRegisteredUsername] = useState('');
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorTitle, setErrorTitle] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const showError = (title: string, message: string) => {
    setErrorTitle(title);
    setErrorMessage(message);
    setShowErrorModal(true);
    TTSService.speak(message);
  };

  const validateInputs = () => {
    if (!username || !phone || !email || !password || !confirmPassword) {
      showError('Missing Information', 'Please fill in all fields.');
      return false;
    }

    if (username.length < 2) {
      showError('Invalid Username', 'Username must be at least 2 characters.');
      return false;
    }

    if (phone.length < 10) {
      showError('Invalid Phone', 'Please enter a valid phone number.');
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      showError('Invalid Email', 'Please enter a valid email address.');
      return false;
    }

    if (password.length < 6) {
      showError('Weak Password', 'Password must be at least 6 characters.');
      return false;
    }

    if (password !== confirmPassword) {
      showError('Password Mismatch', 'Passwords do not match.');
      return false;
    }

    return true;
  };

  // Profil fotoğrafı seçme fonksiyonu
  const selectProfileImage = async () => {
    try {
      // İzin kontrolü
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        showError('Permission Required', 'Gallery access permission is required to select a photo.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.3, // Kaliteyi düşürdük
        base64: true,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];

        // UI için URI'yi kaydet
        setProfileImageUri(asset.uri);

        // Backend için base64'ü kaydet
        if (asset.base64) {
          const base64String = `data:image/jpeg;base64,${asset.base64}`;
          setProfileImageBase64(base64String);

          // Base64 boyutunu kontrol et
          const sizeInKB = Math.round((base64String.length * 3) / 4 / 1024);
          console.log(`📸 Profile image selected - Size: ${sizeInKB}KB`);

          if (sizeInKB > 500) {
            console.warn(`⚠️ Image too large: ${sizeInKB}KB - Consider reducing quality`);
          }

          TTSService.speak('Profile photo selected.');
        } else {
          console.warn('⚠️ Base64 data not available, using URI only');
          setProfileImageBase64(null);
          TTSService.speak('Profile photo selected.');
        }
      }
    } catch (error) {
      // console.error kaldırıldı - sadece debug için gerekirse console.log kullan
      showError('Photo Error', 'An error occurred while selecting the photo.');
    }
  };

  const handleRegister = async () => {
    if (!validateInputs()) return;

    setIsLoading(true);
    TTSService.speak('Creating account, please wait.');

    try {
      const registerData: RegisterData = {
        username: username.trim(),
        email: email.trim().toLowerCase(),
        password: password,
        phone: phone.trim(),
        disability_type: 'visual', // Bu uygulama görme engelliler için
        profile_image: profileImageBase64 || undefined,
        speech_rate: 0.5, // Varsayılan yavaş hız
      };

      // Debug: Gönderilen veriyi kontrol et
      console.log('📤 Register data:', {
        ...registerData,
        profile_image: profileImageBase64 ? `[Base64 Image - ${Math.round((profileImageBase64.length * 3) / 4 / 1024)}KB]` : 'null'
      });

      const response = await ApiService.register(registerData);

      // Token ve user ID'yi kaydet
      await ApiService.setAuthToken(response.access_token);
      await ApiService.setCurrentUserId(response.user_id);

      setIsLoading(false);

      // Başarı modal'ını göster
      setRegisteredUsername(response.username);
      setShowSuccessModal(true);

      TTSService.speak(`Welcome ${response.username}! Your account has been successfully created.`);
    } catch (error: any) {
      setIsLoading(false);
      // console.error kaldırıldı - sadece debug için gerekirse console.log kullan

      let errorTitle = 'Registration Error';
      let errorMessage = 'An error occurred during registration.';

      if (error.message.includes('Email already registered')) {
        errorTitle = 'Email Already Registered';
        errorMessage = 'This email address is already registered. Try a different email or log in.';
      } else if (error.message.includes('Phone number already registered')) {
        errorTitle = 'Phone Already Registered';
        errorMessage = 'This phone number is already registered. Try a different phone number or log in.';
      } else if (error.message.includes('already registered') || error.message.includes('already exists')) {
        errorTitle = 'Information Already Registered';
        errorMessage = 'This information is already registered. Try different information or log in.';
      } else if (error.message.includes('network') || error.message.includes('fetch')) {
        errorTitle = 'Connection Error';
        errorMessage = 'Check your internet connection and try again.';
      }

      showError(errorTitle, errorMessage);
    }
  };

  const goToLogin = () => {
    navigation.navigate('Login');
  };

  const goBack = () => {
    navigation.goBack();
  };

  const handleSuccessModalClose = () => {
    setShowSuccessModal(false);
    navigation.navigate('Welcome');
  };

  const handleErrorModalClose = () => {
    setShowErrorModal(false);
  };

  return (
    <LinearGradient
      colors={['#667eea', '#764ba2']}
      style={styles.gradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={goBack}>
              <Text style={styles.backIcon}>←</Text>
            </TouchableOpacity>
            <Text style={styles.title}>Sign Up</Text>
            <View style={styles.placeholder} />
          </View>

          {/* Form Section */}
          <View style={styles.formSection}>
            <View style={styles.logoSection}>
              {/* Profil Fotoğrafı Seçimi */}
              <TouchableOpacity
                style={styles.profileImageContainer}
                onPress={selectProfileImage}
                activeOpacity={0.7}
              >
                {profileImageUri ? (
                  <Image source={{ uri: profileImageUri }} style={styles.profileImage} />
                ) : (
                  <View style={styles.logoCircle}>
                    <Text style={styles.logoText}>📸</Text>
                  </View>
                )}
                <View style={styles.editIconContainer}>
                  <Text style={styles.editIcon}>✏️</Text>
                </View>
              </TouchableOpacity>
              <Text style={styles.welcomeText}>Create Account</Text>
              <Text style={styles.subtitleText}>
                Sign up to start your learning journey
              </Text>
              <Text style={styles.imageHintText}>
                Tap above to add a profile photo
              </Text>
            </View>

            {/* Input Fields */}
            <View style={styles.inputContainer}>
              <View style={styles.inputWrapper}>
                <Text style={styles.inputLabel}>Username</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Your username"
                  placeholderTextColor="rgba(255, 255, 255, 0.6)"
                  value={username}
                  onChangeText={setUsername}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>

              <View style={styles.inputWrapper}>
                <Text style={styles.inputLabel}>Phone Number</Text>
                <TextInput
                  style={styles.input}
                  placeholder="05xxxxxxxxx"
                  placeholderTextColor="rgba(255, 255, 255, 0.6)"
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  maxLength={11}
                />
              </View>

              <View style={styles.inputWrapper}>
                <Text style={styles.inputLabel}>Email Address</Text>
                <TextInput
                  style={styles.input}
                  placeholder="example@email.com"
                  placeholderTextColor="rgba(255, 255, 255, 0.6)"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>

              <View style={styles.inputWrapper}>
                <Text style={styles.inputLabel}>Password</Text>
                <View style={styles.passwordContainer}>
                  <TextInput
                    style={styles.passwordInput}
                    placeholder="At least 6 characters"
                    placeholderTextColor="rgba(255, 255, 255, 0.6)"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  <TouchableOpacity
                    style={styles.eyeButton}
                    onPress={() => setShowPassword(!showPassword)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.eyeIcon}>
                      {showPassword ? '👁️' : '👁️‍🗨️'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.inputWrapper}>
                <Text style={styles.inputLabel}>Confirm Password</Text>
                <View style={styles.passwordContainer}>
                  <TextInput
                    style={styles.passwordInput}
                    placeholder="Re-enter your password"
                    placeholderTextColor="rgba(255, 255, 255, 0.6)"
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    secureTextEntry={!showConfirmPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  <TouchableOpacity
                    style={styles.eyeButton}
                    onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.eyeIcon}>
                      {showConfirmPassword ? '👁️' : '👁️‍🗨️'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* Register Button */}
            <TouchableOpacity
              style={[styles.registerButton, isLoading && styles.registerButtonDisabled]}
              onPress={handleRegister}
              disabled={isLoading}
              activeOpacity={0.8}
            >
              <Text style={styles.registerButtonText}>
                {isLoading ? 'Creating Account...' : 'Create Account'}
              </Text>
            </TouchableOpacity>

            {/* Login Link */}
            <View style={styles.loginSection}>
              <Text style={styles.loginText}>Already have an account? </Text>
              <TouchableOpacity onPress={goToLogin}>
                <Text style={styles.loginLink}>Log In</Text>
              </TouchableOpacity>
            </View>

            {/* Terms */}
            <View style={styles.termsSection}>
              <Text style={styles.termsText}>
                By registering, you agree to the{' '}
                <Text style={styles.termsLink}>Terms of Use</Text>
                {' '}and{' '}
                <Text style={styles.termsLink}>Privacy Policy</Text>
                .
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Success Modal */}
      <Modal
        visible={showSuccessModal}
        type="success"
        title="Success! 🎉"
        message="Your account has been created and you are logged in. You can now use all our features!"
        username={registeredUsername}
        onClose={handleSuccessModalClose}
        buttonText="Start Learning"
        showProfileIcon={true}
        showIndicators={true}
      />

      {/* Error Modal */}
      <Modal
        visible={showErrorModal}
        type="error"
        title={errorTitle}
        message={errorMessage}
        onClose={handleErrorModalClose}
        buttonText="OK"
        showProfileIcon={false}
        showIndicators={true}
      />
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 30,
    paddingTop: 50,
    paddingBottom: 30,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backIcon: {
    fontSize: 20,
    color: '#fff',
    fontWeight: 'bold',
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
  },
  placeholder: {
    width: 40,
  },

  // Form Section
  formSection: {
    flex: 1,
  },
  logoSection: {
    alignItems: 'center',
    marginBottom: 30,
  },
  profileImageContainer: {
    position: 'relative',
    marginBottom: 20,
  },
  profileImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.8)',
  },
  logoCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    borderStyle: 'dashed',
  },
  logoText: {
    fontSize: 32,
  },
  editIconContainer: {
    position: 'absolute',
    bottom: -5,
    right: -5,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  editIcon: {
    fontSize: 14,
  },
  welcomeText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitleText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 8,
  },
  imageHintText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
    fontStyle: 'italic',
  },

  // Input Fields
  inputContainer: {
    marginBottom: 25,
  },
  inputWrapper: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#fff',
    marginBottom: 8,
  },
  input: {
    height: 56,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    color: '#fff',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },

  // Password Container
  passwordContainer: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
  },
  passwordInput: {
    flex: 1,
    height: 56,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingRight: 50,
    fontSize: 16,
    color: '#fff',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  eyeButton: {
    position: 'absolute',
    right: 16,
    padding: 8,
    zIndex: 1,
  },
  eyeIcon: {
    fontSize: 20,
    color: 'rgba(255, 255, 255, 0.7)',
  },

  // Register Button
  registerButton: {
    height: 56,
    backgroundColor: '#fff',
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  registerButtonDisabled: {
    opacity: 0.7,
  },
  registerButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.primary,
  },

  // Login Section
  loginSection: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  loginText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  loginLink: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    textDecorationLine: 'underline',
  },

  // Terms Section
  termsSection: {
    paddingHorizontal: 20,
  },
  termsText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
    lineHeight: 18,
  },
  termsLink: {
    textDecorationLine: 'underline',
    fontWeight: '500',
  },
});

export default RegisterScreen;
