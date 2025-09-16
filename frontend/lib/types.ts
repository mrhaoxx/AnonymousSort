export interface SortOption {
  id: number;
  text: string;
}

export interface ClientSubmission {
  name: string;
  ip: string;
  user_agent: string;
  timestamp: string;
}

export interface SortResult {
  options: SortOption[];
  submissions: ClientSubmission[];
  counts: Record<string, number>;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message: string;
}

export interface StartResponse {
  success: boolean;
  data: SortOption[];
  message: string;
}

export interface CurrentResponse {
  success: boolean;
  data: {
    options: SortOption[];
    submission_count: number;
    counts: Record<string, number>;
  };
  message: string;
}

export interface SubmitRequest {
  name: string;
  sorted_options: SortOption[];
}

export interface SubmitResponse {
  success: boolean;
  message: string;
}
