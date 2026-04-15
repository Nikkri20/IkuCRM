import { registerMockData } from "../../app/runtime/mock-runtime-registry.js";

function createClient(id, fullName, phone, email, regionName, regionIdent, city, createdAt, statusKey) {
  return {
    id,
    fullName,
    phone,
    email,
    regionName,
    regionIdent,
    city,
    createdAt,
    statusKey
  };
}

function createCourt(id, name, address, tone, note, sourceUrl) {
  return {
    id,
    name,
    address,
    tone,
    note,
    sourceUrl
  };
}

function createRegionDocument(id, name, category, updatedAt) {
  return {
    id,
    name,
    category,
    updatedAt
  };
}

function createClientDocument(id, name, category, updatedAt) {
  return {
    id,
    name,
    category,
    updatedAt
  };
}

function createLawyer(id, fullName, email, isRegional, regionIdents, subordinateIds) {
  return {
    id,
    fullName,
    email,
    avatarUrl: "",
    isRegional: Boolean(isRegional),
    regionIdents: Array.isArray(regionIdents) ? [...regionIdents] : [],
    subordinateIds: Array.isArray(subordinateIds) ? [...subordinateIds] : []
  };
}

function createTaskAttachment(id, name, category, updatedAt, sizeLabel = "", sourceUrl = "") {
  return {
    id,
    name,
    category,
    updatedAt,
    sizeLabel,
    sourceUrl
  };
}

function createClientTask(id, clientId, title, description, dueDate, attachments = []) {
  return {
    id,
    clientId,
    title,
    description,
    dueDate,
    createdAt: dueDate,
    updatedAt: dueDate,
    attachments: Array.isArray(attachments) ? [...attachments] : []
  };
}

function formatLocalDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(date, days) {
  const nextDate = new Date(date);
  nextDate.setDate(nextDate.getDate() + days);
  return nextDate;
}

function formatIsoDateTime(date, hours = 10, minutes = 0) {
  const nextDate = new Date(date);
  nextDate.setHours(hours, minutes, 0, 0);
  return nextDate.toISOString();
}

function buildClientDocumentDirectory(clients) {
  return Object.fromEntries((clients || []).map((client, index) => {
    const documents = [];

    if (index % 2 === 0) {
      documents.push(
        createClientDocument(
          `client-doc-${client.id}-1`,
          "Паспорт клиента.pdf",
          "Документ",
          "2026-03-29"
        )
      );
    }

    if (index % 3 === 0) {
      documents.push(
        createClientDocument(
          `client-doc-${client.id}-2`,
          "Доверенность.docx",
          "Шаблон",
          "2026-03-27"
        )
      );
    }

    if (client.id === "client-011") {
      documents.push(
        createClientDocument(
          "client-doc-client-011-2",
          "Проект искового заявления.pdf",
          "Проект",
          "2026-05-27"
        ),
        createClientDocument(
          "client-doc-client-011-3",
          "Расчет требований.xlsx",
          "Расчет",
          "2026-05-28"
        ),
        createClientDocument(
          "client-doc-client-011-4",
          "Позиция по делу.docx",
          "Позиция",
          "2026-05-29"
        )
      );
    }

    if (!documents.length) {
      return [client.id, { documents: [] }];
    }

    return [client.id, { documents }];
  }));
}

function buildNormalizedClientProfileDirectory(clients) {
  return Object.fromEntries((clients || []).map((client, index) => {
    const emailAlias = String(client.email || "").split("@")[0] || `client${index + 1}`;

    return [client.id, {
      avatarUrl: "",
      lawyerId: "",
      telegram: index % 3 === 0 ? `@${emailAlias}` : "",
      vk: index % 4 === 0 ? `vk.com/${emailAlias}` : ""
    }];
  }));
}

function buildLawyers() {
  const artemZakharov = createLawyer(
    "lawyer-001",
    "Захаров Артём Валерьевич",
    "artem.zakharov@uraladvokat.ru",
    true,
    ["66"],
    ["lawyer-002", "lawyer-003"]
  );
  artemZakharov.avatarUrl = "../assets/branding/artem-zakharov.png";
  const victoriaBelova = createLawyer(
    "lawyer-002",
    "Белова Виктория Андреевна",
    "victoria.belova@uraladvokat.ru",
    false,
    ["66"],
    []
  );
  victoriaBelova.avatarUrl = "../assets/branding/victoria-belova.png";

  return [
    artemZakharov,
    victoriaBelova,
    createLawyer("lawyer-003", "Мартынов Денис Олегович", "denis.martynov@uraladvokat.ru", false, ["66"], []),
    createLawyer("lawyer-004", "Фёдорова Анна Сергеевна", "anna.fedorova@uraladvokat.ru", true, ["74", "72"], ["lawyer-005"]),
    createLawyer("lawyer-005", "Чернов Никита Игоревич", "nikita.chernov@uraladvokat.ru", false, ["74", "72"], []),
    createLawyer("lawyer-006", "Дорохина Наталья Владимировна", "natalia.dorokhina@uraladvokat.ru", true, ["47", "50", "23"], []),
    createLawyer("lawyer-007", "Гайнутдинов Тимур Рустамович", "timur.gainutdinov@uraladvokat.ru", false, ["16", "54"], [])
  ];
}

