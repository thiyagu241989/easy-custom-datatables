import { Component, TemplateRef, ViewChild, inject } from '@angular/core';
import { IActionButton, IActionButtonTypes, IDTConfig, ISelectedRow } from '../../../../shared/interfaces/data-table.interface';
import { CActionButton, CActionButtonTypes } from '../../../../shared/contants/data-table.constant';
import { DataTableComponent } from '../../../../shared/components/data-table/data-table.component';
import { DeleteConfirmationModalComponent } from '../../../../shared/components/delete-confirmation-modal/delete-confirmation-modal.component';
import { ActivatedRoute, Router, RouterLink, RouterOutlet } from '@angular/router';
import { PopoverService } from '../../../../shared/services/popover.service';
import { SingleselectDropdownComponent } from '../../../../shared/components/singleselect-dropdown/singleselect-dropdown.component';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import queryString from 'query-string';
import { NewInterviewScheduleComponent } from './new-interview-schedule/new-interview-schedule.component';
import { NgbOffcanvas, NgbOffcanvasRef } from '@ng-bootstrap/ng-bootstrap';
import { API, CLICKED_ACTION_ITEM, DEFAULT_MESSAGE } from '../../../../shared/contants/api';
import { finalize, Subscription } from 'rxjs';
import { HttpService } from '../../../../shared/services/http.service';
import { AlertService } from '../../../../shared/services/alert.service';
import { API_PATH } from '../../../../shared/models/api.model';
import { LoaderService } from '../../../../shared/services/loader.service';
import { CommonModule } from '@angular/common';
import { CommonService } from '../../../../shared/services/common.service';

@Component({
  selector: 'app-interview-scheduling',
  standalone: true,
  imports: [RouterOutlet, DataTableComponent, DeleteConfirmationModalComponent, RouterLink, SingleselectDropdownComponent, FormsModule, NewInterviewScheduleComponent,
    CommonModule,
    RouterOutlet,
    ReactiveFormsModule,
  ],
  providers:[CommonService],
  templateUrl: './interview-scheduling.component.html',
  styleUrl: './interview-scheduling.component.scss'
})
export class InterviewSchedulingComponent {
  DTConfig!: IDTConfig;
  currentView: string = '';
  constActionButton: IActionButton = CActionButton;
  constActionButtonTypes: IActionButtonTypes = CActionButtonTypes;
  @ViewChild('offcanvas') offcanvas!: TemplateRef<any>;
  private offcanvasService = inject(NgbOffcanvas);
  @ViewChild('dataTable') dataTable!: DataTableComponent;
  @ViewChild(NewInterviewScheduleComponent) newInterviewScheduleComponent!: NewInterviewScheduleComponent;
  @ViewChild('deleteConfirmationModalComponent') deleteConfirmationModalComponent!: DeleteConfirmationModalComponent;

  selectedUserItem: any = {};
  
  isDisabled: boolean = false;
  constructor(
    private popoverService: PopoverService,
    private httpService: HttpService,
    private alertService: AlertService,
    private fb: FormBuilder,
    public commonService: CommonService,
    private loaderService: LoaderService
  ) {
    this.initializeForm();
  }
  offcanvasRef: NgbOffcanvasRef | undefined;
  openCanvasModal(content?: TemplateRef<any>) {
    this.resetForm();
    this.initResetFormAction();
    this.offcanvasRef = this.offcanvasService.open(content, {
      position: 'end',
      backdrop: 'static',
    });
  }

  initResetFormAction() {
    this.clickedByUserAction = CLICKED_ACTION_ITEM.ADD;
    this.selectedItem = {};
    this.newInterviewScheduleFormGroup.enable();
  }

  ngOnInit() {
    this.getTableData();
  }
 
