import { Component, OnInit, inject, signal } from '@angular/core';
import { ApplicantListComponent } from './applicant-list/applicant-list.component';
import { BackgroundCheckAndVerificationComponent } from './background-check-and-verification/background-check-and-verification.component';
import { InterviewSchedulingComponent } from './interview-scheduling/interview-scheduling.component';
import { DocumentsComponent } from './documents/documents.component';
import { AlertService } from '../../../shared/services/alert.service';
import { LoaderService } from '../../../shared/services/loader.service';
import { HttpService } from '../../../shared/services/http.service';
import { API_PATH } from '../../../shared/models/api.model';
import { finalize } from 'rxjs';
import { DEFAULT_MESSAGE } from '../../../shared/contants/api';
import { ActivatedRoute } from '@angular/router';
import { DataExchangeService } from '../../../shared/services/data-exchange.service';
type ITabType = 'applicantsList' | 'interviewScheduling' | 'backgroundCheckAndVerification' | 'documents';

@Component({
  selector: 'app-applicant-management',
  standalone: true,
  imports: [ApplicantListComponent, BackgroundCheckAndVerificationComponent, InterviewSchedulingComponent, DocumentsComponent],
  templateUrl: './applicant-management.component.html',
  styleUrl: './applicant-management.component.scss'
})
export class ApplicantManagementComponent implements OnInit {
  activeTab = signal<ITabType>('applicantsList');
  private dataExchangeService = inject(DataExchangeService);
  appMgmtApplicantId = this.dataExchangeService.appMgmtApplicantId.asReadonly();

  constructor(
    private alertService: AlertService,
    private loaderService: LoaderService,
    private httpService: HttpService,
  ) { }

  ngOnInit(): void {
    this.getEducationalQualificationMaster();
  }

  private getEducationalQualificationMaster() {
    this.httpService.get(`${API_PATH.GET_ALL_MASTER_BY_TYPE}/9`).subscribe({
      next: (response: any) => {
        if (response?.status == 'true') {
          let responseRecord: any = response?.data?.length ? response?.data[0] : {};

        } else {
          this.alertService.showError({ message: response?.message || DEFAULT_MESSAGE.ERROR });
        }
      }, error: (error: any) => {
        this.alertService.showError({ message: error?.error?.message || DEFAULT_MESSAGE.ERROR, title: 'Error while getting an applicant' });
      }
    });
  }
}
