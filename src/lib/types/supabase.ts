export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      companies: {
        Row: {
          id: string
          name: string
          tier: 'high' | 'medium' | 'low'
          logo_url: string | null
          created_at: string
          updated_at: string
          last_hunted: string | null
        }
        Insert: {
          id?: string
          name: string
          tier?: 'high' | 'medium' | 'low'
          logo_url?: string | null
          created_at?: string
          updated_at?: string
          last_hunted?: string | null
        }
        Update: {
          id?: string
          name?: string
          tier?: 'high' | 'medium' | 'low'
          logo_url?: string | null
          created_at?: string
          updated_at?: string
          last_hunted?: string | null
        }
      }
      challenges: {
        Row: {
          id: string
          company_id: string
          company_name: string
          challenge_name: string
          link: string
          deadline: string
          status: 'open' | 'closed'
          created_at: string
          updated_at: string
          last_checked: string
        }
        Insert: {
          id?: string
          company_id: string
          company_name: string
          challenge_name: string
          link: string
          deadline: string
          status?: 'open' | 'closed'
          created_at?: string
          updated_at?: string
          last_checked?: string
        }
        Update: {
          id?: string
          company_id?: string
          company_name?: string
          challenge_name?: string
          link?: string
          deadline?: string
          status?: 'open' | 'closed'
          created_at?: string
          updated_at?: string
          last_checked?: string
        }
      }
      scrape_targets: {
        Row: {
          id: string
          company_id: string
          url: string
          is_active: boolean
          created_at: string
        }
        Insert: {
          id?: string
          company_id: string
          url: string
          is_active?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          company_id?: string
          url?: string
          is_active?: boolean
          created_at?: string
        }
      }
    }
  }
}
