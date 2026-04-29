import { documentsShared } from "./clients-documents-shared.js";
import { getClientProfileStore, getTasksStateOwner, getTasksStore } from "./clients-store-access.js";
import { syncStateSliceValue } from "../../runtime/state-slice-utils.js";
import { buildTaskDraft, getEmptyTaskDraft, getTodayDateKey } from "./clients-tasks-shared.js";
import { getClientTaskModalClient, getTasksWithContext } from "./clients-tasks-selectors.js";

function buildTaskAttachmentPreview(file, dataUrl, index) {
  return {
    id: `task-attachment-${Date.now()}-${index}`,
    name: file.name,
    category: "Локальный файл",
    updatedAt: getTodayDateKey(),
    sizeLabel: documentsShared.formatDocumentSize?.(file.size || 0) || "",
    sourceUrl: String(dataUrl || "").trim()
  };
}

function resetTaskAttachmentInputs(component) {
  if (component.$refs.clientTaskAttachmentsInput) {
    component.$refs.clientTaskAttachmentsInput.value = "";
  }

  if (component.$refs.clientTaskAttachmentsInputShared) {
    component.$refs.clientTaskAttachmentsInputShared.value = "";
  }
}

function getClientTaskDraft(component) {
  const tasksStateOwner = getTasksStateOwner(component);
  return tasksStateOwner.clientTaskDraft || getEmptyTaskDraft();
}

function getTaskDownloadHost() {
  return document.querySelector(".organizer-day-modal") || document.body;
}

function clickTaskDownloadLink(link, revokeUrl = "") {
  link.addEventListener("click", (event) => {
    event.stopPropagation();
  });
  link.style.display = "none";
  getTaskDownloadHost().appendChild(link);
  link.click();
  link.remove();

  if (revokeUrl) {
    window.setTimeout(() => URL.revokeObjectURL(revokeUrl), 1000);
  }
}

