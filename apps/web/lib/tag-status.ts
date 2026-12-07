import type { BadgeTone } from "@/components/ui";
import type { Enums } from "@rotulo/db";

export const TAG_BADGE: Record<Enums<"tag_status">, { tone: BadgeTone; label: string }> = {
  gerada: { tone: "info", label: "Gerada" },
  gravada: { tone: "warning", label: "Gravada" },
  ativa: { tone: "success", label: "Ativa" },
  desativada: { tone: "neutral", label: "Desativada" },
};
