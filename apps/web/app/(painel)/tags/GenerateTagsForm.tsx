"use client";

import { useActionState } from "react";
import { Button, ButtonLink, Card, CardActions, CardHeader, FieldRow, Notice, SelectField, TextField } from "@/components/ui";
import type { FormState } from "@/lib/validation/result";
import { generateTags } from "./actions";
import styles from "./tags.module.css";

type Medication = { id: string; name: string; concentration: string | null };

export function GenerateTagsForm({ medications }: { medications: Medication[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(generateTags, {});
  const errors = state.fieldErrors ?? {};
  const sent = state.values;
  return (
    <Card className={styles.panel} aria-labelledby="gerar-title">
      <CardHeader titleId="gerar-title" title="Gerar tags" />
      <form action={action} className={styles.stack} noValidate>
        <SelectField label="Medicamento" name="medication_id" defaultValue={sent?.medication_id ?? ""} error={errors.medication_id}>
          <option value="">Escolha o medicamento publicado</option>
          {medications.map((m) => (
            <option key={m.id} value={m.id}>
              {[m.name, m.concentration].filter(Boolean).join(" ")}
            </option>
          ))}
        </SelectField>
        <FieldRow>
          <TextField label="Quantidade" name="quantity" type="number" min={1} max={50} defaultValue={sent?.quantity ?? "1"} error={errors.quantity} />
          <TextField label="Lote (opcional)" name="lot" defaultValue={sent?.lot} maxLength={50} error={errors.lot} />
        </FieldRow>
        <TextField label="Validade do frasco (opcional)" name="expires_on" type="date" defaultValue={sent?.expires_on} error={errors.expires_on} />
        {state.error && <Notice tone="danger">{state.error}</Notice>}
        <CardActions>
          <ButtonLink href="/tags" variant="secondary">
            Cancelar
          </ButtonLink>
          <Button type="submit" disabled={pending}>
            Gerar
          </Button>
        </CardActions>
      </form>
    </Card>
  );
}
