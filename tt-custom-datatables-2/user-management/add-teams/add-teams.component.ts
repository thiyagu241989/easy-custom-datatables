import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpService } from '../../../../shared/services/http.service';
import { API_PATH } from '../../../../shared/models/api.model';
import { AlertService } from '../../../../shared/services/alert.service';
import { DEFAULT_MESSAGE } from '../../../../shared/contants/api';
import { LoaderService } from '../../../../shared/services/loader.service';
import { finalize } from 'rxjs';
import queryString from 'query-string';

@Component({
    selector: 'app-add-teams',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule],
    templateUrl: './add-teams.component.html',
    styleUrl: './add-teams.component.scss'
})
export class AddTeamsComponent {
   
    teamsForm: FormGroup | any;
    availableUser: any[] = [];
    userSelected: boolean = false;
    selectedUsers:any = [];
    @Output() outputEventEmitter = new EventEmitter();
    @Input() selectedData:any;

    constructor(
        private fb: FormBuilder,
        private httpService: HttpService,
        private alertService: AlertService,
        private loaderService: LoaderService
    ) {
        this.initializeForm();
        this.getUserList();
    }
    initializeForm() {
        this.teamsForm = this.fb.group({
            teamName: [null, [Validators.required, Validators.email]],
            // userList: [null, [Validators.required]],
        });
    }

    ngOnInit() {
             
    }
    
    selectedUSer(user: any) {
        user.isSelected = !user.isSelected;
        this.selectedUsers = this.availableUser?.filter(user => user?.isSelected)?.map(user => user?.id);
    }
    getUserList(searchKey: string = "") {
        let uri: string = queryString.stringifyUrl({ url: API_PATH.GET_ALL_USERS, query: { searchkey: searchKey } });
        this.httpService.get(uri).subscribe({
          next: (response: any) => {
            this.availableUser = response?.data;
            if(this.selectedData?.id) {
                this.patchData();
            }
          },
          error: (error: any) => {
            console.error(error);
              this.alertService.showError({ message: error?.error?.message || DEFAULT_MESSAGE.ERROR});
            let errorObject: any = error;
          },
        });
    }

    search(event: any) {
        let searchKey = event.target.value;
        this.getUserList(searchKey) 
    }

    createTeam() {
        this.loaderService.showLoader();
        let payload = {
            team_id: this.selectedData?.id || 0,
            team_name: this.teamsForm?.get("teamName")?.value,
            team_members: this.selectedUsers?.join(',')
        }
        this.httpService.post(API_PATH.CREATE_TEAM, payload).pipe(finalize(()=> this.loaderService.hideLoader()))
        .subscribe({
            next: (res: any) => {
                this.alertService.showSuccess({ message: res?.message || DEFAULT_MESSAGE.SUCCESS });
                this.outputEventEmitter.emit(true);
            },
            error: (err: any) => {
                console.error(err);
                this.alertService.showError({ message: err?.error?.message || DEFAULT_MESSAGE.ERROR });
            },
        })
    }

    patchData() {
        this.selectedUsers = this.selectedData?.team_members != '' ? this.selectedData?.team_members?.split(',') : [];
        if(this.selectedData?.team_members != '') {
            const userIds = this.selectedData?.team_members?.split(',')?.map((id:any) => parseInt(id, 10));
            this.availableUser?.forEach(ele => {
                if (userIds?.includes(ele?.id)) {
                    ele.isSelected = true;
                }
            });
            
        }
        this.teamsForm.patchValue({
            teamName: this.selectedData?.team_name,
            // userList: this.selectedData?.team_members?.split(','),
        })
    }
}
