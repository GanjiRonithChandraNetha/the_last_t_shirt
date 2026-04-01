export interface ApiResponse<T> {
    success: boolean;
    data?: T;
    message?: string;
    errorCode?: string;
}

export interface UserProfile {
    user_id: string;
    name: string;
    email: string;
    section_id: number;
    profile_pic?: string;
    know_me?: string;
    mobile_no?: string;
    visibility?: 'anonymous' | 'non_anonymous' | 'friends_only'; // Add this
    mode: 'anonymous' | 'non_anonymous' | 'friends_only';
}

export interface College {
    college_id: number;
    college_name: string;
}

export interface Branch {
    branch_id: number;
    branch_name: string;
}

export interface Section {
    section_id: number;
    section_name: string;
}

export interface CollegeStats {
    // Enrollment numbers
    college_enrolled: string;   // Postgres COUNT returns strings in JS
    branch_enrolled: string;
    section_enrolled: string;

    // Capacity numbers
    college_capacity: string;   // Postgres SUM returns strings in JS
    branch_capacity: string;
    section_capacity: number;   // strength is likely an integer in your DB
}

export interface SignatureData {
    quote: string;
    message?: string;
    type: 'anonymous' | 'non_anonymous';
    sticker: any; // Image/File object for FormData
}

export interface SignatureItem {
    sign_id: number;
    author_id?: string;
    type: 'anonymous' | 'non_anonymous';
    sticker: string;
    message?: string;
    quote: string;
    viewed: boolean;
    name?: string;
    mobile_no?: string;
    email?: string;
    profile_pic?: string;
    visibility?: string;
}