import React, { useState, useEffect } from 'react';
import { 
    View, Text, StyleSheet, TextInput, ScrollView, 
    Alert, ActivityIndicator, KeyboardAvoidingView, Platform, 
    TouchableOpacity
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as SecureStore from 'expo-secure-store';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';

import { RootStackParamList } from '../navigation/RootNavigator';
import { NeoButton } from '../components/NeoButton';
import { NeoCard } from '../components/NeoCard';
import { Colors } from '../constants/Colors';
import { getProfile, updateKnowMe, setVisibilityMode } from '../utils/userApi';

type Props = {
    navigation: NativeStackNavigationProp<RootStackParamList, 'EditProfile'>;
};

type Mode = 'anonymous' | 'non_anonymous' | 'friends_only';

export const EditProfileScreen: React.FC<Props> = ({ navigation }) => {
    const [knowMe, setKnowMe] = useState('');
    const [mode, setMode] = useState<Mode>('non_anonymous');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        loadCurrentData();
    }, []);

    const loadCurrentData = async () => {
        try {
            const token = await SecureStore.getItemAsync('userToken');
            if (!token) return navigation.goBack();

            const response = await getProfile(token, 'self');
            if (response.success && response.data) {
                setKnowMe(response.data.know_me || '');
                const backendMode = response.data.visibility as Mode;
                setMode(backendMode || 'non_anonymous');
            }
        } catch (error: any) {
            Alert.alert("Error", "Could not fetch profile data");
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            const token = await SecureStore.getItemAsync('userToken');
            if (!token) return;

            await updateKnowMe(token, knowMe);
            await setVisibilityMode(token, mode);

            Alert.alert("Success", "Profile updated successfully!", [
                { text: "OK", onPress: () => navigation.goBack() }
            ]);
        } catch (error: any) {
            Alert.alert("Update Failed", error.message || "Something went wrong");
        } finally {
            setSaving(false);
        }
    };

    const handleClearCache = async () => {
        Alert.alert(
            "Clear Cache", 
            "Are you sure you want to clear the app cache? This will clear downloaded user profiles and profile pictures but will NOT log you out.",
            [
                { text: "Cancel", style: "cancel" },
                { 
                    text: "Clear", 
                    style: "destructive",
                    onPress: async () => {
                        try {
                            await AsyncStorage.clear();
                            
                            if (FileSystem.cacheDirectory) {
                                const files = await FileSystem.readDirectoryAsync(FileSystem.cacheDirectory);
                                for (const file of files) {
                                    try {
                                        await FileSystem.deleteAsync(FileSystem.cacheDirectory + file, { idempotent: true, radius: false } as any);
                                    } catch (err) {
                                        console.log("Could not delete cache file:", file);
                                    }
                                }
                            }
                            
                            Alert.alert("Success", "App cache cleared successfully!");
                        } catch (e: any) {
                            Alert.alert("Error", "Could not clear cache.");
                        }
                    } 
                }
            ]
        );
    };

    const getModeLabel = (m: Mode) => {
        if (m === 'non_anonymous') return 'EVERYONE';
        return m.replace('_', ' ').toUpperCase();
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={Colors.primary} />
            </View>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAvoidingView 
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={{ flex: 1 }}
            >
                <ScrollView 
                    contentContainerStyle={styles.scroll}
                    keyboardShouldPersistTaps="handled"
                >
                    <Text style={styles.label}>Know Me (Bio)</Text>
                    <NeoCard color={Colors.white}>
                        <TextInput
                            style={styles.textArea}
                            placeholder="Tell your college mates about yourself..."
                            value={knowMe}
                            onChangeText={setKnowMe}
                            multiline
                            numberOfLines={4}
                            maxLength={200}
                        />
                    </NeoCard>
                    <Text style={styles.charCount}>{knowMe.length}/200</Text>

                    <Text style={styles.label}>Profile Visibility</Text>
                    <View style={styles.modeContainer}>
                        {(['non_anonymous', 'friends_only', 'anonymous'] as Mode[]).map((m) => {
                            const isSelected = mode === m;
                            return (
                                <TouchableOpacity
                                    key={m}
                                    activeOpacity={0.8}
                                    style={[
                                        styles.modeBtn,
                                        isSelected && styles.modeBtnSelected
                                    ]}
                                    onPress={() => setMode(m)}
                                >
                                    <Text style={[
                                        styles.modeBtnText,
                                        isSelected && { color: Colors.black }
                                    ]}>
                                        {getModeLabel(m)}
                                    </Text>
                                    {isSelected && <Text style={styles.checkMark}>✓</Text>}
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                    
                    <Text style={styles.infoText}>
                        {mode === 'anonymous' ? "👻 You'll appear as a ghost to others." : 
                         mode === 'friends_only' ? "👥 Only your friends can see your full profile." : 
                         "👤 Everyone in your college can see your profile."}
                    </Text>

                    <View style={styles.buttonWrapper}>
                        <NeoButton 
                            title={saving ? "Saving..." : "Save Changes"} 
                            onPress={handleSave} 
                            color={Colors.primary}
                        />
                        <View style={{ marginTop: 15 }}>
                            <NeoButton 
                                title="Clear App Cache" 
                                onPress={handleClearCache} 
                                color={Colors.accent2} 
                            />
                        </View>
                        <View style={{ marginTop: 15 }}>
                            <NeoButton 
                                title="Cancel" 
                                onPress={() => navigation.goBack()} 
                                color={Colors.white} 
                            />
                        </View>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#EDF5E1' },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    scroll: { padding: 20 },
    title: { fontSize: 28, fontWeight: '900', color: Colors.black, marginBottom: 25 },
    label: { fontSize: 18, fontWeight: '900', color: Colors.black, marginBottom: 10, marginTop: -25 },
    textArea: {
        minHeight: 100,
        textAlignVertical: 'top',
        fontSize: 16,
        padding: 10,
        fontWeight: 'bold',
        color: Colors.black
    },
    charCount: { textAlign: 'right', marginTop: 5, fontWeight: 'bold', color: '#666' },
    modeContainer: { marginTop: 10 },
    modeBtn: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: Colors.white,
        paddingHorizontal: 20,
        paddingVertical: 18,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: Colors.black,
        marginBottom: 15,
        shadowColor: Colors.black,
        shadowOffset: { width: 4, height: 4 },
        shadowOpacity: 1,
        shadowRadius: 0,
        elevation: 4,
    },
    modeBtnSelected: {
        backgroundColor: Colors.accent1,
        transform: [{ translateX: 2 }, { translateY: 2 }],
        shadowOffset: { width: 0, height: 0 },
        elevation: 0,
    },
    modeBtnText: { fontWeight: '900', fontSize: 14, color: '#555', letterSpacing: 1 },
    checkMark: { fontSize: 18, fontWeight: '900', color: Colors.black },
    infoText: { fontSize: 13, color: '#555', fontStyle: 'italic', marginBottom: 20, paddingHorizontal: 5 },
    buttonWrapper: { marginTop: 10, marginBottom: 50 }
});