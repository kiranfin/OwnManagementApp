import { useQueryClient } from "@tanstack/react-query";
import { showAlert } from "../store/alert.store";
import { birthdaysApi, CreateGiftInput, UpdateGiftInput } from "../api/birthdays.api";
import { useAuthStore } from "../store/auth.store";
import { Birthday, GiftIdea } from "../types";
import { userErrorMessage } from "../utils/errors";
import { giftsOf } from "../utils/gifts";

/** Replaces the gift ideas of one person in the cached list. Other people keep their identity. */
function withGifts(list: Birthday[], birthdayId: string, change: (gifts: GiftIdea[]) => GiftIdea[]) {
  return list.map((birthday) => (birthday.id === birthdayId ? { ...birthday, giftIdeas: change(giftsOf(birthday)) } : birthday));
}

/**
 * Gift ideas of one person: add, edit, tick as bought, remove and clear the bought ones. Every change shows in the
 * cached birthday list at once (an add as soon as the backend answered, it needs the id) and is taken back with an
 * alert when the request fails. The list is not reloaded, so the open sheet does not jump.
 */
export function useGiftActions(birthdayId: string) {
  const token = useAuthStore((state) => state.accessToken) ?? "";
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();
  const queryKey = ["birthdays", userId] as const;

  const change = (update: (gifts: GiftIdea[]) => GiftIdea[]) =>
    queryClient.setQueryData<Birthday[]>(queryKey, (current) => current && withGifts(current, birthdayId, update));
  const current = () => giftsOf(queryClient.getQueryData<Birthday[]>(queryKey)?.find((birthday) => birthday.id === birthdayId) ?? {});

  /** Optimistic change, then the request. A failure puts the earlier ideas back. */
  const run = async (optimistic: (gifts: GiftIdea[]) => GiftIdea[], request: () => Promise<void>, failure: string) => {
    await queryClient.cancelQueries({ queryKey });
    const previous = current();
    change(optimistic);

    try {
      await request();
    } catch (error) {
      change(() => previous);
      showAlert(failure, userErrorMessage(error));
    }
  };

  const patch = (id: string, input: UpdateGiftInput, optimistic: Partial<GiftIdea>, failure: string) =>
    run(
      (gifts) => gifts.map((gift) => (gift.id === id ? { ...gift, ...optimistic } : gift)),
      async () => {
        const saved = await birthdaysApi.updateGift(token, id, input);
        change((gifts) => gifts.map((gift) => (gift.id === id ? saved : gift)));
      },
      failure
    );

  return {
    add: async (input: CreateGiftInput) => {
      try {
        const saved = await birthdaysApi.addGift(token, birthdayId, input);
        change((gifts) => [...gifts, saved]);
        return true;
      } catch (error) {
        showAlert("Idee konnte nicht gespeichert werden", userErrorMessage(error));
        return false;
      }
    },
    clearDone: () =>
      run(
        (gifts) => gifts.filter((gift) => !gift.done),
        async () => {
          await birthdaysApi.clearDoneGifts(token, birthdayId);
        },
        "Gekaufte Ideen konnten nicht entfernt werden"
      ),
    remove: (gift: GiftIdea) =>
      run(
        (gifts) => gifts.filter((entry) => entry.id !== gift.id),
        async () => {
          await birthdaysApi.removeGift(token, gift.id);
        },
        "Idee konnte nicht gelöscht werden"
      ),
    toggleDone: (gift: GiftIdea) =>
      patch(gift.id, { done: !gift.done }, { done: !gift.done, doneAt: gift.done ? null : new Date().toISOString() }, "Idee konnte nicht aktualisiert werden"),
    update: (gift: GiftIdea, input: UpdateGiftInput) => patch(gift.id, input, input as Partial<GiftIdea>, "Idee konnte nicht gespeichert werden")
  };
}
