import { expect, test } from "@playwright/test";
import { login, snapshot } from "./helpers";

test.beforeEach(async ({ page }) => login(page));

test("lista os medicamentos com posologia padrão e abre o editor", async ({ page }) => {
  await page.getByRole("link", { name: "Medicamentos" }).click();
  await expect(page.getByRole("heading", { name: "Medicamentos", level: 1 })).toBeVisible();
  await page.getByRole("link", { name: "Vitamina D3" }).click();
  await expect(page.getByLabel("Nome")).toHaveValue("Vitamina D3");
  await expect(page.getByLabel("Duração")).toHaveValue("8 semanas");
  await expect(page.getByText("1 cápsula por semana")).toBeVisible();
  await snapshot(page, "web-03-medicamentos");
});

test("busca por princípio ativo sem acento", async ({ page }) => {
  await page.goto("/medicamentos?q=colecalciferol");
  await expect(page.getByRole("link", { name: "Vitamina D3" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Minoxidil" })).toHaveCount(0);
});

test("cadastra como rascunho, valida campos e publica", async ({ page }) => {
  const name = `Ômega 3 ${Date.now()}`;
  await page.goto("/medicamentos?novo=1");

  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await expect(page.getByText("Informe o nome.")).toBeVisible();

  await page.getByLabel("Nome").fill(name);
  await page.getByLabel("Princípio ativo").fill("EPA/DHA");
  await page.getByLabel("Forma").selectOption("Cápsula");
  await page.getByLabel("Dose").fill("2 cápsulas");
  await page.getByLabel("Duração").fill("3 meses");
  await page.getByRole("button", { name: "Salvar rascunho" }).click();

  await expect(page.getByText("Medicamento salvo.")).toBeVisible();
  await expect(page.getByText("Rascunho", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Publicar" }).click();

  await expect(page.getByText("Publicado", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name })).toBeVisible();
});
