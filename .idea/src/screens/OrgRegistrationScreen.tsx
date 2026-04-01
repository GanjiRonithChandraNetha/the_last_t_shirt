import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { NeoButton } from '../components/NeoButton';
import { NeoTextInput } from '../components/NeoTextInput';
import { NeoCard } from '../components/NeoCard';
import { Colors } from '../constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';

type Props = {
    navigation: NativeStackNavigationProp<RootStackParamList, 'OrgRegistration'>;
};

export const OrgRegistrationScreen: React.FC<Props> = ({ navigation }) => {
    const [step, setStep] = useState(1);

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.scroll}>
                {step === 1 && (
                    <NeoCard color={Colors.white}>
                        <Text style={styles.title}>Organization Details</Text>
                        <NeoTextInput placeholder="Organization Name" />
                        <NeoTextInput placeholder="Contact Email" keyboardType="email-address" />
                        <NeoButton title="Send OTP" onPress={() => setStep(2)} color={Colors.accent1} />
                    </NeoCard>
                )}

                {step === 2 && (
                    <NeoCard color={Colors.white}>
                        <Text style={styles.title}>Verify Email</Text>
                        <NeoTextInput placeholder="Enter OTP" keyboardType="number-pad" />
                        <NeoButton title="Verify & Register" onPress={() => navigation.navigate('Home')} color={Colors.secondary} />
                    </NeoCard>
                )}
            </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background },
    scroll: { padding: 20 },
    title: { fontSize: 24, fontWeight: '900', marginBottom: 20, color: Colors.black },
});
