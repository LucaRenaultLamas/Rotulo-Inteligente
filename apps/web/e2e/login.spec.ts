import { expect, test } from "@playwright/test";
import { login, MARINA, snapshot } from "./helpers";

test("sem sessão, o painel redireciona para o login", async ({ page }) => {
  await page.goto("/medicamentos");
  await expect(page).toHaveURL("/login");
  await expect(page.getByRole("heading", { name: "Entrar no painel" })).toBeVisible();
  await snapshot(page, "web-01-login");
});

test("senha errada mostra mensagem sem revelar se o e-mail existe", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("E-mail").fill(MARINA.email);
  await page.getByLabel("Senha").fill("senha-errada");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "E-mail ou senha incorretos." })).toBeVisible();
  await expect(page.getByLabel("E-mail")).toHaveValue(MARINA.email);
  await expect(page.getByLabel("Senha")).toHaveValue("");
});

test("e-mail inválido mostra erro no campo", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("E-mail").fill("marina");
  await page.getByLabel("Senha").fill("x");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByText("Informe um e-mail válido.")).toBeVisible();
});

test("login leva ao Início com a farmácia e o usuário", async ({ page }) => {
  await login(page);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Marina");
  await expect(page.getByText("Farmácia Fórmula Viva")).toBeVisible();
  await expect(page.getByText("Marina Souza · Farmacêutico(a)")).toBeVisible();
  await snapshot(page, "web-02-inicio");

  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL("/login");
});
