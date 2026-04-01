import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, ActivityIndicator, TouchableOpacity } from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/RootNavigator';
import { NeoButton } from '../components/NeoButton';
import { NeoTextInput } from '../components/NeoTextInput';
import { NeoCard } from '../components/NeoCard';
import { Colors } from '../constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';
import { registerUser } from '../utils/userApi';
import { getColleges, getBranches, getSections } from '../utils/collegeApi';
import { College, Branch, Section } from '../types/api.types';
import { Picker } from '@react-native-picker/picker';
import { z } from 'zod'; // Import Zod

// 1. Zod Validation Schema (Based on your input)
const userValidator = z.object({
    name: z.string().min(6, "Name must be at least 6 characters").max(20, "Name cannot be more than 20 characters"),
    section_id: z.string().min(1, "Invalid section selection"),
    mobile_no: z.string().regex(/^[6-9]\d{9}$/, "Invalid mobile number (should be 10 digits)"),
    email: z.string().email("Invalid email format"),
    size: z.enum(['XL', 'L', 'M', 'S']),
    password: z.string()
        .min(7, 'Password should be at least 7 characters')
        .max(20, 'Password cannot cross 20 characters')
        .regex(/^[A-Za-z\d@#]+$/, "Only letters, numbers, @ and # allowed")
        .regex(/[a-z]/, "At least one lowercase character required")
        .regex(/[A-Z]/, "At least one uppercase character required")
        .regex(/[\d]/, 'At least one numeric character required')
        .regex(/[@#]/, 'At least one @ or # required')
});

type Props = {
    navigation: NativeStackNavigationProp<RootStackParamList, 'UserRegistration'>;
};

export const UserRegistrationScreen: React.FC<Props> = ({ navigation }) => {
    // Basic Info State
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [mobile, setMobile] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [tshirtSize, setTshirtSize] = useState<any>("M");

    // College Hierarchy State
    const [colleges, setColleges] = useState<College[]>([]);
    const [branches, setBranches] = useState<Branch[]>([]);
    const [sections, setSections] = useState<Section[]>([]);

    const [selectedCollege, setSelectedCollege] = useState<number | null>(null);
    const [selectedBranch, setSelectedBranch] = useState<number | null>(null);
    const [selectedSection, setSelectedSection] = useState<number | null>(null);

    const [loading, setLoading] = useState(false);

    // Initial Load: Get Colleges
    useEffect(() => {
        const fetchColleges = async () => {
            try {
                const res = await getColleges();
                if (res.success && res.data) setColleges(res.data);
            } catch (err) {
                Alert.alert("Error", "Could not load colleges");
            }
        };
        fetchColleges();
    }, []);

    // College changes -> Fetch Branches
    useEffect(() => {
        if (selectedCollege) {
            const fetchBranches = async () => {
                const res = await getBranches(selectedCollege);
                if (res.success && res.data) setBranches(res.data);
                setSelectedBranch(null);
                setSections([]);
            };
            fetchBranches();
        }
    }, [selectedCollege]);

    // Branch changes -> Fetch Sections
    useEffect(() => {
        if (selectedBranch) {
            const fetchSections = async () => {
                const res = await getSections(selectedBranch);
                if (res.success && res.data) setSections(res.data);
                setSelectedSection(null);
            };
            fetchSections();
        }
    }, [selectedBranch]);

    const handleRegister = async () => {
        const registrationData = {
            name,
            section_id: selectedSection?.toString() || "",
            mobile_no: mobile,
            email,
            size: tshirtSize,
            password
        };

        // 2. Perform Zod Validation
        const validation = userValidator.safeParse(registrationData);

        if (!validation.success) {
            // Pick the first error to display to the user
            const firstError = validation.error.errors[0].message;
            Alert.alert("Validation Error", firstError);
            return;
        }

        setLoading(true);
        try {
            const payload = {
                payment_id: "DUMMY_PAYMENT_ID",
                details: validation.data // Use the cleaned data from Zod
            };

            const response = await registerUser(payload);
            if (response.success) {
                Alert.alert("Success", "Account created successfully!");
                // navigation.navigate("Login" as any);
            }
        } catch (error: any) {
            Alert.alert("Registration Failed", error.message || "An error occurred");
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.scroll}>
                <NeoCard color={Colors.white}>
                    <Text style={styles.title}>Create Account</Text>

                    <NeoTextInput placeholder="Full Name" value={name} onChangeText={setName} />
                    <NeoTextInput placeholder="Email" keyboardType="email-address" value={email} onChangeText={setEmail} />
                    <NeoTextInput placeholder="Mobile Number" keyboardType="phone-pad" value={mobile} onChangeText={setMobile} />
                    <NeoTextInput 
                        placeholder="Password" 
                        secureTextEntry={!showPassword} 
                        value={password} 
                        onChangeText={setPassword} 
                        rightIcon={
                            <TouchableOpacity 
                                style={styles.showButton}
                                onPress={() => setShowPassword(!showPassword)}
                                activeOpacity={0.8}
                            >
                                <Text style={styles.showButtonText}>
                                    {showPassword ? "HIDE" : "SHOW"}
                                </Text>
                            </TouchableOpacity>
                        }
                    />

                    <Text style={styles.label}>T-Shirt Size</Text>
                    <View style={styles.pickerContainer}>
                        <Picker selectedValue={tshirtSize} onValueChange={(v) => setTshirtSize(v)}>
                            {['S', 'M', 'L', 'XL'].map(s => <Picker.Item key={s} label={s} value={s} />)}
                        </Picker>
                    </View>

                    <Text style={styles.label}>Select College</Text>
                    <View style={styles.pickerContainer}>
                        <Picker 
                            selectedValue={selectedCollege} 
                            onValueChange={(itemValue) => setSelectedCollege(itemValue)}
                        >
                            <Picker.Item label="Select a College..." value={null} />
                            {colleges.map((c) => (
                                <Picker.Item key={c.college_id} label={c.college_name} value={c.college_id} />
                            ))}
                        </Picker>
                    </View>

                    {selectedCollege && (
                        <>
                            <Text style={styles.label}>Select Branch</Text>
                            <View style={styles.pickerContainer}>
                                <Picker 
                                    selectedValue={selectedBranch} 
                                    onValueChange={(v) => setSelectedBranch(v)}
                                >
                                    <Picker.Item label="Select a Branch..." value={null} />
                                    {branches.map((b) => (
                                        <Picker.Item key={b.branch_id} label={b.branch_name} value={b.branch_id} />
                                    ))}
                                </Picker>
                            </View>
                        </>
                    )}

                    {selectedBranch && (
                        <>
                            <Text style={styles.label}>Select Section</Text>
                            <View style={styles.pickerContainer}>
                                <Picker 
                                    selectedValue={selectedSection} 
                                    onValueChange={(v) => setSelectedSection(v)}
                                >
                                    <Picker.Item label="Select a Section..." value={null} />
                                    {sections.map((s) => (
                                        <Picker.Item key={s.section_id} label={s.section_name} value={s.section_id} />
                                    ))}
                                </Picker>
                            </View>
                        </>
                    )}

                    {loading ? (
                        <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 20 }} />
                    ) : (
                        <NeoButton title="Register" onPress={handleRegister} color={Colors.primary} />
                    )}
                </NeoCard>
            </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background },
    scroll: { padding: 20 },
    title: { fontSize: 24, fontWeight: '900', marginBottom: 20 },
    label: { marginTop: 15, fontWeight: 'bold', color: Colors.textPrimary },
    pickerContainer: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, marginTop: 5, backgroundColor: '#f9f9f9' },
    showButton: {
        backgroundColor: Colors.white,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 6,
        borderWidth: 2,
        borderColor: Colors.black,
        marginRight: 8,
        shadowColor: Colors.black,
        shadowOffset: { width: 2, height: 2 },
        shadowOpacity: 1,
        shadowRadius: 0,
        justifyContent: 'center',
        alignItems: 'center'
    },
    showButtonText: {
        fontSize: 10,
        fontWeight: '900',
        color: Colors.black,
        letterSpacing: 0.5
    }
});