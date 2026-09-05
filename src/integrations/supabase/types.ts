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
    PostgrestVersion: "14.5"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      activity_entries: {
        Row: {
          created_at: string
          date: string
          detail: string
          id: string
          label: string
          user_id: string
          vehicle_id: string | null
        }
        Insert: {
          created_at?: string
          date: string
          detail?: string
          id?: string
          label?: string
          user_id: string
          vehicle_id?: string | null
        }
        Update: {
          created_at?: string
          date?: string
          detail?: string
          id?: string
          label?: string
          user_id?: string
          vehicle_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "activity_entries_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      bookings: {
        Row: {
          booking_date: string
          booking_time: string
          created_at: string
          id: string
          maintenance_id: string | null
          notes: string | null
          price: number | null
          provider_id: string | null
          reference: string
          service_type: string
          status: string
          updated_at: string
          user_id: string
          vehicle_id: string
        }
        Insert: {
          booking_date: string
          booking_time?: string
          created_at?: string
          id?: string
          maintenance_id?: string | null
          notes?: string | null
          price?: number | null
          provider_id?: string | null
          reference?: string
          service_type?: string
          status?: string
          updated_at?: string
          user_id: string
          vehicle_id: string
        }
        Update: {
          booking_date?: string
          booking_time?: string
          created_at?: string
          id?: string
          maintenance_id?: string | null
          notes?: string | null
          price?: number | null
          provider_id?: string | null
          reference?: string
          service_type?: string
          status?: string
          updated_at?: string
          user_id?: string
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "service_providers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          created_at: string
          document_type: string
          expires_on: string | null
          file_url: string | null
          id: string
          title: string
          user_id: string
          vehicle_id: string
        }
        Insert: {
          created_at?: string
          document_type?: string
          expires_on?: string | null
          file_url?: string | null
          id?: string
          title?: string
          user_id: string
          vehicle_id: string
        }
        Update: {
          created_at?: string
          document_type?: string
          expires_on?: string | null
          file_url?: string | null
          id?: string
          title?: string
          user_id?: string
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "documents_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      expense_records: {
        Row: {
          amount: number
          category: string
          created_at: string
          date: string
          description: string
          id: string
          user_id: string
          vehicle_id: string
        }
        Insert: {
          amount?: number
          category?: string
          created_at?: string
          date: string
          description?: string
          id?: string
          user_id: string
          vehicle_id: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          date?: string
          description?: string
          id?: string
          user_id?: string
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "expense_records_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      fuel_records: {
        Row: {
          amount: number
          created_at: string
          date: string
          fuel_type: string | null
          id: string
          litres: number
          mileage: number
          price_per_litre: number
          station: string
          user_id: string
          vehicle_id: string
        }
        Insert: {
          amount?: number
          created_at?: string
          date: string
          fuel_type?: string | null
          id?: string
          litres?: number
          mileage?: number
          price_per_litre?: number
          station?: string
          user_id: string
          vehicle_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          date?: string
          fuel_type?: string | null
          id?: string
          litres?: number
          mileage?: number
          price_per_litre?: number
          station?: string
          user_id?: string
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fuel_records_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      garage_state: {
        Row: {
          created_at: string
          selected_vehicle_id: string | null
          state: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          selected_vehicle_id?: string | null
          state?: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          selected_vehicle_id?: string | null
          state?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      maintenance_records: {
        Row: {
          category: string
          completed_date: string | null
          created_at: string
          description: string
          due_date: string | null
          due_mileage: number
          id: string
          interval_km: number
          status: string
          title: string
          updated_at: string
          user_id: string
          vehicle_id: string
        }
        Insert: {
          category?: string
          completed_date?: string | null
          created_at?: string
          description?: string
          due_date?: string | null
          due_mileage?: number
          id?: string
          interval_km?: number
          status?: string
          title?: string
          updated_at?: string
          user_id: string
          vehicle_id: string
        }
        Update: {
          category?: string
          completed_date?: string | null
          created_at?: string
          description?: string
          due_date?: string | null
          due_mileage?: number
          id?: string
          interval_km?: number
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "maintenance_records_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          date: string
          id: string
          read: boolean
          title: string
          tone: string
          user_id: string
          vehicle_id: string | null
        }
        Insert: {
          body?: string
          created_at?: string
          date: string
          id?: string
          read?: boolean
          title?: string
          tone?: string
          user_id: string
          vehicle_id?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          date?: string
          id?: string
          read?: boolean
          title?: string
          tone?: string
          user_id?: string
          vehicle_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notifications_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          city: string
          created_at: string
          email: string
          first_name: string
          id: string
          last_name: string
          onboarded: boolean
          phone: string
          state: string
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          city?: string
          created_at?: string
          email?: string
          first_name?: string
          id: string
          last_name?: string
          onboarded?: boolean
          phone?: string
          state?: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          city?: string
          created_at?: string
          email?: string
          first_name?: string
          id?: string
          last_name?: string
          onboarded?: boolean
          phone?: string
          state?: string
          updated_at?: string
        }
        Relationships: []
      }
      reviews: {
        Row: {
          booking_id: string
          created_at: string
          id: string
          provider_id: string
          rating: number
          review: string
          user_id: string
        }
        Insert: {
          booking_id: string
          created_at?: string
          id?: string
          provider_id: string
          rating: number
          review?: string
          user_id: string
        }
        Update: {
          booking_id?: string
          created_at?: string
          id?: string
          provider_id?: string
          rating?: number
          review?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "service_providers"
            referencedColumns: ["id"]
          },
        ]
      }
      service_providers: {
        Row: {
          address: string
          category: string
          city: string
          completed_jobs: number
          created_at: string
          description: string
          distance_km: number
          email: string | null
          hours: string
          id: string
          latitude: number | null
          logo_url: string | null
          longitude: number | null
          name: string
          phone: string
          price_range: string
          rating: number
          review_count: number
          services: string[]
          slots: string[]
          state: string
          updated_at: string
          verified: boolean
        }
        Insert: {
          address?: string
          category?: string
          city?: string
          completed_jobs?: number
          created_at?: string
          description?: string
          distance_km?: number
          email?: string | null
          hours?: string
          id?: string
          latitude?: number | null
          logo_url?: string | null
          longitude?: number | null
          name: string
          phone?: string
          price_range?: string
          rating?: number
          review_count?: number
          services?: string[]
          slots?: string[]
          state?: string
          updated_at?: string
          verified?: boolean
        }
        Update: {
          address?: string
          category?: string
          city?: string
          completed_jobs?: number
          created_at?: string
          description?: string
          distance_km?: number
          email?: string | null
          hours?: string
          id?: string
          latitude?: number | null
          logo_url?: string | null
          longitude?: number | null
          name?: string
          phone?: string
          price_range?: string
          rating?: number
          review_count?: number
          services?: string[]
          slots?: string[]
          state?: string
          updated_at?: string
          verified?: boolean
        }
        Relationships: []
      }
      service_records: {
        Row: {
          booking_id: string | null
          cost: number | null
          created_at: string
          description: string
          id: string
          mileage: number
          provider_id: string | null
          service_date: string
          service_type: string
          updated_at: string
          user_id: string
          vehicle_id: string
          verification_status: string
          workshop: string | null
        }
        Insert: {
          booking_id?: string | null
          cost?: number | null
          created_at?: string
          description?: string
          id?: string
          mileage?: number
          provider_id?: string | null
          service_date: string
          service_type?: string
          updated_at?: string
          user_id: string
          vehicle_id: string
          verification_status?: string
          workshop?: string | null
        }
        Update: {
          booking_id?: string | null
          cost?: number | null
          created_at?: string
          description?: string
          id?: string
          mileage?: number
          provider_id?: string | null
          service_date?: string
          service_type?: string
          updated_at?: string
          user_id?: string
          vehicle_id?: string
          verification_status?: string
          workshop?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "service_records_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_records_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "service_providers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_records_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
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
      vehicle_shares: {
        Row: {
          created_at: string
          expires_at: string | null
          id: string
          revoked_at: string | null
          token: string
          user_id: string
          vehicle_id: string
        }
        Insert: {
          created_at?: string
          expires_at?: string | null
          id?: string
          revoked_at?: string | null
          token: string
          user_id: string
          vehicle_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          id?: string
          revoked_at?: string | null
          token?: string
          user_id?: string
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vehicle_shares_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      vehicles: {
        Row: {
          color: string | null
          created_at: string
          current_mileage: number
          fuel_type: string
          id: string
          image_url: string | null
          make: string
          model: string
          nickname: string
          owned_since: string | null
          registration_number: string
          transmission: string
          trim: string
          updated_at: string
          user_id: string
          vin: string
          year: number
        }
        Insert: {
          color?: string | null
          created_at?: string
          current_mileage?: number
          fuel_type?: string
          id?: string
          image_url?: string | null
          make?: string
          model?: string
          nickname?: string
          owned_since?: string | null
          registration_number?: string
          transmission?: string
          trim?: string
          updated_at?: string
          user_id: string
          vin?: string
          year?: number
        }
        Update: {
          color?: string | null
          created_at?: string
          current_mileage?: number
          fuel_type?: string
          id?: string
          image_url?: string | null
          make?: string
          model?: string
          nickname?: string
          owned_since?: string | null
          registration_number?: string
          transmission?: string
          trim?: string
          updated_at?: string
          user_id?: string
          vin?: string
          year?: number
        }
        Relationships: []
      }
    }
    Views: {
      public_reviews: {
        Row: {
          created_at: string | null
          id: string | null
          provider_id: string | null
          rating: number | null
          review: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string | null
          provider_id?: string | null
          rating?: number | null
          review?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string | null
          provider_id?: string | null
          rating?: number | null
          review?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reviews_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "service_providers"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      create_passport_share: {
        Args: { p_expires_at?: string; p_vehicle_id: string }
        Returns: {
          created_at: string
          expires_at: string | null
          id: string
          revoked_at: string | null
          token: string
          user_id: string
          vehicle_id: string
        }
        SetofOptions: {
          from: "*"
          to: "vehicle_shares"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      get_shared_passport: { Args: { p_token: string }; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      revoke_passport_share: { Args: { p_vehicle_id: string }; Returns: number }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
