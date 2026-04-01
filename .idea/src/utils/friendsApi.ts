import { API_BASE } from '../constants/api';
import { ApiResponse } from '../types/api.types';

const handleResponse = async <T>(response: Response): Promise<ApiResponse<T>> => {
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw {
            message: json.message || "Request failed",
            code: json.errorCode || "API_ERROR",
            status: response.status
        };
    }
    return json;
};

// Types
export interface FriendRequest {
    id: number;
    follower?: string;
    followee?: string;
    status: string;
}

/**
 * GET FRIENDS LIST
 * @returns { success: boolean, data: string[] } - Array of friend user_ids
 */
export const getFriends = async (token: string): Promise<ApiResponse<string[]>> => {
    const response = await fetch(`${API_BASE}/friends`, {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${token}` },
    });
    return handleResponse<string[]>(response);
};

/**
 * GET PENDING REQUESTS SENT
 * Note: Check backend logic exactly.
 */
export const getPendingRequestsSent = async (token: string): Promise<ApiResponse<FriendRequest[]>> => {
    const response = await fetch(`${API_BASE}/friends/pending-request-sent`, {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${token}` },
    });
    return handleResponse<FriendRequest[]>(response);
};

/**
 * GET PENDING REQUESTS RECEIVED
 * Note: Check backend logic exactly.
 */
export const getPendingRequestsReceived = async (token: string): Promise<ApiResponse<FriendRequest[]>> => {
    const response = await fetch(`${API_BASE}/friends/pending-request-recived`, {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${token}` },
    });
    return handleResponse<FriendRequest[]>(response);
};

/**
 * SEND FRIEND REQUEST
 * @param friendId - user_id of the person to follow/friend
 */
export const sendFriendRequest = async (token: string, followeeId: string): Promise<ApiResponse<{ status: string }>> => {
    console.log("token", token)
    console.log("followeeId", followeeId)
    const response = await fetch(`${API_BASE}/friends/${followeeId}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
    });
    return handleResponse<{ status: string }>(response);
};

/**
 * ACCEPT OR REJECT REQUEST
 * @param id - the follower id from the request
 * @param action - 'accept' | 'reject'
 */
export const respondToRequest = async (token: string, follower_id: string | number, type: 'accept' | 'reject'): Promise<ApiResponse<boolean>> => {
    const response = await fetch(`${API_BASE}/friends/pending-request-recived/respond`, {
        method: 'PATCH',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ follower_id, type })
    });
    return handleResponse<boolean>(response);
};

/**
 * CANCEL FRIEND REQUEST
 * @param friend_id - the user_id that was requested
 */
export const cancelFriendRequest = async (token: string, friend_id: string): Promise<ApiResponse<null>> => {
    const response = await fetch(`${API_BASE}/friends/pending-request-sent/cancel`, {
        method: 'PATCH',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ friend_id })
    });
    return handleResponse<null>(response);
};

/**
 * UNFRIEND
 * @param friend_id - user_id to remove
 */
export const unfriend = async (token: string, friend_id: string): Promise<ApiResponse<null>> => {
    const response = await fetch(`${API_BASE}/friends/un-friend`, {
        method: 'PATCH',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ friend_id })
    });
    return handleResponse<null>(response);
};