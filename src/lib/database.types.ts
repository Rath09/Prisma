// Gerado pelo Supabase (generate_typescript_types) depois da migração 0006. Não edite à mão:
// regenere a cada migração nova.
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: '17.1';
  };
  public: {
    Tables: {
      acessos: {
        Row: {
          criado_em: string;
          expira_em: string | null;
          id: string;
          papel: string;
          perfil_id: string;
          revogado_em: string | null;
          rotulo: string | null;
          secoes: string[];
          token_hash: string;
        };
        Insert: {
          criado_em?: string;
          expira_em?: string | null;
          id?: string;
          papel: string;
          perfil_id: string;
          revogado_em?: string | null;
          rotulo?: string | null;
          secoes?: string[];
          token_hash: string;
        };
        Update: {
          criado_em?: string;
          expira_em?: string | null;
          id?: string;
          papel?: string;
          perfil_id?: string;
          revogado_em?: string | null;
          rotulo?: string | null;
          secoes?: string[];
          token_hash?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'acessos_perfil_id_fkey';
            columns: ['perfil_id'];
            isOneToOne: false;
            referencedRelation: 'perfis';
            referencedColumns: ['id'];
          },
        ];
      };
      dicas: {
        Row: {
          acesso_id: string | null;
          criado_em: string;
          id: string;
          perfil_id: string;
          secao_id: string;
          status: string;
          texto: string;
        };
        Insert: {
          acesso_id?: string | null;
          criado_em?: string;
          id?: string;
          perfil_id: string;
          secao_id: string;
          status?: string;
          texto: string;
        };
        Update: {
          acesso_id?: string | null;
          criado_em?: string;
          id?: string;
          perfil_id?: string;
          secao_id?: string;
          status?: string;
          texto?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'dicas_acesso_id_fkey';
            columns: ['acesso_id'];
            isOneToOne: false;
            referencedRelation: 'acessos';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'dicas_perfil_id_fkey';
            columns: ['perfil_id'];
            isOneToOne: false;
            referencedRelation: 'perfis';
            referencedColumns: ['id'];
          },
        ];
      };
      membros: {
        Row: {
          autorizado: boolean;
          papel: string;
          perfil_id: string;
          relacao: string | null;
          user_id: string;
        };
        Insert: {
          autorizado?: boolean;
          papel: string;
          perfil_id: string;
          relacao?: string | null;
          user_id: string;
        };
        Update: {
          autorizado?: boolean;
          papel?: string;
          perfil_id?: string;
          relacao?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'membros_perfil_id_fkey';
            columns: ['perfil_id'];
            isOneToOne: false;
            referencedRelation: 'perfis';
            referencedColumns: ['id'];
          },
        ];
      };
      perfis: {
        Row: {
          autorizacao_meio: string[] | null;
          avatar: Json;
          consentimento_responsavel_em: string | null;
          criado_em: string;
          faixa_etaria: string;
          id: string;
          modo: string;
          nome_exibicao: string;
          status: string;
        };
        Insert: {
          autorizacao_meio?: string[] | null;
          avatar?: Json;
          consentimento_responsavel_em?: string | null;
          criado_em?: string;
          faixa_etaria: string;
          id?: string;
          modo: string;
          nome_exibicao: string;
          status?: string;
        };
        Update: {
          autorizacao_meio?: string[] | null;
          avatar?: Json;
          consentimento_responsavel_em?: string | null;
          criado_em?: string;
          faixa_etaria?: string;
          id?: string;
          modo?: string;
          nome_exibicao?: string;
          status?: string;
        };
        Relationships: [];
      };
      preferencias: {
        Row: {
          condicoes: string[];
          mostrar_condicao: boolean;
          perfil_id: string;
          prefs: Json;
        };
        Insert: {
          condicoes?: string[];
          mostrar_condicao?: boolean;
          perfil_id: string;
          prefs?: Json;
        };
        Update: {
          condicoes?: string[];
          mostrar_condicao?: boolean;
          perfil_id?: string;
          prefs?: Json;
        };
        Relationships: [
          {
            foreignKeyName: 'preferencias_perfil_id_fkey';
            columns: ['perfil_id'];
            isOneToOne: true;
            referencedRelation: 'perfis';
            referencedColumns: ['id'];
          },
        ];
      };
      respostas: {
        Row: {
          ajudante_relacao: string | null;
          aprovado_pela_pessoa: boolean;
          autor_id: string | null;
          criado_em: string;
          e_acrescimo: boolean;
          id: string;
          origem: string;
          perfil_id: string;
          pergunta_id: string;
          secao_id: string;
          texto_outro: string | null;
          valores: Json | null;
        };
        Insert: {
          ajudante_relacao?: string | null;
          aprovado_pela_pessoa?: boolean;
          autor_id?: string | null;
          criado_em?: string;
          e_acrescimo?: boolean;
          id?: string;
          origem: string;
          perfil_id: string;
          pergunta_id: string;
          secao_id: string;
          texto_outro?: string | null;
          valores?: Json | null;
        };
        Update: {
          ajudante_relacao?: string | null;
          aprovado_pela_pessoa?: boolean;
          autor_id?: string | null;
          criado_em?: string;
          e_acrescimo?: boolean;
          id?: string;
          origem?: string;
          perfil_id?: string;
          pergunta_id?: string;
          secao_id?: string;
          texto_outro?: string | null;
          valores?: Json | null;
        };
        Relationships: [
          {
            foreignKeyName: 'respostas_perfil_id_fkey';
            columns: ['perfil_id'];
            isOneToOne: false;
            referencedRelation: 'perfis';
            referencedColumns: ['id'];
          },
        ];
      };
      secoes_revisao: {
        Row: {
          perfil_id: string;
          revisado_em: string;
          secao_id: string;
        };
        Insert: {
          perfil_id: string;
          revisado_em?: string;
          secao_id: string;
        };
        Update: {
          perfil_id?: string;
          revisado_em?: string;
          secao_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'secoes_revisao_perfil_id_fkey';
            columns: ['perfil_id'];
            isOneToOne: false;
            referencedRelation: 'perfis';
            referencedColumns: ['id'];
          },
        ];
      };
      visualizacoes: {
        Row: {
          acesso_id: string;
          id: number;
          visto_em: string;
        };
        Insert: {
          acesso_id: string;
          id?: number;
          visto_em?: string;
        };
        Update: {
          acesso_id?: string;
          id?: number;
          visto_em?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'visualizacoes_acesso_id_fkey';
            columns: ['acesso_id'];
            isOneToOne: false;
            referencedRelation: 'acessos';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      criar_acesso: {
        Args: {
          expira_em: string;
          papel: string;
          perfil_id: string;
          rotulo: string;
          secoes: string[];
        };
        Returns: {
          acesso_id: string;
          token: string;
        }[];
      };
      criar_demo: { Args: { persona: string }; Returns: string };
      criar_perfil: {
        Args: {
          autorizacao_meio?: string[];
          consentimento_em?: string;
          faixa_etaria: string;
          modo: string;
          nome_exibicao: string;
          relacao?: string;
        };
        Returns: string;
      };
      decidir_dica: {
        Args: { aprovar: boolean; dica_id: string };
        Returns: string;
      };
      definir_mostrar_condicao: {
        Args: { perfil_id: string; valor: boolean };
        Returns: boolean;
      };
      listar_acessos: {
        Args: { perfil_id: string };
        Returns: {
          criado_em: string;
          expira_em: string;
          id: string;
          papel: string;
          revogado_em: string;
          rotulo: string;
          secoes: string[];
          ultimo_visto_em: string;
          vezes_visto: number;
        }[];
      };
      listar_dicas: {
        Args: { p_status?: string; perfil_id: string };
        Returns: {
          criado_em: string;
          id: string;
          papel: string;
          secao_id: string;
          status: string;
          texto: string;
        }[];
      };
      revogar_acesso: { Args: { acesso_id: string }; Returns: undefined };
      sugerir_dica: {
        Args: { secao_id: string; texto: string; token: string };
        Returns: Json;
      };
      ver_perfil: { Args: { token: string }; Returns: Json };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