function buildClientTasks(clients, clientDocumentDirectory) {
  const clientIds = (Array.isArray(clients) ? clients : []).map((client) => client.id);
  const today = new Date();
  const taskBlueprints = [
    {
      clientId: clientIds[0],
      title: "Собрать финальный пакет документов",
      description: "Проверить комплектность документов клиента и подготовить пакет для подачи в госорган.",
      offsetDays: 1,
      attachmentCount: 1
    },
    {
      clientId: clientIds[1],
      title: "Согласовать дату заседания",
      description: "Связаться с клиентом, подтвердить удобное время и отправить напоминание по заседанию.",
      offsetDays: 2,
      attachmentCount: 0
    },
    {
      clientId: clientIds[2],
      title: "Подготовить пояснение для суда",
      description: "Обновить текст пояснения, проверить новые вводные и приложить нужные документы.",
      offsetDays: 3,
      attachmentCount: 1
    },
    {
      clientId: clientIds[3],
      title: "Назначить звонок с клиентом",
      description: "Собрать уточнения по делу и сверить следующий шаг с ответственным юристом.",
      offsetDays: 4,
      attachmentCount: 0
    },
    {
      clientId: clientIds[4],
      title: "Отправить доверенность на подпись",
      description: "Подготовить и отправить доверенность клиенту, затем проверить возврат подписанной версии.",
      offsetDays: 5,
      attachmentCount: 1
    },
    {
      clientId: clientIds[6],
      title: "Проверить статус рассмотрения",
      description: "Уточнить движение дела в органе и обновить внутренний статус клиента.",
      offsetDays: 6,
      attachmentCount: 0
    },
    {
      clientId: clientIds[8],
      title: "Подготовить комплект приложений",
      description: "Проверить приложения к заявлению и сверить их с чек-листом по региону.",
      offsetDays: 8,
      attachmentCount: 1
    },
    {
      clientId: clientIds[10],
      title: "Сверить замечания по документам",
      description: "Собрать замечания от клиента, обновить пакет и передать его в работу юристу.",
      offsetDays: 10,
      attachmentCount: 1
    },
    {
      clientId: clientIds[10],
      title: "Подготовить проект позиции для суда",
      description: "Собрать ключевые доводы по делу и сверить их с документами перед финальной подготовкой пакета.",
      dueDate: "2026-06-05",
      attachmentCount: 1
    },
    {
      clientId: clientIds[10],
      title: "Проверить расчет требований",
      description: "Обновить расчет, сверить суммы с документами и отметить спорные места для обсуждения.",
      dueDate: "2026-06-05",
      attachmentCount: 1
    },
    {
      clientId: clientIds[10],
      title: "Собрать финальные приложения к иску",
      description: "Проверить список приложений, убрать дубли и подготовить комплект для передачи в суд.",
      dueDate: "2026-06-14",
      attachmentCount: 2
    },
    {
      clientId: clientIds[14],
      title: "Подготовить клиента к заседанию",
      description: "Собрать ключевые тезисы и отправить клиенту краткий план созвона перед заседанием.",
      offsetDays: 12,
      attachmentCount: 0
    },
    {
      clientId: clientIds[18],
      title: "Проверить комплект для подачи",
      description: "Финально пройтись по списку обязательных документов и уточнить срок отправки.",
      offsetDays: 14,
      attachmentCount: 1
    },
    {
      clientId: clientIds[24],
      title: "Согласовать обновленный статус",
      description: "Проверить, что клиент понимает текущий этап, и зафиксировать договоренности по срокам.",
      offsetDays: 17,
      attachmentCount: 0
    },
    {
      clientId: clientIds[31],
      title: "Подготовить документы к архиву",
      description: "Собрать закрывающие документы по делу и отметить, чего еще не хватает для завершения.",
      offsetDays: 20,
      attachmentCount: 1
    }
  ];

  return taskBlueprints
    .filter((item) => item.clientId)
    .map((item, index) => {
      const taskId = `task-${String(index + 1).padStart(3, "0")}`;
      const dueDate = item.dueDate || formatLocalDateKey(addDays(today, item.offsetDays));
      const defaultAttachments = (clientDocumentDirectory?.[item.clientId]?.documents || [])
        .slice(0, item.attachmentCount)
        .map((documentItem, attachmentIndex) => createTaskAttachment(
          `${taskId}-attachment-${attachmentIndex + 1}`,
          documentItem.name,
          documentItem.category,
          documentItem.updatedAt,
          documentItem.sizeLabel || "",
          ""
        ));
      const attachments = taskId === "task-001"
        ? [
            createTaskAttachment(
              `${taskId}-attachment-1`,
              "Выписка из ЕГРН.pdf",
              "Подтверждение",
              "2026-05-13",
              "",
              ""
            )
          ]
        : defaultAttachments;

      return createClientTask(
        taskId,
        item.clientId,
        item.title,
        item.description,
        dueDate,
        attachments
      );
    });
}

function buildClientLawyerAssignments(clients) {
  const lawyerRotationByRegion = {
    "66": ["lawyer-001", "lawyer-002", "lawyer-003"],
    "74": ["lawyer-004", "lawyer-005"],
    "72": ["lawyer-004", "lawyer-005"],
    "47": ["lawyer-006"],
    "50": ["lawyer-006"],
    "23": ["lawyer-006"],
    "16": ["lawyer-007"],
    "54": ["lawyer-007"]
  };

  return Object.fromEntries((clients || []).map((client, index) => {
    const regionLawyers = lawyerRotationByRegion[client.regionIdent] || [];

    if (!regionLawyers.length || index % 7 === 0) {
      return [client.id, ""];
    }

    return [client.id, regionLawyers[index % regionLawyers.length]];
  }));
}

function createActivityLogEntry(id, actorName, actorRole, kind, summary, details, createdAt, relatedLawyerIds = [], targetLawyerId = "", targetClientId = "") {
  return {
    id,
    actorName,
    actorRole,
    kind,
    summary,
    details,
    createdAt,
    relatedLawyerIds: Array.isArray(relatedLawyerIds) ? [...relatedLawyerIds] : [],
    targetLawyerId,
    targetClientId
  };
}

