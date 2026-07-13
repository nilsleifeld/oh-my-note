import type { Meeting } from "../types/models";

export const MEETINGS_FILE_NAME = "meetings.json";

type StoredMeeting = Omit<Meeting, "position"> & {
  position?: unknown;
};

function isMeeting(value: unknown): value is StoredMeeting {
  if (!value || typeof value !== "object") return false;

  const meeting = value as Partial<StoredMeeting>;
  return (
    typeof meeting.id === "string" &&
    typeof meeting.name === "string" &&
    typeof meeting.url === "string"
  );
}

export function parseMeetingsFile(content: string): Meeting[] {
  try {
    const parsed: unknown = JSON.parse(content);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isMeeting)
      .map((meeting, index) => ({
        ...meeting,
        position:
          typeof meeting.position === "number" &&
          Number.isFinite(meeting.position)
            ? meeting.position
            : index + 1,
      }))
      .sort((a, b) => a.position - b.position);
  } catch {
    return [];
  }
}

export function createMeetingsFilePayload(meetings: Meeting[]): Meeting[] {
  return meetings;
}
