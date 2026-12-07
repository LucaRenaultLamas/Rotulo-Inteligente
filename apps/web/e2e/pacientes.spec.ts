import { expect, test } from "@playwright/test";
import { login, randomCpf, snapshot } from "./helpers";

const consentCard = (page: import("@playwright/test").Page) => page.getByRole("region", { name: "Consentimento LGPD" });

test.beforeEach(async ({ page }) => login(page));

test("cadastra paciente, imprime o termo e confirma a assinatura", async ({ page }) => {
  const name = `Paciente Teste ${Date.now()}`;
  await page.goto("/pacientes/novo");
  await snapshot(page, "web-04-novo-paciente");

  await page.getByRole("button", { name: "Salvar paciente" }).click();
  await expect(page.getByText("Informe o nome completo.")).toBeVisible();

  await page.getByLabel("Nome completo").fill(name);
  await page.getByLabel("Data de nascimento").fill("1951-03-12");
  await page.getByLabel("Celular (WhatsApp)").fill("99876-5432");
  await page.getByRole("button", { name: "Salvar paciente" }).click();
  await expect(page.getByText("Inclua o DDD, ex.: (31) 99876-5432.")).toBeVisible();
  await expect(page.getByLabel("Nome completo")).toHaveValue(name);

  await page.getByLabel("Celular (WhatsApp)").fill("(31) 99876-5432");
  await page.getByLabel("CPF (opcional)").fill(randomCpf());
  await page.getByRole("button", { name: "Salvar paciente" }).click();

  await expect(page).toHaveURL(/\/pacientes\/[0-9a-f-]+\?salvo=1/);
  await expect(consentCard(page).getByText("Aguardando", { exact: true })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Celular (WhatsApp)" })).toHaveValue("(31) 99876-5432");

  const termo = page.getByRole("link", { name: "Imprimir termo para assinatura no balcão" });
  const href = await termo.getAttribute("href");
  const termPage = await page.context().newPage();
  await termPage.goto(href!);
  await expect(termPage.getByText(name)).toBeVisible();
  await expect(termPage.getByText(/versão do termo dev-rascunho/)).toBeVisible();
  await termPage.close();

  await page.getByRole("button", { name: "Confirmar termo assinado" }).click();
  await expect(page.getByText("Consentimento registrado.")).toBeVisible();
  await expect(consentCard(page).getByText("Consentiu", { exact: true })).toBeVisible();

  await page.goto(`/pacientes?q=${encodeURIComponent(name)}`);
  await expect(page.getByRole("link", { name })).toBeVisible();
});

test("revoga e coleta novo consentimento", async ({ page }) => {
  const name = `Paciente Revoga ${Date.now()}`;
  await page.goto("/pacientes/novo");
  await page.getByLabel("Nome completo").fill(name);
  await page.getByLabel("Data de nascimento").fill("1960-01-01");
  await page.getByLabel("Celular (WhatsApp)").fill("31991112222");
  await page.getByRole("button", { name: "Salvar paciente" }).click();
  await page.getByRole("button", { name: "Confirmar termo assinado" }).click();
  await expect(consentCard(page).getByText("Consentiu", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Registrar revogação" }).click();
  await expect(consentCard(page).getByText("Revogado", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Coletar novo consentimento" }).click();
  await expect(consentCard(page).getByText("Aguardando", { exact: true })).toBeVisible();
});
