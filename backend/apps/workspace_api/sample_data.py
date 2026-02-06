from copy import deepcopy


WORKSPACE_BOOTSTRAP = {
    "account": {
        "id": "workspace-account-main",
        "name": "Aleksandr",
        "role": "Admin",
        "email": "demo@ikucrm.local",
        "avatarUrl": "",
        "assignedRegionIdent": "",
        "assignedRegionName": "",
    },
    "workspace": {
        "clients": {
            "title": "Clients",
            "text": "Demo workspace bootstrap from Django backend.",
        },
        "lawyers": {
            "title": "Lawyers",
            "text": "Demo lawyers board loaded from Django API.",
        },
    },
    "clientStatuses": {
        "newDeal": {"label": "New deal", "tone": "new"},
        "collectingDocs": {"label": "Collecting documents", "tone": "collecting"},
        "preparingForCourt": {
            "label": "Preparing documents for court",
            "tone": "courtPrep",
        },
        "completed": {"label": "Completed", "tone": "completed"},
    },
    "lawyers": [
        {
            "id": "lawyer-001",
            "fullName": "Иванов Иван Сергеевич",
            "email": "ivan.ivanov@uraladvokat.ru",
            "avatarUrl": "",
            "isRegional": True,
            "regionIdents": ["66"],
            "subordinateIds": ["lawyer-002"],
        },
        {
            "id": "lawyer-002",
            "fullName": "Петрова Мария Дмитриевна",
            "email": "maria.petrova@uraladvokat.ru",
            "avatarUrl": "",
            "isRegional": False,
            "regionIdents": [],
            "subordinateIds": [],
        },
    ],
    "clients": [
        {
            "id": "client-001",
            "fullName": "Седов Михаил Романович",
            "phone": "+7 (343) 244-72-51",
            "email": "m.sedov@mail.ru",
            "regionName": "Sverdlovsk region",
            "regionIdent": "66",
            "city": "Yekaterinburg",
            "createdAt": "2026-03-27",
            "statusKey": "newDeal",
        },
        {
            "id": "client-002",
            "fullName": "Воронова Елена Сергеевна",
            "phone": "+7 (343) 200-10-11",
            "email": "voronova_lena@mail.ru",
            "regionName": "Sverdlovsk region",
            "regionIdent": "66",
            "city": "Yekaterinburg",
            "createdAt": "2026-03-24",
            "statusKey": "completed",
        },
        {
            "id": "client-003",
            "fullName": "Киселева Марина Александровна",
            "phone": "+7 (3452) 63-84-19",
            "email": "marina_kiseleva@yandex.ru",
            "regionName": "Tyumen region",
            "regionIdent": "72",
            "city": "Tyumen",
            "createdAt": "2026-03-20",
            "statusKey": "collectingDocs",
        },
    ],
    "regionCourtDirectory": {
        "66": {
            "regionName": "Sverdlovsk region",
            "courts": [
                {
                    "id": "court-66-1",
                    "name": "Sverdlovsk regional court",
                    "address": "Yekaterinburg, Moskovskaya, 120",
                    "tone": "good",
                    "note": "Demo court record from backend.",
                    "sourceUrl": "https://example.com/court-66-1",
                }
            ],
        }
    },
    "regionDocumentDirectory": {
        "66": {
            "regionName": "Sverdlovsk region",
            "documents": [
                {
                    "id": "region-doc-66-1",
                    "name": "Regional requisites.pdf",
                    "category": "Requisites",
                    "updatedAt": "2026-03-18",
                }
            ],
        }
    },
    "clientProfileDirectory": {
        "client-001": {
            "avatarUrl": "",
            "lawyerId": "lawyer-002",
            "telegram": "@sedov",
            "vk": "",
        },
        "client-002": {
            "avatarUrl": "",
            "lawyerId": "lawyer-001",
            "telegram": "",
            "vk": "vk.com/voronova",
        },
        "client-003": {
            "avatarUrl": "",
            "lawyerId": "lawyer-001",
            "telegram": "@kiseleva",
            "vk": "",
        },
    },
    "clientDocumentDirectory": {
        "client-001": {
            "documents": [
                {
                    "id": "client-doc-001-1",
                    "name": "Client passport.pdf",
                    "category": "Document",
                    "updatedAt": "2026-03-29",
                }
            ]
        },
        "client-002": {"documents": []},
        "client-003": {
            "documents": [
                {
                    "id": "client-doc-003-1",
                    "name": "Power of attorney.docx",
                    "category": "Template",
                    "updatedAt": "2026-03-27",
                }
            ]
        },
    },
    "tasks": [
        {
            "id": "task-001",
            "clientId": "client-001",
            "title": "Collect final passport copy",
            "description": "Call client and request the final signed passport scan for court packet.",
            "dueDate": "2026-04-26",
            "createdAt": "2026-04-22T09:30:00+05:00",
            "updatedAt": "2026-04-22T09:30:00+05:00",
            "attachments": [
                {
                    "id": "task-attach-001",
                    "name": "passport-checklist.pdf",
                    "category": "Checklist",
                    "updatedAt": "2026-04-22",
                }
            ],
        },
        {
            "id": "task-002",
            "clientId": "client-002",
            "title": "Confirm delivery to court",
            "description": "Verify that the document package was received and logged by the court office.",
            "dueDate": "2026-04-24",
            "createdAt": "2026-04-21T15:00:00+05:00",
            "updatedAt": "2026-04-21T15:00:00+05:00",
            "attachments": [],
        },
        {
            "id": "task-003",
            "clientId": "client-003",
            "title": "Prepare power of attorney original",
            "description": "Ask client to bring the original power of attorney before hearing preparation.",
            "dueDate": "2026-04-28",
            "createdAt": "2026-04-20T11:45:00+05:00",
            "updatedAt": "2026-04-20T11:45:00+05:00",
            "attachments": [
                {
                    "id": "task-attach-003",
                    "name": "power-of-attorney-template.docx",
                    "category": "Template",
                    "updatedAt": "2026-04-20",
                }
            ],
        },
    ],
    "activityLog": [
        {
            "id": "activity-001",
            "kind": "task_created",
            "summary": "Created task for client",
            "details": "Collect final passport copy for Mikhail Sedov.",
            "actorName": "Aleksandr",
            "actorRole": "Admin",
            "targetLawyerId": "lawyer-002",
            "targetClientId": "client-001",
            "relatedLawyerIds": ["lawyer-002"],
            "createdAt": "2026-04-22T09:30:00+05:00",
        },
        {
            "id": "activity-002",
            "kind": "task_updated",
            "summary": "Updated task deadline",
            "details": "Moved court delivery confirmation to an earlier date.",
            "actorName": "Aleksandr",
            "actorRole": "Admin",
            "targetLawyerId": "lawyer-001",
            "targetClientId": "client-002",
            "relatedLawyerIds": ["lawyer-001"],
            "createdAt": "2026-04-21T15:00:00+05:00",
        },
        {
            "id": "activity-003",
            "kind": "client_lawyer_updated",
            "summary": "Assigned lawyer to client",
            "details": "Assigned Ivan Ivanov to Marina Kiseleva.",
            "actorName": "Aleksandr",
            "actorRole": "Admin",
            "targetLawyerId": "lawyer-001",
            "targetClientId": "client-003",
            "relatedLawyerIds": ["lawyer-001"],
            "createdAt": "2026-04-20T11:45:00+05:00",
        },
    ],
}