  onSelectedRow(selectedRow: ISelectedRow) {
    this.currentView = selectedRow?.type;
    this.clickedByUserAction = selectedRow?.type;
    switch (selectedRow?.type) {
      case this.constActionButton.edit.type:  
      case this.constActionButton.view.type:
        this.selectedItem = selectedRow?.data;
        this.offcanvasRef = this.offcanvasService.open(this.offcanvas, {
          position: 'end',
          backdrop: 'static',
        });
        this.formLoadRawValue();
        break;
      case this.constActionButton.delete.type: {
        let customObject = {
          value:
            (selectedRow?.data?.id || '') 
        };
        this.deleteConfirmationModalComponent.openConfirmationModal(
          selectedRow,
          customObject
        );
        break;
      }
      case this.constActionButton.update.type:
        break;
      default:
        break;
    }
  }
  searchKey: string = '';
  search(event: any) {
    let searchKey = event.target.value;
    this.searchKey = searchKey;
    this.getTableData(this.searchKey);
  }

  getTableData(searchKey: string = '') {
    let _uri: string = queryString.stringifyUrl({ url: API_PATH.GET_INTERVIEW_ALL, query: { searchkey: searchKey } });
    this.DTConfig = {
      columns: [
        { title: 'Interview Name', data: 'interviewer_name', type: 'string', orderable: true },
        { title: 'From Date', data: 'fromdate_time', type: 'string', orderable: true },
        { title: 'To Date', data: 'todate_time', type: 'string', orderable: true },
        { title: 'Applicant Name', data: 'first_name', type: 'string', orderable: true },
        { title: 'Subject', data: 'subject', type: 'string', orderable: true },
        { title: 'Email', data: 'email_cc', type: 'string', orderable: true },
        { title: 'Status', data: 'status', type: 'string', orderable: true },
        {
          title: 'Actions',
          data: [this.constActionButton.edit.type, this.constActionButton.view.type, this.constActionButton.delete.type],
          type: 'button',
        },
      ],
      uri: _uri,
      title: 'Registered Schools',
    };
  }

  deleteTableRow(inputObject: any) {
    const customerSubscription$ = this.httpService
      .delete(API_PATH.GET_MAIL_SETTING + '/' + inputObject.id)
      .subscribe({
        next: (response: any) => {
          this.alertService.showSuccess({
            message:
              'Interview Schedule' + ' ' + DEFAULT_MESSAGE.GENERIC_DELETE_SUCCESS_MESSAGE,
          });
          this.deleteConfirmationModalComponent.closeModal();
          this.dataTable.refreshTable();
        },
        error: (error: any) => {
          console.error(error);
          this.alertService.showError({
            message: error?.error?.message || DEFAULT_MESSAGE.ERROR,
          });
        },
      });
    this.subscriptions.push(customerSubscription$);
  }

  // User Managment CRUD -------------------------------
  newInterviewScheduleFormGroup!: FormGroup;
  actionView = CLICKED_ACTION_ITEM.VIEW;
  actionEdit = CLICKED_ACTION_ITEM.EDIT;
  subscriptions: Subscription[] = [];

  selectedItem: any = {};
  clickedByUserAction = CLICKED_ACTION_ITEM.ADD; //Default

  initializeForm() {
    this.newInterviewScheduleFormGroup = this.fb.group({
      interviewSecheduleInfo: this.fb.group({
      interview_id : [0],
      applicant_id: [''],
      applicant_name: [{ value: '', disabled: true  }, [Validators.required]],
      interviewer_name: ['', [Validators.required]],
      subject: ['', [Validators.required]],
      email_cc: [''],
      scheduleDate: ['', [Validators.required]],
      fromdate_time: ['', [Validators.required]],
      todate_time: ['', [Validators.required]],
      interview_status: [''], 
      interview_mode:['',[Validators.required]],
      interview_links:['',[Validators.required]],
      notify_interviewer:[true],
      client_name:['',[Validators.required]],
      }),
    });
  }

  // marks all form controls in the given form group as touched.
  markFormGroupTouched(formGroup: FormGroup) {
    Object.values(formGroup.controls).forEach((control) => {
      if (control instanceof FormGroup) {
        this.markFormGroupTouched(control);
      } else {
        control.markAsTouched();
      }
    });
  }

  // resets the form to its initial state.
  resetForm() {
    this.newInterviewScheduleFormGroup.reset();
    this.clearFormErrors();
  }