function buildActivityLog(clients, lawyers, tasks, clientProfileDirectory) {
  const today = new Date();
  const clientMap = Object.fromEntries((Array.isArray(clients) ? clients : []).map((client) => [client.id, client]));
  const lawyerMap = Object.fromEntries((Array.isArray(lawyers) ? lawyers : []).map((lawyer) => [lawyer.id, lawyer]));
  const taskMap = Object.fromEntries((Array.isArray(tasks) ? tasks : []).map((task) => [task.id, task]));
  const getAssignedLawyerId = (clientId) => String(clientProfileDirectory?.[clientId]?.lawyerId || "").trim();

  const taskOne = taskMap["task-001"];
  const taskThree = taskMap["task-003"];
  const taskFive = taskMap["task-005"];

  return [
    createActivityLogEntry(
      "activity-017",
      "Александр Сергеевич Орлов",
      "Глава",
      "region_document_added",
      "Добавление файла «Статистика дел.xlsx»",
      "Файл «Статистика дел.xlsx» добавлен в материалы региона Свердловская область.",
      formatIsoDateTime(new Date(2026, 4, 13), 6, 20)
    ),
    createActivityLogEntry(
      "activity-001",
      "Александр Сергеевич Орлов",
      "Глава",
      "task_deleted",
      `Удаление задачи «${taskFive?.title || "Проверить комплект"}»`,
      `Задача «${taskFive?.title || "Проверить комплект"}». Клиент: ${clientMap[taskFive?.clientId]?.fullName || "клиент"}.`,
      formatIsoDateTime(addDays(today, -1), 16, 15),
      [getAssignedLawyerId(taskFive?.clientId)],
      getAssignedLawyerId(taskFive?.clientId),
      taskFive?.clientId || ""
    ),
    createActivityLogEntry(
      "activity-002",
      "Александр Сергеевич Орлов",
      "Глава",
      "client_assigned",
      `Назначил клиента «${clientMap["client-004"]?.fullName || "Клиент"}»`,
      `Клиент ${clientMap["client-004"]?.fullName || "клиент"} закреплён за ${lawyerMap["lawyer-005"]?.fullName || "юристом"}.`,
      formatIsoDateTime(addDays(today, -1), 12, 40),
      ["lawyer-005"],
      "lawyer-005",
      "client-004"
    ),
    createActivityLogEntry(
      "activity-003",
      "Фёдорова Анна Сергеевна",
      "Региональный юрист",
      "subordinate_added",
      `Добавил в команду «${lawyerMap["lawyer-005"]?.fullName || "Юрист"}»`,
      `${lawyerMap["lawyer-005"]?.fullName || "Юрист"} теперь работает в команде ${lawyerMap["lawyer-004"]?.fullName || "куратора"}.`,
      formatIsoDateTime(addDays(today, -2), 17, 20),
      ["lawyer-004", "lawyer-005"],
      "lawyer-004"
    ),
    createActivityLogEntry(
      "activity-004",
      "Дорохина Наталья Владимировна",
      "Региональный юрист",
      "lawyer_region_added",
      "Добавил регион «Краснодарский край»",
      "Краснодарский край добавлен в зону ответственности Крыловой Натальи Владимировны.",
      formatIsoDateTime(addDays(today, -3), 11, 30),
      ["lawyer-006"],
      "lawyer-006"
    ),
    createActivityLogEntry(
      "activity-005",
      "Александр Сергеевич Орлов",
      "Глава",
      "task_updated",
      `Изменение задачи «${taskThree?.title || "Подготовить пояснение"}»`,
      `Задача «${taskThree?.title || "Подготовить пояснение"}». Клиент: ${clientMap[taskThree?.clientId]?.fullName || "клиент"}.`,
      formatIsoDateTime(addDays(today, -4), 15, 5),
      [getAssignedLawyerId(taskThree?.clientId)],
      getAssignedLawyerId(taskThree?.clientId),
      taskThree?.clientId || ""
    ),
    createActivityLogEntry(
      "activity-006",
      "Захаров Артём Валерьевич",
      "Региональный юрист",
      "task_created",
      `Добавление задачи «${taskOne?.title || "Собрать пакет"}»`,
      `Задача «${taskOne?.title || "Собрать пакет"}». Клиент: ${clientMap[taskOne?.clientId]?.fullName || "клиент"}.`,
      formatIsoDateTime(addDays(today, -5), 10, 10),
      [getAssignedLawyerId(taskOne?.clientId)],
      getAssignedLawyerId(taskOne?.clientId),
      taskOne?.clientId || ""
    ),
    createActivityLogEntry(
      "activity-007",
      "Александр Сергеевич Орлов",
      "Глава",
      "client_unassigned",
      `Снял клиента «${clientMap["client-022"]?.fullName || "Клиент"}»`,
      `Клиент ${clientMap["client-022"]?.fullName || "клиент"} больше не закреплён за ${lawyerMap["lawyer-007"]?.fullName || "юристом"}.`,
      formatIsoDateTime(addDays(today, -6), 14, 45),
      ["lawyer-007"],
      "lawyer-007",
      "client-022"
    ),
    createActivityLogEntry(
      "activity-008",
      "Александр Сергеевич Орлов",
      "Глава",
      "lawyer_created",
      `Добавил юриста «${lawyerMap["lawyer-002"]?.fullName || "Юрист"}»`,
      `Новый юрист ${lawyerMap["lawyer-002"]?.fullName || "юрист"} приглашён в команду.`,
      formatIsoDateTime(addDays(today, -7), 9, 25),
      ["lawyer-002"],
      "lawyer-002"
    ),
    createActivityLogEntry(
      "activity-009",
      "Александр Сергеевич Орлов",
      "Глава",
      "lawyer_region_added",
      "Добавление региона «Свердловская область»",
      `${lawyerMap["lawyer-001"]?.fullName || "Юрист"} закреплён за регионом Свердловская область.`,
      formatIsoDateTime(addDays(today, -2), 13, 10),
      ["lawyer-001"],
      "lawyer-001"
    ),
    createActivityLogEntry(
      "activity-010",
      "Александр Сергеевич Орлов",
      "Глава",
      "subordinate_added",
      `Добавление в команду «${lawyerMap["lawyer-002"]?.fullName || "Юрист"}»`,
      `${lawyerMap["lawyer-002"]?.fullName || "Юрист"} теперь работает в команде ${lawyerMap["lawyer-001"]?.fullName || "регионального юриста"}.`,
      formatIsoDateTime(addDays(today, -1), 11, 35),
      ["lawyer-001", "lawyer-002"],
      "lawyer-001"
    ),
    createActivityLogEntry(
      "activity-011",
      "Захаров Артём Валерьевич",
      "Региональный юрист",
      "client_assigned",
      `Назначил клиента «${clientMap["client-008"]?.fullName || "Клиент"}»`,
      `Клиент ${clientMap["client-008"]?.fullName || "клиент"} закреплён за ${lawyerMap["lawyer-002"]?.fullName || "юристом"}.`,
      formatIsoDateTime(addDays(today, -1), 15, 5),
      ["lawyer-001", "lawyer-002"],
      "lawyer-001",
      "client-008"
    ),
    createActivityLogEntry(
      "activity-012",
      "Захаров Артём Валерьевич",
      "Региональный юрист",
      "task_created",
      `Добавил задачу «${taskThree?.title || "Подготовить пояснение"}»`,
      `Задача создана по клиенту ${clientMap[taskThree?.clientId]?.fullName || "клиент"}.`,
      formatIsoDateTime(addDays(today, -2), 10, 20),
      ["lawyer-001"],
      "lawyer-001",
      taskThree?.clientId || ""
    ),
    createActivityLogEntry(
      "activity-013",
      "Захаров Артём Валерьевич",
      "Региональный юрист",
      "task_updated",
      `Изменил задачу «${taskOne?.title || "Собрать пакет"}»`,
      `Обновил срок и описание задачи по клиенту ${clientMap[taskOne?.clientId]?.fullName || "клиент"}.`,
      formatIsoDateTime(addDays(today, -2), 16, 45),
      ["lawyer-001"],
      "lawyer-001",
      taskOne?.clientId || ""
    ),
    createActivityLogEntry(
      "activity-014",
      "Захаров Артём Валерьевич",
      "Региональный юрист",
      "lawyer_region_removed",
      "Снял регион «Челябинская область»",
      `${lawyerMap["lawyer-001"]?.fullName || "Юрист"} убрал Челябинскую область из зоны ответственности.`,
      formatIsoDateTime(addDays(today, -3), 12, 15),
      ["lawyer-001"],
      "lawyer-001"
    ),
    createActivityLogEntry(
      "activity-015",
      "Захаров Артём Валерьевич",
      "Региональный юрист",
      "subordinate_removed",
      `Убрал из команды «${lawyerMap["lawyer-003"]?.fullName || "Юрист"}»`,
      `${lawyerMap["lawyer-003"]?.fullName || "Юрист"} больше не закреплён за ${lawyerMap["lawyer-001"]?.fullName || "региональным юристом"}.`,
      formatIsoDateTime(addDays(today, -4), 9, 50),
      ["lawyer-001", "lawyer-003"],
      "lawyer-001"
    ),
    createActivityLogEntry(
      "activity-016",
      "Захаров Артём Валерьевич",
      "Региональный юрист",
      "client_unassigned",
      `Снял клиента «${clientMap["client-011"]?.fullName || "Клиент"}»`,
      `Клиент ${clientMap["client-011"]?.fullName || "клиент"} больше не закреплён за ${lawyerMap["lawyer-003"]?.fullName || "юристом"}.`,
      formatIsoDateTime(addDays(today, -4), 14, 25),
      ["lawyer-001", "lawyer-003"],
      "lawyer-001",
      "client-011"
    )
  ].filter((entry) => entry.relatedLawyerIds.every(Boolean));
}

