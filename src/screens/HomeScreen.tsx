import React, { useState, useEffect, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, TextInput, TouchableOpacity, Image, Modal, RefreshControl } from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { NeoButton } from '../components/NeoButton';
import { NeoCard } from '../components/NeoCard';
import { Colors } from '../constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { getCollegeStats } from '../utils/collegeApi';
import { getAllSignatures, deleteAnonymousSignature } from '../utils/signaturesApi';
import Svg, { Circle, G, Rect, Path, Polyline } from 'react-native-svg';
import { GraduationCap, Palette, Book, Search, ChevronLeft, ChevronRight, Trash2, ArrowLeft } from 'lucide-react-native';
import { getProfile } from '../utils/userApi';

type Props = {
    navigation: NativeStackNavigationProp<RootStackParamList, 'Home'>;
};

const anonymous_limit = Number(process.env.EXPO_PUBLIC_ANONYMOUS_LIMIT) || 20;

// --- Mock Data ---
const MOCK_SIGNS = [
    {
        sign_id: '1',
        author_id: '10',
        name: 'John Doe',
        mobile: '+91 98765 43210',
        email: 'john@edu.com',
        quote: 'Life is a journey, not a destination.',
        message: 'You were the best lab partner! Good luck with the future.',
        type: 'non_anonymous',
        profile_pic: 'https://cdn-icons-png.flaticon.com/512/149/149071.png',
        visibility: 'public'
    },

    { id: '2', name: 'Anonymous', mobile: '', email: '', quote: 'Stay hungry, stay foolish.', message: 'I never told you this, but thanks for the notes in 2nd year.', type: 'anonymous' },
];

const MOCK_DESIGNS = [
    { id: '101', name: 'Vibe Check 2026', votes: 45, author: 'DesignClub_Admin' },
];

// --- Sub-Components ---

const SimplePie = ({ enrolled, capacity, color, title, size = 80 }: { enrolled: number, capacity: number, color: string, title: string, size?: number }) => {
    const radius = size / 4;
    const strokeWidth = size / 2;
    const circumference = 2 * Math.PI * radius;
    const safeCapacity = capacity > 0 ? capacity : 1;
    let percentage = enrolled / safeCapacity;
    if (percentage > 1) percentage = 1;
    const strokeDashoffset = circumference - percentage * circumference;

    return (
        <View style={{ alignItems: 'center' }}>
            <Text style={{ fontWeight: '900', fontSize: 14, marginBottom: 8, color: Colors.black }}>{title}</Text>
            <View style={styles.pieContainer}>
                <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                    <G rotation="-90" origin={`${size / 2}, ${size / 2}`}>
                        <Circle cx={size / 2} cy={size / 2} r={radius} stroke="#E0E0E0" strokeWidth={strokeWidth} fill="transparent" />
                        <Circle cx={size / 2} cy={size / 2} r={radius} stroke={color} strokeWidth={strokeWidth} strokeDasharray={circumference} strokeDashoffset={strokeDashoffset} fill="transparent" />
                    </G>
                </Svg>
            </View>
            <Text style={{ marginTop: 8, fontWeight: '700', fontSize: 13, color: Colors.black }}>{enrolled} / {capacity}</Text>
        </View>
    );
};

