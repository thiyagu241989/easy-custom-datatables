import { Component, OnInit, DestroyRef, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { SingleselectDropdownComponent } from '../../../../../shared/components/singleselect-dropdown/singleselect-dropdown.component';
import { ClientsideMultiselectDropdownComponent } from '../../../../../shared/components/clientside-multiselect-dropdown/clientside-multiselect-dropdown.component';
import { CEducationQualificationList, CGenderList, CJobTitleList, CNoticePeriodList, CPreferredWorkScheduleList, CSoftSkillList, CStateList, CTamilnaduCityList, CTechnicalSkillList } from '../../../../../shared/contants/new-applicant.constant';
import { IDropdownList } from '../../../../../shared/interfaces/common.interface';
import { NgbAccordionModule } from '@ng-bootstrap/ng-bootstrap';
import { AbstractControlValidatorModule } from '../../../../../shared/core/abstract-control-validator.module';
import { AlertService } from '../../../../../shared/services/alert.service';
import { LoaderService } from '../../../../../shared/services/loader.service';
import { ActivatedRoute, ParamMap, Router } from '@angular/router';
import { HttpService } from '../../../../../shared/services/http.service';
import { API_PATH } from '../../../../../shared/models/api.model';
import { finalize } from 'rxjs';
import { DEFAULT_MESSAGE } from '../../../../../shared/contants/api';
import { IApplicant } from '../../../../../shared/interfaces/applicant-management.interface';
import { CommonService } from '../../../../../shared/services/common.service';
import queryString from 'query-string';

@Component({
  selector: 'app-new-applicant',
  standalone: true,
  imports: [ReactiveFormsModule, SingleselectDropdownComponent, ClientsideMultiselectDropdownComponent, NgbAccordionModule],
  providers:[CommonService],
  templateUrl: './new-applicant.component.html',
  styleUrl: './new-applicant.component.scss'
})
export class NewApplicantComponent implements OnInit {
  applicantId = signal<string>('');
  isOpenPersonalDetail = signal<boolean>(true);
  isOpenHighestEducation = signal<boolean>(true);
  isOpenLastWorkExperience = signal<boolean>(true);
  isOpenOthers = signal<boolean>(true);
  genderList: IDropdownList[] = CGenderList;
  countryList: IDropdownList[] = [];
  stateList: IDropdownList[] = [];
  state2List: IDropdownList[] = [];
  educationQualificationList: IDropdownList[] = CEducationQualificationList;
  tamilnaduCityList: IDropdownList[] = CTamilnaduCityList;
  jobTitleList: IDropdownList[] = CJobTitleList;
  preferredWorkScheduleList: IDropdownList[] = CPreferredWorkScheduleList;
  noticePeriodList: IDropdownList[] = CNoticePeriodList;
  technicalSkillList: IDropdownList[] = CTechnicalSkillList;
  softSkillList: IDropdownList[] = CSoftSkillList;
  newApplicantFormGroup!: FormGroup;

  private initializeFormGroup() {
    this.newApplicantFormGroup = this.formBuilder.group({
      personalDetails: this.formBuilder.group({
        firstName: ['', [Validators.required]],
        lastName: ['', [Validators.required]],
        phoneNumber: ['', [Validators.required]],
        emailId: ['', [Validators.required]],
        portfolioUrl: [''],
        linkedinProfileUrl: [''],
        jobCode: [''],
        gender:[''], //
        permanentAddress: this.formBuilder.group({
          addressLine: [''],
          country:[''], //
          state: [''],
          city: [''],
          pincode: [''],
          
        }),
        presentAddress: this.formBuilder.group({
          addressLine: [''],
          country:[''], //
          state: [''],
          city: [''],
          pincode: [''],
        })
      }),
      highestEducation: this.formBuilder.group({
        degreeEarned: [''],
        graduationDate: [''],
        percentage: ['', [Validators.min(0), Validators.max(100)]],
        educationQualification: [''],
        nameOfInstitution: [''],
      }),
      lastWorkExperience: this.formBuilder.group({
        companyName: [''],
        jobTitle: [''],
        jobResponsibility: [''],
        dateOfEmployment: [''],
        lastWorkingDate: [''],
        cctc: [''],
        ectc: [''],
        currentEmployer: [''],
        currentDesignation: [''],
        experience_years:[''] //
      }),
      others: this.formBuilder.group({
        skills: this.formBuilder.group({
          technicalSkills: [''],
          softSkills: [''],
        }),
        references: this.formBuilder.group({
          name: [''],
          title: [''],
          phoneNumber: [''],
          emailId: [''],
        }),
        availability: this.formBuilder.group({
          avaliabilityToStartWork: [''],
          preferredWorkSchedule: [''],
          noticePeriod: [''],
          resume: [''],
          source:[''] //
        })
      })
    })
  }

  get newApplicantPersonalDetailsFormGroup() {
    return this.newApplicantFormGroup.get('personalDetails') as FormGroup;
  }

  get newApplicantPersonalDetailsPermanentAddressFormGroup() {
    return (this.newApplicantFormGroup.get('personalDetails') as FormGroup).get('permanentAddress') as FormGroup;
  }

  get newApplicantPersonalDetailsPresenttAddressFormGroup() {
    return (this.newApplicantFormGroup.get('personalDetails') as FormGroup).get('presentAddress') as FormGroup;
  }

  get newApplicantHighestEducationFormGroup() {
    return this.newApplicantFormGroup.get('highestEducation') as FormGroup;
  }

  get newApplicantLastWorkExperienceFormGroup() {
    return this.newApplicantFormGroup.get('lastWorkExperience') as FormGroup;
  }

  get newApplicantOthersSkillsFormGroup() {
    return (this.newApplicantFormGroup.get('others') as FormGroup).get('skills') as FormGroup;
  }

  get newApplicantOthersReferencesFormGroup() {
    return (this.newApplicantFormGroup.get('others') as FormGroup).get('references') as FormGroup;
  }

  get newApplicantOthersAvailabilityFormGroup() {
    return (this.newApplicantFormGroup.get('others') as FormGroup).get('availability') as FormGroup;
  }

  constructor(
    private alertService: AlertService,
    private loaderService: LoaderService,
    private activatedRoute: ActivatedRoute,
    private router: Router,
    private httpService: HttpService,
    private formBuilder: FormBuilder,
    private destroyRef: DestroyRef,
    public commonService: CommonService
  ) {
    this.getCountryList();
    let activeSubscription = this.activatedRoute.paramMap.subscribe({
      next: (paramMap: ParamMap) => {
        this.applicantId.set(paramMap?.get('id') || '');
        if (this.applicantId()) this.getApplicantById();
      }
    });

    this.destroyRef.onDestroy(() => activeSubscription.unsubscribe());

    this.initializeFormGroup();
 
    this.getTypeMasterSourceList();
  }

  ngOnInit(): void {

  }

  private getApplicantById() {
    this.loaderService.showLoader();
    this.httpService.get(`${API_PATH.GET_APPLICANT_BY_ID}/${this.applicantId()}`).pipe(finalize(() => this.loaderService.hideLoader())).subscribe({
      next: (response: any) => {
        let responseRecord: any = response?.data?.length ? response?.data[0] : {};
        this.bindResponseDataToForm(responseRecord);
      }, error: (error: any) => {
        this.alertService.showError({ message: error?.error?.message || DEFAULT_MESSAGE.ERROR, title: 'Error while getting an applicant' });
      }
    });
  }

  private bindResponseDataToForm(responseRecord: any) {
    const technicalSkills: string = responseRecord?.technical_skills || '';
    const technicalSkillKeys: string[] = technicalSkills ? (technicalSkills.split(',').map((key: any) => key.trim())) : [];
    const softSkills: string = responseRecord?.soft_skills || '';
    const softSkillKeys: string[] = softSkills ? (softSkills.split(',').map((key: any) => key.trim())) : [];
    console.log("resposnse record>>>",responseRecord);
    
    this.newApplicantPersonalDetailsFormGroup.get('firstName')?.setValue(responseRecord?.first_name || '');
    this.newApplicantPersonalDetailsFormGroup.get('lastName')?.setValue(responseRecord?.last_name || '');
    this.newApplicantPersonalDetailsFormGroup.get('phoneNumber')?.setValue(responseRecord?.contact_no || '');
    this.newApplicantPersonalDetailsFormGroup.get('emailId')?.setValue(responseRecord?.email || '');
    this.newApplicantPersonalDetailsFormGroup.get('portfolioUrl')?.setValue(responseRecord?.portfolio_url || '');
    this.newApplicantPersonalDetailsFormGroup.get('linkedinProfileUrl')?.setValue(responseRecord?.linkedin_url || '');
    this.newApplicantPersonalDetailsFormGroup.get('jobCode')?.setValue(responseRecord?.job_code || '');
    this.newApplicantPersonalDetailsFormGroup.get('gender')?.setValue(responseRecord?.gender || '');//
    this.newApplicantPersonalDetailsPermanentAddressFormGroup.get('addressLine')?.setValue(responseRecord?.permanent_street_address || '');
    this.newApplicantPersonalDetailsPermanentAddressFormGroup.get('country')?.setValue(responseRecord?.permanent_country || ''); //
    this.newApplicantPersonalDetailsPermanentAddressFormGroup.get('state')?.setValue(responseRecord?.permanent_state || '');
    this.newApplicantPersonalDetailsPermanentAddressFormGroup.get('city')?.setValue(responseRecord?.permanent_city || '');
    this.newApplicantPersonalDetailsPermanentAddressFormGroup.get('pincode')?.setValue(responseRecord?.permanent_pincode || '');
    this.newApplicantPersonalDetailsPresenttAddressFormGroup.get('addressLine')?.setValue(responseRecord?.comm_street_address || '');
    this.newApplicantPersonalDetailsPresenttAddressFormGroup.get('country')?.setValue(responseRecord?.comm_country || '');  //
    this.newApplicantPersonalDetailsPresenttAddressFormGroup.get('state')?.setValue(responseRecord?.comm_state || '');
    this.newApplicantPersonalDetailsPresenttAddressFormGroup.get('city')?.setValue(responseRecord?.comm_city || '');
    this.newApplicantPersonalDetailsPresenttAddressFormGroup.get('pincode')?.setValue(responseRecord?.comm_pincode || '');
    this.newApplicantHighestEducationFormGroup.get('degreeEarned')?.setValue(responseRecord?.degree_name || '');
    this.newApplicantHighestEducationFormGroup.get('graduationDate')?.setValue(responseRecord?.graduation_date || '');
    this.newApplicantHighestEducationFormGroup.get('percentage')?.setValue(responseRecord?.percentage || '');
    this.newApplicantHighestEducationFormGroup.get('educationQualification')?.setValue(responseRecord?.degree_type || '');
    this.newApplicantHighestEducationFormGroup.get('nameOfInstitution')?.setValue(responseRecord?.institution_name || '');
    this.newApplicantLastWorkExperienceFormGroup.get('companyName')?.setValue(responseRecord?.last_company_name || '');
    this.newApplicantLastWorkExperienceFormGroup.get('jobTitle')?.setValue(responseRecord?.jobtitle || '');
    this.newApplicantLastWorkExperienceFormGroup.get('jobResponsibility')?.setValue(responseRecord?.company_responsibilities || '');
    this.newApplicantLastWorkExperienceFormGroup.get('dateOfEmployment')?.setValue(responseRecord?.last_company_doj || '');
    this.newApplicantLastWorkExperienceFormGroup.get('lastWorkingDate')?.setValue(responseRecord?.last_working_date || '');
    this.newApplicantLastWorkExperienceFormGroup.get('cctc')?.setValue(responseRecord?.cctc || '');
    this.newApplicantLastWorkExperienceFormGroup.get('ectc')?.setValue(responseRecord?.ectc || '');
    this.newApplicantLastWorkExperienceFormGroup.get('currentEmployer')?.setValue(responseRecord?.current_employer || '');
    this.newApplicantLastWorkExperienceFormGroup.get('currentDesignation')?.setValue(responseRecord?.current_designation || ''); 
    this.newApplicantLastWorkExperienceFormGroup.get('experience_years')?.setValue(responseRecord?.experience_years || ''); //
    this.newApplicantOthersSkillsFormGroup.get('technicalSkills')?.setValue(technicalSkillKeys);
    this.newApplicantOthersSkillsFormGroup.get('softSkills')?.setValue(softSkillKeys);
    this.newApplicantOthersReferencesFormGroup.get('name')?.setValue(responseRecord?.reference_contactname || '');
    this.newApplicantOthersReferencesFormGroup.get('title')?.setValue(responseRecord?.reference_title || '');
    this.newApplicantOthersReferencesFormGroup.get('phoneNumber')?.setValue(responseRecord?.reference_contactno || '');
    this.newApplicantOthersReferencesFormGroup.get('emailId')?.setValue(responseRecord?.reference_email || '');
    this.newApplicantOthersAvailabilityFormGroup.get('avaliabilityToStartWork')?.setValue(responseRecord?.available_time || '');
    this.newApplicantOthersAvailabilityFormGroup.get('preferredWorkSchedule')?.setValue(responseRecord?.preferred_workschedule || '');
    this.newApplicantOthersAvailabilityFormGroup.get('noticePeriod')?.setValue(responseRecord?.notice_period || '');
    this.newApplicantOthersAvailabilityFormGroup.get('source')?.setValue(responseRecord?.source || '');
    const permanent_country_id =  this.countryList.find((elm)=>(elm.label === responseRecord?.permanent_country ))?.['id'] ?? '';
    const comm_country_id =  this.countryList.find((elm)=>(elm.label === responseRecord?.comm_country))?.['id'] ?? '';
    this.getStateList(permanent_country_id,'permanent')
    this.getStateList(comm_country_id,'present')
  }

  onSubmit() {
    AbstractControlValidatorModule.prototype.validateAllFields(this.newApplicantFormGroup);
    if (this.newApplicantFormGroup.invalid) {
      this.alertService.showWarning({ message: "Fillout all required fields!..." })
    } else {
      this.loaderService.showLoader();
      const technicalSkillKeys: string[] = this.newApplicantOthersSkillsFormGroup.get('technicalSkills')?.value || [];
      const softSkillKeys: string[] = this.newApplicantOthersSkillsFormGroup.get('softSkills')?.value || [];
      const referenceContactNo = this.newApplicantOthersReferencesFormGroup.get('phoneNumber')?.value || '';
      const percentage = this.newApplicantHighestEducationFormGroup.get('percentage')?.value || '';

      const payload: IApplicant = {
        "applicant_id": this.applicantId() || 0,
        "first_name": this.newApplicantPersonalDetailsFormGroup.get('firstName')?.value || '',
        "last_name": this.newApplicantPersonalDetailsFormGroup.get('lastName')?.value || '',
        "contact_no": this.newApplicantPersonalDetailsFormGroup.get('phoneNumber')?.value || '',
        "email": this.newApplicantPersonalDetailsFormGroup.get('emailId')?.value || '',
        "portfolio_url": this.newApplicantPersonalDetailsFormGroup.get('portfolioUrl')?.value || '',
        "linkedin_url": this.newApplicantPersonalDetailsFormGroup.get('linkedinProfileUrl')?.value || '',
        "job_code": this.newApplicantPersonalDetailsFormGroup.get('jobCode')?.value || '',
        "gender": this.newApplicantPersonalDetailsFormGroup.get('gender')?.value || '', //
        "permanent_street_address": this.newApplicantPersonalDetailsPermanentAddressFormGroup.get('addressLine')?.value || '', 
        "permanent_country": this.newApplicantPersonalDetailsPermanentAddressFormGroup.get('country')?.value || '', //
        "permanent_state": this.newApplicantPersonalDetailsPermanentAddressFormGroup.get('state')?.value || '',
        "permanent_city": this.newApplicantPersonalDetailsPermanentAddressFormGroup.get('city')?.value || '',
        "permanent_pincode": this.newApplicantPersonalDetailsPermanentAddressFormGroup.get('pincode')?.value || '',
        "comm_street_address": this.newApplicantPersonalDetailsPresenttAddressFormGroup.get('addressLine')?.value || '',
        "comm_country": this.newApplicantPersonalDetailsPresenttAddressFormGroup.get('country')?.value || '',
        "comm_state": this.newApplicantPersonalDetailsPresenttAddressFormGroup.get('state')?.value || '',
        "comm_city": this.newApplicantPersonalDetailsPresenttAddressFormGroup.get('city')?.value || '',
        "comm_pincode": this.newApplicantPersonalDetailsPresenttAddressFormGroup.get('pincode')?.value || '',
        "degree_name": this.newApplicantHighestEducationFormGroup.get('degreeEarned')?.value || '',
        "graduation_date": this.newApplicantHighestEducationFormGroup.get('graduationDate')?.value || '',
        "percentage": percentage ? percentage.toString() : '',
        "degree_type": this.newApplicantHighestEducationFormGroup.get('educationQualification')?.value || '',
        "institution_name": this.newApplicantHighestEducationFormGroup.get('nameOfInstitution')?.value || '',
        "last_company_name": this.newApplicantLastWorkExperienceFormGroup.get('companyName')?.value || '',
        "jobtitle": this.newApplicantLastWorkExperienceFormGroup.get('jobTitle')?.value || '',
        "company_responsibilities": this.newApplicantLastWorkExperienceFormGroup.get('jobResponsibility')?.value || '',
        "last_company_doj": this.newApplicantLastWorkExperienceFormGroup.get('dateOfEmployment')?.value || '',
        "last_working_date": this.newApplicantLastWorkExperienceFormGroup.get('lastWorkingDate')?.value || '',
        "cctc": this.newApplicantLastWorkExperienceFormGroup.get('cctc')?.value || '',
        "ectc": this.newApplicantLastWorkExperienceFormGroup.get('ectc')?.value || '',
        "current_employer": this.newApplicantLastWorkExperienceFormGroup.get('currentEmployer')?.value || '',
        "current_designation": this.newApplicantLastWorkExperienceFormGroup.get('currentDesignation')?.value || '',
        "experience_years": this.newApplicantLastWorkExperienceFormGroup.get('experience_years')?.value || '', //
        "technical_skills": technicalSkillKeys?.length ? technicalSkillKeys?.join(',') : '',
        "soft_skills": softSkillKeys?.length ? softSkillKeys?.join(',') : '',
        "reference_contactname": this.newApplicantOthersReferencesFormGroup.get('name')?.value || '',
        "reference_title": this.newApplicantOthersReferencesFormGroup.get('title')?.value || '',
        "reference_contactno": referenceContactNo ? referenceContactNo.toString() : '',
        "reference_email": this.newApplicantOthersReferencesFormGroup.get('emailId')?.value || '',
        "available_time": this.newApplicantOthersAvailabilityFormGroup.get('avaliabilityToStartWork')?.value || '',
        "preferred_workschedule": this.newApplicantOthersAvailabilityFormGroup.get('preferredWorkSchedule')?.value || '',
        "notice_period": this.newApplicantOthersAvailabilityFormGroup.get('noticePeriod')?.value || '',
        "source": this.newApplicantOthersAvailabilityFormGroup.get('source')?.value || '',
      }

      this.applicantId() ? this.updateApplicant(payload) : this.createApplicant(payload);
    }
  }

  private createApplicant(payload: any) {
    this.httpService.post(API_PATH.CREATE_APPLICANT, payload).pipe(finalize(() => this.loaderService.hideLoader())).subscribe({
      next: (response: any) => {
        if (response?.status == 'true') {
          let responseRecord: any = response?.data?.length ? response?.data[0] : {};
          this.router.navigate([`applicant-management/applicant/${this.applicantId()}`]);
          this.alertService.showSuccess({
            message: 'Applicant' + ' ' + DEFAULT_MESSAGE.GENERIC_CREATE_SUCCESS_MESSAGE })
        } else {
          this.alertService.showError({ message: response?.message || DEFAULT_MESSAGE.ERROR });
        }
      }, error: (error: any) => {
        this.alertService.showError({ message: error?.error?.message || DEFAULT_MESSAGE.ERROR, title: 'Error while creating a new applicant' });
      }
    });
  }

  private updateApplicant(payload: any) {
    this.httpService.put(API_PATH.UPDATE_APPLICANT, payload).pipe(finalize(() => this.loaderService.hideLoader())).subscribe({
      next: (response: any) => {
        if (response?.status == 'true') {
          let responseRecord: any = response?.data?.length ? response?.data[0] : {};
          this.bindResponseDataToForm(responseRecord);
          this.alertService.showSuccess({
            message: 'Applicant' + ' ' + DEFAULT_MESSAGE.GENERIC_UPDATE_SUCCESS_MESSAGE })
        } else {
          this.alertService.showError({ message: response?.message || DEFAULT_MESSAGE.ERROR });
        }
      }, error: (error: any) => {
        this.alertService.showError({ message: error?.error?.message || DEFAULT_MESSAGE.ERROR, title: 'Error while updating an applicant' });
      }
    });
  }

  removeFile() {
    this.newApplicantOthersAvailabilityFormGroup.get('resume')?.setValue("");
  }

  onFileSelected(event: Event) {

  }

  selectedCountry1(obj:any){
    this.stateList = [];
    this.getStateList(obj?.id,'permanent')
  }

  selectedCountry2(obj:any){
    this.state2List = [];
    this.getStateList(obj?.id,'present')
  }

  selectedState(stateObj: any) {}

  selectedState2(stateObj: any) {}

  source :any[]= []
  getTypeMasterSourceList() {
    const typeId = 19;
    this.httpService
      .get(API_PATH.GET_ALL_MASTER_BY_TYPE + `/${typeId}`)
      .subscribe({
        next: (response: any) => {
          this.source =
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

  getCountryList() {
    this.httpService
      .get(API_PATH.GET_COUNTRY)
      .subscribe({
        next: (response: any) => {
          this.countryList =
            response?.data.length &&
            response?.data.map((elm: any) => ({
              ...elm,
              key: elm.name,
              label: elm.name,
            }));
        },
        error: (error: any) => {
          console.log('error:', error);
        },
      });
  }

  getStateList(id:any, type:'permanent'| 'present') {
    let _uri: string = queryString.stringifyUrl({
      url: API_PATH.GET_STATE,
      query: { country_id: id },
    });
    this.httpService
      .get(_uri)
      .subscribe({
        next: (response: any) => {
          const stateList =
            response?.data.length &&
            response?.data.map((elm: any) => ({
              ...elm,
              key: elm.name,
              label: elm.name,
            }));

            if(type === 'permanent') this.stateList = stateList
            else this.state2List = stateList

        },
        error: (error: any) => {
          console.log('error:', error);
        },
      });
  }

}
