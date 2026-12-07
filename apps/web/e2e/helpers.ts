import { expect, type Page } from "@playwright/test";

export const MARINA = { email: "marina@formulaviva.test", password: "rotulo-dev-local" };
export const OUTRA = { email: "outra@farmaciaoutra.test", password: "rotulo-dev-local" };

export async function login(page: Page, user = MARINA) {
  await page.goto("/login");
  await page.getByLabel("E-mail").fill(user.email);
  await page.getByLabel("Senha").fill(user.password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL("/");
}

/** Screenshot de página inteira para conferência visual com o Figma. */
export async function snapshot(page: Page, name: string) {
  await page.screenshot({ path: `e2e/__screens__/${name}.png`, fullPage: true });
}

/** CPF válido e aleatório (o CPF é único por farmácia). */
export function randomCpf(): string {
  const digits = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10));
  const check = (base: number[]) => ((base.reduce((sum, d, i) => sum + d * (base.length + 1 - i), 0) * 10) % 11) % 10;
  digits.push(check(digits));
  digits.push(check(digits));
  return digits.join("");
}
