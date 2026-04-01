import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, ActivityIndicator, TouchableOpacity } from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { NeoButton } from '../components/NeoButton';
import { NeoTextInput } from '../components/NeoTextInput';
import { NeoCard } from '../components/NeoCard';
import { Colors } from '../constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';
import { loginUser } from '../utils/userApi';
import { z } from 'zod';
import * as SecureStore from 'expo-secure-store';
// If you're using Expo SecureStore for token persistence:
// import * as SecureStore from 'expo-secure-store';

// 1. Simple Validation Schema
const loginValidator = z.object({
    email: z.string().email("Invalid email format"),
    password: z.string().min(1, "Password is required")
});

type Props = {
    navigation: NativeStackNavigationProp<RootStackParamList, 'UserLogin'>;
};

export const UserLoginScreen: React.FC<Props> = ({ navigation }) => {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleLogin = async () => {
        // 2. Client-side Validation
        const validation = loginValidator.safeParse({ email, password });

        if (!validation.success) {
            Alert.alert("Input Error", validation.error.errors[0].message);
            return;
        }

        setLoading(true);
        try {
            // Your backend expects: { details: { email, password } }
            const payload = {
                details: { email, password }
            };

            const response = await loginUser(payload);
            console.log(response.data);
            if (response.success && response.data?.token) {
                // 3. Persist Token (Example using SecureStore)
                await SecureStore.setItemAsync('userToken', response.data.token);
                
                Alert.alert("Welcome!", "Login successful.");
                
                // Navigate to Main App / Dashboard
                navigation.replace('MainTabs');
            }
        } catch (error: any) {
            // Handle specific backend error codes like 'INVALID_LOGIN_CREDENTIALS'
            Alert.alert("Login Failed", error.message || "Invalid credentials. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.scroll} centerContent={true}>
                <NeoCard color={Colors.white}>
                    <Text style={styles.title}>Welcome Back</Text>
                    <Text style={styles.subtitle}>Sign in to continue</Text>

                    <NeoTextInput
                        placeholder="Email Address"
                        keyboardType="email-address"
                        autoCapitalize="none"
                        value={email}
                        onChangeText={setEmail}
                    />

                    <NeoTextInput
                        placeholder="Password"
                        secureTextEntry={!showPassword}
                        value={password}
                        onChangeText={setPassword}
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
                        onPress={() => navigation.navigate('ForgotPassword' as any)}
                        style={styles.forgotContainer}
                    >
                        <Text style={styles.forgotText}>Forgot Password?</Text>
                    </TouchableOpacity>

                    {loading ? (
                        <ActivityIndicator size="large" color={Colors.primary} style={styles.loader} />
                    ) : (
                        <NeoButton
                            title="Sign In"
                            onPress={handleLogin}
                            color={Colors.primary}
                        />
                    )}

                    <View style={styles.footer}>
                        <Text style={styles.footerText}>Don't have an account? </Text>
                        <TouchableOpacity onPress={() => navigation.navigate('UserRegistration' as any)}>
                            <Text style={styles.linkText}>Register</Text>
                        </TouchableOpacity>
                    </View>
                </NeoCard>
            </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background },
    scroll: { flexGrow: 1, padding: 20, justifyContent: 'center' },
    title: { fontSize: 28, fontWeight: '900', color: Colors.textPrimary, marginBottom: 8 },
    subtitle: { fontSize: 16, color: '#666', marginBottom: 24 },
    forgotContainer: { alignSelf: 'flex-end', marginBottom: 20 },
    forgotText: { color: Colors.primary, fontWeight: '600' },
    loader: { marginTop: 20 },
    footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 30 },
    footerText: { color: '#666' },
    linkText: { color: Colors.primary, fontWeight: 'bold' },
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