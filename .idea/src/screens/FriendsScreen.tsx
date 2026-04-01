import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Alert, TextInput, TouchableOpacity, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as SecureStore from 'expo-secure-store';
import {
    getFriends,
    getPendingRequestsSent,
    getPendingRequestsReceived,
    sendFriendRequest,
    respondToRequest,
    cancelFriendRequest,
    unfriend,
    FriendRequest
} from '../utils/friendsApi';
import { getProfile, getAllUsers } from '../utils/userApi';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors } from '../constants/Colors';
import { NeoCard } from '../components/NeoCard';
import { NeoButton } from '../components/NeoButton';
import { NeoTextInput } from '../components/NeoTextInput';
import { UserPlus, UserMinus, Check, X, Users, Search, Send, User, Trash2 } from 'lucide-react-native';
import { useUsers, USERS_KEY, LAST_FETCH_KEY } from '../customHooks/useUsers';


type FriendItem = {
    id: string;
    name: string;
    branch?: string;
    section?: string;
    profile_pic?: string;
};

type GenericRequestItem = FriendRequest & {
    display_name?: string;
    isSentByMe: boolean;
};

type UserMapItem = {
    user_id: string;
    name: string;
    profile_pic?: string;
    branch?: string;
    section?: string;
    follower?: string;
    followee?: string;
};


type TabType = 'add' | 'friends' | 'sent' | 'received';