const IKU_MOCK_DATA = {
  auth: {
    demoEmail: "",
    demoPassword: "",
    codeLength: 6
  },
  workspace: {
    organizer: {
      title: "Органайзер",
      text: "Здесь позже будут календарь, задачи и напоминания. Пока это заглушка для проверки поведения общей рабочей области.",
      cardTitle: "Органайзер",
      cardText: "Календарь, задачи и напоминания будут собраны в одной рабочей области."
    },
    lawyers: {
      title: "Юристы",
      text: "Здесь позже будет рабочий раздел юристов: задачи, процессы, суды и сопровождение клиентов.",
      cardTitle: "Юристы",
      cardText: "Здесь позже будет рабочий раздел юристов с судами, процессами и командной работой."
    }
  },
  account: {
    name: "Александр Сергеевич Орлов",
    role: "Глава",
    email: "alex32424@mail.ru",
    avatarUrl: "../assets/branding/alexander-orlov.png",
    assignedRegionIdent: "",
    assignedRegionName: ""
  },
  clientStatuses: {
    newDeal: {
      label: "Новый договор",
      tone: "new"
    },
    collectingDocs: {
      label: "Сбор документов",
      tone: "collecting"
    },
    preparingForAuthorities: {
      label: "Подготовка документов для подачи в органы",
      tone: "authorities"
    },
    underReview: {
      label: "Документы на рассмотрении в гос органе",
      tone: "review"
    },
    preparingForCourt: {
      label: "Подготовка документов для суда",
      tone: "courtPrep"
    },
    inCourt: {
      label: "Судебный процесс",
      tone: "court"
    },
    terminated: {
      label: "Договор расторгнут",
      tone: "terminated"
    },
    completed: {
      label: "Получил квартиру",
      tone: "completed"
    }
  },
  regionCourtDirectory: {
    "66": {
      regionName: "Свердловская область",
      courts: [
        createCourt(
          "court-66-1",
          "Свердловский областной суд",
          "620019, Екатеринбург, ул. Московская, 120",
          "good",
          "Внутренняя пометка: процесс идет предсказуемо, но лучше заранее проверять комплектность приложений.",
          "https://www.consultant.ru/document/cons_doc_LAW_56552/277455b734b1189395abb136aa85d8abc6ae9825/"
        ),
        createCourt(
          "court-66-2",
          "Арбитражный суд Свердловской области",
          "620000, Екатеринбург, пер. Вениамина Яковлева, стр. 1",
          "bad",
          "Внутренняя пометка: закладывать запас по срокам на прием документов и движение дела.",
          "https://www.law.ru/assvo"
        )
      ]
    },
    "74": {
      regionName: "Челябинская область",
      courts: [
        createCourt(
          "court-74-1",
          "Челябинский областной суд",
          "454006, Челябинск, ул. Труда, 34",
          "good",
          "Внутренняя пометка: обычно без сюрпризов, но по сложным делам лучше готовить расширенное пояснение.",
          "https://www.consultant.ru/document/cons_doc_LAW_56552/c25e25c3ee9ce987dba41e9987b1d49e7a0b7293/"
        ),
        createCourt(
          "court-74-2",
          "Арбитражный суд Челябинской области",
          "454091, Челябинск, ул. Воровского, 2",
          "bad",
          "Внутренняя пометка: команда отмечает плотную загрузку, лучше не тянуть с подачей и ходатайствами.",
          "https://www.law.ru/ascho"
        )
      ]
    },
    "72": {
      regionName: "Тюменская область",
      courts: [
        createCourt(
          "court-72-1",
          "Тюменский областной суд",
          "625038, Тюмень, ул. 8 Марта, 1",
          "good",
          "Внутренняя пометка: площадка комфортная, но лучше заранее резервировать время под подачу объемных материалов.",
          "https://www.consultant.ru/document/cons_doc_LAW_56552/451c8148e025d053cb2a093316c792277f7157e0/"
        ),
        createCourt(
          "court-72-2",
          "Арбитражный суд Тюменской области",
          "625052, Тюмень, ул. Ленина, 74",
          "bad",
          "Внутренняя пометка: по опыту команды, лучше сразу нести полный пакет и дублировать ключевые приложения.",
          "https://www.law.ru/astyuo"
        )
      ]
    },
    "47": {
      regionName: "Ленинградская область",
      courts: [
        createCourt(
          "court-47-1",
          "Ленинградский областной суд",
          "191187, Санкт-Петербург, наб. реки Фонтанки, 6",
          "good",
          "Внутренняя пометка: место понятное для работы, но стоит заранее продумывать логистику по времени.",
          "https://www.consultant.ru/document/cons_doc_LAW_56552/0e8cda355361fdc532bad593fb3b5242f52eebab/"
        ),
        createCourt(
          "court-47-2",
          "Арбитражный суд города Санкт-Петербурга и Ленинградской области",
          "191124, Санкт-Петербург, ул. Смольного, 6 стр. 1",
          "bad",
          "Внутренняя пометка: юристы отмечают высокую нагрузку и необходимость заранее готовить весь комплект.",
          "https://www.consultant.ru/document/cons_doc_LAW_56549/37acf7e985d47f5de13f5cdea9ce0d46ec0024e4/"
        )
      ]
    },
    "50": {
      regionName: "Московская область",
      courts: [
        createCourt(
          "court-50-1",
          "Московский областной суд",
          "143411, Красногорск, бульвар Строителей, 4, корп. 3",
          "good",
          "Внутренняя пометка: работать можно спокойно, но в процессуальных вопросах лучше не надеяться на устные договоренности.",
          "https://www.consultant.ru/document/cons_doc_LAW_56552/df29b665c7c31ab34fbdd04453337e8f69d9640c/"
        ),
        createCourt(
          "court-50-2",
          "Арбитражный суд Московской области",
          "107053, Москва, просп. Академика Сахарова, 18",
          "bad",
          "Внутренняя пометка: закладывать время на очередь и движение документов, особенно по срочным вопросам.",
          "https://www.law.ru/asmo"
        )
      ]
    },
    "23": {
      regionName: "Краснодарский край",
      courts: [
        createCourt(
          "court-23-1",
          "Краснодарский краевой суд",
          "350020, Краснодар, ул. Красная, 10",
          "good",
          "Внутренняя пометка: по опыту команды, площадка понятная, но лучше готовить резерв времени на приемные окна.",
          "https://www.consultant.ru/document/cons_doc_LAW_56552/483e9f9af05ccb13001f0a32f95e43bb1a559daf/"
        ),
        createCourt(
          "court-23-2",
          "Арбитражный суд Краснодарского края",
          "350063, Краснодар, ул. Постовая, 32",
          "bad",
          "Внутренняя пометка: юристы отмечают высокую загруженность, лучше заранее планировать подачу и уточнения.",
          "https://www.law.ru/askk"
        )
      ]
    },
    "16": {
      regionName: "Республика Татарстан",
      courts: [
        createCourt(
          "court-16-1",
          "Верховный Суд Республики Татарстан",
          "420015, Казань, ул. Пушкина, 72/2",
          "good",
          "Внутренняя пометка: в целом предсказуемая площадка, но лучше приходить с полностью собранным пакетом.",
          "https://www.consultant.ru/document/cons_doc_LAW_56552/3ce45c68c95e8a822a9fc6d5e916a76c874a58b9/"
        ),
        createCourt(
          "court-16-2",
          "Арбитражный суд Республики Татарстан",
          "420107, Казань, ул. Ново-Песочная, 40",
          "bad",
          "Внутренняя пометка: команда советует держать под рукой короткую навигацию по материалам дела и копии всего пакета.",
          "https://www.consultant.ru/document/cons_doc_LAW_56549/5e7eda1f46cc33d3c7c274f040dc68efe93521cf/"
        )
      ]
    },
    "54": {
      regionName: "Новосибирская область",
      courts: [
        createCourt(
          "court-54-1",
          "Новосибирский областной суд",
          "630091, Новосибирск, ул. Писарева, 35",
          "good",
          "Внутренняя пометка: площадка обычно рабочая, но лучше не откладывать отправку дополнительных документов.",
          "https://www.consultant.ru/document/cons_doc_LAW_56552/9c36ef151e8b48bbad65cdbb537d39abd0fe018a/"
        ),
        createCourt(
          "court-54-2",
          "Арбитражный суд Новосибирской области",
          "630102, Новосибирск, ул. Нижегородская, 6",
          "bad",
          "Внутренняя пометка: по опыту команды, стоит закладывать запас по срокам и держать структуру материалов максимально простой.",
          "https://www.consultant.ru/document/cons_doc_LAW_56549/e7906d7522c07861887cd0bde4c54d2eddd2a5c5/"
        )
      ]
    }
  },
  regionDocumentDirectory: {
    "66": {
      regionName: "Свердловская область",
      documents: [
        createRegionDocument("doc-66-1", "Шаблон искового заявления.pdf", "Шаблон", "2026-03-28"),
        createRegionDocument("doc-66-2", "Памятка по госпошлине.docx", "Памятка", "2026-03-25")
      ]
    },
    "74": {
      regionName: "Челябинская область",
      documents: [
        createRegionDocument("doc-74-1", "Чек-лист для подачи в суд.pdf", "Чек-лист", "2026-03-24")
      ]
    },
    "72": {
      regionName: "Тюменская область",
      documents: [
        createRegionDocument("doc-72-1", "Сопроводительное письмо.docx", "Шаблон", "2026-03-22")
      ]
    },
    "47": {
      regionName: "Ленинградская область",
      documents: [
        createRegionDocument("doc-47-1", "Маршрут подачи документов.pdf", "Памятка", "2026-03-21")
      ]
    },
    "50": {
      regionName: "Московская область",
      documents: [
        createRegionDocument("doc-50-1", "Опись приложений.xlsx", "Таблица", "2026-03-27"),
        createRegionDocument("doc-50-2", "Образец ходатайства.docx", "Шаблон", "2026-03-20")
      ]
    },
    "23": {
      regionName: "Краснодарский край",
      documents: [
        createRegionDocument("doc-23-1", "Пакет для первичной подачи.pdf", "Пакет", "2026-03-19")
      ]
    },
    "16": {
      regionName: "Республика Татарстан",
      documents: [
        createRegionDocument("doc-16-1", "Региональные реквизиты.pdf", "Реквизиты", "2026-03-18")
      ]
    },
    "54": {
      regionName: "Новосибирская область",
      documents: [
        createRegionDocument("doc-54-1", "Проверка комплекта документов.docx", "Чек-лист", "2026-03-17")
      ]
    }
  },
  clients: [
    createClient("client-001", "Попова Ника Артёмовна", "+7 (343) 201-14-27", "moon_girl98@mail.ru", "Свердловская область", "66", "Екатеринбург", "2026-03-30", "inCourt"),
    createClient("client-002", "Фёдоров Игорь Демидович", "+7 (343) 229-88-14", "igor1985ekb@yandex.ru", "Свердловская область", "66", "Нижний Тагил", "2026-03-29", "preparingForCourt"),
    createClient("client-003", "Жукова Анастасия Игоревна", "+7 (343) 315-46-90", "nastena_zh@gmail.com", "Свердловская область", "66", "Каменск-Уральский", "2026-03-28", "collectingDocs"),
    createClient("client-004", "Седов Михаил Романович", "+7 (343) 244-72-51", "mishka_s@mail.ru", "Свердловская область", "66", "Екатеринбург", "2026-03-27", "newDeal"),
    createClient("client-005", "Киселева Марина Андреевна", "+7 (343) 311-09-44", "marina_k@yandex.ru", "Свердловская область", "66", "Первоуральск", "2026-03-26", "underReview"),
    createClient("client-006", "Тарасов Павел Николаевич", "+7 (343) 278-51-20", "pasha74@bk.ru", "Свердловская область", "66", "Верхняя Пышма", "2026-03-25", "preparingForAuthorities"),
    createClient("client-007", "Воронова Елена Сергеевна", "+7 (343) 298-43-11", "lenochka1993@mail.ru", "Свердловская область", "66", "Березовский", "2026-03-24", "completed"),
    createClient("client-008", "Зайцев Кирилл Олегович", "+7 (3435) 44-18-77", "zaya_kirill@yandex.ru", "Свердловская область", "66", "Нижний Тагил", "2026-03-23", "collectingDocs"),
    createClient("client-009", "Миронова Софья Ильинична", "+7 (3439) 31-62-48", "sofi_mir@gmail.com", "Свердловская область", "66", "Каменск-Уральский", "2026-03-22", "underReview"),
    createClient("client-010", "Некрасов Артём Витальевич", "+7 (343) 227-66-40", "nekrasav@mail.ru", "Свердловская область", "66", "Екатеринбург", "2026-03-21", "newDeal"),
    createClient("client-011", "Колесникова Ольга Денисовна", "+7 (343) 216-54-81", "olgakolesnik@inbox.ru", "Свердловская область", "66", "Новоуральск", "2026-03-20", "preparingForCourt"),
    createClient("client-012", "Буров Матвей Сергеевич", "+7 (34385) 7-14-55", "matveyka_b@yandex.ru", "Свердловская область", "66", "Серов", "2026-03-19", "terminated"),
    createClient("client-013", "Рябова Ксения Викторовна", "+7 (34365) 4-88-19", "ksusha1997@gmail.com", "Свердловская область", "66", "Асбест", "2026-03-18", "collectingDocs"),
    createClient("client-014", "Леонтьев Денис Андреевич", "+7 (343) 389-77-12", "den_le@mail.ru", "Свердловская область", "66", "Екатеринбург", "2026-03-17", "preparingForAuthorities"),
    createClient("client-015", "Орлова Полина Максимовна", "+7 (343) 304-21-33", "polka_or@yandex.ru", "Свердловская область", "66", "Первоуральск", "2026-03-16", "underReview"),
    createClient("client-016", "Гусев Никита Евгеньевич", "+7 (343) 251-40-29", "goose_n@bk.ru", "Свердловская область", "66", "Верхняя Пышма", "2026-03-15", "completed"),
    createClient("client-017", "Беляева Ирина Алексеевна", "+7 (343) 220-13-67", "belyaeva_91@gmail.com", "Свердловская область", "66", "Екатеринбург", "2026-03-14", "preparingForCourt"),
    createClient("client-018", "Синицын Роман Павлович", "+7 (3435) 46-90-10", "roma_s@mail.ru", "Свердловская область", "66", "Нижний Тагил", "2026-03-13", "inCourt"),
    createClient("client-019", "Ефимова Дарья Романовна", "+7 (3439) 39-08-72", "dashka_ef@yandex.ru", "Свердловская область", "66", "Каменск-Уральский", "2026-03-12", "newDeal"),
    createClient("client-020", "Макаров Тимур Игоревич", "+7 (343) 237-45-26", "timurik2002@gmail.com", "Свердловская область", "66", "Березовский", "2026-03-11", "collectingDocs"),
    createClient("client-021", "Лапшина Вероника Олеговна", "+7 (34370) 3-27-18", "nika_lapsh@mail.ru", "Свердловская область", "66", "Ревда", "2026-03-10", "underReview"),
    createClient("client-022", "Мельников Сергей Аркадьевич", "+7 (343) 219-74-58", "serg_mel@yandex.ru", "Свердловская область", "66", "Екатеринбург", "2026-03-09", "preparingForAuthorities"),
    createClient("client-023", "Чернова Алина Константиновна", "+7 (343) 302-56-11", "ali4ka_ch@bk.ru", "Свердловская область", "66", "Новоуральск", "2026-03-08", "completed"),
    createClient("client-024", "Поляков Глеб Вадимович", "+7 (34385) 7-61-44", "glebych@gmail.com", "Свердловская область", "66", "Серов", "2026-03-07", "terminated"),
    createClient("client-025", "Титова Ульяна Сергеевна", "+7 (34365) 5-30-72", "ulyashka@mail.ru", "Свердловская область", "66", "Асбест", "2026-03-06", "collectingDocs"),
    createClient("client-026", "Кондратьев Арсений Петрович", "+7 (343) 276-63-94", "arsen77@yandex.ru", "Свердловская область", "66", "Екатеринбург", "2026-03-05", "preparingForCourt"),
    createClient("client-027", "Наумова Валерия Денисовна", "+7 (343) 283-15-60", "lerka_n@gmail.com", "Свердловская область", "66", "Верхняя Пышма", "2026-03-04", "newDeal"),
    createClient("client-028", "Шаров Владислав Ильич", "+7 (343) 245-84-39", "vlad_sh@mail.ru", "Свердловская область", "66", "Первоуральск", "2026-03-03", "underReview"),
    createClient("client-029", "Демидова Мария Антоновна", "+7 (343) 291-37-18", "mashka_d@yandex.ru", "Свердловская область", "66", "Екатеринбург", "2026-03-02", "inCourt"),
    createClient("client-030", "Фролов Егор Михайлович", "+7 (34370) 4-90-63", "frolik_e@bk.ru", "Свердловская область", "66", "Ревда", "2026-03-01", "completed"),

    createClient("client-031", "Григорьева Ольга Петровна", "+7 (351) 363-11-44", "olgagr@gmail.com", "Челябинская область", "74", "Челябинск", "2026-02-28", "underReview"),
    createClient("client-032", "Михайлов Владислав Дмитриевич", "+7 (3519) 72-03-17", "vladmikh@mail.ru", "Челябинская область", "74", "Магнитогорск", "2026-02-27", "preparingForAuthorities"),
    createClient("client-033", "Белова Марина Сергеевна", "+7 (3513) 89-57-20", "marin_b@yandex.ru", "Челябинская область", "74", "Миасс", "2026-02-26", "completed"),
    createClient("client-034", "Ершов Андрей Павлович", "+7 (351) 248-90-77", "andrey_er@gmail.com", "Челябинская область", "74", "Челябинск", "2026-02-25", "collectingDocs"),
    createClient("client-035", "Королева Нина Олеговна", "+7 (35161) 4-52-18", "ninkor@mail.ru", "Челябинская область", "74", "Златоуст", "2026-02-24", "preparingForCourt"),
    createClient("client-036", "Кузьмин Степан Евгеньевич", "+7 (35130) 7-24-19", "stepka_k@yandex.ru", "Челябинская область", "74", "Копейск", "2026-02-23", "newDeal"),

    createClient("client-037", "Павлов Илья Михайлович", "+7 (3452) 41-52-16", "ilya_pav@bk.ru", "Тюменская область", "72", "Тюмень", "2026-02-22", "terminated"),
    createClient("client-038", "Шилова Дарья Константиновна", "+7 (3456) 38-12-88", "daria_sh@gmail.com", "Тюменская область", "72", "Тобольск", "2026-02-21", "collectingDocs"),
    createClient("client-039", "Назаров Егор Вячеславович", "+7 (34535) 5-31-40", "egor_naz@mail.ru", "Тюменская область", "72", "Ишим", "2026-02-20", "underReview"),
    createClient("client-040", "Фомина Алина Рустамовна", "+7 (3452) 63-84-19", "alinka_f@yandex.ru", "Тюменская область", "72", "Тюмень", "2026-02-19", "newDeal"),

    createClient("client-041", "Тихонов Арсений Андреевич", "+7 (81371) 7-21-44", "tikh_ars@gmail.com", "Ленинградская область", "47", "Гатчина", "2026-02-18", "underReview"),
    createClient("client-042", "Кравцова Елена Викторовна", "+7 (81370) 4-91-30", "kravlena@mail.ru", "Ленинградская область", "47", "Всеволожск", "2026-02-17", "preparingForAuthorities"),
    createClient("client-043", "Моисеев Пётр Денисович", "+7 (81369) 2-45-63", "petya_m@yandex.ru", "Ленинградская область", "47", "Выборг", "2026-02-16", "completed"),

    createClient("client-044", "Новиков Тимур Олегович", "+7 (495) 254-09-73", "timur_nov@bk.ru", "Московская область", "50", "Химки", "2026-02-15", "newDeal"),
    createClient("client-045", "Сорокина Алина Евгеньевна", "+7 (4967) 51-20-33", "alina_sor@gmail.com", "Московская область", "50", "Подольск", "2026-02-14", "collectingDocs"),
    createClient("client-046", "Филатов Константин Юрьевич", "+7 (498) 611-82-47", "kostya_fil@mail.ru", "Московская область", "50", "Балашиха", "2026-02-13", "inCourt"),
    createClient("client-047", "Зотова Ирина Романовна", "+7 (496) 723-54-10", "ira_zotova@yandex.ru", "Московская область", "50", "Мытищи", "2026-02-12", "preparingForCourt"),

    createClient("client-048", "Ларионов Максим Сергеевич", "+7 (861) 204-33-50", "maxlar@gmail.com", "Краснодарский край", "23", "Краснодар", "2026-02-11", "newDeal"),
    createClient("client-049", "Кудряшова Анастасия Олеговна", "+7 (8617) 62-14-89", "nastyakud@mail.ru", "Краснодарский край", "23", "Новороссийск", "2026-02-10", "underReview"),

    createClient("client-050", "Гайнутдинов Руслан Ильдарович", "+7 (843) 231-54-28", "ruslan_g@yandex.ru", "Республика Татарстан", "16", "Казань", "2026-02-09", "preparingForAuthorities"),
    createClient("client-051", "Хасанова Милана Ринатовна", "+7 (8552) 44-26-71", "milana_kh@bk.ru", "Республика Татарстан", "16", "Набережные Челны", "2026-02-08", "completed"),

    createClient("client-052", "Баранов Илья Сергеевич", "+7 (383) 217-63-42", "ilya_bar@gmail.com", "Новосибирская область", "54", "Новосибирск", "2026-02-07", "collectingDocs"),
    createClient("client-053", "Жданова Дарья Алексеевна", "+7 (38343) 5-18-24", "dasha_zh@mail.ru", "Новосибирская область", "54", "Бердск", "2026-02-06", "terminated")
  ]
};

