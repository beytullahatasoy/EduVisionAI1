import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  TextInput,
  Image,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import TTSService from '../services/TTSService';
import Colors from '../constants/Colors';
import { useNavigation } from '@react-navigation/native';
import ApiService from '../services/ApiService';
import Modal from '../components/Modal';

export const EditProfileScreen: React.FC = () => {
  const navigation = useNavigation();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [profileImageUri, setProfileImageUri] = useState<string | null>(null);
  const [profileImageBase64, setProfileImageBase64] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // States for password change
  const [showPasswordSection, setShowPasswordSection] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorTitle, setErrorTitle] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    loadUserProfile();
    const welcomeMessage = async () => {
      await TTSService.speak('Welcome to the profile edit page. Here you can update your profile information.');
    };
    welcomeMessage();
  }, []);

  const loadUserProfile = async () => {
    try {
      const userId = await ApiService.getCurrentUserId();
      if (userId) {
        const profile = await ApiService.getProfile(userId);
        setUsername(profile.username || '');
        setEmail(profile.email || '');
        setPhone(profile.phone || '');
        setProfileImageUri(profile.profile_image || null);
        setProfileImageBase64(profile.profile_image || null);
      }
    } catch (error) {
      console.log('Error loading profile:', error);
    }
  };

  const showError = (title: string, message: string) => {
    setErrorTitle(title);
    setErrorMessage(message);
    setShowErrorModal(true);
    TTSService.speak(message);
  };

  const validateInputs = () => {
    if (!username.trim()) {
      showError('Missing Information', 'Username is required.');
      return false;
    }

    if (username.trim().length < 3) {
      showError('Invalid Username', 'Username must be at least 3 characters.');
      return false;
    }

    if (!email.trim()) {
      showError('Missing Information', 'Email address is required.');
      return false;
    }

    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(email.trim())) {
      showError('Invalid Email', 'Please enter a valid email address. Example: example@email.com');
      return false;
    }

    if (phone && phone.trim()) {
      // Phone number must be digits only and 10-11 digits
      const phoneDigits = phone.replace(/\D/g, '');
      if (phoneDigits.length < 10 || phoneDigits.length > 11) {
        showError('Invalid Phone', 'Phone number must be 10-11 digits. Example: 05551234567');
        return false;
      }

      // Turkey phone number format check (must start with 0)
      if (!phoneDigits.startsWith('0')) {
        showError('Invalid Phone', 'Phone number must start with 0. Example: 05551234567');
        return false;
      }
    }

    return true;
  };

  const validatePasswordInputs = () => {
    if (!currentPassword.trim()) {
      showError('Missing Information', 'Current password is required.');
      return false;
    }

    if (!newPassword.trim()) {
      showError('Missing Information', 'New password is required.');
      return false;
    }

    if (newPassword.length < 6) {
      showError('Invalid Password', 'New password must be at least 6 characters.');
      return false;
    }

    if (newPassword !== confirmPassword) {
      showError('Password Mismatch', 'New passwords do not match.');
      return false;
    }

    if (currentPassword === newPassword) {
      showError('Invalid Password', 'New password cannot be the same as the current password.');
      return false;
    }

    return true;
  };

  const selectProfileImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        showError('Permission Required', 'Gallery access permission is required to select a photo.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.3,
        base64: true,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        setProfileImageUri(asset.uri);
        setProfileImageBase64(`data:image/jpeg;base64,${asset.base64}`);

        const imageSizeKB = Math.round((asset.base64?.length || 0) * 3 / 4 / 1024);
        console.log(`📸 Image selected - Size: ${imageSizeKB}KB`);

        await TTSService.speak('Profile photo selected.');
      }
    } catch (error) {
      showError('Photo Error', 'An error occurred while selecting the photo.');
    }
  };

  const handleSave = async () => {
    if (!validateInputs()) return;

    setIsLoading(true);
    TTSService.speak('Updating profile information, please wait.');

    try {
      const userId = await ApiService.getCurrentUserId();
      if (!userId) {
        showError('Error', 'User information not found.');
        return;
      }

      const updateData = {
        username: username.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim() || null,
        profile_image: profileImageBase64 || null,
      };

      console.log('📤 Update data:', {
        ...updateData,
        profile_image: profileImageBase64 ? `[Base64 Image - ${Math.round((profileImageBase64.length * 3) / 4 / 1024)}KB]` : 'null'
      });

      await ApiService.updateProfile(userId, updateData);

      setIsLoading(false);

      // Show success modal
      setShowSuccessModal(true);

      TTSService.speak('Profile information updated successfully.');
    } catch (error: any) {
      setIsLoading(false);

      let errorTitle = 'Update Error';
      let errorMessage = 'An error occurred while updating the profile.';

      if (error.message.includes('Username already taken')) {
        errorTitle = 'Username Taken';
        errorMessage = 'This username is already taken. Please try a different username.';
      } else if (error.message.includes('Email already registered')) {
        errorTitle = 'Email Already Registered';
        errorMessage = 'This email address is already registered. Please try a different email.';
      } else if (error.message.includes('Phone number already registered')) {
        errorTitle = 'Phone Already Registered';
        errorMessage = 'This phone number is already registered. Please try a different phone number.';
      } else if (error.message.includes('Profile image too large')) {
        errorTitle = 'Photo Too Large';
        errorMessage = 'Profile photo must be smaller than 1MB. Please select a smaller photo.';
      } else if (error.message.includes('network') || error.message.includes('fetch')) {
        errorTitle = 'Connection Error';
        errorMessage = 'Check your internet connection and try again.';
      }

      showError(errorTitle, errorMessage);
    }
  };

  const handlePasswordUpdate = async () => {
    if (!validatePasswordInputs()) return;

    setIsLoading(true);
    TTSService.speak('Updating password, please wait.');

    try {
      const userId = await ApiService.getCurrentUserId();
      if (!userId) {
        showError('Error', 'User information not found.');
        return;
      }

      const passwordData = {
        current_password: currentPassword,
        new_password: newPassword,
      };

      await ApiService.updatePassword(userId, passwordData);

      setIsLoading(false);

      // Show success modal
      setShowSuccessModal(true);

      // Clear password fields
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowPasswordSection(false);

      TTSService.speak('Password updated successfully.');
    } catch (error: any) {
      setIsLoading(false);

      let errorTitle = 'Password Update Error';
      let errorMessage = 'An error occurred while updating the password.';

      if (error.message.includes('Current password is incorrect')) {
        errorTitle = 'Incorrect Password';
        errorMessage = 'Current password is incorrect. Please enter the correct password.';
      } else if (error.message.includes('New password must be at least 6 characters')) {
        errorTitle = 'Invalid Password';
        errorMessage = 'New password must be at least 6 characters.';
      } else if (error.message.includes('network') || error.message.includes('fetch')) {
        errorTitle = 'Connection Error';
        errorMessage = 'Check your internet connection and try again.';
      }

      showError(errorTitle, errorMessage);
    }
  };

  const handleGoBack = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await TTSService.speakQuick('Returning to profile page.');
    // @ts-ignore
    navigation.goBack();
  };

  const handleSuccessModalClose = () => {
    setShowSuccessModal(false);
    // @ts-ignore
    navigation.navigate('BrailleHome' as never);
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
      <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView
          style={styles.keyboardView}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Header */}
            <View style={styles.header}>
              <TouchableOpacity
                style={styles.backButton}
                onPress={handleGoBack}
                accessible={true}
                accessibilityLabel="Go back"
              >
                <Text style={styles.backIcon}>‹</Text>
              </TouchableOpacity>
              <Text style={styles.title}>Edit Profile</Text>
              <View style={styles.placeholder} />
            </View>

            {/* Profile Image Section */}
            <View style={styles.profileImageSection}>
              <TouchableOpacity
                style={styles.profileImageContainer}
                onPress={selectProfileImage}
                activeOpacity={0.7}
              >
                {profileImageUri ? (
                  <Image source={{ uri: profileImageUri }} style={styles.profileImage} />
                ) : (
                  <View style={styles.defaultProfileImage}>
                    <Text style={styles.defaultProfileText}>👤</Text>
                  </View>
                )}
                <View style={styles.editImageButton}>
                  <Text style={styles.editImageIcon}>📷</Text>
                </View>
              </TouchableOpacity>
              <Text style={styles.imageHintText}>
                Tap to change your profile photo
              </Text>
            </View>

            {/* Form Section */}
            <View style={styles.formSection}>
              <View style={styles.inputWrapper}>
                <Text style={styles.inputLabel}>Username</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter your username"
                  placeholderTextColor="rgba(255, 255, 255, 0.6)"
                  value={username}
                  onChangeText={setUsername}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>

              <View style={styles.inputWrapper}>
                <Text style={styles.inputLabel}>Email Address</Text>
                <TextInput
                  style={styles.input}
                  placeholder="ornek@email.com"
                  placeholderTextColor="rgba(255, 255, 255, 0.6)"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>

              <View style={styles.inputWrapper}>
                <Text style={styles.inputLabel}>Phone Number</Text>
                <TextInput
                  style={styles.input}
                  placeholder="05551234567"
                  placeholderTextColor="rgba(255, 255, 255, 0.6)"
                  value={phone}
                  onChangeText={(text) => {
                    // Only digits and must start with 0
                    const phoneDigits = text.replace(/\D/g, '');
                    if (phoneDigits.length <= 11 && (phoneDigits.length === 0 || phoneDigits.startsWith('0'))) {
                      setPhone(phoneDigits);
                    }
                  }}
                  keyboardType="phone-pad"
                  autoCapitalize="none"
                  autoCorrect={false}
                  maxLength={11}
                />
                <Text style={styles.inputHint}>
                  {phone ? `${phone.length}/11 chars` : 'Optional - Must start with 0'}
                </Text>
              </View>
            </View>

            {/* Password Change Section */}
            <View style={styles.passwordSection}>
              <TouchableOpacity
                style={styles.passwordToggleButton}
                onPress={() => setShowPasswordSection(!showPasswordSection)}
                activeOpacity={0.7}
              >
                <Text style={styles.passwordToggleText}>
                  {showPasswordSection ? 'Hide Password Change' : 'Change Password'}
                </Text>
                <Text style={styles.passwordToggleIcon}>
                  {showPasswordSection ? '▲' : '▼'}
                </Text>
              </TouchableOpacity>

              {showPasswordSection && (
                <View style={styles.passwordForm}>
                  <View style={styles.inputWrapper}>
                    <Text style={styles.inputLabel}>Current Password</Text>
                    <View style={styles.passwordContainer}>
                      <TextInput
                        style={styles.passwordInput}
                        placeholder="Enter current password"
                        placeholderTextColor="rgba(255, 255, 255, 0.6)"
                        value={currentPassword}
                        onChangeText={setCurrentPassword}
                        secureTextEntry={!showCurrentPassword}
                        autoCapitalize="none"
                        autoCorrect={false}
                      />
                      <TouchableOpacity
                        style={styles.eyeButton}
                        onPress={() => setShowCurrentPassword(!showCurrentPassword)}
                        activeOpacity={0.7}
                      >
                        <Text style={styles.eyeIcon}>
                          {showCurrentPassword ? '👁️' : '👁️‍🗨️'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={styles.inputWrapper}>
                    <Text style={styles.inputLabel}>New Password</Text>
                    <View style={styles.passwordContainer}>
                      <TextInput
                        style={styles.passwordInput}
                        placeholder="At least 6 characters"
                        placeholderTextColor="rgba(255, 255, 255, 0.6)"
                        value={newPassword}
                        onChangeText={setNewPassword}
                        secureTextEntry={!showNewPassword}
                        autoCapitalize="none"
                        autoCorrect={false}
                      />
                      <TouchableOpacity
                        style={styles.eyeButton}
                        onPress={() => setShowNewPassword(!showNewPassword)}
                        activeOpacity={0.7}
                      >
                        <Text style={styles.eyeIcon}>
                          {showNewPassword ? '👁️' : '👁️‍🗨️'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={styles.inputWrapper}>
                    <Text style={styles.inputLabel}>Confirm New Password</Text>
                    <View style={styles.passwordContainer}>
                      <TextInput
                        style={styles.passwordInput}
                        placeholder="Re-enter new password"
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

                  <TouchableOpacity
                    style={[styles.passwordUpdateButton, isLoading && styles.passwordUpdateButtonDisabled]}
                    onPress={handlePasswordUpdate}
                    disabled={isLoading}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.passwordUpdateButtonText}>
                      {isLoading ? 'Updating...' : 'Update Password'}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            {/* Save Button */}
            <TouchableOpacity
              style={[styles.saveButton, isLoading && styles.saveButtonDisabled]}
              onPress={handleSave}
              disabled={isLoading}
              activeOpacity={0.8}
            >
              <Text style={styles.saveButtonText}>
                {isLoading ? 'Updating...' : 'Save Changes'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>

      {/* Success Modal */}
      <Modal
        visible={showSuccessModal}
        type="success"
        title="Success!"
        message="Your profile information has been successfully updated."
        onClose={handleSuccessModalClose}
        buttonText="OK"
        showProfileIcon={false}
        showIndicators={false}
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
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 30,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 50,
    paddingBottom: 20,
  },
  backButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  backIcon: {
    fontSize: 24,
    color: '#fff',
    fontWeight: '700',
    lineHeight: 40,
    textAlign: 'center',
    includeFontPadding: false,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
    textAlign: 'center',
  },
  placeholder: {
    width: 50,
  },

  // Profile Image Section
  profileImageSection: {
    alignItems: 'center',
    paddingVertical: 30,
  },
  profileImageContainer: {
    position: 'relative',
    marginBottom: 12,
  },
  profileImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 4,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  defaultProfileImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  defaultProfileText: {
    fontSize: 48,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  editImageButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  editImageIcon: {
    fontSize: 16,
  },
  imageHintText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
    fontStyle: 'italic',
  },

  // Form Section
  formSection: {
    paddingHorizontal: 24,
    marginBottom: 30,
  },
  inputWrapper: {
    marginBottom: 20,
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
  inputHint: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
    marginTop: 4,
    fontStyle: 'italic',
  },

  // Save Button
  saveButton: {
    height: 56,
    backgroundColor: '#fff',
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  saveButtonDisabled: {
    opacity: 0.7,
  },
  saveButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.primary,
  },

  // Password Section Styles
  passwordSection: {
    paddingHorizontal: 24,
    marginBottom: 20,
  },
  passwordToggleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  passwordToggleText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#fff',
  },
  passwordToggleIcon: {
    fontSize: 16,
    color: '#fff',
  },
  passwordForm: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.2)',
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  passwordInput: {
    flex: 1,
    height: 56,
    paddingHorizontal: 16,
    fontSize: 16,
    color: '#fff',
  },
  eyeButton: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  eyeIcon: {
    fontSize: 18,
  },
  passwordUpdateButton: {
    height: 48,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  passwordUpdateButtonDisabled: {
    opacity: 0.7,
  },
  passwordUpdateButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});

export default EditProfileScreen;
