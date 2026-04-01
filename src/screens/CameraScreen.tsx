import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, Alert, Modal, TouchableOpacity, ScrollView, ActivityIndicator, Image, ImageBackground, Switch, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import * as FileSystem from 'expo-file-system/legacy';
import { Colors } from '../constants/Colors';
import { sendFriendRequest } from '../utils/friendsApi';
import { sendSignature } from '../utils/signaturesApi';
import { UserProfile } from '../types/api.types';
import { X, Check, Image as ImageIcon, Send, User, Search as SearchIcon } from 'lucide-react-native';
import { useUsers } from '../customHooks/useUsers';
import { NeoCard } from '../components/NeoCard';
import { NeoTextInput } from '../components/NeoTextInput';
import { NeoButton } from '../components/NeoButton';
export const CameraScreen = () => {
    const [permission, requestPermission] = useCameraPermissions();
    const [scanned, setScanned] = useState(false);
    const [scannedUser, setScannedUser] = useState<any | null>(null);
    const [modalVisible, setModalVisible] = useState(false);
    const [sending, setSending] = useState(false);

    // Search logic equivalent to FriendsScreen
    const [token, setToken] = useState<string>('');
    useEffect(() => {
        SecureStore.getItemAsync('userToken').then(t => setToken(t || ''));
    }, []);
    const { users: allCollegeUsers } = useUsers(token);

    const [searchQuery, setSearchQuery] = useState('');
    const searchResults = useMemo(() => {
        if (!searchQuery.trim()) return [];
        return allCollegeUsers.filter((u: any) =>
            u.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            u.user_id?.toString().includes(searchQuery)
        ).slice(0, 5);
    }, [searchQuery, allCollegeUsers]);

    const handleSelectUser = (user: any) => {
        setScannedUser(user);
        setModalVisible(true);
        setSignMode(true);
        setSearchQuery('');
    };

    // Signature Form State
    const [signMode, setSignMode] = useState(false);
    const [quote, setQuote] = useState('');
    const [message, setMessage] = useState('');
    const [isAnonymous, setIsAnonymous] = useState(false);
    const [sticker, setSticker] = useState<any | null>(null);

    // Filter Logic
    const handleBarCodeScanned = async ({ type, data }: { type: string; data: string }) => {
        setScanned(true);
        if (data && data.startsWith('college://id = ')) {
            const extractedId = data.replace('college://id = ', '').trim();

            try {
                // Read from cache to find user_id
                const cachedUsersStr = await AsyncStorage.getItem('allCollegeUsers');
                if (cachedUsersStr) {
                    const allUsers: any[] = JSON.parse(cachedUsersStr);
                    const match = allUsers.find(u => u.user_id == extractedId);
                    console.log("match", match);
                    match.profile_pic = `${process.env.EXPO_PUBLIC_API_URL?.replace(';', '') ?? ''}/images/profilePic/${match.profile_pic.split(/[\\/]+/).pop()}`;
                    if (match) {
                        setScannedUser(match);
                        setModalVisible(true);
                    } else {
                        Alert.alert("User Not Found", `Could not find a user with ID "${extractedId}".`);
                    }
                } else {
                    Alert.alert("Cache Error", "Ensure you've visited the Friends screen at least once to cache the directory.");
                }
            } catch (err) {
                Alert.alert("Error", "Could not lookup user.");
            }
        } else {
            Alert.alert("Invalid QR", "This QR code doesn't belong to a recognized format.");
        }
    };

    const handleSendFriendRequest = async () => {
        if (!scannedUser) return;
        setSending(true);
        try {
            const token = await SecureStore.getItemAsync('userToken');
            if (!token) return;
            const res = await sendFriendRequest(token, String(scannedUser.user_id));
            if (res.success || res.data?.status === 'pending') {
                Alert.alert("Success", `Friend request sent to ${scannedUser.name}!`);
                closeModal();
            }
        } catch (error: any) {
            Alert.alert("Error", error.message || "Failed to send request.");
        } finally {
            setSending(false);
        }
    };

    const pickSticker = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 1,
        });

        if (!result.canceled) {
            const asset = result.assets[0];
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

            setSticker({
                ...asset,
                uri: manipResult.uri,
                type: 'image/jpeg',
                fileName: asset.fileName || 'sticker.jpg'
            });
        }
    };

    const handleSendSignature = async () => {
        if (!quote.trim()) {
            Alert.alert("Validation", "Quote is required to send a signature.");
            return;
        }
        if (quote.length > 225) {
            Alert.alert("Validation Failed", "Quote cannot exceed 225 characters.");
            return;
        }
        if (message.length > 450) {
            Alert.alert("Validation Failed", "Message cannot exceed 450 characters.");
            return;
        }
        if (!scannedUser) return;

        setSending(true);
        try {
            const token = await SecureStore.getItemAsync('userToken');
            if (!token) return;

            const payload = {
                quote: quote.trim(),
                message: message.trim() || undefined,
                type: isAnonymous ? 'anonymous' : 'non_anonymous',
                sticker: sticker || null
            };

            const res = await sendSignature(token, String(scannedUser.user_id), payload);
            if (res.success) {
                Alert.alert("Success", `Signature stamped onto ${scannedUser.name}!`);
                closeModal();
            }
        } catch (error: any) {
            Alert.alert("Error", error.message || "Failed to send signature.");
        } finally {
            setSending(false);
        }
    };

    const closeModal = () => {
        setModalVisible(false);
        setScannedUser(null);
        setSignMode(false);
        setQuote('');
        setMessage('');
        setIsAnonymous(false);
        setSticker(null);
        // Little delay so camera doesn't immediately rescan the same code
        setTimeout(() => setScanned(false), 2000);
    };

    if (!permission) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={Colors.black} />
            </View>
        );
    }

    if (!permission.granted) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.content}>
                    <Text style={styles.title}>Camera Access Required</Text>
                    <Text style={styles.subtitle}>We need camera access to scan QRs.</Text>
                    <TouchableOpacity onPress={requestPermission} style={styles.btnPrimary}>
                        <Text style={styles.btnPrimaryText}>Grant Permission</Text>
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>Scanner</Text>
                <Text style={styles.subtitle}>Scan a profile QR code or search user</Text>
            </View>

            {/* Search Bar matching Add Friends */}
            <View style={{ paddingHorizontal: 20, marginBottom: 15 }}>
                <NeoCard color={Colors.white} style={{ padding: 15 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
                        <SearchIcon size={20} color={Colors.black} />
                        <Text style={{ fontSize: 20, fontWeight: '900', marginLeft: 8 }}>Search User</Text>
                    </View>
                    <NeoTextInput
                        placeholder="Enter Name or ID..."
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                    />
                </NeoCard>
            </View>

            {searchQuery.trim().length > 0 ? (
                <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
                    {searchResults.map((u: any) => (
                        <NeoCard key={u.user_id} color={Colors.white} style={{ padding: 12 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <View style={{ width: 50, height: 50, borderRadius: 25, backgroundColor: '#ddd', borderWidth: 2, borderColor: Colors.black, justifyContent: 'center', alignItems: 'center', overflow: 'hidden' }}>
                                    {u.profile_pic && u.profile_pic.length > 0 ? (
                                        <Image
                                            source={{ uri: `${process.env.EXPO_PUBLIC_API_URL?.replace(';', '') ?? ''}/images/profilePic/${u.profile_pic.split(/[\/\\]/).pop()}` }}
                                            style={{ width: '100%', height: '100%' }}
                                        />
                                    ) : (
                                        <User color={Colors.black} size={24} />
                                    )}
                                </View>
                                <View style={{ flex: 1, marginLeft: 12 }}>
                                    <Text style={{ fontSize: 18, fontWeight: '900', color: Colors.black }}>{u.name}</Text>
                                    <Text style={{ fontSize: 13, fontWeight: '600', color: '#555' }}>ID: {u.user_id}</Text>
                                </View>
                                <NeoButton
                                    title="Sign"
                                    onPress={() => handleSelectUser(u)}
                                    style={{ minWidth: 80, paddingVertical: 10, paddingHorizontal: 10 }}
                                    textStyle={{ fontSize: 13 }}
                                    color={Colors.primary}
                                />
                            </View>
                        </NeoCard>
                    ))}
                    {searchResults.length === 0 && (
                        <Text style={{ textAlign: 'center', marginTop: 20, fontWeight: 'bold' }}>No users found.</Text>
                    )}
                </ScrollView>
            ) : (
                <View style={styles.cameraBox}>
                    <CameraView
                        style={StyleSheet.absoluteFillObject}
                        facing="back"
                        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
                    />
                    <View style={styles.scannerOverlay}>
                        <View style={styles.scannerBorder} />
                    </View>
                </View>
            )}

            {/* ACTION MODAL */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={modalVisible}
                onRequestClose={closeModal}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalView}>
                        <TouchableOpacity style={styles.closeBtn} onPress={closeModal}>
                            <X color={Colors.black} size={24} />
                        </TouchableOpacity>

                        {scannedUser && !signMode && (
                            <View style={{ width: '100%', alignItems: 'center' }}>
                                <View style={styles.avatarPlaceholder}>
                                    {scannedUser.profile_pic ? (
                                        <Image source={{ uri: `${process.env.EXPO_PUBLIC_API_URL}/images/profilePic/${scannedUser.profile_pic.split('/').pop()}` }} style={styles.avatarImg} />
                                    ) : (
                                        <Text style={styles.avatarInitials}>{scannedUser.name.substring(0, 2).toUpperCase()}</Text>
                                    )}
                                </View>
                                <Text style={styles.modalTitle}>{scannedUser.name}</Text>
                                <Text style={styles.modalSubtitle}>{scannedUser.branch_name} - {scannedUser.section_name}</Text>

                                <View style={{ marginTop: 25, width: '100%', gap: 15 }}>
                                    <TouchableOpacity style={[styles.actionBtn, { backgroundColor: Colors.primary }]} onPress={handleSendFriendRequest} disabled={sending}>
                                        <Text style={styles.btnText}>{sending ? "Sending..." : "Send Friend Request"}</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity style={[styles.actionBtn, { backgroundColor: Colors.accent2 }]} onPress={() => setSignMode(true)} disabled={sending}>
                                        <Text style={styles.btnText}>Send Signature</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        )}

                        {scannedUser && signMode && (
                            <ScrollView style={{ width: '100%' }} showsVerticalScrollIndicator={false}>
                                <Text style={styles.modalTitle}>Signature for {scannedUser.name}</Text>

                                <View style={styles.inputGroup}>
                                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                                        <Text style={[styles.label, { marginBottom: 0 }]}>Quote *</Text>
                                        <Text style={{ fontSize: 12, fontWeight: 'bold', color: quote.length > 225 ? 'red' : '#555' }}>
                                            {quote.length}/225
                                        </Text>
                                    </View>
                                    <TextInput
                                        style={[styles.input, quote.length > 225 && { borderColor: 'red' }]}
                                        placeholder="Add a memorable quote..."
                                        value={quote}
                                        onChangeText={setQuote}
                                    />
                                </View>

                                <View style={styles.inputGroup}>
                                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                                        <Text style={[styles.label, { marginBottom: 0 }]}>Message (Optional)</Text>
                                        <Text style={{ fontSize: 12, fontWeight: 'bold', color: message.length > 450 ? 'red' : '#555' }}>
                                            {message.length}/450
                                        </Text>
                                    </View>
                                    <TextInput
                                        style={[styles.input, { height: 80, textAlignVertical: 'top' }, message.length > 450 && { borderColor: 'red' }]}
                                        placeholder="Add a longer message..."
                                        multiline
                                        value={message}
                                        onChangeText={setMessage}
                                    />
                                </View>

                                <View style={styles.inputGroup}>
                                    <Text style={styles.label}>Sticker / Image</Text>
                                    <TouchableOpacity style={styles.stickerBtn} onPress={pickSticker}>
                                        {sticker ? (
                                            <Image source={{ uri: sticker.uri }} style={{ width: '100%', height: '100%', borderRadius: 8 }} />
                                        ) : (
                                            <View style={{ alignItems: 'center' }}>
                                                <ImageIcon color="#555" size={32} />
                                                <Text style={{ marginTop: 5, color: '#555', fontWeight: 'bold' }}>Upload Image</Text>
                                            </View>
                                        )}
                                    </TouchableOpacity>
                                </View>

                                <View style={styles.toggleRow}>
                                    <Text style={styles.label}>Send Anonymously?</Text>
                                    <Switch
                                        trackColor={{ false: '#767577', true: Colors.black }}
                                        thumbColor={isAnonymous ? Colors.primary : Colors.white}
                                        onValueChange={setIsAnonymous}
                                        value={isAnonymous}
                                    />
                                </View>

                                <TouchableOpacity style={[styles.actionBtn, { backgroundColor: Colors.primary, flexDirection: 'row', justifyContent: 'center', marginTop: 10 }]} onPress={handleSendSignature} disabled={sending}>
                                    <Text style={styles.btnText}>{sending ? "Sending..." : "Stamp Signature"}</Text>
                                </TouchableOpacity>

                                <TouchableOpacity style={{ marginVertical: 15, alignItems: 'center' }} onPress={() => setSignMode(false)}>
                                    <Text style={{ color: '#555', fontWeight: 'bold' }}>Back</Text>
                                </TouchableOpacity>

                            </ScrollView>
                        )}

                    </View>
                </View>
            </Modal>

        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#EDF5E1' },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#EDF5E1' },
    header: { padding: 20 },
    title: { fontSize: 32, fontWeight: '900', color: Colors.black, marginBottom: 5 },
    subtitle: { fontSize: 16, color: '#555', fontWeight: 'bold' },
    content: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
    cameraBox: {
        flex: 1,
        margin: 20,
        borderRadius: 20,
        overflow: 'hidden',
        borderWidth: 4,
        borderColor: Colors.black,
        backgroundColor: Colors.black
    },
    btnPrimary: {
        marginTop: 20,
        backgroundColor: Colors.primary,
        paddingHorizontal: 25,
        paddingVertical: 12,
        borderRadius: 8,
        borderWidth: 2,
        borderColor: Colors.black,
    },
    btnPrimaryText: { fontSize: 16, fontWeight: '900', color: Colors.black },
    scannerOverlay: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.3)'
    },
    scannerBorder: {
        width: 250,
        height: 250,
        borderWidth: 4,
        borderColor: Colors.primary,
        borderRadius: 20,
        backgroundColor: 'transparent'
    },
    modalOverlay: {
        flex: 1,
        justifyContent: 'flex-end',
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    modalView: {
        backgroundColor: Colors.white,
        borderTopLeftRadius: 30,
        borderTopRightRadius: 30,
        padding: 30,
        alignItems: 'center',
        borderWidth: 4,
        borderBottomWidth: 0,
        borderColor: Colors.black,
        maxHeight: '90%'
    },
    closeBtn: {
        position: 'absolute',
        top: 20,
        right: 20,
        zIndex: 10
    },
    avatarPlaceholder: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: Colors.accent1,
        borderWidth: 3,
        borderColor: Colors.black,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 15,
        overflow: 'hidden'
    },
    avatarImg: {
        width: '100%',
        height: '100%'
    },
    avatarInitials: {
        fontSize: 32,
        fontWeight: '900',
        color: Colors.black
    },
    modalTitle: {
        fontSize: 24,
        fontWeight: '900',
        color: Colors.black,
        marginBottom: 5,
        textAlign: 'center'
    },
    modalSubtitle: {
        fontSize: 16,
        color: '#555',
        fontWeight: 'bold',
        textAlign: 'center'
    },
    actionBtn: {
        paddingVertical: 15,
        borderRadius: 12,
        borderWidth: 3,
        borderColor: Colors.black,
        alignItems: 'center'
    },
    btnText: {
        fontSize: 16,
        fontWeight: '900',
        color: Colors.black
    },
    inputGroup: {
        marginTop: 15,
        width: '100%'
    },
    label: {
        fontSize: 14,
        fontWeight: '900',
        color: Colors.black,
        marginBottom: 5
    },
    input: {
        width: '100%',
        backgroundColor: '#EDF5E1',
        borderWidth: 2,
        borderColor: Colors.black,
        borderRadius: 8,
        padding: 12,
        fontSize: 14,
        fontWeight: '500',
        color: Colors.black
    },
    stickerBtn: {
        width: '100%',
        height: 150,
        backgroundColor: '#EDF5E1',
        borderWidth: 2,
        borderColor: Colors.black,
        borderRadius: 8,
        borderStyle: 'dashed',
        justifyContent: 'center',
        alignItems: 'center'
    },
    toggleRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 20,
        paddingHorizontal: 5
    }
});
