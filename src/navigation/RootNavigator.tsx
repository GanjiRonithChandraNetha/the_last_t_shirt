import React, { useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { View, ActivityIndicator } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RegistrationScreen } from '../screens/RegistrationScreen';
import { CollegeRegistrationScreen } from '../screens/CollegeRegistrationScreen';
import { OrgRegistrationScreen } from '../screens/OrgRegistrationScreen';
import { UserRegistrationScreen } from '../screens/UserRegistrationScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { EditProfileScreen } from '../screens/EditProfileScreen'; // 1. Import the new screen
import { ForgotPassword } from '../screens/ForgotPassword';
import { Colors } from '../constants/Colors';
import { CustomHeader } from '../components/CustomHeader';
import { CollegeLoginScreen } from '../screens/CollegeLoginScreen';
import { UserLoginScreen } from '../screens/UserLoginScreen';
import { MainTabs } from './MainTabs';

export type RootStackParamList = {
    Registration: undefined;
    CollegeRegistration: undefined;
    CollegeLogin: undefined;
    OrgRegistration: undefined;
    UserRegistration: undefined;
    UserLogin: undefined;
    MainTabs: undefined;
    Profile: undefined;
    EditProfile: undefined; // Already in your list, good!
    Home: undefined;
    ForgotPassword: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export const RootNavigator = () => {
    const [isLoading, setIsLoading] = useState(true);
    const [userToken, setUserToken] = useState<string | null>(null);

    useEffect(() => {
        const bootstrapAsync = async () => {
            let token;
            try {
                token = await SecureStore.getItemAsync('userToken');
                setUserToken(token);
            } catch (e) {
                console.log('Restoring token failed', e);
            }
            setIsLoading(false);
        };

        bootstrapAsync();
    }, []);

    if (isLoading) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <ActivityIndicator size="large" color={Colors.primary} />
            </View>
        );
    }

    return (
        <Stack.Navigator
            initialRouteName={userToken ? "MainTabs" : "Registration"}
            screenOptions={{
                headerStyle: { backgroundColor: Colors.background },
                headerShadowVisible: false,
                headerTitleStyle: { fontWeight: '900', fontSize: 20 },
                contentStyle: { backgroundColor: Colors.background },
            }}
        >
            <Stack.Screen name="Registration" component={RegistrationScreen} options={{ headerShown: false }} />
            <Stack.Screen name="CollegeRegistration" component={CollegeRegistrationScreen} options={{ header: () => (<CustomHeader title="College Setup" backgroundColor={Colors.accent2} buttonColor={Colors.white} titleColor={Colors.black} />), }} />
            <Stack.Screen name="CollegeLogin" component={CollegeLoginScreen} options={{ header: () => (<CustomHeader title="College Login" backgroundColor={Colors.accent2} buttonColor={Colors.white} titleColor={Colors.black} />), }} />
            <Stack.Screen name="OrgRegistration" component={OrgRegistrationScreen} options={{ header: () => (<CustomHeader title="Org Setup" backgroundColor={Colors.accent1} buttonColor={Colors.white} titleColor={Colors.black} />), }} />
            <Stack.Screen name="UserLogin" component={UserLoginScreen} options={{ header: () => (<CustomHeader title="User Login" backgroundColor={Colors.primary} buttonColor={Colors.white} titleColor={Colors.black} />), }} />
            <Stack.Screen name="UserRegistration" component={UserRegistrationScreen} options={{ header: () => (<CustomHeader title="User Registration" backgroundColor={Colors.primary} buttonColor={Colors.white} titleColor={Colors.black} />), }} />
            <Stack.Screen name="MainTabs" component={MainTabs} options={{ headerShown: false }} />

            <Stack.Screen
                name="Profile"
                component={ProfileScreen}
                options={{
                    header: () => (<CustomHeader title="My Profile" buttonColor={Colors.primary} />),
                }}
            />

            {/* 2. Added EditProfile Screen */}
            <Stack.Screen
                name="EditProfile"
                component={EditProfileScreen}
                options={{
                    header: () => (
                        <CustomHeader
                            title="Edit Profile"
                            backgroundColor={Colors.accent2}
                            buttonColor={Colors.white}
                        />
                    ),
                }}
            />

            <Stack.Screen 
                name="ForgotPassword" 
                component={ForgotPassword} 
                options={{ 
                    header: () => (
                        <CustomHeader 
                            title="Reset Password" 
                            backgroundColor={Colors.accent1} 
                            buttonColor={Colors.white} 
                            titleColor={Colors.black} 
                        />
                    ), 
                }} 
            />
        </Stack.Navigator>
    );
};