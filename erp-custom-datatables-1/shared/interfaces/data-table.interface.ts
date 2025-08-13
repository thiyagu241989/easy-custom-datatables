export interface IDatatableStatusFiltersData {
  key: string;
  value: string;
}
export interface IDataTableColumn {
  name: string;
  type:
    | "string"
    | "image"
    | "date"
    | "dateTime"
    | "dateReadable"
    | "dateTimeReadable"
    | "time"
    | "currency"
    | "multiString"
    | "badge"
    | "email"
    | "index"
    | "url"
    | "boolean"
    | "toggle"
    | "multiImages"
    | "image"
    | "action";
  property: string;
  isNestedProperty?: boolean;
  isConditionProperty?: boolean;
  isOrderable?: boolean;
  isSortable?: boolean;
  isSearchable?: boolean;
  property2?: any;
  condition?: {
    comparativeValue?: string;
    valueOnTrue?: string;
    valueOnFalse?: string;
  };
  styles?: {
    width?: string;
    color?: string;
    bgColor?: string;
    class?: string;
  };
}

export interface IDataTableConfig {
    isServerSideRendering: boolean;
    apiUrl?: string;
    dataProperty?: string;
    dataCountProperty?: string;
    data?: any[];
    columns: IDataTableColumn[];
    filters?: {
        hideSearch?: boolean,
        hideDateRange?: boolean,
        hideStatusFilter?: boolean,
        hideDownload?: boolean,
        statusFilter?: {
            label?: string,
            data?: IDatatableStatusFiltersData[]
        }
    }
    title?: string,
    permissionKey?:string
}

export interface IDataTableSort {
  column: string;
  type: "asc" | "desc";
}

export enum ActionControl {
  ADD = "add",
  EDIT = "edit",
  VIEW = "view",
  REMOVE = "remove",
  SUMMARY = "summary",
  ACTION = "action",
  ACTIVITY = "activity",
  ACTIVE = "active",
  MAPPING_LINK = "mapping_link",
  ADD_STOP = "add_stop",
  UPLOAD_IMAGES = "upload_images",
  NO_ACTIVE_CONTROL = "",
}