def _extend_demo_workspace():
    region_specs = [
        ("66", "Свердловская область", "Екатеринбург"),
        ("72", "Тюменская область", "Тюмень"),
        ("74", "Челябинская область", "Челябинск"),
        ("16", "Республика Татарстан", "Казань"),
        ("23", "Краснодарский край", "Краснодар"),
        ("77", "Москва", "Москва"),
    ]
    region_by_ident = {ident: (name, city) for ident, name, city in region_specs}

    extra_lawyers = [
        ("lawyer-003", "Захаров Артём Валерьевич", "artem.zakharov@ikucrm.local", True, ["66", "72"], ["lawyer-004", "lawyer-005"]),
        ("lawyer-004", "Белова Виктория Андреевна", "victoria.belova@ikucrm.local", False, ["66"], []),
        ("lawyer-005", "Громов Илья Олегович", "ilya.gromov@ikucrm.local", False, ["72"], []),
        ("lawyer-006", "Фёдорова Анна Сергеевна", "anna.fedorova@ikucrm.local", True, ["74"], ["lawyer-007", "lawyer-008"]),
        ("lawyer-007", "Чернов Никита Игоревич", "nikita.chernov@ikucrm.local", False, ["74"], []),
        ("lawyer-008", "Соколова Дарья Павловна", "daria.sokolova@ikucrm.local", False, ["74"], []),
        ("lawyer-009", "Ахметов Тимур Рустамович", "timur.akhmetov@ikucrm.local", True, ["16"], ["lawyer-010"]),
        ("lawyer-010", "Каримова Лилия Маратовна", "lilia.karimova@ikucrm.local", False, ["16"], []),
        ("lawyer-011", "Дорохина Наталья Владимировна", "natalia.dorokhina@ikucrm.local", True, ["23"], ["lawyer-012"]),
        ("lawyer-012", "Борисов Максим Евгеньевич", "maxim.borisov@ikucrm.local", False, ["23"], []),
        ("lawyer-013", "Кузнецова Елена Игоревна", "elena.kuznetsova@ikucrm.local", True, ["77"], ["lawyer-014"]),
        ("lawyer-014", "Орлов Павел Дмитриевич", "pavel.orlov@ikucrm.local", False, ["77"], []),
    ]
    WORKSPACE_BOOTSTRAP["lawyers"].extend(
        {
            "id": lawyer_id,
            "fullName": full_name,
            "email": email,
            "avatarUrl": "",
            "isRegional": is_regional,
            "regionIdents": region_idents,
            "subordinateIds": subordinate_ids,
        }
        for lawyer_id, full_name, email, is_regional, region_idents, subordinate_ids in extra_lawyers
    )

    for ident, region_name, city in region_specs:
        WORKSPACE_BOOTSTRAP["regionCourtDirectory"].setdefault(
            ident,
            {"regionName": region_name, "courts": []},
        )
        WORKSPACE_BOOTSTRAP["regionCourtDirectory"][ident]["regionName"] = region_name
        WORKSPACE_BOOTSTRAP["regionCourtDirectory"][ident]["courts"].extend(
            [
                {
                    "id": f"court-{ident}-regional",
                    "name": f"{region_name}: областной суд",
                    "address": f"{city}, ул. Правосудия, 12",
                    "tone": "good",
                    "note": "Основная площадка по сложным делам и апелляциям.",
                    "sourceUrl": "",
                },
                {
                    "id": f"court-{ident}-arbitration",
                    "name": f"Арбитражный суд региона {ident}",
                    "address": f"{city}, пр-т Юридический, 48",
                    "tone": "neutral",
                    "note": "Используется для имущественных и договорных споров.",
                    "sourceUrl": "",
                },
            ]
        )

        WORKSPACE_BOOTSTRAP["regionDocumentDirectory"].setdefault(
            ident,
            {"regionName": region_name, "documents": []},
        )
        WORKSPACE_BOOTSTRAP["regionDocumentDirectory"][ident]["regionName"] = region_name
        WORKSPACE_BOOTSTRAP["regionDocumentDirectory"][ident]["documents"].extend(
            [
                {
                    "id": f"region-doc-{ident}-brief",
                    "name": f"Сводка по региону {ident}.pdf",
                    "category": "Справка",
                    "updatedAt": "2026-05-10",
                },
                {
                    "id": f"region-doc-{ident}-stats",
                    "name": f"Статистика дел {ident}.xlsx",
                    "category": "Аналитика",
                    "updatedAt": "2026-05-13",
                },
                {
                    "id": f"region-doc-{ident}-checklist",
                    "name": f"Чек-лист подачи {ident}.docx",
                    "category": "Шаблон",
                    "updatedAt": "2026-05-08",
                },
            ]
        )

    surname_pool = [
        "Алексеева", "Баранов", "Волкова", "Гордеев", "Демидова", "Ершов",
        "Жукова", "Зайцев", "Ильина", "Ковалёв", "Ларионова", "Мельников",
    ]
    name_pool = [
        "Мария", "Игорь", "Ольга", "Павел", "Светлана", "Роман",
        "Екатерина", "Андрей", "Наталья", "Денис", "Алина", "Сергей",
    ]
    patronymic_pool = [
        "Александровна", "Игоревич", "Сергеевна", "Павлович",
        "Викторовна", "Романович", "Олеговна", "Дмитриевич",
    ]
    statuses = [
        "newDeal",
        "collectingDocs",
        "preparingForAuthorities",
        "underReview",
        "preparingForCourt",
        "inCourt",
        "terminated",
        "completed",
    ]
    lawyer_rotation = [
        "lawyer-002",
        "lawyer-004",
        "lawyer-005",
        "lawyer-007",
        "lawyer-008",
        "lawyer-010",
        "lawyer-012",
        "lawyer-014",
    ]

    extra_clients = []
    for index in range(4, 52):
        ident, region_name, city = region_specs[(index - 4) % len(region_specs)]
        surname = surname_pool[(index - 4) % len(surname_pool)]
        first_name = name_pool[(index - 4) % len(name_pool)]
        patronymic = patronymic_pool[(index - 4) % len(patronymic_pool)]
        client_id = f"client-{index:03d}"
        extra_clients.append(
            {
                "id": client_id,
                "fullName": f"{surname} {first_name} {patronymic}",
                "phone": f"+7 (900) {200 + index:03d}-{10 + index:02d}-{20 + index:02d}",
                "email": f"client{index:03d}@mail.demo",
                "regionName": region_name,
                "regionIdent": ident,
                "city": city,
                "createdAt": f"2026-04-{((index - 4) % 26) + 1:02d}",
                "statusKey": statuses[(index - 4) % len(statuses)],
            }
        )
        WORKSPACE_BOOTSTRAP["clientProfileDirectory"][client_id] = {
            "avatarUrl": "",
            "lawyerId": lawyer_rotation[(index - 4) % len(lawyer_rotation)],
            "telegram": f"@client_{index:03d}",
            "vk": f"vk.com/client_{index:03d}",
        }
        WORKSPACE_BOOTSTRAP["clientDocumentDirectory"][client_id] = {
            "documents": [
                {
                    "id": f"client-doc-{index:03d}-agreement",
                    "name": f"Договор клиента {index:03d}.pdf",
                    "category": "Договор",
                    "updatedAt": "2026-05-02",
                },
                {
                    "id": f"client-doc-{index:03d}-claim",
                    "name": f"Проект позиции {index:03d}.docx",
                    "category": "Проект",
                    "updatedAt": "2026-05-11",
                },
            ]
        }
    WORKSPACE_BOOTSTRAP["clients"].extend(extra_clients)

    task_titles = [
        "Проверить пакет документов",
        "Согласовать следующий этап",
        "Подготовить пояснения по делу",
        "Сверить реквизиты и сроки",
    ]
    task_descriptions = [
        "Собрать актуальную версию материалов и отметить недостающие вложения.",
        "Связаться с клиентом, подтвердить план действий и зафиксировать договорённости.",
        "Подготовить краткую позицию для внутреннего согласования и дальнейшей подачи.",
        "Проверить даты, адрес суда и соответствие документов текущему статусу дела.",
    ]
    next_task_number = 4
    for client_offset, client_payload in enumerate(extra_clients):
        for per_client_index in range(2):
            task_number = next_task_number
            next_task_number += 1
            due_day = ((client_offset * 2 + per_client_index) % 26) + 1
            task_id = f"task-{task_number:03d}"
            WORKSPACE_BOOTSTRAP["tasks"].append(
                {
                    "id": task_id,
                    "clientId": client_payload["id"],
                    "title": task_titles[(client_offset + per_client_index) % len(task_titles)],
                    "description": task_descriptions[(client_offset + per_client_index) % len(task_descriptions)],
                    "dueDate": f"2026-05-{due_day:02d}",
                    "createdAt": f"2026-05-{max(1, due_day - 2):02d}T09:20:00+05:00",
                    "updatedAt": f"2026-05-{max(1, due_day - 1):02d}T11:40:00+05:00",
                    "attachments": [
                        {
                            "id": f"{task_id}-attachment-1",
                            "name": f"Рабочая заметка {task_number:03d}.pdf",
                            "category": "Материал",
                            "updatedAt": f"2026-05-{max(1, due_day - 1):02d}",
                        }
                    ] if per_client_index == 0 else [],
                }
            )

    activity_kinds = [
        ("task_created", "Создана задача", "Подготовлена новая рабочая задача по клиенту."),
        ("task_updated", "Изменён срок задачи", "Срок и параметры задачи актуализированы."),
        ("client_lawyer_updated", "Назначен юрист", "Клиент закреплён за ответственным юристом."),
        ("client_document_added", "Добавлен документ клиента", "В карточку клиента добавлен рабочий документ."),
        ("region_document_added", "Добавлен файл региона", "В материалы региона добавлен аналитический файл."),
    ]
    for offset, client_payload in enumerate(extra_clients[:36], start=4):
        kind, summary, details = activity_kinds[(offset - 4) % len(activity_kinds)]
        lawyer_id = WORKSPACE_BOOTSTRAP["clientProfileDirectory"][client_payload["id"]]["lawyerId"]
        WORKSPACE_BOOTSTRAP["activityLog"].append(
            {
                "id": f"activity-{offset:03d}",
                "kind": kind,
                "summary": summary,
                "details": details,
                "actorName": "Александр Сергеевич Орлов",
                "actorRole": "Глава",
                "targetLawyerId": lawyer_id,
                "targetClientId": client_payload["id"],
                "relatedLawyerIds": [lawyer_id],
                "createdAt": f"2026-05-{((offset - 4) % 13) + 1:02d}T{8 + ((offset - 4) % 9):02d}:20:00+05:00",
            }
        )


_extend_demo_workspace()


def get_workspace_bootstrap():
    return deepcopy(WORKSPACE_BOOTSTRAP)
