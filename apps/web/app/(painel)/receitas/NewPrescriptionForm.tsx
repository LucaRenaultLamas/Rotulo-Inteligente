"use client";

import { useActionState, useState } from "react";
import {
  Badge, Button, Card, CardActions, FieldRow, Notice, SectionTitle, SelectField, TextAreaField, TextField,
} from "@/components/ui";
import type { PrescriptionFormData } from "@/lib/data/prescriptions";
import {
  decodeFrequency, defaultTimes, differencesFromDefault, encodeFrequency, formatDuration, FREQUENCY_OPTIONS,
  parseDuration, summarizeReminders, WEEKDAYS, type Frequency,
} from "@/lib/posology";
import type { FormState } from "@/lib/validation/result";
import { createPrescription } from "./actions";
import styles from "./receitas.module.css";

type Medication = PrescriptionFormData["medications"][number];

function standardOf(m: Medication) {
  return {
    dose: m.default_dose,
    frequency: { period: m.default_frequency_period, times: m.default_frequency_times } as Frequency,
    duration:
      m.default_duration_value && m.default_duration_unit ? { value: m.default_duration_value, unit: m.default_duration_unit } : null,
  };
}

/** Horários/dias ajustados à frequência escolhida. */
function scheduleFor(frequency: Frequency, current: { weekdays: number[]; times: string[] }) {
  if (frequency.period === "semana") {
    return { weekdays: current.weekdays.slice(0, frequency.times), times: (current.times[0] ? [current.times[0]] : defaultTimes(1)) };
  }
  return { weekdays: [], times: current.times.length === frequency.times ? current.times : defaultTimes(frequency.times) };
}

