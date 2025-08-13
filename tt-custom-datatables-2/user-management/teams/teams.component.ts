import { Component, EventEmitter, Input, Output } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { CdkDrag, CdkDragDrop, CdkDropList, DragDropModule, moveItemInArray, transferArrayItem } from '@angular/cdk/drag-drop';
import { CommonModule } from '@angular/common';
import { HttpService } from '../../../../shared/services/http.service';
import { AlertService } from '../../../../shared/services/alert.service';
import { API_PATH } from '../../../../shared/models/api.model';
import { DEFAULT_MESSAGE } from '../../../../shared/contants/api';
import { DataExchangeService } from '../../../../shared/services/data-exchange.service';
import queryString from 'query-string';
import { LoaderService } from '../../../../shared/services/loader.service';
import { finalize } from 'rxjs';
import { DataTableComponent } from "../../../../shared/components/data-table/data-table.component";
import { IDTConfig, ISelectedRow } from '../../../../shared/interfaces/data-table.interface';
@Component({
    selector: 'app-teams',
    standalone: true,
    imports: [CommonModule, DragDropModule, CdkDropList, CdkDrag, DataTableComponent],
    templateUrl: './teams.component.html',
    styleUrl: './teams.component.scss',
})
export class TeamsComponent {
    
    users: any[] = [];
    searchKey: string = '';
    availableUserList: any[] = [];
    team_Members: any[] = [];
    team: any = [];
    DTConfig!: IDTConfig;
    @Output() outputEventEmitter = new EventEmitter();

    constructor(
        private httpService: HttpService,
        private alertService: AlertService,
        private dataExchangeService: DataExchangeService,
        private loaderService: LoaderService
    ) {
        this.getUserList();

        this.dataExchangeService.getData().subscribe((data) => {
            this.team = data;
            this.team_Members = data?.team_members != '' ? data?.team_members?.split(',') : [];
            let teamMembers = data?.team_members;
            this.users = this.availableUserList.filter(user =>
                teamMembers.includes(user?.id)
            );
        });
    }

    searchAssignedUsers(event: any) {
        this.searchKey = event.target.value.toLowerCase(); // Convert search input to lowercase for case-insensitive search
        console.log('searchKey', this.searchKey);
    
        // Filter the users based on the search key
        this.users = this.availableUserList.filter(user =>
          user.staffname.toLowerCase().includes(this.searchKey) ||  // Search by Staff Name
          user.empid.toString().includes(this.searchKey)            // Search by Employee ID (optional: remove if not needed)
        );
      }
 
    search(event: any) {
        let search = event.target.value
        this.searchKey = search;
        console.log('searchKey', this.searchKey)
        this.getUserList(this.searchKey)
      }
    drop(event: CdkDragDrop<any[]>, assign: boolean) {
        
        // Check if dropping within the same container
        if (event.previousContainer === event.container) {
            moveItemInArray(event.container.data, event.previousIndex, event.currentIndex);
        } else {
            // Get the item being dragged
            const draggedItem = event.previousContainer.data[event.previousIndex];
            const draggedItemId = draggedItem?.id?.toString();
            if(!this.team_Members?.includes(draggedItemId)) {
                this.team_Members.push(draggedItemId)
                if(this.team) {
                    this.createTeam();                
                }
            }

            // Check if empid already exists in the target container
            const empIdExists = event.container.data.some(item => item.empid === draggedItem.empid);

            if (!empIdExists) {
                // Proceed with the drop if empid does not exist
                transferArrayItem(
                    event.previousContainer.data,
                    event.container.data,
                    event.previousIndex,
                    event.currentIndex,
                );
            } else {
                const draggedItem = event.previousContainer.data[event.previousIndex];
                const draggedItemId = draggedItem?.id?.toString();
                if(assign) {
                    if(this.team_Members?.includes(draggedItemId)) {
                        const index = this.team_Members.indexOf(draggedItemId);
                        if (index > -1) {
                        this.team_Members.splice(index, 1);
                        }
                        this.createTeam(); 
                        this.users = this.users.filter(user =>
                            user?.id != draggedItem?.id
                        );          
                    }
                }
                if(!assign) {
                this.alertService.showWarning({ message: 'This user is already in the list.'})
                }
                
                // Optionally, show an alert or message
                console.log('This user is already in the list.');
                // alert('This user is already in the list and cannot be added again.');
            }
        }
    }

    getUserList(searchKey: string = '') {
        let _uri: string = queryString.stringifyUrl({ url: API_PATH.GET_ALL_USERS, query: { searchkey: searchKey } });
        this.httpService.get(_uri).subscribe({
            next: (response: any) => {
                console.log('response: ', response?.data)
                this.availableUserList = response?.data || [];
            },
            error: (error: any) => {
                console.error(error);
                this.alertService.showError({ message: error?.error?.message || DEFAULT_MESSAGE.ERROR });
                let errorObject: any = error;
            },
        });
    }

    createTeam() {
        this.loaderService.showLoader();
        let payload = {
            team_id: this.team?.id,
            team_name: this.team?.team_name,
            team_members: this.team_Members.join(',')
        }
        this.httpService.post(API_PATH.CREATE_TEAM, payload).pipe(finalize(()=> this.loaderService.hideLoader()))
        .subscribe({
            next: (res: any) => {
                this.outputEventEmitter.emit();
                this.getUserList();
                this.alertService.showSuccess({ message: res?.message || DEFAULT_MESSAGE.SUCCESS });
            },
            error: (err: any) => {
                console.error(err);
                this.alertService.showError({ message: err?.error?.message || DEFAULT_MESSAGE.ERROR });
            },
        })
    }


}
