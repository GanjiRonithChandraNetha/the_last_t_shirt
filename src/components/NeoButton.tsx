import React, { useState } from 'react';
import {
  View,
  TouchableOpacity,
  Text,
  StyleSheet,
  ViewStyle,
  TextStyle,
  StyleProp,
} from 'react-native';
import { Colors } from '../constants/Colors';

interface NeoButtonProps {
  title: string;
  children?: React.ReactNode;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  color?: string;
  shadowOffset?: number;
}

export const NeoButton: React.FC<NeoButtonProps> = ({
  title,
  children,
  onPress,
  style,
  textStyle,
  color = Colors.primary,
  shadowOffset = 5,
}) => {
  const [pressed, setPressed] = useState(false);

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

      {/* Button */}
      <TouchableOpacity
        activeOpacity={1}
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        onPress={onPress}
        style={[
          styles.button,
          {
            backgroundColor: color,
            transform: pressed
              ? [{ translateX: shadowOffset }, { translateY: shadowOffset }]
              : [{ translateX: 0 }, { translateY: 0 }],
          },
          style,
        ]}
      >
        {children ? (
          children
        ) : (
          <Text style={[styles.text, textStyle]}>{title}</Text>
        )}
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    alignSelf: 'flex-start', // makes it narrower instead of full width
    marginVertical: 10,
    position: 'relative',
  },

  shadowLayer: {
    position: 'absolute',
    right: -3,
    bottom: -3,
    backgroundColor: Colors.black,
    borderRadius: 10,
    zIndex: 0,
  },

  button: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Colors.black,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },

  text: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.black,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});