IKU_MOCK_DATA.clientProfileDirectory = buildNormalizedClientProfileDirectory(IKU_MOCK_DATA.clients);
IKU_MOCK_DATA.clientProfileDirectory["client-011"].avatarUrl = "../assets/branding/olga-kolesnikova.png";
IKU_MOCK_DATA.clientDocumentDirectory = buildClientDocumentDirectory(IKU_MOCK_DATA.clients);
IKU_MOCK_DATA.lawyers = buildLawyers();
IKU_MOCK_DATA.tasks = buildClientTasks(IKU_MOCK_DATA.clients, IKU_MOCK_DATA.clientDocumentDirectory);

const clientLawyerAssignments = buildClientLawyerAssignments(IKU_MOCK_DATA.clients);
Object.entries(clientLawyerAssignments).forEach(([clientId, lawyerId]) => {
  if (!IKU_MOCK_DATA.clientProfileDirectory[clientId]) {
    IKU_MOCK_DATA.clientProfileDirectory[clientId] = {};
  }

  IKU_MOCK_DATA.clientProfileDirectory[clientId].lawyerId = lawyerId || "";
});

IKU_MOCK_DATA.activityLog = buildActivityLog(
  IKU_MOCK_DATA.clients,
  IKU_MOCK_DATA.lawyers,
  IKU_MOCK_DATA.tasks,
  IKU_MOCK_DATA.clientProfileDirectory
);

registerMockData(IKU_MOCK_DATA);

export { IKU_MOCK_DATA };
