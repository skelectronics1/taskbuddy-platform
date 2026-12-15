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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      admin_audit_log: {
        Row: {
          action: string
          actor_user_id: string | null
          after_state: NonNullable<Json>
          before_state: NonNullable<Json>
          created_at: string
          id: number
          target_id: string | null
          target_type: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id?: string | null
          after_state?: NonNullable<Json>
          before_state?: NonNullable<Json>
          created_at?: string
          id?: never
          target_id?: string | null
          target_type: string
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          after_state?: NonNullable<Json>
          before_state?: NonNullable<Json>
          created_at?: string
          id?: never
          target_id?: string | null
          target_type?: string
        }
        Relationships: []
      }
      app_feedback: {
        Row: {
          app_version: string
          created_at: string
          details: string
          feature_area: string
          feedback_type: string
          id: string
          reporter_role: string
          reporter_user_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          app_version?: string
          created_at?: string
          details: string
          feature_area?: string
          feedback_type?: string
          id?: string
          reporter_role: string
          reporter_user_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          app_version?: string
          created_at?: string
          details?: string
          feature_area?: string
          feedback_type?: string
          id?: string
          reporter_role?: string
          reporter_user_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      booking_area_controls: {
        Row: {
          area_id: string
          daily_limit: number | null
          enabled: boolean
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          area_id: string
          daily_limit?: number | null
          enabled?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          area_id?: string
          daily_limit?: number | null
          enabled?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "booking_area_controls_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: true
            referencedRelation: "service_areas"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_area_service_controls: {
        Row: {
          area_id: string
          daily_limit: number | null
          enabled: boolean
          service_category_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          area_id: string
          daily_limit?: number | null
          enabled?: boolean
          service_category_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          area_id?: string
          daily_limit?: number | null
          enabled?: boolean
          service_category_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "booking_area_service_controls_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "service_areas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_area_service_controls_service_category_id_fkey"
            columns: ["service_category_id"]
            isOneToOne: false
            referencedRelation: "service_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_completion_challenges: {
        Row: {
          attempts: number
          booking_id: string
          code_hash: string
          consumed_at: string | null
          created_at: string
          customer_user_id: string
          expires_at: string
          id: string
          partner_user_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          booking_id: string
          code_hash: string
          consumed_at?: string | null
          created_at?: string
          customer_user_id: string
          expires_at?: string
          id?: string
          partner_user_id: string
        }
        Update: {
          attempts?: number
          booking_id?: string
          code_hash?: string
          consumed_at?: string | null
          created_at?: string
          customer_user_id?: string
          expires_at?: string
          id?: string
          partner_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_completion_challenges_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_control_settings: {
        Row: {
          daily_limit: number | null
          global_enabled: boolean
          id: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          daily_limit?: number | null
          global_enabled?: boolean
          id?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          daily_limit?: number | null
          global_enabled?: boolean
          id?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      booking_events: {
        Row: {
          actor_role: string
          actor_user_id: string | null
          booking_id: string
          created_at: string
          details: NonNullable<Json>
          event_type: string
          id: string
        }
        ComputedFields: never
        Insert: {
          actor_role: string
          actor_user_id?: string | null
          booking_id: string
          created_at?: string
          details?: NonNullable<Json>
          event_type: string
          id?: string
        }
        Update: {
          actor_role?: string
          actor_user_id?: string | null
          booking_id?: string
          created_at?: string
          details?: NonNullable<Json>
          event_type?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_events_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_otp_challenges: {
        Row: {
          attempts: number
          booking_id: string
          code_ciphertext: string
          code_hash: string
          consumed_at: string | null
          created_at: string
          customer_user_id: string
          id: string
          partner_user_id: string
          stage: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          booking_id: string
          code_ciphertext: string
          code_hash: string
          consumed_at?: string | null
          created_at?: string
          customer_user_id: string
          id?: string
          partner_user_id: string
          stage: string
          verified_at?: string | null
        }
        Update: {
          attempts?: number
          booking_id?: string
          code_ciphertext?: string
          code_hash?: string
          consumed_at?: string | null
          created_at?: string
          customer_user_id?: string
          id?: string
          partner_user_id?: string
          stage?: string
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "booking_otp_challenges_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_partner_offers: {
        Row: {
          booking_id: string
          expires_at: string
          id: string
          offer_status: string
          offered_at: string
          partner_user_id: string
          responded_at: string | null
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          expires_at?: string
          id?: string
          offer_status?: string
          offered_at?: string
          partner_user_id: string
          responded_at?: string | null
        }
        Update: {
          booking_id?: string
          expires_at?: string
          id?: string
          offer_status?: string
          offered_at?: string
          partner_user_id?: string
          responded_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "booking_partner_offers_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_partner_offers_partner_user_id_fkey"
            columns: ["partner_user_id"]
            isOneToOne: false
            referencedRelation: "partner_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      booking_start_challenges: {
        Row: {
          attempts: number
          booking_id: string
          code_hash: string
          consumed_at: string | null
          created_at: string
          customer_user_id: string
          expires_at: string
          id: string
          partner_user_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          booking_id: string
          code_hash: string
          consumed_at?: string | null
          created_at?: string
          customer_user_id: string
          expires_at?: string
          id?: string
          partner_user_id: string
        }
        Update: {
          attempts?: number
          booking_id?: string
          code_hash?: string
          consumed_at?: string | null
          created_at?: string
          customer_user_id?: string
          expires_at?: string
          id?: string
          partner_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_start_challenges_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      bookings: {
        Row: {
          address_snapshot: NonNullable<Json>
          advance_percent: number
          booking_number: number
          booking_status: string
          cancellation_reason: string | null
          created_at: string
          customer_address_id: string | null
          customer_user_id: string
          estimated_subtotal: number
          estimated_total: number
          gst_amount: number
          id: string
          partner_user_id: string | null
          payment_status: string
          platform_fee: number
          quote_approved_at: string | null
          requested_date: string
          requested_time: string
          required_skill_name: string | null
          scope_snapshot: NonNullable<Json>
          service_area_id: string
          service_category_id: string
          service_form_data: NonNullable<Json>
          service_workflow_config_snapshot: NonNullable<Json>
          service_workflow_version: number
          task_description: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address_snapshot?: NonNullable<Json>
          advance_percent?: number
          booking_number?: never
          booking_status?: string
          cancellation_reason?: string | null
          created_at?: string
          customer_address_id?: string | null
          customer_user_id: string
          estimated_subtotal?: number
          estimated_total?: number
          gst_amount?: number
          id?: string
          partner_user_id?: string | null
          payment_status?: string
          platform_fee?: number
          quote_approved_at?: string | null
          requested_date: string
          requested_time: string
          required_skill_name?: string | null
          scope_snapshot?: NonNullable<Json>
          service_area_id: string
          service_category_id: string
          service_form_data?: NonNullable<Json>
          service_workflow_config_snapshot?: NonNullable<Json>
          service_workflow_version?: number
          task_description: string
          updated_at?: string
        }
        Update: {
          address_snapshot?: NonNullable<Json>
          advance_percent?: number
          booking_number?: never
          booking_status?: string
          cancellation_reason?: string | null
          created_at?: string
          customer_address_id?: string | null
          customer_user_id?: string
          estimated_subtotal?: number
          estimated_total?: number
          gst_amount?: number
          id?: string
          partner_user_id?: string | null
          payment_status?: string
          platform_fee?: number
          quote_approved_at?: string | null
          requested_date?: string
          requested_time?: string
          required_skill_name?: string | null
          scope_snapshot?: NonNullable<Json>
          service_area_id?: string
          service_category_id?: string
          service_form_data?: NonNullable<Json>
          service_workflow_config_snapshot?: NonNullable<Json>
          service_workflow_version?: number
          task_description?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_customer_address_id_fkey"
            columns: ["customer_address_id"]
            isOneToOne: false
            referencedRelation: "customer_addresses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_service_area_id_fkey"
            columns: ["service_area_id"]
            isOneToOne: false
            referencedRelation: "service_areas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_service_category_id_fkey"
            columns: ["service_category_id"]
            isOneToOne: false
            referencedRelation: "service_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_addresses: {
        Row: {
          address_text: string
          city: string
          created_at: string
          customer_user_id: string
          id: string
          is_default: boolean
          label: string
          latitude: number | null
          locality: string
          longitude: number | null
          postal_code: string
          state: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address_text: string
          city: string
          created_at?: string
          customer_user_id: string
          id?: string
          is_default?: boolean
          label?: string
          latitude?: number | null
          locality?: string
          longitude?: number | null
          postal_code?: string
          state: string
          updated_at?: string
        }
        Update: {
          address_text?: string
          city?: string
          created_at?: string
          customer_user_id?: string
          id?: string
          is_default?: boolean
          label?: string
          latitude?: number | null
          locality?: string
          longitude?: number | null
          postal_code?: string
          state?: string
          updated_at?: string
        }
        Relationships: []
      }
      customer_profiles: {
        Row: {
          created_at: string
          date_of_birth: string
          first_name: string
          gender: string | null
          last_name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date_of_birth: string
          first_name: string
          gender?: string | null
          last_name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          date_of_birth?: string
          first_name?: string
          gender?: string | null
          last_name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      partner_basic_skill_declarations: {
        Row: {
          acknowledged_at: string
          can_perform: boolean
          partner_user_id: string
          skill_key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          acknowledged_at?: string
          can_perform?: boolean
          partner_user_id: string
          skill_key: string
          updated_at?: string
        }
        Update: {
          acknowledged_at?: string
          can_perform?: boolean
          partner_user_id?: string
          skill_key?: string
          updated_at?: string
        }
        Relationships: []
      }
      partner_compliance_documents: {
        Row: {
          admin_note: string | null
          created_at: string
          document_kind: string
          document_label: string
          id: string
          masked_identifier: string | null
          object_path: string
          partner_user_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          submitted_at: string
          updated_at: string
          vehicle_type: string | null
          verification_method: string
          verification_reference: string | null
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          created_at?: string
          document_kind: string
          document_label: string
          id?: string
          masked_identifier?: string | null
          object_path: string
          partner_user_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          submitted_at?: string
          updated_at?: string
          vehicle_type?: string | null
          verification_method?: string
          verification_reference?: string | null
        }
        Update: {
          admin_note?: string | null
          created_at?: string
          document_kind?: string
          document_label?: string
          id?: string
          masked_identifier?: string | null
          object_path?: string
          partner_user_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          submitted_at?: string
          updated_at?: string
          vehicle_type?: string | null
          verification_method?: string
          verification_reference?: string | null
        }
        Relationships: []
      }
      partner_identity_verifications: {
        Row: {
          admin_note: string | null
          consent_at: string | null
          consent_text_version: string | null
          created_at: string
          expires_at: string | null
          id: string
          identity_type: string
          masked_identifier: string | null
          partner_user_id: string
          provider: string
          provider_message: string | null
          provider_reference: string | null
          provider_session_id: string | null
          provider_status_code: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
          verification_method: string
          verified_address: Json | null
          verified_at: string | null
          verified_date_of_birth: string | null
          verified_name: string | null
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          consent_at?: string | null
          consent_text_version?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          identity_type: string
          masked_identifier?: string | null
          partner_user_id: string
          provider?: string
          provider_message?: string | null
          provider_reference?: string | null
          provider_session_id?: string | null
          provider_status_code?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          verification_method: string
          verified_address?: Json | null
          verified_at?: string | null
          verified_date_of_birth?: string | null
          verified_name?: string | null
        }
        Update: {
          admin_note?: string | null
          consent_at?: string | null
          consent_text_version?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          identity_type?: string
          masked_identifier?: string | null
          partner_user_id?: string
          provider?: string
          provider_message?: string | null
          provider_reference?: string | null
          provider_session_id?: string | null
          provider_status_code?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          verification_method?: string
          verified_address?: Json | null
          verified_at?: string | null
          verified_date_of_birth?: string | null
          verified_name?: string | null
        }
        Relationships: []
      }
      partner_kyc_access_audit: {
        Row: {
          action: string
          actor_user_id: string
          created_at: string
          id: string
          partner_user_id: string
          resource_id: string
          resource_type: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id: string
          created_at?: string
          id?: string
          partner_user_id: string
          resource_id: string
          resource_type: string
        }
        Update: {
          action?: string
          actor_user_id?: string
          created_at?: string
          id?: string
          partner_user_id?: string
          resource_id?: string
          resource_type?: string
        }
        Relationships: []
      }
      partner_kyc_review_cases: {
        Row: {
          created_at: string
          document_type: string
          extracted_fields: NonNullable<Json>
          id: string
          issuer_verification: NonNullable<Json>
          mismatch_flags: NonNullable<Json>
          partner_user_id: string
          review_status: string
          reviewed_at: string | null
          reviewed_by: string | null
          tamper_flags: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          document_type: string
          extracted_fields?: NonNullable<Json>
          id?: string
          issuer_verification?: NonNullable<Json>
          mismatch_flags?: NonNullable<Json>
          partner_user_id: string
          review_status?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          tamper_flags?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          created_at?: string
          document_type?: string
          extracted_fields?: NonNullable<Json>
          id?: string
          issuer_verification?: NonNullable<Json>
          mismatch_flags?: NonNullable<Json>
          partner_user_id?: string
          review_status?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          tamper_flags?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      partner_kyc_submissions: {
        Row: {
          admin_note: string | null
          consent_at: string
          created_at: string
          date_of_birth: string
          id: string
          identity_document_type: string
          identity_object_path: string
          legal_name: string
          masked_aadhaar: string | null
          partner_user_id: string
          residential_address: NonNullable<Json>
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          submitted_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          consent_at: string
          created_at?: string
          date_of_birth: string
          id?: string
          identity_document_type?: string
          identity_object_path: string
          legal_name: string
          masked_aadhaar?: string | null
          partner_user_id: string
          residential_address?: NonNullable<Json>
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          submitted_at?: string
          updated_at?: string
        }
        Update: {
          admin_note?: string | null
          consent_at?: string
          created_at?: string
          date_of_birth?: string
          id?: string
          identity_document_type?: string
          identity_object_path?: string
          legal_name?: string
          masked_aadhaar?: string | null
          partner_user_id?: string
          residential_address?: NonNullable<Json>
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          submitted_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      partner_live_photos: {
        Row: {
          admin_note: string | null
          capture_method: string
          captured_at: string
          created_at: string
          id: string
          mime_type: string
          object_path: string
          partner_user_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          capture_method?: string
          captured_at: string
          created_at?: string
          id?: string
          mime_type: string
          object_path: string
          partner_user_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          admin_note?: string | null
          capture_method?: string
          captured_at?: string
          created_at?: string
          id?: string
          mime_type?: string
          object_path?: string
          partner_user_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      partner_profiles: {
        Row: {
          availability_status: string
          city: string
          created_at: string
          date_of_birth: string | null
          display_name: string
          onboarding_status: string
          pet_care_opt_in: boolean
          state: string
          updated_at: string
          user_id: string
          vehicle_type: string
        }
        ComputedFields: never
        Insert: {
          availability_status?: string
          city?: string
          created_at?: string
          date_of_birth?: string | null
          display_name?: string
          onboarding_status?: string
          pet_care_opt_in?: boolean
          state?: string
          updated_at?: string
          user_id: string
          vehicle_type?: string
        }
        Update: {
          availability_status?: string
          city?: string
          created_at?: string
          date_of_birth?: string | null
          display_name?: string
          onboarding_status?: string
          pet_care_opt_in?: boolean
          state?: string
          updated_at?: string
          user_id?: string
          vehicle_type?: string
        }
        Relationships: []
      }
      partner_service_areas: {
        Row: {
          created_at: string
          partner_user_id: string
          service_area_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          partner_user_id: string
          service_area_id: string
        }
        Update: {
          created_at?: string
          partner_user_id?: string
          service_area_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_service_areas_partner_user_id_fkey"
            columns: ["partner_user_id"]
            isOneToOne: false
            referencedRelation: "partner_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "partner_service_areas_service_area_id_fkey"
            columns: ["service_area_id"]
            isOneToOne: false
            referencedRelation: "service_areas"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_service_categories: {
        Row: {
          created_at: string
          partner_user_id: string
          service_category_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          partner_user_id: string
          service_category_id: string
        }
        Update: {
          created_at?: string
          partner_user_id?: string
          service_category_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_service_categories_partner_user_id_fkey"
            columns: ["partner_user_id"]
            isOneToOne: false
            referencedRelation: "partner_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "partner_service_categories_service_category_id_fkey"
            columns: ["service_category_id"]
            isOneToOne: false
            referencedRelation: "service_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_skill_documents: {
        Row: {
          admin_note: string | null
          ai_analysis: NonNullable<Json>
          created_at: string
          document_type: string
          id: string
          object_path: string
          partner_user_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          service_category_id: string | null
          skill_name: string
          status: string
          submitted_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          ai_analysis?: NonNullable<Json>
          created_at?: string
          document_type: string
          id?: string
          object_path: string
          partner_user_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          service_category_id?: string | null
          skill_name: string
          status?: string
          submitted_at?: string
          updated_at?: string
        }
        Update: {
          admin_note?: string | null
          ai_analysis?: NonNullable<Json>
          created_at?: string
          document_type?: string
          id?: string
          object_path?: string
          partner_user_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          service_category_id?: string | null
          skill_name?: string
          status?: string
          submitted_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_skill_documents_service_category_id_fkey"
            columns: ["service_category_id"]
            isOneToOne: false
            referencedRelation: "service_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      saarthi_alerts: {
        Row: {
          acknowledged_at: string | null
          admin_user_id: string
          category: string
          created_at: string
          evidence: NonNullable<Json>
          id: string
          resolved_at: string | null
          severity: string
          status: string
          summary: string
          title: string
        }
        ComputedFields: never
        Insert: {
          acknowledged_at?: string | null
          admin_user_id: string
          category: string
          created_at?: string
          evidence?: NonNullable<Json>
          id?: string
          resolved_at?: string | null
          severity: string
          status?: string
          summary: string
          title: string
        }
        Update: {
          acknowledged_at?: string | null
          admin_user_id?: string
          category?: string
          created_at?: string
          evidence?: NonNullable<Json>
          id?: string
          resolved_at?: string | null
          severity?: string
          status?: string
          summary?: string
          title?: string
        }
        Relationships: []
      }
      saarthi_conversations: {
        Row: {
          created_at: string
          id: string
          owner_role: string
          owner_user_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          owner_role: string
          owner_user_id: string
          title?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          owner_role?: string
          owner_user_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      saarthi_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          model: string | null
          owner_user_id: string
          sender: string
        }
        ComputedFields: never
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          model?: string | null
          owner_user_id: string
          sender: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          model?: string | null
          owner_user_id?: string
          sender?: string
        }
        Relationships: [
          {
            foreignKeyName: "saarthi_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "saarthi_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      service_areas: {
        Row: {
          activation_status: string
          city: string
          created_at: string
          daily_booking_limit: number
          id: string
          name: string
          postal_codes: string[]
          state: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activation_status?: string
          city: string
          created_at?: string
          daily_booking_limit?: number
          id?: string
          name: string
          postal_codes?: string[]
          state: string
          updated_at?: string
        }
        Update: {
          activation_status?: string
          city?: string
          created_at?: string
          daily_booking_limit?: number
          id?: string
          name?: string
          postal_codes?: string[]
          state?: string
          updated_at?: string
        }
        Relationships: []
      }
      service_categories: {
        Row: {
          activation_status: string
          created_at: string
          description: string
          id: string
          name: string
          pricing_mode: string
          requires_partner_opt_in: boolean
          slug: string
          updated_at: string
          workflow_config: NonNullable<Json>
          workflow_version: number
        }
        ComputedFields: never
        Insert: {
          activation_status?: string
          created_at?: string
          description?: string
          id?: string
          name: string
          pricing_mode?: string
          requires_partner_opt_in?: boolean
          slug: string
          updated_at?: string
          workflow_config?: NonNullable<Json>
          workflow_version?: number
        }
        Update: {
          activation_status?: string
          created_at?: string
          description?: string
          id?: string
          name?: string
          pricing_mode?: string
          requires_partner_opt_in?: boolean
          slug?: string
          updated_at?: string
          workflow_config?: NonNullable<Json>
          workflow_version?: number
        }
        Relationships: []
      }
      support_ticket_messages: {
        Row: {
          created_at: string
          id: string
          message: string
          sender_role: string
          sender_user_id: string
          ticket_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message: string
          sender_role: string
          sender_user_id: string
          ticket_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          sender_role?: string
          sender_user_id?: string
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_ticket_messages_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      support_tickets: {
        Row: {
          booking_id: string | null
          created_at: string
          description: string
          id: string
          priority: string
          requester_role: string
          requester_user_id: string
          status: string
          subject: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          booking_id?: string | null
          created_at?: string
          description: string
          id?: string
          priority?: string
          requester_role: string
          requester_user_id: string
          status?: string
          subject: string
          updated_at?: string
        }
        Update: {
          booking_id?: string | null
          created_at?: string
          description?: string
          id?: string
          priority?: string
          requester_role?: string
          requester_user_id?: string
          status?: string
          subject?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_tickets_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      taskbuddy_admin_bootstrap_allowlist: {
        Row: {
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      taskbuddy_admin_memberships: {
        Row: {
          created_at: string
          department: string
          display_name: string | null
          email: string
          invited_by: string | null
          permissions: string[]
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          department: string
          display_name?: string | null
          email: string
          invited_by?: string | null
          permissions?: string[]
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          department?: string
          display_name?: string | null
          email?: string
          invited_by?: string | null
          permissions?: string[]
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      taskbuddy_business_expenses: {
        Row: {
          amount: number
          category: string
          created_at: string
          created_by: string
          currency: string
          description: string
          expense_date: string
          gst_amount: number
          id: string
          paid_at: string | null
          payment_method: string | null
          payment_reference: string | null
          payment_status: string
          receipt_reference: string | null
          updated_at: string
          updated_by: string | null
          vendor_name: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          category: string
          created_at?: string
          created_by: string
          currency?: string
          description: string
          expense_date?: string
          gst_amount?: number
          id?: string
          paid_at?: string | null
          payment_method?: string | null
          payment_reference?: string | null
          payment_status?: string
          receipt_reference?: string | null
          updated_at?: string
          updated_by?: string | null
          vendor_name?: string | null
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          created_by?: string
          currency?: string
          description?: string
          expense_date?: string
          gst_amount?: number
          id?: string
          paid_at?: string | null
          payment_method?: string | null
          payment_reference?: string | null
          payment_status?: string
          receipt_reference?: string | null
          updated_at?: string
          updated_by?: string | null
          vendor_name?: string | null
        }
        Relationships: []
      }
      taskbuddy_business_profile: {
        Row: {
          brand_name: string
          business_email: string | null
          business_phone: string | null
          city: string | null
          created_at: string
          currency: string
          gstin: string | null
          id: boolean
          legal_name: string | null
          pan_last4: string | null
          postal_code: string | null
          registered_address: string | null
          slogan: string
          state: string | null
          timezone: string
          udyam_registration: string | null
          updated_at: string
          updated_by: string | null
          website_url: string | null
        }
        ComputedFields: never
        Insert: {
          brand_name?: string
          business_email?: string | null
          business_phone?: string | null
          city?: string | null
          created_at?: string
          currency?: string
          gstin?: string | null
          id?: boolean
          legal_name?: string | null
          pan_last4?: string | null
          postal_code?: string | null
          registered_address?: string | null
          slogan?: string
          state?: string | null
          timezone?: string
          udyam_registration?: string | null
          updated_at?: string
          updated_by?: string | null
          website_url?: string | null
        }
        Update: {
          brand_name?: string
          business_email?: string | null
          business_phone?: string | null
          city?: string | null
          created_at?: string
          currency?: string
          gstin?: string | null
          id?: boolean
          legal_name?: string | null
          pan_last4?: string | null
          postal_code?: string | null
          registered_address?: string | null
          slogan?: string
          state?: string | null
          timezone?: string
          udyam_registration?: string | null
          updated_at?: string
          updated_by?: string | null
          website_url?: string | null
        }
        Relationships: []
      }
      taskbuddy_edge_rate_limits: {
        Row: {
          expires_at: string
          key_hash: string
          request_count: number
          scope: string
          window_started_at: string
        }
        ComputedFields: never
        Insert: {
          expires_at: string
          key_hash: string
          request_count: number
          scope: string
          window_started_at: string
        }
        Update: {
          expires_at?: string
          key_hash?: string
          request_count?: number
          scope?: string
          window_started_at?: string
        }
        Relationships: []
      }
      taskbuddy_error_events: {
        Row: {
          actor_role: string
          admin_note: string | null
          app_id: string
          app_version: string
          created_at: string
          environment: string
          error_code: string
          error_message: string
          error_stack: string | null
          feature: string | null
          http_status: number | null
          id: string
          metadata: NonNullable<Json>
          request_id: string
          resolved_at: string | null
          resolved_by: string | null
          route: string | null
          screen: string | null
          severity: string
          source: string
          status: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          actor_role: string
          admin_note?: string | null
          app_id: string
          app_version?: string
          created_at?: string
          environment?: string
          error_code: string
          error_message: string
          error_stack?: string | null
          feature?: string | null
          http_status?: number | null
          id?: string
          metadata?: NonNullable<Json>
          request_id: string
          resolved_at?: string | null
          resolved_by?: string | null
          route?: string | null
          screen?: string | null
          severity?: string
          source?: string
          status?: string
          user_id?: string | null
        }
        Update: {
          actor_role?: string
          admin_note?: string | null
          app_id?: string
          app_version?: string
          created_at?: string
          environment?: string
          error_code?: string
          error_message?: string
          error_stack?: string | null
          feature?: string | null
          http_status?: number | null
          id?: string
          metadata?: NonNullable<Json>
          request_id?: string
          resolved_at?: string | null
          resolved_by?: string | null
          route?: string | null
          screen?: string | null
          severity?: string
          source?: string
          status?: string
          user_id?: string | null
        }
        Relationships: []
      }
      taskbuddy_feature_control_audit: {
        Row: {
          actor_user_id: string
          created_at: string
          feature_key: string
          id: string
          new_enabled: boolean
          note: string
          old_enabled: boolean
        }
        ComputedFields: never
        Insert: {
          actor_user_id: string
          created_at?: string
          feature_key: string
          id?: string
          new_enabled: boolean
          note?: string
          old_enabled: boolean
        }
        Update: {
          actor_user_id?: string
          created_at?: string
          feature_key?: string
          id?: string
          new_enabled?: boolean
          note?: string
          old_enabled?: boolean
        }
        Relationships: []
      }
      taskbuddy_feature_controls: {
        Row: {
          category: string
          description: string
          display_name: string
          enabled: boolean
          feature_key: string
          is_locked: boolean
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string
          description?: string
          display_name: string
          enabled?: boolean
          feature_key: string
          is_locked?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          category?: string
          description?: string
          display_name?: string
          enabled?: boolean
          feature_key?: string
          is_locked?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      taskbuddy_finance_ledger: {
        Row: {
          amount: number
          booking_id: string | null
          created_at: string
          created_by: string
          currency: string
          description: string
          direction: string
          entry_type: string
          external_reference: string | null
          id: string
          metadata: NonNullable<Json>
          partner_user_id: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          booking_id?: string | null
          created_at?: string
          created_by: string
          currency?: string
          description: string
          direction: string
          entry_type: string
          external_reference?: string | null
          id?: string
          metadata?: NonNullable<Json>
          partner_user_id?: string | null
          status?: string
        }
        Update: {
          amount?: number
          booking_id?: string | null
          created_at?: string
          created_by?: string
          currency?: string
          description?: string
          direction?: string
          entry_type?: string
          external_reference?: string | null
          id?: string
          metadata?: NonNullable<Json>
          partner_user_id?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "taskbuddy_finance_ledger_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      taskbuddy_founder_approvals: {
        Row: {
          action_key: string
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decision_note: string | null
          details: string
          id: string
          proposed_payload: NonNullable<Json>
          requested_by: string
          status: string
          target_id: string | null
          target_type: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          action_key: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          details: string
          id?: string
          proposed_payload?: NonNullable<Json>
          requested_by: string
          status?: string
          target_id?: string | null
          target_type?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          action_key?: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          details?: string
          id?: string
          proposed_payload?: NonNullable<Json>
          requested_by?: string
          status?: string
          target_id?: string | null
          target_type?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      taskbuddy_notification_devices: {
        Row: {
          active: boolean
          app_role: string
          created_at: string
          device_label: string | null
          id: string
          last_seen_at: string
          platform: string
          provider: string
          token: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          app_role: string
          created_at?: string
          device_label?: string | null
          id?: string
          last_seen_at?: string
          platform: string
          provider: string
          token: string
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          app_role?: string
          created_at?: string
          device_label?: string | null
          id?: string
          last_seen_at?: string
          platform?: string
          provider?: string
          token?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      taskbuddy_notification_preferences: {
        Row: {
          email_enabled: boolean
          in_app_enabled: boolean
          push_enabled: boolean
          quiet_hours_enabled: boolean
          quiet_hours_end: string | null
          quiet_hours_start: string | null
          sms_enabled: boolean
          timezone: string
          updated_at: string
          user_id: string
          whatsapp_enabled: boolean
        }
        ComputedFields: never
        Insert: {
          email_enabled?: boolean
          in_app_enabled?: boolean
          push_enabled?: boolean
          quiet_hours_enabled?: boolean
          quiet_hours_end?: string | null
          quiet_hours_start?: string | null
          sms_enabled?: boolean
          timezone?: string
          updated_at?: string
          user_id: string
          whatsapp_enabled?: boolean
        }
        Update: {
          email_enabled?: boolean
          in_app_enabled?: boolean
          push_enabled?: boolean
          quiet_hours_enabled?: boolean
          quiet_hours_end?: string | null
          quiet_hours_start?: string | null
          sms_enabled?: boolean
          timezone?: string
          updated_at?: string
          user_id?: string
          whatsapp_enabled?: boolean
        }
        Relationships: []
      }
      taskbuddy_notifications: {
        Row: {
          action_url: string | null
          body: string
          booking_id: string | null
          category: string
          created_at: string
          dedupe_key: string
          entity_id: string | null
          entity_type: string | null
          expires_at: string | null
          id: string
          metadata: NonNullable<Json>
          priority: string
          read_at: string | null
          recipient_role: string
          recipient_user_id: string
          seen_at: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          action_url?: string | null
          body: string
          booking_id?: string | null
          category: string
          created_at?: string
          dedupe_key: string
          entity_id?: string | null
          entity_type?: string | null
          expires_at?: string | null
          id?: string
          metadata?: NonNullable<Json>
          priority?: string
          read_at?: string | null
          recipient_role: string
          recipient_user_id: string
          seen_at?: string | null
          title: string
        }
        Update: {
          action_url?: string | null
          body?: string
          booking_id?: string | null
          category?: string
          created_at?: string
          dedupe_key?: string
          entity_id?: string | null
          entity_type?: string | null
          expires_at?: string | null
          id?: string
          metadata?: NonNullable<Json>
          priority?: string
          read_at?: string | null
          recipient_role?: string
          recipient_user_id?: string
          seen_at?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "taskbuddy_notifications_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      taskbuddy_ota_device_events: {
        Row: {
          action: string
          app_id: string
          device_id: string
          event_at: string
          id: number
          metadata: NonNullable<Json>
          percent: number | null
          platform: string | null
          plugin_version: string | null
          release_version: string | null
          version_build: string | null
          version_name: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          app_id: string
          device_id: string
          event_at?: string
          id?: never
          metadata?: NonNullable<Json>
          percent?: number | null
          platform?: string | null
          plugin_version?: string | null
          release_version?: string | null
          version_build?: string | null
          version_name?: string | null
        }
        Update: {
          action?: string
          app_id?: string
          device_id?: string
          event_at?: string
          id?: never
          metadata?: NonNullable<Json>
          percent?: number | null
          platform?: string | null
          plugin_version?: string | null
          release_version?: string | null
          version_build?: string | null
          version_name?: string | null
        }
        Relationships: []
      }
      taskbuddy_ota_releases: {
        Row: {
          app_id: string
          approved_at: string | null
          approved_by: string | null
          created_at: string
          created_by: string
          id: string
          manifest_name: string
          min_native_version_code: number
          paused_at: string | null
          release_tag: string
          rollout_percent: number
          status: string
          updated_at: string
          version: string
        }
        ComputedFields: never
        Insert: {
          app_id: string
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          created_by?: string
          id?: string
          manifest_name: string
          min_native_version_code?: number
          paused_at?: string | null
          release_tag: string
          rollout_percent?: number
          status?: string
          updated_at?: string
          version: string
        }
        Update: {
          app_id?: string
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          created_by?: string
          id?: string
          manifest_name?: string
          min_native_version_code?: number
          paused_at?: string | null
          release_tag?: string
          rollout_percent?: number
          status?: string
          updated_at?: string
          version?: string
        }
        Relationships: []
      }
      taskbuddy_payment_orders: {
        Row: {
          amount: number
          booking_id: string | null
          cf_order_id: string | null
          cf_payment_id: string | null
          created_at: string
          currency: string
          customer_user_id: string
          id: string
          metadata: NonNullable<Json>
          order_id: string
          paid_at: string | null
          payment_mode: string | null
          payment_session_id: string | null
          payment_status_detail: string | null
          purpose: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          booking_id?: string | null
          cf_order_id?: string | null
          cf_payment_id?: string | null
          created_at?: string
          currency?: string
          customer_user_id: string
          id?: string
          metadata?: NonNullable<Json>
          order_id: string
          paid_at?: string | null
          payment_mode?: string | null
          payment_session_id?: string | null
          payment_status_detail?: string | null
          purpose: string
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          booking_id?: string | null
          cf_order_id?: string | null
          cf_payment_id?: string | null
          created_at?: string
          currency?: string
          customer_user_id?: string
          id?: string
          metadata?: NonNullable<Json>
          order_id?: string
          paid_at?: string | null
          payment_mode?: string | null
          payment_session_id?: string | null
          payment_status_detail?: string | null
          purpose?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "taskbuddy_payment_orders_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      taskbuddy_phone_otp_challenges: {
        Row: {
          app_name: string | null
          attempts: number
          consumed_at: string | null
          created_at: string
          expires_at: string
          id: string
          invalidated_at: string | null
          otp_hash: string
          phone_e164: string
          provider_request_id: string | null
          provider_status: string | null
          purpose: string
          request_id: string | null
          status: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          app_name?: string | null
          attempts?: number
          consumed_at?: string | null
          created_at?: string
          expires_at: string
          id?: string
          invalidated_at?: string | null
          otp_hash: string
          phone_e164: string
          provider_request_id?: string | null
          provider_status?: string | null
          purpose: string
          request_id?: string | null
          status?: string
          verified_at?: string | null
        }
        Update: {
          app_name?: string | null
          attempts?: number
          consumed_at?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          invalidated_at?: string | null
          otp_hash?: string
          phone_e164?: string
          provider_request_id?: string | null
          provider_status?: string | null
          purpose?: string
          request_id?: string | null
          status?: string
          verified_at?: string | null
        }
        Relationships: []
      }
      taskbuddy_user_preferences: {
        Row: {
          admin_welcome_seen_at: string | null
          customer_welcome_seen_at: string | null
          language_name: string
          partner_welcome_seen_at: string | null
          permission_intro_seen_at: string | null
          preferred_language: string
          updated_at: string
          user_id: string
          welcome_seen_at: string | null
        }
        ComputedFields: never
        Insert: {
          admin_welcome_seen_at?: string | null
          customer_welcome_seen_at?: string | null
          language_name?: string
          partner_welcome_seen_at?: string | null
          permission_intro_seen_at?: string | null
          preferred_language?: string
          updated_at?: string
          user_id: string
          welcome_seen_at?: string | null
        }
        Update: {
          admin_welcome_seen_at?: string | null
          customer_welcome_seen_at?: string | null
          language_name?: string
          partner_welcome_seen_at?: string | null
          permission_intro_seen_at?: string | null
          preferred_language?: string
          updated_at?: string
          user_id?: string
          welcome_seen_at?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_set_taskbuddy_feature_control: {
        Args: { p_enabled: boolean; p_feature_key: string; p_note: string }
        Returns: Json
      }
      consume_taskbuddy_rate_limit: {
        Args: {
          p_key_hash: string
          p_limit: number
          p_scope: string
          p_window_seconds: number
        }
        Returns: boolean
      }
      create_taskbuddy_phone_otp_challenge: {
        Args: {
          p_app_name: string
          p_expires_at: string
          p_otp_hash: string
          p_phone: string
          p_purpose: string
          p_request_id: string
        }
        Returns: string
      }
      set_taskbuddy_phone_otp_delivery: {
        Args: {
          p_challenge_id: string
          p_delivered: boolean
          p_provider_request_id?: string
        }
        Returns: boolean
      }
      taskbuddy_admin_has_permission: {
        Args: { required_permission: string }
        Returns: boolean
      }
      taskbuddy_app_role: { Args: Record<PropertyKey, never>; Returns: string }
      taskbuddy_booking_otp_customer_code: {
        Args: {
          p_booking_id: string
          p_customer_user_id: string
          p_stage: string
        }
        Returns: Json
      }
      taskbuddy_booking_otp_customer_status: {
        Args: {
          p_booking_id: string
          p_customer_user_id: string
          p_stage: string
        }
        Returns: Json
      }
      taskbuddy_booking_otp_generate_completion: {
        Args: { p_booking_id: string; p_customer_user_id: string }
        Returns: Json
      }
      taskbuddy_booking_otp_partner_status: {
        Args: { p_booking_id: string; p_partner_user_id: string }
        Returns: Json
      }
      taskbuddy_booking_otp_verify: {
        Args: {
          p_booking_id: string
          p_code: string
          p_partner_user_id: string
          p_stage: string
        }
        Returns: Json
      }
      taskbuddy_lookup_auth_user_by_phone: {
        Args: { p_phone: string }
        Returns: {
          app_metadata: Json
          phone_confirmed_at: string
          user_id: string
        }[]
      }
      verify_taskbuddy_phone_otp_challenge: {
        Args: {
          p_app_name: string
          p_candidate_hash: string
          p_challenge_id: string
          p_phone: string
          p_purpose: string
          p_request_id: string
        }
        Returns: string
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
