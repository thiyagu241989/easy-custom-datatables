import { Component, DestroyRef, OnInit, signal, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ICheckboxList, IDropdownList } from '../../../../shared/interfaces/common.interface';
import { CDocumentList, CJobTitleList } from '../../../../shared/contants/new-applicant.constant';
import { SingleselectDropdownComponent } from '../../../../shared/components/singleselect-dropdown/singleselect-dropdown.component';
import { IActionButton, IActionButtonTypes, IDTConfig, ISelectedRow } from '../../../../shared/interfaces/data-table.interface';
import { DataTableComponent } from '../../../../shared/components/data-table/data-table.component';
import { DeleteConfirmationModalComponent } from '../../../../shared/components/delete-confirmation-modal/delete-confirmation-modal.component';
import { CActionButton, CActionButtonTypes } from '../../../../shared/contants/data-table.constant';
import { ActivatedRoute, Router } from '@angular/router';
import { PopoverService } from '../../../../shared/services/popover.service';
import { AbstractControlValidatorModule } from '../../../../shared/core/abstract-control-validator.module';
import { HttpService } from '../../../../shared/services/http.service';
import { LoaderService } from '../../../../shared/services/loader.service';
import { API_PATH } from '../../../../shared/models/api.model';
import { finalize } from 'rxjs';
import { DEFAULT_MESSAGE } from '../../../../shared/contants/api';
import { AlertService } from '../../../../shared/services/alert.service';
import { BackgroundCheckAndVerificationComponent } from '../background-check-and-verification/background-check-and-verification.component';
import { InterviewSchedulingComponent } from '../interview-scheduling/interview-scheduling.component';
@Component({
  selector: 'app-schedule-verification',
  standalone: true,
  imports: [ReactiveFormsModule, SingleselectDropdownComponent, DataTableComponent, DeleteConfirmationModalComponent,
    BackgroundCheckAndVerificationComponent, InterviewSchedulingComponent,
  ],
  templateUrl: './schedule-verification.component.html',
  styleUrl: './schedule-verification.component.scss'
})
export class ScheduleVerificationComponent {
  
}
