import React, { useEffect, useRef } from 'react';
import { Animated, TextStyle, StyleProp } from 'react-native';

interface AnimatedLettersProps {
  text: string;
  style?: StyleProp<TextStyle>;
}

export const AnimatedLetters: React.FC<AnimatedLettersProps> = ({
  text,
  style,
}) => {
  const animatedValues = useRef(
    text.split('').map(() => new Animated.Value(0))
  ).current;

  useEffect(() => {
    const animations = animatedValues.map((value, index) =>
      Animated.timing(value, {
        toValue: 1,
        duration: 400,
        delay: index * 80,
        useNativeDriver: true,
      })
    );

    Animated.stagger(80, animations).start();
  }, []);

  return (
    <>
      {text.split('').map((char, index) => (
        <Animated.Text
          key={index}
          style={[
            style,
            {
              opacity: animatedValues[index],
              transform: [
                {
                  translateY: animatedValues[index].interpolate({
                    inputRange: [0, 1],
                    outputRange: [10, 0],
                  }),
                },
              ],
            },
          ]}
        >
          {char}
        </Animated.Text>
      ))}
    </>
  );
};