import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { NeoCard } from '../components/NeoCard';
import { NeoTextInput } from '../components/NeoTextInput';
import { AnimatedLetters } from '../components/AnimatedLetters';
import { Colors } from '../constants/Colors';
import { API } from '../constants/api';
import * as SecureStore from 'expo-secure-store';

type Props = {
    navigation: NativeStackNavigationProp<RootStackParamList, 'Registration'>;
};

export const LoginScreen: React.FC<Props> = ({ navigation }) => {

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleLogin = async () => {

        try {

            setLoading(true);

            const res = await fetch(API.login, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email,
                    password
                })
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.message || "Login failed");
            }

            const token = data?.data?.token; // sotring token securely in the secure storage
            await SecureStore.setItemAsync('userToken', token);

            console.log("TOKEN:", token);

            navigation.navigate("MainTabs");

        } catch (err: any) {
            Alert.alert("Login Error", err.message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <SafeAreaView style={styles.container}>

            <View style={styles.imageContainer}>
                <Image
                    source={{ uri: 'https://cdn.pixabay.com/photo/2021/11/14/18/36/telework-6795505_1280.png' }}
                    style={styles.illustration}
                    resizeMode="contain"
                />
            </View>

            <NeoCard style={styles.card} padding={30}>

                <View style={styles.header}>
                    <AnimatedLetters text="Login" style={styles.title} />
                </View>

                <Text style={styles.subtitle}>
                    Login to continue
                </Text>

                <NeoTextInput
                    placeholder="Email"
                    value={email}
                    onChangeText={setEmail}
                    placeholderTextColor="#E0E0E0"
                    style={styles.inputContainer}
                    inputStyle={styles.inputText}
                />

                <NeoTextInput
                    placeholder="Password"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    placeholderTextColor="#E0E0E0"
                    style={styles.inputContainer}
                    inputStyle={styles.inputText}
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
                    style={styles.forgotContainer}
                    onPress={() => (navigation as any).navigate('ForgotPassword')}
                >
                    <Text style={styles.forgotText}>Forgot Password?</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.loginButton}
                    onPress={handleLogin}
                    disabled={loading}
                >
                    <Text style={styles.loginButtonText}>
                        {loading ? "Logging..." : "CONTINUE"}
                    </Text>
                </TouchableOpacity>

            </NeoCard>

        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFD166', // Yellow background from image
        justifyContent: 'flex-end',
    },
    imageContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 20,
        marginTop: 40,
    },
    illustration: {
        width: '100%',
        height: '100%',
        opacity: 0.9,
    },
    card: {
        backgroundColor: Colors.white,
        borderBottomWidth: 0,
        borderLeftWidth: 0,
        borderRightWidth: 0,
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        borderBottomLeftRadius: 0,
        borderBottomRightRadius: 0,
        marginVertical: 0, // override the NeoCard margin
        paddingBottom: 50,
    },
    header: { alignItems: 'center', marginBottom: 15 },
    title: { fontSize: 36, fontWeight: '900', color: Colors.black },
    subtitle: {
        fontSize: 14,
        textAlign: 'center',
        color: '#666',
        marginBottom: 30,
        lineHeight: 20,
        fontWeight: '600'
    },
    inputContainer: {
        backgroundColor: '#10B981', // Solid Green Background
        borderRadius: 8,
        marginBottom: 5,
    },
    inputText: {
        color: Colors.white,
    },
    icon: {
        fontSize: 18,
        color: Colors.white,
    },
    loginButton: {
        backgroundColor: Colors.black,
        marginTop: 20,
        padding: 16,
        borderRadius: 8,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 4, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 0,
    },
    loginButtonText: {
        color: Colors.white,
        fontWeight: '900',
        fontSize: 16,
        letterSpacing: 1,
    },
    forgotContainer: {
        alignSelf: 'flex-end',
        marginTop: 8,
        marginBottom: 8,
    },
    forgotText: {
        color: '#666',
        fontWeight: 'bold',
        fontSize: 14,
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
