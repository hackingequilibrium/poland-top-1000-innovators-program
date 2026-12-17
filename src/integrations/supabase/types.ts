export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      consent_submissions: {
        Row: {
          acknowledged: boolean
          created_at: string
          email: string
          full_name: string
          id: string
          organization: string
          photo_video_consent: string
          poster_consent: string
          workshop_photo_consent: string
        }
        ComputedFields: never
        Insert: {
          acknowledged?: boolean
          created_at?: string
          email: string
          full_name: string
          id?: string
          organization: string
          photo_video_consent: string
          poster_consent: string
          workshop_photo_consent: string
        }
        Update: {
          acknowledged?: boolean
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          organization?: string
          photo_video_consent?: string
          poster_consent?: string
          workshop_photo_consent?: string
        }
        Relationships: []
      }
      contact_messages: {
        Row: {
          created_at: string
          email: string
          id: string
          message: string
          name: string
          organization: string | null
          subject: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          organization?: string | null
          subject: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          organization?: string | null
          subject?: string
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      expert_recommendations: {
        Row: {
          created_at: string
          expert_email: string | null
          expert_full_name: string
          expert_linkedin: string | null
          expert_phone: string | null
          expert_sector: string
          id: string
          submitter_email: string
          submitter_name: string
          warm_intro: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expert_email?: string | null
          expert_full_name: string
          expert_linkedin?: string | null
          expert_phone?: string | null
          expert_sector: string
          id?: string
          submitter_email: string
          submitter_name: string
          warm_intro?: boolean
        }
        Update: {
          created_at?: string
          expert_email?: string | null
          expert_full_name?: string
          expert_linkedin?: string | null
          expert_phone?: string | null
          expert_sector?: string
          id?: string
          submitter_email?: string
          submitter_name?: string
          warm_intro?: boolean
        }
        Relationships: []
      }
      gala_seating_guests_2026: {
        Row: {
          badge_id: string | null
          created_at: string
          id: string
          name: string
          organization: string
          seat: number | null
          table_id: string | null
        }
        ComputedFields: never
        Insert: {
          badge_id?: string | null
          created_at?: string
          id?: string
          name: string
          organization?: string
          seat?: number | null
          table_id?: string | null
        }
        Update: {
          badge_id?: string | null
          created_at?: string
          id?: string
          name?: string
          organization?: string
          seat?: number | null
          table_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gala_seating_guests_2026_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: true
            referencedRelation: "summit_badges_2026"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gala_seating_guests_2026_table_id_fkey"
            columns: ["table_id"]
            isOneToOne: false
            referencedRelation: "gala_seating_tables_2026"
            referencedColumns: ["id"]
          },
        ]
      }
      gala_seating_tables_2026: {
        Row: {
          created_at: string
          id: string
          number: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          number: number
        }
        Update: {
          created_at?: string
          id?: string
          number?: number
        }
        Relationships: []
      }
      gala_shared_links_2026: {
        Row: {
          created_at: string
          id: string
          label: string
          token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          label: string
          token?: string
        }
        Update: {
          created_at?: string
          id?: string
          label?: string
          token?: string
        }
        Relationships: []
      }
      gala_shared_rsvps_2026: {
        Row: {
          attending: boolean
          email: string
          full_name: string
          id: string
          link_id: string
          submitted_at: string
        }
        ComputedFields: never
        Insert: {
          attending: boolean
          email: string
          full_name: string
          id?: string
          link_id: string
          submitted_at?: string
        }
        Update: {
          attending?: boolean
          email?: string
          full_name?: string
          id?: string
          link_id?: string
          submitted_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "gala_shared_rsvps_2026_link_id_fkey"
            columns: ["link_id"]
            isOneToOne: false
            referencedRelation: "gala_shared_links_2026"
            referencedColumns: ["id"]
          },
        ]
      }
      guest_rsvp_submissions: {
        Row: {
          attendance: string
          created_at: string
          email: string
          id: string
          interested_sectors: string[]
          linkedin: string | null
          name: string
          organization: string | null
          role: string | null
          surname: string
        }
        ComputedFields: never
        Insert: {
          attendance: string
          created_at?: string
          email: string
          id?: string
          interested_sectors: string[]
          linkedin?: string | null
          name: string
          organization?: string | null
          role?: string | null
          surname: string
        }
        Update: {
          attendance?: string
          created_at?: string
          email?: string
          id?: string
          interested_sectors?: string[]
          linkedin?: string | null
          name?: string
          organization?: string | null
          role?: string | null
          surname?: string
        }
        Relationships: []
      }
      hub_announcement_reads: {
        Row: {
          announcement_id: string
          person_id: string
          read_at: string
        }
        ComputedFields: never
        Insert: {
          announcement_id: string
          person_id: string
          read_at?: string
        }
        Update: {
          announcement_id?: string
          person_id?: string
          read_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hub_announcement_reads_announcement_id_fkey"
            columns: ["announcement_id"]
            isOneToOne: false
            referencedRelation: "hub_announcements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hub_announcement_reads_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "hub_people"
            referencedColumns: ["id"]
          },
        ]
      }
      hub_announcements: {
        Row: {
          archived_at: string | null
          category: string
          created_at: string
          created_by: string | null
          emailed_at: string | null
          event_id: string
          expires_at: string | null
          id: string
          is_draft: boolean
          link_label: string
          link_url: string
          message: string
          pinned_until: string | null
          priority: string
          publish_at: string
          pushed_at: string | null
          session_key: string
          speakers_emailed_at: string | null
          target_type: string
          target_value: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          category?: string
          created_at?: string
          created_by?: string | null
          emailed_at?: string | null
          event_id: string
          expires_at?: string | null
          id?: string
          is_draft?: boolean
          link_label?: string
          link_url?: string
          message: string
          pinned_until?: string | null
          priority?: string
          publish_at?: string
          pushed_at?: string | null
          session_key?: string
          speakers_emailed_at?: string | null
          target_type?: string
          target_value?: string
          title: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          category?: string
          created_at?: string
          created_by?: string | null
          emailed_at?: string | null
          event_id?: string
          expires_at?: string | null
          id?: string
          is_draft?: boolean
          link_label?: string
          link_url?: string
          message?: string
          pinned_until?: string | null
          priority?: string
          publish_at?: string
          pushed_at?: string | null
          session_key?: string
          speakers_emailed_at?: string | null
          target_type?: string
          target_value?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hub_announcements_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "hub_events"
            referencedColumns: ["id"]
          },
        ]
      }
      hub_assignments: {
        Row: {
          block_id: string
          created_at: string
          event_id: string
          group_id: string
          id: string
          person_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          block_id: string
          created_at?: string
          event_id: string
          group_id: string
          id?: string
          person_id: string
          updated_at?: string
        }
        Update: {
          block_id?: string
          created_at?: string
          event_id?: string
          group_id?: string
          id?: string
          person_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hub_assignments_block_id_fkey"
            columns: ["block_id"]
            isOneToOne: false
            referencedRelation: "hub_workshop_blocks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hub_assignments_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "hub_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hub_assignments_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "hub_workshop_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hub_assignments_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "hub_people"
            referencedColumns: ["id"]
          },
        ]
      }
      hub_audit_logs: {
        Row: {
          action: string
          actor_user_id: string | null
          created_at: string
          details: NonNullable<Json>
          entity_id: string | null
          entity_type: string
          event_id: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity_id?: string | null
          entity_type: string
          event_id?: string | null
          id?: string
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity_id?: string | null
          entity_type?: string
          event_id?: string | null
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hub_audit_logs_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "hub_events"
            referencedColumns: ["id"]
          },
        ]
      }
      hub_events: {
        Row: {
          created_at: string
          end_date: string
          id: string
          name: string
          slug: string
          start_date: string
          timezone: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          end_date: string
          id?: string
          name: string
          slug: string
          start_date: string
          timezone?: string
        }
        Update: {
          created_at?: string
          end_date?: string
          id?: string
          name?: string
          slug?: string
          start_date?: string
          timezone?: string
        }
        Relationships: []
      }
      hub_hidden_suggestions: {
        Row: {
          created_at: string
          event_id: string
          hidden_person_id: string
          id: string
          owner_person_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id: string
          hidden_person_id: string
          id?: string
          owner_person_id: string
        }
        Update: {
          created_at?: string
          event_id?: string
          hidden_person_id?: string
          id?: string
          owner_person_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hub_hidden_suggestions_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "hub_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hub_hidden_suggestions_hidden_person_id_fkey"
            columns: ["hidden_person_id"]
            isOneToOne: false
            referencedRelation: "hub_people"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hub_hidden_suggestions_owner_person_id_fkey"
            columns: ["owner_person_id"]
            isOneToOne: false
            referencedRelation: "hub_people"
            referencedColumns: ["id"]
          },
        ]
      }
      hub_invitations: {
        Row: {
          created_at: string
          email: string
          error_message: string | null
          id: string
          invited_by: string | null
          membership_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          error_message?: string | null
          id?: string
          invited_by?: string | null
          membership_id: string
          status: string
        }
        Update: {
          created_at?: string
          email?: string
          error_message?: string | null
          id?: string
          invited_by?: string | null
          membership_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "hub_invitations_membership_id_fkey"
            columns: ["membership_id"]
            isOneToOne: false
            referencedRelation: "hub_memberships"
            referencedColumns: ["id"]
          },
        ]
      }
      hub_join_requests: {
        Row: {
          created_at: string
          email: string
          event_id: string
          full_name: string
          id: string
          membership_id: string | null
          organization_title: string
          participation: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          event_id: string
          full_name: string
          id?: string
          membership_id?: string | null
          organization_title?: string
          participation: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          event_id?: string
          full_name?: string
          id?: string
          membership_id?: string | null
          organization_title?: string
          participation?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hub_join_requests_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "hub_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hub_join_requests_membership_id_fkey"
            columns: ["membership_id"]
            isOneToOne: false
            referencedRelation: "hub_memberships"
            referencedColumns: ["id"]
          },
        ]
      }
      hub_meet_requests: {
        Row: {
          created_at: string
          event_id: string
          from_person_id: string
          id: string
          match_emailed_at: string | null
          match_pushed_at: string | null
          note: string
          request_pushed_at: string | null
          responded_at: string | null
          status: string
          to_person_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id: string
          from_person_id: string
          id?: string
          match_emailed_at?: string | null
          match_pushed_at?: string | null
          note?: string
          request_pushed_at?: string | null
          responded_at?: string | null
          status?: string
          to_person_id: string
        }
        Update: {
          created_at?: string
          event_id?: string
          from_person_id?: string
          id?: string
          match_emailed_at?: string | null
          match_pushed_at?: string | null
          note?: string
          request_pushed_at?: string | null
          responded_at?: string | null
          status?: string
          to_person_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hub_meet_requests_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "hub_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hub_meet_requests_from_person_id_fkey"
            columns: ["from_person_id"]
            isOneToOne: false
            referencedRelation: "hub_people"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hub_meet_requests_to_person_id_fkey"
            columns: ["to_person_id"]
            isOneToOne: false
            referencedRelation: "hub_people"
            referencedColumns: ["id"]
          },
        ]
      }
      hub_memberships: {
        Row: {
          accept_meet: boolean
          access_days: number[]
          account_status: string
          activated_at: string | null
          created_at: string
          deletion_requested_at: string | null
          directory_opt_out: boolean
          directory_visible: boolean
          event_id: string
          id: string
          invitation_status: string
          invited_at: string | null
          person_id: string
          privacy_reviewed_at: string | null
          roles: string[]
          share_email: boolean
          share_phone: boolean
          terms_accepted_at: string | null
          updated_at: string
          workshop_group: string | null
        }
        ComputedFields: never
        Insert: {
          accept_meet?: boolean
          access_days?: number[]
          account_status?: string
          activated_at?: string | null
          created_at?: string
          deletion_requested_at?: string | null
          directory_opt_out?: boolean
          directory_visible?: boolean
          event_id: string
          id?: string
          invitation_status?: string
          invited_at?: string | null
          person_id: string
          privacy_reviewed_at?: string | null
          roles?: string[]
          share_email?: boolean
          share_phone?: boolean
          terms_accepted_at?: string | null
          updated_at?: string
          workshop_group?: string | null
        }
        Update: {
          accept_meet?: boolean
          access_days?: number[]
          account_status?: string
          activated_at?: string | null
          created_at?: string
          deletion_requested_at?: string | null
          directory_opt_out?: boolean
          directory_visible?: boolean
          event_id?: string
          id?: string
          invitation_status?: string
          invited_at?: string | null
          person_id?: string
          privacy_reviewed_at?: string | null
          roles?: string[]
          share_email?: boolean
          share_phone?: boolean
          terms_accepted_at?: string | null
          updated_at?: string
          workshop_group?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hub_memberships_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "hub_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hub_memberships_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "hub_people"
            referencedColumns: ["id"]
          },
        ]
      }
      hub_people: {
        Row: {
          affiliation: string
          bio: string
          city_country: string
          created_at: string
          email: string | null
          expertise_tags: string[]
          first_name: string
          id: string
          last_name: string
          linkedin_url: string
          objectives: string[]
          phone: string
          photo_url: string
          profile_edited_at: string | null
          public_speaker: boolean
          speaker_id: string | null
          title: string
          updated_at: string
          user_id: string | null
          verticals: string[]
          website: string
        }
        ComputedFields: never
        Insert: {
          affiliation?: string
          bio?: string
          city_country?: string
          created_at?: string
          email?: string | null
          expertise_tags?: string[]
          first_name?: string
          id?: string
          last_name?: string
          linkedin_url?: string
          objectives?: string[]
          phone?: string
          photo_url?: string
          profile_edited_at?: string | null
          public_speaker?: boolean
          speaker_id?: string | null
          title?: string
          updated_at?: string
          user_id?: string | null
          verticals?: string[]
          website?: string
        }
        Update: {
          affiliation?: string
          bio?: string
          city_country?: string
          created_at?: string
          email?: string | null
          expertise_tags?: string[]
          first_name?: string
          id?: string
          last_name?: string
          linkedin_url?: string
          objectives?: string[]
          phone?: string
          photo_url?: string
          profile_edited_at?: string | null
          public_speaker?: boolean
          speaker_id?: string | null
          title?: string
          updated_at?: string
          user_id?: string | null
          verticals?: string[]
          website?: string
        }
        Relationships: [
          {
            foreignKeyName: "hub_people_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      hub_push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          event_id: string
          id: string
          last_sent_at: string | null
          p256dh: string
          person_id: string
          updated_at: string
          user_agent: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          event_id: string
          id?: string
          last_sent_at?: string | null
          p256dh: string
          person_id: string
          updated_at?: string
          user_agent?: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          event_id?: string
          id?: string
          last_sent_at?: string | null
          p256dh?: string
          person_id?: string
          updated_at?: string
          user_agent?: string
        }
        Relationships: [
          {
            foreignKeyName: "hub_push_subscriptions_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "hub_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hub_push_subscriptions_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "hub_people"
            referencedColumns: ["id"]
          },
        ]
      }
      hub_saved_contacts: {
        Row: {
          contact_person_id: string
          created_at: string
          event_id: string
          id: string
          owner_person_id: string
        }
        ComputedFields: never
        Insert: {
          contact_person_id: string
          created_at?: string
          event_id: string
          id?: string
          owner_person_id: string
        }
        Update: {
          contact_person_id?: string
          created_at?: string
          event_id?: string
          id?: string
          owner_person_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hub_saved_contacts_contact_person_id_fkey"
            columns: ["contact_person_id"]
            isOneToOne: false
            referencedRelation: "hub_people"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hub_saved_contacts_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "hub_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hub_saved_contacts_owner_person_id_fkey"
            columns: ["owner_person_id"]
            isOneToOne: false
            referencedRelation: "hub_people"
            referencedColumns: ["id"]
          },
        ]
      }
      hub_startup_feedback: {
        Row: {
          created_at: string
          feedback: string
          id: string
          person_id: string
          startup_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          feedback: string
          id?: string
          person_id: string
          startup_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          feedback?: string
          id?: string
          person_id?: string
          startup_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hub_startup_feedback_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "hub_people"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hub_startup_feedback_startup_id_fkey"
            columns: ["startup_id"]
            isOneToOne: false
            referencedRelation: "hub_startups"
            referencedColumns: ["id"]
          },
        ]
      }
      hub_startups: {
        Row: {
          created_at: string
          event_id: string
          id: string
          name: string
          position: number
          presenters: string
          summary: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id: string
          id?: string
          name?: string
          position: number
          presenters?: string
          summary?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          event_id?: string
          id?: string
          name?: string
          position?: number
          presenters?: string
          summary?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hub_startups_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "hub_events"
            referencedColumns: ["id"]
          },
        ]
      }
      hub_workshop_blocks: {
        Row: {
          block_key: string
          created_at: string
          day_number: number
          event_id: string
          id: string
          time_label: string
          title: string
        }
        ComputedFields: never
        Insert: {
          block_key: string
          created_at?: string
          day_number: number
          event_id: string
          id?: string
          time_label: string
          title: string
        }
        Update: {
          block_key?: string
          created_at?: string
          day_number?: number
          event_id?: string
          id?: string
          time_label?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "hub_workshop_blocks_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "hub_events"
            referencedColumns: ["id"]
          },
        ]
      }
      hub_workshop_groups: {
        Row: {
          block_id: string
          capacity: number | null
          created_at: string
          facilitator: string
          group_key: string
          id: string
          resources_url: string
          room: string
          title: string
        }
        ComputedFields: never
        Insert: {
          block_id: string
          capacity?: number | null
          created_at?: string
          facilitator?: string
          group_key: string
          id?: string
          resources_url?: string
          room?: string
          title: string
        }
        Update: {
          block_id?: string
          capacity?: number | null
          created_at?: string
          facilitator?: string
          group_key?: string
          id?: string
          resources_url?: string
          room?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "hub_workshop_groups_block_id_fkey"
            columns: ["block_id"]
            isOneToOne: false
            referencedRelation: "hub_workshop_blocks"
            referencedColumns: ["id"]
          },
        ]
      }
      ip_workshop_signups: {
        Row: {
          created_at: string
          email: string
          id: string
          mobile: string | null
          name: string
          organization: string
          surname: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          mobile?: string | null
          name: string
          organization: string
          surname: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          mobile?: string | null
          name?: string
          organization?: string
          surname?: string
        }
        Relationships: []
      }
      partner_inquiries: {
        Row: {
          area_of_interest: string
          collaboration_type: string | null
          created_at: string
          details: string | null
          email: string
          id: string
          linkedin: string | null
          name: string
          org_type: string
          organization: string
          role: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          area_of_interest: string
          collaboration_type?: string | null
          created_at?: string
          details?: string | null
          email: string
          id?: string
          linkedin?: string | null
          name: string
          org_type: string
          organization: string
          role?: string | null
          website?: string | null
        }
        Update: {
          area_of_interest?: string
          collaboration_type?: string | null
          created_at?: string
          details?: string | null
          email?: string
          id?: string
          linkedin?: string | null
          name?: string
          org_type?: string
          organization?: string
          role?: string | null
          website?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string | null
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          full_name?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      rsvp_submissions: {
        Row: {
          attendance: string
          created_at: string
          email: string
          id: string
          interested_sectors: string[]
          name: string
        }
        ComputedFields: never
        Insert: {
          attendance: string
          created_at?: string
          email: string
          id?: string
          interested_sectors: string[]
          name: string
        }
        Update: {
          attendance?: string
          created_at?: string
          email?: string
          id?: string
          interested_sectors?: string[]
          name?: string
        }
        Relationships: []
      }
      session_submissions: {
        Row: {
          berkeley: boolean
          created_at: string
          email: string
          id: string
          linkedin: string
          name: string
          stanford: boolean
          track: string
          triplering: boolean | null
          workshop: string
        }
        ComputedFields: never
        Insert: {
          berkeley?: boolean
          created_at?: string
          email: string
          id?: string
          linkedin: string
          name: string
          stanford?: boolean
          track: string
          triplering?: boolean | null
          workshop: string
        }
        Update: {
          berkeley?: boolean
          created_at?: string
          email?: string
          id?: string
          linkedin?: string
          name?: string
          stanford?: boolean
          track?: string
          triplering?: boolean | null
          workshop?: string
        }
        Relationships: []
      }
      speaker_card_downloads: {
        Row: {
          created_at: string
          from_speaker_list: boolean
          headline: string
          id: string
          name: string
          organization: string
          page: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          from_speaker_list?: boolean
          headline?: string
          id?: string
          name: string
          organization?: string
          page: string
        }
        Update: {
          created_at?: string
          from_speaker_list?: boolean
          headline?: string
          id?: string
          name?: string
          organization?: string
          page?: string
        }
        Relationships: []
      }
      speaker_email_tracking_2026: {
        Row: {
          email_sent: boolean
          gala_invitation: boolean
          moderator: boolean
          speaker_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          email_sent?: boolean
          gala_invitation?: boolean
          moderator?: boolean
          speaker_name: string
          updated_at?: string
        }
        Update: {
          email_sent?: boolean
          gala_invitation?: boolean
          moderator?: boolean
          speaker_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      speaker_gala_rsvps_2026: {
        Row: {
          attending: boolean | null
          created_at: string
          dietary_requirements: string
          invitation_token: string
          responded_at: string | null
          speaker_name: string
        }
        ComputedFields: never
        Insert: {
          attending?: boolean | null
          created_at?: string
          dietary_requirements?: string
          invitation_token?: string
          responded_at?: string | null
          speaker_name: string
        }
        Update: {
          attending?: boolean | null
          created_at?: string
          dietary_requirements?: string
          invitation_token?: string
          responded_at?: string | null
          speaker_name?: string
        }
        Relationships: []
      }
      speaker_suggestions: {
        Row: {
          created_at: string
          focus_area: string
          id: string
          speaker_email: string | null
          speaker_linkedin: string | null
          speaker_name: string
          speaker_organization: string | null
          speaker_title: string | null
          submitter_email: string
          submitter_name: string
          why_speaker: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          focus_area: string
          id?: string
          speaker_email?: string | null
          speaker_linkedin?: string | null
          speaker_name: string
          speaker_organization?: string | null
          speaker_title?: string | null
          submitter_email: string
          submitter_name: string
          why_speaker?: string | null
        }
        Update: {
          created_at?: string
          focus_area?: string
          id?: string
          speaker_email?: string | null
          speaker_linkedin?: string | null
          speaker_name?: string
          speaker_organization?: string | null
          speaker_title?: string | null
          submitter_email?: string
          submitter_name?: string
          why_speaker?: string | null
        }
        Relationships: []
      }
      summit_badges_2026: {
        Row: {
          badge_type: string
          created_at: string
          edited_at: string | null
          email: string
          excluded: boolean
          first_name: string
          id: string
          last_name: string
          organization: string
          source_keys: string[]
          sources: string[]
          title: string
          updated_at: string
          workshop_group: string | null
        }
        ComputedFields: never
        Insert: {
          badge_type?: string
          created_at?: string
          edited_at?: string | null
          email?: string
          excluded?: boolean
          first_name?: string
          id?: string
          last_name?: string
          organization?: string
          source_keys?: string[]
          sources?: string[]
          title?: string
          updated_at?: string
          workshop_group?: string | null
        }
        Update: {
          badge_type?: string
          created_at?: string
          edited_at?: string | null
          email?: string
          excluded?: boolean
          first_name?: string
          id?: string
          last_name?: string
          organization?: string
          source_keys?: string[]
          sources?: string[]
          title?: string
          updated_at?: string
          workshop_group?: string | null
        }
        Relationships: []
      }
      summit_locations_2026: {
        Row: {
          address: string
          day_label: string
          day_number: number
          entrance: string
          event_date: string
          info_label: string
          info_url: string
          maps_url: string
          parking: string
          updated_at: string
          venue: string
        }
        ComputedFields: never
        Insert: {
          address: string
          day_label: string
          day_number: number
          entrance?: string
          event_date: string
          info_label?: string
          info_url?: string
          maps_url?: string
          parking?: string
          updated_at?: string
          venue: string
        }
        Update: {
          address?: string
          day_label?: string
          day_number?: number
          entrance?: string
          event_date?: string
          info_label?: string
          info_url?: string
          maps_url?: string
          parking?: string
          updated_at?: string
          venue?: string
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      ticket_invoice_tracking: {
        Row: {
          group_issued: boolean
          group_paid: boolean
          individual_statuses: NonNullable<Json>
          invoice_mode: string
          registration_id: string
        }
        ComputedFields: never
        Insert: {
          group_issued?: boolean
          group_paid?: boolean
          individual_statuses?: NonNullable<Json>
          invoice_mode?: string
          registration_id: string
        }
        Update: {
          group_issued?: boolean
          group_paid?: boolean
          individual_statuses?: NonNullable<Json>
          invoice_mode?: string
          registration_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticket_invoice_tracking_registration_id_fkey"
            columns: ["registration_id"]
            isOneToOne: true
            referencedRelation: "ticket_registrations"
            referencedColumns: ["id"]
          },
        ]
      }
      ticket_registrations: {
        Row: {
          billing_address: string
          billing_org: string
          contact_email: string
          contact_name: string
          contact_phone: string
          country: string
          created_at: string
          discount_codes: string | null
          holders: NonNullable<Json>
          id: string
          notes: string | null
          quantity: number
          tax_id: string | null
          ticket_type: string
        }
        ComputedFields: never
        Insert: {
          billing_address: string
          billing_org: string
          contact_email: string
          contact_name: string
          contact_phone: string
          country: string
          created_at?: string
          discount_codes?: string | null
          holders: NonNullable<Json>
          id?: string
          notes?: string | null
          quantity: number
          tax_id?: string | null
          ticket_type: string
        }
        Update: {
          billing_address?: string
          billing_org?: string
          contact_email?: string
          contact_name?: string
          contact_phone?: string
          country?: string
          created_at?: string
          discount_codes?: string | null
          holders?: NonNullable<Json>
          id?: string
          notes?: string | null
          quantity?: number
          tax_id?: string | null
          ticket_type?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      waitlist_2026: {
        Row: {
          created_at: string
          email: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_list_users: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          email: string
          full_name: string
          user_id: string
        }[]
      }
      admin_remove_user: { Args: { p_user_id: string }; Returns: undefined }
      check_gala_shared_link_2026: {
        Args: { p_token: string }
        Returns: boolean
      }
      confirm_speaker_gala_rsvp_2026: {
        Args: {
          p_attending: boolean
          p_dietary_requirements?: string
          p_token: string
        }
        Returns: {
          attending: boolean
          dietary_requirements: string
          responded_at: string
          speaker_name: string
        }[]
      }
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      email_queue_dispatch: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      get_speaker_gala_rsvp_2026: {
        Args: { p_token: string }
        Returns: {
          attending: boolean
          dietary_requirements: string
          responded_at: string
          speaker_name: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      hub_activate_current_user: {
        Args: { p_event_slug?: string }
        Returns: string
      }
      hub_admin_meet_log: {
        Args: { p_event_slug: string }
        Returns: {
          created_at: string
          from_email_status: string
          from_name: string
          from_notice_read: boolean
          from_person_id: string
          matched_at: string
          request_id: string
          state: string
          to_email_status: string
          to_name: string
          to_notice_read: boolean
          to_person_id: string
        }[]
      }
      hub_admin_push_count: { Args: { p_event_slug: string }; Returns: number }
      hub_approve_join_request: {
        Args: { p_request_id: string }
        Returns: string
      }
      hub_assign_participant: {
        Args: {
          p_block_id: string
          p_group_id: string
          p_override_capacity?: boolean
          p_person_id: string
        }
        Returns: string
      }
      hub_can_access_day: {
        Args: { p_day: number; p_event_id: string }
        Returns: boolean
      }
      hub_can_read_photo: { Args: { p_name: string }; Returns: boolean }
      hub_can_view_announcement: {
        Args: { p_announcement_id: string }
        Returns: boolean
      }
      hub_complete_onboarding: {
        Args: {
          p_directory_visible: boolean
          p_event_slug: string
          p_first_name: string
          p_last_name: string
          p_share_email: boolean
          p_share_phone: boolean
        }
        Returns: string
      }
      hub_confirm_privacy: {
        Args: { p_event_slug: string }
        Returns: undefined
      }
      hub_current_person_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      hub_decline_join_request: {
        Args: { p_request_id: string }
        Returns: undefined
      }
      hub_directory: {
        Args: {
          p_day?: number
          p_event_slug: string
          p_limit?: number
          p_offset?: number
          p_role?: string
          p_search?: string
        }
        Returns: {
          accepts_meet: boolean
          access_days: number[]
          affiliation: string
          bio: string
          city_country: string
          email: string
          expertise_tags: string[]
          first_name: string
          id: string
          last_name: string
          linkedin_url: string
          objectives: string[]
          phone: string
          photo_url: string
          public_speaker: boolean
          roles: string[]
          title: string
          verticals: string[]
          website: string
        }[]
      }
      hub_email_targets: {
        Args: { p_announcement_id: string }
        Returns: {
          email: string
          first_name: string
          person_id: string
        }[]
      }
      hub_is_active_member: { Args: { p_event_id: string }; Returns: boolean }
      hub_mark_announcement_read: {
        Args: { p_announcement_id: string }
        Returns: undefined
      }
      hub_meet_listed: {
        Args: { p_event_id: string; p_person_id: string }
        Returns: boolean
      }
      hub_meet_mark_matched: {
        Args: { p_request_id: string }
        Returns: undefined
      }
      hub_meet_overview: {
        Args: { p_event_slug: string }
        Returns: {
          created_at: string
          direction: string
          note: string
          person_id: string
          request_id: string
          state: string
        }[]
      }
      hub_meet_respond: {
        Args: { p_action: string; p_request_id: string }
        Returns: string
      }
      hub_meet_send: {
        Args: { p_event_slug: string; p_note?: string; p_person_id: string }
        Returns: string
      }
      hub_meet_withdraw: { Args: { p_request_id: string }; Returns: undefined }
      hub_push_subscribe: {
        Args: {
          p_auth: string
          p_endpoint: string
          p_event_slug: string
          p_p256dh: string
          p_user_agent?: string
        }
        Returns: undefined
      }
      hub_push_targets: {
        Args: { p_announcement_id: string }
        Returns: {
          auth: string
          endpoint: string
          id: string
          p256dh: string
        }[]
      }
      hub_push_unsubscribe: { Args: { p_endpoint: string }; Returns: undefined }
      hub_remove_assignment: {
        Args: { p_assignment_id: string }
        Returns: undefined
      }
      hub_reorder_startups: {
        Args: {
          p_event_id: string
          p_expected_ids: string[]
          p_ordered_ids: string[]
        }
        Returns: undefined
      }
      hub_request_deletion: {
        Args: { p_cancel?: boolean; p_event_slug: string }
        Returns: undefined
      }
      hub_set_privacy: {
        Args: {
          p_accept_meet: boolean
          p_directory_visible: boolean
          p_event_slug: string
          p_share_email: boolean
          p_share_phone: boolean
        }
        Returns: undefined
      }
      hub_submit_join_request: {
        Args: {
          p_email: string
          p_event_slug: string
          p_full_name: string
          p_organization_title: string
          p_participation: string
        }
        Returns: undefined
      }
      hub_update_my_profile: {
        Args: {
          p_affiliation: string
          p_bio: string
          p_city_country: string
          p_directory_visible: boolean
          p_event_slug: string
          p_expertise_tags: string[]
          p_first_name: string
          p_last_name: string
          p_linkedin_url: string
          p_objectives: string[]
          p_phone: string
          p_photo_url: string
          p_share_email: boolean
          p_share_phone: boolean
          p_title: string
          p_verticals: string[]
          p_website: string
        }
        Returns: string
      }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
      submit_gala_shared_rsvp_2026: {
        Args: {
          p_attending: boolean
          p_email: string
          p_full_name: string
          p_token: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
