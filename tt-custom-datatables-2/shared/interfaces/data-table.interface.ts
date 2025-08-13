export type THighlightKeys = 'highlightRow' | 'highlightColumn';
export class DataTablesResponse {
  data!: any[];
  draw!: number;
  recordsFiltered!: number;
  count!: number;
}
export interface IDTConfig {
  columns: Array<IDTColumn>;
  uri: string;
  defaultOrder?: any;
  staticData?: any[],
  title?: string;
  exportAsExcel?: boolean;
  checkbox?: {
    type: 'single' | 'multiple',
    activeField: string,
    activeKeys: any[]
  }
  activeStatusRecords?: boolean;
}

export interface IDTHighlight {
  highlightRow: IHighlightFieldObject;
  highlightColumn: IHighlightFieldObject;
}

export interface IHighlightFieldObject {
  title: string;
  key: THighlightKeys;
  bgColor: string;
}

export interface IDTColumn {
  data: string | any;
  title: string;
  searchable?: boolean;
  orderable?: boolean;
  type?:
  | 'image'
  | 'date'
  | 'dateTime'
  | 'time'
  | 'object'
  | 'currency'
  | 'string'
  | 'button'
  | 'multistring'
  | 'badge'
  | 'email'
  | 'url'
  | 'boolean'
  | 'flagWithTooltip'
  | 'number'
  | 'highlightRow'
  | 'highlightColumn'
  | 'statusDropdown'
  | 'checkbox'
  | 'hyperLink';
  propertyType?:
  | 'image'
  | 'date'
  | 'dateTime'
  | 'time'
  | 'object'
  | 'currency'
  | 'string'
  | 'button'
  | 'multistring'
  | 'badge'
  | 'button'
  | 'email'
  | 'url'
  | 'badgeFlagWithColor'
  | 'hyperLink';
  property?: any;
  buttonClass?:
  | 'primary'
  | 'secondary'
  | 'success'
  | 'danger'
  | 'warning'
  | 'info'
  | 'dark'
  | string[];
  tooltip?: string;
  classes?: string[];
  conditionalAction?: boolean;
  conditionalData?: string | any;
  conditionalTrueValue?: string | any;
  dataOnTrue?: string | any;
  dataOnFalse?: string | any;
  badgeOnTrue?: 'primary' | 'secondary' | 'success' | 'danger' | 'warning';
  badgeOnFalse?: 'primary' | 'secondary' | 'success' | 'danger' | 'warning';
  badgeColor?: 'primary' | 'secondary' | 'success' | 'danger' | 'warning';
  width?: any;
  color?: any;
  hyperLink?: string;
}

export interface ISelectedRow {
  data: string | any;
  type: string;
  status?: boolean | any;
}

export interface IBatch {
  danger: string;
  warning: string;
  success: string;
  secondary: string;
  primary: string;
}

export interface IActionButtonIcons {
  view: string;
  edit: string;
  delete: string;
  download: string;
  update: string;
  newWindow: string;
  history: string;
}

export interface IActionButtonTypes {
  view: string;
  edit: string;
  delete: string;
  download: string;
  update: string;
  newWindow: string;
  history: string;
}

export interface IActionButton {
  view: IActionButtonObject;
  edit: IActionButtonObject;
  delete: IActionButtonObject;
  download: IActionButtonObject;
  update: IActionButtonObject;
  newWindow: IActionButtonObject;
  history: IActionButtonObject;
}

export interface IActionButtonObject {
  type: string;
  icon: string;
  tooltip: string;
}

export interface ISeverityStatus {
  high: string,
  low: string,
  medium: string,
}

export interface ISeverityStatus {
  high: string,
  low: string,
  medium: string,
}

export interface IWorkflowProcess {
  inprogress: string,
  completed: string,
  pending: string,
  notStarted: string,
  failed: string,
  assigned: string
}
