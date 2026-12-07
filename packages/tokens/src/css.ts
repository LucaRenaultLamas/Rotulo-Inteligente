type TokenTree = { readonly [key: string]: string | TokenTree };

const toKebab = (key: string): string => key.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();

/** Lista [nome-css, valor] de todas as folhas da árvore, em ordem de declaração. */
export function flattenTokens(tree: TokenTree, prefix: readonly string[] = []): Array<[string, string]> {
  return Object.entries(tree).flatMap(([key, value]) => {
    const path = [...prefix, toKebab(key)];
    return typeof value === "string" ? [[path.join("-"), value] as [string, string]] : flattenTokens(value, path);
  });
}

/** Gera um bloco `:root` com uma custom property por token. */
export function toCssVariables(tree: TokenTree): string {
  const lines = flattenTokens(tree).map(([name, value]) => `  --${name}: ${value};`);
  return [":root {", ...lines, "}", ""].join("\n");
}
