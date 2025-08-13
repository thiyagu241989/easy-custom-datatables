import { Component, EventEmitter, Input, Output, SimpleChanges } from '@angular/core';
import { Subject, debounceTime, finalize } from 'rxjs';
import { IActionButton, IBatch, IDTConfig, IDTHighlight, ISelectedRow, THighlightKeys } from '../../interfaces/data-table.interface';
import { CActionButton, CDTHeighlight } from '../../contants/data-table.constant';
import { environment } from '../../../../environments/environment';
import { HttpService } from '../../services/http.service';
import { LoaderService } from '../../services/loader.service';
import { CommonModule } from '@angular/common';
import { NestedPropertyPipe } from '../../pipes/nested-property.pipe';
import { FormsModule } from '@angular/forms';
import { DefaultIfNullPipe } from '../../pipes/text-transform.pipe';
import { DataTablesModule } from 'angular-datatables';
import { BadgeColorPipe } from '../../pipes/badge-color.pipe';
import { HighlightDtTableRowPipe } from '../../pipes/highlight-dttable-row.pipe';
import { TitleCasePipe } from '../../pipes/titlecase.pipe';
import * as XLSX from 'xlsx';
import { AlertService } from '../../services/alert.service';
import { CCommonList, SStatusList } from '../../contants/new-applicant.constant';
import { IDropdownList } from '../../interfaces/common.interface';
import { NgSelectModule } from '@ng-select/ng-select';
import { SingleselectDropdownComponent } from '../singleselect-dropdown/singleselect-dropdown.component';
import { ActivatedRoute, Route, Router } from '@angular/router';

@Component({
    selector: 'app-data-table',
    standalone: true,
    imports: [CommonModule,NgSelectModule, NestedPropertyPipe, DataTablesModule, FormsModule, DefaultIfNullPipe, BadgeColorPipe, HighlightDtTableRowPipe, TitleCasePipe,
        SingleselectDropdownComponent
    ],
    templateUrl: './data-table.component.html',
    styleUrl: './data-table.component.scss'
})
export class DataTableComponent {
    pageNumberList: number[] = [];
    limit: number = 10;
    skip: number = 0;
    dataTableData: any[] = [];
    activePage: number = 1;
    searchSubject: Subject<string> = new Subject<string>();
    pageRowSizeList: number[] = [10, 20, 30, 40, 50];
    constActionButton: IActionButton = CActionButton;
    tableConfig!: IDTConfig;
    totalNoOfRecords: number = 0;
    sortColumn: string = '';
    isAsc: boolean = false;
    allStaticRecords: any[] = [];
    url: string = environment.apiBaseUrl;
    constDTHighlight: IDTHighlight = CDTHeighlight;
    checkedDataRows: any[] = [];
    isLoading: boolean = false;
    isAllCheckboxChecked: boolean = false;
    exportAsExcel: boolean = false;
    activeToggleStatus = 1;
   
    badge: IBatch = {
        danger: 'text-danger ',
        warning: 'text-warning ',
        success: 'text-success ',
        secondary: 'text-secondary ',
        primary: 'text-primary ',
    };

    @Input() DTConfig!: IDTConfig;
    @Output() selectedRow: EventEmitter<ISelectedRow> = new EventEmitter<ISelectedRow>();
    @Output() checkedDataRowList: EventEmitter<ISelectedRow[]> = new EventEmitter<ISelectedRow[]>();
    @Output() selectedDropStatusEmit: EventEmitter<any> = new EventEmitter<any>();
    @Input() fixedData: any = {};

    statusList: IDropdownList[] = SStatusList;
    constructor(
        public httpService: HttpService,
        // private sweetAlertService: SweetAlertService,
        private loaderService: LoaderService,
        private alertService: AlertService,
        private router:Router,
    ) {
        this.searchSubject.pipe(debounceTime(300)).subscribe(() => {
            this.loadTableData();
        });
    }

    ngOnInit(): void {
        this.initializePagination();
        // this.exportAsExcel = this.tableConfig.exportAsExcel ? true : false;
    }

    initializePagination(): void {
        this.pageNumberList = this.getVisiblePages();
    }

