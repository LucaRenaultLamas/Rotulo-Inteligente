import { expect, test, type Page } from "@playwright/test";
import { login, snapshot } from "./helpers";

const ascii = (text: string) => [...text].map((c) => c.charCodeAt(0));
const segment = (marker: number, payload: number[]) => [0xff, marker, (payload.length + 2) >> 8, (payload.length + 2) & 0xff, ...payload];

/** JPEG mínimo com EXIF de GPS (removido no servidor). */
const JPEG_WITH_GPS = Buffer.from([
  0xff, 0xd8,
  ...segment(0xe0, ascii("JFIF\0")),
  ...segment(0xe1, [...ascii("Exif\0\0"), ...ascii("GPSLatitude -19.92")]),
  ...segment(0xda, [1, 2, 3]),
  0x12, 0x34, 0xff, 0xd9,
]);

test.beforeEach(async ({ page }) => login(page));

async function fillPrescriber(page: Page) {
  await page.getByLabel("Prescritor").fill("Dr. Carlos Mendes");
  await page.getByLabel("CRM").fill("CRM-MG 45.210");
}

test("paciente sem consentimento bloqueia a receita", async ({ page }) => {
  await page.goto("/receitas/nova");
  await page.getByLabel("Paciente", { exact: true }).selectOption({ label: "José Carvalho · 78 anos (sem consentimento)" });
  await expect(page.getByText("Sem consentimento LGPD")).toBeVisible();
  await expect(page.getByRole("button", { name: "Salvar e gravar tag" })).toBeDisabled();

  await fillPrescriber(page);
  await page.getByLabel("Medicamento").selectOption({ index: 1 });
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await expect(page.getByText("Paciente sem consentimento LGPD. Registre o consentimento na ficha do paciente.")).toBeVisible();
});

test("foto acima de 10 MB e arquivo renomeado são recusados", async ({ page }) => {
  await page.goto("/receitas/nova");
  const photo = page.getByLabel("Foto da receita");

  const big = Buffer.alloc(10 * 1024 * 1024 + 10);
  JPEG_WITH_GPS.copy(big);
  await photo.setInputFiles({ name: "grande.jpg", mimeType: "image/jpeg", buffer: big });
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await expect(page.getByText("A foto passa de 10 MB. Envie um arquivo menor.")).toBeVisible();

  const exe = Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00]);
  await page.getByLabel("Foto da receita").setInputFiles({ name: "receita.jpg", mimeType: "image/jpeg", buffer: exe });
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await expect(page.getByText("Envie a foto em JPG, PNG ou PDF.")).toBeVisible();
});

test("nova receita com posologia diferente, resumo e tag nova", async ({ page }) => {
  await page.goto("/receitas/nova");
  await page.getByLabel("Paciente", { exact: true }).selectOption({ label: "Ana Ribeiro Lopes · 75 anos" });
  await expect(page.getByText("Consentiu", { exact: true })).toBeVisible();
  await fillPrescriber(page);
  await page.getByLabel("Válida até").fill("2027-06-02");
  await page.getByLabel("Foto da receita").setInputFiles({ name: "receita-ana.jpg", mimeType: "image/jpeg", buffer: JPEG_WITH_GPS });

  await page.getByLabel("Medicamento").selectOption({ label: "Vitamina D3 · Colecalciferol 50.000 UI · cápsula" });
  await expect(page.getByLabel("Dose")).toHaveValue("1 cápsula");
  await expect(page.getByLabel("Duração")).toHaveValue("8 semanas");
  await expect(page.getByText(/diferente da padrão/)).toHaveCount(0);

  await page.getByLabel("Duração").fill("12 semanas");
  await expect(page.getByText("Esta posologia é diferente da padrão (8 semanas).", { exact: false })).toBeVisible();
  await page.getByRole("checkbox", { name: "domingo" }).check();
  await page.getByLabel("Horário 1").fill("09:00");
  await page.getByLabel("Instruções ao paciente").fill("Tomar após o café da manhã.");
  await expect(page.getByText("Ana recebe 1 lembrete por semana, domingo às 9h, por 12 semanas (12 doses).")).toBeVisible();
  await snapshot(page, "web-05-nova-receita");

  await page.getByRole("button", { name: "Salvar e gravar tag" }).click();
  await expect(page).toHaveURL(/\/tags\?id=[0-9a-f-]+&nova=1/);

  await page.goto("/receitas");
  await expect(page.getByRole("row", { name: /Ana Ribeiro Lopes.*Vitamina D3.*Ativa/ }).first()).toBeVisible();
});
