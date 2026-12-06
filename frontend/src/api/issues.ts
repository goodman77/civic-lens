import { get, post, put, patch, del, getBlob } from "./client";
import {
  type IssueActivityResponse,
  type IssuesResponse,
  type IssueResponse,
  type NewIssue,
  type StaffComment,
} from "../types/models";

// Optional list settings, all handled by the server. With none, every issue comes back (newest first).
export type IssueListParams = {
    page?: number
    limit?: number
    status?: string
    category?: string
    q?: string
    sort?: "newest" | "votes"
    /** Only the signed-in user's issues */
    mine?: boolean
}

export const getIssues = async (params: IssueListParams = {}): Promise<IssuesResponse> => {
    const query = new URLSearchParams()
    for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== "" && value !== false) query.set(key, String(value))
    }
    const queryString = query.toString()
    return get<IssuesResponse>(queryString ? `/issues?${queryString}` : "/issues");
}

export const getIssue = async (id: string): Promise<IssueResponse> => {
    return get<IssueResponse>(`/issues/${id}`);
}

export const createIssue = async (issue: NewIssue): Promise<IssueResponse> => {
    return post<IssueResponse>("/issues", issue);
}

export const updateIssue = async (id: string, issue: NewIssue): Promise<IssueResponse> => {
    return put<IssueResponse>(`/issues/${id}`, issue);
}

// Vote for someone else's issue. Voting again changes nothing. The server refuses votes on your own issue.
export const voteIssue = async (id: string): Promise<IssueResponse> => {
    return post<IssueResponse>(`/issues/${id}/vote`, {});
}

export const unvoteIssue = async (id: string): Promise<IssueResponse> => {
    return del<IssueResponse>(`/issues/${id}/vote`);
}

// Staff only. Anyone else gets a 403 from the server.
export const updateIssueStatus = async (id: string, status: string): Promise<IssueResponse> => {
    return patch<IssueResponse>(`/issues/${id}/status`, { status });
}

export const deleteIssue = async (id: string): Promise<void> => {
    return del<void>(`/issues/${id}`);
}

// Status history and staff notes, oldest first. Any signed-in user who can see the report can read them.
export const getIssueActivity = async (id: number | string): Promise<IssueActivityResponse> => {
    return get<IssueActivityResponse>(`/issues/${id}/activity`);
}

// Staff only. Adds a note of 1 to 500 characters.
export const addStaffComment = async (id: number | string, body: string): Promise<StaffComment> => {
    const data = await post<{ message: string; comment: StaffComment }>(`/issues/${id}/comments`, { body });
    return data.comment;
}

// The photo file itself (only exists when the report has one)
export const getIssuePhoto = (id: number | string): Promise<Blob> => {
    return getBlob(`/issues/${id}/photo`);
}
