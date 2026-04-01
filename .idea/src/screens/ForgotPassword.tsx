import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { NeoCard } from '../components/NeoCard';
import { NeoTextInput } from '../components/NeoTextInput';
import { AnimatedLetters } from '../components/AnimatedLetters';
import { Colors } from '../constants/Colors';
import { forgotPassword } from '../utils/userApi';

type Props = {
    navigation: NativeStackNavigationProp<RootStackParamList, 'ForgotPassword'>;
};

export const ForgotPassword: React.FC<Props> = ({ navigation }) => {
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);

    const handleReset = async () => {
        if (!email.trim() || !email.includes('@')) {
            Alert.alert("Input Error", "Please enter a valid email address");
            return;
        }

        try {
            setLoading(true);
            const res = await forgotPassword(email.trim());
            // API returns { success: boolean, message: string }
            if (res.success) {
                Alert.alert("Success", (res as any).message || "Password reset instructions sent.");
                navigation.goBack();
            } else {
                Alert.alert("Error", (res as any).message || "Something went wrong.");
            }
        } catch (err: any) {
            Alert.alert("Reset Error", err.message || "Failed to reset password.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <NeoCard style={styles.card} padding={30}>
                <View style={styles.header}>
                    <AnimatedLetters text="Recover" style={styles.title} />
                </View>

                <Text style={styles.subtitle}>
                    Enter your email to receive password reset instructions.
                </Text>

                <NeoTextInput
                    placeholder="Email Address"
                    value={email}
                    onChangeText={setEmail}
                    placeholderTextColor="#E0E0E0"
                    style={styles.inputContainer}
                    inputStyle={styles.inputText}
                    keyboardType="email-address"
                    autoCapitalize="none"
                />

                <TouchableOpacity
                    style={styles.resetButton}
                    onPress={handleReset}
                    disabled={loading}
                >
                    <Text style={styles.resetButtonText}>
                        {loading ? "SENDING..." : "RESET PASSWORD"}
                    </Text>
                </TouchableOpacity>

                <TouchableOpacity 
                    style={styles.backButton}
                    onPress={() => navigation.goBack()}
                >
                    <Text style={styles.backButtonText}>Back to Login</Text>
                </TouchableOpacity>
            </NeoCard>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFD166', // Matching LoginScreen background
        justifyContent: 'center',
        paddingHorizontal: 20
    },
    card: {
        backgroundColor: Colors.white,
    },
    header: { flexDirection: 'row', justifyContent: 'center', marginBottom: 15 },
    title: { fontSize: 32, fontWeight: '900', color: Colors.black },
    subtitle: {
        fontSize: 14,
        textAlign: 'center',
        color: '#666',
        marginBottom: 30,
        lineHeight: 20,
        fontWeight: '600'
    },
    inputContainer: {
        backgroundColor: '#10B981', 
        borderRadius: 8,
        marginBottom: 20,
    },
    inputText: {
        color: Colors.white,
    },
    resetButton: {
        backgroundColor: Colors.black,
        marginTop: 10,
        padding: 16,
        borderRadius: 8,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 4, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 0,
    },
    resetButtonText: {
        color: Colors.white,
        fontWeight: '900',
        fontSize: 16,
        letterSpacing: 1,
    },
    backButton: {
        marginTop: 20,
        alignItems: 'center',
    },
    backButtonText: {
        color: '#10B981',
        fontWeight: 'bold',
        fontSize: 14
    }
});