/** Web 05 · Nova receita (Figma 4:2). */
export function NewPrescriptionForm({ data, initialPatientId }: { data: PrescriptionFormData; initialPatientId?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createPrescription, {});
  const errors = state.fieldErrors ?? {};
  const sent = state.values;

  const [patientId, setPatientId] = useState(initialPatientId ?? "");
  const [medicationId, setMedicationId] = useState("");
  const [dose, setDose] = useState("");
  const [frequency, setFrequency] = useState<Frequency>({ period: "dia", times: 1 });
  const [duration, setDuration] = useState("");
  const [schedule, setSchedule] = useState<{ weekdays: number[]; times: string[] }>({ weekdays: [], times: defaultTimes(1) });
  const [tag, setTag] = useState("nova");

  const patient = data.patients.find((p) => p.id === patientId);
  const medication = data.medications.find((m) => m.id === medicationId);
  const freeTags = data.freeTags.filter((t) => t.medication_id === medicationId);
  const parsedDuration = parseDuration(duration);

  function chooseMedication(id: string) {
    setMedicationId(id);
    setTag("nova");
    const chosen = data.medications.find((m) => m.id === id);
    if (!chosen) return;
    const standard = standardOf(chosen);
    setDose(standard.dose);
    setFrequency(standard.frequency);
    setDuration(formatDuration(standard.duration));
    setSchedule(scheduleFor(standard.frequency, { weekdays: [], times: [] }));
  }

  function chooseFrequency(value: string) {
    const next = decodeFrequency(value);
    if (!next) return;
    setFrequency(next);
    setSchedule((current) => scheduleFor(next, current));
  }

  function toggleDay(day: number) {
    setSchedule((current) => {
      const has = current.weekdays.includes(day);
      const weekdays = has ? current.weekdays.filter((d) => d !== day) : [...current.weekdays, day].sort();
      return { ...current, weekdays: weekdays.slice(-frequency.times) };
    });
  }

  const differences =
    medication && parsedDuration.ok
      ? differencesFromDefault({ dose, frequency, duration: parsedDuration.value }, standardOf(medication))
      : [];
  const scheduleReady =
    frequency.period === "semana" ? schedule.weekdays.length === frequency.times : schedule.times.length === frequency.times;
  const summary =
    patient && medication && parsedDuration.ok && scheduleReady
      ? summarizeReminders({ patientName: patient.name, frequency, weekdays: schedule.weekdays, times: schedule.times, duration: parsedDuration.value })
      : "Escolha o paciente, o medicamento e os horários para ver os lembretes.";

  return (
    <form action={action} className={styles.form} noValidate>
      <Card className={styles.main}>
        <SectionTitle>1. Paciente e prescritor</SectionTitle>
        <FieldRow>
          <SelectField
            label="Paciente"
            name="patient_id"
            value={patientId}
            onChange={(e) => setPatientId(e.target.value)}
            required
            error={errors.patient_id}
            hint={patient && (patient.consented ? <Badge tone="success">Consentiu</Badge> : <Badge tone="danger">Sem consentimento LGPD</Badge>)}
          >
            <option value="">Escolha o paciente</option>
            {data.patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {p.age} anos{p.consented ? "" : " (sem consentimento)"}
              </option>
            ))}
          </SelectField>
          <TextField label="Prescritor" name="prescriber_name" placeholder="Dr. Carlos Mendes" defaultValue={sent?.prescriber_name} required maxLength={200} error={errors.prescriber_name} />
        </FieldRow>
        <FieldRow>
          <TextField label="CRM" name="prescriber_crm" placeholder="CRM-MG 45.210" defaultValue={sent?.prescriber_crm} required maxLength={30} error={errors.prescriber_crm} />
          <TextField label="Data da receita" name="issued_at" type="date" defaultValue={sent?.issued_at ?? data.today} required error={errors.issued_at} />
          <TextField label="Válida até" name="valid_until" type="date" defaultValue={sent?.valid_until} error={errors.valid_until} />
        </FieldRow>
        <TextField
            label="Foto da receita"
            name="photo"
            type="file"
            accept="image/jpeg,image/png,application/pdf"
            hint={sent && !errors.photo ? "Anexe a foto de novo antes de salvar." : "JPG, PNG ou PDF até 10 MB."}
            error={errors.photo}
          />

        <SectionTitle>2. Medicamento e posologia do paciente</SectionTitle>
        <SelectField label="Medicamento" name="medication_id" value={medicationId} onChange={(e) => chooseMedication(e.target.value)} required error={errors.medication_id}>
          <option value="">Escolha o medicamento publicado</option>
          {data.medications.map((m) => (
            <option key={m.id} value={m.id}>
              {[m.name, [m.active_ingredient, m.concentration].filter(Boolean).join(" "), m.form.toLowerCase()].filter(Boolean).join(" · ")}
            </option>
          ))}
        </SelectField>
        <FieldRow>
          <TextField label="Dose" name="dose" value={dose} onChange={(e) => setDose(e.target.value)} required maxLength={100} error={errors.dose} />
          <SelectField label="Frequência" name="frequency" value={encodeFrequency(frequency)} onChange={(e) => chooseFrequency(e.target.value)} error={errors.frequency}>
            {FREQUENCY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </SelectField>
          <TextField label="Duração" name="duration" value={duration} onChange={(e) => setDuration(e.target.value)} placeholder="Uso contínuo" error={errors.duration} />
        </FieldRow>
        <FieldRow>
          {frequency.period === "semana" && (
            <fieldset className={styles.group}>
              <legend className={styles.groupLabel}>{frequency.times === 1 ? "Dia da semana" : `Dias da semana (${frequency.times})`}</legend>
              <div className={styles.days}>
                {WEEKDAYS.map((name, day) => (
                  <label key={name} className={styles.day}>
                    <input type="checkbox" name="weekdays" value={day} checked={schedule.weekdays.includes(day)} onChange={() => toggleDay(day)} />
                    <span>{name}</span>
                  </label>
                ))}
              </div>
              {errors.weekdays && <p className={styles.error} role="alert">{errors.weekdays}</p>}
            </fieldset>
          )}
          <fieldset className={styles.group}>
            <legend className={styles.groupLabel}>{schedule.times.length > 1 ? "Horários" : "Horário"}</legend>
            <FieldRow>
              {schedule.times.map((time, index) => (
                <TextField
                  key={index}
                  label={`Horário ${index + 1}`}
                  hideLabel
                  name="times"
                  type="time"
                  value={time}
                  onChange={(e) => setSchedule((current) => ({ ...current, times: current.times.map((t, i) => (i === index ? e.target.value : t)) }))}
                />
              ))}
            </FieldRow>
            {errors.times && <p className={styles.error} role="alert">{errors.times}</p>}
          </fieldset>
        </FieldRow>
        <TextAreaField label="Instruções ao paciente" name="instructions" defaultValue={sent?.instructions} maxLength={2000} error={errors.instructions} />
        {differences.length > 0 && (
          <Notice tone="warning">
            Esta posologia é diferente da padrão ({differences.join(", ")}). A da receita tem prioridade no app do paciente.
          </Notice>
        )}
      </Card>

      <Card className={styles.side}>
        <SectionTitle>3. Vincular tag</SectionTitle>
        <input type="hidden" name="tag" value={tag} />
        {tag === "nova" ? (
          <>
            <div className={styles.dropzone}>
              <p className={styles.dropzoneTitle}>Nova tag para este frasco</p>
              <p className={styles.dropzoneCode}>XXXX-XXXX-XXXX</p>
              <p className={styles.dropzoneNote}>O código é gerado ao salvar e gravar.</p>
            </div>
            <Button variant="secondary" block onClick={() => setTag(freeTags[0]?.id ?? "nenhuma")} disabled={!medication || freeTags.length === 0}>
              Usar uma tag já gravada
            </Button>
            {medication && freeTags.length === 0 && <p className={styles.dropzoneNote}>Nenhuma tag gravada livre para este medicamento.</p>}
          </>
        ) : (
          <>
            <SelectField label="Tag já gravada" value={tag} onChange={(e) => setTag(e.target.value)} error={errors.tag}>
              {freeTags.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.code.replace(/(.{4})(.{4})(.{4})/, "$1-$2-$3")} · {t.status}
                </option>
              ))}
            </SelectField>
            <button type="button" className={styles.link} onClick={() => setTag("nova")}>
              Gerar uma tag nova
            </button>
          </>
        )}
        {errors.tag && tag === "nova" && <p className={styles.error} role="alert">{errors.tag}</p>}
        <SectionTitle>Resumo</SectionTitle>
        <p className={styles.summary} aria-live="polite">
          {summary}
        </p>
        {state.error && <Notice tone="danger">{state.error}</Notice>}
        <CardActions>
          <Button type="submit" name="intent" value="rascunho" variant="secondary" disabled={pending || (patient && !patient.consented)}>
            Salvar rascunho
          </Button>
          <Button type="submit" name="intent" value="ativar" disabled={pending || (patient && !patient.consented)}>
            {tag === "nova" ? "Salvar e gravar tag" : "Salvar receita"}
          </Button>
        </CardActions>
      </Card>
    </form>
  );
}
