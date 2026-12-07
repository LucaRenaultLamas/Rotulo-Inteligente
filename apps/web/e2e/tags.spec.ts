import { expect, test } from "@playwright/test";
import { login, snapshot } from "./helpers";

test("gera tag, confirma a gravação e a primeira leitura ativa", async ({ page, browser }) => {
  await login(page);
  await page.goto("/tags");
  await page.getByRole("link", { name: "Gerar tags" }).click();

  const panel = page.getByRole("region", { name: "Gerar tags" });
  await panel.getByRole("button", { name: "Gerar" }).click();
  await expect(panel.getByText("Escolha o medicamento.")).toBeVisible();

  await panel.getByLabel("Medicamento").selectOption({ label: "Minoxidil 5%" });
  await panel.getByLabel("Lote (opcional)").fill("L-E2E");
  await panel.getByRole("button", { name: "Gerar" }).click();

  await expect(page.getByText("1 tag gerada.", { exact: false })).toBeVisible();
  const write = page.getByRole("region", { name: /Gravar tag/ });
  const title = await write.getByRole("heading").textContent();
  const code = title!.replace("Gravar tag ", "").trim();
  expect(code).toMatch(/^[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}$/);
  await expect(write.getByRole("img", { name: /QR code do link/ })).toBeVisible();
  await expect(write.getByText(`/t/${code.replaceAll("-", "")}`)).toBeVisible();
  await snapshot(page, "web-06-tags");

  await write.getByRole("button", { name: "Confirmar gravação" }).click();
  await expect(page.getByText("Gravação confirmada.", { exact: false })).toBeVisible();
  await expect(page.getByRole("row", { name: new RegExp(`${code}.*Gravada`) })).toBeVisible();

  // Leitura pelo celular do paciente: sem sessão, código com hífens e minúsculas.
  const phone = await browser.newContext();
  const reader = await phone.newPage();
  await reader.goto(`/t/${code.toLowerCase()}`);
  await expect(reader.getByRole("heading", { name: "Seu rótulo inteligente" })).toBeVisible();
  await phone.close();

  await page.goto("/tags?status=ativa");
  await expect(page.getByRole("row", { name: new RegExp(`${code}.*Ativa.*hoje`) })).toBeVisible();
});

test("link de tag desconhecida não revela nada e não exige login", async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto("/t/0000-0000-0000");
  await expect(page).toHaveURL("/t/0000-0000-0000");
  await expect(page.getByRole("heading", { name: "Seu rótulo inteligente" })).toBeVisible();
  await page.goto("/t/codigo-invalido!");
  await expect(page.getByText("Este link de rótulo não é válido.", { exact: false })).toBeVisible();
  await context.close();
});

test("filtro por status marca a aba ativa", async ({ page }) => {
  await login(page);
  await page.goto("/tags?status=gerada");
  await expect(page.getByRole("link", { name: /Geradas \(\d+\)/ })).toHaveAttribute("aria-current", "page");
});
