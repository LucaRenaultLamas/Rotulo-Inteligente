// Referências literais a process.env.NEXT_PUBLIC_* para o Next embutir os valores.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!url || !publishableKey) {
  throw new Error(
    "Faltam NEXT_PUBLIC_SUPABASE_URL e/ou NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Copie .env.example para apps/web/.env.local.",
  );
}

export const supabaseEnv = { url, publishableKey } as const;
