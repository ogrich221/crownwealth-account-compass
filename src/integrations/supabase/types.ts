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
      accounts: {
        Row: {
          account_number: string
          account_type: string
          balance_cents: number
          created_at: string
          currency: string
          id: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_number: string
          account_type?: string
          balance_cents?: number
          created_at?: string
          currency?: string
          id?: string
          status?: string
          user_id: string
        }
        Update: {
          account_number?: string
          account_type?: string
          balance_cents?: number
          created_at?: string
          currency?: string
          id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "accounts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      articles: {
        Row: {
          body: string
          category: string
          created_at: string
          excerpt: string
          id: string
          image_url: string | null
          published: boolean
          title: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          category?: string
          created_at?: string
          excerpt?: string
          id?: string
          image_url?: string | null
          published?: boolean
          title: string
        }
        Update: {
          body?: string
          category?: string
          created_at?: string
          excerpt?: string
          id?: string
          image_url?: string | null
          published?: boolean
          title?: string
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string
          created_at: string
          details: NonNullable<Json>
          entity: string
          entity_id: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id: string
          created_at?: string
          details?: NonNullable<Json>
          entity: string
          entity_id?: string | null
          id?: string
        }
        Update: {
          action?: string
          actor_id?: string
          created_at?: string
          details?: NonNullable<Json>
          entity?: string
          entity_id?: string | null
          id?: string
        }
        Relationships: []
      }
      bill_categories: {
        Row: {
          created_at: string
          enabled: boolean
          field_label: string
          icon: string
          id: string
          name: string
          sort: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enabled?: boolean
          field_label?: string
          icon?: string
          id?: string
          name: string
          sort?: number
        }
        Update: {
          created_at?: string
          enabled?: boolean
          field_label?: string
          icon?: string
          id?: string
          name?: string
          sort?: number
        }
        Relationships: []
      }
      card_designs: {
        Row: {
          created_at: string
          enabled: boolean
          features: string[]
          id: string
          name: string
          sort: number
          style: string
          tagline: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enabled?: boolean
          features?: string[]
          id?: string
          name: string
          sort?: number
          style?: string
          tagline?: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          features?: string[]
          id?: string
          name?: string
          sort?: number
          style?: string
          tagline?: string
        }
        Relationships: []
      }
      card_requests: {
        Row: {
          created_at: string
          design: string
          id: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          design: string
          id?: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          design?: string
          id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "card_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      faqs: {
        Row: {
          answer: string
          created_at: string
          id: string
          question: string
          sort: number
        }
        ComputedFields: never
        Insert: {
          answer?: string
          created_at?: string
          id?: string
          question: string
          sort?: number
        }
        Update: {
          answer?: string
          created_at?: string
          id?: string
          question?: string
          sort?: number
        }
        Relationships: []
      }
      features: {
        Row: {
          created_at: string
          description: string
          icon: string
          id: string
          sort: number
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          icon?: string
          id?: string
          sort?: number
          title: string
        }
        Update: {
          created_at?: string
          description?: string
          icon?: string
          id?: string
          sort?: number
          title?: string
        }
        Relationships: []
      }
      pricing_plans: {
        Row: {
          benefits: string[]
          card_fee: string
          created_at: string
          eligibility: string
          highlighted: boolean
          id: string
          limits: string
          monthly_fee_cents: number
          name: string
          per_transaction_limit_cents: number
          sort: number
          transfer_fee: string
        }
        ComputedFields: never
        Insert: {
          benefits?: string[]
          card_fee?: string
          created_at?: string
          eligibility?: string
          highlighted?: boolean
          id?: string
          limits?: string
          monthly_fee_cents?: number
          name: string
          per_transaction_limit_cents?: number
          sort?: number
          transfer_fee?: string
        }
        Update: {
          benefits?: string[]
          card_fee?: string
          created_at?: string
          eligibility?: string
          highlighted?: boolean
          id?: string
          limits?: string
          monthly_fee_cents?: number
          name?: string
          per_transaction_limit_cents?: number
          sort?: number
          transfer_fee?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          address: string | null
          avatar_path: string | null
          country: string | null
          created_at: string
          date_of_birth: string | null
          email: string | null
          full_name: string | null
          has_pin: boolean
          id: string
          id_type: string | null
          phone: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          avatar_path?: string | null
          country?: string | null
          created_at?: string
          date_of_birth?: string | null
          email?: string | null
          full_name?: string | null
          has_pin?: boolean
          id: string
          id_type?: string | null
          phone?: string | null
          status?: string
        }
        Update: {
          address?: string | null
          avatar_path?: string | null
          country?: string | null
          created_at?: string
          date_of_birth?: string | null
          email?: string | null
          full_name?: string | null
          has_pin?: boolean
          id?: string
          id_type?: string | null
          phone?: string | null
          status?: string
        }
        Relationships: []
      }
      savings_goals: {
        Row: {
          created_at: string
          id: string
          name: string
          saved_cents: number
          target_cents: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          saved_cents?: number
          target_cents: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          saved_cents?: number
          target_cents?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "savings_goals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      site_content: {
        Row: {
          created_at: string
          id: string
          key: string
          value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          key: string
          value?: string
        }
        Update: {
          created_at?: string
          id?: string
          key?: string
          value?: string
        }
        Relationships: []
      }
      site_stats: {
        Row: {
          created_at: string
          id: string
          label: string
          note: string
          sort: number
          value: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          label: string
          note?: string
          sort?: number
          value?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          label?: string
          note?: string
          sort?: number
          value?: string | null
        }
        Relationships: []
      }
      support_requests: {
        Row: {
          created_at: string
          id: string
          message: string
          reply: string | null
          status: string
          subject: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message: string
          reply?: string | null
          status?: string
          subject: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          reply?: string | null
          status?: string
          subject?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      transactions: {
        Row: {
          account_id: string
          admin_note: string | null
          amount_cents: number
          counterparty: string | null
          created_at: string
          description: string
          id: string
          kind: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          user_id: string
          wire_details: Json | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          admin_note?: string | null
          amount_cents: number
          counterparty?: string | null
          created_at?: string
          description?: string
          id?: string
          kind: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_id: string
          wire_details?: Json | null
        }
        Update: {
          account_id?: string
          admin_note?: string | null
          amount_cents?: number
          counterparty?: string | null
          created_at?: string
          description?: string
          id?: string
          kind?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_id?: string
          wire_details?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "transactions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      translations: {
        Row: {
          created_at: string
          lang: string
          source: string
          source_hash: string
          text: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          lang: string
          source: string
          source_hash?: never
          text: string
        }
        Update: {
          created_at?: string
          lang?: string
          source?: string
          source_hash?: never
          text?: string
        }
        Relationships: []
      }
      user_pins: {
        Row: {
          failed_attempts: number
          locked_until: string | null
          pin_hash: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          failed_attempts?: number
          locked_until?: string | null
          pin_hash: string
          updated_at?: string
          user_id: string
        }
        Update: {
          failed_attempts?: number
          locked_until?: string | null
          pin_hash?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_pins_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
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
      _check_pin: { Args: { _pin: string; _uid: string }; Returns: string }
      _held_cents: { Args: { _account: string }; Returns: number }
      admin_delete_content: {
        Args: { _id: string; _table: string }
        Returns: undefined
      }
      admin_list_content: { Args: { _table: string }; Returns: Json }
      admin_review_transaction: {
        Args: { _action: string; _id: string; _note?: string }
        Returns: undefined
      }
      admin_save_content: {
        Args: { _data: Json; _id?: string; _table: string }
        Returns: undefined
      }
      admin_set_customer_status: {
        Args: { _status: string; _user_id: string }
        Returns: undefined
      }
      can_view_banking: { Args: Record<PropertyKey, never>; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_active_customer: { Args: Record<PropertyKey, never>; Returns: boolean }
      request_transaction: {
        Args: {
          _amount_cents: number
          _counterparty: string
          _description: string
          _kind: string
          _pin: string
        }
        Returns: Json
      }
      request_wire_transfer: {
        Args: {
          _account: string
          _amount_cents: number
          _bank_address: string
          _bank_name: string
          _country: string
          _description: string
          _pin: string
          _recipient_name: string
          _swift: string
        }
        Returns: Json
      }
      set_pin: { Args: { _current_pin?: string; _pin: string }; Returns: Json }
      submit_application: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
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
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