export const FriendsScreen = () => {
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<TabType>('friends');

    const [friends, setFriends] = useState<FriendItem[]>([]);
    // const [pendingRequests, setPendingRequests] = useState<GenericRequestItem[]>([]);
    const [reqSent, setReqSent] = useState<GenericRequestItem[]>([]);
    const [reqReceived, setReqReceived] = useState<GenericRequestItem[]>([]);
    const [myProfile, setMyProfile] = useState<any>([]);

    // Token & Users hook integration
    const [token, setToken] = useState<string>('');
    useEffect(() => {
        SecureStore.getItemAsync('userToken').then(t => setToken(t || ''));
    }, []);
    const { users: allCollegeUsers, loading: usersLoading, refreshUsers } = useUsers(token);

    // Search logic
    const [searchQuery, setSearchQuery] = useState('');
    const [sending, setSending] = useState(false);

    const fetchFriendsData = useCallback(async () => {
        try {
            const token = await SecureStore.getItemAsync('userToken');
            if (!token) return;
            setLoading(true);

            const [friendsRes, sentRes, receivedRes, profileRes] = await Promise.all([
                getFriends(token).catch(() => ({ success: false, data: [] })),
                getPendingRequestsSent(token).catch(() => ({ success: false, data: [] })),
                getPendingRequestsReceived(token).catch(() => ({ success: false, data: [] })),
                getProfile(token, 'self').catch(() => ({ success: false, data: null }))
            ]);
            // console.log("************************************************");
            // if (allCollegeUsers.length > 0) {
            //     allCollegeUsers.forEach(u => console.log(u));
            // }
            // console.log("friendsRes", friendsRes.data);
            // console.log("sentRes", sentRes.data);
            // console.log("receivedRes", receivedRes.data);
            // console.log("profileRes", profileRes.data);

            // const currentUserId = String(profileRes.data?.user_id || "");
            setMyProfile(profileRes.data);

            // Helper to get name from `useUsers` array synchronously
            const userMap = new Map<string, UserMapItem>(
                allCollegeUsers.map((u: any) => [String(u.user_id), u])
            );

            // Resolve Friend Names
            const userFriends = (friendsRes.data || []).map((f_id: any) => {
                const found = userMap.get(String(f_id));

                if (!found) {
                    return {
                        id: String(f_id),
                        user_id: "", // fallback
                        name: `User ${f_id}`,
                        profile_pic: "",
                        branch: "",
                        section: ""
                    };
                }

                const user_id = profileRes.data?.user_id === found.followee ? found.follower : found.followee;

                return {
                    id: String(f_id),
                    user_id: user_id,
                    name: found.name || `User ${f_id}`,
                    profile_pic: found.profile_pic || "",
                    branch: found.branch || "",
                    section: found.section || ""
                };
            });

            // Resolve Request Names
            const processedSent = (sentRes.data || []).map((r: any) => {
                // console.log("inside processed sent", r, userMap.get(String(r.followee)));
                return {
                    ...r,
                    isSentByMe: true,
                    profile_pic: userMap.get(String(r.followee))?.profile_pic || "",
                    name: userMap.get(String(r.followee))?.name || `User ${r.followee}`,
                    branch: userMap.get(String(r.followee))?.branch || "",
                    section: userMap.get(String(r.followee))?.section || ""
                }
            });
            const processedReceived = (receivedRes.data || []).map((r: any) => {
                // console.log("inside processed received", r, userMap.get(String(r.follower)));
                return {
                    ...r,
                    isSentByMe: false,
                    profile_pic: userMap.get(String(r.follower))?.profile_pic || "",
                    name: userMap.get(String(r.follower))?.name || `User ${r.follower}`,
                    branch: userMap.get(String(r.follower))?.branch || "",
                    section: userMap.get(String(r.follower))?.section || ""
                }
            });

            // console.log("processedReceived");
            // if (processedReceived.length > 0) {
            //     processedReceived.forEach((r: any) => {
            //         console.log(r)
            //     })
            // }
            // console.log("processedSent");
            // if (processedSent.length > 0) {
            //     processedSent.forEach((r: any) => {
            //         console.log(r)
            //     })
            // }
            // console.log("userFriends");
            // if (userFriends.length > 0) {
            //     userFriends.forEach((r: any) => {
            //         console.log(r)
            //     })
            // }

            setFriends(userFriends);
            setReqSent(processedSent);
            setReqReceived(processedReceived);

        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    }, [allCollegeUsers]);

    useEffect(() => {
        if (token) {
            fetchFriendsData();
        }
    }, [fetchFriendsData, token]);

    // Filtering logic for the "Add Friend" tab
    const searchResults = useMemo(() => {
        if (!searchQuery.trim() || activeTab !== 'add') return [];
        return allCollegeUsers.filter(u =>
            u.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            u.user_id?.toString().includes(searchQuery)
        ).slice(0, 5);
    }, [searchQuery, allCollegeUsers, activeTab]);

    const handleAction = async (action: () => Promise<any>, successMsg?: string) => {
        try {
            const res = await action();
            if (res.success) {
                if (successMsg) Alert.alert("Success", successMsg);
                fetchFriendsData();
            }
        } catch (e: any) {
            Alert.alert("Error", e.message);
        }
    };

    const renderProfileIcon = (profile_pic: string) => {
        const fileName = profile_pic?.length > 0
            ? profile_pic.split(/[\/\\]/).pop()
            : "";

        const baseUrl = process.env.EXPO_PUBLIC_API_URL?.replace(';', '') ?? "";
        const url = `${baseUrl}/images/profilePic/${fileName}`;
        return (
            <View style={styles.profileCircle}>
                {profile_pic && profile_pic.length > 0 ? <Image source={{ uri: url }} style={styles.profileImage} />
                    : <User color={Colors.black} size={24} />}
            </View>
        );
    };

    const FilterButton = ({ label, tab }: { label: string, tab: TabType }) => (
        <TouchableOpacity
            onPress={() => { setActiveTab(tab); setSearchQuery(''); }}
            style={[styles.tabButton, activeTab === tab && styles.activeTabButton]}
        >
            <Text style={[styles.tabButtonText, activeTab === tab && styles.activeTabText]}>{label}</Text>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>Friends</Text>
            </View>

            {/* 4 Buttons Filter Group - From image_aa5cde */}
            <View style={styles.filterContainer}>
                <View style={styles.filterRow}>
                    <FilterButton label="Add new friend" tab="add" />
                    <FilterButton label="Friends" tab="friends" />
                </View>
                <View style={styles.filterRow}>
                    <FilterButton label="Request Sent" tab="sent" />
                    <FilterButton label="Request Received" tab="received" />
                </View>
            </View>

            <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

                {/* 1. ADD NEW FRIEND VIEW */}
                {activeTab === 'add' && (
                    <View>
                        <NeoCard color={Colors.white} style={{ padding: 15 }}>
                            <View style={styles.searchHeader}>
                                <UserPlus size={20} color={Colors.black} />
                                <Text style={styles.cardTitle}> Add New Friend</Text>
                            </View>
                            <NeoTextInput
                                placeholder="Enter Name or ID..."
                                value={searchQuery}
                                onChangeText={setSearchQuery}
                            />
                        </NeoCard>
                        {searchResults.map((u: any) => (
                            <NeoCard key={u.user_id} color={Colors.white} style={styles.friendCard}>
                                <View style={styles.cardContent}>
                                    {renderProfileIcon(u.profile_pic)}
                                    <View style={styles.nameContainer}>
                                        <Text style={styles.itemName}>{u.name}</Text>
                                        <Text style={styles.itemSubtext}>ID: {u.user_id}</Text>
                                    </View>
                                    <NeoButton
                                        title="Add"
                                        onPress={() => handleAction(() => sendFriendRequest(token, String(u.user_id)), "Request Sent!")}
                                        style={{ minWidth: 90, paddingVertical: 10, paddingHorizontal: 10 }}
                                        textStyle={{ fontSize: 13 }}
                                        color={Colors.primary}
                                    />
                                </View>
                            </NeoCard>
                        ))}
                    </View>
                )}

                {/* 2. FRIENDS LIST VIEW - From image_aa5cd8 */}
                {activeTab === 'friends' && (
                    <View>
                        <View style={styles.innerSearch}>
                            <Search size={18} color={Colors.black} />
                            <TextInput placeholder="Search Friends..." style={styles.innerSearchInput} />
                        </View>
                        {friends ? friends.map(f => (
                            <NeoCard key={f.id} color={Colors.white} style={styles.friendCard}>
                                <View style={styles.cardContent}>
                                    {renderProfileIcon(f.profile_pic)}
                                    <View style={styles.nameContainer}>
                                        <Text style={styles.itemName}>{f.name}</Text>
                                        <Text style={styles.itemSubtext}>ID: {f.id}</Text>
                                    </View>
                                    <View style={styles.actionGroup}>
                                        {/* <TouchableOpacity style={styles.iconBtn} onPress={() => { }}>
                                            <Send size={20} color={Colors.black} />
                                        </TouchableOpacity> */}
                                        <TouchableOpacity style={[styles.iconBtn, { backgroundColor: Colors.accent1 }]} onPress={() => handleAction(() => unfriend(token, f.id), "Unfriended!")}>
                                            <UserMinus size={20} color={Colors.black} />
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            </NeoCard>
                        )) : <Text>No friends</Text>}
                    </View>
                )}

                {/* 3. REQUEST SENT VIEW */}
                {activeTab === 'sent' && (
                    <View>
                        {reqSent ? reqSent.map((req, idx) => (
                            <NeoCard key={idx} color={Colors.white} style={styles.friendCard} shadowOffset={0}>
                                <View style={styles.cardContent}>
                                    {renderProfileIcon(req.profile_pic)}
                                    <View style={styles.nameContainer}>
                                        <Text style={styles.itemName}>{req.name ? req.name : "unknown"}</Text>
                                        <Text style={styles.itemSubtext}>ID: {req.id ? req.id : ""}</Text>
                                    </View>
                                    <NeoButton
                                        title="Cancel"
                                        onPress={() => handleAction(() => cancelFriendRequest(token, String(req.followee)), "Request Cancelled!")}
                                        color={Colors.secondary}
                                        style={{ minWidth: 90, paddingVertical: 10, paddingHorizontal: 10 }}
                                        textStyle={{ fontSize: 13 }}
                                    />
                                </View>
                            </NeoCard>
                        )) : <Text>No requests sent</Text>}
                    </View>
                )}

                {/* 4. REQUEST RECEIVED VIEW */}
                {activeTab === 'received' && (
                    <View>
                        {reqReceived ? reqReceived.map((req, idx) => (
                            <NeoCard key={idx} color={Colors.accent2} style={styles.friendCard} shadowOffset={0}>
                                <View style={styles.cardContent}>
                                    {renderProfileIcon(req.profile_pic)}
                                    <View style={styles.nameContainer}>
                                        <Text style={styles.itemName}>{req.name ? req.name : "unknown"}</Text>
                                        <Text style={styles.itemSubtext}>ID: {req.id ? req.id : ""}</Text>
                                    </View>
                                    <View style={styles.actionGroup}>
                                        <TouchableOpacity style={[styles.iconBtn, { backgroundColor: '#4CAF50' }]} onPress={() => handleAction(() => respondToRequest(token, String(req.follower), 'accept'), "Request Accepted!")}>
                                            <Check size={20} color={Colors.white} />
                                        </TouchableOpacity>
                                        <TouchableOpacity style={[styles.iconBtn, { backgroundColor: Colors.accent1 }]} onPress={() => handleAction(() => respondToRequest(token, String(req.follower), 'reject'), "Request Rejected!")}>
                                            <X size={20} color={Colors.black} />
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            </NeoCard>
                        )) : <Text>No requests received</Text>}
                    </View>
                )}

                {loading && <ActivityIndicator size="large" color={Colors.black} style={{ marginTop: 20 }} />}
            </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#EDF5E1' },
    header: { padding: 20, paddingBottom: 10 },
    title: { fontSize: 32, fontWeight: '900', color: Colors.black },

    // 4 Button Filter Layout
    filterContainer: { paddingHorizontal: 20, marginBottom: 15 },
    filterRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
    tabButton: {
        flex: 0.48,
        paddingVertical: 12,
        backgroundColor: Colors.white,
        borderRadius: 10,
        borderWidth: 2,
        borderColor: Colors.black,
        alignItems: 'center',
        shadowColor: Colors.black,
        shadowOffset: { width: 2, height: 2 },
        shadowOpacity: 1,
        shadowRadius: 0
    },
    activeTabButton: { backgroundColor: Colors.secondary },
    tabButtonText: { fontWeight: '900', fontSize: 13, color: Colors.black },
    activeTabText: { color: Colors.black },

    scroll: { paddingHorizontal: 20, paddingBottom: 40 },
    searchHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
    cardTitle: { fontSize: 20, fontWeight: '900' },

    // Inner Search Bar for lists
    innerSearch: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderWidth: 2, borderRadius: 10, paddingHorizontal: 10, marginBottom: 15 },
    innerSearchInput: { flex: 1, paddingVertical: 10, marginLeft: 8, fontWeight: '700' },

    // List Item Styles
    friendCard: { padding: 12 },
    cardContent: { flexDirection: 'row', alignItems: 'center' },
    profileCircle: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#ddd', borderWidth: 2, borderColor: Colors.black, justifyContent: 'center', alignItems: 'center', overflow: 'hidden' },
    profileImage: { width: '100%', height: '100%' },
    nameContainer: { flex: 1, marginLeft: 12 },
    itemName: { fontSize: 18, fontWeight: '900', color: Colors.black },
    itemSubtext: { fontSize: 13, fontWeight: '600', color: '#555' },

    actionGroup: { flexDirection: 'row' },
    iconBtn: { padding: 8, borderRadius: 8, borderWidth: 2, borderColor: Colors.black, marginLeft: 8, backgroundColor: Colors.white },

    searchItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderTopWidth: 1, borderColor: '#eee' }
});
