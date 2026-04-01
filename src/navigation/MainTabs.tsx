import React from 'react';
import { Text } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Home, Camera, Users } from 'lucide-react-native';
import { HomeScreen } from '../screens/HomeScreen';
import { CameraScreen } from '../screens/CameraScreen';
import { FriendsScreen } from '../screens/FriendsScreen';
import { Colors } from '../constants/Colors';

export type MainTabParamList = {
    HomeTab: undefined;
    CameraTab: undefined;
    FriendsTab: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();

export const MainTabs = () => {
    return (
        <Tab.Navigator
            screenOptions={({ route }) => ({
                headerShown: false,
                tabBarShowLabel: true,
                tabBarActiveTintColor: Colors.primary,
                tabBarInactiveTintColor: Colors.black,
                tabBarStyle: {
                    backgroundColor: Colors.white,
                    borderTopWidth: 2,
                    borderTopColor: Colors.black,
                    paddingBottom: 5,
                    paddingTop: 5,
                    height: 60,
                },
                tabBarIcon: ({ color, size, focused }) => {
                    const iconSize = focused ? 28 : 24;
                    // Add standard Neo-Brutalism styling or bold icons
                    if (route.name === 'HomeTab') {
                        return <Home color={color} size={iconSize} strokeWidth={focused ? 2.5 : 2} />;
                    } else if (route.name === 'CameraTab') {
                        return <Camera color={color} size={iconSize} strokeWidth={focused ? 2.5 : 2} />;
                    } else if (route.name === 'FriendsTab') {
                        return <Users color={color} size={iconSize} strokeWidth={focused ? 2.5 : 2} />;
                    }
                    return <Home color={color} size={iconSize} strokeWidth={focused ? 2.5 : 2} />; // fallback
                },
                tabBarLabelStyle: {
                    fontWeight: 'bold',
                    fontSize: 12,
                }
            })}
        >
            <Tab.Screen
                name="HomeTab"
                component={HomeScreen}
                options={{ tabBarLabel: 'Home' }}
            />
            <Tab.Screen
                name="CameraTab"
                component={CameraScreen}
                options={{ tabBarLabel: 'Scan' }}
            />
            <Tab.Screen
                name="FriendsTab"
                component={FriendsScreen}
                options={{ tabBarLabel: 'Friends' }}
            />
        </Tab.Navigator>
    );
};
