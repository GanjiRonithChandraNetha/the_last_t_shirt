export const API_BASE = process.env.EXPO_PUBLIC_API_URL;
console.log(API_BASE);
export const API = {
    // Auth
    login: `${API_BASE}/auth/login`,
    register: `${API_BASE}/auth/register`,
    forgotPassword: `${API_BASE}/auth/forgot-password`,
    resetPassword: `${API_BASE}/auth/reset-password`,

    // User Profile & Social
    userBase: `${API_BASE}/user`,
    profilePic: `${API_BASE}/user/profile-pic`,
    knowMe: `${API_BASE}/user/know-me`,
    visibility: `${API_BASE}/user/mode`, // append /:mode
    allUsers: `${API_BASE}/users`,

    // College Data
    colleges: `${API_BASE}/college/colleges`,
    branches: `${API_BASE}/college/branches`, // append /:college_id
    sections: `${API_BASE}/college/sections`, // append /:branch_id
    engagement: `${API_BASE}/college/engagement`,

    // Signatures
    signature: `${API_BASE}/signature`,
    signatures: `${API_BASE}/signatures`
};