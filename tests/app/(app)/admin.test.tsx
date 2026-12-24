import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AdminPage from "@/app/(app)/admin/page";
import { answerRequest, removeEntry } from "@/features/admin/actions";
import { getAccessEntries, getPendingRequests } from "@/features/admin/queries";
import type { AccessEntry, PendingRequest } from "@/features/admin/types";
import { requireOwner } from "@/lib/session";

jest.mock("@/lib/session", () => ({ requireOwner: jest.fn() }));
jest.mock("@/features/admin/queries", () => ({ getPendingRequests: jest.fn(), getAccessEntries: jest.fn() }));
jest.mock("@/features/admin/actions", () => ({ answerRequest: jest.fn(), removeEntry: jest.fn() }));

const owner = jest.mocked(requireOwner);
const pending = jest.mocked(getPendingRequests);
const list = jest.mocked(getAccessEntries);
const answer = jest.mocked(answerRequest);
const remove = jest.mocked(removeEntry);
const OWNER = "discord:123456789012345678";

const request: PendingRequest = { id: "a".repeat(24), username: "yasuo", avatarUrl: null, requestedAt: "2026-12-22T10:00:00.000Z" };
const guest: AccessEntry = { id: "b".repeat(24), name: "ahri", avatarUrl: null, expiresAt: "2027-01-21T10:00:00.000Z", expired: false };

const show = async (requests: PendingRequest[] = [], entries: AccessEntry[] = [], full = false) => {
  pending.mockResolvedValue({ requests, full });
  list.mockResolvedValue(entries);
  render(await AdminPage());
};

beforeEach(() => {
  owner.mockReset().mockResolvedValue({ userId: OWNER, name: "matteo", avatarUrl: null, owner: true });
  // Reset too: a test that says nothing was read must not count the reads of the test before it.
  pending.mockReset();
  list.mockReset();
  answer.mockReset().mockResolvedValue({ error: null });
  remove.mockReset().mockResolvedValue({ error: null });
});

