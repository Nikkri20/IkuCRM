import {
  appendActivityLog,
  createActivityEntry,
  trimValue
} from "./workspace-data-service-shared.js";

function normalizeTaskAttachment(attachment, fallbackIndex = 0) {
  const sourceAttachment = attachment && typeof attachment === "object" ? attachment : {};
  return {
    id: String(sourceAttachment.id || `task-attachment-${Date.now()}-${fallbackIndex}`).trim(),
    name: String(sourceAttachment.name || "").trim(),
    category: String(sourceAttachment.category || "Файл").trim(),
    updatedAt: String(sourceAttachment.updatedAt || new Date().toISOString().slice(0, 10)).trim(),
    sizeLabel: String(sourceAttachment.sizeLabel || "").trim(),
    sourceUrl: String(sourceAttachment.sourceUrl || "").trim()
  };
}

function normalizeTaskDraft(taskId, payload) {
  const draft = payload && typeof payload === "object" ? payload : {};
  const dueDate = String(draft.dueDate || new Date().toISOString().slice(0, 10)).trim();
  const updatedAt = String(draft.updatedAt || dueDate || new Date().toISOString().slice(0, 10)).trim();

  return {
    id: String(taskId || draft.id || `task-${Date.now()}`).trim(),
    clientId: String(draft.clientId || "").trim(),
    title: String(draft.title || "").trim(),
    description: String(draft.description || "").trim(),
    dueDate,
    createdAt: String(draft.createdAt || updatedAt).trim(),
    updatedAt,
    attachments: (Array.isArray(draft.attachments) ? draft.attachments : [])
      .map((attachment, index) => normalizeTaskAttachment(attachment, index))
  };
}

function sortTasks(items) {
  return [...(Array.isArray(items) ? items : [])].sort((left, right) => {
    const leftDueDate = String(left?.dueDate || "");
    const rightDueDate = String(right?.dueDate || "");
    const dueDateComparison = leftDueDate.localeCompare(rightDueDate, "ru");

    if (dueDateComparison !== 0) {
      return dueDateComparison;
    }

    const leftUpdatedAt = String(left?.updatedAt || "");
    const rightUpdatedAt = String(right?.updatedAt || "");
    const updatedAtComparison = rightUpdatedAt.localeCompare(leftUpdatedAt, "ru");

    if (updatedAtComparison !== 0) {
      return updatedAtComparison;
    }

    return String(left?.title || "").localeCompare(String(right?.title || ""), "ru");
  });
}

function getClientById(snapshot, clientId) {
  return (Array.isArray(snapshot?.clients) ? snapshot.clients : []).find((client) => client?.id === clientId) || null;
}

function getAssignedLawyerId(snapshot, clientId) {
  return trimValue(snapshot?.clientProfileDirectory?.[clientId]?.lawyerId);
}

function getTaskActivityEntry(snapshot, kind, taskDraft) {
  const task = taskDraft && typeof taskDraft === "object" ? taskDraft : {};
  const clientId = trimValue(task.clientId);
  const client = getClientById(snapshot, clientId);
  const clientName = trimValue(client?.fullName) || "клиент без имени";
  const taskTitle = trimValue(task.title) || "задача без названия";
  const dueDate = trimValue(task.dueDate);
  const relatedLawyerId = getAssignedLawyerId(snapshot, clientId);
  const taskDetails = `Задача «${taskTitle}». Клиент: ${clientName}.${dueDate ? ` Срок: ${dueDate}.` : ""}`;

  const summaryByKind = {
    task_created: `Добавление задачи «${taskTitle}»`,
    task_updated: `Изменение задачи «${taskTitle}»`,
    task_deleted: `Удаление задачи «${taskTitle}»`,
    task_completed: `Завершение задачи «${taskTitle}»`
  };

  const detailByKind = {
    task_created: taskDetails,
    task_updated: taskDetails,
    task_deleted: taskDetails,
    task_completed: taskDetails
  };

  return createActivityEntry(snapshot, {
    kind,
    summary: summaryByKind[kind] || `Изменение задачи «${taskTitle}»`,
    details: detailByKind[kind] || `Клиент: ${clientName}.`,
    targetClientId: clientId,
    targetLawyerId: relatedLawyerId,
    relatedLawyerIds: relatedLawyerId ? [relatedLawyerId] : []
  });
}

function createTasksDataService() {
  return {
    createClientTask(snapshot, payload) {
      const nextTaskId = String(payload?.taskId || `task-${Date.now()}`).trim();
      const nextTask = normalizeTaskDraft(nextTaskId, payload?.draft || {});
      const activityEntry = getTaskActivityEntry(snapshot, "task_created", nextTask);

      return {
        tasks: sortTasks([
          ...(Array.isArray(snapshot.tasks) ? snapshot.tasks : []),
          nextTask
        ]),
        activityLog: appendActivityLog(snapshot?.activityLog, activityEntry),
        createdTaskId: nextTaskId
      };
    },

    updateClientTask(snapshot, payload) {
      const taskId = String(payload?.taskId || "").trim();
      if (!taskId) {
        return {};
      }

      const currentTask = (Array.isArray(snapshot.tasks) ? snapshot.tasks : []).find((taskItem) => taskItem.id === taskId);
      if (!currentTask) {
        return {};
      }

      const nextTask = normalizeTaskDraft(taskId, {
        ...currentTask,
        ...(payload?.draft || {}),
        updatedAt: new Date().toISOString().slice(0, 10)
      });

      return {
        tasks: sortTasks((Array.isArray(snapshot.tasks) ? snapshot.tasks : []).map((taskItem) =>
          taskItem.id === taskId ? nextTask : taskItem
        )),
        activityLog: appendActivityLog(snapshot?.activityLog, getTaskActivityEntry(snapshot, "task_updated", nextTask))
      };
    },

    deleteClientTask(snapshot, payload) {
      const taskId = String(payload?.taskId || "").trim();
      if (!taskId) {
        return {};
      }

      const currentTask = (Array.isArray(snapshot.tasks) ? snapshot.tasks : []).find((taskItem) => taskItem.id === taskId);
      if (!currentTask) {
        return {};
      }

      return {
        tasks: sortTasks((Array.isArray(snapshot.tasks) ? snapshot.tasks : []).filter((taskItem) => taskItem.id !== taskId)),
        activityLog: appendActivityLog(snapshot?.activityLog, getTaskActivityEntry(snapshot, "task_deleted", currentTask))
      };
    },

    completeClientTask(snapshot, payload) {
      const taskId = String(payload?.taskId || "").trim();
      if (!taskId) {
        return {};
      }

      const currentTask = (Array.isArray(snapshot.tasks) ? snapshot.tasks : []).find((taskItem) => taskItem.id === taskId);
      if (!currentTask) {
        return {};
      }

      const nextTask = {
        ...currentTask,
        isCompleted: true,
        completedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString().slice(0, 10)
      };

      return {
        tasks: sortTasks((Array.isArray(snapshot.tasks) ? snapshot.tasks : []).map((taskItem) =>
          taskItem.id === taskId ? nextTask : taskItem
        )),
        activityLog: appendActivityLog(snapshot?.activityLog, getTaskActivityEntry(snapshot, "task_completed", nextTask))
      };
    }
  };
}

const workspaceTasksDataService = {
  createTasksDataService
};

export { createTasksDataService, workspaceTasksDataService };
