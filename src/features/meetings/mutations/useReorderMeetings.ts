import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getApiClient } from "../../../api/client";
import { queryKeys } from "../../../lib/query/queryKeys";
import type { Meeting } from "../../../types/models";

export function useReorderMeetings() {
  const client = getApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (meetings: Meeting[]) => {
      await client.saveMeetings(meetings);
      return meetings;
    },
    onMutate: async (meetings) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.meetings.all });
      const previous = queryClient.getQueryData<Meeting[]>(
        queryKeys.meetings.all,
      );
      queryClient.setQueryData(queryKeys.meetings.all, meetings);
      return { previous };
    },
    onError: (_error, _meetings, context) => {
      queryClient.setQueryData(queryKeys.meetings.all, context?.previous);
    },
  });
}