describe("AdminPage", () => {
  it("reads nothing for someone who is not the owner", async () => {
    owner.mockRejectedValue(new Error("NOT_FOUND"));

    await expect(AdminPage()).rejects.toThrow("NOT_FOUND");
    expect(pending).not.toHaveBeenCalled();
    expect(list).not.toHaveBeenCalled();
  });

  it("says so when there is nothing to show", async () => {
    await show();

    expect(screen.getByRole("heading", { level: 1, name: "Accès à SummonerFinder" })).toBeInTheDocument();
    expect(screen.getByText("Aucune demande en attente.")).toBeInTheDocument();
    expect(screen.getByText("Personne n'est invité pour le moment.")).toBeInTheDocument();
    expect(pending).toHaveBeenCalledWith(OWNER);
  });

  it("leads back to the home page by a logo tall enough for a finger", async () => {
    await show();

    const home = screen.getByRole("link", { name: "Retour à l'accueil" });
    expect(home).toHaveAttribute("href", "/");
    // 44 px.
    expect(home).toHaveClass("flex", "h-11", "items-center");
  });

  it("shows who asks, when, and how many", async () => {
    await show([request]);

    const section = screen.getByRole("region", { name: "Demandes en attente (1)" });
    expect(within(section).getByText("yasuo")).toBeInTheDocument();
    expect(within(section).getByText("Demande du 22 décembre 2026")).toBeInTheDocument();
  });

  it("warns when the queue is full", async () => {
    await show([request], [], true);

    expect(screen.getByText(/Trop de demandes en attente/)).toBeInTheDocument();
  });

  it("accepts for the chosen duration", async () => {
    await show([request]);

    await userEvent.selectOptions(screen.getByLabelText("Durée de l'accès de yasuo"), "90 jours");
    await userEvent.click(screen.getByRole("button", { name: "Accepter yasuo" }));

    const sent = answer.mock.calls[0]?.[1];
    expect(Object.fromEntries(sent ?? [])).toEqual({ id: request.id, duration: "90", intent: "accept" });
  });

  it("offers 30 days first, and refuses without asking twice", async () => {
    await show([request]);

    expect(screen.getByLabelText("Durée de l'accès de yasuo")).toHaveValue("30");
    await userEvent.click(screen.getByRole("button", { name: "Refuser yasuo" }));

    expect(Object.fromEntries(answer.mock.calls[0]?.[1] ?? [])).toMatchObject({ id: request.id, intent: "refuse" });
  });

  it("shows the error of an answer that failed", async () => {
    answer.mockResolvedValue({ error: "La modification n'a pas été enregistrée. Réessaie." });
    await show([request]);

    await userEvent.click(screen.getByRole("button", { name: "Accepter yasuo" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("La modification n'a pas été enregistrée. Réessaie.");
  });

  it("keeps the chosen duration after a failure", async () => {
    answer.mockResolvedValue({ error: "La modification n'a pas été enregistrée. Réessaie.", duration: "90" });
    await show([request]);

    await userEvent.selectOptions(screen.getByLabelText("Durée de l'accès de yasuo"), "90 jours");
    await userEvent.click(screen.getByRole("button", { name: "Accepter yasuo" }));

    await screen.findByRole("alert");
    expect(screen.getByLabelText("Durée de l'accès de yasuo")).toHaveValue("90");
  });

  it.each([
    [guest, "Jusqu'au 21 janvier 2027"],
    [{ ...guest, expiresAt: null }, "Sans date de fin"],
    [{ ...guest, expiresAt: "2026-12-10T10:00:00.000Z", expired: true }, "Accès terminé le 10 décembre 2026"],
  ])("says until when a guest has access", async (entry, text) => {
    await show([], [entry]);

    const section = screen.getByRole("region", { name: "Personnes invitées (1)" });
    expect(within(section).getByText("ahri")).toBeInTheDocument();
    expect(within(section).getByText(text)).toBeInTheDocument();
  });

  it("removes a guest only after a second click", async () => {
    await show([], [guest]);

    await userEvent.click(screen.getByRole("button", { name: "Retirer l'accès de ahri" }));
    expect(remove).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Annuler" })).toHaveFocus();

    await userEvent.click(screen.getByRole("button", { name: "Confirmer le retrait de l'accès de ahri" }));
    expect(Object.fromEntries(remove.mock.calls[0]?.[1] ?? [])).toEqual({ id: guest.id });
  });

  it("shows the error of a removal that failed, the confirmation still open", async () => {
    // A new answer each time, as a server action gives.
    remove.mockImplementation(async () => ({ error: "La modification n'a pas été enregistrée. Réessaie." }));
    await show([], [guest]);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Retirer l'accès de ahri" }));
    await userEvent.click(screen.getByRole("button", { name: "Confirmer le retrait de l'accès de ahri" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("La modification n'a pas été enregistrée. Réessaie.");
    expect(screen.getByRole("button", { name: "Confirmer le retrait de l'accès de ahri" })).toBeInTheDocument();
    // Backing out of the removal takes its error away.
    await userEvent.click(screen.getByRole("button", { name: "Annuler" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    // And it does not come back before another try has failed.
    await userEvent.click(screen.getByRole("button", { name: "Retirer l'accès de ahri" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Confirmer le retrait de l'accès de ahri" }));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
  });

  it("draws the Discord avatar of who has one, and the initial of the others", async () => {
    const avatarUrl = "https://cdn.discordapp.com/avatars/223456789012345678/abc.png";
    await show([{ ...request, avatarUrl }], [guest]);

    const asking = screen.getByText("yasuo").closest("li") as HTMLElement;
    expect(decodeURIComponent(asking.querySelector("img")?.getAttribute("src") ?? "")).toContain(avatarUrl);
    const invited = screen.getByText("ahri").closest("li") as HTMLElement;
    expect(invited.querySelector("img")).toBeNull();
    expect(invited.querySelector('[aria-hidden="true"]')).toHaveTextContent(/^A$/);
  });

  it("lets the owner change their mind", async () => {
    await show([], [guest]);

    await userEvent.click(screen.getByRole("button", { name: "Retirer l'accès de ahri" }));
    await userEvent.click(screen.getByRole("button", { name: "Annuler" }));

    expect(remove).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Retirer l'accès de ahri" })).toHaveFocus();
  });

  it("never shows a Discord ID", async () => {
    await show([request], [guest]);

    expect(document.body.textContent).not.toMatch(/\d{17,20}/);
  });
});
