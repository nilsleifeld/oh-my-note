import { useQuery } from "@tanstack/react-query";
import { getApiClient } from "../../../api/client";
import { queryKeys } from "../../../lib/query/queryKeys";

export function useMeetings(enabled: boolean) {
  const client = getApiClient();

  return useQuery({
    queryKey: queryKeys.meetings.all,
    queryFn: () => client.getMeetings(),
    enabled,
  });
}
