
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "audit_log": {
                  Row: {
                    "action": string,"actor": string | null,"at": string,"changed_fields": (string)[] | null,"entity": string,"entity_id": string | null,"id": number,"pharmacy_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor"?: string | null,"at"?: string,"changed_fields"?: (string)[] | null,"entity": string,"entity_id"?: string | null,"id"?: never,"pharmacy_id"?: string | null
                  }
                  Update: {
                    "action"?: string,"actor"?: string | null,"at"?: string,"changed_fields"?: (string)[] | null,"entity"?: string,"entity_id"?: string | null,"id"?: never,"pharmacy_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "audit_log_pharmacy_id_fkey"
      columns: ["pharmacy_id"]
isOneToOne: false
      referencedRelation: "pharmacies"
      referencedColumns: ["id"]
    }
                  ]
                },"consent_terms": {
                  Row: {
                    "body": string,"published_at": string,"version": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"published_at"?: string,"version": string
                  }
                  Update: {
                    "body"?: string,"published_at"?: string,"version"?: string
                  }
                  Relationships: [
                    
                  ]
                },"consents": {
                  Row: {
                    "caregiver_sharing": boolean,"collected_by": string | null,"created_at": string,"granted_at": string | null,"health_data": boolean,"id": string,"method": Database["public"]['Enums']["consent_method"],"patient_id": string,"pharmacy_id": string,"revoked_at": string | null,"status": Database["public"]['Enums']["consent_status"],"term_version": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "caregiver_sharing"?: boolean,"collected_by"?: string | null,"created_at"?: string,"granted_at"?: string | null,"health_data": boolean,"id"?: string,"method": Database["public"]['Enums']["consent_method"],"patient_id": string,"pharmacy_id": string,"revoked_at"?: string | null,"status"?: Database["public"]['Enums']["consent_status"],"term_version": string,"updated_at"?: string
                  }
                  Update: {
                    "caregiver_sharing"?: boolean,"collected_by"?: string | null,"created_at"?: string,"granted_at"?: string | null,"health_data"?: boolean,"id"?: string,"method"?: Database["public"]['Enums']["consent_method"],"patient_id"?: string,"pharmacy_id"?: string,"revoked_at"?: string | null,"status"?: Database["public"]['Enums']["consent_status"],"term_version"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "consents_patient_id_pharmacy_id_fkey"
      columns: ["patient_id","pharmacy_id"]
isOneToOne: false
      referencedRelation: "patients"
      referencedColumns: ["id","pharmacy_id"]
    },{
      foreignKeyName: "consents_pharmacy_id_fkey"
      columns: ["pharmacy_id"]
isOneToOne: false
      referencedRelation: "pharmacies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "consents_term_version_fkey"
      columns: ["term_version"]
isOneToOne: false
      referencedRelation: "consent_terms"
      referencedColumns: ["version"]
    }
                  ]
                },"medications": {
                  Row: {
                    "active_ingredient": string | null,"anvisa_registry": string | null,"concentration": string | null,"created_at": string,"default_dose": string,"default_duration_unit": Database["public"]['Enums']["duration_unit"] | null,"default_duration_value": number | null,"default_frequency_period": Database["public"]['Enums']["dosage_period"],"default_frequency_times": number,"form": string,"id": string,"leaflet_summary": string | null,"name": string,"pharmacy_id": string,"status": Database["public"]['Enums']["medication_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active_ingredient"?: string | null,"anvisa_registry"?: string | null,"concentration"?: string | null,"created_at"?: string,"default_dose": string,"default_duration_unit"?: Database["public"]['Enums']["duration_unit"] | null,"default_duration_value"?: number | null,"default_frequency_period": Database["public"]['Enums']["dosage_period"],"default_frequency_times": number,"form": string,"id"?: string,"leaflet_summary"?: string | null,"name": string,"pharmacy_id": string,"status"?: Database["public"]['Enums']["medication_status"],"updated_at"?: string
                  }
                  Update: {
                    "active_ingredient"?: string | null,"anvisa_registry"?: string | null,"concentration"?: string | null,"created_at"?: string,"default_dose"?: string,"default_duration_unit"?: Database["public"]['Enums']["duration_unit"] | null,"default_duration_value"?: number | null,"default_frequency_period"?: Database["public"]['Enums']["dosage_period"],"default_frequency_times"?: number,"form"?: string,"id"?: string,"leaflet_summary"?: string | null,"name"?: string,"pharmacy_id"?: string,"status"?: Database["public"]['Enums']["medication_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "medications_pharmacy_id_fkey"
      columns: ["pharmacy_id"]
isOneToOne: false
      referencedRelation: "pharmacies"
      referencedColumns: ["id"]
    }
                  ]
                },"patients": {
                  Row: {
                    "birth_date": string,"caregiver_name": string | null,"caregiver_phone": string | null,"cpf": string | null,"created_at": string,"email": string | null,"full_name": string,"id": string,"pharmacy_id": string,"phone": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "birth_date": string,"caregiver_name"?: string | null,"caregiver_phone"?: string | null,"cpf"?: string | null,"created_at"?: string,"email"?: string | null,"full_name": string,"id"?: string,"pharmacy_id": string,"phone": string,"updated_at"?: string
                  }
                  Update: {
                    "birth_date"?: string,"caregiver_name"?: string | null,"caregiver_phone"?: string | null,"cpf"?: string | null,"created_at"?: string,"email"?: string | null,"full_name"?: string,"id"?: string,"pharmacy_id"?: string,"phone"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "patients_pharmacy_id_fkey"
      columns: ["pharmacy_id"]
isOneToOne: false
      referencedRelation: "pharmacies"
      referencedColumns: ["id"]
    }
                  ]
                },"pharmacies": {
                  Row: {
                    "cnpj": string,"created_at": string,"id": string,"name": string,"type": Database["public"]['Enums']["pharmacy_type"]
                  }
                  ComputedFields: never
                  Insert: {
                    "cnpj": string,"created_at"?: string,"id"?: string,"name": string,"type"?: Database["public"]['Enums']["pharmacy_type"]
                  }
                  Update: {
                    "cnpj"?: string,"created_at"?: string,"id"?: string,"name"?: string,"type"?: Database["public"]['Enums']["pharmacy_type"]
                  }
                  Relationships: [
                    
                  ]
                },"pharmacy_members": {
                  Row: {
                    "created_at": string,"pharmacy_id": string,"role": Database["public"]['Enums']["pharmacy_role"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"pharmacy_id": string,"role": Database["public"]['Enums']["pharmacy_role"],"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"pharmacy_id"?: string,"role"?: Database["public"]['Enums']["pharmacy_role"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "pharmacy_members_pharmacy_id_fkey"
      columns: ["pharmacy_id"]
isOneToOne: false
      referencedRelation: "pharmacies"
      referencedColumns: ["id"]
    }
                  ]
                },"prescriptions": {
                  Row: {
                    "created_at": string,"dose": string,"duration_unit": Database["public"]['Enums']["duration_unit"] | null,"duration_value": number | null,"frequency_period": Database["public"]['Enums']["dosage_period"],"frequency_times": number,"id": string,"instructions": string | null,"issued_at": string,"medication_id": string,"patient_id": string,"pharmacy_id": string,"photo_path": string | null,"prescriber_crm": string,"prescriber_name": string,"schedule_times": (string)[],"status": Database["public"]['Enums']["prescription_status"],"tag_id": string | null,"updated_at": string,"valid_until": string | null,"weekdays": (number)[] | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"dose": string,"duration_unit"?: Database["public"]['Enums']["duration_unit"] | null,"duration_value"?: number | null,"frequency_period": Database["public"]['Enums']["dosage_period"],"frequency_times": number,"id"?: string,"instructions"?: string | null,"issued_at": string,"medication_id": string,"patient_id": string,"pharmacy_id": string,"photo_path"?: string | null,"prescriber_crm": string,"prescriber_name": string,"schedule_times": (string)[],"status"?: Database["public"]['Enums']["prescription_status"],"tag_id"?: string | null,"updated_at"?: string,"valid_until"?: string | null,"weekdays"?: (number)[] | null
                  }
                  Update: {
                    "created_at"?: string,"dose"?: string,"duration_unit"?: Database["public"]['Enums']["duration_unit"] | null,"duration_value"?: number | null,"frequency_period"?: Database["public"]['Enums']["dosage_period"],"frequency_times"?: number,"id"?: string,"instructions"?: string | null,"issued_at"?: string,"medication_id"?: string,"patient_id"?: string,"pharmacy_id"?: string,"photo_path"?: string | null,"prescriber_crm"?: string,"prescriber_name"?: string,"schedule_times"?: (string)[],"status"?: Database["public"]['Enums']["prescription_status"],"tag_id"?: string | null,"updated_at"?: string,"valid_until"?: string | null,"weekdays"?: (number)[] | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "prescriptions_medication_id_pharmacy_id_fkey"
      columns: ["medication_id","pharmacy_id"]
isOneToOne: false
      referencedRelation: "medications"
      referencedColumns: ["id","pharmacy_id"]
    },{
      foreignKeyName: "prescriptions_patient_id_pharmacy_id_fkey"
      columns: ["patient_id","pharmacy_id"]
isOneToOne: false
      referencedRelation: "patients"
      referencedColumns: ["id","pharmacy_id"]
    },{
      foreignKeyName: "prescriptions_pharmacy_id_fkey"
      columns: ["pharmacy_id"]
isOneToOne: false
      referencedRelation: "pharmacies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "prescriptions_tag_id_pharmacy_id_fkey"
      columns: ["tag_id","pharmacy_id"]
isOneToOne: false
      referencedRelation: "tags"
      referencedColumns: ["id","pharmacy_id"]
    }
                  ]
                },"tags": {
                  Row: {
                    "code": string,"created_at": string,"expires_on": string | null,"id": string,"last_read_at": string | null,"lot": string | null,"medication_id": string,"pharmacy_id": string,"status": Database["public"]['Enums']["tag_status"],"updated_at": string,"written_at": string | null,"written_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "code"?: string,"created_at"?: string,"expires_on"?: string | null,"id"?: string,"last_read_at"?: string | null,"lot"?: string | null,"medication_id": string,"pharmacy_id": string,"status"?: Database["public"]['Enums']["tag_status"],"updated_at"?: string,"written_at"?: string | null,"written_by"?: string | null
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"expires_on"?: string | null,"id"?: string,"last_read_at"?: string | null,"lot"?: string | null,"medication_id"?: string,"pharmacy_id"?: string,"status"?: Database["public"]['Enums']["tag_status"],"updated_at"?: string,"written_at"?: string | null,"written_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "tags_medication_id_pharmacy_id_fkey"
      columns: ["medication_id","pharmacy_id"]
isOneToOne: false
      referencedRelation: "medications"
      referencedColumns: ["id","pharmacy_id"]
    },{
      foreignKeyName: "tags_pharmacy_id_fkey"
      columns: ["pharmacy_id"]
isOneToOne: false
      referencedRelation: "pharmacies"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "confirm_tag_written":
{ Args: { "tag_id": string }; Returns: undefined
                           },
"register_patient":
{ Args: { "p_birth_date": string,"p_caregiver_name"?: string,"p_caregiver_phone"?: string,"p_caregiver_sharing"?: boolean,"p_cpf"?: string,"p_email"?: string,"p_full_name": string,"p_health_data"?: boolean,"p_pharmacy_id": string,"p_phone": string }; Returns: string
                           },
"register_tag_read":
{ Args: { "tag_code": string }; Returns: undefined
                           }
          }
          Enums: {
            "consent_method": "impresso"|"whatsapp","consent_status": "aguardando"|"consentiu"|"revogado","dosage_period": "dia"|"semana","duration_unit": "dias"|"semanas"|"meses","medication_status": "rascunho"|"publicado","pharmacy_role": "atendente"|"farmaceutico"|"admin","pharmacy_type": "manipulacao","prescription_status": "rascunho"|"ativa","tag_status": "gerada"|"gravada"|"ativa"|"desativada"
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
  "public": {
          Enums: {
            "consent_method": ["impresso", "whatsapp"],"consent_status": ["aguardando", "consentiu", "revogado"],"dosage_period": ["dia", "semana"],"duration_unit": ["dias", "semanas", "meses"],"medication_status": ["rascunho", "publicado"],"pharmacy_role": ["atendente", "farmaceutico", "admin"],"pharmacy_type": ["manipulacao"],"prescription_status": ["rascunho", "ativa"],"tag_status": ["gerada", "gravada", "ativa", "desativada"]
          }
        }
} as const
