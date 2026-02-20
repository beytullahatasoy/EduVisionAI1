import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Path, Circle, Rect, G } from 'react-native-svg';

interface IconProps {
  size?: number;
  color?: string;
}

// Braille Icon - 6 noktalı pattern
export const BrailleIcon: React.FC<IconProps> = ({ size = 24, color = '#3498DB' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="6" cy="4" r="2" fill={color} />
    <Circle cx="6" cy="12" r="2" fill="none" stroke={color} strokeWidth="2" />
    <Circle cx="6" cy="20" r="2" fill="none" stroke={color} strokeWidth="2" />
    <Circle cx="18" cy="4" r="2" fill="none" stroke={color} strokeWidth="2" />
    <Circle cx="18" cy="12" r="2" fill="none" stroke={color} strokeWidth="2" />
    <Circle cx="18" cy="20" r="2" fill="none" stroke={color} strokeWidth="2" />
  </Svg>
);

// Numbers Icon - 123 stylized
export const NumbersIcon: React.FC<IconProps> = ({ size = 24, color = '#27AE60' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M4 7V5H6V19H4V17H2V15H4V9H2V7H4ZM10 7V9H8V15H10V17H8V19H12V17H14V15H12V13H14V11H12V9H14V7H10ZM18 7V9H20V11H18V13H20V15H18V17H20V19H16V17H18V15H16V13H18V11H16V9H18V7H16V5H20V7H18Z"
      fill={color}
    />
  </Svg>
);

// Practice/Test Icon - Target with arrow
export const PracticeIcon: React.FC<IconProps> = ({ size = 24, color = '#9B59B6' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" fill="none" stroke={color} strokeWidth="2" />
    <Circle cx="12" cy="12" r="6" fill="none" stroke={color} strokeWidth="2" />
    <Circle cx="12" cy="12" r="2" fill={color} />
    <Path d="M8 12L12 8L16 12L12 16L8 12Z" fill={color} opacity="0.3" />
  </Svg>
);

// Competition/Trophy Icon
export const CompetitionIcon: React.FC<IconProps> = ({ size = 24, color = '#F39C12' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M7 4V2C7 1.45 7.45 1 8 1H16C16.55 1 17 1.45 17 2V4H20C20.55 4 21 4.45 21 5S20.55 6 20 6H19V7C19 8.1 18.1 9 17 9H16V10.5L17.5 12L16 13.5V15H15V16.5C15 17.33 14.33 18 13.5 18H10.5C9.67 18 9 17.33 9 16.5V15H8V13.5L6.5 12L8 10.5V9H7C5.9 9 5 8.1 5 7V6H4C3.45 6 3 5.55 3 5S3.45 4 4 4H7ZM9 3V6H15V3H9ZM7 7V8H8V12L9 13V15H15V13L16 12V8H17V7H7Z"
      fill={color}
    />
    <Circle cx="12" cy="20" r="2" fill={color} />
    <Rect x="10" y="18" width="4" height="4" rx="1" fill={color} />
  </Svg>
);

// Progress/Stats Icon
export const ProgressIcon: React.FC<IconProps> = ({ size = 24, color = '#3498DB' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 13H5V19H3V13ZM7 9H9V19H7V9ZM11 5H13V19H11V5ZM15 8H17V19H15V8ZM19 11H21V19H19V11Z"
      fill={color}
    />
    <Path d="M2 21H22V19H2V21Z" fill={color} />
  </Svg>
);

// Achievement/Medal Icon
export const AchievementIcon: React.FC<IconProps> = ({ size = 24, color = '#E74C3C' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="8" r="6" fill={color} />
    <Circle cx="12" cy="8" r="4" fill="none" stroke="white" strokeWidth="2" />
    <Path d="M12 12L8 20H16L12 12Z" fill={color} />
    <Circle cx="12" cy="8" r="2" fill="white" />
  </Svg>
);

// Menu Icon
export const MenuIcon: React.FC<IconProps> = ({ size = 24, color = '#2C3E50' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M3 6H21V8H3V6ZM3 11H21V13H3V11ZM3 16H21V18H3V16Z" fill={color} />
  </Svg>
);

// Notification Icon
export const NotificationIcon: React.FC<IconProps> = ({ size = 24, color = '#F39C12' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 2C13.1 2 14 2.9 14 4C14 4.74 13.6 5.39 13 5.73V7C16.86 7.5 20 10.9 20 15V18H4V15C4 10.9 7.14 7.5 11 7V5.73C10.4 5.39 10 4.74 10 4C10 2.9 10.9 2 12 2ZM21 19V21H3V19H21ZM12 22C13.11 22 14 21.11 14 20H10C10 21.11 10.89 22 12 22Z"
      fill={color}
    />
    <Circle cx="19" cy="6" r="3" fill="#E74C3C" />
  </Svg>
);

// Profile Icon
export const ProfileIcon: React.FC<IconProps> = ({ size = 24, color = '#FFFFFF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="8" r="4" fill={color} />
    <Path d="M12 14C8.13 14 5 17.13 5 21H19C19 17.13 15.87 14 12 14Z" fill={color} />
  </Svg>
);

export const Icons = {
  Braille: BrailleIcon,
  Numbers: NumbersIcon,
  Practice: PracticeIcon,
  Competition: CompetitionIcon,
  Progress: ProgressIcon,
  Achievement: AchievementIcon,
  Menu: MenuIcon,
  Notification: NotificationIcon,
  Profile: ProfileIcon,
};
