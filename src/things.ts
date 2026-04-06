import { openThingsDB } from './utils/sqlite.js';
import { thingsDateToISO, todayAsThingsDate, cocoaToISO } from './utils/dates.js';
import { runJXA } from './utils/jxa.js';

const log = (...args: unknown[]) => console.error('[things-mcp]', ...args);

// Type alias for SQLite row results
type Row = Record<string, unknown>;

// --- SQL fragments ---

const TODO_COLUMNS = `
  t.uuid, t.title, t.type, t.status, t.start, t.startDate, t.deadline,
  t.creationDate, t.userModificationDate, t.notes, t.project, t.area,
  t."index" as sort_index, t.todayIndex
`;

const PROJECT_JOIN = `LEFT JOIN TMTask p ON p.uuid = t.project AND p.type = 1`;
const AREA_JOIN = `LEFT JOIN TMArea a ON a.uuid = t.area`;
const TAGS_SUBQUERY = `(
  SELECT GROUP_CONCAT(tag.title, ', ')
  FROM TMTaskTag tt
  JOIN TMTag tag ON tag.uuid = tt.tags
  WHERE tt.tasks = t.uuid
)`;

function formatRow(row: Record<string, unknown>): Record<string, unknown> {
  return {
    id: row.uuid,
    name: row.title,
    status: row.status === 0 ? 'open' : row.status === 3 ? 'completed' : row.status === 2 ? 'cancelled' : 'unknown',
    tags: row.tags || null,
    notes: row.notes || null,
    startDate: thingsDateToISO(row.startDate as number),
    deadline: thingsDateToISO(row.deadline as number),
    createdAt: cocoaToISO(row.creationDate as number),
    modifiedAt: cocoaToISO(row.userModificationDate as number),
    project: row.project_name || null,
    area: row.area_name || null,
  };
}

// --- Tool definitions (spec-compliant) ---

export const thingsTools = [
  {
    name: 'things_today',
    title: 'List Today To-Dos',
    description: 'List all to-dos in the Things Today list. Returns open tasks with a start date on or before today. Includes id, name, status, tags, notes, startDate, deadline, project, and area.',
    inputSchema: {
      type: 'object' as const,
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'things_inbox',
    title: 'List Inbox To-Dos',
    description: 'List all to-dos in the Things Inbox (unscheduled, not assigned to a project).',
    inputSchema: {
      type: 'object' as const,
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'things_upcoming',
    title: 'List Upcoming To-Dos',
    description: 'List to-dos scheduled for future dates (start date after today). Sorted by start date ascending.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        limit: { type: 'number', description: 'Max items to return (default 50)' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'things_anytime',
    title: 'List Anytime To-Dos',
    description: 'List open to-dos in the Anytime list (started but no specific start date).',
    inputSchema: {
      type: 'object' as const,
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'things_someday',
    title: 'List Someday To-Dos',
    description: 'List to-dos in the Someday list (deferred, start=2).',
    inputSchema: {
      type: 'object' as const,
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'things_logbook',
    title: 'List Completed To-Dos',
    description: 'List completed to-dos from the logbook. Returns most recently completed first.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        limit: { type: 'number', description: 'Max items to return (default 20)' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'things_projects',
    title: 'List Projects',
    description: 'List all Things projects with status, area, and open to-do count. Only returns open projects by default; set include_completed to true for all.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        include_completed: { type: 'boolean', description: 'Include completed projects (default false)' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'things_areas',
    title: 'List Areas',
    description: 'List all Things areas with their open project count and to-do count.',
    inputSchema: {
      type: 'object' as const,
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'things_tags',
    title: 'List Tags',
    description: 'List all Things tags with their names and IDs.',
    inputSchema: {
      type: 'object' as const,
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'things_search',
    title: 'Search To-Dos',
    description: 'Search Things to-dos by keyword (matches title and notes, case-insensitive). Only searches open to-dos by default.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        query: { type: 'string', description: 'Search keyword' },
        include_completed: { type: 'boolean', description: 'Also search completed to-dos (default false)' },
        limit: { type: 'number', description: 'Max results (default 30)' },
      },
      required: ['query'],
      additionalProperties: false,
    },
  },
  {
    name: 'things_get',
    title: 'Get To-Do Details',
    description: 'Get a specific Things to-do by ID with full details including checklist items. Use things_search to find the ID first if needed.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        id: { type: 'string', description: 'To-do ID (UUID)' },
      },
      required: ['id'],
      additionalProperties: false,
    },
  },
  {
    name: 'things_project_todos',
    title: 'List Project To-Dos',
    description: 'Get all to-dos in a specific Things project. Use things_projects to list available projects first.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        project_name: { type: 'string', description: 'Name of the project' },
        include_completed: { type: 'boolean', description: 'Include completed to-dos (default false)' },
      },
      required: ['project_name'],
      additionalProperties: false,
    },
  },
  {
    name: 'things_create',
    title: 'Create To-Do',
    description: 'Create a new to-do in Things via URL scheme.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        title: { type: 'string', description: 'To-do title' },
        notes: { type: 'string', description: 'Notes/body text (optional)' },
        when: { type: 'string', description: 'Schedule: "today", "tomorrow", "evening", "anytime", "someday", or YYYY-MM-DD (optional)' },
        deadline: { type: 'string', description: 'Deadline as YYYY-MM-DD (optional)' },
        tags: { type: 'string', description: 'Comma-separated tag names (optional)' },
        list_name: { type: 'string', description: 'Project or area name to file under (optional)' },
        heading: { type: 'string', description: 'Heading within the project (optional)' },
        checklist: { type: 'string', description: 'Newline-separated checklist items (optional)' },
      },
      required: ['title'],
      additionalProperties: false,
    },
  },
  {
    name: 'things_complete',
    title: 'Complete To-Do',
    description: 'Mark a Things to-do as complete by ID. Use things_search or things_today to find the ID first.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        id: { type: 'string', description: 'To-do ID (UUID)' },
      },
      required: ['id'],
      additionalProperties: false,
    },
  },
  {
    name: 'things_update',
    title: 'Update To-Do',
    description: 'Update an existing Things to-do via URL scheme. Only provided fields are changed.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        id: { type: 'string', description: 'To-do ID (UUID)' },
        title: { type: 'string', description: 'New title (optional)' },
        notes: { type: 'string', description: 'Replace notes (optional)' },
        prepend_notes: { type: 'string', description: 'Text to prepend to existing notes (optional)' },
        append_notes: { type: 'string', description: 'Text to append to existing notes (optional)' },
        when: { type: 'string', description: 'Reschedule: "today", "tomorrow", "evening", "anytime", "someday", or YYYY-MM-DD (optional)' },
        deadline: { type: 'string', description: 'New deadline as YYYY-MM-DD (optional)' },
        tags: { type: 'string', description: 'Comma-separated tag names to add (optional)' },
        add_checklist: { type: 'string', description: 'Newline-separated checklist items to add (optional)' },
      },
      required: ['id'],
      additionalProperties: false,
    },
  },
];

