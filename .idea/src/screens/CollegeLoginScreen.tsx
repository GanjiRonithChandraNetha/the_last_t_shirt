import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { NeoCard } from '../components/NeoCard';
import { NeoTextInput } from '../components/NeoTextInput';
import { Colors } from '../constants/Colors';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'CollegeLogin'>;
};

export const CollegeLoginScreen: React.FC<Props> = ({ navigation }) => {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <SafeAreaView style={styles.container}>

      <NeoCard style={styles.card} padding={30}>

        <Text style={styles.title}>College Login</Text>

        <NeoTextInput
          placeholder="College Email"
          placeholderTextColor="#ccc"
          style={styles.input}
        />

        <NeoTextInput
          placeholder="Password"
          secureTextEntry={!showPassword}
          placeholderTextColor="#ccc"
          style={styles.input}
          rightIcon={
              <TouchableOpacity 
                  style={styles.showButton}
                  onPress={() => setShowPassword(!showPassword)}
                  activeOpacity={0.8}
              >
                  <Text style={styles.showButtonText}>
                      {showPassword ? "HIDE" : "SHOW"}
                  </Text>
              </TouchableOpacity>
          }
        />

        <TouchableOpacity
          style={styles.loginButton}
          onPress={() => navigation.navigate('Home')}
        >
          <Text style={styles.loginText}>LOGIN</Text>
        </TouchableOpacity>

      </NeoCard>

    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container:{
    flex:1,
    justifyContent:'center',
    backgroundColor:Colors.background
  },
  card:{
    marginHorizontal:20
  },
  title:{
    fontSize:28,
    fontWeight:'900',
    marginBottom:30,
    textAlign:'center'
  },
  input:{
    marginBottom:15
  },
  loginButton:{
    backgroundColor:Colors.primary,
    padding:16,
    borderRadius:8,
    alignItems:'center',
    marginTop:10
  },
  loginText:{
    color:'#fff',
    fontWeight:'bold',
    fontSize:16
  },
  showButton: {
      backgroundColor: Colors.white,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 6,
      borderWidth: 2,
      borderColor: Colors.black,
      marginRight: 8,
      shadowColor: Colors.black,
      shadowOffset: { width: 2, height: 2 },
      shadowOpacity: 1,
      shadowRadius: 0,
      justifyContent: 'center',
      alignItems: 'center'
  },
  showButtonText: {
      fontSize: 10,
      fontWeight: '900',
      color: Colors.black,
      letterSpacing: 0.5
  }
});