export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  "graphql_public": {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      "graphql":
      {
        Args: { "extensions"?: Json, "operationName"?: string, "query"?: string, "variables"?: Json }; Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  },
  "public": {
    Tables: {
      "bitacora_cambios": {
        Row: {
          "accion": string,
          "actor_id": string | null,
          "cambios": NonNullable<Json>,
          "destino_id": string | null,
          "diferencia_kilos": number | null,
          "entidad_id": string,
          "id": string,
          "ocurrio_en": string,
          "tipo_entidad": string,
          "trabajo_id": string
        }
        ComputedFields: never
        Insert: {
          "accion": string,
          "actor_id"?: string | null,
          "cambios": NonNullable<Json>,
          "destino_id"?: string | null,
          "diferencia_kilos"?: number | null,
          "entidad_id": string,
          "id"?: string,
          "ocurrio_en"?: string,
          "tipo_entidad": string,
          "trabajo_id": string
        }
        Update: {
          "accion"?: string,
          "actor_id"?: string | null,
          "cambios"?: NonNullable<Json>,
          "destino_id"?: string | null,
          "diferencia_kilos"?: number | null,
          "entidad_id"?: string,
          "id"?: string,
          "ocurrio_en"?: string,
          "tipo_entidad"?: string,
          "trabajo_id"?: string
        }
        Relationships: [
          {
            foreignKeyName: "bitacora_cambios_trabajo_id_fkey"
            columns: ["trabajo_id"]
            isOneToOne: false
            referencedRelation: "trabajos"
            referencedColumns: ["id"]
          }
        ]
      },
      "campanias": {
        Row: {
          "anio": number,
          "creado_en": string,
          "id": string,
          "nombre": string,
          "trabajo_id": string
        }
        ComputedFields: never
        Insert: {
          "anio": number,
          "creado_en"?: string,
          "id"?: string,
          "nombre": string,
          "trabajo_id": string
        }
        Update: {
          "anio"?: number,
          "creado_en"?: string,
          "id"?: string,
          "nombre"?: string,
          "trabajo_id"?: string
        }
        Relationships: [
          {
            foreignKeyName: "campanias_trabajo_id_fkey"
            columns: ["trabajo_id"]
            isOneToOne: false
            referencedRelation: "trabajos"
            referencedColumns: ["id"]
          }
        ]
      },
      "campos": {
        Row: {
          "campania_id": string,
          "creado_en": string,
          "id": string,
          "nombre": string,
          "trabajo_id": string
        }
        ComputedFields: never
        Insert: {
          "campania_id": string,
          "creado_en"?: string,
          "id"?: string,
          "nombre": string,
          "trabajo_id": string
        }
        Update: {
          "campania_id"?: string,
          "creado_en"?: string,
          "id"?: string,
          "nombre"?: string,
          "trabajo_id"?: string
        }
        Relationships: [
          {
            foreignKeyName: "campos_campania_id_trabajo_id_fkey"
            columns: ["campania_id", "trabajo_id"]
            isOneToOne: false
            referencedRelation: "campanias"
            referencedColumns: ["id", "trabajo_id"]
          }
        ]
      },
      "descargas": {
        Row: {
          "creado_en": string,
          "creado_por": string | null,
          "destino_id": string,
          "eliminado_en": string | null,
          "fecha": string,
          "id": string,
          "kilos": number,
          "lote_id": string
        }
        ComputedFields: never
        Insert: {
          "creado_en"?: string,
          "creado_por"?: string | null,
          "destino_id": string,
          "eliminado_en"?: string | null,
          "fecha"?: string,
          "id"?: string,
          "kilos": number,
          "lote_id": string
        }
        Update: {
          "creado_en"?: string,
          "creado_por"?: string | null,
          "destino_id"?: string,
          "eliminado_en"?: string | null,
          "fecha"?: string,
          "id"?: string,
          "kilos"?: number,
          "lote_id"?: string
        }
        Relationships: [
          {
            foreignKeyName: "descargas_destino_id_fkey"
            columns: ["destino_id"]
            isOneToOne: false
            referencedRelation: "destinos"
            referencedColumns: ["id"]
          }, {
            foreignKeyName: "descargas_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "lotes"
            referencedColumns: ["id"]
          }
        ]
      },
      "descargas_ajenas": {
        Row: {
          "creado_en": string,
          "creado_por": string | null,
          "destino_id": string | null,
          "duenio": string | null,
          "eliminado_en": string | null,
          "fecha": string,
          "id": string,
          "kilos": number,
          "lote_id": string,
          "suma_al_destino": boolean,
          "trabajo_id": string
        }
        ComputedFields: never
        Insert: {
          "creado_en"?: string,
          "creado_por"?: string | null,
          "destino_id"?: string | null,
          "duenio"?: string | null,
          "eliminado_en"?: string | null,
          "fecha"?: string,
          "id"?: string,
          "kilos": number,
          "lote_id": string,
          "suma_al_destino"?: boolean,
          "trabajo_id": string
        }
        Update: {
          "creado_en"?: string,
          "creado_por"?: string | null,
          "destino_id"?: string | null,
          "duenio"?: string | null,
          "eliminado_en"?: string | null,
          "fecha"?: string,
          "id"?: string,
          "kilos"?: number,
          "lote_id"?: string,
          "suma_al_destino"?: boolean,
          "trabajo_id"?: string
        }
        Relationships: [
          {
            foreignKeyName: "descargas_ajenas_destino_id_fkey"
            columns: ["destino_id"]
            isOneToOne: false
            referencedRelation: "destinos"
            referencedColumns: ["id"]
          }, {
            foreignKeyName: "descargas_ajenas_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "lotes"
            referencedColumns: ["id"]
          }, {
            foreignKeyName: "descargas_ajenas_trabajo_id_fkey"
            columns: ["trabajo_id"]
            isOneToOne: false
            referencedRelation: "trabajos"
            referencedColumns: ["id"]
          }
        ]
      },
      "destinos": {
        Row: {
          "capacidad_kilos": number | null,
          "cerrado_desde_trabajo_id": string | null,
          "cerrado_en": string | null,
          "creado_en": string,
          "creado_por": string | null,
          "eliminado_en": string | null,
          "estado": Database["public"]['Enums']["estado_destino"],
          "fijado": boolean,
          "historial_humedad": NonNullable<Json>,
          "humedad_cierre": number | null,
          "humedad_cierre_en": string | null,
          "humedad_inicial": number | null,
          "humedad_inicial_en": string | null,
          "id": string,
          "lote_id": string,
          "nombre": string,
          "tipo": Database["public"]['Enums']["tipo_destino"],
          "trabajo_id": string
        }
        ComputedFields: never
        Insert: {
          "capacidad_kilos"?: number | null,
          "cerrado_desde_trabajo_id"?: string | null,
          "cerrado_en"?: string | null,
          "creado_en"?: string,
          "creado_por"?: string | null,
          "eliminado_en"?: string | null,
          "estado"?: Database["public"]['Enums']["estado_destino"],
          "fijado"?: boolean,
          "historial_humedad"?: NonNullable<Json>,
          "humedad_cierre"?: number | null,
          "humedad_cierre_en"?: string | null,
          "humedad_inicial"?: number | null,
          "humedad_inicial_en"?: string | null,
          "id"?: string,
          "lote_id": string,
          "nombre": string,
          "tipo": Database["public"]['Enums']["tipo_destino"],
          "trabajo_id": string
        }
        Update: {
          "capacidad_kilos"?: number | null,
          "cerrado_desde_trabajo_id"?: string | null,
          "cerrado_en"?: string | null,
          "creado_en"?: string,
          "creado_por"?: string | null,
          "eliminado_en"?: string | null,
          "estado"?: Database["public"]['Enums']["estado_destino"],
          "fijado"?: boolean,
          "historial_humedad"?: NonNullable<Json>,
          "humedad_cierre"?: number | null,
          "humedad_cierre_en"?: string | null,
          "humedad_inicial"?: number | null,
          "humedad_inicial_en"?: string | null,
          "id"?: string,
          "lote_id"?: string,
          "nombre"?: string,
          "tipo"?: Database["public"]['Enums']["tipo_destino"],
          "trabajo_id"?: string
        }
        Relationships: [
          {
            foreignKeyName: "destinos_cerrado_desde_trabajo_id_fkey"
            columns: ["cerrado_desde_trabajo_id"]
            isOneToOne: false
            referencedRelation: "trabajos"
            referencedColumns: ["id"]
          }, {
            foreignKeyName: "destinos_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "lotes"
            referencedColumns: ["id"]
          }, {
            foreignKeyName: "destinos_trabajo_id_fkey"
            columns: ["trabajo_id"]
            isOneToOne: false
            referencedRelation: "trabajos"
            referencedColumns: ["id"]
          }
        ]
      },
      "integrantes": {
        Row: {
          "creado_en": string,
          "id": string,
          "rol": Database["public"]['Enums']["rol_integrante"],
          "trabajo_id": string,
          "usuario_id": string
        }
        ComputedFields: never
        Insert: {
          "creado_en"?: string,
          "id"?: string,
          "rol": Database["public"]['Enums']["rol_integrante"],
          "trabajo_id": string,
          "usuario_id": string
        }
        Update: {
          "creado_en"?: string,
          "id"?: string,
          "rol"?: Database["public"]['Enums']["rol_integrante"],
          "trabajo_id"?: string,
          "usuario_id"?: string
        }
        Relationships: [
          {
            foreignKeyName: "integrantes_trabajo_id_fkey"
            columns: ["trabajo_id"]
            isOneToOne: false
            referencedRelation: "trabajos"
            referencedColumns: ["id"]
          }
        ]
      },
      "lotes": {
        Row: {
          "campo_id": string,
          "cereal": string | null,
          "creado_en": string,
          "eliminado_en": string | null,
          "hectareas": number | null,
          "id": string,
          "nombre": string
        }
        ComputedFields: never
        Insert: {
          "campo_id": string,
          "cereal"?: string | null,
          "creado_en"?: string,
          "eliminado_en"?: string | null,
          "hectareas"?: number | null,
          "id"?: string,
          "nombre": string
        }
        Update: {
          "campo_id"?: string,
          "cereal"?: string | null,
          "creado_en"?: string,
          "eliminado_en"?: string | null,
          "hectareas"?: number | null,
          "id"?: string,
          "nombre"?: string
        }
        Relationships: [
          {
            foreignKeyName: "lotes_campo_id_fkey"
            columns: ["campo_id"]
            isOneToOne: false
            referencedRelation: "campos"
            referencedColumns: ["id"]
          }
        ]
      },
      "perfiles": {
        Row: {
          "actualizado_en": string,
          "id": string,
          "nombre_completo": string | null
        }
        ComputedFields: never
        Insert: {
          "actualizado_en"?: string,
          "id": string,
          "nombre_completo"?: string | null
        }
        Update: {
          "actualizado_en"?: string,
          "id"?: string,
          "nombre_completo"?: string | null
        }
        Relationships: [

        ]
      },
      "trabajos": {
        Row: {
          "archivado_en": string | null,
          "codigo_invitacion": string,
          "creado_en": string,
          "creado_por": string | null,
          "eliminado_en": string | null,
          "id": string,
          "nombre": string
        }
        ComputedFields: never
        Insert: {
          "archivado_en"?: string | null,
          "codigo_invitacion": string,
          "creado_en"?: string,
          "creado_por"?: string | null,
          "eliminado_en"?: string | null,
          "id"?: string,
          "nombre": string
        }
        Update: {
          "archivado_en"?: string | null,
          "codigo_invitacion"?: string,
          "creado_en"?: string,
          "creado_por"?: string | null,
          "eliminado_en"?: string | null,
          "id"?: string,
          "nombre"?: string
        }
        Relationships: [

        ]
      }
    }
    Views: {
      "vista_destinos": {
        Row: {
          "abierto_en": string,
          "cantidad_descargas_ajenas": number,
          "cantidad_pesadas": number,
          "cereal": string | null,
          "cerrado_en": string | null,
          "destino": string,
          "estado": Database["public"]['Enums']["estado_destino"],
          "humedad_cierre_porcentaje": number | null,
          "humedad_inicial_porcentaje": number | null,
          "humedad_promedio_porcentaje": number | null,
          "id": string,
          "kilos": number | null,
          "kilos_ajenos": number,
          "limite_kilos": number | null,
          "patente": string | null,
          "tipo_destino": Database["public"]['Enums']["tipo_destino"],
          "trabajo": string | null,
          "trabajo_id": string
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "destinos_trabajo_id_fkey"
            columns: ["trabajo_id"]
            isOneToOne: false
            referencedRelation: "trabajos"
            referencedColumns: ["id"]
          }
        ]
      },
      "vista_pesadas": {
        Row: {
          "campania": string | null,
          "campania_anio": number | null,
          "campania_id": string | null,
          "campo": string | null,
          "campo_id": string | null,
          "cargada_por": string | null,
          "cargada_por_id": string | null,
          "cereal": string | null,
          "destino": string | null,
          "destino_id": string | null,
          "destino_trabajo": string | null,
          "destino_trabajo_id": string | null,
          "duenio": string | null,
          "es_ajena": boolean | null,
          "estado_destino": Database["public"]['Enums']["estado_destino"] | null,
          "fecha": string | null,
          "id": string | null,
          "kilos": number | null,
          "lote": string | null,
          "lote_id": string | null,
          "patente": string | null,
          "suma_al_destino": boolean | null,
          "tipo_destino": Database["public"]['Enums']["tipo_destino"] | null,
          "trabajo": string | null,
          "trabajo_id": string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "campos_campania_id_trabajo_id_fkey"
            columns: ["campania_id", "trabajo_id"]
            isOneToOne: false
            referencedRelation: "campanias"
            referencedColumns: ["id", "trabajo_id"]
          },
          {
            foreignKeyName: "destinos_trabajo_id_fkey"
            columns: ["destino_trabajo_id"]
            isOneToOne: false
            referencedRelation: "trabajos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lotes_campo_id_fkey"
            columns: ["campo_id"]
            isOneToOne: false
            referencedRelation: "campos"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Functions: {
      "archivar_trabajo":
      {
        Args: { "p_archivado": boolean, "p_trabajo_id": string }; Returns: undefined
      },
      "asegurar_estructura_inicial_trabajo":
      {
        Args: { "p_trabajo_id": string }; Returns: undefined
      },
      "asignar_responsable_descarga":
      {
        Args: { "p_creado_por": string, "p_descarga_id": string }; Returns: undefined
      },
      "crear_trabajo":
      {
        Args: { "p_nombre": string, "p_rol"?: Database["public"]['Enums']["rol_integrante"] }; Returns: string
      },
      "destino_tiene_cereal_mezclado":
      {
        Args: { "p_destino_id": string, "p_lote_extra_id": string }; Returns: boolean
      },
      "destino_tiene_mis_lotes":
      {
        Args: { "p_destino_id": string }; Returns: boolean
      },
      "eliminar_mi_cuenta":
      {
        Args: Record<PropertyKey, never>; Returns: undefined
      },
      "es_admin_de_prueba":
      {
        Args: Record<PropertyKey, never>; Returns: boolean
      },
      "es_integrante_del_trabajo":
      {
        Args: { "p_trabajo_id": string }; Returns: boolean
      },
      "es_integrante_del_trabajo_del_lote":
      {
        Args: { "p_lote_id": string }; Returns: boolean
      },
      "lote_usado_en_mis_destinos":
      {
        Args: { "p_lote_id": string }; Returns: boolean
      },
      "puede_agregar_descarga":
      {
        Args: { "p_destino_id": string }; Returns: boolean
      },
      "puede_ver_perfil":
      {
        Args: { "p_perfil_id": string }; Returns: boolean
      },
      "reactivar_destino":
      {
        Args: { "p_destino_id": string, "p_humedad_inicial"?: number }; Returns: undefined
      },
      "restaurar_destino":
      {
        Args: { "p_destino_id": string }; Returns: undefined
      },
      "tiene_rol_para_campo":
      {
        Args: { "p_campo_id": string, "p_rol": Database["public"]['Enums']["rol_integrante"] }; Returns: boolean
      },
      "tiene_rol_para_destino":
      {
        Args: { "p_destino_id": string, "p_rol": Database["public"]['Enums']["rol_integrante"] }; Returns: boolean
      },
      "tiene_rol_para_lote":
      {
        Args: { "p_lote_id": string, "p_rol": Database["public"]['Enums']["rol_integrante"] }; Returns: boolean
      },
      "tiene_rol_para_trabajo":
      {
        Args: { "p_rol": Database["public"]['Enums']["rol_integrante"], "p_trabajo_id": string }; Returns: boolean
      },
      "trabajo_del_lote":
      {
        Args: { "p_lote_id": string }; Returns: string
      },
      "trabajo_esta_activo":
      {
        Args: { "p_trabajo_id": string }; Returns: boolean
      },
      "unirse_a_trabajo":
      {
        Args: { "p_codigo_invitacion": string, "p_rol": Database["public"]['Enums']["rol_integrante"] }; Returns: string
      }
    }
    Enums: {
      "estado_destino": "activo" | "cerrado",
      "rol_integrante": "carrero" | "observador" | "admin",
      "tipo_destino": "camion" | "silo" | "silobolsa"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
  | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
    DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
  : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
    DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
  ? R
  : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
    Row: infer R
  }
  ? R
  : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
  | keyof DefaultSchema["Tables"]
  | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
  : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
  : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
  : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
  | keyof DefaultSchema["CompositeTypes"]
  | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
  : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
    Enums: {
    }
  },
  "public": {
    Enums: {
      "estado_destino": ["activo", "cerrado"], "rol_integrante": ["carrero", "observador", "admin"], "tipo_destino": ["camion", "silo", "silobolsa"]
    }
  }
} as const
