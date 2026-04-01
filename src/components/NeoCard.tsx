import React from 'react';
import {
  View,
  StyleSheet,
  ViewStyle,
  StyleProp,
} from 'react-native';

interface NeoCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  color?: string;
  shadowOffset?: number;
  padding?: number; // ✅ added
}

const BLACK = '#000';
const WHITE = '#FFFFFF';

export const NeoCard: React.FC<NeoCardProps> = ({
  children,
  style,
  color = WHITE,
  shadowOffset = 6,
  padding = 18, // ✅ default
}) => {
  return (
    <View style={styles.wrapper}>
      {/* Shadow Layer */}
      <View
        style={[
          styles.shadowLayer,
          {
            top: shadowOffset,
            left: shadowOffset,
          },
        ]}
      />

      {/* Actual Card */}
      <View
        style={[
          styles.card,
          {
            backgroundColor: color,
            padding, // ✅ dynamic padding
          },
          style,
        ]}
      >
        {children}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginVertical: 12,
    position: 'relative',
  },

  shadowLayer: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    backgroundColor: BLACK,
    borderRadius: 14,
    zIndex: 0,
  },

  card: {
    borderRadius: 14,
    borderWidth: 2,
    borderColor: BLACK,
    backgroundColor: WHITE,
    zIndex: 1,
  },
});