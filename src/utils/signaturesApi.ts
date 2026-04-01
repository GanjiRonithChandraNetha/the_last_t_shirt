import { API } from '../constants/api';
import { ApiResponse, SignatureItem } from '../types/api.types';

const handleResponse = async <T>(response: Response): Promise<ApiResponse<T>> => {
    let json;
    try {
        json = await response.json();
    } catch {
        json = {};
    }

    if (!response.ok) {
        throw {
            message: json.message || "Something went wrong with signatures",
            code: json.errorCode || "API_ERROR",
            status: response.status
        };
    }
    return json;
};

/**
 * SEND A NEW SIGNATURE
 * @param token - Bearer JWT
 * @param receiverId - ID of the user receiving the signature
 * @param data - { quote, message, type, sticker } where sticker is a file object
 */
export const sendSignature = async (token: string, receiverId: string, data: any): Promise<ApiResponse<any>> => {
    console.log("receiverId", receiverId);
    const formData = new FormData();
    formData.append('receiver_id', receiverId);
    formData.append('quote', data.quote);
    if (data.message) formData.append('message', data.message);
    formData.append('type', data.type);

    if (data.sticker) {
        formData.append('sticker', {
            uri: data.sticker.uri,
            name: data.sticker.fileName || 'sticker.jpg',
            type: data.sticker.mimeType || 'image/jpeg',
        } as any);
    }

    const response = await fetch(API.signature, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${token}`
            // Do NOT set Content-Type to multipart/form-data manually with fetch in React Native!
            // Let the browser/runtime set the correct boundary token automatically.
        },
        body: formData,
    });

    return handleResponse<any>(response);
};

/**
 * GET ALL SIGNATURES
 * @param token - Bearer JWT
 */
export const getAllSignatures = async (token: string): Promise<ApiResponse<SignatureItem[]>> => {
    const response = await fetch(API.signatures, {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${token}` },
    });
    return handleResponse<SignatureItem[]>(response);
};

/**
 * DELETE ANONYMOUS SIGNATURE
 * @param token - Bearer JWT
 * @param signId - The signature ID
 */
export const deleteAnonymousSignature = async (token: string, signId: string | number): Promise<ApiResponse<null>> => {
    const response = await fetch(`${API.signature}/${signId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
    });
    return handleResponse<null>(response);
};

/**
 * MARK SIGNATURE AS VIEWED
 * @param token - Bearer JWT
 * @param signIdArr - Array of signature IDs that were viewed
 */
export const markSignatureViewed = async (token: string, signIdArr: number[]): Promise<ApiResponse<any>> => {
    const response = await fetch(API.signature, {
        method: 'PATCH',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ sign_idArr: signIdArr })
    });
    return handleResponse<any>(response);
};
