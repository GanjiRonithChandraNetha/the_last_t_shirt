import React, { useCallback, useState, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    Image,
    Alert,
    ActivityIndicator,
    TouchableOpacity
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import * as SecureStore from 'expo-secure-store';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as ImageManipulator from 'expo-image-manipulator';
import { SafeAreaView } from 'react-native-safe-area-context';

import { RootStackParamList } from '../navigation/RootNavigator';
import { NeoCard } from '../components/NeoCard';
import { NeoButton } from '../components/NeoButton';
import { Colors } from '../constants/Colors';
import { getProfile, uploadProfilePic } from '../utils/userApi';
import { UserProfile } from '../types/api.types';
import { Ghost, Users, Globe, Edit2 } from 'lucide-react-native';
import QRCode from 'react-native-qrcode-svg';
import path from 'path';
import AsyncStorage from '@react-native-async-storage/async-storage';

type Props = {
    navigation: NativeStackNavigationProp<RootStackParamList, 'Profile'>;
};

export const ProfileScreen: React.FC<Props> = ({ navigation }) => {
    const [user, setUser] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const qrRef = useRef<any>(null);

    useFocusEffect(
        useCallback(() => {
            loadProfile();
        }, [])
    );

    const loadProfile = async () => {
        try {
            const token = await SecureStore.getItemAsync('userToken');

            if (!token) {
                navigation.replace('Registration' as any);
                return;
            }

            let rawData = null;

            // ✅ 1. Try cache first
            const cachedProfile = await AsyncStorage.getItem('userProfile');

            if (cachedProfile) {
                console.log("Using cached profile");
                rawData = JSON.parse(cachedProfile);
            } else {
                console.log("Fetching from API");
                const response = await getProfile(token, 'self');

                if (!response.success || !response.data) {
                    throw new Error("Failed to fetch profile");
                }

                rawData = response.data;

                // ✅ store properly
                await AsyncStorage.setItem('userProfile', JSON.stringify(rawData));
            }

            // ✅ 2. Format profile pic
            let formattedProfilePic = rawData.profile_pic;

            if (rawData.profile_pic) {
                const fileName = rawData.profile_pic.split(/[\\/]/).pop();
                const baseUrl = process.env.EXPO_PUBLIC_API_URL;
                formattedProfilePic = `${baseUrl}/images/profilePic/${fileName}`;
            }

            // ✅ 3. Set state
            setUser({
                ...rawData,
                profile_pic: formattedProfilePic,
                mode: rawData.visibility || 'non_anonymous'
            });

        } catch (error: any) {
            Alert.alert("Error", error.message || "Failed to load profile");
        } finally {
            setLoading(false);
        }
    };
    const getVisibilityInfo = () => {
        const mode = user?.visibility || 'non_anonymous';
        switch (mode) {
            case 'anonymous':
                return { label: 'ANONYMOUS', icon: <Ghost color={Colors.black} size={28} /> };
            case 'friends_only':
                return { label: 'FRIENDS ONLY', icon: <Users color={Colors.black} size={28} /> };
            case 'non_anonymous':
            default:
                return { label: 'EVERYONE', icon: <Globe color={Colors.black} size={28} /> };
        }
    };

    const handleImagePick = async () => {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
            Alert.alert("Permission Denied", "We need gallery access to update your photo.");
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 1,
        });

        if (!result.canceled) {
            uploadPic(result.assets[0]);
        }
    };

    const uploadPic = async (asset: any) => {
        setUploading(true);
        try {
            const token = await SecureStore.getItemAsync('userToken');
            if (!token) return;

            let manipulateActions: ImageManipulator.Action[] = [];
            if (asset.width > 900 || asset.height > 900) {
                const ratio = Math.min(900 / (asset.width || 900), 900 / (asset.height || 900));
                manipulateActions.push({
                    resize: {
                        width: Math.round((asset.width || 900) * ratio),
                        height: Math.round((asset.height || 900) * ratio)
                    }
                });
            }

            let currentQuality = 0.9;
            let manipResult = await ImageManipulator.manipulateAsync(
                asset.uri,
                manipulateActions,
                { compress: currentQuality, format: ImageManipulator.SaveFormat.JPEG }
            );

            let fileInfo = await FileSystem.getInfoAsync(manipResult.uri);
            
            while (fileInfo.exists && !fileInfo.isDirectory && fileInfo.size && fileInfo.size > 2 * 1024 * 1024 && currentQuality > 0.1) {
                currentQuality -= 0.2;
                manipResult = await ImageManipulator.manipulateAsync(
                    manipResult.uri,
                    [],
                    { compress: Math.max(0.1, currentQuality), format: ImageManipulator.SaveFormat.JPEG }
                );
                fileInfo = await FileSystem.getInfoAsync(manipResult.uri);
            }

            const fileData = {
                uri: manipResult.uri,
                name: asset.fileName || 'profile_pic.jpg',
                type: 'image/jpeg'
            };

            const response = await uploadProfilePic(token, fileData);

            if (response.success && response.data?.fileURL) {
                const rawPath = response.data.fileURL.profile_pic;
                const pathParts = rawPath.split('/');
                const fileName = pathParts[pathParts.length - 1];
                const validUrl = `${process.env.EXPO_PUBLIC_API_URL}/images/profilePic/${fileName}`;

                setUser((prev) => prev ? { ...prev, profile_pic: validUrl } : null);
                Alert.alert("Success", "Profile picture updated!");
            }
        } catch (error: any) {
            Alert.alert("Upload Failed", error.message);
        } finally {
            setUploading(false);
        }
    };

    const handleLogout = async () => {
        Alert.alert("Logout", "Are you sure?", [
            { text: "Cancel", style: "cancel" },
            {
                text: "Logout",
                style: "destructive",
                onPress: async () => {
                    await SecureStore.deleteItemAsync('userToken');
                    navigation.reset({ index: 0, routes: [{ name: 'Registration' }] });
                }
            }
        ]);
    };

    const visInfo = getVisibilityInfo();

    const handleDownloadQR = () => {
        if (!qrRef.current) return;
        
        qrRef.current.toDataURL(async (dataURL: string) => {
            try {
                const filePath = FileSystem.cacheDirectory + `MyProfileQR_${user?.user_id || 'code'}.png`;
                await FileSystem.writeAsStringAsync(filePath, dataURL, {
                    encoding: FileSystem.EncodingType.Base64,
                });
                
                if (!(await Sharing.isAvailableAsync())) {
                    Alert.alert("Error", "Sharing isn't available on your device");
                    return;
                }
                
                await Sharing.shareAsync(filePath, {
                    mimeType: 'image/png',
                    dialogTitle: 'Share or Save your QR Code',
                    UTI: 'public.png' // For iOS specifically
                });
            } catch (error) {
                console.error("Error saving QR:", error);
                Alert.alert("Error", "Failed to save QR code.");
            }
        });
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={Colors.primary} />
            </View>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            <ScrollView contentContainerStyle={styles.scroll}>
                <View style={styles.profileBox}>
                    <TouchableOpacity
                        onPress={handleImagePick}
                        disabled={uploading}
                        activeOpacity={0.8}
                        style={styles.avatarContainer}
                    >
                        <View style={styles.avatarFrame}>
                            {uploading ? (
                                <ActivityIndicator color={Colors.black} />
                            ) : (
                                <Image
                                    source={{ uri: user?.profile_pic || 'https://via.placeholder.com/150' }}
                                    style={styles.avatar}
                                />
                            )}
                        </View>
                        <View style={styles.editBadge}>
                            <Edit2 color={Colors.black} size={18} />
                        </View>
                    </TouchableOpacity>

                    <Text style={styles.name}>{user?.name || 'User'}</Text>
                    <Text style={styles.username}>{user?.email}</Text>
                    <Text style={styles.bio}>
                        {user?.know_me || "No bio yet. Tap 'Edit' to add one!"}
                    </Text>
                </View>

                <View style={styles.statsContainer}>
                    <View style={styles.statBox}>
                        <View style={{ marginBottom: 4 }}>
                            {visInfo.icon}
                        </View>
                        <Text style={styles.statLabel}>{visInfo.label}</Text>
                    </View>
                </View>

                {/* QR Code Section */}
                <NeoCard color={Colors.white}>
                    <View style={styles.qrHeader}>
                        <Text style={styles.infoHeading}>My Code</Text>
                        <Text style={styles.qrSubtitle}>Scan to add me as a friend</Text>
                    </View>
                    <View style={styles.qrContainer}>
                        <QRCode
                            getRef={(c) => (qrRef.current = c)}
                            value={`college://id = ${user?.user_id || ''}`}
                            size={180}
                            color={Colors.black}
                            backgroundColor={Colors.white}
                        />
                        <View style={{ marginTop: 25, width: '100%' }}>
                            <NeoButton 
                                title="Share / Save QR" 
                                onPress={handleDownloadQR} 
                                color={Colors.accent2} 
                            />
                        </View>
                    </View>
                </NeoCard>

                <NeoCard color={Colors.accent2}>
                    <View style={styles.infoSection}>
                        <Text style={styles.infoHeading}>Account Details</Text>
                        <View style={styles.infoRow}>
                            <Text style={styles.infoLabel}>Phone:</Text>
                            <Text style={styles.infoValue}>{user?.mobile_no}</Text>
                        </View>
                        <View style={styles.infoRow}>
                            <Text style={styles.infoLabel}>Status:</Text>
                            <Text style={styles.infoValue}>Verified Student</Text>
                        </View>
                    </View>
                </NeoCard>

                <View style={styles.buttonContainer}>
                    <NeoButton
                        title="Edit Profile"
                        onPress={() => navigation.navigate('EditProfile')}
                        color={Colors.primary}
                    />

                    <View style={{ marginTop: 15 }}>
                        <NeoButton
                            title="Logout"
                            onPress={handleLogout}
                            color="#FF5252"
                        />
                    </View>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#EDF5E1' },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    scroll: { padding: 20 },
    header: { alignItems: 'center', marginBottom: 20, marginTop: 10 },
    title: { fontSize: 28, fontWeight: '900', color: Colors.black },
    profileBox: { alignItems: 'center', marginBottom: 10 },
    avatarContainer: { position: 'relative', marginBottom: 15 },
    avatarFrame: {
        width: 130,
        height: 130,
        borderRadius: 12,
        borderWidth: 3,
        borderColor: Colors.black,
        shadowColor: Colors.black,
        shadowOffset: { width: 5, height: 5 },
        shadowOpacity: 1,
        shadowRadius: 0,
        backgroundColor: Colors.white,
        overflow: 'hidden',
        justifyContent: 'center',
        alignItems: 'center'
    },
    avatar: { width: '100%', height: '100%' },
    editBadge: {
        position: 'absolute',
        bottom: -5,
        right: -5,
        backgroundColor: Colors.accent1,
        width: 35,
        height: 35,
        borderRadius: 8,
        borderWidth: 2,
        borderColor: Colors.black,
        justifyContent: 'center',
        alignItems: 'center',
    },
    editBadgeText: { fontSize: 18, fontWeight: 'bold', color: Colors.black },
    name: { fontSize: 26, fontWeight: '900', color: Colors.black, textAlign: 'center' },
    username: { fontSize: 14, color: '#666', marginBottom: 10, fontWeight: 'bold' },
    bio: {
        fontSize: 14,
        textAlign: 'center',
        color: '#444',
        paddingHorizontal: 20,
        fontStyle: 'italic',
        lineHeight: 20
    },
    statsContainer: { flexDirection: 'row', justifyContent: 'center', marginVertical: 20 },
    statBox: {
        width: '50%',
        backgroundColor: Colors.white,
        paddingVertical: 15,
        borderRadius: 12,
        borderWidth: 3,
        borderColor: Colors.black,
        alignItems: 'center',
        shadowColor: Colors.black,
        shadowOffset: { width: 4, height: 4 },
        shadowOpacity: 1,
        shadowRadius: 0,
    },
    statNum: { fontSize: 28, marginBottom: 4 },
    statLabel: { fontSize: 13, fontWeight: '900', color: Colors.black, letterSpacing: 0.5 },
    qrHeader: { alignItems: 'center', marginBottom: 15 },
    qrSubtitle: { fontSize: 13, color: '#555', fontWeight: 'bold' },
    qrContainer: { alignItems: 'center', justifyContent: 'center', padding: 10 },
    infoSection: { padding: 5 },
    infoHeading: { fontSize: 18, fontWeight: '900', color: Colors.black, marginBottom: 12 },
    infoRow: { flexDirection: 'row', marginBottom: 8, alignItems: 'center' },
    infoLabel: { fontWeight: '900', width: 70, color: Colors.black, fontSize: 14 },
    infoValue: { flex: 1, color: Colors.black, fontSize: 14, fontWeight: '500' },
    buttonContainer: { marginTop: 15, marginBottom: 40 },
});