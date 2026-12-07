import type { BadgeTone } from "@/components/ui";
import type { Enums } from "@rotulo/db";

export const CONSENT_BADGE: Record<Enums<"consent_status"> | "nenhum", { tone: BadgeTone; label: string }> = {
  aguardando: { tone: "warning", label: "Aguardando" },
  consentiu: { tone: "success", label: "Consentiu" },
  revogado: { tone: "danger", label: "Revogado" },
  nenhum: { tone: "neutral", label: "Sem consentimento" },
};

export const CONSENT_ITEMS = {
  health_data: "Tratar meus dados de saúde para mostrar a posologia e criar lembretes",
  caregiver_sharing: "Compartilhar avisos de dose com o cuidador indicado",
} as const;
