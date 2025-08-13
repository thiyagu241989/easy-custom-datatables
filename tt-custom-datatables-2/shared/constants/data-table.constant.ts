import { IActionButton, IActionButtonIcons, IActionButtonTypes, IDTHighlight, ISeverityStatus, IWorkflowProcess } from "../interfaces/data-table.interface"

export const CActionButtonIcons: IActionButtonIcons = {
  edit: "bi bi-pencil",
  view: "bi bi-eye",
  delete: "bi bi-trash",
  download: "bi bi-download",
  update: "bi bi-pencil-fill",
  newWindow: "bi bi-link",
  history: "bi bi-clock-history"
}

export const CActionButtonTypes: IActionButtonTypes = {
  edit: 'edit',
  view: 'view',
  delete: 'delete',
  download: 'download',
  update: 'update',
  newWindow: 'newWindow',
  history: 'history'
}

export const CActionButton: IActionButton = {
  edit: { type: CActionButtonTypes.edit, icon: CActionButtonIcons.edit, tooltip: 'Edit' },
  view: { type: CActionButtonTypes.view, icon: CActionButtonIcons.view, tooltip: 'View' },
  delete: { type: CActionButtonTypes.delete, icon: CActionButtonIcons.delete, tooltip: 'Delete' },
  download: { type: CActionButtonTypes.download, icon: CActionButtonIcons.download, tooltip: 'Download' },
  update: { type: CActionButtonTypes.update, icon: CActionButtonIcons.update, tooltip: 'Update' },
  newWindow: { type: CActionButtonTypes.newWindow, icon: CActionButtonIcons.newWindow, tooltip: 'New Window' },
  history: { type: CActionButtonTypes.history, icon: CActionButtonIcons.history, tooltip: 'History' },
}

export const CDTHeighlight: IDTHighlight = {
  highlightRow: { title: "Highlight Row", key: "highlightRow", bgColor: "" },
  highlightColumn: { title: "Highlight Column", key: "highlightColumn", bgColor: ""},
}

export const CSeverityStatus: ISeverityStatus = {
  high: "high",
  low: "low",
  medium: "medium",
}

export const CWorkflowProcess: IWorkflowProcess = {
  inprogress: "inprogress",
  completed: "completed",
  pending: "pending",
  notStarted: "not started",
  failed: "failed",
  assigned: "assigned"
}