export const HomeScreen: React.FC<Props> = ({ navigation }) => {
    const [mainTab, setMainTab] = useState<'Dashboards' | 'Signs'>('Dashboards');
    const [signTab, setSignTab] = useState<'friends' | 'anonymous' | 'non_anonymous'>('friends');
    const [tshirtTab, setTshirtTab] = useState<'Vote' | 'Final' | 'Upload'>('Vote');
    const [engagementData, setEngagementData] = useState<any>(null);
    const [loadingEngagement, setLoadingEngagement] = useState(true);

    const [friendsSignData, setFriendsSignData] = useState<any>(null);  // add type
    const [anonymousSignData, setAnonymousSignData] = useState<any>(null);   // add type
    const [nonAnonymousSignData, setNonAnonymousSignData] = useState<any>(null);   // add type

    const [friendsIndex, setFriendsIndex] = useState(0);
    const [anonymousIndex, setAnonymousIndex] = useState(0);
    const [nonAnonymousIndex, setNonAnonymousIndex] = useState(0);

    const [signDataLoading, setSignDataLoading] = useState(true);
    const [selectedSign, setSelectedSign] = useState<any | null>(null);
    const [modalContentMode, setModalContentMode] = useState<'message' | 'quote' | 'image' | null>(null);

    const [user, setUser] = useState<any>(null);
    const [token, setToken] = useState<string>('');

    const [refreshing, setRefreshing] = useState(false);

    const fetchEngagement = useCallback(async (isRefresh = false) => {
        try {
            // SWR Pattern: Instantly render from local cache
            if (!isRefresh) {
                const cachedEngagement = await AsyncStorage.getItem('cachedEngagement');
                const cachedSigns = await AsyncStorage.getItem('cachedSigns');

                if (cachedEngagement) setEngagementData(JSON.parse(cachedEngagement));
                if (cachedSigns) {
                    const parsedSigns = JSON.parse(cachedSigns);
                    setAnonymousSignData(parsedSigns.filter((item: any) => item.type === 'anonymous'));
                    setNonAnonymousSignData(parsedSigns.filter((item: any) => item.type === 'non_anonymous'));
                    setFriendsSignData(parsedSigns.filter((item: any) => item.type === 'friends'));
                    setLoadingEngagement(false);
                    setSignDataLoading(false);
                }
            }

            // Revalidate: Fetch fresh data in loop
            const tokenReq = await SecureStore.getItemAsync('userToken');
            if (!tokenReq) return;
            setToken(tokenReq);

            const [engagementRes, signaturesRes, profileRes] = await Promise.all([
                getCollegeStats(tokenReq),
                getAllSignatures(tokenReq),
                getProfile(tokenReq, 'self')
            ]);

            if (engagementRes.success && engagementRes.data) {
                setEngagementData(engagementRes.data);
                AsyncStorage.setItem('cachedEngagement', JSON.stringify(engagementRes.data)).catch(() => {
                    alert("Failed to cache engagement");
                });
            }

            if (signaturesRes.success && signaturesRes.data) {
                let anonymousSignData1 = signaturesRes.data.filter((item: any) => item.type === 'anonymous');
                let nonAnonymousSignData1 = signaturesRes.data.filter((item: any) => item.type === 'non_anonymous');
                let friendsSignData1 = signaturesRes.data.filter((item: any) => item.type === 'friends_only');
                setAnonymousSignData(anonymousSignData1);
                setNonAnonymousSignData(nonAnonymousSignData1);
                setFriendsSignData(friendsSignData1);
                AsyncStorage.setItem('cachedSigns', JSON.stringify(signaturesRes.data)).catch(() => {
                    alert("Failed to cache signs");
                });

                if (profileRes.success && profileRes.data) {
                    setUser(profileRes.data);
                    AsyncStorage.setItem('userProfile', JSON.stringify(profileRes.data)).catch(() => {
                        alert("Failed to cache profile");
                    });
                }

            }

        } catch (error) {
            console.error("Error fetching engagement stats:", error);
        } finally {
            setLoadingEngagement(false);
            setSignDataLoading(false);
            if (isRefresh) setRefreshing(false);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            fetchEngagement(false);
        }, [fetchEngagement])
    );

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        fetchEngagement(true);
    }, [fetchEngagement]);

    const renderDashboard = () => (
        <>
            {/* Engagement Stats Card */}
            <NeoCard color={Colors.white}>
                <Text style={styles.cardTitle}>Engagement</Text>
                <Text style={styles.cardDesc}>Watch your college connect!</Text>
                {loadingEngagement ? (
                    <ActivityIndicator size="large" color={Colors.black} />
                ) : engagementData ? (
                    <View style={styles.chartsContainer}>
                        <SimplePie title="College" color={Colors.primary} enrolled={Number(engagementData.college_enrolled) || 0} capacity={Number(engagementData.college_capacity) || 0} />
                        <SimplePie title="Branch" color={Colors.accent1} enrolled={Number(engagementData.branch_enrolled) || 0} capacity={Number(engagementData.branch_capacity) || 0} />
                        <SimplePie title="Section" color={Colors.secondary} enrolled={Number(engagementData.section_enrolled) || 0} capacity={Number(engagementData.section_capacity) || 0} />
                    </View>
                ) : <Text style={styles.cardDesc}>Could not load stats.</Text>}
            </NeoCard>

            <View style={styles.sectionDivider}>
                <Text style={styles.sectionTitle}>Merchandise Collection</Text>
            </View>

            {/* Section 1: Class T-Shirt */}
            <NeoCard color={Colors.accent2} >
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                    <GraduationCap color={Colors.black} size={28} />
                    <Text style={[styles.merchTitle, { marginBottom: 0, marginLeft: 8 }]}>Class T-Shirt</Text>
                </View>
                <Text style={styles.cardDesc}>
                    Show off your batch spirit! Order the official class t-shirt now and represent your section.
                </Text>
                <NeoButton
                    title="Order Class T-Shirt"
                    onPress={() => { }}
                    color={Colors.white}
                />
            </NeoCard>

            {/* Section 2: Personal T-Shirt */}
            <NeoCard color={Colors.primary} >
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                    <Palette color={Colors.black} size={28} />
                    <Text style={[styles.merchTitle, { marginBottom: 0, marginLeft: 8 }]}>Personal T-Shirt</Text>
                </View>
                <Text style={styles.cardDesc}>
                    Design your own custom t-shirt and let your creativity shine. Perfect for club events.
                </Text>
                <NeoButton
                    title="Design & Order"
                    onPress={() => { }}
                    color={Colors.white}
                />
            </NeoCard>

            {/* Section 3: Personal Slam Book */}
            <NeoCard color={Colors.secondary} >
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                    <Book color={Colors.black} size={28} />
                    <Text style={[styles.merchTitle, { marginBottom: 0, marginLeft: 8 }]}>Personal Slam Book</Text>
                </View>
                <Text style={styles.cardDesc}>
                    Preserve your college memories forever. Collect messages from your friends in style.
                </Text>
                <NeoButton
                    title="Get Slam Book"
                    onPress={() => { }}
                    color={Colors.white}
                />
            </NeoCard>
        </>
    );

    const goNextSign = () => {
        console.log(signTab);
        if (signTab === 'friends') {
            setFriendsIndex(friendsIndex < friendsSignData.length - 1 ? friendsIndex + 1 : 0);
            console.log(friendsIndex);
        } else if (signTab === 'anonymous') {
            setAnonymousIndex(anonymousIndex < anonymousSignData.length - 1 ? anonymousIndex + 1 : 0);
            console.log(anonymousIndex);
        } else if (signTab === 'non_anonymous') {
            setNonAnonymousIndex(nonAnonymousIndex < nonAnonymousSignData.length - 1 ? nonAnonymousIndex + 1 : 0);
            console.log(nonAnonymousIndex);
        }
    }

    const goPreviousSign = () => {
        console.log(signTab);
        if (signTab === 'friends') {
            setFriendsIndex(friendsIndex > 0 ? friendsIndex - 1 : friendsSignData.length - 1);
            console.log(friendsIndex);
        } else if (signTab === 'anonymous') {
            setAnonymousIndex(anonymousIndex > 0 ? anonymousIndex - 1 : anonymousSignData.length - 1);
            console.log(anonymousIndex);
        } else if (signTab === 'non_anonymous') {
            setNonAnonymousIndex(nonAnonymousIndex > 0 ? nonAnonymousIndex - 1 : nonAnonymousSignData.length - 1);
            console.log(nonAnonymousIndex);
        }
    }

    const getDisplayName = (name: string) => {
        if (!name) return "ANONYMOUS";

        const firstName = name.split(' ')[0].toUpperCase();

        if (firstName.length > 15) {
            return "FROM " + firstName.slice(0, 10) + "...";
        }

        return "FROM " + firstName;
    };

    const renderSigns = () => {
        const activeData = signTab === 'friends' ? friendsSignData : signTab === 'anonymous' ? anonymousSignData : nonAnonymousSignData;
        const activeIndex = signTab === 'friends' ? friendsIndex : signTab === 'anonymous' ? anonymousIndex : nonAnonymousIndex;
        const currentSign = activeData ? activeData[activeIndex] : null;

        const avatarLetter = currentSign && currentSign.type !== 'anonymous' ? currentSign.name.substring(0, 2).toUpperCase() : 'AN';
        // const avatarLetter = "AN";
        const totalReceived = (friendsSignData?.length || 0) + (anonymousSignData?.length || 0) + (nonAnonymousSignData?.length || 0);

        const baseUrl = process.env.EXPO_PUBLIC_API_URL;
        console.log(currentSign?.sticker);
        const filename = currentSign && currentSign.sticker ? currentSign?.sticker.split(/[\\/]/).pop() : null;
        const formattedSticker = currentSign && currentSign.sticker ? `${baseUrl}/images/stickers/${filename}` : null;
        console.log(formattedSticker);

        const cardAccentColor = signTab === 'friends' ? Colors.secondary : signTab === 'anonymous' ? Colors.accent1 : Colors.accent2;

        return (
            <View style={styles.signsContentWrapper}>
                <View style={styles.pageHeader}>
                    <Text style={styles.pageTitle}>Signs</Text>
                    <Text style={styles.pageMeta}>{totalReceived} RECEIVED</Text>
                </View>

                <View style={styles.searchBar}>
                    <Search size={15} color="#BBBBBB" />
                    <TextInput style={styles.searchText} placeholder="Search by name or quote…" placeholderTextColor="#BBBBBB" />
                </View>

                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={styles.pills}>
                    {['friends', 'anonymous', 'non_anonymous'].map((t) => {
                        const isActive = signTab === t;
                        let pillStyle = styles.pillInactive;
                        let textStyle = styles.pillTextInactive;

                        if (isActive) {
                            if (t === 'friends') {
                                pillStyle = styles.pillFriendsActive;
                                textStyle = styles.pillFriendsTextActive;
                            } else if (t === 'anonymous') {
                                pillStyle = styles.pillAnonActive;
                                textStyle = styles.pillAnonTextActive;
                            } else {
                                pillStyle = styles.pillNonAnonActive;
                                textStyle = styles.pillNonAnonTextActive;
                            }
                        }

                        return (
                            <TouchableOpacity key={t} onPress={() => setSignTab(t as any)} style={[styles.pill, pillStyle]}>
                                <Text style={[styles.pillText, textStyle]}>
                                    {t === 'friends' ? 'Friends' : t === 'anonymous' ? 'Anonymous' : 'Non-anon'}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>

                <View style={styles.cardShell}>
                    <View style={styles.cardBack}></View>
                    <View style={styles.cardFront}>
                        <View style={[styles.cardAccent, { backgroundColor: cardAccentColor }]}></View>
                        <View style={styles.cardBody}>

                            {signDataLoading ? (
                                <View style={{ height: 320, justifyContent: 'center', alignItems: 'center' }}>
                                    <ActivityIndicator size="large" color="#1A1A1A" />
                                </View>
                            ) : !currentSign ? (
                                <View style={{ height: 320, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
                                    <View style={styles.emptyIconBox}>
                                        <Book size={40} color="#1A1A1A" />
                                    </View>
                                    <Text style={styles.emptyTitle}>NO SIGNS YET</Text>
                                    <Text style={styles.emptyDesc}>Looks like it's quiet here. Share your link to get some {signTab.replace('_', ' ')} signs!</Text>
                                </View>
                            ) : (
                                <>
                                    <View style={styles.photoRow}>
                                        <TouchableOpacity
                                            style={styles.photoFrame}
                                            activeOpacity={0.85}
                                            onLongPress={() => { setSelectedSign(currentSign); setModalContentMode('image'); }}
                                        >
                                            {
                                                formattedSticker ?
                                                    <Image source={{ uri: formattedSticker }} style={styles.photoPlaceholder} /> :
                                                    <View>
                                                        <View style={styles.photoTape}></View>
                                                        <View style={styles.photoPlaceholder}>
                                                            <Svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#A0C8A0" strokeWidth="1.5">
                                                                <Rect x="3" y="3" width="18" height="18" rx="3" />
                                                                <Circle cx="8.5" cy="8.5" r="1.5" />
                                                                <Polyline points="21 15 16 10 5 21" />
                                                            </Svg>
                                                            <Text style={styles.photoPlaceholderText}>3 × 3 IN</Text>
                                                        </View>
                                                    </View>
                                            }
                                            <View style={styles.photoSizeBadge}>
                                                <Svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" style={{ marginRight: 3 }}>
                                                    <Path d="M18 11V6a2 2 0 00-2-2v0a2 2 0 00-2 2v0M14 10V5a2 2 0 00-2-2v0a2 2 0 00-2 2v0M10 10V4a2 2 0 00-2-2v0a2 2 0 00-2 2v9M6 10v2a6 6 0 006 6h0a6 6 0 006-6v-5" />
                                                </Svg>
                                                <Text style={styles.photoSizeBadgeText}>HOLD</Text>
                                            </View>
                                        </TouchableOpacity>

                                        <View style={styles.senderCol}>
                                            {currentSign.name && (
                                                <View style={styles.senderNameRow}>
                                                    <View style={styles.avatar}><Text style={styles.avatarText}>{avatarLetter}</Text></View>
                                                    <Text style={styles.senderName}>{currentSign.name}</Text>
                                                </View>
                                            )}
                                            {currentSign.mobile_no ? (
                                                <View style={[styles.infoChip, styles.infoChipPhone]}>
                                                    <Svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#085041" strokeWidth="2.5" strokeLinecap="round">
                                                        <Path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 8.81 19.79 19.79 0 01.01 2.2 2 2 0 012 0h3a2 2 0 012 1.72c.13.67.33 1.34.57 1.99a2 2 0 01-.45 2.11L6.09 7.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.65.24 1.32.44 1.99.57A2 2 0 0122 14.92z" />
                                                    </Svg>
                                                    <Text style={styles.infoChipTextPhone}>{currentSign.mobile_no}</Text>
                                                </View>
                                            ) : null}
                                            {currentSign.email ? (
                                                <View style={[styles.infoChip, styles.infoChipEmail]}>
                                                    <Svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#633806" strokeWidth="2.5" strokeLinecap="round">
                                                        <Path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><Polyline points="22,6 12,13 2,6" />
                                                    </Svg>
                                                    <Text style={styles.infoChipTextEmail}>{currentSign.email}</Text>
                                                </View>
                                            ) : null}
                                        </View>
                                    </View>

                                    <View style={styles.dotDivider}>
                                        <View style={styles.dotDividerLine}></View>
                                        <View style={styles.dotDividerBadge}>
                                            <Text style={styles.dotDividerBadgeText}>{getDisplayName(currentSign.name)}</Text>
                                        </View>
                                        <View style={styles.dotDividerLine}></View>
                                    </View>

                                    <TouchableOpacity
                                        style={styles.quoteBlock}
                                        activeOpacity={0.85}
                                        onLongPress={() => { setSelectedSign(currentSign); setModalContentMode('quote'); }}
                                    >
                                        <Text style={styles.quoteMark}>"</Text>
                                        <Text style={styles.quoteLabel}>QUOTE</Text>
                                        <Text style={styles.quoteText} numberOfLines={3} ellipsizeMode="tail">{currentSign.quote}</Text>

                                        <View style={styles.holdHint}>
                                            <Svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" strokeWidth="2.5" strokeLinecap="round">
                                                <Path d="M18 11V6a2 2 0 00-2-2v0a2 2 0 00-2 2v0M14 10V5a2 2 0 00-2-2v0a2 2 0 00-2 2v0M10 10V4a2 2 0 00-2-2v0a2 2 0 00-2 2v9M6 10v2a6 6 0 006 6h0a6 6 0 006-6v-5" />
                                            </Svg>
                                            <Text style={styles.holdHintText}>HOLD TO READ</Text>
                                        </View>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={styles.msgBlock}
                                        activeOpacity={0.85}
                                        onLongPress={() => { setSelectedSign(currentSign); setModalContentMode('message'); }}
                                    >
                                        <Text style={styles.msgLabel}>MESSAGE</Text>
                                        <Text style={styles.msgText} numberOfLines={4} ellipsizeMode="tail">{currentSign.message}</Text>

                                        <View style={styles.holdHint}>
                                            <Svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" strokeWidth="2.5" strokeLinecap="round">
                                                <Path d="M18 11V6a2 2 0 00-2-2v0a2 2 0 00-2 2v0M14 10V5a2 2 0 00-2-2v0a2 2 0 00-2 2v0M10 10V4a2 2 0 00-2-2v0a2 2 0 00-2 2v9M6 10v2a6 6 0 006 6h0a6 6 0 006-6v-5" />
                                            </Svg>
                                            <Text style={styles.holdHintText}>HOLD TO READ</Text>
                                        </View>
                                    </TouchableOpacity>

                                    <View style={styles.cardFoot}>
                                        <View style={styles.navCluster}>
                                            <TouchableOpacity style={styles.navBtn} onPress={goPreviousSign}><Text style={styles.navBtnText}>←</Text></TouchableOpacity>
                                            <View style={styles.navDots}>
                                                <View style={[styles.ndot, styles.ndotOn]}></View>
                                                {/* <View style={styles.ndot}></View>
                                                <View style={styles.ndot}></View>
                                                <View style={styles.ndot}></View> */}
                                                <View style={[styles.ndot, styles.ndotOn]}></View>
                                                <View style={[styles.ndot, styles.ndotOn]}></View>
                                                <View style={[styles.ndot, styles.ndotOn]}></View>
                                            </View>
                                            <TouchableOpacity style={styles.navBtn} onPress={goNextSign}><Text style={styles.navBtnText}>→</Text></TouchableOpacity>
                                        </View>

                                        {signTab === 'anonymous' && user && (
                                            <View style={{ paddingHorizontal: 12, paddingVertical: 4, backgroundColor: '#FFF9E6', borderRadius: 20, borderWidth: 1.5, borderColor: '#1A1A1A' }}>
                                                <Text style={{ fontSize: 10, fontWeight: '900', color: '#1A1A1A', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                                                    {user.anonymous_count} / {anonymous_limit}
                                                </Text>
                                            </View>
                                        )}

                                        {
                                            currentSign && currentSign.type === 'anonymous' ?
                                                <TouchableOpacity style={styles.delBtn} onPress={() => handleDelete(currentSign)}>
                                                    <Svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#E53935" strokeWidth="2.5" strokeLinecap="round">
                                                        <Polyline points="3 6 5 6 21 6" /><Path d="M19 6l-1 14H6L5 6" /><Path d="M10 11v6M14 11v6M9 6V4h6v2" />
                                                    </Svg>
                                                    <Text style={styles.delBtnText}>DELETE</Text>
                                                </TouchableOpacity>
                                                : null
                                        }
                                    </View>
                                </>
                            )}

                        </View>
                    </View>
                </View>

                {(!signDataLoading && currentSign) ? (
                    <Text style={styles.hint}>← → to flip through signs</Text>
                ) : <View style={{ height: 19 }} />}
            </View>
        );
    };

    const handleDelete = async (signToDelete: any) => {
        // Optimistic UI Update: Instantly remove sign from active memory
        setAnonymousSignData((prev: any[]) => {
            const filtered = prev.filter(s => s.sign_id !== signToDelete.sign_id);
            if (anonymousIndex >= filtered.length) {
                setAnonymousIndex(Math.max(0, filtered.length - 1));
            }
            return filtered;
        });

        // Dynamically increment the visual counter limit instantly for the user 
        if (user) {
            setUser({ ...user, anonymous_count: Math.max(0, user.anonymous_count - 1) });
        }

        try {
            if (token) {
                // Background execution over the network 
                await deleteAnonymousSignature(token, signToDelete.sign_id);
                // Resynchronize the SWR disk cache silently
                fetchEngagement(false);
            }
        } catch (error) {
            console.error("Delete failed, reverting from cache...", error);
            fetchEngagement(false); // In case of network failure, safely revert the UI 
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            {/* Top Navigation Bar (Image 1) */}
            <View style={styles.navBar}>
                <TouchableOpacity onPress={() => setMainTab('Signs')} style={[styles.navItem, mainTab === 'Signs' && styles.navItemActive]}>
                    <Text style={styles.navText}>Signs</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setMainTab('Dashboards')} style={[styles.navItem, mainTab === 'Dashboards' && styles.navItemActive]}>
                    <Text style={styles.navText}>Dashboards</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => navigation.navigate('Profile')} style={styles.navItem}>
                    <Text style={styles.navText}>My Profile</Text>
                </TouchableOpacity>
            </View>

            <ScrollView
                contentContainerStyle={styles.scroll}
                showsVerticalScrollIndicator={false}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            >
                {mainTab === 'Dashboards' && (
                    <View style={styles.header}>
                        <Text style={styles.title}>{mainTab}</Text>
                    </View>
                )}

                {mainTab === 'Dashboards' ? renderDashboard() : renderSigns()}

                <View style={{ height: 40 }} />
            </ScrollView>

            {/* Full Message Modal */}
            <Modal
                visible={selectedSign !== null}
                transparent={true}
                animationType="slide"
                onRequestClose={() => { setSelectedSign(null); setModalContentMode(null); }}
            >
                <BlurView style={styles.blurOverlay} intensity={25} tint="dark">
                    <View style={styles.sheetContainer}>
                        <View style={styles.sheetPillWrap}>
                            <View style={styles.sheetPill} />
                        </View>

                        <View style={styles.sheetHeader}>
                            <View style={styles.sheetSender}>
                                <View style={styles.sheetAvatar}>
                                    <Text style={styles.sheetAvatarText}>{selectedSign && selectedSign.type !== 'anonymous' ? selectedSign.name.substring(0, 2).toUpperCase() : 'AN'}</Text>
                                </View>
                                <View style={styles.sheetNameCol}>
                                    <Text style={styles.sheetName}>{selectedSign?.name || "ANONYMOUS"}</Text>
                                    <Text style={styles.sheetLabel}>FULL {modalContentMode?.toUpperCase()}</Text>
                                </View>
                            </View>
                            <TouchableOpacity style={styles.sheetCloseBtn} onPress={() => { setSelectedSign(null); setModalContentMode(null); }}>
                                <Text style={styles.sheetCloseBtnText}>✕</Text>
                            </TouchableOpacity>
                        </View>

                        <View style={styles.sheetDividerWrapper}>
                            <View style={styles.sheetDivider} />
                        </View>

                        <ScrollView style={styles.sheetBody} contentContainerStyle={styles.sheetBodyContent} showsVerticalScrollIndicator={false}>
                            {modalContentMode === 'image' ? (
                                <View style={styles.sheetImageContainer}>
                                    {selectedSign?.sticker ? (
                                        <Image source={{ uri: `${process.env.EXPO_PUBLIC_API_URL}/images/stickers/${selectedSign.sticker.split(/[\\/]/).pop()}` }} style={styles.sheetImageFullscreen} resizeMode="contain" />
                                    ) : (
                                        <View style={styles.sheetPlaceholderFullscreen}>
                                            <Text style={styles.sheetPlaceholderText}>NO IMAGE AVAILABLE</Text>
                                        </View>
                                    )}
                                </View>
                            ) : (
                                <>
                                    <Text style={styles.sheetQuoteMark}>"</Text>
                                    <Text style={styles.sheetMessageText}>{modalContentMode === 'quote' ? selectedSign?.quote : selectedSign?.message}</Text>
                                </>
                            )}
                        </ScrollView>

                        <View style={styles.sheetActions}>
                            <TouchableOpacity style={styles.sheetActionBtn} onPress={() => { setSelectedSign(null); setModalContentMode(null); }}>
                                <Svg viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" strokeWidth="2.5" strokeLinecap="round" width="14" height="14">
                                    <Path d="M18 6L6 18" /><Path d="M6 6l12 12" />
                                </Svg>
                                <Text style={[styles.sheetActionBtnText, { marginLeft: 6 }]}>CLOSE</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </BlurView>
            </Modal>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#EDF5E1' },
    scroll: { padding: 20 },
    navBar: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 10, backgroundColor: Colors.white, borderBottomWidth: 2, borderColor: Colors.black },
    navItem: { padding: 5 },
    navItemActive: { borderBottomWidth: 3, borderColor: Colors.primary },
    navText: { fontWeight: '900', fontSize: 16 },
    header: { marginBottom: 20, marginTop: 10 },
    title: { fontSize: 32, fontWeight: '900', color: Colors.black },
    row: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
    rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    cardTitle: { fontSize: 24, fontWeight: '900', marginBottom: 4, color: Colors.black },
    cardDesc: { fontSize: 15, marginBottom: 15, color: '#333', fontWeight: '500' },
    merchTitle: { fontSize: 22, fontWeight: '900', marginLeft: 8, color: Colors.black },
    chartsContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, paddingHorizontal: 5 },
    pieContainer: { borderRadius: 40, backgroundColor: '#FFF9E6', borderWidth: 2, borderColor: Colors.black, shadowColor: Colors.black, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0 },
    sectionDivider: { marginTop: 25, marginBottom: 15 },
    sectionTitle: { fontSize: 22, fontWeight: '900', color: Colors.black },

    // T-Shirt Specific Styles
    internalTabRow: { flexDirection: 'row', marginBottom: 15, borderBottomWidth: 2, borderColor: Colors.black },
    internalTab: { flex: 1, paddingVertical: 8, alignItems: 'center' },
    internalTabActive: { backgroundColor: Colors.white, borderBottomWidth: 4 },
    internalTabText: { fontWeight: '800', fontSize: 12 },
    votingContainer: { marginTop: 10 },
    searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.white, borderWidth: 2, borderColor: Colors.black, paddingHorizontal: 10, borderRadius: 8, marginBottom: 15 },
    searchInput: { flex: 1, height: 40, fontWeight: '700' },
    voteDesignCard: { padding: 10, backgroundColor: '#fff', borderWidth: 2, borderColor: Colors.black, borderRadius: 8 },
    imagePlaceholder: { height: 150, backgroundColor: '#f0f0f0', marginVertical: 10, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderStyle: 'dashed' },
    label: { fontWeight: '900', fontSize: 12, color: '#666' },
    countBadge: { backgroundColor: Colors.black, padding: 5, borderRadius: 4 },
    countText: { color: Colors.white, fontWeight: '900' },

    // Signs Specific Styles
    signsContentWrapper: { paddingTop: 0, paddingBottom: 14, paddingHorizontal: 0 },
    pageHeader: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 10, marginBottom: 20 },
    pageTitle: { fontSize: 32, color: '#1A1A1A', letterSpacing: 1.5, fontWeight: '900' },
    pageMeta: { paddingBottom: 6, fontSize: 11, fontWeight: '800', color: '#AAAAAA', textTransform: 'uppercase', letterSpacing: 0.5 },
    searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderWidth: 2, borderColor: '#1A1A1A', borderRadius: 50, paddingVertical: 6, paddingHorizontal: 16, marginBottom: 12 },
    searchText: { fontSize: 12, fontWeight: '700', color: '#1A1A1A', flex: 1, marginLeft: 8, paddingVertical: 0 },
    pills: { flexDirection: 'row', marginBottom: 14, alignItems: 'center' },
    pill: { paddingVertical: 7, paddingHorizontal: 14, borderRadius: 50, borderWidth: 2, marginRight: 7 },
    pillText: { fontSize: 10, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 0.4 },
    pillFriendsActive: { backgroundColor: Colors.secondary, borderColor: '#1A1A1A' },
    pillFriendsTextActive: { color: '#085041' },
    pillAnonActive: { backgroundColor: Colors.accent1, borderColor: '#1A1A1A' },
    pillAnonTextActive: { color: Colors.black },
    pillNonAnonActive: { backgroundColor: Colors.accent2, borderColor: '#1A1A1A' },
    pillNonAnonTextActive: { color: Colors.black },
    pillInactive: { backgroundColor: '#fff', borderColor: '#1A1A1A' },
    pillTextInactive: { color: '#888880' },

    cardShell: { position: 'relative', marginBottom: 4 },
    cardBack: { position: 'absolute', top: 5, left: 5, right: -5, bottom: -5, backgroundColor: '#1A1A1A', borderRadius: 22, zIndex: 0 },
    cardFront: { position: 'relative', zIndex: 1, backgroundColor: '#fff', borderWidth: 2.5, borderColor: '#1A1A1A', borderRadius: 22, overflow: 'hidden' },
    cardAccent: { height: 7, backgroundColor: '#06D6A0' },
    cardBody: { padding: 14, paddingBottom: 12 },

    photoRow: { flexDirection: 'row', marginBottom: 13, alignItems: 'flex-start' },
    photoFrame: { width: 108, height: 108, borderWidth: 2.5, borderColor: '#1A1A1A', borderRadius: 14, overflow: 'hidden', position: 'relative', backgroundColor: '#F0F0F0', marginRight: 13 },
    photoTape: { position: 'absolute', top: -7, left: '50%', marginLeft: -16, width: 32, height: 11, backgroundColor: '#FFD166', borderRadius: 2, borderWidth: 1.5, borderColor: '#1A1A1A', zIndex: 2 },
    photoPlaceholder: { width: '100%', height: '100%', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', backgroundColor: '#EDF5E1', gap: 4 },
    photoPlaceholderText: { fontSize: 9, fontWeight: '900', color: '#A0C8A0', textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 4 },
    photoSizeBadge: { position: 'absolute', bottom: 5, right: 5, backgroundColor: 'rgba(26,26,26,0.8)', borderRadius: 4, paddingVertical: 3, paddingHorizontal: 6, flexDirection: 'row', alignItems: 'center' },
    photoSizeBadgeText: { fontSize: 8, fontWeight: '900', color: '#fff', letterSpacing: 0.3 },

    senderCol: { flex: 1, flexDirection: 'column', justifyContent: 'flex-start', paddingTop: 2 },
    senderNameRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
    avatar: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#FFD166', borderWidth: 2, borderColor: '#1A1A1A', alignItems: 'center', justifyContent: 'center', marginRight: 7 },
    avatarText: { fontSize: 10, fontWeight: '900', color: '#1A1A1A' },
    senderName: { fontSize: 14, fontWeight: '900', color: '#1A1A1A', flexShrink: 1 },
    infoChip: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderRadius: 6, paddingVertical: 3, paddingHorizontal: 8, marginBottom: 6, alignSelf: 'flex-start' },
    infoChipPhone: { backgroundColor: '#E1F5EE', borderColor: '#9FE1CB' },
    infoChipTextPhone: { fontSize: 10, fontWeight: '700', color: '#085041', marginLeft: 4 },
    infoChipEmail: { backgroundColor: '#FFF9E6', borderColor: '#FFD166' },
    infoChipTextEmail: { fontSize: 10, fontWeight: '700', color: '#633806', marginLeft: 4 },

    dotDivider: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
    dotDividerLine: { flex: 1, borderTopWidth: 1.5, borderColor: '#E0E0E0', borderStyle: 'dashed', height: 1 },
    dotDividerBadge: { backgroundColor: '#FFD166', borderWidth: 1.5, borderColor: '#1A1A1A', borderRadius: 50, paddingVertical: 2, paddingHorizontal: 9, marginHorizontal: 4 },
    dotDividerBadgeText: { fontSize: 9, fontWeight: '900', color: '#1A1A1A', textTransform: 'uppercase', letterSpacing: 0.4 },

    quoteBlock: { backgroundColor: '#FFF9E6', borderWidth: 2, borderColor: '#1A1A1A', borderRadius: 12, paddingTop: 9, paddingBottom: 24, paddingLeft: 20, paddingRight: 12, marginBottom: 8, position: 'relative' },
    quoteMark: { position: 'absolute', top: 4, left: 7, fontSize: 26, fontWeight: '900', color: '#FFD166', lineHeight: 26 },
    quoteLabel: { fontSize: 9, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 0.8, color: '#BBBBBB', marginBottom: 3 },
    quoteText: { fontSize: 11, fontWeight: '700', color: '#1A1A1A', lineHeight: 16.5, fontStyle: 'italic' },

    msgBlock: { backgroundColor: '#FAFAFA', borderWidth: 2, borderColor: '#1A1A1A', borderRadius: 12, paddingTop: 9, paddingHorizontal: 12, paddingBottom: 24, marginBottom: 11, position: 'relative' },
    msgLabel: { fontSize: 9, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 0.8, color: '#BBBBBB', marginBottom: 3 },
    msgText: { fontSize: 11, fontWeight: '600', color: '#333333', lineHeight: 17 },

    cardFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 9, borderTopWidth: 1.5, borderColor: '#E5E5E5', borderStyle: 'dashed' },
    navCluster: { flexDirection: 'row', alignItems: 'center' },
    navBtn: { width: 29, height: 29, borderWidth: 2, borderColor: '#1A1A1A', borderRadius: 9, backgroundColor: '#FFF9E6', alignItems: 'center', justifyContent: 'center' },
    navBtnText: { fontSize: 13, fontWeight: '900', color: '#1A1A1A' },
    navDots: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 6 },
    ndot: { width: 6, height: 6, borderRadius: 3, borderWidth: 1.5, borderColor: '#1A1A1A', backgroundColor: '#F0F0F0', marginHorizontal: 2 },
    ndotOn: { backgroundColor: '#FFD166' },
    delBtn: { flexDirection: 'row', alignItems: 'center', paddingVertical: 5, paddingHorizontal: 10, borderWidth: 2, borderColor: '#E53935', borderRadius: 8, backgroundColor: '#fff' },
    delBtnText: { fontSize: 10, fontWeight: '900', color: '#E53935', textTransform: 'uppercase', letterSpacing: 0.3, marginLeft: 4 },

    hint: { textAlign: 'center', fontSize: 10, fontStyle: 'italic', color: '#BBBBBB', fontWeight: '700', marginTop: 9 },

    emptyIconBox: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#FFD166', borderWidth: 2.5, borderColor: '#1A1A1A', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
    emptyTitle: { fontSize: 24, fontWeight: '900', color: '#1A1A1A', textTransform: 'uppercase', marginBottom: 8, letterSpacing: 1 },
    emptyDesc: { fontSize: 13, fontWeight: '700', color: '#666', textAlign: 'center', lineHeight: 20, paddingHorizontal: 15 },

    holdHint: { position: 'absolute', bottom: 7, right: 10, flexDirection: 'row', alignItems: 'center', opacity: 0.45 },
    holdHintText: { fontSize: 8, fontWeight: '900', color: '#1A1A1A', textTransform: 'uppercase', letterSpacing: 0.4, marginLeft: 3 },

    // Modal Styles
    blurOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
    sheetContainer: { width: '100%', backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 2.5, borderColor: '#1A1A1A', borderBottomWidth: 0, maxHeight: '85%', display: 'flex', flexDirection: 'column', overflow: 'hidden', shadowColor: '#1A1A1A', shadowOffset: { width: 0, height: -5 }, shadowOpacity: 1, shadowRadius: 0, elevation: 15 },
    sheetPillWrap: { paddingTop: 12, alignItems: 'center', flexShrink: 0 },
    sheetPill: { width: 40, height: 5, backgroundColor: '#D0D0D0', borderRadius: 3 },
    sheetHeader: { paddingHorizontal: 20, paddingTop: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 },
    sheetSender: { flexDirection: 'row', alignItems: 'center' },
    sheetAvatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#FFD166', borderWidth: 2, borderColor: '#1A1A1A', alignItems: 'center', justifyContent: 'center', marginRight: 9 },
    sheetAvatarText: { fontSize: 12, fontWeight: '900', color: '#1A1A1A' },
    sheetNameCol: { flexDirection: 'column', gap: 1 },
    sheetName: { fontSize: 14, fontWeight: '900', color: '#1A1A1A' },
    sheetLabel: { fontSize: 10, fontWeight: '800', color: '#AAAAAA', textTransform: 'uppercase', letterSpacing: 0.5 },
    sheetCloseBtn: { width: 32, height: 32, borderWidth: 2, borderColor: '#1A1A1A', borderRadius: 16, backgroundColor: '#FFF9E6', alignItems: 'center', justifyContent: 'center' },
    sheetCloseBtnText: { fontSize: 16, fontWeight: '900', color: '#1A1A1A', marginTop: -2 },
    sheetDividerWrapper: { marginHorizontal: 20, marginTop: 14, flexShrink: 0 },
    sheetDivider: { borderTopWidth: 1.5, borderColor: '#E0E0E0', borderStyle: 'dashed' },
    sheetBody: { flexShrink: 1, paddingHorizontal: 20 },
    sheetBodyContent: { paddingTop: 16, paddingBottom: 28 },
    sheetQuoteMark: { fontSize: 60, lineHeight: 60, fontFamily: 'serif', color: '#FFD166', fontWeight: '900', marginBottom: 2 },
    sheetMessageText: { fontSize: 15, fontWeight: '700', color: '#1A1A1A', lineHeight: 26 },
    sheetActions: { paddingHorizontal: 20, paddingBottom: 24, paddingTop: 14, borderTopWidth: 1.5, borderColor: '#E0E0E0', borderStyle: 'dashed', flexShrink: 0 },
    sheetActionBtn: { paddingVertical: 11, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 2, borderColor: '#1A1A1A', backgroundColor: '#fff', flexDirection: 'row' },
    sheetActionBtnText: { fontSize: 11, fontWeight: '900', color: '#1A1A1A', textTransform: 'uppercase', letterSpacing: 0.4 },

    sheetImageContainer: { alignItems: 'center', justifyContent: 'center', minHeight: 250, paddingBottom: 10 },
    sheetImageFullscreen: { width: '100%', height: 300, borderRadius: 12 },
    sheetPlaceholderFullscreen: { width: '100%', height: 250, backgroundColor: '#F0F0F0', borderRadius: 12, borderWidth: 2, borderColor: '#1A1A1A', borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
    sheetPlaceholderText: { fontSize: 14, fontWeight: '900', color: '#BBBBBB', textTransform: 'uppercase', marginTop: 10 }
});