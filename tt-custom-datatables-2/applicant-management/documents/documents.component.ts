import {
  Component,
  DestroyRef,
  OnInit,
  signal,
  ViewChild,
} from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  ICheckboxList,
  IDropdownList,
} from '../../../../shared/interfaces/common.interface';
import {
  CDocumentList,
  CJobTitleList,
} from '../../../../shared/contants/new-applicant.constant';
import { SingleselectDropdownComponent } from '../../../../shared/components/singleselect-dropdown/singleselect-dropdown.component';
import {
  IActionButton,
  IActionButtonTypes,
  IDTConfig,
  ISelectedRow,
} from '../../../../shared/interfaces/data-table.interface';
import { DataTableComponent } from '../../../../shared/components/data-table/data-table.component';
import { DeleteConfirmationModalComponent } from '../../../../shared/components/delete-confirmation-modal/delete-confirmation-modal.component';
import {
  CActionButton,
  CActionButtonTypes,
} from '../../../../shared/contants/data-table.constant';
import { ActivatedRoute, Router } from '@angular/router';
import { PopoverService } from '../../../../shared/services/popover.service';
import { AbstractControlValidatorModule } from '../../../../shared/core/abstract-control-validator.module';
import { HttpService } from '../../../../shared/services/http.service';
import { LoaderService } from '../../../../shared/services/loader.service';
import { API_PATH } from '../../../../shared/models/api.model';
import { finalize, skip, Subscription } from 'rxjs';
import { DEFAULT_MESSAGE } from '../../../../shared/contants/api';
import { AlertService } from '../../../../shared/services/alert.service';
import queryString from 'query-string';
import Swal from 'sweetalert2';
import { CommonService } from '../../../../shared/services/common.service';
@Component({
  selector: 'app-documents',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    SingleselectDropdownComponent,
    DataTableComponent,
    DeleteConfirmationModalComponent,
  ],
  providers:[CommonService],
  templateUrl: './documents.component.html',
  styleUrl: './documents.component.scss',
})
export class DocumentsComponent {
  documentsFormGroup!: FormGroup;
  fileUploadFormGroup!: FormGroup;
  jobTitleList: IDropdownList[] = CJobTitleList;
  documentList: ICheckboxList[] = CDocumentList;
  DTConfig!: IDTConfig;
  currentView: string = '';
  constActionButton: IActionButton = CActionButton;
  constActionButtonTypes: IActionButtonTypes = CActionButtonTypes;
  uploadedDocuments: { label: string; key: string; docType: string }[] = [];
  applicantId = signal<string>('');
  applicant: any = [];

  @ViewChild('dataTable') dataTable!: DataTableComponent;
  @ViewChild('deleteConfirmationModalComponent')
  deleteConfirmationModalComponent!: DeleteConfirmationModalComponent;

  private initializeFormGroup() {
    this.documentsFormGroup = this.formBuilder.group({
      subject: ['', [Validators.required]],
      mailBody: ['', [Validators.required]],
      documentList: [[], [Validators.required]],
    });

    this.fileUploadFormGroup = this.formBuilder.group({
      document: ['', [Validators.required]],
      uploadFile: ['', [Validators.required]],
    });
  }

  constructor(
    private formBuilder: FormBuilder,
    private router: Router,
    private popoverService: PopoverService,
    private activatedRoute: ActivatedRoute,
    private httpService: HttpService,
    private loaderService: LoaderService,
    private alertService: AlertService,
    private destroyRef: DestroyRef,
    public commonService: CommonService
  ) {
    this.getQueryParams();
    this.getTypeMasterList();
    this.getApplicantDetailById();
    this.getApplicantDocumentById();
    this.initializeFormGroup();
  }

  private getQueryParams() {
    const parsedUrl = new URL(window.location.href);
    // Get query parameters using URLSearchParams
    const queryParams = new URLSearchParams(parsedUrl.search);
    // Extract specific parameters
    this.applicantId.set(queryParams.get('applicantId') || '');
  }

  selectedApplicant: any = null;
  getApplicantDetailById() {
    this.httpService
      .get(API_PATH.GET_APPLICANT_BY_ID + `/${this.applicantId()}`)
      .pipe(finalize(() => this.loaderService.hideLoader()))
      .subscribe({
        next: (res: any) => {
          if (res && res?.data.length) {
            this.selectedApplicant = res?.data[0] ?? null;
            console.log("slect>>>>",this.selectedApplicant);
            
          }
        },
        error: (err) => {},
      });
  }

  ngOnInit(): void {
    setTimeout(() => {
      this.documentsFormGroup
        .get('documentList')
        ?.setValue(['aadharCard', 'paySlip']);
    }, 3000);
  }

  removeFile() {}

