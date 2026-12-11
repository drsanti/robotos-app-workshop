export declare const lib: import("koffi").LibraryHandle;
export declare const MsgMeta: import("koffi").TypeObject;
export declare const Message: import("koffi").TypeObject;
export declare const MessageCallback: import("koffi").TypeObject;
export declare const PresenceCallback: import("koffi").TypeObject;
export declare const ParamSetCallback: import("koffi").TypeObject;
export declare const LifecycleCallback: import("koffi").TypeObject;
export declare const ServiceHandler: import("koffi").TypeObject;
export declare const ParamDescriptor: import("koffi").TypeObject;
export declare const abi_version: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const get_version: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const last_error: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const node_create: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const node_create_with_transport: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const node_shutdown: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const node_graph_json: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const node_destroy: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const publisher_create: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const publish: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const publisher_destroy: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const subscriber_create: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const subscriber_recv_owned: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const message_free: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const subscriber_set_callback: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const subscriber_clear_callback: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const subscriber_destroy: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const presence_get: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const presence_watch: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const presence_watch_destroy: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const presence_declare: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const presence_token_destroy: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const service_create: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const service_destroy: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const client_call: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const param_allow_remote: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const param_declare_i64: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const param_get_i64: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const param_set_i64: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const param_declare_f64: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const param_get_f64: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const param_set_f64: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const param_declare_bool: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const param_get_bool: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const param_set_bool: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const param_declare_string: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const param_get_string: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const param_set_string: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const param_on_set: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const lifecycle_get: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const lifecycle_configure: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const lifecycle_activate: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const lifecycle_deactivate: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const lifecycle_cleanup: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const lifecycle_allow_remote: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const lifecycle_on: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const ActionHandler: import("koffi").TypeObject;
export declare const action_server_create: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const action_server_destroy: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const goal_cancel_requested: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const goal_send_feedback: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const action_client_create: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const action_client_destroy: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const action_send_goal: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const action_cancel: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const action_result: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const action_feedback_recv: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const ReplayReport: import("koffi").TypeObject;
export declare const recorder_create: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const recorder_count: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const recorder_stop: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const recorder_destroy: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const replay: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
export declare const bag_info: {
    (...args: any[]): any;
    async: (...args: any[]) => any;
    info: {
        name: string;
        arguments: import("koffi").TypeObject[];
        result: import("koffi").TypeObject;
    };
};
/** Lazy bindings retain compatibility with older libraries until this feature is used. */
export declare function coordinateFunction(signature: string): any;
