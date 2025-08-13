import { Component, DestroyRef, OnInit, ViewChild, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { IDropdownList } from '../../../../shared/interfaces/common.interface';
import { CJobTitleList } from '../../../../shared/contants/new-applicant.constant';
import { SingleselectDropdownComponent } from '../../../../shared/components/singleselect-dropdown/singleselect-dropdown.component';
import { IActionButton, IActionButtonTypes, IDTConfig, ISelectedRow } from '../../../../shared/interfaces/data-table.interface';
import { DataTableComponent } from '../../../../shared/components/data-table/data-table.component';
import { DeleteConfirmationModalComponent } from '../../../../shared/components/delete-confirmation-modal/delete-confirmation-modal.component';
import { CActionButton, CActionButtonTypes } from '../../../../shared/contants/data-table.constant';
import queryString from 'query-string';
import { ActivatedRoute, ParamMap, Router } from '@angular/router';
import { PopoverService } from '../../../../shared/services/popover.service';
import { AbstractControlValidatorModule } from '../../../../shared/core/abstract-control-validator.module';
import { API_PATH } from '../../../../shared/models/api.model';
import { AlertService } from '../../../../shared/services/alert.service';
import { LoaderService } from '../../../../shared/services/loader.service';
import { HttpService } from '../../../../shared/services/http.service';
import { Subject, debounceTime, finalize } from 'rxjs';
import { DEFAULT_MESSAGE } from '../../../../shared/contants/api';
import { IApplicantBGVerification } from '../../../../shared/interfaces/applicant-management.interface';
import { DataExchangeService } from '../../../../shared/services/data-exchange.service';

@Component({
  selector: 'app-background-check-and-verification',
  standalone: true,
  imports: [ReactiveFormsModule, SingleselectDropdownComponent, DataTableComponent, DeleteConfirmationModalComponent],
  templateUrl: './background-check-and-verification.component.html',
  styleUrl: './background-check-and-verification.component.scss'
})
export class BackgroundCheckAndVerificationComponent implements OnInit {
  private dataExchangeService = inject(DataExchangeService);
  appMgmtApplicantId = this.dataExchangeService.appMgmtApplicantId.asReadonly();
  bgCheckFormGroup!: FormGroup;
  jobTitleList: IDropdownList[] = CJobTitleList;
  DTConfig!: IDTConfig;
  currentView: string = '';
  constActionButton: IActionButton = CActionButton;
  constActionButtonTypes: IActionButtonTypes = CActionButtonTypes;

  private searchSubject: Subject<string> = new Subject<string>();
  @ViewChild('dataTable') dataTable!: DataTableComponent;
  @ViewChild('deleteConfirmationModalComponent') deleteConfirmationModalComponent!: DeleteConfirmationModalComponent;

  private initializeFormGroup() {
    this.bgCheckFormGroup = this.formBuilder.group({
      id: [''],
      job: ['', [Validators.required]],
      upload: [''],
      note: ['', [Validators.required]],
    });
  }

  constructor(
    private alertService: AlertService,
    private loaderService: LoaderService,
    private activatedRoute: ActivatedRoute,
    private router: Router,
    private httpService: HttpService,
    private formBuilder: FormBuilder,
    private destroyRef: DestroyRef,
    private route: ActivatedRoute,
  ) {
    this.route.paramMap.subscribe((params)=>{
      this.dataExchangeService.appMgmtApplicantId.set(params.get('id') as string);
    })
    let searchSubscription = this.searchSubject.pipe(debounceTime(300)).subscribe({
      next: (searchKey: string = '') => {
        this.dataTable.onResetPaginationForSearch();
        this.getTableData(searchKey);
      }
    });

    this.destroyRef.onDestroy(() => {
      searchSubscription.unsubscribe();
    });

    this.initializeFormGroup();
    this.getTableData();
  }

  ngOnInit(): void {
    
  }

  removeFile() { }

  onFileSelected(event: Event) { }

  onSearchInput(eventTarget: any) {
    const searchKey: string = eventTarget?.value || '';
    this.searchSubject.next(searchKey);
  }

  onSelectedRow(selectedRow: ISelectedRow) {
    this.currentView = selectedRow?.type;
    switch (selectedRow?.type) {
      case this.constActionButton.edit.type:
        this.bindResponseDataToForm(selectedRow?.data);
        break;
      case this.constActionButton.view.type:
        break;
      case this.constActionButton.delete.type:
        let customObject = {
          value: (selectedRow?.data?.id || '') + ' | ' + (selectedRow?.data?.school_name || ''),
        };

        this.deleteConfirmationModalComponent.openConfirmationModal(selectedRow, customObject);
        break;
      case this.constActionButton.update.type:
        break;
      default:
        break;
    }
  }

  private getTableData(searchKey: string = '') {
    let _uri: string = queryString.stringifyUrl({ url: API_PATH.GET_ALL_BG_VERIFICATION, query: { applicant_id: this.appMgmtApplicantId(), searchkey: searchKey } });

    this.DTConfig = {
      columns: [
        { title: 'Applicant  Id', data: 'applicant_id', type: 'string', orderable: false },
        { title: 'Job Code', data: 'job_code', type: 'string', orderable: true },
        { title: 'Verification Notes', data: 'verification_notes', type: 'string', orderable: false },
        { title: 'Attachment Id', data: 'attachment_id', type: 'string', orderable: true },
        { title: 'Status', data: 'status', type: 'boolean', orderable: true },
        {
          title: 'Actions',
          data: [this.constActionButton.edit.type],
          type: 'button',
        },
      ],
      uri: _uri,
      title: 'BG Verification',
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

  private bindResponseDataToForm(responseRecord: any) {
    this.bgCheckFormGroup.get('id')?.setValue(responseRecord?.id || '')
    this.bgCheckFormGroup.get('job')?.setValue(responseRecord?.job_code || '')
    this.bgCheckFormGroup.get('note')?.setValue(responseRecord?.verification_notes || '')
    // this.bgCheckFormGroup.get('upload')?.setValue(responseRecord?.attachment_id || '')
    this.bgCheckFormGroup.get('upload')?.setValue('')
  }

  onSubmit() {
    AbstractControlValidatorModule.prototype.validateAllFields(this.bgCheckFormGroup);
    if (this.bgCheckFormGroup.invalid) {
      this.alertService.showWarning({ message: "Fillout all required fields!..." })
    } else {
      this.loaderService.showLoader();
      const payload: IApplicantBGVerification = {
        "id": this.bgCheckFormGroup.get('id')?.value || 0,
        "applicant_id": this.appMgmtApplicantId(),
        "job_code": this.bgCheckFormGroup.get('job')?.value || '',
        "verification_notes": this.bgCheckFormGroup.get('note')?.value || '',
        "attachment_id": 1,
        "status": true,
        "is_active": true,
      }

      this.bgCheckFormGroup.get('id')?.value != 0 ? this.updateBGVerification(payload) : this.createBGVerification(payload);

    }
  }

  private createBGVerification(payload: any) {
    this.httpService.post(API_PATH.CREATE_BG_VERIFICATION, payload).pipe(finalize(() => this.loaderService.hideLoader())).subscribe({
      next: (response: any) => {
        if (response?.status == 'true') {
          this.dataTable.refreshTable();
        } else {
          this.alertService.showError({ message: response?.message || DEFAULT_MESSAGE.ERROR });
        }
      }, error: (error: any) => {
        this.alertService.showError({ message: error?.error?.message || DEFAULT_MESSAGE.ERROR, title: 'Error while creating a new applicant' });
      }
    });
  }

  private updateBGVerification(payload: any) {
    this.httpService.put(API_PATH.UPDATE_BG_VERIFICATION, payload).pipe(finalize(() => this.loaderService.hideLoader())).subscribe({
      next: (response: any) => {
        if (response?.status == 'true') {
          this.dataTable.refreshTable();
        } else {
          this.alertService.showError({ message: response?.message || DEFAULT_MESSAGE.ERROR });
        }
      }, error: (error: any) => {
        this.alertService.showError({ message: error?.error?.message || DEFAULT_MESSAGE.ERROR, title: 'Error while updating an applicant' });
      }
    });
  }

  onClear() {
    this.bgCheckFormGroup.reset();
  }
}
