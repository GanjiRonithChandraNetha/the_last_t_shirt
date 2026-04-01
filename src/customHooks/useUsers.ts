import { useState, useCallback, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { impDates } from '../utils/dates';
import { getAllUsers } from '../utils/userApi';

export const USERS_KEY = 'allCollegeUsers';
export const LAST_FETCH_KEY = 'allCollegeUsers_lastFetch';

const REGISTRATION_TTL = 30 * 60 * 1000; // 30 mins
const POST_REGISTRATION_TTL = 24 * 60 * 60 * 1000; // 1 day

const isRegistrationPhase = () => {
    const now = new Date();
    return now >= impDates.REGISTRATION_START_DATE && now <= impDates.REGISTRATION_END_DATE;
};

export const useUsers = (token: string) => {
    const [users, setUsers] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    const timeoutRef = useRef<NodeJS.Timeout | null>(null);

    const fetchUsers = async (force = false) => {
        try {
            setLoading(true);

            const cachedData = await AsyncStorage.getItem(USERS_KEY);
            const lastFetch = await AsyncStorage.getItem(LAST_FETCH_KEY);

            const now = Date.now();
            const ttl = isRegistrationPhase()
                ? REGISTRATION_TTL
                : POST_REGISTRATION_TTL;

            if (!force && cachedData && lastFetch) {
                const isExpired = now - parseInt(lastFetch) > ttl;

                if (!isExpired) {
                    setUsers(JSON.parse(cachedData));
                    setLoading(false);
                    return;
                }
            }

            const res = await getAllUsers(token).catch(() => ({ success: false, data: [] }));

            if (res.success && res.data) {
                setUsers(res.data);
                await AsyncStorage.setItem(USERS_KEY, JSON.stringify(res.data));
                await AsyncStorage.setItem(LAST_FETCH_KEY, now.toString());
            } else if (cachedData) {
                setUsers(JSON.parse(cachedData));
            }

            setLoading(false);
        } catch (err) {
            console.error(err);
            setLoading(false);
        }
    };

    // 🔥 Focus-based logic (MAIN ENTRY POINT)
    useFocusEffect(
        useCallback(() => {
            if (!token) return; // Wait strictly until token resolves

            fetchUsers();

            // ✅ ONLY during registration → schedule refresh
            if (isRegistrationPhase()) {
                const schedule = () => {
                    timeoutRef.current = setTimeout(async () => {
                        await fetchUsers(true);
                        schedule(); // 🔁 re-schedule
                    }, REGISTRATION_TTL);
                };

                schedule();
            }

            return () => {
                if (timeoutRef.current) {
                    clearTimeout(timeoutRef.current);
                    timeoutRef.current = null;
                }
            };
        }, [token]) // <-- CRITICAL FIX: listen explicitly to token updates
    );

    const refreshUsers = async () => {
        await fetchUsers(true);
    };

    return {
        users,
        loading,
        refreshUsers,
    };
};



// const USERS_KEY = 'allCollegeUsers';
// const LAST_FETCH_KEY = 'allCollegeUsers_lastFetch';

// // TT

// const isRegistrationPhase = () => {
//     const now = new Date();
//     return now >= impDates.REGISTRATION_START_DATE && now <= impDates.REGISTRATION_END_DATE;
// };

// const getAllUsersWithCache = async (token: string, forceRefresh = false) => {
//     try {
//         const cachedData = await AsyncStorage.getItem(USERS_KEY);
//         const lastFetch = await AsyncStorage.getItem(LAST_FETCH_KEY);

//         const now = Date.now();

//         // Decide TTL based on phase
//         const ttl = isRegistrationPhase() ? REGISTRATION_TTL : POST_REGISTRATION_TTL;   // TTL - Time To Live

//         if (!forceRefresh && cachedData && lastFetch) {
//             const isExpired = now - parseInt(lastFetch) > ttl;

//             if (!isExpired) {
//                 console.log("✅ Using cached users");
//                 return JSON.parse(cachedData);
//             }
//         }

//         console.log("🌐 Fetching users from API...");
//         const res = await getAllUsers(token).catch(() => ({ success: false ,data:[]}));

//         if (res.success && res.data) {
//             await AsyncStorage.setItem(USERS_KEY, JSON.stringify(res.data));
//             await AsyncStorage.setItem(LAST_FETCH_KEY, now.toString());
//             return res.data;
//         }

//         // fallback to cache if API fails
//         if (cachedData) {
//             console.log("⚠️ API failed, using cached data");
//             return JSON.parse(cachedData);
//         }

//         return [];
//     } catch (err) {
//         console.error("Error in getAllUsersWithCache:", err);
//         return [];
//     }
// };

// const checkRegistrationEndRefresh = async (token: string) => {
//     const hasRefreshed = await AsyncStorage.getItem('registration_refresh_done');

//     const now = new Date();

//     if (
//         now > impDates.REGISTRATION_END_DATE &&
//         !hasRefreshed
//     ) {
//         await getAllUsersWithCache(token, true); // force refresh
//         await AsyncStorage.setItem('registration_refresh_done', 'true');
//     }
// };
