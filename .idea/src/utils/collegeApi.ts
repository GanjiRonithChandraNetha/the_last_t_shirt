import { API } from '../constants/api';
import { ApiResponse, College, Branch, Section, CollegeStats } from '../types/api.types';

const handleResponse = async <T>(response: Response): Promise<ApiResponse<T>> => {
    const json = await response.json();
    if (!response.ok) {
        throw { 
            message: json.message || "Request failed", 
            code: json.errorCode || "COLLEGE_API_ERROR",
            status: response.status 
        };
    }
    return json;
};

/**
 * GET ALL COLLEGES
 * @returns { success: boolean, data: College[] } 
 * College: { college_id: number, college_name: string }
 */
export const getColleges = async (): Promise<ApiResponse<College[]>> => {
    const response = await fetch(API.colleges, { method: 'GET' });
    return handleResponse<College[]>(response);
};

/**
 * GET BRANCHES
 * @param collegeId - ID from College object
 * @returns { success: boolean, data: Branch[] }
 * Branch: { branch_id: number, branch_name: string }
 */
export const getBranches = async (collegeId: number): Promise<ApiResponse<Branch[]>> => {
    const response = await fetch(`${API.branches}/${collegeId}`, { method: 'GET' });
    return handleResponse<Branch[]>(response);
};

/**
 * GET SECTIONS
 * @param branchId - ID from Branch object
 * @returns { success: boolean, data: Section[] }
 * Section: { section_id: number, section_name: string }
 */
export const getSections = async (branchId: number): Promise<ApiResponse<Section[]>> => {
    const response = await fetch(`${API.sections}/${branchId}`, { method: 'GET' });
    return handleResponse<Section[]>(response);
};

/**
 * GET ENGAGEMENT STATS
 * @returns { success: boolean, data: CollegeStats }
 * CollegeStats: { college_enrolled, college_capacity, branch_enrolled, branch_capacity, ... }
 */
export const getCollegeStats = async (token: string): Promise<ApiResponse<CollegeStats>> => {
    const response = await fetch(API.engagement, {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${token}` },
    });
    return handleResponse<CollegeStats>(response);
};