// --- Tool handler ---

export function handleThingsTool(
  name: string,
  args: Record<string, unknown>,
): { content: Array<{ type: string; text: string }>; isError?: boolean } | null {
  try {
    switch (name) {
      case 'things_today': return handleToday();
      case 'things_inbox': return handleInbox();
      case 'things_upcoming': return handleUpcoming(args);
      case 'things_anytime': return handleAnytime();
      case 'things_someday': return handleSomeday();
      case 'things_logbook': return handleLogbook(args);
      case 'things_projects': return handleProjects(args);
      case 'things_areas': return handleAreas();
      case 'things_tags': return handleTags();
      case 'things_search': return handleSearch(args);
      case 'things_get': return handleGet(args);
      case 'things_project_todos': return handleProjectTodos(args);
      case 'things_create': return handleCreate(args);
      case 'things_complete': return handleComplete(args);
      case 'things_update': return handleUpdate(args);
      default: return null;
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    log('Error:', message);
    return { content: [{ type: 'text', text: `Error: ${message}` }], isError: true };
  }
}

// --- SQLite read handlers ---

function handleToday() {
  const db = openThingsDB();
  try {
    const today = todayAsThingsDate();
    const rows = db.prepare(`
      SELECT ${TODO_COLUMNS}, ${TAGS_SUBQUERY} as tags,
        p.title as project_name, a.title as area_name
      FROM TMTask t
      ${PROJECT_JOIN}
      ${AREA_JOIN}
      WHERE t.type = 0 AND t.status = 0 AND t.trashed = 0
        AND t.start = 1 AND t.startDate IS NOT NULL AND t.startDate <= ?
      ORDER BY t.todayIndex
    `).all(today) as Row[];
    return ok(rows.map(r => formatRow(r as Row)));
  } finally {
    db.close();
  }
}

function handleInbox() {
  const db = openThingsDB();
  try {
    const rows = db.prepare(`
      SELECT ${TODO_COLUMNS}, ${TAGS_SUBQUERY} as tags,
        NULL as project_name, a.title as area_name
      FROM TMTask t
      ${AREA_JOIN}
      WHERE t.type = 0 AND t.status = 0 AND t.trashed = 0
        AND t.start = 0 AND (t.project IS NULL OR t.project = '')
      ORDER BY t."index"
    `).all() as Row[];
    return ok(rows.map(r => formatRow(r as Row)));
  } finally {
    db.close();
  }
}

function handleUpcoming(args: Record<string, unknown>) {
  const limit = (args.limit as number) || 50;
  const db = openThingsDB();
  try {
    const today = todayAsThingsDate();
    const rows = db.prepare(`
      SELECT ${TODO_COLUMNS}, ${TAGS_SUBQUERY} as tags,
        p.title as project_name, a.title as area_name
      FROM TMTask t
      ${PROJECT_JOIN}
      ${AREA_JOIN}
      WHERE t.type = 0 AND t.status = 0 AND t.trashed = 0
        AND t.start = 1 AND t.startDate IS NOT NULL AND t.startDate > ?
      ORDER BY t.startDate ASC
      LIMIT ?
    `).all(today, limit) as Row[];
    return ok(rows.map(r => formatRow(r as Row)));
  } finally {
    db.close();
  }
}

function handleAnytime() {
  const db = openThingsDB();
  try {
    const rows = db.prepare(`
      SELECT ${TODO_COLUMNS}, ${TAGS_SUBQUERY} as tags,
        p.title as project_name, a.title as area_name
      FROM TMTask t
      ${PROJECT_JOIN}
      ${AREA_JOIN}
      WHERE t.type = 0 AND t.status = 0 AND t.trashed = 0
        AND t.start = 1 AND (t.startDate IS NULL OR t.startDate = 0)
      ORDER BY t."index"
    `).all() as Row[];
    return ok(rows.map(r => formatRow(r as Row)));
  } finally {
    db.close();
  }
}

function handleSomeday() {
  const db = openThingsDB();
  try {
    const rows = db.prepare(`
      SELECT ${TODO_COLUMNS}, ${TAGS_SUBQUERY} as tags,
        p.title as project_name, a.title as area_name
      FROM TMTask t
      ${PROJECT_JOIN}
      ${AREA_JOIN}
      WHERE t.type = 0 AND t.status = 0 AND t.trashed = 0 AND t.start = 2
      ORDER BY t."index"
    `).all() as Row[];
    return ok(rows.map(r => formatRow(r as Row)));
  } finally {
    db.close();
  }
}

function handleLogbook(args: Record<string, unknown>) {
  const limit = (args.limit as number) || 20;
  const db = openThingsDB();
  try {
    const rows = db.prepare(`
      SELECT ${TODO_COLUMNS}, ${TAGS_SUBQUERY} as tags,
        p.title as project_name, a.title as area_name
      FROM TMTask t
      ${PROJECT_JOIN}
      ${AREA_JOIN}
      WHERE t.type = 0 AND t.status = 3 AND t.trashed = 0
      ORDER BY t.stopDate DESC
      LIMIT ?
    `).all(limit) as Row[];
    return ok(rows.map(r => formatRow(r as Row)));
  } finally {
    db.close();
  }
}

function handleProjects(args: Record<string, unknown>) {
  const includeCompleted = (args.include_completed as boolean) || false;
  const db = openThingsDB();
  try {
    const statusFilter = includeCompleted ? '' : 'AND t.status = 0';
    const rows = db.prepare(`
      SELECT t.uuid, t.title, t.status, t.startDate, t.deadline,
        a.title as area_name,
        (SELECT COUNT(*) FROM TMTask sub
         WHERE sub.project = t.uuid AND sub.type = 0 AND sub.status = 0 AND sub.trashed = 0
        ) as open_todos
      FROM TMTask t
      ${AREA_JOIN}
      WHERE t.type = 1 AND t.trashed = 0 ${statusFilter}
      ORDER BY t."index"
    `).all() as Row[];
    return ok(rows.map((row: Row) => ({
      id: row.uuid,
      name: row.title,
      status: row.status === 0 ? 'open' : row.status === 3 ? 'completed' : 'cancelled',
      area: row.area_name || null,
      startDate: thingsDateToISO(row.startDate as number),
      deadline: thingsDateToISO(row.deadline as number),
      openTodos: row.open_todos,
    })));
  } finally {
    db.close();
  }
}

function handleAreas() {
  const db = openThingsDB();
  try {
    const rows = db.prepare(`
      SELECT a.uuid, a.title,
        (SELECT COUNT(*) FROM TMTask p
         WHERE p.area = a.uuid AND p.type = 1 AND p.status = 0 AND p.trashed = 0
        ) as open_projects,
        (SELECT COUNT(*) FROM TMTask t
         WHERE t.area = a.uuid AND t.type = 0 AND t.status = 0 AND t.trashed = 0
        ) as open_todos
      FROM TMArea a
      WHERE a.visible = 1
      ORDER BY a."index"
    `).all() as Row[];
    return ok(rows.map((row: Row) => ({
      id: row.uuid,
      name: row.title,
      openProjects: row.open_projects,
      openTodos: row.open_todos,
    })));
  } finally {
    db.close();
  }
}

function handleTags() {
  const db = openThingsDB();
  try {
    const rows = db.prepare(`
      SELECT uuid, title FROM TMTag ORDER BY title
    `).all() as Row[];
    return ok(rows.map((row: Row) => ({ id: row.uuid, name: row.title })));
  } finally {
    db.close();
  }
}

function handleSearch(args: Record<string, unknown>) {
  const query = args.query as string;
  if (!query) return err('Missing required parameter: query. Provide a search keyword.');

  const includeCompleted = (args.include_completed as boolean) || false;
  const limit = (args.limit as number) || 30;
  const db = openThingsDB();
  try {
    const statusFilter = includeCompleted ? '' : 'AND t.status = 0';
    const pattern = `%${query}%`;
    const rows = db.prepare(`
      SELECT ${TODO_COLUMNS}, ${TAGS_SUBQUERY} as tags,
        p.title as project_name, a.title as area_name
      FROM TMTask t
      ${PROJECT_JOIN}
      ${AREA_JOIN}
      WHERE t.type = 0 AND t.trashed = 0 ${statusFilter}
        AND (t.title LIKE ? COLLATE NOCASE OR t.notes LIKE ? COLLATE NOCASE)
      ORDER BY t.userModificationDate DESC
      LIMIT ?
    `).all(pattern, pattern, limit) as Row[];
    return ok(rows.map(r => formatRow(r as Row)));
  } finally {
    db.close();
  }
}

function handleGet(args: Record<string, unknown>) {
  const id = args.id as string;
  if (!id) return err('Missing required parameter: id. Use things_search to find a to-do ID.');

  const db = openThingsDB();
  try {
    const row = db.prepare(`
      SELECT ${TODO_COLUMNS}, ${TAGS_SUBQUERY} as tags,
        p.title as project_name, p.uuid as project_id,
        a.title as area_name, a.uuid as area_id
      FROM TMTask t
      ${PROJECT_JOIN}
      ${AREA_JOIN}
      WHERE t.uuid = ?
    `).get(id) as Row | undefined;

    if (!row) return err(`To-do not found with ID: ${id}. Use things_search to find valid IDs.`);

    const checklist = db.prepare(`
      SELECT uuid, title, status, stopDate
      FROM TMChecklistItem
      WHERE task = ?
      ORDER BY "index"
    `).all(id) as Row[];

    const result = {
      ...formatRow(row),
      project: row.project_name ? { id: row.project_id, name: row.project_name } : null,
      area: row.area_name ? { id: row.area_id, name: row.area_name } : null,
      checklist: checklist.map((c: Row) => ({
        id: c.uuid,
        name: c.title,
        completed: c.status === 3,
      })),
    };
    return ok(result);
  } finally {
    db.close();
  }
}

function handleProjectTodos(args: Record<string, unknown>) {
  const projectName = args.project_name as string;
  if (!projectName) return err('Missing required parameter: project_name. Use things_projects to list available projects.');

  const includeCompleted = (args.include_completed as boolean) || false;
  const db = openThingsDB();
  try {
    // Find the project UUID first
    const project = db.prepare(`
      SELECT uuid FROM TMTask WHERE type = 1 AND trashed = 0 AND title = ?
    `).get(projectName) as { uuid: string } | undefined;

    if (!project) return err(`Project not found: "${projectName}". Use things_projects to list available projects.`);

    const statusFilter = includeCompleted ? '' : 'AND t.status = 0';
    const rows = db.prepare(`
      SELECT ${TODO_COLUMNS}, ${TAGS_SUBQUERY} as tags,
        NULL as project_name, NULL as area_name
      FROM TMTask t
      WHERE t.type = 0 AND t.trashed = 0 AND t.project = ? ${statusFilter}
      ORDER BY t."index"
    `).all(project.uuid) as Row[];
    return ok(rows.map(r => formatRow(r as Row)));
  } finally {
    db.close();
  }
}

// --- JXA write handler (complete) ---

function handleComplete(args: Record<string, unknown>) {
  const id = args.id as string;
  if (!id) return err('Missing required parameter: id. Use things_today or things_search to find a to-do ID.');

  const escapedId = escapeForJXA(id);
  const script = `
    var app = Application('Things3');
    var t = app.toDos.byId('${escapedId}');
    var todoName = t.name();
    t.status = 'completed';
    JSON.stringify({success: true, id: '${escapedId}', name: todoName});
  `;
  const result = runJXA(script);
  return ok(JSON.parse(result));
}

// --- URL scheme write handlers (create, update) ---

const THINGS_AUTH_TOKEN = process.env.THINGS_AUTH_TOKEN || '';

function handleCreate(args: Record<string, unknown>) {
  const title = args.title as string;
  if (!title) return err('Missing required parameter: title.');

  const params: string[] = [];
  if (THINGS_AUTH_TOKEN) params.push(`auth-token=${encodeURIComponent(THINGS_AUTH_TOKEN)}`);
  params.push(`title=${encodeURIComponent(title)}`);
  if (args.notes) params.push(`notes=${encodeURIComponent(args.notes as string)}`);
  if (args.when) params.push(`when=${encodeURIComponent(args.when as string)}`);
  if (args.deadline) params.push(`deadline=${encodeURIComponent(args.deadline as string)}`);
  if (args.tags) params.push(`tags=${encodeURIComponent(args.tags as string)}`);
  if (args.list_name) params.push(`list=${encodeURIComponent(args.list_name as string)}`);
  if (args.heading) params.push(`heading=${encodeURIComponent(args.heading as string)}`);
  if (args.checklist) {
    const items = (args.checklist as string).split('\n').filter(s => s.trim());
    params.push(`checklist-items=${encodeURIComponent(items.join('\n'))}`);
  }

  const url = `things:///add?${params.join('&')}`;
  const escapedUrl = escapeForJXA(url);
  const script = `
    var currentApp = Application.currentApplication();
    currentApp.includeStandardAdditions = true;
    currentApp.openLocation('${escapedUrl}');
    delay(0.5);
    JSON.stringify({success: true, title: '${escapeForJXA(title)}'});
  `;
  const result = runJXA(script);
  return ok(JSON.parse(result));
}

function handleUpdate(args: Record<string, unknown>) {
  const id = args.id as string;
  if (!id) return err('Missing required parameter: id.');

  const params: string[] = [];
  if (THINGS_AUTH_TOKEN) params.push(`auth-token=${encodeURIComponent(THINGS_AUTH_TOKEN)}`);
  params.push(`id=${encodeURIComponent(id)}`);
  if (args.title) params.push(`title=${encodeURIComponent(args.title as string)}`);
  if (args.notes) params.push(`notes=${encodeURIComponent(args.notes as string)}`);
  if (args.prepend_notes) params.push(`prepend-notes=${encodeURIComponent(args.prepend_notes as string)}`);
  if (args.append_notes) params.push(`append-notes=${encodeURIComponent(args.append_notes as string)}`);
  if (args.when) params.push(`when=${encodeURIComponent(args.when as string)}`);
  if (args.deadline) params.push(`deadline=${encodeURIComponent(args.deadline as string)}`);
  if (args.tags) params.push(`add-tags=${encodeURIComponent(args.tags as string)}`);
  if (args.add_checklist) {
    const items = (args.add_checklist as string).split('\n').filter(s => s.trim());
    params.push(`checklist-items=${encodeURIComponent(items.join('\n'))}`);
  }

  const url = `things:///update?${params.join('&')}`;
  const escapedUrl = escapeForJXA(url);
  const script = `
    var currentApp = Application.currentApplication();
    currentApp.includeStandardAdditions = true;
    currentApp.openLocation('${escapedUrl}');
    delay(0.5);
    JSON.stringify({success: true, id: '${escapeForJXA(id)}'});
  `;
  const result = runJXA(script);
  return ok(JSON.parse(result));
}

// --- Helpers ---

function escapeForJXA(str: string): string {
  return str.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '\\"');
}

function ok(data: unknown) {
  return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
}

function err(message: string) {
  return { content: [{ type: 'text', text: message }], isError: true };
}
