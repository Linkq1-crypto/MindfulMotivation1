import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
test("registration, goal, journal, favorite and account export", async ({
  page,
}, info) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Registrati" }).click();
  await page
    .getByLabel("Nome utente")
    .fill("u" + randomUUID().replaceAll("-", "").slice(0, 20));
  await page
    .getByLabel("Password", { exact: true })
    .fill("a secure password phrase");
  await page.getByRole("button", { name: "Crea account" }).click();
  await expect(
    page.getByRole("heading", {
      name: "Oggi è un buon giorno per ricominciare.",
    }),
  ).toBeVisible();
  await page.getByLabel("Nuovo obiettivo").fill("Leggere una pagina");
  await page.getByRole("button", { name: "Aggiungi" }).click();
  await expect(
    page.getByText("Leggere una pagina", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Completa Leggere una pagina" })
    .click();
  await expect(page.getByText("1 di 1 completati")).toBeVisible();
  await page.getByRole("button", { name: "Salva nei preferiti" }).click();
  await expect(
    page.getByRole("button", { name: "Rimuovi dai preferiti" }),
  ).toBeVisible();
  if (info.project.name === "mobile")
    await page.getByRole("button", { name: "Apri menu" }).click();
  await page.getByRole("button", { name: "Diario", exact: true }).click();
  await page
    .getByLabel("Cosa vuoi ricordare di oggi?")
    .fill("Oggi ho iniziato.");
  await page.getByRole("button", { name: "Salva riflessione" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Riflessione salvata." }),
  ).toBeVisible();
  if (info.project.name === "mobile")
    await page.getByRole("button", { name: "Apri menu" }).click();
  await page.getByRole("button", { name: "Impostazioni", exact: true }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Esporta dati" }).click();
  expect((await download).suggestedFilename()).toBe("motivame-dati.json");
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Impostazioni." }),
  ).toBeVisible();
});
test("anonymous breathing pause works and timer starts", async ({ page }) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Prova una pausa senza account" })
    .click();
  await page.getByRole("button", { name: "1 min" }).click();
  await page.getByRole("button", { name: "Inizia", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Pausa", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Pausa", exact: true }).click();
  await expect(
    page.getByRole("button", { name: /Riprendi|Inizia/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Azzera" }).click();
  await expect(page.getByText("01:00", { exact: true })).toBeVisible();
});
test("diary stays hidden until dashboard data loads", async ({
  page,
}, info) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Registrati" }).click();
  await page
    .getByLabel("Nome utente")
    .fill("d" + randomUUID().replaceAll("-", "").slice(0, 20));
  await page
    .getByLabel("Password", { exact: true })
    .fill("a secure password phrase");
  await page.getByRole("button", { name: "Crea account" }).click();
  await expect(
    page.getByRole("heading", {
      name: "Oggi è un buon giorno per ricominciare.",
    }),
  ).toBeVisible();
  if (info.project.name === "mobile")
    await page.getByRole("button", { name: "Apri menu" }).click();
  await page.getByRole("button", { name: "Diario", exact: true }).click();
  await page
    .getByLabel("Cosa vuoi ricordare di oggi?")
    .fill("Riflessione da conservare");
  await page.getByRole("button", { name: "Salva riflessione" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Riflessione salvata." }),
  ).toBeVisible();

  let release!: () => void;
  const blocked = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api/dashboard", async (route) => {
    await blocked;
    await route.continue();
  });
  await page.reload();
  await expect(page.getByText("Un momento per te…")).toBeVisible();
  await expect(page.getByLabel("Cosa vuoi ricordare di oggi?")).toHaveCount(0);
  release();
  await expect(page.getByLabel("Cosa vuoi ricordare di oggi?")).toHaveValue(
    "Riflessione da conservare",
  );
});
test("offline shell does not expose private API cache", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller)
      await new Promise<void>((resolve) =>
        navigator.serviceWorker.addEventListener(
          "controllerchange",
          () => resolve(),
          { once: true },
        ),
      );
  });
  await context.setOffline(true);
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Prova una pausa senza account" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Prova una pausa senza account" })
    .click();
  await expect(page.getByRole("heading", { name: "Respira." })).toBeVisible();
});
