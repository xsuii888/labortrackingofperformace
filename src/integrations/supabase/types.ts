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
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      abonos: {
        Row: {
          atividade: string
          created_at: string
          dia: string
          id: string
          registro: string
        }
        ComputedFields: never
        Insert: {
          atividade: string
          created_at?: string
          dia: string
          id?: string
          registro: string
        }
        Update: {
          atividade?: string
          created_at?: string
          dia?: string
          id?: string
          registro?: string
        }
        Relationships: []
      }
      abs_ausencia: {
        Row: {
          cargo: string
          created_at: string
          dia: string
          filial: string
          gestor: string
          id: string
          motivo: string
          nome: string
          nome_norm: string
          registro: string
          turno: string
        }
        ComputedFields: never
        Insert: {
          cargo?: string
          created_at?: string
          dia: string
          filial?: string
          gestor?: string
          id?: string
          motivo?: string
          nome?: string
          nome_norm?: string
          registro?: string
          turno?: string
        }
        Update: {
          cargo?: string
          created_at?: string
          dia?: string
          filial?: string
          gestor?: string
          id?: string
          motivo?: string
          nome?: string
          nome_norm?: string
          registro?: string
          turno?: string
        }
        Relationships: []
      }
      abs_head_count: {
        Row: {
          cargo: string
          created_at: string
          data_inicio: string | null
          escala: string
          filial: string
          gestor: string
          id: string
          nome: string
          nome_norm: string
          registro: string
          status: string
          turno: string
          updated_at: string
          user_norm: string
          usuario: string
        }
        ComputedFields: never
        Insert: {
          cargo?: string
          created_at?: string
          data_inicio?: string | null
          escala?: string
          filial?: string
          gestor?: string
          id?: string
          nome?: string
          nome_norm?: string
          registro: string
          status?: string
          turno?: string
          updated_at?: string
          user_norm?: string
          usuario?: string
        }
        Update: {
          cargo?: string
          created_at?: string
          data_inicio?: string | null
          escala?: string
          filial?: string
          gestor?: string
          id?: string
          nome?: string
          nome_norm?: string
          registro?: string
          status?: string
          turno?: string
          updated_at?: string
          user_norm?: string
          usuario?: string
        }
        Relationships: []
      }
      abs_plus: {
        Row: {
          created_at: string
          data: string
          id: string
          motivo: string | null
          presente: boolean
          user_lms: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data: string
          id?: string
          motivo?: string | null
          presente?: boolean
          user_lms: string
        }
        Update: {
          created_at?: string
          data?: string
          id?: string
          motivo?: string | null
          presente?: boolean
          user_lms?: string
        }
        Relationships: []
      }
      access_levels: {
        Row: {
          email: string
          role: Database["public"]["Enums"]["app_role"]
        }
        ComputedFields: never
        Insert: {
          email: string
          role?: Database["public"]["Enums"]["app_role"]
        }
        Update: {
          email?: string
          role?: Database["public"]["Enums"]["app_role"]
        }
        Relationships: [
          {
            foreignKeyName: "access_levels_email_fkey"
            columns: ["email"]
            isOneToOne: true
            referencedRelation: "access_requests"
            referencedColumns: ["email"]
          },
        ]
      }
      access_requests: {
        Row: {
          aprovado_em: string | null
          created_at: string
          email: string
          recusado_em: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aprovado_em?: string | null
          created_at?: string
          email: string
          recusado_em?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          aprovado_em?: string | null
          created_at?: string
          email?: string
          recusado_em?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      colaboradores_removidos: {
        Row: {
          cargo: string
          created_at: string
          filial: string
          id: string
          motivo: string
          nome: string
          registro: string
          removido_email: string
          removido_por: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cargo?: string
          created_at?: string
          filial?: string
          id?: string
          motivo?: string
          nome?: string
          registro: string
          removido_email?: string
          removido_por?: string | null
          updated_at?: string
        }
        Update: {
          cargo?: string
          created_at?: string
          filial?: string
          id?: string
          motivo?: string
          nome?: string
          registro?: string
          removido_email?: string
          removido_por?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      cultura_base: {
        Row: {
          arquivo: string
          base: string
          completed_by: string
          completed_on: string
          created_at: string
          dados: NonNullable<Json>
          dia: string | null
          filial: string
          gestor: string
          id: string
          operacao: string
          semana_dados: string
          updated_at: string
          user_norm: string
          usuario_lms: string
          valido: string
        }
        ComputedFields: never
        Insert: {
          arquivo?: string
          base: string
          completed_by?: string
          completed_on?: string
          created_at?: string
          dados?: NonNullable<Json>
          dia?: string | null
          filial?: string
          gestor?: string
          id?: string
          operacao?: string
          semana_dados?: string
          updated_at?: string
          user_norm?: string
          usuario_lms?: string
          valido?: string
        }
        Update: {
          arquivo?: string
          base?: string
          completed_by?: string
          completed_on?: string
          created_at?: string
          dados?: NonNullable<Json>
          dia?: string | null
          filial?: string
          gestor?: string
          id?: string
          operacao?: string
          semana_dados?: string
          updated_at?: string
          user_norm?: string
          usuario_lms?: string
          valido?: string
        }
        Relationships: []
      }
      externos: {
        Row: {
          created_at: string
          filial: string
          id: string
          nome: string
          registro: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          filial?: string
          id?: string
          nome?: string
          registro: string
        }
        Update: {
          created_at?: string
          filial?: string
          id?: string
          nome?: string
          registro?: string
        }
        Relationships: []
      }
      gestores_base: {
        Row: {
          created_at: string
          dia_ausente: string | null
          gestor_abs: string | null
          gestor_hc: string | null
          gestor_lms: string | null
          id: string
          matricula: string | null
          nome: string | null
          updated_at: string
          user_norm: string
          usuario: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dia_ausente?: string | null
          gestor_abs?: string | null
          gestor_hc?: string | null
          gestor_lms?: string | null
          id?: string
          matricula?: string | null
          nome?: string | null
          updated_at?: string
          user_norm: string
          usuario: string
        }
        Update: {
          created_at?: string
          dia_ausente?: string | null
          gestor_abs?: string | null
          gestor_hc?: string | null
          gestor_lms?: string | null
          id?: string
          matricula?: string | null
          nome?: string | null
          updated_at?: string
          user_norm?: string
          usuario?: string
        }
        Relationships: []
      }
      head_count: {
        Row: {
          cargo: string
          created_at: string
          filial: string
          gestor: string
          id: string
          matricula: string
          nome: string
          regiao: string
          status: string
          turno: string
          user_lms: string
        }
        ComputedFields: never
        Insert: {
          cargo?: string
          created_at?: string
          filial: string
          gestor?: string
          id?: string
          matricula: string
          nome: string
          regiao: string
          status?: string
          turno?: string
          user_lms: string
        }
        Update: {
          cargo?: string
          created_at?: string
          filial?: string
          gestor?: string
          id?: string
          matricula?: string
          nome?: string
          regiao?: string
          status?: string
          turno?: string
          user_lms?: string
        }
        Relationships: []
      }
      hub_setores: {
        Row: {
          gestor: string
          setor: string
          turno: string
        }
        ComputedFields: never
        Insert: {
          gestor: string
          setor: string
          turno: string
        }
        Update: {
          gestor?: string
          setor?: string
          turno?: string
        }
        Relationships: []
      }
      importacoes: {
        Row: {
          arquivo: string | null
          base: string
          created_at: string
          data: string | null
          id: string
          linhas: number
        }
        ComputedFields: never
        Insert: {
          arquivo?: string | null
          base: string
          created_at?: string
          data?: string | null
          id?: string
          linhas?: number
        }
        Update: {
          arquivo?: string | null
          base?: string
          created_at?: string
          data?: string | null
          id?: string
          linhas?: number
        }
        Relationships: []
      }
      importacoes_adm: {
        Row: {
          aba: string
          arquivo: string
          arquivo_hash: string
          base: string
          created_at: string
          data_dados: string | null
          id: string
          importado_email: string
          importado_por: string | null
          linhas: number
          mensagem: string
          status: string
        }
        ComputedFields: never
        Insert: {
          aba?: string
          arquivo?: string
          arquivo_hash?: string
          base: string
          created_at?: string
          data_dados?: string | null
          id?: string
          importado_email?: string
          importado_por?: string | null
          linhas?: number
          mensagem?: string
          status?: string
        }
        Update: {
          aba?: string
          arquivo?: string
          arquivo_hash?: string
          base?: string
          created_at?: string
          data_dados?: string | null
          id?: string
          importado_email?: string
          importado_por?: string | null
          linhas?: number
          mensagem?: string
          status?: string
        }
        Relationships: []
      }
      job_type: {
        Row: {
          categoria: string
          created_at: string
          job: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          categoria?: string
          created_at?: string
          job: string
          tipo: string
        }
        Update: {
          categoria?: string
          created_at?: string
          job?: string
          tipo?: string
        }
        Relationships: []
      }
      lms_entries: {
        Row: {
          atividade: string
          created_at: string
          data: string
          id: string
          jnpdbrk_seg: number | null
          total_seg: number | null
          user_lms: string
        }
        ComputedFields: never
        Insert: {
          atividade: string
          created_at?: string
          data: string
          id?: string
          jnpdbrk_seg?: number | null
          total_seg?: number | null
          user_lms: string
        }
        Update: {
          atividade?: string
          created_at?: string
          data?: string
          id?: string
          jnpdbrk_seg?: number | null
          total_seg?: number | null
          user_lms?: string
        }
        Relationships: []
      }
      oms_cup: {
        Row: {
          id: string
          payload: NonNullable<Json>
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          id: string
          payload: NonNullable<Json>
          updated_at?: string
          version?: number
        }
        Update: {
          id?: string
          payload?: NonNullable<Json>
          updated_at?: string
          version?: number
        }
        Relationships: []
      }
      process_log: {
        Row: {
          arquivo: string
          arquivo_hash: string
          classificacao: string
          codigo_filial: string
          created_at: string
          dia: string | null
          erro: string
          id: string
          informacao: string
          linha: number
          usuario: string
        }
        ComputedFields: never
        Insert: {
          arquivo: string
          arquivo_hash: string
          classificacao: string
          codigo_filial?: string
          created_at?: string
          dia?: string | null
          erro: string
          id?: string
          informacao?: string
          linha: number
          usuario?: string
        }
        Update: {
          arquivo?: string
          arquivo_hash?: string
          classificacao?: string
          codigo_filial?: string
          created_at?: string
          dia?: string | null
          erro?: string
          id?: string
          informacao?: string
          linha?: number
          usuario?: string
        }
        Relationships: []
      }
      process_log_filiais: {
        Row: {
          codigo: string
          created_at: string
          filial: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          codigo: string
          created_at?: string
          filial: string
          updated_at?: string
        }
        Update: {
          codigo?: string
          created_at?: string
          filial?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          aprovado_em: string | null
          aprovado_por: string | null
          created_at: string
          email: string
          id: string
          must_change_password: boolean
          nome: string
          senha_definida: boolean
          status_acesso: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aprovado_em?: string | null
          aprovado_por?: string | null
          created_at?: string
          email: string
          id: string
          must_change_password?: boolean
          nome?: string
          senha_definida?: boolean
          status_acesso?: string
          updated_at?: string
        }
        Update: {
          aprovado_em?: string | null
          aprovado_por?: string | null
          created_at?: string
          email?: string
          id?: string
          must_change_password?: boolean
          nome?: string
          senha_definida?: boolean
          status_acesso?: string
          updated_at?: string
        }
        Relationships: []
      }
      report_summary: {
        Row: {
          col_e: number | null
          col_f: number | null
          created_at: string
          dia: string
          id: string
          lancamento: string
          tempo_com_lunch_seg: number | null
          tempo_sem_lunch_seg: number | null
          unit_desc: string | null
          units: number | null
          user_norm: string
          usuario: string
          var: string | null
        }
        ComputedFields: never
        Insert: {
          col_e?: number | null
          col_f?: number | null
          created_at?: string
          dia: string
          id?: string
          lancamento: string
          tempo_com_lunch_seg?: number | null
          tempo_sem_lunch_seg?: number | null
          unit_desc?: string | null
          units?: number | null
          user_norm: string
          usuario: string
          var?: string | null
        }
        Update: {
          col_e?: number | null
          col_f?: number | null
          created_at?: string
          dia?: string
          id?: string
          lancamento?: string
          tempo_com_lunch_seg?: number | null
          tempo_sem_lunch_seg?: number | null
          unit_desc?: string | null
          units?: number | null
          user_norm?: string
          usuario?: string
          var?: string | null
        }
        Relationships: []
      }
      topicos: {
        Row: {
          created_at: string
          id: string
          ordem: number
          parent_id: string | null
          resposta: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          ordem?: number
          parent_id?: string | null
          resposta?: string
          titulo: string
        }
        Update: {
          created_at?: string
          id?: string
          ordem?: number
          parent_id?: string | null
          resposta?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "topicos_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "topicos"
            referencedColumns: ["id"]
          },
        ]
      }
      user_maintenance: {
        Row: {
          created_at: string
          gestor: string
          id: string
          nome: string
          nome_norm: string
          registro: string
          status: string
          updated_at: string
          user_norm: string
          usuario: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          gestor?: string
          id?: string
          nome?: string
          nome_norm?: string
          registro?: string
          status?: string
          updated_at?: string
          user_norm: string
          usuario: string
        }
        Update: {
          created_at?: string
          gestor?: string
          id?: string
          nome?: string
          nome_norm?: string
          registro?: string
          status?: string
          updated_at?: string
          user_norm?: string
          usuario?: string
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
      usuario_historico: {
        Row: {
          created_at: string
          registro: string
          usuario: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          registro: string
          usuario: string
        }
        Update: {
          created_at?: string
          registro?: string
          usuario?: string
        }
        Relationships: []
      }
      usuario_vigencia: {
        Row: {
          id: string
          inicio: string
          registro: string
          usuario: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          inicio?: string
          registro: string
          usuario: string
        }
        Update: {
          id?: string
          inicio?: string
          registro?: string
          usuario?: string
        }
        Relationships: []
      }
      usuarios_gv: {
        Row: {
          created_at: string
          dia: string
          email: string
          id: string
          nome: string
          number: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dia: string
          email: string
          id?: string
          nome: string
          number: string
        }
        Update: {
          created_at?: string
          dia?: string
          email?: string
          id?: string
          nome?: string
          number?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      primeiro_lancamento_por_usuario: {
        Args: Record<PropertyKey, never>
        Returns: {
          dia: string
          usuario: string
        }[]
      }
      sync_access_role_for_email: {
        Args: { target_email: string }
        Returns: undefined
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
