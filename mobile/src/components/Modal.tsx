import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal as RNModal,
  Dimensions,
  Image,
  ColorValue,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Colors from '../constants/Colors';

const { width, height } = Dimensions.get('window');

type ModalType = 'success' | 'error' | 'warning' | 'info';

interface ModalProps {
  visible: boolean;
  type?: ModalType;
  title: string;
  message: string;
  username?: string;
  onClose: () => void;
  buttonText?: string;
  onButtonPress?: () => void;
  secondaryButtonText?: string;
  onSecondaryButtonPress?: () => void;
  showProfileIcon?: boolean;
  showIndicators?: boolean;
}

const Modal: React.FC<ModalProps> = ({
  visible,
  type = 'success',
  title,
  message,
  username,
  onClose,
  buttonText = 'Devam Et',
  onButtonPress,
  secondaryButtonText,
  onSecondaryButtonPress,
  showProfileIcon = true,
  showIndicators = true,
}) => {
  
  // Type'a göre renkler ve iconlar
  const getModalConfig = () => {
    switch (type) {
      case 'error':
        return {
          gradientColors: ['#ff6b6b', '#ee5a52'],
          mainIcon: '❌',
          indicators: [
            { icon: '⚠️', text: 'Hata Oluştu' },
            { icon: '🔄', text: 'Tekrar Deneyin' },
            { icon: '💡', text: 'Yardım Alın' },
          ]
        };
      case 'warning':
        return {
          gradientColors: ['#ffa726', '#ff9800'],
          mainIcon: '⚠️',
          indicators: [
            { icon: '🚨', text: 'Dikkat' },
            { icon: '🔍', text: 'Kontrol Edin' },
            { icon: '✅', text: 'Düzeltin' },
          ]
        };
      case 'info':
        return {
          gradientColors: ['#42a5f5', '#1e88e5'],
          mainIcon: 'ℹ️',
          indicators: [
            { icon: '📋', text: 'Bilgi' },
            { icon: '👀', text: 'İnceleyin' },
            { icon: '📚', text: 'Öğrenin' },
          ]
        };
      default: // success
        return {
          gradientColors: ['#667eea', '#764ba2'],
          mainIcon: '🎉',
          indicators: [
            { icon: '✅', text: 'Hesap Oluşturuldu' },
            { icon: '🔐', text: 'Güvenli Giriş' },
            { icon: '📚', text: 'Öğrenmeye Hazır' },
          ]
        };
    }
  };

  const config = getModalConfig();
  return (
    <RNModal
      visible={visible}
      transparent={true}
      animationType="fade"
      statusBarTranslucent={true}
    >
      <View style={styles.overlay}>
        <View style={styles.modalContainer}>
          <LinearGradient
            colors={config.gradientColors as [ColorValue, ColorValue, ...ColorValue[]]}
            style={styles.modalGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            {/* Main Icon */}
            <View style={styles.iconContainer}>
              <View style={styles.mainIcon}>
                <Text style={styles.mainEmoji}>{config.mainIcon}</Text>
              </View>
              
              {/* Profile Icon for Registration */}
              {showProfileIcon && (
                <View style={styles.profileIconContainer}>
                  <Text style={styles.profileEmoji}>👤</Text>
                </View>
              )}
            </View>

            {/* Title */}
            <Text style={styles.title}>{title}</Text>

            {/* Welcome Message with Username */}
            {username && (
              <View style={styles.welcomeContainer}>
                <Text style={styles.welcomeText}>Hoş Geldiniz</Text>
                <Text style={styles.usernameText}>{username}!</Text>
              </View>
            )}

            {/* Message */}
            <Text style={styles.message}>{message}</Text>

            {/* Indicators */}
            {showIndicators && (
              <View style={styles.indicatorsContainer}>
                {config.indicators.map((indicator, index) => (
                  <View key={index} style={styles.indicator}>
                    <Text style={styles.indicatorIcon}>{indicator.icon}</Text>
                    <Text style={styles.indicatorText}>{indicator.text}</Text>
                  </View>
                ))}
              </View>
            )}

            {/* Action Buttons */}
            <View style={styles.buttonContainer}>
              {secondaryButtonText && onSecondaryButtonPress ? (
                <>
                  {/* Secondary Button */}
                  <TouchableOpacity 
                    style={[styles.actionButton, styles.secondaryButton]}
                    onPress={onSecondaryButtonPress}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.secondaryButtonText}>{secondaryButtonText}</Text>
                  </TouchableOpacity>
                  
                  {/* Primary Button */}
                  <TouchableOpacity 
                    style={[styles.actionButton, styles.primaryButton]}
                    onPress={onButtonPress || onClose}
                    activeOpacity={0.8}
                  >
                    <LinearGradient
                      colors={type === 'error' ? ['#ff4757', '#ff3742'] : ['#ffffff', '#f8f9fa']}
                      style={styles.buttonGradient}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                    >
                      <Text style={[styles.buttonText, type === 'error' && styles.errorButtonText]}>{buttonText}</Text>
                      <View style={[styles.buttonIcon, type === 'error' && styles.errorButtonIcon]}>
                        <Text style={[styles.buttonIconText, type === 'error' && styles.errorButtonIconText]}>→</Text>
                      </View>
                    </LinearGradient>
                  </TouchableOpacity>
                </>
              ) : (
                /* Single Button */
                <TouchableOpacity 
                  style={styles.actionButton}
                  onPress={onButtonPress || onClose}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={['#ffffff', '#f8f9fa']}
                    style={styles.buttonGradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <Text style={styles.buttonText}>{buttonText}</Text>
                    <View style={styles.buttonIcon}>
                      <Text style={styles.buttonIconText}>→</Text>
                    </View>
                  </LinearGradient>
                </TouchableOpacity>
              )}
            </View>

            {/* Decorative Elements */}
            <View style={styles.decorativeContainer}>
              <View style={[styles.decorativeCircle, styles.circle1]} />
              <View style={[styles.decorativeCircle, styles.circle2]} />
              <View style={[styles.decorativeCircle, styles.circle3]} />
            </View>
          </LinearGradient>
        </View>
      </View>
    </RNModal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalContainer: {
    width: width * 0.9,
    maxWidth: 400,
    borderRadius: 24,
    overflow: 'hidden',
    elevation: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
  },
  modalGradient: {
    padding: 30,
    alignItems: 'center',
    position: 'relative',
  },

  // Icon Section
  iconContainer: {
    alignItems: 'center',
    marginBottom: 20,
    position: 'relative',
  },
  mainIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  mainEmoji: {
    fontSize: 40,
  },
  profileIconContainer: {
    position: 'absolute',
    bottom: -5,
    right: -10,
    width: 35,
    height: 35,
    borderRadius: 17.5,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  profileEmoji: {
    fontSize: 18,
  },

  // Text Section
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 15,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  welcomeContainer: {
    alignItems: 'center',
    marginBottom: 15,
  },
  welcomeText: {
    fontSize: 18,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '600',
  },
  usernameText: {
    fontSize: 22,
    color: '#fff',
    fontWeight: '700',
    marginTop: 5,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  message: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 25,
  },

  // Indicators
  indicatorsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginBottom: 30,
  },
  indicator: {
    alignItems: 'center',
    flex: 1,
  },
  indicatorIcon: {
    fontSize: 20,
    marginBottom: 5,
  },
  indicatorText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    fontWeight: '500',
  },

  // Button
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    height: 56,
    borderRadius: 28,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  primaryButton: {
    flex: 1.5,
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    paddingVertical: 15,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.primary,
    marginRight: 10,
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  errorButtonText: {
    color: '#fff',
  },
  errorButtonIcon: {
    backgroundColor: '#fff',
  },
  errorButtonIconText: {
    color: '#ff4757',
  },
  buttonIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonIconText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: 'bold',
  },

  // Decorative Elements
  decorativeContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    pointerEvents: 'none',
  },
  decorativeCircle: {
    position: 'absolute',
    borderRadius: 50,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  circle1: {
    width: 100,
    height: 100,
    top: -20,
    left: -30,
  },
  circle2: {
    width: 60,
    height: 60,
    top: 50,
    right: -15,
  },
  circle3: {
    width: 80,
    height: 80,
    bottom: -10,
    left: 20,
  },
});

export default Modal;
export type { ModalType, ModalProps };
