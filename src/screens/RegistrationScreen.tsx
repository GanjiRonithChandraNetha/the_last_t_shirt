import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator, NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { NeoButton } from '../components/NeoButton';
import { NeoCard } from '../components/NeoCard';
import { Colors } from '../constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';
import { API } from '../constants/api';

type RegistrationScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Registration'>;

export const RegistrationScreen: React.FC<{ navigation: RegistrationScreenNavigationProp }> = ({ navigation }) => {


    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.scroll}>
                <View style={styles.header}>
                    <Text style={styles.title}>Welcome</Text>
                    <Text style={styles.subtitle}>Choose your registration path</Text>
                </View>

                <NeoCard color={Colors.white}>
                    <Text style={styles.cardTitle}>For Students</Text>
                    <Text style={styles.cardDesc}>Join a college or organization.</Text>
                    <NeoButton title="User Login" color={Colors.secondary} onPress={() => navigation.navigate('UserLogin')} />
                    <NeoButton title="User Registration" color={Colors.secondary} onPress={() => navigation.navigate('UserRegistration')} />
                </NeoCard>

                <NeoCard color={Colors.white}>
                    <Text style={styles.cardTitle}>For Colleges</Text>
                    <Text style={styles.cardDesc}>Register your college and add departments.</Text>
                    <NeoButton title="College Registration" color={Colors.primary} onPress={() => navigation.navigate('CollegeRegistration')} />
                </NeoCard>

                <NeoCard color={Colors.white}>
                    <Text style={styles.cardTitle}>For Organizations</Text>
                    <Text style={styles.cardDesc}>Register as an external organization.</Text>
                    <NeoButton title="Org Registration" color={Colors.accent2} onPress={() => navigation.navigate('OrgRegistration')} />
                </NeoCard>

            </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background },
    scroll: { padding: 20 },
    header: { marginBottom: 30, alignItems: 'center', marginTop: 20 },
    title: { fontSize: 32, fontWeight: '900', color: Colors.black, textAlign: 'center', marginBottom: 10 },
    subtitle: { fontSize: 18, color: '#444', textAlign: 'center', fontWeight: 'bold' },
    cardTitle: { fontSize: 22, fontWeight: '900', marginBottom: 8 },
    cardDesc: { fontSize: 16, marginBottom: 20, color: '#333', lineHeight: 22 }
});
