import { expect, test } from "@playwright/test";
import { gotoApp, todaySection } from "./fixtures/app";
import { readMockMeetingsScript, seedMockMeetingsScript } from "./storageSeed";

const modifier = process.platform === "darwin" ? "Meta" : "Control";

function meetingModal(page: import("@playwright/test").Page) {
  return page.locator("dialog.meeting-modal[open]");
}

function addMeetingModal(page: import("@playwright/test").Page) {
  return page.locator("dialog.meeting-add-modal[open]");
}

function editMeetingModal(page: import("@playwright/test").Page) {
  return page.locator("dialog.meeting-edit-modal[open]");
}

test.describe("Meetings", () => {
  test("speichert ein Meeting mit Position und zeigt es in der Liste", async ({
    page,
  }) => {
    await gotoApp(page);

    await page.getByRole("button", { name: "Meetings" }).click();
    await expect(meetingModal(page)).toBeVisible();
    await expect(
      meetingModal(page).getByText("Noch keine Meetings"),
    ).toBeVisible();
    await expect(
      meetingModal(page).locator(".meeting-modal__empty-icon"),
    ).toBeVisible();
    await meetingModal(page)
      .getByRole("button", { name: "Meeting hinzufügen" })
      .click();
    await expect(addMeetingModal(page)).toBeVisible();
    await addMeetingModal(page).getByLabel("Name").fill("Daily");
    await addMeetingModal(page)
      .getByLabel("Link")
      .fill("https://meet.example/daily");
    await addMeetingModal(page)
      .getByRole("button", { name: "Speichern" })
      .click();
    await expect(meetingModal(page)).toBeVisible();

    await expect(
      meetingModal(page).locator(".meeting-modal__index"),
    ).toHaveText("1");
    await expect(
      meetingModal(page)
        .locator(".meeting-modal__meeting-open")
        .filter({ hasText: "Daily" }),
    ).toBeVisible();

    await expect(async () => {
      const meetings = (await page.evaluate(readMockMeetingsScript)) as Array<{
        name: string;
        url: string;
      }>;
      expect(meetings).toEqual([
        {
          id: expect.any(String),
          name: "Daily",
          url: "https://meet.example/daily",
          position: 1,
        },
      ]);
    }).toPass();
  });

  test("sortiert Meetings per Drag and Drop und speichert Positionen", async ({
    page,
  }) => {
    await page.addInitScript(seedMockMeetingsScript, [
      {
        id: "daily",
        name: "Daily",
        url: "https://meet.example/daily",
        position: 1,
      },
      {
        id: "team",
        name: "Team",
        url: "https://meet.example/team",
        position: 2,
      },
    ]);
    await gotoApp(page);

    await page.getByRole("button", { name: "Meetings" }).click();
    await meetingModal(page)
      .locator(".meeting-modal__meeting")
      .filter({ hasText: "Daily" })
      .dragTo(
        meetingModal(page)
          .locator(".meeting-modal__meeting")
          .filter({ hasText: "Team" }),
      );

    await expect(async () => {
      const meetings = (await page.evaluate(readMockMeetingsScript)) as Array<{
        id: string;
        position: number;
      }>;
      expect(meetings.map(({ id, position }) => ({ id, position }))).toEqual([
        { id: "team", position: 1 },
        { id: "daily", position: 2 },
      ]);
    }).toPass();
  });

  test("bearbeitet ein Meeting und öffnet danach wieder die Übersicht", async ({
    page,
  }) => {
    await page.addInitScript(seedMockMeetingsScript, [
      {
        id: "daily",
        name: "Daily",
        url: "https://meet.example/daily",
        position: 1,
      },
    ]);
    await gotoApp(page);

    await page.getByRole("button", { name: "Meetings" }).click();
    await meetingModal(page)
      .getByRole("button", { name: "Meeting bearbeiten: Daily" })
      .click();
    await expect(editMeetingModal(page)).toBeVisible();
    await editMeetingModal(page).getByLabel("Name").fill("Team Daily");
    await editMeetingModal(page)
      .getByLabel("Link")
      .fill("https://meet.example/team-daily");
    await editMeetingModal(page)
      .getByRole("button", { name: "Speichern" })
      .click();
    await expect(meetingModal(page)).toBeVisible();
    await expect(
      meetingModal(page)
        .locator(".meeting-modal__meeting-open")
        .filter({ hasText: "Team Daily" }),
    ).toBeVisible();

    await expect(async () => {
      const meetings = (await page.evaluate(readMockMeetingsScript)) as Array<{
        name: string;
        url: string;
      }>;
      expect(meetings[0]).toMatchObject({
        name: "Team Daily",
        url: "https://meet.example/team-daily",
      });
    }).toPass();
  });

  test("löscht ein Meeting nach Bestätigung", async ({ page }) => {
    await page.addInitScript(seedMockMeetingsScript, [
      {
        id: "daily",
        name: "Daily",
        url: "https://meet.example/daily",
        position: 1,
      },
    ]);
    await page.addInitScript(() => {
      window.confirm = ((message?: string) => {
        (
          window as typeof window & {
            __E2E_MEETING_DELETE_CONFIRMATION__?: string;
          }
        ).__E2E_MEETING_DELETE_CONFIRMATION__ = message;
        return true;
      }) as typeof window.confirm;
    });
    await gotoApp(page);

    await page.getByRole("button", { name: "Meetings" }).click();
    await meetingModal(page)
      .getByRole("button", { name: "Meeting löschen: Daily" })
      .click();
    await expect(
      meetingModal(page).getByText("Noch keine Meetings"),
    ).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            (
              window as typeof window & {
                __E2E_MEETING_DELETE_CONFIRMATION__?: string;
              }
            ).__E2E_MEETING_DELETE_CONFIRMATION__,
        ),
      )
      .toBe("Meeting „Daily“ wirklich löschen?");
    await expect.poll(() => page.evaluate(readMockMeetingsScript)).toEqual([]);
  });

  test("behält ein Meeting, wenn das Löschen abgebrochen wird", async ({
    page,
  }) => {
    await page.addInitScript(seedMockMeetingsScript, [
      {
        id: "daily",
        name: "Daily",
        url: "https://meet.example/daily",
        position: 1,
      },
    ]);
    await page.addInitScript(() => {
      window.confirm = (() => false) as typeof window.confirm;
    });
    await gotoApp(page);

    await page.getByRole("button", { name: "Meetings" }).click();
    await meetingModal(page)
      .getByRole("button", { name: "Meeting löschen: Daily" })
      .click();

    await expect(
      meetingModal(page)
        .locator(".meeting-modal__meeting-open")
        .filter({ hasText: "Daily" }),
    ).toBeVisible();
    await expect
      .poll(() => page.evaluate(readMockMeetingsScript))
      .toHaveLength(1);
  });

  test("verwirft Änderungen beim Abbrechen des Bearbeiten-Dialogs", async ({
    page,
  }) => {
    await page.addInitScript(seedMockMeetingsScript, [
      {
        id: "daily",
        name: "Daily",
        url: "https://meet.example/daily",
        position: 1,
      },
    ]);
    await gotoApp(page);

    await page.getByRole("button", { name: "Meetings" }).click();
    await meetingModal(page)
      .getByRole("button", { name: "Meeting bearbeiten: Daily" })
      .click();
    await editMeetingModal(page).getByLabel("Name").fill("Geändert");
    await editMeetingModal(page)
      .getByRole("button", { name: "Abbrechen" })
      .click();

    await expect(
      meetingModal(page)
        .locator(".meeting-modal__meeting-open")
        .filter({ hasText: "Daily" }),
    ).toBeVisible();
    await expect
      .poll(() => page.evaluate(readMockMeetingsScript))
      .toEqual([
        {
          id: "daily",
          name: "Daily",
          url: "https://meet.example/daily",
          position: 1,
        },
      ]);
  });

  test("öffnet ein Meeting per Klick", async ({ page }) => {
    await page.addInitScript(seedMockMeetingsScript, [
      {
        id: "daily",
        name: "Daily",
        url: "https://meet.example/daily",
        position: 1,
      },
    ]);
    await page.addInitScript(() => {
      window.open = ((url?: string | URL) => {
        (
          window as typeof window & {
            __E2E_OPENED_MEETING_URL__?: string;
          }
        ).__E2E_OPENED_MEETING_URL__ = String(url ?? "");
        return null;
      }) as typeof window.open;
    });
    await gotoApp(page);

    await page.getByRole("button", { name: "Meetings" }).click();
    await meetingModal(page)
      .locator(".meeting-modal__meeting-open")
      .filter({ hasText: "Daily" })
      .click();
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            (
              window as typeof window & {
                __E2E_OPENED_MEETING_URL__?: string;
              }
            ).__E2E_OPENED_MEETING_URL__,
        ),
      )
      .toBe("https://meet.example/daily");
  });

  test("kehrt nach Abbrechen zum Meeting-Dialog zurück und schließt ihn per X", async ({
    page,
  }) => {
    await gotoApp(page);

    await page.getByRole("button", { name: "Meetings" }).click();
    await meetingModal(page)
      .getByRole("button", { name: "Meeting hinzufügen" })
      .click();
    await addMeetingModal(page)
      .getByRole("button", { name: "Abbrechen" })
      .click();
    await expect(meetingModal(page)).toBeVisible();

    await meetingModal(page)
      .getByRole("button", { name: "Meetings schließen" })
      .click();
    await expect(meetingModal(page)).toHaveCount(0);
  });

  test("öffnet den Hinzufügen-Dialog mit n", async ({ page }) => {
    await gotoApp(page);

    await page.getByRole("button", { name: "Meetings" }).click();
    await page.keyboard.press("n");

    await expect(addMeetingModal(page)).toBeVisible();
  });

  test("bearbeitet und löscht das ausgewählte Meeting mit e und d", async ({
    page,
  }) => {
    await page.addInitScript(seedMockMeetingsScript, [
      {
        id: "daily",
        name: "Daily",
        url: "https://meet.example/daily",
        position: 1,
      },
    ]);
    await page.addInitScript(() => {
      window.confirm = (() => true) as typeof window.confirm;
    });
    await gotoApp(page);

    await page.getByRole("button", { name: "Meetings" }).click();
    await expect(
      meetingModal(page)
        .locator(".meeting-modal__meeting-open")
        .filter({ hasText: "Daily" }),
    ).toBeVisible();
    await page.keyboard.press("e");
    await expect(editMeetingModal(page)).toBeVisible();
    await editMeetingModal(page)
      .getByRole("button", { name: "Abbrechen" })
      .click();
    await expect(meetingModal(page)).toBeVisible();

    await page.keyboard.press("d");
    await expect(
      meetingModal(page).getByText("Noch keine Meetings"),
    ).toBeVisible();
  });

  test("navigiert Meetings mit j und k und öffnet sie mit Enter", async ({
    page,
  }) => {
    await page.addInitScript(seedMockMeetingsScript, [
      {
        id: "daily",
        name: "Daily",
        url: "https://meet.example/daily",
        position: 1,
      },
      {
        id: "team",
        name: "Team",
        url: "https://meet.example/team",
        position: 2,
      },
    ]);
    await page.addInitScript(() => {
      window.open = ((url?: string | URL) => {
        (
          window as typeof window & {
            __E2E_OPENED_MEETING_URL__?: string;
          }
        ).__E2E_OPENED_MEETING_URL__ = String(url ?? "");
        return null;
      }) as typeof window.open;
    });
    await gotoApp(page);

    await page.getByRole("button", { name: "Meetings" }).click();
    const meetingRows = meetingModal(page).locator(".meeting-modal__meeting");
    await expect(meetingRows.nth(0)).toHaveClass(
      /meeting-modal__meeting--selected/,
    );

    await page.keyboard.press("j");
    await expect(meetingRows.nth(1)).toHaveClass(
      /meeting-modal__meeting--selected/,
    );

    await page.keyboard.press("k");
    await expect(meetingRows.nth(0)).toHaveClass(
      /meeting-modal__meeting--selected/,
    );

    await page.keyboard.press("j");
    await page.keyboard.press("Enter");
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            (
              window as typeof window & {
                __E2E_OPENED_MEETING_URL__?: string;
              }
            ).__E2E_OPENED_MEETING_URL__,
        ),
      )
      .toBe("https://meet.example/team");
  });

  test("öffnet das Meeting mit Command+Index", async ({ page }) => {
    await page.addInitScript(seedMockMeetingsScript, [
      {
        id: "daily",
        name: "Daily",
        url: "https://meet.example/daily",
        position: 1,
      },
    ]);
    await page.addInitScript(() => {
      window.open = ((url?: string | URL) => {
        (
          window as typeof window & {
            __E2E_OPENED_MEETING_URL__?: string;
          }
        ).__E2E_OPENED_MEETING_URL__ = String(url ?? "");
        return null;
      }) as typeof window.open;
    });
    await gotoApp(page);

    await todaySection(page).click();
    await page.keyboard.press(`${modifier}+KeyM`);
    await expect(meetingModal(page)).toBeVisible();
    await expect(
      meetingModal(page)
        .locator(".meeting-modal__meeting-open")
        .filter({ hasText: "Daily" }),
    ).toBeVisible();

    await page.keyboard.press(`${modifier}+Digit1`);
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            (
              window as typeof window & {
                __E2E_OPENED_MEETING_URL__?: string;
              }
            ).__E2E_OPENED_MEETING_URL__,
        ),
      )
      .toBe("https://meet.example/daily");
  });
});