  documentFile: any;
  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.documentFile = input.files[0];
      this.fileName = this.documentFile?.name;
    }
  }

  isChecked(key: string): boolean {
    const selectedDocuments =
      this.documentsFormGroup.get('documentList')?.value || [];
    return selectedDocuments.includes(key);
  }

  onCheckboxChange(document: ICheckboxList, event: Event): void {
    const checkbox = event.target as HTMLInputElement;
    const selectedDocuments =
      this.documentsFormGroup.get('documentList')?.value || [];

    if (checkbox.checked) {
      selectedDocuments.push(document.key);
    } else {
      const index = selectedDocuments.indexOf(document.key);
      if (index > -1) selectedDocuments.splice(index, 1);
    }

    this.documentsFormGroup.get('documents')?.setValue(selectedDocuments);

    // Mark the control as touched or dirty
    this.documentsFormGroup.get('documentList')?.markAsTouched();
    this.documentsFormGroup.get('documentList')?.markAsDirty();
  }

  onSubmit() {
    AbstractControlValidatorModule.prototype.validateAllFields(
      this.documentsFormGroup
    );
    let payload = this.documentsFormGroup.value;
    payload.email = this.selectedApplicant?.email;
    this.loaderService.showLoader();
    this.httpService
      .post(`${API_PATH.SEND_MAIL}`, payload)
      .pipe(finalize(() => this.loaderService.hideLoader()))
      .subscribe({
        next: (response: any) => {
          this.alertService.showSuccess({
            message: 'Email sent successfully',
            title: 'Success',
          });
          this.documentsFormGroup.reset();
          this.uploadedDocuments = [];
        },
        error: (error: any) => {
          this.alertService.showError({
            message: error?.error?.message || DEFAULT_MESSAGE.ERROR,
            title: 'Error while sending email',
          });
        },
      });
  }
  //  save documentation:
  fileName: string = '';
  subscriptions: Subscription[] = [];
  onSubmitFileUpload() {
    AbstractControlValidatorModule.prototype.validateAllFields(
      this.fileUploadFormGroup
    );
    if (this.fileUploadFormGroup.invalid && this.documentFile) return;

    this.uploadedDocuments.push({
      key: `doc-${this.uploadedDocuments.length + 1}`,
      label: this.fileUploadFormGroup?.get('uploadFile')?.value || '',
      docType: this.fileUploadFormGroup?.get('document')?.value || '',
    });

    const getDocTypeId = this.typeDocumentList.find(
      (elm) => elm.key === this.fileUploadFormGroup?.get('document')?.value
    )?.['id'] as string;

    const formData = new FormData();
    formData.append('applicantId', this.applicantId());
    formData.append('documentId', getDocTypeId);
    formData.append(
      'documentName',
      this.fileUploadFormGroup?.get('document')?.value || ''
    );
    formData.append('file', this.documentFile);
    this.formCreation(formData);
  }

  formCreation(payload: any) {
    const dataSubscription$ = this.httpService
      .post(API_PATH.GET_APPLICANT_CONTENT_UPLOAD, payload)
      .subscribe({
        next: (response) => {
          this.alertService.showSuccess({
            message:
              'Document' + ' ' + DEFAULT_MESSAGE.GENERIC_CREATE_SUCCESS_MESSAGE,
          });

          this.fileUploadFormGroup.reset();
          this.getApplicantDocumentById();
        },
        error: (error) => {
          this.alertService.showError({
            message: error?.error?.message || DEFAULT_MESSAGE.ERROR,
          });
        },
      });
    this.subscriptions.push(dataSubscription$);
  }

  // delete
  removeDocItem(item: any) {
    Swal.fire({
      title: 'Are you sure?',
      text: 'Do you really want to delete this item?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Yes, delete it!',
    }).then((result) => {
      if (result.isConfirmed && item?.id) {
        this.deleteApplicantDocument(item?.id || '');
      }
    });
    return;
  }

  deleteApplicantDocument(inputObjectId: string) {
    const delSubscription$ = this.httpService
      .delete(API_PATH.DELETE_APPLICANT_CONTENT_UPLOAD + '/' + inputObjectId)
      .subscribe({
        next: (response: any) => {
          this.alertService.showSuccess({
            message:
              'Document' + ' ' + DEFAULT_MESSAGE.GENERIC_DELETE_SUCCESS_MESSAGE,
          });
          this.getApplicantDocumentById();
        },
        error: (error: any) => {
          console.error(error);
          this.alertService.showError({
            message: error?.error?.message || DEFAULT_MESSAGE.ERROR,
          });
        },
      });
    this.subscriptions.push(delSubscription$);
  }

  // get al by applicant
  getAllApplicantDocument: any[] = [];
  private getApplicantDocumentById() {
    this.loaderService.showLoader();
    let _uri: string = queryString.stringifyUrl({
      url: API_PATH.GET_APPLICANT_DOCUMENT,
      query: { applicant_id: this.applicantId(), skip: 0, limit: 10 },
    });
    this.httpService
      .get(_uri)
      .pipe(finalize(() => this.loaderService.hideLoader()))
      .subscribe({
        next: (response: any) => {
          let responseRecord: any = response?.data?.length
            ? response?.data
            : [];
          this.getAllApplicantDocument = responseRecord;
          console.log(response);
        },
        error: (error: any) => {
          this.alertService.showError({
            message: error?.error?.message || DEFAULT_MESSAGE.ERROR,
            title: 'Error while getting an applicant',
          });
        },
      });
  }

  typeDocumentList: IDropdownList[] = [];
  getTypeMasterList() {
    const typeId = 17;
    this.httpService
      .get(API_PATH.GET_ALL_MASTER_BY_TYPE + `/${typeId}`)
      .subscribe({
        next: (response: any) => {
          this.typeDocumentList =
            response?.data.length &&
            response?.data.map((elm: any) => ({
              ...elm,
              key: elm.keyname,
              label: elm.display_label,
            }));
        },
        error: (error: any) => {
          console.log('error:', error);
        },
      });
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach((sb) => sb.unsubscribe());
  }
}
