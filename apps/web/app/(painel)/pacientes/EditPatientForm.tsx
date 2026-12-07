"use client";

import { useActionState } from "react";
import { Button, Card, CardActions, Notice } from "@/components/ui";
import type { Patient } from "@/lib/data/patients";
import type { FormState } from "@/lib/validation/result";
import { updatePatient } from "./actions";
import { PatientFields } from "./PatientFields";
import styles from "./pacientes.module.css";

export function EditPatientForm({ patient }: { patient: Patient }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updatePatient, {});
  return (
    <Card className={styles.data}>
      <form action={action} className={styles.stack} noValidate>
        <input type="hidden" name="id" value={patient.id} />
        <PatientFields patient={patient} errors={state.fieldErrors ?? {}} values={state.values} />
        {state.error && <Notice tone="danger">{state.error}</Notice>}
        {state.success && <Notice>{state.success}</Notice>}
        <CardActions>
          <Button type="submit" disabled={pending}>
            Salvar alterações
          </Button>
        </CardActions>
      </form>
    </Card>
  );
}
