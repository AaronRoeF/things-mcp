export declare const thingsTools: ({
    name: string;
    title: string;
    description: string;
    inputSchema: {
        type: "object";
        properties: {
            limit?: undefined;
            include_completed?: undefined;
            query?: undefined;
            id?: undefined;
            project_name?: undefined;
            title?: undefined;
            notes?: undefined;
            when?: undefined;
            deadline?: undefined;
            tags?: undefined;
            list_name?: undefined;
            heading?: undefined;
            checklist?: undefined;
            prepend_notes?: undefined;
            append_notes?: undefined;
            add_checklist?: undefined;
        };
        additionalProperties: boolean;
        required?: undefined;
    };
} | {
    name: string;
    title: string;
    description: string;
    inputSchema: {
        type: "object";
        properties: {
            limit: {
                type: string;
                description: string;
            };
            include_completed?: undefined;
            query?: undefined;
            id?: undefined;
            project_name?: undefined;
            title?: undefined;
            notes?: undefined;
            when?: undefined;
            deadline?: undefined;
            tags?: undefined;
            list_name?: undefined;
            heading?: undefined;
            checklist?: undefined;
            prepend_notes?: undefined;
            append_notes?: undefined;
            add_checklist?: undefined;
        };
        additionalProperties: boolean;
        required?: undefined;
    };
} | {
    name: string;
    title: string;
    description: string;
    inputSchema: {
        type: "object";
        properties: {
            include_completed: {
                type: string;
                description: string;
            };
            limit?: undefined;
            query?: undefined;
            id?: undefined;
            project_name?: undefined;
            title?: undefined;
            notes?: undefined;
            when?: undefined;
            deadline?: undefined;
            tags?: undefined;
            list_name?: undefined;
            heading?: undefined;
            checklist?: undefined;
            prepend_notes?: undefined;
            append_notes?: undefined;
            add_checklist?: undefined;
        };
        additionalProperties: boolean;
        required?: undefined;
    };
} | {
    name: string;
    title: string;
    description: string;
    inputSchema: {
        type: "object";
        properties: {
            query: {
                type: string;
                description: string;
            };
            include_completed: {
                type: string;
                description: string;
            };
            limit: {
                type: string;
                description: string;
            };
            id?: undefined;
            project_name?: undefined;
            title?: undefined;
            notes?: undefined;
            when?: undefined;
            deadline?: undefined;
            tags?: undefined;
            list_name?: undefined;
            heading?: undefined;
            checklist?: undefined;
            prepend_notes?: undefined;
            append_notes?: undefined;
            add_checklist?: undefined;
        };
        required: string[];
        additionalProperties: boolean;
    };
} | {
    name: string;
    title: string;
    description: string;
    inputSchema: {
        type: "object";
        properties: {
            id: {
                type: string;
                description: string;
            };
            limit?: undefined;
            include_completed?: undefined;
            query?: undefined;
            project_name?: undefined;
            title?: undefined;
            notes?: undefined;
            when?: undefined;
            deadline?: undefined;
            tags?: undefined;
            list_name?: undefined;
            heading?: undefined;
            checklist?: undefined;
            prepend_notes?: undefined;
            append_notes?: undefined;
            add_checklist?: undefined;
        };
        required: string[];
        additionalProperties: boolean;
    };
} | {
    name: string;
    title: string;
    description: string;
    inputSchema: {
        type: "object";
        properties: {
            project_name: {
                type: string;
                description: string;
            };
            include_completed: {
                type: string;
                description: string;
            };
            limit?: undefined;
            query?: undefined;
            id?: undefined;
            title?: undefined;
            notes?: undefined;
            when?: undefined;
            deadline?: undefined;
            tags?: undefined;
            list_name?: undefined;
            heading?: undefined;
            checklist?: undefined;
            prepend_notes?: undefined;
            append_notes?: undefined;
            add_checklist?: undefined;
        };
        required: string[];
        additionalProperties: boolean;
    };
} | {
    name: string;
    title: string;
    description: string;
    inputSchema: {
        type: "object";
        properties: {
            title: {
                type: string;
                description: string;
            };
            notes: {
                type: string;
                description: string;
            };
            when: {
                type: string;
                description: string;
            };
            deadline: {
                type: string;
                description: string;
            };
            tags: {
                type: string;
                description: string;
            };
            list_name: {
                type: string;
                description: string;
            };
            heading: {
                type: string;
                description: string;
            };
            checklist: {
                type: string;
                description: string;
            };
            limit?: undefined;
            include_completed?: undefined;
            query?: undefined;
            id?: undefined;
            project_name?: undefined;
            prepend_notes?: undefined;
            append_notes?: undefined;
            add_checklist?: undefined;
        };
        required: string[];
        additionalProperties: boolean;
    };
} | {
    name: string;
    title: string;
    description: string;
    inputSchema: {
        type: "object";
        properties: {
            id: {
                type: string;
                description: string;
            };
            title: {
                type: string;
                description: string;
            };
            notes: {
                type: string;
                description: string;
            };
            prepend_notes: {
                type: string;
                description: string;
            };
            append_notes: {
                type: string;
                description: string;
            };
            when: {
                type: string;
                description: string;
            };
            deadline: {
                type: string;
                description: string;
            };
            tags: {
                type: string;
                description: string;
            };
            add_checklist: {
                type: string;
                description: string;
            };
            limit?: undefined;
            include_completed?: undefined;
            query?: undefined;
            project_name?: undefined;
            list_name?: undefined;
            heading?: undefined;
            checklist?: undefined;
        };
        required: string[];
        additionalProperties: boolean;
    };
})[];
export declare function handleThingsTool(name: string, args: Record<string, unknown>): {
    content: Array<{
        type: string;
        text: string;
    }>;
    isError?: boolean;
} | null;
