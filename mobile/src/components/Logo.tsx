import React from 'react';
import {
  View,
  Text,
  StyleSheet,
} from 'react-native';

interface LogoProps {
  size?: number;
}

export const Logo: React.FC<LogoProps> = ({ 
  size = 80
}) => {
  const logoSize = size;

  return (
    <View style={[styles.logoContainer, { width: logoSize, height: logoSize }]}>
      {/* Basit Yuvarlak Logo */}
      <View
        style={[
          styles.simpleCircle,
          {
            width: logoSize,
            height: logoSize,
            borderRadius: logoSize / 2,
          },
        ]}
      >
        <Text style={[styles.logoText, { fontSize: logoSize * 0.25 }]}>
          Edu
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  
  // Basit Yuvarlak Logo
  simpleCircle: {
    backgroundColor: '#3498DB',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
  },
  
  // Logo Text
  logoText: {
    fontWeight: '700',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
});
