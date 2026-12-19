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
      ad_campaigns: {
        Row: {
          advertiser: string
          cpc_cents: number
          cpm_cents: number
          created_at: string
          cta_text: string | null
          description: string | null
          ends_at: string | null
          id: string
          image_url: string | null
          is_active: boolean
          is_house_ad: boolean
          starts_at: string | null
          target_url: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          advertiser: string
          cpc_cents?: number
          cpm_cents?: number
          created_at?: string
          cta_text?: string | null
          description?: string | null
          ends_at?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_house_ad?: boolean
          starts_at?: string | null
          target_url: string
          title: string
          updated_at?: string
        }
        Update: {
          advertiser?: string
          cpc_cents?: number
          cpm_cents?: number
          created_at?: string
          cta_text?: string | null
          description?: string | null
          ends_at?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_house_ad?: boolean
          starts_at?: string | null
          target_url?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      ad_impressions: {
        Row: {
          ad_campaign_id: string
          artist_user_id: string | null
          campaign_id: string | null
          country: string | null
          created_at: string
          event_type: string
          fanlink_id: string | null
          id: string
          pre_save_id: string | null
        }
        ComputedFields: never
        Insert: {
          ad_campaign_id: string
          artist_user_id?: string | null
          campaign_id?: string | null
          country?: string | null
          created_at?: string
          event_type: string
          fanlink_id?: string | null
          id?: string
          pre_save_id?: string | null
        }
        Update: {
          ad_campaign_id?: string
          artist_user_id?: string | null
          campaign_id?: string | null
          country?: string | null
          created_at?: string
          event_type?: string
          fanlink_id?: string | null
          id?: string
          pre_save_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ad_impressions_ad_campaign_id_fkey"
            columns: ["ad_campaign_id"]
            isOneToOne: false
            referencedRelation: "ad_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ad_impressions_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_revenue_shares: {
        Row: {
          artist_user_id: string
          id: string
          share_percent: number
          total_clicks: number
          total_earned_cents: number
          total_impressions: number
          total_paid_cents: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          artist_user_id: string
          id?: string
          share_percent?: number
          total_clicks?: number
          total_earned_cents?: number
          total_impressions?: number
          total_paid_cents?: number
          updated_at?: string
        }
        Update: {
          artist_user_id?: string
          id?: string
          share_percent?: number
          total_clicks?: number
          total_earned_cents?: number
          total_impressions?: number
          total_paid_cents?: number
          updated_at?: string
        }
        Relationships: []
      }
      analytics_events: {
        Row: {
          created_at: string
          event_name: string
          id: string
          properties: Json | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_name: string
          id?: string
          properties?: Json | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          event_name?: string
          id?: string
          properties?: Json | null
          user_id?: string | null
        }
        Relationships: []
      }
      api_logs: {
        Row: {
          category: string
          context: NonNullable<Json>
          created_at: string
          fan_id: string | null
          id: string
          ip: string | null
          level: string
          message: string
          origin: string | null
          pre_save_id: string | null
          step: string
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          category: string
          context?: NonNullable<Json>
          created_at?: string
          fan_id?: string | null
          id?: string
          ip?: string | null
          level?: string
          message: string
          origin?: string | null
          pre_save_id?: string | null
          step: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          category?: string
          context?: NonNullable<Json>
          created_at?: string
          fan_id?: string | null
          id?: string
          ip?: string | null
          level?: string
          message?: string
          origin?: string | null
          pre_save_id?: string | null
          step?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      artist_custom_buttons: {
        Row: {
          artist_profile_id: string
          created_at: string
          display_order: number | null
          id: string
          title: string
          url: string
        }
        ComputedFields: never
        Insert: {
          artist_profile_id: string
          created_at?: string
          display_order?: number | null
          id?: string
          title: string
          url: string
        }
        Update: {
          artist_profile_id?: string
          created_at?: string
          display_order?: number | null
          id?: string
          title?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "artist_custom_buttons_artist_profile_id_fkey"
            columns: ["artist_profile_id"]
            isOneToOne: false
            referencedRelation: "artist_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      artist_email_subscriptions: {
        Row: {
          artist_user_id: string
          consented_at: string
          created_at: string
          email: string
          fan_name: string
          id: string
          is_active: boolean
          source_pre_save_id: string | null
          unsubscribe_token: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          artist_user_id: string
          consented_at?: string
          created_at?: string
          email: string
          fan_name?: string
          id?: string
          is_active?: boolean
          source_pre_save_id?: string | null
          unsubscribe_token?: string
          updated_at?: string
        }
        Update: {
          artist_user_id?: string
          consented_at?: string
          created_at?: string
          email?: string
          fan_name?: string
          id?: string
          is_active?: boolean
          source_pre_save_id?: string | null
          unsubscribe_token?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "artist_email_subscriptions_source_pre_save_id_fkey"
            columns: ["source_pre_save_id"]
            isOneToOne: false
            referencedRelation: "pre_saves"
            referencedColumns: ["id"]
          },
        ]
      }
      artist_link_clicks: {
        Row: {
          artist_profile_id: string
          clicked_at: string
          country: string | null
          id: string
          ip_address: string | null
          link_label: string | null
          link_type: string
          link_url: string | null
        }
        ComputedFields: never
        Insert: {
          artist_profile_id: string
          clicked_at?: string
          country?: string | null
          id?: string
          ip_address?: string | null
          link_label?: string | null
          link_type: string
          link_url?: string | null
        }
        Update: {
          artist_profile_id?: string
          clicked_at?: string
          country?: string | null
          id?: string
          ip_address?: string | null
          link_label?: string | null
          link_type?: string
          link_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "artist_link_clicks_artist_profile_id_fkey"
            columns: ["artist_profile_id"]
            isOneToOne: false
            referencedRelation: "artist_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      artist_profile_views: {
        Row: {
          artist_profile_id: string
          country: string | null
          id: string
          ip_address: string | null
          user_agent: string | null
          viewed_at: string
        }
        ComputedFields: never
        Insert: {
          artist_profile_id: string
          country?: string | null
          id?: string
          ip_address?: string | null
          user_agent?: string | null
          viewed_at?: string
        }
        Update: {
          artist_profile_id?: string
          country?: string | null
          id?: string
          ip_address?: string | null
          user_agent?: string | null
          viewed_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "artist_profile_views_artist_profile_id_fkey"
            columns: ["artist_profile_id"]
            isOneToOne: false
            referencedRelation: "artist_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      artist_profiles: {
        Row: {
          bio: string | null
          created_at: string
          display_name: string
          facebook_url: string | null
          id: string
          instagram_url: string | null
          is_active: boolean | null
          is_verified: boolean | null
          profile_picture_url: string | null
          tiktok_url: string | null
          twitter_url: string | null
          updated_at: string
          user_id: string
          username: string
          youtube_url: string | null
        }
        ComputedFields: never
        Insert: {
          bio?: string | null
          created_at?: string
          display_name: string
          facebook_url?: string | null
          id?: string
          instagram_url?: string | null
          is_active?: boolean | null
          is_verified?: boolean | null
          profile_picture_url?: string | null
          tiktok_url?: string | null
          twitter_url?: string | null
          updated_at?: string
          user_id: string
          username: string
          youtube_url?: string | null
        }
        Update: {
          bio?: string | null
          created_at?: string
          display_name?: string
          facebook_url?: string | null
          id?: string
          instagram_url?: string | null
          is_active?: boolean | null
          is_verified?: boolean | null
          profile_picture_url?: string | null
          tiktok_url?: string | null
          twitter_url?: string | null
          updated_at?: string
          user_id?: string
          username?: string
          youtube_url?: string | null
        }
        Relationships: []
      }
      artist_subscription_notifications: {
        Row: {
          id: string
          pre_save_id: string
          sent_at: string
          subscription_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          pre_save_id: string
          sent_at?: string
          subscription_id: string
        }
        Update: {
          id?: string
          pre_save_id?: string
          sent_at?: string
          subscription_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "artist_subscription_notifications_pre_save_id_fkey"
            columns: ["pre_save_id"]
            isOneToOne: false
            referencedRelation: "pre_saves"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "artist_subscription_notifications_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "artist_email_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_templates: {
        Row: {
          created_at: string
          default_settings: Json | null
          description: string | null
          id: string
          name: string
          template_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          default_settings?: Json | null
          description?: string | null
          id?: string
          name: string
          template_type: string
        }
        Update: {
          created_at?: string
          default_settings?: Json | null
          description?: string | null
          id?: string
          name?: string
          template_type?: string
        }
        Relationships: []
      }
      campaigns: {
        Row: {
          artist_name: string | null
          artwork_url: string | null
          campaign_name: string
          created_at: string
          description: string | null
          fanlink_id: string | null
          id: string
          metadata: NonNullable<Json>
          pre_save_id: string | null
          release_date: string | null
          status: string
          template_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          artist_name?: string | null
          artwork_url?: string | null
          campaign_name: string
          created_at?: string
          description?: string | null
          fanlink_id?: string | null
          id?: string
          metadata?: NonNullable<Json>
          pre_save_id?: string | null
          release_date?: string | null
          status?: string
          template_id?: string | null
          user_id: string
        }
        Update: {
          artist_name?: string | null
          artwork_url?: string | null
          campaign_name?: string
          created_at?: string
          description?: string | null
          fanlink_id?: string | null
          id?: string
          metadata?: NonNullable<Json>
          pre_save_id?: string | null
          release_date?: string | null
          status?: string
          template_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaigns_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "campaign_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      clicks: {
        Row: {
          attribution: Json | null
          city: string | null
          clicked_at: string
          content_type: string
          country: string | null
          device_type: string | null
          fanlink_id: string
          id: string
          ip_address: string | null
          platform_name: string | null
          tracking_event_id: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          attribution?: Json | null
          city?: string | null
          clicked_at?: string
          content_type?: string
          country?: string | null
          device_type?: string | null
          fanlink_id: string
          id?: string
          ip_address?: string | null
          platform_name?: string | null
          tracking_event_id?: string | null
          user_agent?: string | null
        }
        Update: {
          attribution?: Json | null
          city?: string | null
          clicked_at?: string
          content_type?: string
          country?: string | null
          device_type?: string | null
          fanlink_id?: string
          id?: string
          ip_address?: string | null
          platform_name?: string | null
          tracking_event_id?: string | null
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clicks_fanlink_id_fkey"
            columns: ["fanlink_id"]
            isOneToOne: false
            referencedRelation: "fanlinks"
            referencedColumns: ["id"]
          },
        ]
      }
      fan_contacts: {
        Row: {
          collected_at: string
          consent: boolean | null
          country: string | null
          email: string | null
          id: string
          ip_address: string | null
          link_id: string
          phone: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          collected_at?: string
          consent?: boolean | null
          country?: string | null
          email?: string | null
          id?: string
          ip_address?: string | null
          link_id: string
          phone?: string | null
          user_agent?: string | null
        }
        Update: {
          collected_at?: string
          consent?: boolean | null
          country?: string | null
          email?: string | null
          id?: string
          ip_address?: string | null
          link_id?: string
          phone?: string | null
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fan_contacts_link_id_fkey"
            columns: ["link_id"]
            isOneToOne: false
            referencedRelation: "fanlinks"
            referencedColumns: ["id"]
          },
        ]
      }
      fanlinks: {
        Row: {
          artist: string
          artist_slug: string
          artwork_url: string | null
          collect_email: boolean | null
          collect_phone: boolean | null
          content_type: string
          created_at: string
          credits: string | null
          expires_at: string | null
          google_analytics_id: string | null
          id: string
          is_published: boolean | null
          isrc: string | null
          lyrics: string | null
          meta_pixel_id: string | null
          redirect_config: NonNullable<Json>
          release_date: string | null
          release_type: string | null
          require_contact: boolean | null
          slug: string
          tiktok_pixel_id: string | null
          title: string
          total_tracks: number | null
          tracklist: NonNullable<Json>
          upc: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          artist: string
          artist_slug: string
          artwork_url?: string | null
          collect_email?: boolean | null
          collect_phone?: boolean | null
          content_type?: string
          created_at?: string
          credits?: string | null
          expires_at?: string | null
          google_analytics_id?: string | null
          id?: string
          is_published?: boolean | null
          isrc?: string | null
          lyrics?: string | null
          meta_pixel_id?: string | null
          redirect_config?: NonNullable<Json>
          release_date?: string | null
          release_type?: string | null
          require_contact?: boolean | null
          slug: string
          tiktok_pixel_id?: string | null
          title: string
          total_tracks?: number | null
          tracklist?: NonNullable<Json>
          upc?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          artist?: string
          artist_slug?: string
          artwork_url?: string | null
          collect_email?: boolean | null
          collect_phone?: boolean | null
          content_type?: string
          created_at?: string
          credits?: string | null
          expires_at?: string | null
          google_analytics_id?: string | null
          id?: string
          is_published?: boolean | null
          isrc?: string | null
          lyrics?: string | null
          meta_pixel_id?: string | null
          redirect_config?: NonNullable<Json>
          release_date?: string | null
          release_type?: string | null
          require_contact?: boolean | null
          slug?: string
          tiktok_pixel_id?: string | null
          title?: string
          total_tracks?: number | null
          tracklist?: NonNullable<Json>
          upc?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      link_themes: {
        Row: {
          background_color: string
          background_image_url: string | null
          button_color: string
          created_at: string
          font_family: string
          id: string
          layout_style: string
          link_id: string
          logo_url: string | null
          text_color: string
          theme_mode: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          background_color?: string
          background_image_url?: string | null
          button_color?: string
          created_at?: string
          font_family?: string
          id?: string
          layout_style?: string
          link_id: string
          logo_url?: string | null
          text_color?: string
          theme_mode?: string
          updated_at?: string
        }
        Update: {
          background_color?: string
          background_image_url?: string | null
          button_color?: string
          created_at?: string
          font_family?: string
          id?: string
          layout_style?: string
          link_id?: string
          logo_url?: string | null
          text_color?: string
          theme_mode?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "link_themes_link_id_fkey"
            columns: ["link_id"]
            isOneToOne: true
            referencedRelation: "fanlinks"
            referencedColumns: ["id"]
          },
        ]
      }
      meta_cache: {
        Row: {
          entity_id: string | null
          entity_type: string | null
          etag: string
          html: string
          path: string
          refreshed_at: string
        }
        ComputedFields: never
        Insert: {
          entity_id?: string | null
          entity_type?: string | null
          etag: string
          html: string
          path: string
          refreshed_at?: string
        }
        Update: {
          entity_id?: string | null
          entity_type?: string | null
          etag?: string
          html?: string
          path?: string
          refreshed_at?: string
        }
        Relationships: []
      }
      monetization_applications: {
        Row: {
          applied_at: string
          created_at: string
          early_access: boolean
          id: string
          provider: Database["public"]["Enums"]["monetization_provider"]
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["monetization_application_status"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          applied_at?: string
          created_at?: string
          early_access?: boolean
          id?: string
          provider?: Database["public"]["Enums"]["monetization_provider"]
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["monetization_application_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          applied_at?: string
          created_at?: string
          early_access?: boolean
          id?: string
          provider?: Database["public"]["Enums"]["monetization_provider"]
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["monetization_application_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      monetization_audit_log: {
        Row: {
          action: string
          actor_id: string | null
          after: Json | null
          before: Json | null
          created_at: string
          entity_id: string | null
          entity_type: string
          id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          after?: Json | null
          before?: Json | null
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          after?: Json | null
          before?: Json | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: string
        }
        Relationships: []
      }
      monetization_balances: {
        Row: {
          available_cents: number
          created_at: string
          id: string
          last_earning_at: string | null
          lifetime_artist_cents: number
          lifetime_gross_cents: number
          paid_cents: number
          pending_cents: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          available_cents?: number
          created_at?: string
          id?: string
          last_earning_at?: string | null
          lifetime_artist_cents?: number
          lifetime_gross_cents?: number
          paid_cents?: number
          pending_cents?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          available_cents?: number
          created_at?: string
          id?: string
          last_earning_at?: string | null
          lifetime_artist_cents?: number
          lifetime_gross_cents?: number
          paid_cents?: number
          pending_cents?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      monetization_earnings: {
        Row: {
          artist_cents: number
          artist_share_percent: number
          created_at: string
          gross_cents: number
          id: string
          import_id: string | null
          period_end: string
          period_start: string
          platform_cents: number
          provider: Database["public"]["Enums"]["monetization_provider"]
          reversal_of: string | null
          source_note: string | null
          status: Database["public"]["Enums"]["monetization_earning_status"]
          updated_at: string
          user_id: string
          zone_id_snapshot: string | null
          zone_uuid: string | null
        }
        ComputedFields: never
        Insert: {
          artist_cents: number
          artist_share_percent: number
          created_at?: string
          gross_cents: number
          id?: string
          import_id?: string | null
          period_end: string
          period_start: string
          platform_cents: number
          provider?: Database["public"]["Enums"]["monetization_provider"]
          reversal_of?: string | null
          source_note?: string | null
          status?: Database["public"]["Enums"]["monetization_earning_status"]
          updated_at?: string
          user_id: string
          zone_id_snapshot?: string | null
          zone_uuid?: string | null
        }
        Update: {
          artist_cents?: number
          artist_share_percent?: number
          created_at?: string
          gross_cents?: number
          id?: string
          import_id?: string | null
          period_end?: string
          period_start?: string
          platform_cents?: number
          provider?: Database["public"]["Enums"]["monetization_provider"]
          reversal_of?: string | null
          source_note?: string | null
          status?: Database["public"]["Enums"]["monetization_earning_status"]
          updated_at?: string
          user_id?: string
          zone_id_snapshot?: string | null
          zone_uuid?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "monetization_earnings_import_id_fkey"
            columns: ["import_id"]
            isOneToOne: false
            referencedRelation: "monetization_revenue_imports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "monetization_earnings_reversal_of_fkey"
            columns: ["reversal_of"]
            isOneToOne: false
            referencedRelation: "monetization_earnings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "monetization_earnings_zone_uuid_fkey"
            columns: ["zone_uuid"]
            isOneToOne: false
            referencedRelation: "monetization_zones"
            referencedColumns: ["id"]
          },
        ]
      }
      monetization_revenue_imports: {
        Row: {
          created_at: string
          gross_cents_total: number
          id: string
          imported_by: string | null
          matched_row_count: number
          notes: string | null
          period_end: string
          period_start: string
          processed_at: string | null
          provider: Database["public"]["Enums"]["monetization_provider"]
          reversal_of: string | null
          reversed_at: string | null
          row_count: number
          source: string
          status: Database["public"]["Enums"]["monetization_import_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          gross_cents_total?: number
          id?: string
          imported_by?: string | null
          matched_row_count?: number
          notes?: string | null
          period_end: string
          period_start: string
          processed_at?: string | null
          provider?: Database["public"]["Enums"]["monetization_provider"]
          reversal_of?: string | null
          reversed_at?: string | null
          row_count?: number
          source?: string
          status?: Database["public"]["Enums"]["monetization_import_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          gross_cents_total?: number
          id?: string
          imported_by?: string | null
          matched_row_count?: number
          notes?: string | null
          period_end?: string
          period_start?: string
          processed_at?: string | null
          provider?: Database["public"]["Enums"]["monetization_provider"]
          reversal_of?: string | null
          reversed_at?: string | null
          row_count?: number
          source?: string
          status?: Database["public"]["Enums"]["monetization_import_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "monetization_revenue_imports_reversal_of_fkey"
            columns: ["reversal_of"]
            isOneToOne: false
            referencedRelation: "monetization_revenue_imports"
            referencedColumns: ["id"]
          },
        ]
      }
      monetization_settings: {
        Row: {
          artist_share_percent: number
          created_at: string
          early_access_limit: number
          id: string
          platform_share_percent: number
          provider_default: Database["public"]["Enums"]["monetization_provider"]
          singleton: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          artist_share_percent?: number
          created_at?: string
          early_access_limit?: number
          id?: string
          platform_share_percent?: number
          provider_default?: Database["public"]["Enums"]["monetization_provider"]
          singleton?: boolean
          updated_at?: string
        }
        Update: {
          artist_share_percent?: number
          created_at?: string
          early_access_limit?: number
          id?: string
          platform_share_percent?: number
          provider_default?: Database["public"]["Enums"]["monetization_provider"]
          singleton?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      monetization_zone_revenue: {
        Row: {
          created_at: string
          gross_cents: number
          id: string
          import_id: string
          match_status: string
          matched_user_id: string | null
          matched_zone_uuid: string | null
          processed: boolean
          provider: Database["public"]["Enums"]["monetization_provider"]
          updated_at: string
          zone_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          gross_cents: number
          id?: string
          import_id: string
          match_status?: string
          matched_user_id?: string | null
          matched_zone_uuid?: string | null
          processed?: boolean
          provider?: Database["public"]["Enums"]["monetization_provider"]
          updated_at?: string
          zone_id: string
        }
        Update: {
          created_at?: string
          gross_cents?: number
          id?: string
          import_id?: string
          match_status?: string
          matched_user_id?: string | null
          matched_zone_uuid?: string | null
          processed?: boolean
          provider?: Database["public"]["Enums"]["monetization_provider"]
          updated_at?: string
          zone_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "monetization_zone_revenue_import_id_fkey"
            columns: ["import_id"]
            isOneToOne: false
            referencedRelation: "monetization_revenue_imports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "monetization_zone_revenue_matched_zone_uuid_fkey"
            columns: ["matched_zone_uuid"]
            isOneToOne: false
            referencedRelation: "monetization_zones"
            referencedColumns: ["id"]
          },
        ]
      }
      monetization_zones: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          created_at: string
          id: string
          note: string | null
          provider: Database["public"]["Enums"]["monetization_provider"]
          replaced_by_zone_uuid: string | null
          status: Database["public"]["Enums"]["monetization_zone_status"]
          tag_code: string | null
          updated_at: string
          user_id: string
          zone_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          created_at?: string
          id?: string
          note?: string | null
          provider?: Database["public"]["Enums"]["monetization_provider"]
          replaced_by_zone_uuid?: string | null
          status?: Database["public"]["Enums"]["monetization_zone_status"]
          tag_code?: string | null
          updated_at?: string
          user_id: string
          zone_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          created_at?: string
          id?: string
          note?: string | null
          provider?: Database["public"]["Enums"]["monetization_provider"]
          replaced_by_zone_uuid?: string | null
          status?: Database["public"]["Enums"]["monetization_zone_status"]
          tag_code?: string | null
          updated_at?: string
          user_id?: string
          zone_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "monetization_zones_replaced_by_zone_uuid_fkey"
            columns: ["replaced_by_zone_uuid"]
            isOneToOne: false
            referencedRelation: "monetization_zones"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_deliveries: {
        Row: {
          channel: string
          created_at: string
          error_message: string | null
          id: string
          notification_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          channel?: string
          created_at?: string
          error_message?: string | null
          id?: string
          notification_id: string
          status: string
        }
        Update: {
          channel?: string
          created_at?: string
          error_message?: string | null
          id?: string
          notification_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_deliveries_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: false
            referencedRelation: "notifications"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_preferences: {
        Row: {
          created_at: string
          email_earnings_updates: boolean
          email_monetization_status: boolean
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email_earnings_updates?: boolean
          email_monetization_status?: boolean
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email_earnings_updates?: boolean
          email_monetization_status?: boolean
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          link: string | null
          message: string
          read_at: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          link?: string | null
          message: string
          read_at?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          link?: string | null
          message?: string
          read_at?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      platform_links: {
        Row: {
          created_at: string
          display_order: number | null
          fanlink_id: string
          id: string
          is_active: boolean | null
          platform_name: string
          platform_url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number | null
          fanlink_id: string
          id?: string
          is_active?: boolean | null
          platform_name: string
          platform_url: string
        }
        Update: {
          created_at?: string
          display_order?: number | null
          fanlink_id?: string
          id?: string
          is_active?: boolean | null
          platform_name?: string
          platform_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "platform_links_fanlink_id_fkey"
            columns: ["fanlink_id"]
            isOneToOne: false
            referencedRelation: "fanlinks"
            referencedColumns: ["id"]
          },
        ]
      }
      pre_save_actions: {
        Row: {
          action_type: string
          artist_followed: boolean
          artist_followed_at: string | null
          city: string | null
          completed: boolean | null
          country: string | null
          created_at: string
          email: string | null
          email_sent: boolean
          email_sent_at: string | null
          fan_email: string | null
          fan_id: string | null
          fan_name: string | null
          id: string
          last_error: string | null
          library_saved: boolean | null
          library_saved_at: string | null
          playlist_added: boolean
          playlist_added_at: string | null
          playlist_selection_expires_at: string | null
          playlist_selection_token_hash: string | null
          pre_save_id: string
          selected_playlist_id: string | null
          spotify_access_token: string | null
          spotify_refresh_token: string | null
          spotify_retry_after: string | null
          spotify_user_id: string | null
          token_expires_at: string | null
        }
        ComputedFields: never
        Insert: {
          action_type: string
          artist_followed?: boolean
          artist_followed_at?: string | null
          city?: string | null
          completed?: boolean | null
          country?: string | null
          created_at?: string
          email?: string | null
          email_sent?: boolean
          email_sent_at?: string | null
          fan_email?: string | null
          fan_id?: string | null
          fan_name?: string | null
          id?: string
          last_error?: string | null
          library_saved?: boolean | null
          library_saved_at?: string | null
          playlist_added?: boolean
          playlist_added_at?: string | null
          playlist_selection_expires_at?: string | null
          playlist_selection_token_hash?: string | null
          pre_save_id: string
          selected_playlist_id?: string | null
          spotify_access_token?: string | null
          spotify_refresh_token?: string | null
          spotify_retry_after?: string | null
          spotify_user_id?: string | null
          token_expires_at?: string | null
        }
        Update: {
          action_type?: string
          artist_followed?: boolean
          artist_followed_at?: string | null
          city?: string | null
          completed?: boolean | null
          country?: string | null
          created_at?: string
          email?: string | null
          email_sent?: boolean
          email_sent_at?: string | null
          fan_email?: string | null
          fan_id?: string | null
          fan_name?: string | null
          id?: string
          last_error?: string | null
          library_saved?: boolean | null
          library_saved_at?: string | null
          playlist_added?: boolean
          playlist_added_at?: string | null
          playlist_selection_expires_at?: string | null
          playlist_selection_token_hash?: string | null
          pre_save_id?: string
          selected_playlist_id?: string | null
          spotify_access_token?: string | null
          spotify_refresh_token?: string | null
          spotify_retry_after?: string | null
          spotify_user_id?: string | null
          token_expires_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pre_save_actions_pre_save_id_fkey"
            columns: ["pre_save_id"]
            isOneToOne: false
            referencedRelation: "pre_saves"
            referencedColumns: ["id"]
          },
        ]
      }
      pre_save_themes: {
        Row: {
          accent_color: string
          artist_image_url: string | null
          background_color: string
          background_image_url: string | null
          button_color: string
          countdown_enabled: boolean
          created_at: string
          cta_text: string
          font_family: string
          hero_image_url: string | null
          id: string
          layout_style: string
          logo_url: string | null
          pre_save_id: string
          section_order: NonNullable<Json>
          text_color: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accent_color?: string
          artist_image_url?: string | null
          background_color?: string
          background_image_url?: string | null
          button_color?: string
          countdown_enabled?: boolean
          created_at?: string
          cta_text?: string
          font_family?: string
          hero_image_url?: string | null
          id?: string
          layout_style?: string
          logo_url?: string | null
          pre_save_id: string
          section_order?: NonNullable<Json>
          text_color?: string
          updated_at?: string
        }
        Update: {
          accent_color?: string
          artist_image_url?: string | null
          background_color?: string
          background_image_url?: string | null
          button_color?: string
          countdown_enabled?: boolean
          created_at?: string
          cta_text?: string
          font_family?: string
          hero_image_url?: string | null
          id?: string
          layout_style?: string
          logo_url?: string | null
          pre_save_id?: string
          section_order?: NonNullable<Json>
          text_color?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pre_save_themes_pre_save_id_fkey"
            columns: ["pre_save_id"]
            isOneToOne: true
            referencedRelation: "pre_saves"
            referencedColumns: ["id"]
          },
        ]
      }
      pre_saves: {
        Row: {
          album_title: string | null
          apple_music_resolved: boolean | null
          apple_music_url: string | null
          artist: string
          artist_slug: string
          artwork_url: string | null
          auto_add_to_playlist: boolean
          auto_follow_artist: boolean
          created_at: string
          description: string | null
          google_analytics_id: string | null
          id: string
          is_active: boolean | null
          is_released: boolean | null
          isrc: string | null
          links_resolved: boolean | null
          meta_pixel_id: string | null
          playlist_id: string | null
          preview_audio_url: string | null
          preview_end: number | null
          preview_start: number | null
          release_date: string | null
          send_release_email: boolean
          slug: string
          spotify_album_id: string | null
          spotify_artist_id: string | null
          spotify_uri: string | null
          target_fanlink_id: string | null
          theme_accent_color: string | null
          theme_bg_color: string | null
          theme_bg_image_url: string | null
          theme_button_color: string | null
          theme_button_text_color: string | null
          theme_countdown_enabled: boolean
          theme_cta_text: string | null
          theme_font_family: string | null
          theme_hero_image_url: string | null
          theme_layout: string
          theme_text_color: string | null
          tiktok_pixel_id: string | null
          title: string
          upc: string | null
          updated_at: string
          user_id: string
          waveform_data: Json | null
        }
        ComputedFields: never
        Insert: {
          album_title?: string | null
          apple_music_resolved?: boolean | null
          apple_music_url?: string | null
          artist: string
          artist_slug: string
          artwork_url?: string | null
          auto_add_to_playlist?: boolean
          auto_follow_artist?: boolean
          created_at?: string
          description?: string | null
          google_analytics_id?: string | null
          id?: string
          is_active?: boolean | null
          is_released?: boolean | null
          isrc?: string | null
          links_resolved?: boolean | null
          meta_pixel_id?: string | null
          playlist_id?: string | null
          preview_audio_url?: string | null
          preview_end?: number | null
          preview_start?: number | null
          release_date?: string | null
          send_release_email?: boolean
          slug: string
          spotify_album_id?: string | null
          spotify_artist_id?: string | null
          spotify_uri?: string | null
          target_fanlink_id?: string | null
          theme_accent_color?: string | null
          theme_bg_color?: string | null
          theme_bg_image_url?: string | null
          theme_button_color?: string | null
          theme_button_text_color?: string | null
          theme_countdown_enabled?: boolean
          theme_cta_text?: string | null
          theme_font_family?: string | null
          theme_hero_image_url?: string | null
          theme_layout?: string
          theme_text_color?: string | null
          tiktok_pixel_id?: string | null
          title: string
          upc?: string | null
          updated_at?: string
          user_id: string
          waveform_data?: Json | null
        }
        Update: {
          album_title?: string | null
          apple_music_resolved?: boolean | null
          apple_music_url?: string | null
          artist?: string
          artist_slug?: string
          artwork_url?: string | null
          auto_add_to_playlist?: boolean
          auto_follow_artist?: boolean
          created_at?: string
          description?: string | null
          google_analytics_id?: string | null
          id?: string
          is_active?: boolean | null
          is_released?: boolean | null
          isrc?: string | null
          links_resolved?: boolean | null
          meta_pixel_id?: string | null
          playlist_id?: string | null
          preview_audio_url?: string | null
          preview_end?: number | null
          preview_start?: number | null
          release_date?: string | null
          send_release_email?: boolean
          slug?: string
          spotify_album_id?: string | null
          spotify_artist_id?: string | null
          spotify_uri?: string | null
          target_fanlink_id?: string | null
          theme_accent_color?: string | null
          theme_bg_color?: string | null
          theme_bg_image_url?: string | null
          theme_button_color?: string | null
          theme_button_text_color?: string | null
          theme_countdown_enabled?: boolean
          theme_cta_text?: string | null
          theme_font_family?: string | null
          theme_hero_image_url?: string | null
          theme_layout?: string
          theme_text_color?: string | null
          tiktok_pixel_id?: string | null
          title?: string
          upc?: string | null
          updated_at?: string
          user_id?: string
          waveform_data?: Json | null
        }
        Relationships: []
      }
      presave_fans: {
        Row: {
          created_at: string
          email: string
          id: string
          name: string
          notification_sent: boolean | null
          pre_save_id: string
          spotify_email: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          name: string
          notification_sent?: boolean | null
          pre_save_id: string
          spotify_email?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          name?: string
          notification_sent?: boolean | null
          pre_save_id?: string
          spotify_email?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "presave_fans_pre_save_id_fkey"
            columns: ["pre_save_id"]
            isOneToOne: false
            referencedRelation: "pre_saves"
            referencedColumns: ["id"]
          },
        ]
      }
      presave_notifications: {
        Row: {
          email: string
          error_message: string | null
          fan_id: string
          id: string
          pre_save_id: string
          sent_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          email: string
          error_message?: string | null
          fan_id: string
          id?: string
          pre_save_id: string
          sent_at?: string
          status?: string
        }
        Update: {
          email?: string
          error_message?: string | null
          fan_id?: string
          id?: string
          pre_save_id?: string
          sent_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "presave_notifications_fan_id_fkey"
            columns: ["fan_id"]
            isOneToOne: false
            referencedRelation: "presave_fans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presave_notifications_pre_save_id_fkey"
            columns: ["pre_save_id"]
            isOneToOne: false
            referencedRelation: "pre_saves"
            referencedColumns: ["id"]
          },
        ]
      }
      presave_page_views: {
        Row: {
          id: string
          pre_save_id: string
          viewed_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          pre_save_id: string
          viewed_at?: string
          visitor_id: string
        }
        Update: {
          id?: string
          pre_save_id?: string
          viewed_at?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "presave_page_views_pre_save_id_fkey"
            columns: ["pre_save_id"]
            isOneToOne: false
            referencedRelation: "pre_saves"
            referencedColumns: ["id"]
          },
        ]
      }
      presave_streaming_links: {
        Row: {
          action_type: string
          created_at: string
          display_order: number | null
          id: string
          platform_name: string
          platform_url: string
          pre_save_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          action_type?: string
          created_at?: string
          display_order?: number | null
          id?: string
          platform_name: string
          platform_url: string
          pre_save_id: string
          updated_at?: string
        }
        Update: {
          action_type?: string
          created_at?: string
          display_order?: number | null
          id?: string
          platform_name?: string
          platform_url?: string
          pre_save_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "presave_streaming_links_pre_save_id_fkey"
            columns: ["pre_save_id"]
            isOneToOne: false
            referencedRelation: "pre_saves"
            referencedColumns: ["id"]
          },
        ]
      }
      presave_worker_locks: {
        Row: {
          expires_at: string
          name: string
          owner: string
        }
        ComputedFields: never
        Insert: {
          expires_at: string
          name: string
          owner: string
        }
        Update: {
          expires_at?: string
          name?: string
          owner?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          id: string
          malpinoh_artist_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          malpinoh_artist_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          malpinoh_artist_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      releases: {
        Row: {
          amazon_release_url: string | null
          apple_release_url: string | null
          artist_name: string
          artwork: string | null
          audiomack_release_url: string | null
          boomplay_release_url: string | null
          created_at: string
          deezer_release_url: string | null
          fanlink_id: string | null
          id: string
          release_date: string | null
          release_title: string
          release_type: string
          spotify_release_url: string | null
          tidal_release_url: string | null
          upc: string | null
          updated_at: string
          user_id: string
          youtube_release_url: string | null
        }
        ComputedFields: never
        Insert: {
          amazon_release_url?: string | null
          apple_release_url?: string | null
          artist_name: string
          artwork?: string | null
          audiomack_release_url?: string | null
          boomplay_release_url?: string | null
          created_at?: string
          deezer_release_url?: string | null
          fanlink_id?: string | null
          id?: string
          release_date?: string | null
          release_title: string
          release_type?: string
          spotify_release_url?: string | null
          tidal_release_url?: string | null
          upc?: string | null
          updated_at?: string
          user_id: string
          youtube_release_url?: string | null
        }
        Update: {
          amazon_release_url?: string | null
          apple_release_url?: string | null
          artist_name?: string
          artwork?: string | null
          audiomack_release_url?: string | null
          boomplay_release_url?: string | null
          created_at?: string
          deezer_release_url?: string | null
          fanlink_id?: string | null
          id?: string
          release_date?: string | null
          release_title?: string
          release_type?: string
          spotify_release_url?: string | null
          tidal_release_url?: string | null
          upc?: string | null
          updated_at?: string
          user_id?: string
          youtube_release_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "releases_fanlink_id_fkey"
            columns: ["fanlink_id"]
            isOneToOne: false
            referencedRelation: "fanlinks"
            referencedColumns: ["id"]
          },
        ]
      }
      tracks: {
        Row: {
          amazon_track_url: string | null
          apple_track_url: string | null
          audiomack_track_url: string | null
          boomplay_track_url: string | null
          created_at: string
          deezer_track_url: string | null
          duration_ms: number | null
          id: string
          isrc: string | null
          release_id: string
          spotify_track_url: string | null
          tidal_track_url: string | null
          track_number: number | null
          track_title: string
          updated_at: string
          youtube_track_url: string | null
        }
        ComputedFields: never
        Insert: {
          amazon_track_url?: string | null
          apple_track_url?: string | null
          audiomack_track_url?: string | null
          boomplay_track_url?: string | null
          created_at?: string
          deezer_track_url?: string | null
          duration_ms?: number | null
          id?: string
          isrc?: string | null
          release_id: string
          spotify_track_url?: string | null
          tidal_track_url?: string | null
          track_number?: number | null
          track_title: string
          updated_at?: string
          youtube_track_url?: string | null
        }
        Update: {
          amazon_track_url?: string | null
          apple_track_url?: string | null
          audiomack_track_url?: string | null
          boomplay_track_url?: string | null
          created_at?: string
          deezer_track_url?: string | null
          duration_ms?: number | null
          id?: string
          isrc?: string | null
          release_id?: string
          spotify_track_url?: string | null
          tidal_track_url?: string | null
          track_number?: number | null
          track_title?: string
          updated_at?: string
          youtube_track_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tracks_release_id_fkey"
            columns: ["release_id"]
            isOneToOne: false
            referencedRelation: "releases"
            referencedColumns: ["id"]
          },
        ]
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      apply_for_monetization: {
        Args: {
          _provider?: Database["public"]["Enums"]["monetization_provider"]
        }
        Returns: {
          applied_at: string
          created_at: string
          early_access: boolean
          id: string
          provider: Database["public"]["Enums"]["monetization_provider"]
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["monetization_application_status"]
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "monetization_applications"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      assign_monetization_zone:
        | {
            Args: {
              _note?: string
              _provider?: Database["public"]["Enums"]["monetization_provider"]
              _user_id: string
              _zone_id: string
            }
            Returns: {
              assigned_at: string
              assigned_by: string | null
              created_at: string
              id: string
              note: string | null
              provider: Database["public"]["Enums"]["monetization_provider"]
              replaced_by_zone_uuid: string | null
              status: Database["public"]["Enums"]["monetization_zone_status"]
              tag_code: string | null
              updated_at: string
              user_id: string
              zone_id: string
            }
            SetofOptions: {
              from: "*"
              to: "monetization_zones"
              isOneToOne: true
              isSetofReturn: false
            }
          }
        | {
            Args: {
              _note?: string
              _provider?: Database["public"]["Enums"]["monetization_provider"]
              _tag_code?: string
              _user_id: string
              _zone_id: string
            }
            Returns: {
              assigned_at: string
              assigned_by: string | null
              created_at: string
              id: string
              note: string | null
              provider: Database["public"]["Enums"]["monetization_provider"]
              replaced_by_zone_uuid: string | null
              status: Database["public"]["Enums"]["monetization_zone_status"]
              tag_code: string | null
              updated_at: string
              user_id: string
              zone_id: string
            }
            SetofOptions: {
              from: "*"
              to: "monetization_zones"
              isOneToOne: true
              isSetofReturn: false
            }
          }
      claim_presave_worker: { Args: { _owner: string }; Returns: boolean }
      create_monetization_import: {
        Args: {
          _notes?: string
          _period_end: string
          _period_start: string
          _provider: Database["public"]["Enums"]["monetization_provider"]
          _rows: Json
          _source?: string
        }
        Returns: string
      }
      delete_monetization_import: {
        Args: { _import_id: string }
        Returns: undefined
      }
      get_campaign_timeseries: {
        Args: { _start: string; _user_id: string }
        Returns: {
          clicks: number
          day: string
          fans: number
          platform_clicks: number
          presaves: number
          views: number
        }[]
      }
      get_campaign_totals: {
        Args: { _start: string; _user_id: string }
        Returns: {
          total_clicks: number
          total_fans: number
          total_platform_clicks: number
          total_presaves: number
          total_views: number
        }[]
      }
      get_click_dimensions: {
        Args: { _start: string; _user_id: string }
        Returns: {
          count: number
          dimension: string
          value: string
        }[]
      }
      get_fanlink_breakdown: {
        Args: { _start: string; _user_id: string }
        Returns: {
          clicks: number
          fanlink_id: string
          fans: number
          platform_clicks: number
          views: number
        }[]
      }
      get_monetization_overview: {
        Args: Record<PropertyKey, never>
        Returns: {
          active_zones: number
          approved_artists: number
          artist_share_percent: number
          early_access_limit: number
          pending_applications: number
          total_artist_cents: number
          total_gross_cents: number
          total_platform_cents: number
          unmatched_rows: number
        }[]
      }
      get_monetization_tag: {
        Args: { _user_id: string }
        Returns: {
          provider: string
          tag_code: string
          zone_id: string
        }[]
      }
      get_my_monetization_summary: {
        Args: Record<PropertyKey, never>
        Returns: {
          applied_at: string
          artist_share_percent: number
          available_cents: number
          early_access: boolean
          early_access_slots_left: number
          has_zone: boolean
          lifetime_artist_cents: number
          lifetime_gross_cents: number
          paid_cents: number
          pending_cents: number
          provider: string
          reviewed_at: string
          status: string
        }[]
      }
      get_presave_breakdown: {
        Args: { _start: string; _user_id: string }
        Returns: {
          actions: number
          pre_save_id: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_monetization_enabled_for_user: {
        Args: { _user_id: string }
        Returns: boolean
      }
      list_monetization_artists: {
        Args: Record<PropertyKey, never>
        Returns: {
          application_status: string
          applied_at: string
          available_cents: number
          display_name: string
          early_access: boolean
          full_name: string
          lifetime_artist_cents: number
          tag_code: string
          user_id: string
          username: string
          zone_id: string
          zone_uuid: string
        }[]
      }
      list_notification_activity: {
        Args: { _limit?: number }
        Returns: {
          created_at: string
          email_error: string
          email_status: string
          full_name: string
          id: string
          message: string
          read_at: string
          title: string
          type: string
          user_id: string
        }[]
      }
      mark_notifications_read: { Args: { _ids?: string[] }; Returns: number }
      monetization_log: {
        Args: {
          _action: string
          _after: Json
          _before: Json
          _entity_id: string
          _entity_type: string
        }
        Returns: undefined
      }
      notify_user: {
        Args: {
          _link?: string
          _message: string
          _title: string
          _type: string
          _user_id: string
        }
        Returns: string
      }
      process_monetization_import: {
        Args: { _import_id: string }
        Returns: Json
      }
      recompute_monetization_balance: {
        Args: { _user_id: string }
        Returns: undefined
      }
      release_presave_worker: { Args: { _owner: string }; Returns: undefined }
      rematch_monetization_import: {
        Args: { _import_id: string }
        Returns: undefined
      }
      reverse_monetization_import: {
        Args: { _import_id: string }
        Returns: Json
      }
      revoke_monetization_zone: {
        Args: { _zone_uuid: string }
        Returns: undefined
      }
      set_monetization_application_status: {
        Args: {
          _application_id: string
          _note?: string
          _status: Database["public"]["Enums"]["monetization_application_status"]
        }
        Returns: {
          applied_at: string
          created_at: string
          early_access: boolean
          id: string
          provider: Database["public"]["Enums"]["monetization_provider"]
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["monetization_application_status"]
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "monetization_applications"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_monetization_zone_tag: {
        Args: { _tag_code: string; _zone_uuid: string }
        Returns: {
          assigned_at: string
          assigned_by: string | null
          created_at: string
          id: string
          note: string | null
          provider: Database["public"]["Enums"]["monetization_provider"]
          replaced_by_zone_uuid: string | null
          status: Database["public"]["Enums"]["monetization_zone_status"]
          tag_code: string | null
          updated_at: string
          user_id: string
          zone_id: string
        }
        SetofOptions: {
          from: "*"
          to: "monetization_zones"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      update_monetization_settings: {
        Args: { _artist_share_percent: number; _early_access_limit: number }
        Returns: {
          artist_share_percent: number
          created_at: string
          early_access_limit: number
          id: string
          platform_share_percent: number
          provider_default: Database["public"]["Enums"]["monetization_provider"]
          singleton: boolean
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "monetization_settings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      valid_fanlink_destination: {
        Args: { _content_type: string; _platform: string; _url: string }
        Returns: boolean
      }
      withdraw_monetization_application: {
        Args: {
          _provider?: Database["public"]["Enums"]["monetization_provider"]
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "user"
      monetization_application_status:
        | "pending"
        | "approved"
        | "rejected"
        | "suspended"
        | "withdrawn"
      monetization_earning_status: "pending" | "available" | "paid" | "reversed"
      monetization_import_status:
        | "draft"
        | "processing"
        | "processed"
        | "failed"
        | "reversed"
      monetization_provider: "monetag" | "house_ads"
      monetization_zone_status: "active" | "replaced" | "revoked"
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
      monetization_application_status: [
        "pending",
        "approved",
        "rejected",
        "suspended",
        "withdrawn",
      ],
      monetization_earning_status: ["pending", "available", "paid", "reversed"],
      monetization_import_status: [
        "draft",
        "processing",
        "processed",
        "failed",
        "reversed",
      ],
      monetization_provider: ["monetag", "house_ads"],
      monetization_zone_status: ["active", "replaced", "revoked"],
    },
  },
} as const
