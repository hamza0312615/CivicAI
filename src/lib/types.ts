export type Urgency = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
export type Department = 'Roads' | 'Water' | 'Electricity' | 'Sanitation' | 'Traffic' | 'Safety' | 'Noise' | 'Emergency' | 'Other';
export type Status = 'new' | 'in_progress' | 'resolved' | 'escalated';

export interface Complaint {
  id: string;
  ticket_id: string;
  original_text: string;
  cleaned_text: string | null;
  urgency: Urgency | null;
  department: Department | null;
  status: Status;
  summary: string | null;
  tags: string[] | null;
  action_suggestion: string | null;
  location: string;
  report_count: number;
  merged_ids: string[];
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
}

export interface ActivityLog {
  id: string;
  complaint_id: string;
  action: string;
  note: string | null;
  admin_id: string | null;
  created_at: string;
}

export interface Database {
  public: {
    Tables: {
      complaints: {
        Row: Complaint;
        Insert: Omit<Complaint, 'id' | 'created_at' | 'updated_at' | 'report_count' | 'merged_ids'> & {
            id?: string;
            created_at?: string;
            updated_at?: string;
            report_count?: number;
            merged_ids?: string[];
        };
        Update: Partial<Complaint>;
      };
      activity_log: {
        Row: ActivityLog;
        Insert: Omit<ActivityLog, 'id' | 'created_at'> & {
            id?: string;
            created_at?: string;
        };
        Update: Partial<ActivityLog>;
      };
    };
  };
}
