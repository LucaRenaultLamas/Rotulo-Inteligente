"use client";

import { useActionState } from "react";
import {
  Badge, Button, ButtonLink, Card, CardActions, CardHeader, FieldRow, Notice, SectionTitle, SelectField,
  TextAreaField, TextField,
} from "@/components/ui";
import { encodeFrequency, formatDuration, FREQUENCY_OPTIONS } from "@/lib/posology";
import type { FormState } from "@/lib/validation/result";
import type { Medication } from "@/lib/data/medications";
import { saveMedication } from "./actions";
import styles from "./medicamentos.module.css";

const FORMS = [
  "Cápsula", "Comprimido", "Sachê", "Solução oral", "Gotas", "Xarope", "Suspensão",
  "Solução tópica", "Creme", "Gel", "Pomada", "Loção", "Shampoo", "Outra",
];

/** Painel de edição (Figma 3:113). `medication` nulo = novo cadastro. */
export function MedicationEditor({ medication, saved }: { medication: Medication | null; saved: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveMedication, {});
  const errors = state.fieldErrors ?? {};
  const sent = state.values;
  const published = medication?.status === "publicado";
  const forms = medication && !FORMS.includes(medication.form) ? [medication.form, ...FORMS] : FORMS;
  const duration =
    medication?.default_duration_value && medication.default_duration_unit
      ? formatDuration({ value: medication.default_duration_value, unit: medication.default_duration_unit })
      : "";

  return (
    <Card className={styles.editor} aria-labelledby="editor-title">
      <CardHeader
        titleId="editor-title"
        title={medication ? "Editar medicamento" : "Novo medicamento"}
        aside={medication && <Badge tone={published ? "success" : "neutral"}>{published ? "Publicado" : "Rascunho"}</Badge>}
      />
      {saved && !state.error && <Notice>Medicamento salvo.</Notice>}
      {state.error && <Notice tone="danger">{state.error}</Notice>}
      <form action={action} className={styles.form} noValidate>
        {medication && <input type="hidden" name="id" value={medication.id} />}
        <SectionTitle>Identificação</SectionTitle>
        <FieldRow>
          <TextField label="Nome" name="name" defaultValue={sent?.name ?? medication?.name} required maxLength={200} error={errors.name} />
          <TextField
            label="Princípio ativo"
            name="active_ingredient"
            defaultValue={sent?.active_ingredient ?? medication?.active_ingredient ?? ""}
            maxLength={200}
            error={errors.active_ingredient}
          />
        </FieldRow>
        <FieldRow>
          <TextField
            label="Concentração"
            name="concentration"
            defaultValue={sent?.concentration ?? medication?.concentration ?? ""}
            maxLength={100}
            error={errors.concentration}
          />
          <SelectField label="Forma" name="form" defaultValue={sent?.form ?? medication?.form ?? ""} required error={errors.form}>
            <option value="" disabled>
              Escolha
            </option>
            {forms.map((form) => (
              <option key={form}>{form}</option>
            ))}
          </SelectField>
          <TextField
            label="Registro Anvisa"
            name="anvisa_registry"
            placeholder="Manipulado"
            defaultValue={sent?.anvisa_registry ?? medication?.anvisa_registry ?? ""}
            maxLength={50}
            error={errors.anvisa_registry}
          />
        </FieldRow>
        <SectionTitle>Posologia padrão</SectionTitle>
        <FieldRow>
          <TextField
            label="Dose"
            name="default_dose"
            placeholder="1 cápsula"
            defaultValue={sent?.default_dose ?? medication?.default_dose}
            required
            maxLength={100}
            error={errors.default_dose}
          />
          <SelectField
            label="Frequência"
            name="frequency"
            defaultValue={
              sent?.frequency ??
              (medication
                ? encodeFrequency({ period: medication.default_frequency_period, times: medication.default_frequency_times })
                : "dia:1")
            }
            error={errors.frequency}
          >
            {FREQUENCY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </SelectField>
          <TextField label="Duração" name="duration" placeholder="Uso contínuo" defaultValue={sent?.duration ?? duration} error={errors.duration} />
        </FieldRow>
        <p className={styles.hint}>Usada só quando o paciente não tem receita vinculada à tag.</p>
        <SectionTitle>Resumo da bula</SectionTitle>
        <TextAreaField
          label="Resumo da bula"
          hideLabel
          name="leaflet_summary"
          defaultValue={sent?.leaflet_summary ?? medication?.leaflet_summary ?? ""}
          maxLength={4000}
          error={errors.leaflet_summary}
        />
        <CardActions>
          <ButtonLink href="/medicamentos" variant="secondary">
            Cancelar
          </ButtonLink>
          {!published && (
            <Button type="submit" name="intent" value="salvar" variant="secondary" disabled={pending}>
              Salvar rascunho
            </Button>
          )}
          <Button type="submit" name="intent" value={published ? "salvar" : "publicar"} disabled={pending}>
            {published ? "Salvar alterações" : "Publicar"}
          </Button>
        </CardActions>
      </form>
    </Card>
  );
}