function downloadTaskAttachmentFile(attachmentItem, lines) {
  if (!attachmentItem) {
    return;
  }

  if (attachmentItem.sourceUrl) {
    const link = document.createElement("a");
    link.href = attachmentItem.sourceUrl;
    link.download = attachmentItem.name || "attachment";
    clickTaskDownloadLink(link);
    return;
  }

  if (typeof File !== "undefined" && attachmentItem.file instanceof File) {
    const fileUrl = URL.createObjectURL(attachmentItem.file);
    const link = document.createElement("a");
    link.href = fileUrl;
    link.download = attachmentItem.file.name || attachmentItem.name || "attachment";
    clickTaskDownloadLink(link, fileUrl);
    return;
  }

  const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
  const blobUrl = URL.createObjectURL(blob);
  const originalName = String(attachmentItem?.name || "attachment").trim();
  const safeName = originalName.replace(/[\\/:*?"<>|]/g, "_") || "attachment";
  const hasExtension = /\.[^.]+$/.test(safeName);
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = hasExtension ? safeName : `${safeName}.txt`;
  clickTaskDownloadLink(link, blobUrl);
}

function createClientsTasksModalController(dependencies) {
  const { readFileAsDataUrl } = dependencies;

  return {
    get canSaveClientTask() {
      const draft = getClientTaskDraft(this);
      return Boolean(
        String(draft.clientId || "").trim()
        && String(draft.title || "").trim()
        && String(draft.dueDate || "").trim()
      );
    },

    get isEditingClientTask() {
      return Boolean(getTasksStateOwner(this).editingClientTaskId);
    },

    get clientTaskModalTitle() {
      return this.isEditingClientTask ? "Редактировать задачу" : "Новая задача";
    },

    get isTaskCompleted() {
      const tasksStateOwner = getTasksStateOwner(this);
      const taskId = String(tasksStateOwner.editingClientTaskId || "").trim();
      if (!taskId) {
        return false;
      }
      const taskItem = getTasksWithContext(this).find((task) => task.id === taskId);
      return Boolean(taskItem?.isCompleted);
    },

    get clientTaskModalClient() {
      return getClientTaskModalClient(this);
    },

    openCreateClientTaskModal(clientId = getClientProfileStore(this).selectedClientId, initialDate = "") {
      const tasksStore = getTasksStore(this);
      const tasksStateOwner = getTasksStateOwner(this);
      const clientProfileStore = getClientProfileStore(this);
      const nextClientId = String(clientId || clientProfileStore.selectedClientId || "").trim();
      if (!nextClientId) {
        return;
      }

      const dueDate = String(initialDate || tasksStore.organizerSelectedDate || getTodayDateKey()).trim();
      syncStateSliceValue(tasksStore, tasksStateOwner, "editingClientTaskId", "");
      syncStateSliceValue(tasksStore, tasksStateOwner, "clientTaskDraft", buildTaskDraft(null, nextClientId, dueDate));
      syncStateSliceValue(tasksStore, tasksStateOwner, "isClientTaskModalOpen", true);
    },

    openEditClientTaskModal(taskId) {
      const tasksStore = getTasksStore(this);
      const tasksStateOwner = getTasksStateOwner(this);
      const taskItem = getTasksWithContext(this).find((taskEntry) => taskEntry.id === taskId);
      if (!taskItem) {
        return;
      }

      syncStateSliceValue(tasksStore, tasksStateOwner, "editingClientTaskId", taskItem.id);
      syncStateSliceValue(tasksStore, tasksStateOwner, "clientTaskDraft", buildTaskDraft(taskItem, taskItem.clientId, taskItem.dueDate));
      syncStateSliceValue(tasksStore, tasksStateOwner, "isClientTaskModalOpen", true);
    },

    closeClientTaskModal() {
      const tasksStore = getTasksStore(this);
      const tasksStateOwner = getTasksStateOwner(this);
      syncStateSliceValue(tasksStore, tasksStateOwner, "isClientTaskModalOpen", false);
      syncStateSliceValue(tasksStore, tasksStateOwner, "editingClientTaskId", "");
      syncStateSliceValue(tasksStore, tasksStateOwner, "clientTaskDraft", getEmptyTaskDraft());
      resetTaskAttachmentInputs(this);
    },

    async handleClientTaskAttachmentsSelected(event) {
      const tasksStore = getTasksStore(this);
      const tasksStateOwner = getTasksStateOwner(this);
      const draft = getClientTaskDraft(this);
      const files = Array.from(event?.target?.files || []);
      if (!files.length) {
        if (event?.target) {
          event.target.value = "";
        }
        return;
      }

      const nextAttachments = await Promise.all(files.map(async (file, index) => {
        const dataUrl = await readFileAsDataUrl(file);
        return buildTaskAttachmentPreview(file, dataUrl, index);
      }));

      syncStateSliceValue(tasksStore, tasksStateOwner, "clientTaskDraft", {
        ...draft,
        attachments: [
          ...(Array.isArray(draft.attachments) ? draft.attachments : []),
          ...nextAttachments
        ]
      });

      if (event?.target) {
        event.target.value = "";
      }
    },

    removeClientTaskDraftAttachment(attachmentId) {
      const tasksStore = getTasksStore(this);
      const tasksStateOwner = getTasksStateOwner(this);
      const draft = getClientTaskDraft(this);
      syncStateSliceValue(tasksStore, tasksStateOwner, "clientTaskDraft", {
        ...draft,
        attachments: (Array.isArray(draft.attachments) ? draft.attachments : [])
          .filter((attachment) => attachment.id !== attachmentId)
      });
    },

    downloadTaskAttachment(attachmentItem) {
      if (!attachmentItem) {
        return;
      }

      downloadTaskAttachmentFile(attachmentItem, [
        `Файл: ${attachmentItem.name || "Без названия"}`,
        `Дата: ${attachmentItem.updatedAt || documentsShared.INSPECTOR_TEXT?.unknownDate || "Не указана"}`
      ]);
    },

    async saveClientTask() {
      if (!this.canSaveClientTask) {
        return;
      }

      const tasksStateOwner = getTasksStateOwner(this);
      const draftSource = getClientTaskDraft(this);
      const draft = {
        ...draftSource,
        clientId: String(draftSource.clientId || "").trim(),
        title: String(draftSource.title || "").trim(),
        description: String(draftSource.description || "").trim(),
        dueDate: String(draftSource.dueDate || "").trim(),
        attachments: (Array.isArray(draftSource.attachments) ? draftSource.attachments : []).map((attachment) => ({
          id: attachment.id,
          name: attachment.name,
          category: attachment.category,
          updatedAt: attachment.updatedAt,
          sizeLabel: attachment.sizeLabel,
          sourceUrl: attachment.sourceUrl
        }))
      };

      const methodName = this.isEditingClientTask ? "updateClientTask" : "createClientTask";
      await this.commitWorkspaceMutation?.(methodName, {
        taskId: tasksStateOwner.editingClientTaskId || "",
        draft
      });

      this.selectOrganizerDate(draft.dueDate);
      this.closeClientTaskModal();
    },

    async completeClientTask() {
      const tasksStateOwner = getTasksStateOwner(this);
      const taskId = String(tasksStateOwner.editingClientTaskId || "").trim();
      if (!taskId) {
        return;
      }

      await this.commitWorkspaceMutation?.("completeClientTask", { taskId });
      this.closeClientTaskModal();
    },

    async deleteClientTask(taskId = "") {
      const tasksStateOwner = getTasksStateOwner(this);
      const draft = getClientTaskDraft(this);
      const nextTaskId = String(taskId || tasksStateOwner.editingClientTaskId || draft.id || "").trim();
      if (!nextTaskId) {
        return;
      }

      const targetTask = getTasksWithContext(this).find((taskItem) => taskItem.id === nextTaskId);
      const taskLabel = targetTask?.title || "эту задачу";
      if (!window.confirm(`Удалить задачу «${taskLabel}»?`)) {
        return;
      }

      await this.commitWorkspaceMutation?.("deleteClientTask", {
        taskId: nextTaskId
      });

      if (tasksStateOwner.editingClientTaskId === nextTaskId) {
        this.closeClientTaskModal();
      }
    }
  };
}

const clientsTasksModalController = {
  createClientsTasksModalController
};

export { clientsTasksModalController, createClientsTasksModalController };
