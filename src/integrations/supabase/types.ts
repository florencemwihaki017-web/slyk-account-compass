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
      account_snapshots: {
        Row: {
          balance: number
          closed_pl_today: number
          confirmed_at: string
          created_at: string
          currency: string
          equity: number
          floating_pl: number
          free_margin: number | null
          id: string
          margin_level: number | null
          mode: Database["public"]["Enums"]["trade_mode"]
          trading_account_id: string
          used_margin: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance: number
          closed_pl_today?: number
          confirmed_at: string
          created_at?: string
          currency: string
          equity: number
          floating_pl: number
          free_margin?: number | null
          id?: string
          margin_level?: number | null
          mode: Database["public"]["Enums"]["trade_mode"]
          trading_account_id: string
          used_margin?: number | null
          user_id: string
        }
        Update: {
          balance?: number
          closed_pl_today?: number
          confirmed_at?: string
          created_at?: string
          currency?: string
          equity?: number
          floating_pl?: number
          free_margin?: number | null
          id?: string
          margin_level?: number | null
          mode?: Database["public"]["Enums"]["trade_mode"]
          trading_account_id?: string
          used_margin?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_snapshots_trading_account_id_fkey"
            columns: ["trading_account_id"]
            isOneToOne: false
            referencedRelation: "trading_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_decisions: {
        Row: {
          confidence: number | null
          confidence_calibrated: boolean
          created_at: string
          decision: string
          execution_result: Json | null
          explanation: NonNullable<Json>
          id: string
          market_observation_id: string | null
          mode: Database["public"]["Enums"]["trade_mode"]
          model_version: string
          risk_result: Json | null
          strategy_version_id: string | null
          symbol: string
          timeframe: string
          trading_account_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          confidence?: number | null
          confidence_calibrated?: boolean
          created_at?: string
          decision: string
          execution_result?: Json | null
          explanation: NonNullable<Json>
          id?: string
          market_observation_id?: string | null
          mode: Database["public"]["Enums"]["trade_mode"]
          model_version: string
          risk_result?: Json | null
          strategy_version_id?: string | null
          symbol: string
          timeframe: string
          trading_account_id?: string | null
          user_id: string
        }
        Update: {
          confidence?: number | null
          confidence_calibrated?: boolean
          created_at?: string
          decision?: string
          execution_result?: Json | null
          explanation?: NonNullable<Json>
          id?: string
          market_observation_id?: string | null
          mode?: Database["public"]["Enums"]["trade_mode"]
          model_version?: string
          risk_result?: Json | null
          strategy_version_id?: string | null
          symbol?: string
          timeframe?: string
          trading_account_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_decisions_market_observation_id_fkey"
            columns: ["market_observation_id"]
            isOneToOne: false
            referencedRelation: "market_observations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_decisions_strategy_version_id_fkey"
            columns: ["strategy_version_id"]
            isOneToOne: false
            referencedRelation: "strategy_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_decisions_trading_account_id_fkey"
            columns: ["trading_account_id"]
            isOneToOne: false
            referencedRelation: "trading_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: NonNullable<Json>
          id: number
          target_id: string | null
          target_type: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: never
          target_id?: string | null
          target_type?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: never
          target_id?: string | null
          target_type?: string | null
        }
        Relationships: []
      }
      bot_instances: {
        Row: {
          id: string
          owner_disabled: boolean
          pause_on_target: boolean
          status: Database["public"]["Enums"]["bot_status"]
          trading_account_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          owner_disabled?: boolean
          pause_on_target?: boolean
          status?: Database["public"]["Enums"]["bot_status"]
          trading_account_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          id?: string
          owner_disabled?: boolean
          pause_on_target?: boolean
          status?: Database["public"]["Enums"]["bot_status"]
          trading_account_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bot_instances_trading_account_id_fkey"
            columns: ["trading_account_id"]
            isOneToOne: true
            referencedRelation: "trading_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      execution_commands: {
        Row: {
          command: NonNullable<Json>
          created_at: string
          dispatched_at: string | null
          expires_at: string | null
          id: string
          idempotency_key: string
          mode: Database["public"]["Enums"]["trade_mode"]
          status: string
          trading_account_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          command: NonNullable<Json>
          created_at?: string
          dispatched_at?: string | null
          expires_at?: string | null
          id?: string
          idempotency_key: string
          mode: Database["public"]["Enums"]["trade_mode"]
          status?: string
          trading_account_id: string
          user_id: string
        }
        Update: {
          command?: NonNullable<Json>
          created_at?: string
          dispatched_at?: string | null
          expires_at?: string | null
          id?: string
          idempotency_key?: string
          mode?: Database["public"]["Enums"]["trade_mode"]
          status?: string
          trading_account_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "execution_commands_trading_account_id_fkey"
            columns: ["trading_account_id"]
            isOneToOne: false
            referencedRelation: "trading_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      execution_responses: {
        Row: {
          command_id: string
          id: string
          received_at: string
          response: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          command_id: string
          id?: string
          received_at?: string
          response: NonNullable<Json>
          user_id: string
        }
        Update: {
          command_id?: string
          id?: string
          received_at?: string
          response?: NonNullable<Json>
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "execution_responses_command_id_fkey"
            columns: ["command_id"]
            isOneToOne: false
            referencedRelation: "execution_commands"
            referencedColumns: ["id"]
          },
        ]
      }
      market_observations: {
        Row: {
          candle_time: string
          created_at: string
          id: string
          payload: NonNullable<Json>
          source: string
          symbol: string
          timeframe: string
        }
        ComputedFields: never
        Insert: {
          candle_time: string
          created_at?: string
          id?: string
          payload: NonNullable<Json>
          source: string
          symbol: string
          timeframe: string
        }
        Update: {
          candle_time?: string
          created_at?: string
          id?: string
          payload?: NonNullable<Json>
          source?: string
          symbol?: string
          timeframe?: string
        }
        Relationships: []
      }
      mt5_deals: {
        Row: {
          account_id: string
          commission: number
          entry_kind: string
          executed_at: string
          position_ticket: string
          price: number
          profit: number
          side: string
          swap: number
          symbol: string
          ticket: string
          user_id: string
          volume: number
        }
        ComputedFields: never
        Insert: {
          account_id: string
          commission: number
          entry_kind: string
          executed_at: string
          position_ticket: string
          price: number
          profit: number
          side: string
          swap: number
          symbol: string
          ticket: string
          user_id: string
          volume: number
        }
        Update: {
          account_id?: string
          commission?: number
          entry_kind?: string
          executed_at?: string
          position_ticket?: string
          price?: number
          profit?: number
          side?: string
          swap?: number
          symbol?: string
          ticket?: string
          user_id?: string
          volume?: number
        }
        Relationships: [
          {
            foreignKeyName: "mt5_deals_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "trading_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      mt5_terminals: {
        Row: {
          account_id: string
          execution_verified: boolean
          key_hash: string
          last_error: string | null
          last_seen_at: string | null
          last_sequence: number
          login_hash: string
          observed_bot_status: string
          paired_at: string
          revoked: boolean
          terminal_ready: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          execution_verified?: boolean
          key_hash: string
          last_error?: string | null
          last_seen_at?: string | null
          last_sequence?: number
          login_hash: string
          observed_bot_status?: string
          paired_at?: string
          revoked?: boolean
          terminal_ready?: boolean
          user_id: string
        }
        Update: {
          account_id?: string
          execution_verified?: boolean
          key_hash?: string
          last_error?: string | null
          last_seen_at?: string | null
          last_sequence?: number
          login_hash?: string
          observed_bot_status?: string
          paired_at?: string
          revoked?: boolean
          terminal_ready?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mt5_terminals_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "trading_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_preferences: {
        Row: {
          email: boolean
          in_app: boolean
          push: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          email?: boolean
          in_app?: boolean
          push?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          email?: boolean
          in_app?: boolean
          push?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          dedupe_key: string | null
          id: string
          kind: string
          read_at: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          dedupe_key?: string | null
          id?: string
          kind: string
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          dedupe_key?: string | null
          id?: string
          kind?: string
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      open_positions: {
        Row: {
          confirmed_at: string
          current_price: number | null
          entry_price: number
          id: string
          mode: Database["public"]["Enums"]["trade_mode"]
          profit: number | null
          side: string
          stop_loss: number | null
          symbol: string
          take_profit: number | null
          ticket: string
          trading_account_id: string
          user_id: string
          volume: number
        }
        ComputedFields: never
        Insert: {
          confirmed_at: string
          current_price?: number | null
          entry_price: number
          id?: string
          mode: Database["public"]["Enums"]["trade_mode"]
          profit?: number | null
          side: string
          stop_loss?: number | null
          symbol: string
          take_profit?: number | null
          ticket: string
          trading_account_id: string
          user_id: string
          volume: number
        }
        Update: {
          confirmed_at?: string
          current_price?: number | null
          entry_price?: number
          id?: string
          mode?: Database["public"]["Enums"]["trade_mode"]
          profit?: number | null
          side?: string
          stop_loss?: number | null
          symbol?: string
          take_profit?: number | null
          ticket?: string
          trading_account_id?: string
          user_id?: string
          volume?: number
        }
        Relationships: [
          {
            foreignKeyName: "open_positions_trading_account_id_fkey"
            columns: ["trading_account_id"]
            isOneToOne: false
            referencedRelation: "trading_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      owner_identity: {
        Row: {
          email: string
          id: boolean
        }
        ComputedFields: never
        Insert: {
          email: string
          id?: boolean
        }
        Update: {
          email?: string
          id?: boolean
        }
        Relationships: []
      }
      platform_settings: {
        Row: {
          ai_model: string | null
          ai_provider: string | null
          emergency_stop: boolean
          id: boolean
          live_trading_enabled: boolean
          max_lot: number
          max_positions_per_symbol: number
          supported_symbols: string[]
          timeframes: string[]
          trailing_activation_points: number
          trailing_distance_points: number
          trailing_step_points: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          ai_model?: string | null
          ai_provider?: string | null
          emergency_stop?: boolean
          id?: boolean
          live_trading_enabled?: boolean
          max_lot?: number
          max_positions_per_symbol?: number
          supported_symbols?: string[]
          timeframes?: string[]
          trailing_activation_points?: number
          trailing_distance_points?: number
          trailing_step_points?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          ai_model?: string | null
          ai_provider?: string | null
          emergency_stop?: boolean
          id?: boolean
          live_trading_enabled?: boolean
          max_lot?: number
          max_positions_per_symbol?: number
          supported_symbols?: string[]
          timeframes?: string[]
          trailing_activation_points?: number
          trailing_distance_points?: number
          trailing_step_points?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string
          id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      profit_targets: {
        Row: {
          amount: number | null
          basis: string
          created_at: string
          daily_loss_limit: number | null
          enabled: boolean
          id: string
          percentage: number | null
          period: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          basis?: string
          created_at?: string
          daily_loss_limit?: number | null
          enabled?: boolean
          id?: string
          percentage?: number | null
          period: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number | null
          basis?: string
          created_at?: string
          daily_loss_limit?: number | null
          enabled?: boolean
          id?: string
          percentage?: number | null
          period?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      strategy_versions: {
        Row: {
          config: NonNullable<Json>
          created_at: string
          created_by: string | null
          id: string
          published_at: string | null
          status: string
          version: string
        }
        ComputedFields: never
        Insert: {
          config: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          id?: string
          published_at?: string | null
          status?: string
          version: string
        }
        Update: {
          config?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          id?: string
          published_at?: string | null
          status?: string
          version?: string
        }
        Relationships: []
      }
      system_heartbeats: {
        Row: {
          details: NonNullable<Json>
          id: string
          received_at: string
          service: string
          status: string
          trading_account_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          details?: NonNullable<Json>
          id?: string
          received_at?: string
          service: string
          status: string
          trading_account_id?: string | null
          user_id?: string | null
        }
        Update: {
          details?: NonNullable<Json>
          id?: string
          received_at?: string
          service?: string
          status?: string
          trading_account_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "system_heartbeats_trading_account_id_fkey"
            columns: ["trading_account_id"]
            isOneToOne: false
            referencedRelation: "trading_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      target_events: {
        Row: {
          actual_amount: number
          id: string
          period_key: string
          reached_at: string
          target_amount: number
          target_id: string
          trading_account_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actual_amount: number
          id?: string
          period_key: string
          reached_at?: string
          target_amount: number
          target_id: string
          trading_account_id?: string | null
          user_id: string
        }
        Update: {
          actual_amount?: number
          id?: string
          period_key?: string
          reached_at?: string
          target_amount?: number
          target_id?: string
          trading_account_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "target_events_target_id_fkey"
            columns: ["target_id"]
            isOneToOne: false
            referencedRelation: "profit_targets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "target_events_trading_account_id_fkey"
            columns: ["trading_account_id"]
            isOneToOne: false
            referencedRelation: "trading_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      trade_events: {
        Row: {
          broker_confirmed: boolean
          event_type: string
          id: string
          mode: Database["public"]["Enums"]["trade_mode"]
          occurred_at: string
          payload: NonNullable<Json>
          ticket: string | null
          trading_account_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          broker_confirmed?: boolean
          event_type: string
          id?: string
          mode: Database["public"]["Enums"]["trade_mode"]
          occurred_at?: string
          payload: NonNullable<Json>
          ticket?: string | null
          trading_account_id: string
          user_id: string
        }
        Update: {
          broker_confirmed?: boolean
          event_type?: string
          id?: string
          mode?: Database["public"]["Enums"]["trade_mode"]
          occurred_at?: string
          payload?: NonNullable<Json>
          ticket?: string | null
          trading_account_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trade_events_trading_account_id_fkey"
            columns: ["trading_account_id"]
            isOneToOne: false
            referencedRelation: "trading_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      trading_accounts: {
        Row: {
          account_login_masked: string
          authorized_at: string | null
          broker_name: string
          broker_symbol: string
          connection_status: Database["public"]["Enums"]["connection_status"]
          created_at: string
          id: string
          last_heartbeat_at: string | null
          mode: Database["public"]["Enums"]["trade_mode"]
          server_name: string
          trading_authorized: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_login_masked: string
          authorized_at?: string | null
          broker_name?: string
          broker_symbol?: string
          connection_status?: Database["public"]["Enums"]["connection_status"]
          created_at?: string
          id?: string
          last_heartbeat_at?: string | null
          mode?: Database["public"]["Enums"]["trade_mode"]
          server_name: string
          trading_authorized?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          account_login_masked?: string
          authorized_at?: string | null
          broker_name?: string
          broker_symbol?: string
          connection_status?: Database["public"]["Enums"]["connection_status"]
          created_at?: string
          id?: string
          last_heartbeat_at?: string | null
          mode?: Database["public"]["Enums"]["trade_mode"]
          server_name?: string
          trading_authorized?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_approvals: {
        Row: {
          note: string | null
          requested_at: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["approval_status"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          note?: string | null
          requested_at?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["approval_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          note?: string | null
          requested_at?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["approval_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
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
      authorize_trading: {
        Args: { _account_id: string; _authorized: boolean }
        Returns: undefined
      }
      disconnect_mt5_terminal: {
        Args: { _account_id: string }
        Returns: undefined
      }
      get_account_safety_settings: {
        Args: Record<PropertyKey, never>
        Returns: {
          emergency_stop: boolean
          live_trading_enabled: boolean
          max_lot: number
          max_positions_per_symbol: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      mt5_exchange: {
        Args: { _key_hash: string; _payload: Json }
        Returns: Json
      }
      mt5_execution_permit: {
        Args: { _command_id: string; _key_hash: string }
        Returns: boolean
      }
      owner_emergency_stop: { Args: { _enabled: boolean }; Returns: undefined }
      owner_set_approval: {
        Args: {
          _note?: string
          _status: Database["public"]["Enums"]["approval_status"]
          _user_id: string
        }
        Returns: undefined
      }
      pair_mt5_terminal: {
        Args: { _account_id: string; _key_hash: string; _login_hash: string }
        Returns: undefined
      }
      request_access: { Args: Record<PropertyKey, never>; Returns: undefined }
      set_bot_status: {
        Args: {
          _bot_id: string
          _status: Database["public"]["Enums"]["bot_status"]
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "owner" | "user"
      approval_status: "pending" | "approved" | "rejected" | "suspended"
      bot_status: "stopped" | "paused" | "active" | "emergency_stopped"
      connection_status:
        | "not_ready"
        | "pending"
        | "connected"
        | "stale"
        | "disconnected"
      trade_mode: "demo" | "simulation" | "live"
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
      app_role: ["owner", "user"],
      approval_status: ["pending", "approved", "rejected", "suspended"],
      bot_status: ["stopped", "paused", "active", "emergency_stopped"],
      connection_status: [
        "not_ready",
        "pending",
        "connected",
        "stale",
        "disconnected",
      ],
      trade_mode: ["demo", "simulation", "live"],
    },
  },
} as const
