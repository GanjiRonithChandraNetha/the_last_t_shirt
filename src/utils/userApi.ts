import { API } from '../constants/api';
import { ApiResponse, UserProfile } from '../types/api.types';

const handleResponse = async <T>(response: Response): Promise<ApiResponse<T>> => {
    const json = await response.json();
    if (!response.ok) {
        throw {
            message: json.message || "Something went wrong",
            code: json.errorCode || "API_ERROR",
            status: response.status
        };
    }
    return json;
};

/**
 * USER REGISTRATION
 * @param data - { payment_id: string, details: { name, section_id, mobile_no, email, size, password } }
 * @returns { success: boolean, data: UserProfile }
 */
export const registerUser = async (data: any): Promise<ApiResponse<UserProfile>> => {
    const response = await fetch(API.register, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    return handleResponse<UserProfile>(response);
};

/**
 * USER LOGIN
 * @param credentials - { details: { email, password } }
 * @returns { success: boolean, data: { token: string } }
 */
export const loginUser = async (credentials: any): Promise<ApiResponse<{ token: string }>> => {
    const response = await fetch(API.login, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials),
    });
    return handleResponse<{ token: string }>(response);
};

/**
 * UPLOAD PROFILE PICTURE
 * @param token - Bearer JWT
 * @param file - { uri: string, name: string, type: string }
 * @returns { success: boolean, data: { fileURL: string } }
 */
export const uploadProfilePic = async (token: string, file: any): Promise<ApiResponse<{ fileURL: { profile_pic: string } }>> => {
    const formData = new FormData();
    formData.append('profile_pic', {
        uri: file.uri,
        name: file.name || 'profile.jpg',
        type: file.type || 'image/jpeg',
    } as any);

    const response = await fetch(API.profilePic, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData,
    });
    return handleResponse<{ fileURL: { profile_pic: string } }>(response);
};

/**
 * FORGOT PASSWORD
 * @param email - User email address
 * @returns { success: boolean, message: string }
 */
export const forgotPassword = async (email: string): Promise<ApiResponse<null>> => {
    const response = await fetch(API.forgotPassword, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
    });
    return handleResponse<null>(response);
};

/**
 * SET VISIBILITY MODE
 * @param mode - 'anonymous' | 'non_anonymous' | 'friends_only'
 * @returns { success: boolean, mode: string }
 */
export const setVisibilityMode = async (token: string, mode: UserProfile['mode']): Promise<ApiResponse<{ mode: string }>> => {
    const response = await fetch(`${API.visibility}/${mode}`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${token}` },
    });
    return handleResponse<{ mode: string }>(response);
};

// Add this to your userAPI.ts
export const getProfile = async (token: string, userId: string | 'self'): Promise<ApiResponse<UserProfile>> => {
    const response = await fetch(`${API.userBase}/${userId}`, {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${token}` },
    });
    return handleResponse<UserProfile>(response);
};

/**
 * SET KNOW ME (BIO)
 * @param token - Bearer JWT
 * @param knowMe - string (Bio content)
 * @returns { success: boolean, data: { know_me: string } }
 */
export const updateKnowMe = async (token: string, knowMe: string): Promise<ApiResponse<{ know_me: string }>> => {
    const response = await fetch(API.knowMe, { // Ensure API.knowMe points to your PATCH /user/know-me
        method: 'PATCH',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ know_me: knowMe }),
    });
    return handleResponse<{ know_me: string }>(response);
};

/**
 * GET ALL USERS
 * @param token - Bearer JWT
 * @returns { success: boolean, data: any[] }
 */
export const getAllUsers = async (token: string): Promise<ApiResponse<any[]>> => {
    const response = await fetch(API.allUsers, {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${token}` },
    });
    return handleResponse<any[]>(response);
};