  // clears validation errors for all form controls in the form group.
  clearFormErrors() {
    Object.keys(this.newInterviewScheduleFormGroup.controls).forEach((key) => {
      const control = this.newInterviewScheduleFormGroup.get(key);
      if (control) {
        control.clearValidators();
        control.updateValueAndValidity();
      }
    });
  }

  onSubmit(event: Event) {
    event.preventDefault();
    if (this.newInterviewScheduleFormGroup.invalid) {
      this.markFormGroupTouched(this.newInterviewScheduleFormGroup);
      return;
    }
    const payload = this.getFormToPayload();
    if (this.selectedItem && this.clickedByUserAction === this.actionEdit) {
      this.formUpdate(payload); //Edit Form
    } else {
      this.formCreation(payload); // Create Form
    }
  }

  getFormToPayload() {
    const shcheduleInfo = this.newInterviewScheduleFormGroup?.get('interviewSecheduleInfo')?.value
    let payload = {
      ...this.newInterviewScheduleFormGroup?.get('interviewSecheduleInfo')?.value,
      interview_id: this.selectedItem?.id || 0,
      applicant_id:shcheduleInfo.applicant_id,
      fromdate_time: shcheduleInfo.scheduleDate +' '+ shcheduleInfo.fromdate_time,
      todate_time: shcheduleInfo.scheduleDate +' '+ shcheduleInfo.todate_time,
      email: 1,
      // interview_status: +shcheduleInfo?.interview_status,
      notify_interviewer: +shcheduleInfo?.notify_interviewer
    };
    delete payload.applicant_name;
    delete payload.scheduleDate;
    return payload;
  }

  formCreation(payload: any) {
    const customerSubscription$ = this.httpService
      .post(API_PATH.INTERVIEW_NEW, payload)
      .subscribe({
        next: (response) => {
          this.alertService.showSuccess({
            message:
              'Schedule Interview' + ' ' + DEFAULT_MESSAGE.GENERIC_CREATE_SUCCESS_MESSAGE,
          });
          this.resetForm();
          this.closeOffcanvas();
          this.dataTable.refreshTable();
        },
        error: (error) => {
          this.alertService.showError({
            message: error?.error?.message || DEFAULT_MESSAGE.ERROR,
          });
        },
      });
    this.subscriptions.push(customerSubscription$);
  }

  formUpdate(payload: any) {
    const customerSubscription$ = this.httpService
      .put(API_PATH.INTERVIEW_UPDATE, payload)
      .subscribe({
        next: (response) => {
          this.alertService.showSuccess({
            message:
              'Schedule Interview' + ' ' + DEFAULT_MESSAGE.GENERIC_UPDATE_SUCCESS_MESSAGE,
          });
          this.closeOffcanvas();
          this.dataTable.refreshTable();
        },
        error: (error) => {
          this.alertService.showError({
            message: error?.error?.message || DEFAULT_MESSAGE.ERROR,
          });
        },
      });
    this.subscriptions.push(customerSubscription$);
  }

  formLoadRawValue() {
    if (this.clickedByUserAction === CLICKED_ACTION_ITEM.VIEW) {
      this.newInterviewScheduleFormGroup.disable();
      this.isDisabled = true;
    } else {
      this.newInterviewScheduleFormGroup.enable();
      this.isDisabled = false;
    }
    // Assign object values to form controls
    this.patchFormValues();
  }

  patchFormValues() {
    this.selectedItem = {
      ...this.selectedItem, 
      scheduleDate: this.selectedItem?.fromdate_time?.split(' ')?.[0],
      fromdate_time:this.selectedItem?.fromdate_time?.split(' ')?.[1],
      todate_time:this.selectedItem?.todate_time?.split(' ')?.[1],
      // interview_status: !!(+(this.selectedItem?.interview_status)),
      notify_interviewer: !!(+(this.selectedItem?.notify_interviewer))
    }
    this.newInterviewScheduleFormGroup.patchValue({
      interviewSecheduleInfo: this.selectedItem,
    });
  }

  closeOffcanvas() {
    if (this.offcanvasRef) this.offcanvasRef.dismiss('Cross click');
  }
  ngOnDestroy(): void {
    this.subscriptions.forEach((sb) => sb.unsubscribe());
  }
}
