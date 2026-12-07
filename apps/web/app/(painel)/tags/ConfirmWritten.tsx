"use client";

import { useActionState } from "react";
import { Button, ButtonLink, CardActions, Notice } from "@/components/ui";
import type { FormState } from "@/lib/validation/result";
import { confirmWritten } from "./actions";

export function ConfirmWritten({ tagId, canConfirm }: { tagId: string; canConfirm: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(confirmWritten, {});
  return (
    <form action={action}>
      <input type="hidden" name="id" value={tagId} />
      {state.error && <Notice tone="danger">{state.error}</Notice>}
      {state.success && <Notice>{state.success}</Notice>}
      <CardActions>
        <ButtonLink href={`/etiqueta/${tagId}`} variant="secondary" target="_blank">
          Imprimir etiqueta
        </ButtonLink>
        {canConfirm && (
          <Button type="submit" disabled={pending}>
            Confirmar gravação
          </Button>
        )}
      </CardActions>
    </form>
  );
}