    changePage(page: number): void {
        if (page > 0 && page <= Math.ceil(this.totalNoOfRecords / this.limit)) {
            if (this.activePage !== page) {
                this.activePage = page;
                this.skip = (page - 1) * this.limit;

                // Use debounce to prevent multiple quick clicks from triggering multiple API calls
                setTimeout(() => { this.loadTableData() }, 300); // Debounce time of 300ms
            }
        }
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['DTConfig'] != undefined) {
            this.tableConfig = changes['DTConfig'].currentValue;
            this.allStaticRecords = this.tableConfig?.staticData || [];
            this.loadTableData();
        }
    }

    loadTableData(): void {
        if (this.isLoading) return; // Prevent duplicate calls
        this.isLoading = true; // Set loading flag to true

        // this.loaderService.showLoader();

        if (this.tableConfig.uri) {
           let queryUrl = `${this.tableConfig.uri}&limit=${this.limit}&skip=${this.skip}&sort_by=${this.sortColumn}&sort_order=${this.isAsc ? 'ASC' : 'DESC'}`
           if(this.tableConfig?.activeStatusRecords) queryUrl += `&is_active=${this.activeToggleStatus}`
           this.httpService.get(`${queryUrl}`).pipe(
                finalize(() => {
                    this.loaderService.hideLoader();
                    this.isLoading = false; // Reset loading flag
                })
            ).subscribe({
                next: (response: any) => {
                    this.dataTableData = response?.data?.length ? response.data.map((item:any) => ({
                        ...item,
                        status: item.status == 1 ? 'Active' : 'Inactive'
                      }))
                    : [];

                    if (this.tableConfig?.checkbox?.type === 'multiple' || this.tableConfig?.checkbox?.type === 'single') {
                        for (let ele of this.dataTableData) {
                            const activeField: string = this.tableConfig['checkbox']?.activeField || '';
                            const activeKeys: any[] = this.tableConfig?.checkbox?.activeKeys || [];
                            if (activeKeys.length && activeKeys.includes(ele[activeField].toString())) {
                                ele['checked'] = true;
                            }
                        }
                    }

                    this.calulatePageCount(response?.Total_Count || 0);
                    this.pageNumberList = this.getVisiblePages(); // Update visible pages after data load
                },
                error: (error) => {
                    this.isLoading = false; // Reset loading flag on error
                }
            });
        } else {
            // Handle static data (if no API call)
            this.dataTableData = this.tableConfig?.staticData?.length
                ? this.sortData(this.allStaticRecords, this.sortColumn, this.isAsc ? 'asc' : 'desc')
                : [];

            this.dataTableData = this.dataTableData.map(elm => ({ ...elm, checked: false }));

            this.calulatePageCount(this.allStaticRecords?.length || 0);
            this.loaderService.hideLoader();
            this.pageNumberList = this.getVisiblePages(); // Update visible pages after data load
            this.isLoading = false; // Reset loading flag for static data
        }
    }

    refreshTable() {
        this.skip = 0;
        this.loadTableData();
    }

    private getVisiblePages(): number[] {
        const totalVisiblePages = 6;
        const pages: number[] = [];
        const totalPages = Math.ceil(this.totalNoOfRecords / this.limit);

        let startPage = Math.max(1, this.activePage - Math.floor(totalVisiblePages / 2));
        let endPage = Math.min(totalPages, this.activePage + Math.floor(totalVisiblePages / 2));

        if (this.activePage <= Math.floor(totalVisiblePages / 2)) {
            endPage = Math.min(totalPages, totalVisiblePages);
        }

        if (this.activePage + Math.floor(totalVisiblePages / 2) >= totalPages) {
            startPage = Math.max(1, totalPages - totalVisiblePages + 1);
        }

        for (let i = startPage; i <= endPage; i++) {
            pages.push(i);
        }

        return pages;
    }

    calulatePageCount(total: number) {
        this.totalNoOfRecords = total;
        const pageCount = Math.ceil(total / this.limit);
        this.pageNumberList = Array.from({ length: pageCount }, (_, i) => i + 1);
    }

    onResetPaginationForSearch() {
        this.skip = 0;
        this.activePage = 1;
    }

    _selectedRow(type: string = '', data: any): void {
        if (data !== '') {
            this.selectedRow.emit({ type, data });
        }
    }

    // starts here checking file is availabe for download and restricting click function
    isDownloadDisabled(data: any): boolean {
        return (data?.score_card_file === null) || (data?.process_status && (data?.process_status !== 'Completed' && data.output_file_location === '') ||
            (data?.process_status === 'Completed' && data.output_file_location === ''));
    }

    getDownloadTitle(data: any): string {
        return this.isDownloadDisabled(data) ? 'No URL Provided' : 'Download';
    }

    getIconClass(data: any): string {
        return `${this.constActionButton.download.icon} ${this.constActionButton.download.type}`;
    }

    getBadgeClass(data: any): string {
        return ((data?.process_status && data?.process_status !== 'Completed') || (data?.score_card_file === null)) ? this.badge.danger : '';
    }
    // ends here checking file is availabe for download and restricting click function

    copy(text: string) {
        navigator.clipboard.writeText(text).then(() => {
            // this.sweetAlertService.showSuccessToaster('Link copied successfully');
        }).catch((err) => {
            // this.sweetAlertService.showErrorToaster(err);
        });
    }

    sortField(sortColumn: string = '', orderable?: boolean) {
        if (orderable) {
            if (this.sortColumn === sortColumn) {
                this.isAsc = !this.isAsc;
            } else {
                this.sortColumn = sortColumn;
                this.isAsc = true;
            }

            this.loadTableData();
        }
    }

    sortData(tableData: any[], fieldName: string = '', order: 'asc' | 'desc'): any[] {
        let sortedRecords = tableData.sort((a: any, b: any) => {
            if (a[fieldName] < b[fieldName]) {
                return order === 'asc' ? -1 : 1;
            } else if (a[fieldName] > b[fieldName]) {
                return order === 'asc' ? 1 : -1;
            } else {
                return 0;
            }
        });

        return sortedRecords.slice(this.skip, this.skip + this.limit);
    }

    updateStatus(element: any, data: any) {
        this.selectedRow.emit({
            type: 'update',
            data,
            status: element.checked ? 1 : 0,
        });
    }

    onChangeCheckAll(event: Event): void {
        const isChecked = (event.target as HTMLInputElement).checked;
        this.isAllCheckboxChecked = isChecked;
        this.dataTableData = this.dataTableData.map((elm) => ({ ...elm, checked: isChecked }));
        this.checkedDataRows = event ? [...this.dataTableData] : [];
        this.checkedDataRowList.emit(this.checkedDataRows);
    }

    onChangeCheckBoxValue(isChecked: boolean, data: any) {
        const checkboxData: any = { ...data, checked: isChecked }
        const existData = this.checkedDataRows.find(({ id }) => id === checkboxData?.id);

        if (this.tableConfig?.checkbox?.type === 'multiple') {
            if (existData) this.checkedDataRows = this.checkedDataRows.filter((elm) => elm.id !== existData.id)
            else this.checkedDataRows.push(checkboxData)
            this.isAllCheckboxChecked = this.dataTableData.every(ele => ele?.checked);
            this.checkedDataRowList.emit(this.checkedDataRows);
        } else {
            this.dataTableData = this.dataTableData.map((elm: any) => {
                return {
                    ...elm,
                    checked: elm.id === (checkboxData.id) ? isChecked : false
                };
            });

            this.checkedDataRows = [...this.dataTableData];
            this.checkedDataRowList.emit(checkboxData);
        }
    }

    // Go to the first page
    goToFirstPage(triggerStatus: boolean = false): void {
        if (triggerStatus || this.activePage !== 1) {
            this.activePage = 1;
            this.skip = 0; // Skip calculation for the first page
            this.loadTableData();
        }
    }

    // Go to the last page
    goToLastPage(): void {
        const totalPages = Math.ceil(this.totalNoOfRecords / this.limit);
        if (this.activePage !== totalPages) {
            this.activePage = totalPages;
            this.skip = (totalPages - 1) * this.limit; // Calculate the skip value for the last page
            this.loadTableData();
        }
    }

    get totalPages(): number {
        return Math.ceil(this.totalNoOfRecords / this.limit);
    }

    exportToExcel(): void {
        if (!this.dataTableData || this.dataTableData.length === 0) {
            this.alertService.showWarning({ message: 'No data Found' }); 
            return; // Exit the function early
        }
        /* Convert the dataTableData array to a worksheet */
        const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(this.dataTableData);

        /* Generate a new workbook and append the worksheet */
        const wb: XLSX.WorkBook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'DataTable');

        /* Save to file */
        XLSX.writeFile(wb, `${this.tableConfig?.title}.xlsx`);
        this.alertService.showSuccess({ message: 'File downloaded successfully' }); 
    }

    onToggleChange(event: any) {
        this.activeToggleStatus = event.target.checked ? 1 : 0;
        this.refreshTable();
      }

      selectedStatusItem = ''
      selectedStatusDropItem(stateEvent: any, selectedItem:any) {
        console.log("selected item>>>", stateEvent,selectedItem);
        this.selectedDropStatusEmit.emit({ value:stateEvent, item:selectedItem});
      }

      gotoRouter(event:any,data:any){
        if(event.hyperLink) this.router.navigate([event.hyperLink, data?.id]);
      }
}
