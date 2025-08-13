import { Component, inject, Input } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  FormGroupDirective,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { IDropdownList } from '../../../../../shared/interfaces/common.interface';
import {
  CApplicantList,
  CTimeList,
  interviewMode,
} from '../../../../../shared/contants/new-applicant.constant';
import { SingleselectDropdownComponent } from '../../../../../shared/components/singleselect-dropdown/singleselect-dropdown.component';
import { DataExchangeService } from '../../../../../shared/services/data-exchange.service';
import { finalize } from 'rxjs';
import { API_PATH } from '../../../../../shared/models/api.model';
import { HttpService } from '../../../../../shared/services/http.service';
import { LoaderService } from '../../../../../shared/services/loader.service';
import {
  ActivatedRoute,
  Router,
  RouterLink,
  RouterModule,
} from '@angular/router';
import { CommonModule } from '@angular/common';
import queryString from 'query-string';

@Component({
  selector: 'app-new-interview-schedule',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    SingleselectDropdownComponent,
    RouterLink,
    FormsModule,
    ReactiveFormsModule,
    CommonModule,
    RouterModule,
  ],
  templateUrl: './new-interview-schedule.component.html',
  styleUrl: './new-interview-schedule.component.scss',
})
export class NewInterviewScheduleComponent {
  newInterviewScheduleFormGroup!: FormGroup;
  applicantList: IDropdownList[] = CApplicantList;
  timeList: IDropdownList[] = CTimeList;
  interviewMode: IDropdownList[] = [];//interviewMode;
  interviewStatus: IDropdownList[] = [];

  private formBuilder = inject(FormBuilder);

  @Input() formGroupName: any;
  form!: FormGroup;
  constructor(
    private dataExchangeService: DataExchangeService,
    private loaderService: LoaderService,
    private httpService: HttpService,
    private rootFormGroup: FormGroupDirective,
    private router: ActivatedRoute
  ) {
    this.router.paramMap.subscribe((params) => {
      this.dataExchangeService.appMgmtApplicantId.set(
        params.get('id') as string
      );
    });

    this.getApplicantDetailById();
    this.getTypeMasterList();
    this.getTypeMasterInterviewStatusList();
  }

  ngOnInit(): void {
    this.form = this.rootFormGroup.control.get(this.formGroupName) as FormGroup;
    this.getApplicantDetailById();
  }

  get scheduleFormControl(): { [key: string]: AbstractControl } {
    return this.form.controls;
  }

  selectedApplicant: any = null;
  getApplicantDetailById() {
    this.httpService
      .get(
        API_PATH.GET_APPLICANT_BY_ID +
          `/${this.dataExchangeService.appMgmtApplicantId()}`
      )
      .pipe(finalize(() => this.loaderService.hideLoader()))
      .subscribe({
        next: (res: any) => {
          if (res && res?.data.length) {
            this.selectedApplicant = res?.data[0] ?? null;
            this.form
              .get('applicant_name')
              ?.setValue(this.selectedApplicant?.applicantname ?? '');
            this.form
              .get('applicant_id')
              ?.setValue(this.selectedApplicant?.id ?? '');
          }
        },
        error: (err) => {},
      });
  }

  // ======== Upload Documents ========================================
  fileName: string = '';
  interviewDocfile: any = null;
  formData!: FormData;
  onFileSelectedDoc(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const file: File = input.files[0];
      this.interviewDocfile = file;
      this.fileName = file?.name;
      console.log('Selected file:', file);
    }
  }

  onUpload() {
    if(!this.interviewDocfile) return;
    this.loaderService.showLoader();
    const getDocTypeId = '8';
    const formData = new FormData();
    formData.append('applicantId',this.selectedApplicant?.id);
    formData.append('documentId', getDocTypeId);
    formData.append('documentName','interview');
    formData.append('file', this.interviewDocfile);
   
    this.httpService
     .post(API_PATH.GET_APPLICANT_CONTENT_UPLOAD, formData)
      .pipe(finalize(() => this.loaderService.hideLoader()))
      .subscribe({
        next: (response) => {
          console.log('File uploaded successfully:', response);
        },
        error: (error) => {
          console.error('Error uploading file:', error);
        },
      });
  }

  getTypeMasterList() {
    const typeId = 6;
    this.httpService
      .get(API_PATH.GET_ALL_MASTER_BY_TYPE + `/${typeId}`)
      .subscribe({
        next: (response: any) => {
          this.interviewMode =
            response?.data.length &&
            response?.data.map((elm: any) => ({
              key: elm.keyname,
              label: elm.display_label,
            }));
        },
        error: (error: any) => {
          console.log('error:', error);
        },
      });
  }

  getTypeMasterInterviewStatusList() {
    const typeId = 18;
    this.httpService
      .get(API_PATH.GET_ALL_MASTER_BY_TYPE + `/${typeId}`)
      .subscribe({
        next: (response: any) => {
          this.interviewStatus =
            response?.data.length &&
            response?.data.map((elm: any) => ({
              key: elm.keyname,
              label: elm.display_label,
            }));
        },
        error: (error: any) => {
          console.log('error:', error);
        },
      });
  }
  

  removeFile(){

  }
}
