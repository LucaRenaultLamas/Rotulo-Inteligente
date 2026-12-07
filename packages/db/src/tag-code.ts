/**
 * Código da tag: 12 caracteres base32 Crockford (gerado no banco, ver
 * private.generate_tag_code). Exibido em blocos de 4: 8F3K-Q2X9-NM7T.
 * Atenção: o exemplo do Figma (8F3K-Q2X9-LM7T) tem "L", que o Crockford não usa.
 * A mesma normalização existe em public.register_tag_read.
 */
const TAG_CODE = /^[0-9ABCDEFGHJKMNPQRSTVWXYZ]{12}$/;
const GROUP = /.{4}/g;

/** Código canônico (sem hífens, maiúsculo) ou null se inválido. */
export function normalizeTagCode(input: string): string | null {
  const code = input
    .replace(/[^0-9a-z]/gi, "")
    .toUpperCase()
    .replace(/[IL]/g, "1")
    .replace(/O/g, "0");
  return TAG_CODE.test(code) ? code : null;
}

/** Formato de exibição XXXX-XXXX-XXXX. */
export function formatTagCode(input: string): string {
  const code = normalizeTagCode(input);
  if (code === null) {
    throw new Error(`Código de tag inválido: ${input}`);
  }
  return (code.match(GROUP) ?? []).join("-");
}
