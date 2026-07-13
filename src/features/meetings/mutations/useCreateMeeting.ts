import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getApiClient } from "../../../api/client";
import { queryKeys } from "../../../lib/query/queryKeys";
import type { Meeting } from "../../../types/models";

type CreateMeetingInput = Omit<Meeting, "id" | "position">;

export function useCreateMeeting() {
  const client = getApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ name, url }: CreateMeetingInput) => {
      const meetings = await client.getMeetings();
      const meeting: Meeting = {
        id: crypto.randomUUID(),
        name,
        url,
        position:
          Math.max(0, ...meetings.map((meeting) => meeting.position)) + 1,
      };
      const nextMeetings = [...meetings, meeting];
      await client.saveMeetings(nextMeetings);
      return nextMeetings;
    },
    onSuccess: (meetings) => {
      queryClient.setQueryData(queryKeys.meetings.all, meetings);
    },
  });
}
