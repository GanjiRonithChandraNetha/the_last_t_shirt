import React from 'react';
import {
  TextInput,
  TextInputProps,
  StyleSheet,
  View,
  ViewStyle,
  TextStyle,
  StyleProp,
} from 'react-native';
import { Colors } from '../constants/Colors';

interface NeoTextInputProps extends TextInputProps {
  style?: StyleProp<ViewStyle>;        // container style
  inputStyle?: StyleProp<TextStyle>;   // text input style
  icon?: React.ReactNode;
  rightIcon?: React.ReactNode;

  noShadow?: boolean;
  noBorder?: boolean;
}

export const NeoTextInput: React.FC<NeoTextInputProps> = ({
  style,
  inputStyle,
  icon,
  rightIcon,
  noShadow = false,
  noBorder = false,
  ...props
}) => {
  return (
    <View
      style={[
        styles.container,
        noBorder && styles.noBorder,
        noShadow && styles.noShadow,
        style,
      ]}
    >
      {icon && <View style={styles.iconContainer}>{icon}</View>}

      <TextInput
        style={[styles.input, inputStyle]}
        placeholderTextColor="#888"
        {...props}
      />
      {rightIcon && rightIcon}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 8,
    backgroundColor: Colors.white,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Colors.black,

    // Default hard shadow
    shadowColor: Colors.black,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 6,
  },

  noShadow: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },

  noBorder: {
    borderWidth: 0,
  },

  iconContainer: {
    paddingLeft: 12,
    paddingRight: 6,
  },

  input: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 14,
    fontSize: 15,
    fontWeight: '500',
    color: Colors.black,
  },
});