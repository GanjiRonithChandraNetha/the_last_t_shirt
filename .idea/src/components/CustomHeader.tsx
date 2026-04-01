import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ViewStyle,
  TextStyle,
  StyleProp,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../constants/Colors';
import { NeoButton } from '../components/NeoButton';

interface CustomHeaderProps {
  title: string;

  backgroundColor?: string;
  buttonColor?: string;
  titleColor?: string;

  showBack?: boolean;
  showRight?: boolean;

  rightIcon?: React.ReactNode;
  onRightPress?: () => void;

  rounded?: boolean;
  height?: number;

  containerStyle?: StyleProp<ViewStyle>;
  titleStyle?: StyleProp<TextStyle>;
}

export const CustomHeader: React.FC<CustomHeaderProps> = ({
  title,
  backgroundColor = Colors.primary,
  buttonColor = Colors.white,
  titleColor = Colors.black,
  showBack = true,
  showRight = false,
  rightIcon,
  onRightPress,
  rounded = true,
  height = 90,
  containerStyle,
  titleStyle,
}) => {
  const navigation = useNavigation();

   return (
  <SafeAreaView style={{ backgroundColor }}>
    <View
      style={[
        styles.container,
        {
          backgroundColor,
          height,
          borderBottomLeftRadius: rounded ? 28 : 0,
          borderBottomRightRadius: rounded ? 28 : 0,
        },
        containerStyle,
      ]}
    >
      {/* LEFT */}
      <View style={styles.side}>
        {showBack ? (
          <NeoButton
            title="←"
            onPress={() => navigation.goBack()}
            color={buttonColor}
            shadowOffset={3}
            style={styles.headerButton}
            textStyle={styles.iconText}
          />
        ) : (
          <View style={styles.sideSpacer} />
        )}
      </View>

      {/* CENTER */}
      <View style={styles.center}>
        <Text
          style={[
            styles.title,
            { color: titleColor },
            titleStyle,
          ]}
        >
          {title}
        </Text>
      </View>

      {/* RIGHT */}
      <View style={styles.side}>
        {showRight ? (
          <NeoButton
            title=""
            onPress={onRightPress ?? (() => {})}
            color={buttonColor}
            shadowOffset={3}
            style={styles.headerButton}
            textStyle={styles.iconText}
          >
            {rightIcon ?? <Text style={styles.iconText}>≡</Text>}
          </NeoButton>
        ) : (
          <View style={styles.sideSpacer} />
        )}
      </View>
    </View>
  </SafeAreaView>
);
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
  },

  side: {
    width: 70,              // fixed equal width
    alignItems: 'flex-start',
  },

  center: {
    flex: 1,
    alignItems: 'center',   // true centered title
  },

  sideSpacer: {
    width: 44,
    height: 44,
  },

  title: {
    fontSize: 22,
    fontWeight: '900',
  },

  headerButton: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    marginVertical: 0,
  },

  iconText: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 0,
  },
});