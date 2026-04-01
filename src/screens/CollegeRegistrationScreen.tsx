import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { NeoButton } from '../components/NeoButton';
import { NeoTextInput } from '../components/NeoTextInput';
import { NeoCard } from '../components/NeoCard';
import { Colors } from '../constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';
import { API } from '../constants/api';

type Props = {
    navigation: NativeStackNavigationProp<RootStackParamList, 'CollegeRegistration'>;
};

interface College {
    college_id: string;
    college_name: string;
}

type Mode = "idle" | "existing" | "new";

export const CollegeRegistrationScreen: React.FC<Props> = ({ navigation }) => {

    const [collegeName, setCollegeName] = useState("");
    const [mode, setMode] = useState<Mode>("idle");

    const [colleges, setColleges] = useState<College[]>([]);
    const [filtered, setFiltered] = useState<College[]>([]);
    const [selectedCollege, setSelectedCollege] = useState<College | null>(null);
    const [showDropdown, setShowDropdown] = useState(false);

    useEffect(() => {
        const load = async () => {
            try {
                const res = await fetch(API.colleges);
                const result = await res.json();
                if (result.success) {
                    setColleges(result.data);
                }
            } catch (e) {
                console.error(e);
            }
        };
        load();
    }, []);

    const handleSearch = (text: string) => {

        setCollegeName(text);

        if (!text.trim()) {
            setMode("idle");
            setFiltered([]);
            return;
        }

        const results = colleges.filter(c =>
            c.college_name.toLowerCase().includes(text.toLowerCase())
        );

        setFiltered(results);
        setShowDropdown(true);

        const exact = results.find(
            c => c.college_name.toLowerCase() === text.toLowerCase()
        );

        if (exact) {
            setMode("existing");
            setSelectedCollege(exact);
        } else {
            setMode("new");
            setSelectedCollege(null);
        }
    };

    const selectCollege = (college: College) => {
        setCollegeName(college.college_name);
        setSelectedCollege(college);
        setMode("existing");
        setShowDropdown(false);
    };

    const handleLogin = () => {
        navigation.navigate("CollegeLogin");
    };

    const handleRegister = () => {
        console.log("Register college:", collegeName);
    };

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

                <NeoCard color={Colors.white}>

                    <Text style={styles.title}>College Setup</Text>

                    <View style={{ zIndex: 10 }}>
                        <NeoTextInput
                            placeholder="Search your college"
                            value={collegeName}
                            onChangeText={handleSearch}
                        />

                        {showDropdown && filtered.length > 0 && (
                            <View style={styles.dropdown}>

                                {filtered.slice(0, 5).map(college => (
                                    <TouchableOpacity
                                        key={college.college_id}
                                        style={styles.dropdownItem}
                                        onPress={() => selectCollege(college)}
                                    >
                                        <Text>{college.college_name}</Text>
                                    </TouchableOpacity>
                                ))}

                            </View>
                        )}
                    </View>

                    {/* EXISTING COLLEGE */}
                    {mode === "existing" && selectedCollege && (

                        <View style={styles.section}>

                            <Text style={styles.info}>
                                This college already exists.
                            </Text>

                            <NeoButton
                                title="Login to College"
                                onPress={handleLogin}
                                color={Colors.primary}
                            />

                        </View>

                    )}

                    {/* NEW COLLEGE */}
                    {mode === "new" && (

                        <View style={styles.section}>

                            <Text style={styles.info}>
                                No college found. Register new one.
                            </Text>

                            <NeoTextInput
                                placeholder="College Address"
                                multiline
                                numberOfLines={3}
                            />

                            <NeoTextInput
                                placeholder="Representative Email"
                                keyboardType="email-address"
                            />

                            <NeoButton
                                title="Register College"
                                onPress={handleRegister}
                                color={Colors.secondary}
                            />

                        </View>

                    )}

                </NeoCard>

            </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({

    container: {
        flex: 1,
        backgroundColor: Colors.background
    },

    scroll: {
        padding: 20
    },

    title: {
        fontSize: 24,
        fontWeight: "900",
        marginBottom: 20
    },

    section: {
        marginTop: 20
    },

    info: {
        marginBottom: 15,
        color: "#666"
    },

    dropdown: {
        borderWidth: 1,
        borderColor: "#ddd",
        borderRadius: 8,
        marginTop: -10,
        backgroundColor: "#fff"
    },

    dropdownItem: {
        padding: 12,
        borderBottomWidth: 1,
        borderBottomColor: "#eee"
    }

});