import { Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { NgbModal, NgbModalOptions, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { CActionButton } from '../../../../../shared/contants/data-table.constant';
import { IActionButton } from '../../../../../shared/interfaces/data-table.interface';
import { FormsModule } from '@angular/forms';
import queryString from 'query-string';
import { API_PATH } from '../../../../../shared/models/api.model';
import { LoaderService } from '../../../../../shared/services/loader.service';
import { HttpService } from '../../../../../shared/services/http.service';
import { finalize } from 'rxjs';
import { DEFAULT_MESSAGE } from '../../../../../shared/contants/api';
import { AlertService } from '../../../../../shared/services/alert.service';
import { SingleselectDropdownComponent } from '../../../../../shared/components/singleselect-dropdown/singleselect-dropdown.component';
import { MessageModalComponent } from "../../../../../shared/components/message-modal/message-modal.component";
import { IDropdownList, IMessageModal } from '../../../../../shared/interfaces/common.interface';
import { CJobManagementToolList } from '../../../../../shared/contants/new-applicant.constant';

@Component({
  selector: 'app-job-modal',
  standalone: true,
  imports: [FormsModule, SingleselectDropdownComponent, MessageModalComponent],
  templateUrl: './job-modal.component.html',
  styleUrl: './job-modal.component.scss'
})
export class JobModalComponent {
  selectedRow: any = {};
  selectedCustomObject: any = {};
  constActionButton: IActionButton = CActionButton;
  jobId: any;
  jobList: {label: string, key: number | any, selected?: boolean} [] = [];

  @ViewChild('modalTemplate') private modalTemplate!: NgbModal;
  @ViewChild('singleSelect') singleSelect!: SingleselectDropdownComponent;
  @ViewChild('messageModal') messageModal !: MessageModalComponent
  @Output() modalEmitter = new EventEmitter();
  @Input() applicantId: string = '';
  @Input() applicantIds: string[] = [];
  private modalRef!: NgbModalRef;
  jobTool: string = '';
  modalMessage: IMessageModal = {
    messsage: 'Please select Job',
    type: 'invalid',
    confirmBtn: 'OK',
  }
  jobManagementToolList: IDropdownList[] = CJobManagementToolList;

  constructor(
    private ngbModal: NgbModal,
    private loaderService: LoaderService,
    private httpService: HttpService,
    private alertService: AlertService
  ) { }

  ngOnInit(): void { 
    this.getJobs();
  }

  openModal(inputObject: any, customObject: any) {
    this.selectedRow = { ...inputObject?.data };
    this.selectedCustomObject = { ...customObject };

    const modalOptions: NgbModalOptions = {
      size: 'md',
      centered: true,
      backdrop: 'static',
      keyboard: false,
    };

    this.modalRef = this.ngbModal.open(this.modalTemplate, modalOptions);
    this.modalRef.result.then((result: any) => { if (result === 'yes') { } });
  }

  closeModal() {
    this.selectedRow = {};
    this.selectedCustomObject = {};
    if (this.modalRef) {
      this.modalRef.close('Close click');
    }
  }

  onSubmit() {
    const payload = {
      job_id: this.jobId,
      applicant_id: this.applicantId //this.applicantIds.length ? this.applicantIds.toString() : this.applicantId, 
    }
    if(!this.jobId) {
      this.messageModal.openModal();
      return;
    }
    this.loaderService.showLoader();
    this.httpService.post(API_PATH.TAG_JOB, payload).pipe(finalize(() => this.loaderService.hideLoader()))
    .subscribe({
      next: (res: any) => {
        this.singleSelect.clear();
        this.alertService.showSuccess({ message: 'Job tagged successfully', title: 'Success' });
        this.afterDeleteCloseModal();
      },
      error: (err: any) => {
        console.error(err);
        this.alertService.showError({ message: err?.error?.message || DEFAULT_MESSAGE.ERROR, title: 'Error while tagging Job' });
      }
    })
  }

  afterDeleteCloseModal() {
    if (this.modalRef) {
      this.modalRef.close('Job added successfully');
    }
  }

  getJobs() {
    let _uri: string = queryString.stringifyUrl({ url: API_PATH.GET_ALL_JOB, query: { searchkey: ''} });
    this.loaderService.showLoader();
    this.httpService.get(_uri).pipe(finalize(() => this.loaderService.hideLoader())).subscribe({
      next: (res: any) => {
        const data = res?.data.map((data:any) => ({
          label: `${data?.job_code} - ${data?.job_title}`,
          key: data?.id
        }))
        this.jobList = data;
      },
      error: (err: any) => {
        console.error(err);
        this.alertService.showError({ message: err?.error?.message || DEFAULT_MESSAGE.ERROR, title: 'Error while getting Job List' });
      }
    })
  }

  onConfirm() {
    this.messageModal.onCancel();
  }
}
