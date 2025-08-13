import {
  Component,
  DestroyRef,
  OnDestroy,
  OnInit,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import {
  IActionButton,
  IActionButtonTypes,
  IDTConfig,
  ISelectedRow,
} from '../../../../shared/interfaces/data-table.interface';
import {
  CActionButton,
  CActionButtonTypes,
} from '../../../../shared/contants/data-table.constant';
import { DataTableComponent } from '../../../../shared/components/data-table/data-table.component';
import { DeleteConfirmationModalComponent } from '../../../../shared/components/delete-confirmation-modal/delete-confirmation-modal.component';
import {
  ActivatedRoute,
  ParamMap,
  Router,
  RouterLink,
  RouterOutlet,
} from '@angular/router';
import { JobModalComponent } from './job-modal/job-modal.component';
import { SingleselectDropdownComponent } from '../../../../shared/components/singleselect-dropdown/singleselect-dropdown.component';
import { CJobManagementToolList } from '../../../../shared/contants/new-applicant.constant';
import {
  IDropdownList,
  IMessageModal,
} from '../../../../shared/interfaces/common.interface';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { API_PATH } from '../../../../shared/models/api.model';
import { debounceTime, finalize, Subject, Subscription } from 'rxjs';
import { DataExchangeService } from '../../../../shared/services/data-exchange.service';
import queryString from 'query-string';
import { MessageModalComponent } from '../../../../shared/components/message-modal/message-modal.component';
import { UserService } from '../../../../shared/services/user.service';
import { CommonService } from '../../../../shared/services/common.service';
import { DEFAULT_MESSAGE } from '../../../../shared/contants/api';
import { HttpService } from '../../../../shared/services/http.service';
import { ClientsideMultiselectDropdownComponent } from '../../../../shared/components/clientside-multiselect-dropdown/clientside-multiselect-dropdown.component';
import { AlertService } from '../../../../shared/services/alert.service';
import { LoaderService } from '../../../../shared/services/loader.service';
import { APPLICANT_COLUMNS } from '../../../../shared/contants/applicant-column';
import { CommonModule } from '@angular/common';
import { DtColumnComponent } from '../../../../shared/components/dt-column/dt-column.component';
@Component({
  selector: 'app-applicant-list',
  standalone: true,
  imports: [
    RouterOutlet,
    DataTableComponent,
    DeleteConfirmationModalComponent,
    JobModalComponent,
    RouterLink,
    SingleselectDropdownComponent,
    FormsModule,
    MessageModalComponent,
    ClientsideMultiselectDropdownComponent,
    CommonModule,
    ReactiveFormsModule,
    DtColumnComponent,
  ],
  providers: [CommonService],
  templateUrl: './applicant-list.component.html',
  styleUrl: './applicant-list.component.scss',
})
export class ApplicantListComponent implements OnInit {
  applicantId: string = '';
  DTConfig!: IDTConfig;
  currentView: string = '';
  jobTool: string = '';
  constActionButton: IActionButton = CActionButton;
  constActionButtonTypes: IActionButtonTypes = CActionButtonTypes;
  jobManagementToolList: IDropdownList[] = CJobManagementToolList;
  private searchSubject: Subject<string> = new Subject<string>();
  private destroyRef = inject(DestroyRef);
  private paramSubscription!: Subscription;

  modalMessage: IMessageModal = {
    messsage: 'Please select Applicant',
    type: 'invalid',
    confirmBtn: 'OK',
  };

  @ViewChild('dataTable') dataTable!: DataTableComponent;
  @ViewChild('deleteConfirmationModalComponent')
  deleteConfirmationModalComponent!: DeleteConfirmationModalComponent;
  @ViewChild('jobModalComponent') jobModalComponent!: JobModalComponent;
  @ViewChild('messageModal') messageModal!: MessageModalComponent;

  user: any;
  currentCheckBoxMode: 'single' | 'multiple' = 'multiple';

  actionColumns: any = [
    {
      title: 'Actions',
      data: [
        this.constActionButton.edit.type,
        this.constActionButton.history.type,
      ],
      type: 'button',
    },
  ];

  constructor(
    private router: Router,
    private activatedRoute: ActivatedRoute,
    private userService: UserService,
    private dataExchangeService: DataExchangeService,
    public commonService: CommonService,
    private httpService: HttpService,
    private alertService: AlertService,
    private loaderService: LoaderService,
    private formBuilder: FormBuilder
  ) {
    this.user = JSON.parse(JSON.stringify(this.userService.getUserDetails()));
    this.getQueryParams();
    this.searchSubject.pipe(debounceTime(300)).subscribe({
      next: (searchKey: string = '') => {
        this.dataTable.onResetPaginationForSearch();
        this.getTableData(searchKey);
      },
    });
    this.mulitFormSelect = this.formBuilder.group({
      applicant_column: [''],
    });
  }

  private getQueryParams() {
    const parsedUrl = new URL(window.location.href);
    // Get query parameters using URLSearchParams
    const queryParams = new URLSearchParams(parsedUrl.search);
    // Extract specific parameters
    this.applicantId = queryParams.get('applicantId') || '';
    this.dataExchangeService.appMgmtApplicantId.set(this.applicantId);
  }

  ngOnInit() {
    this.getColumns(); //droplist values
    // this.getSavedColumn();
    this.initializeColumn(); // setup to column table
    this.getTableData();
  }

  onSelectedRow(selectedRow: ISelectedRow) {
    this.currentView = selectedRow?.type;
    const applicantId: string = selectedRow?.data?.id || '';
    switch (selectedRow?.type) {
      case this.constActionButton.edit.type:
        this.router.navigate([
          `/applicant-management/applicant/${applicantId}`,
        ]);
        break;
      case this.constActionButton.view.type:
        break;
      case this.constActionButton.delete.type:
        let customObject = {
          value:
            (selectedRow?.data?.id || '') +
            ' | ' +
            (selectedRow?.data?.school_name || ''),
        };

        this.deleteConfirmationModalComponent.openConfirmationModal(
          selectedRow,
          customObject
        );
        break;
      case this.constActionButton.update.type:
        break;
      case this.constActionButton.history.type:
        this.updateQueryParameters();
        this.router.navigate([
          `/applicant-management/interview/applicant/${applicantId}`,
        ]);

        break;
      default:
        break;
    }
  }

  private getTableData(searchKey: string = '') {
    let _uri: string = queryString.stringifyUrl({
      url: this.user?.vendor_id
        ? API_PATH.GET_APPLICANT_VENDOR_BY_ID + `/${this.user?.id}`
        : API_PATH.GET_ALL_APPLICANTS,
      query: { searchkey: searchKey },
    });

    this.DTConfig = {
      columns: [...APPLICANT_COLUMNS, ...this.actionColumns],
      checkbox: {
        type: this.currentCheckBoxMode,
        activeField: 'id',
        activeKeys: [this.applicantId],
      },
      uri: _uri,
      title: 'Applicant List',
      exportAsExcel: true,
    };
  }

  deleteTableRow(inputObject: any) {
    // this.httpService.delete(API_URLS.DELETE_SCHOOL + inputObject.id).subscribe({
    //   next: (response: any) => {
    //     this.toasterService.success('School deleted successfully');
    //     this.deleteConfirmationModalComponent.closeModal();
    //     this.getTableData(this.searchText, this.districtArray);
    //   },
    //   error: (error: any) => {
    //     console.error(error);
    //     this.toasterService.error(error?.error?.message || 'Something went wrong!...');
    //     let errorObject: any = error;
    //   },
    // });
  }

  openJobModal() {
    const hasApplicants =
      this.currentCheckBoxMode === 'single'
        ? !!this.applicantId
        : this.applicantIds.length > 0;

    hasApplicants
      ? this.jobModalComponent.openModal({}, {})
      : this.messageModal.openModal();
  }

  onSearchInput(eventTarget: any) {
    const searchKey: string = eventTarget?.value || '';
    this.searchSubject.next(searchKey);
  }

  multipleSelectedRow = [];
  applicantIds: any[] = [];
  checkedRow(row: any) {
    if (this.currentCheckBoxMode === 'single') {
      this.handleSingleSelection(row);
    } else {
      this.handleMultipleSelection(row);
    }
  }

  private handleSingleSelection(row: any) {
    this.applicantId = row?.checked ? row?.id : '';
    this.dataExchangeService.appMgmtApplicantId.set(this.applicantId);
    this.updateQueryParameters();
  }

  private handleMultipleSelection(row: any) {
    this.multipleSelectedRow = row;
    this.applicantIds = this.multipleSelectedRow.map((elm: any) => elm?.id).reverse();
    if (this.applicantIds.length <= 1) {
      this.handleSingleSelection({ checked: true, id: this.applicantIds[0] });
    }
  }

  private updateQueryParameters() {
    const pathName: string = window.location.pathname;
    let queryParams = new URLSearchParams(window.location.search);
    // Set new or modify existing parameter value.
    queryParams.set('applicantId', this.applicantId);
    // Replace current querystring with the new one.
    history.replaceState(
      null,
      '',
      `${window.location.pathname}?${queryParams.toString()}`
    );
  }

  onConfirm() {
    this.messageModal.onCancel();
  }

  goBack(): void {
    this.commonService.goBack();
  }

  // ==============mulitcolumns==========================================
  selectedColumn: string[] = [];
  mulitFormSelect: FormGroup;
  getColumnList: { label: string; key: any }[] = [];
  getColumns() {
    this.httpService.get(API_PATH.GET_APPLICANT_COLUMNS).subscribe({
      next: (res: any) => {
        let getColumnList = res?.data;
        this.getColumnList = getColumnList.map((elm: any) => ({
          label: elm.display_name,
          key: elm.field_name,
        }));
      },
      error: (err) => {},
    });
  }

  selectedColumns(event: any) {
    this.selectedColumn = event;
  }

  saveColumns() {
    if (this.selectedColumn) this.saveUpdateColumns();
  }

  saveUpdateColumns() {
    const payload = {
      user_id: this.user?.id,
      profile_name: 'applicant_column',
      profile_value: this.selectedColumn.join(','),
    };
    const dataSubscription$ = this.httpService
      .post(API_PATH.SAVE_USER_COLUMN, payload)
      .subscribe({
        next: (response) => {
          this.alertService.showSuccess({
            message:
              'Columns' + ' ' + DEFAULT_MESSAGE.GENERIC_UPDATE_SUCCESS_MESSAGE,
          });

          // this.dataTable.refreshTable();
          this.initializeColumn();
        },
        error: (error) => {
          this.alertService.showError({
            message: error?.error?.message || DEFAULT_MESSAGE.ERROR,
          });
        },
      });
  }

  // ======Dynamic column's setup
  columns: any[] = [];
  initializeColumn() {
    this.loaderService?.showLoader();
    this.httpService
      .get(`${API_PATH.GET_USER_COLUMN}?user_id=${this.user?.id}`)
      .pipe(finalize(() => this.loaderService?.hideLoader()))
      .subscribe({
        next: (res: any) => {
          if (res?.message === 'No Records') {
            this.setupDefaultColumns();
          } else {
            this.setupCustomColumns(res?.data, 'applicant_column');
          }
          this.dataTable.refreshTable();
        },
        error: (err: any) => {
          console.error(err);
        },
      });
  }

  private setupDefaultColumns() {
    this.DTConfig.columns = [...APPLICANT_COLUMNS, ...this.actionColumns];
    this.columns = APPLICANT_COLUMNS.map((col) => col.data);
  }

  private setupCustomColumns(data: any, profileName: string) {
    const applicantColumns = data.find(
      (item: any) => item.profile_name === profileName
    );

    if (applicantColumns) {
      this.columns = applicantColumns.profile_value.split(',');

      const matchingColumns = APPLICANT_COLUMNS.filter((column) =>
        this.columns.includes(column.data)
      );
      this.DTConfig.columns = [...matchingColumns, ...this.actionColumns];

      this.setupDropDownSelectedList();
    } else {
      this.setupDefaultColumns();
    }
  }

  setupDropDownSelectedList() {
    const findSelectedList = this.getColumnList
      .filter((elem) => this.columns.includes(elem.key))
      .map((mode) => ({
        ...mode,
        selected: true,
      }));
    this.selectedColumn = [...this.columns]; //as well as selcted
    this.mulitFormSelect.get('applicant_column')?.setValue(findSelectedList); //patch value
  }

  sendMail() {}

  showColumnList = signal<boolean>(false);
  onClickColumns() {
    this.showColumnList.set(!this.showColumnList());
  }

  hideColumns() {
    this.showColumnList.set(false);
  }
}
