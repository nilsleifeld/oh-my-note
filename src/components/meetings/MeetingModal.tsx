import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type DragEvent,
} from "react";
import { useCreateMeeting } from "../../features/meetings/mutations/useCreateMeeting";
import { useMeetingModal } from "../../features/meetings/MeetingModalProvider";
import { useReorderMeetings } from "../../features/meetings/mutations/useReorderMeetings";
import { useMeetings } from "../../features/meetings/queries/useMeetings";
import type { Meeting } from "../../types/models";
import {
  Modal,
  ModalBody,
  ModalButton,
  ModalFooter,
  ModalHeader,
} from "../ui/Modal";
import { Skeleton } from "../ui/Skeleton";

function openMeeting(url: string) {
  window.open(url, "_blank", "noopener,noreferrer");
}

function VideoIcon() {
  return (
    <svg
      className="meeting-modal__empty-icon"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5" />
      <rect x="2" y="6" width="14" height="12" rx="2" />
    </svg>
  );
}

function PencilIcon() {
  return (
    <svg
      className="meeting-modal__meeting-action-icon"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" />
      <path d="m15 5 4 4" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg
      className="meeting-modal__meeting-action-icon"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
      <path d="M3 6h18" />
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </svg>
  );
}

export function MeetingModal() {
  const { isOpen, close } = useMeetingModal();
  const meetingsQuery = useMeetings(isOpen);
  const createMeeting = useCreateMeeting();
  const reorderMeetings = useReorderMeetings();
  const panelRef = useRef<HTMLDivElement>(null);
  const addPanelRef = useRef<HTMLDivElement>(null);
  const editPanelRef = useRef<HTMLDivElement>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [editingMeeting, setEditingMeeting] = useState<Meeting | null>(null);
  const [draggedMeetingId, setDraggedMeetingId] = useState<string | null>(null);
  const [selectedMeetingIndex, setSelectedMeetingIndex] = useState(0);
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [editName, setEditName] = useState("");
  const [editUrl, setEditUrl] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setName("");
    setUrl("");
    setIsAdding(false);
    setEditingMeeting(null);
    setSelectedMeetingIndex(0);
    requestAnimationFrame(() => panelRef.current?.focus());
  }, [isOpen]);

  useEffect(() => {
    if (!isAdding) return;
    requestAnimationFrame(() => addPanelRef.current?.focus());
  }, [isAdding]);

  useEffect(() => {
    if (!editingMeeting) return;
    requestAnimationFrame(() => editPanelRef.current?.focus());
  }, [editingMeeting]);

  const meetings = [...(meetingsQuery.data ?? [])].sort(
    (a, b) => a.position - b.position,
  );

  useEffect(() => {
    setSelectedMeetingIndex((current) =>
      Math.min(current, Math.max(meetings.length - 1, 0)),
    );
  }, [meetings.length]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim() || !url.trim() || createMeeting.isPending) return;

    await createMeeting.mutateAsync({ name: name.trim(), url: url.trim() });
    setName("");
    setUrl("");
    setIsAdding(false);
  };

  const closeAddDialog = () => {
    setName("");
    setUrl("");
    setIsAdding(false);
  };

  const closeMeetings = () => {
    setIsAdding(false);
    setEditingMeeting(null);
    close();
  };

  const openEditDialog = (meeting: Meeting) => {
    setEditName(meeting.name);
    setEditUrl(meeting.url);
    setEditingMeeting(meeting);
  };

  const closeEditDialog = () => {
    setEditingMeeting(null);
  };

  const saveEdit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (
      !editingMeeting ||
      !editName.trim() ||
      !editUrl.trim() ||
      reorderMeetings.isPending
    ) {
      return;
    }

    await reorderMeetings.mutateAsync(
      meetings.map((meeting) =>
        meeting.id === editingMeeting.id
          ? { ...meeting, name: editName.trim(), url: editUrl.trim() }
          : meeting,
      ),
    );
    closeEditDialog();
  };

  const deleteMeeting = (meeting: Meeting) => {
    if (!window.confirm(`Meeting „${meeting.name}“ wirklich löschen?`)) return;

    reorderMeetings.mutate(
      meetings
        .filter((entry) => entry.id !== meeting.id)
        .map((entry, index) => ({ ...entry, position: index + 1 })),
    );
  };

  const onPanelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if ((event.metaKey || event.ctrlKey) && /^[1-9]$/.test(event.key)) {
      const meeting = meetings[Number(event.key) - 1];
      if (!meeting) return;

      event.preventDefault();
      event.stopPropagation();
      openMeeting(meeting.url);
      return;
    }

    if (event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }

    const key = event.key.toLowerCase();
    if (key === "n") {
      event.preventDefault();
      event.stopPropagation();
      setIsAdding(true);
      return;
    }

    if (!meetings.length) return;

    if (key === "j" || key === "k") {
      event.preventDefault();
      event.stopPropagation();
      setSelectedMeetingIndex((current) =>
        key === "j"
          ? (current + 1) % meetings.length
          : (current - 1 + meetings.length) % meetings.length,
      );
      return;
    }

    const meeting = meetings[selectedMeetingIndex];
    if (!meeting) return;

    if (key === "e") {
      event.preventDefault();
      event.stopPropagation();
      openEditDialog(meeting);
      return;
    }

    if (key === "d") {
      event.preventDefault();
      event.stopPropagation();
      deleteMeeting(meeting);
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      event.stopPropagation();
      openMeeting(meeting.url);
    }
  };

  const onDragStart = (event: DragEvent<HTMLDivElement>, meetingId: string) => {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", meetingId);
    setDraggedMeetingId(meetingId);
  };

  const onDrop = (event: DragEvent<HTMLDivElement>, targetId: string) => {
    event.preventDefault();
    const sourceId =
      draggedMeetingId ?? event.dataTransfer.getData("text/plain");
    setDraggedMeetingId(null);
    if (!sourceId || sourceId === targetId) return;

    const sourceIndex = meetings.findIndex(
      (meeting) => meeting.id === sourceId,
    );
    const targetIndex = meetings.findIndex(
      (meeting) => meeting.id === targetId,
    );
    if (sourceIndex === -1 || targetIndex === -1) return;

    const reordered = [...meetings];
    const [movedMeeting] = reordered.splice(sourceIndex, 1);
    if (!movedMeeting) return;
    reordered.splice(targetIndex, 0, movedMeeting);

    reorderMeetings.mutate(
      reordered.map((meeting, index) => ({ ...meeting, position: index + 1 })),
    );
  };

  return (
    <>
      <Modal
        open={isOpen && !isAdding && !editingMeeting}
        onClose={closeMeetings}
        ariaLabel="Meetings"
        className="meeting-modal"
        panelRef={panelRef}
        onKeyDown={onPanelKeyDown}
      >
        <header className="modal__header meeting-modal__header">
          <div>
            <h2 className="modal__title">Meetings</h2>
            <p className="modal__subtitle">Mit ⌘1 bis ⌘9 direkt öffnen</p>
          </div>
          <button
            type="button"
            className="meeting-modal__close"
            aria-label="Meetings schließen"
            onClick={closeMeetings}
          >
            <span aria-hidden="true">×</span>
          </button>
        </header>
        <ModalBody className="meeting-modal__body">
          {meetingsQuery.isLoading ? (
            <div className="meeting-modal__loading" role="status">
              <span className="meeting-modal__status">
                Meetings werden geladen…
              </span>
              <Skeleton className="meeting-modal__skeleton" />
              <Skeleton className="meeting-modal__skeleton" />
              <Skeleton className="meeting-modal__skeleton" />
            </div>
          ) : meetingsQuery.isError ? (
            <p className="meeting-modal__status meeting-modal__status--error">
              Meetings konnten nicht geladen werden.
            </p>
          ) : meetings.length ? (
            <div className="meeting-modal__list">
              {meetings.map((meeting, index) => (
                <div
                  key={meeting.id}
                  className={[
                    "meeting-modal__meeting",
                    draggedMeetingId === meeting.id &&
                      "meeting-modal__meeting--dragging",
                    selectedMeetingIndex === index &&
                      "meeting-modal__meeting--selected",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  draggable
                  onDragStart={(event) => onDragStart(event, meeting.id)}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => onDrop(event, meeting.id)}
                  onDragEnd={() => setDraggedMeetingId(null)}
                >
                  <span className="meeting-modal__index">{index + 1}</span>
                  <button
                    type="button"
                    className="meeting-modal__meeting-open"
                    onClick={() => {
                      if (!draggedMeetingId) openMeeting(meeting.url);
                    }}
                  >
                    <span className="meeting-modal__meeting-name">
                      {meeting.name}
                    </span>
                    <span className="meeting-modal__meeting-url">
                      {meeting.url}
                    </span>
                  </button>
                  <div className="meeting-modal__meeting-actions">
                    <button
                      type="button"
                      className="meeting-modal__meeting-action"
                      aria-label={`Meeting bearbeiten: ${meeting.name}`}
                      onClick={() => openEditDialog(meeting)}
                    >
                      <PencilIcon />
                    </button>
                    <button
                      type="button"
                      className="meeting-modal__meeting-action meeting-modal__meeting-action--delete"
                      aria-label={`Meeting löschen: ${meeting.name}`}
                      onClick={() => deleteMeeting(meeting)}
                    >
                      <TrashIcon />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="meeting-modal__empty">
              <VideoIcon />
              <div>
                <p className="meeting-modal__empty-title">
                  Noch keine Meetings
                </p>
                <p className="meeting-modal__empty-text">
                  Erstelle dein erstes Meeting, um es schnell zu öffnen.
                </p>
              </div>
            </div>
          )}
        </ModalBody>
        <ModalFooter className="meeting-modal__footer">
          <button
            type="button"
            className="meeting-modal__add"
            onClick={() => setIsAdding(true)}
          >
            <span aria-hidden="true">+</span>
            Meeting hinzufügen
          </button>
        </ModalFooter>
      </Modal>

      <Modal
        open={isOpen && isAdding}
        onClose={closeAddDialog}
        ariaLabel="Meeting hinzufügen"
        className="meeting-add-modal"
        panelRef={addPanelRef}
      >
        <ModalHeader title="Meeting hinzufügen" />
        <form onSubmit={(event) => void submit(event)}>
          <ModalBody className="meeting-modal__body">
            <label className="meeting-modal__field">
              <span className="meeting-modal__label">Name</span>
              <input
                className="meeting-modal__input"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
              />
            </label>
            <label className="meeting-modal__field">
              <span className="meeting-modal__label">Link</span>
              <input
                className="meeting-modal__input"
                type="url"
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                required
              />
            </label>
          </ModalBody>
          <ModalFooter>
            <ModalButton onClick={closeAddDialog}>Abbrechen</ModalButton>
            <button
              type="submit"
              className="modal__button modal__button--primary"
              disabled={createMeeting.isPending}
            >
              Speichern
            </button>
          </ModalFooter>
        </form>
      </Modal>

      <Modal
        open={isOpen && editingMeeting !== null}
        onClose={closeEditDialog}
        ariaLabel="Meeting bearbeiten"
        className="meeting-edit-modal"
        panelRef={editPanelRef}
      >
        <ModalHeader title="Meeting bearbeiten" />
        <form onSubmit={(event) => void saveEdit(event)}>
          <ModalBody className="meeting-modal__body">
            <label className="meeting-modal__field">
              <span className="meeting-modal__label">Name</span>
              <input
                className="meeting-modal__input"
                value={editName}
                onChange={(event) => setEditName(event.target.value)}
                required
              />
            </label>
            <label className="meeting-modal__field">
              <span className="meeting-modal__label">Link</span>
              <input
                className="meeting-modal__input"
                type="url"
                value={editUrl}
                onChange={(event) => setEditUrl(event.target.value)}
                required
              />
            </label>
          </ModalBody>
          <ModalFooter>
            <ModalButton onClick={closeEditDialog}>Abbrechen</ModalButton>
            <button
              type="submit"
              className="modal__button modal__button--primary"
              disabled={reorderMeetings.isPending}
            >
              Speichern
            </button>
          </ModalFooter>
        </form>
      </Modal>
    </>
  );
}
