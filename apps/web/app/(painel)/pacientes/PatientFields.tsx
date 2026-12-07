import { FieldRow, SectionTitle, TextField } from "@/components/ui";
import { formatPhone } from "@/lib/format";
import type { FieldErrors } from "@/lib/validation/result";
import type { Patient } from "@/lib/data/patients";

/** Campos "Dados do paciente" e "Cuidador (opcional)" (Figma 3:170). */
export function PatientFields({ patient, errors, values }: { patient?: Patient; errors: FieldErrors; values?: Record<string, string> }) {
  return (
    <>
      <SectionTitle>Dados do paciente</SectionTitle>
      <FieldRow>
        <TextField label="Nome completo" name="full_name" autoComplete="off" defaultValue={values?.full_name ?? patient?.full_name} required maxLength={200} error={errors.full_name} />
        <TextField label="Data de nascimento" name="birth_date" type="date" defaultValue={values?.birth_date ?? patient?.birth_date} required error={errors.birth_date} />
      </FieldRow>
      <FieldRow>
        <TextField
          label="Celular (WhatsApp)"
          name="phone"
          type="tel"
          inputMode="tel"
          placeholder="(31) 99876-5432"
          defaultValue={values?.phone ?? (patient ? formatPhone(patient.phone) : undefined)}
          required
          error={errors.phone}
        />
        <TextField label="E-mail (opcional)" name="email" type="email" placeholder="nome@email.com" defaultValue={values?.email ?? patient?.email ?? ""} error={errors.email} />
      </FieldRow>
      <TextField
        label="CPF (opcional)"
        name="cpf"
        inputMode="numeric"
        placeholder="000.000.000-00"
        defaultValue={values?.cpf ?? patient?.cpf ?? ""}
        hint="Só pedimos o necessário. Quanto menos dado sensível, melhor."
        error={errors.cpf}
      />
      <SectionTitle>Cuidador (opcional)</SectionTitle>
      <FieldRow>
        <TextField label="Nome" name="caregiver_name" defaultValue={values?.caregiver_name ?? patient?.caregiver_name ?? ""} maxLength={200} error={errors.caregiver_name} />
        <TextField
          label="Celular"
          name="caregiver_phone"
          type="tel"
          inputMode="tel"
          placeholder="(31) 98765-1234"
          defaultValue={values?.caregiver_phone ?? (patient?.caregiver_phone ? formatPhone(patient.caregiver_phone) : "")}
          error={errors.caregiver_phone}
        />
      </FieldRow>
    </>
  );
}
