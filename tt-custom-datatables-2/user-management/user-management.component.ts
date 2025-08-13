import { Component, EventEmitter, inject, Output, TemplateRef, ViewChild } from '@angular/core';
import { NgbOffcanvas, NgbOffcanvasRef } from '@ng-bootstrap/ng-bootstrap';
import { DataTableComponent } from '../../../shared/components/data-table/data-table.component';
import { DeleteConfirmationModalComponent } from '../../../shared/components/delete-confirmation-modal/delete-confirmation-modal.component';
import { ActivatedRoute, Router, RouterModule, RouterOutlet } from '@angular/router';
import { CActionButton, CActionButtonTypes } from '../../../shared/contants/data-table.constant';
import { IDTConfig, IActionButton, IActionButtonTypes, ISelectedRow } from '../../../shared/interfaces/data-table.interface';
import { PopoverService } from '../../../shared/services/popover.service';
import queryString from 'query-string';
import { AddUserComponent } from './add-user/add-user.component';
import { CommonModule } from '@angular/common';
import { TeamsComponent } from './teams/teams.component';
import { NgLabelTemplateDirective, NgOptionTemplateDirective, NgSelectModule } from '@ng-select/ng-select';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { IDropdownList } from '../../../shared/interfaces/common.interface';
import { CCommonList } from '../../../shared/contants/new-applicant.constant';
import { SingleselectDropdownComponent } from '../../../shared/components/singleselect-dropdown/singleselect-dropdown.component';
import { AddTeamsComponent } from "./add-teams/add-teams.component";
import { API_PATH } from '../../../shared/models/api.model';
import { AlertService } from '../../../shared/services/alert.service';
import { HttpService } from '../../../shared/services/http.service';
import { API, CLICKED_ACTION_ITEM, DEFAULT_MESSAGE } from '../../../shared/contants/api';
import { DataExchangeService } from '../../../shared/services/data-exchange.service';
import { debounceTime, finalize, Subject, Subscription } from 'rxjs';
import { LoaderService } from '../../../shared/services/loader.service';
@Component({
    selector: 'app-user-management',
    standalone: true,
    imports: [
        AddUserComponent,
        DataTableComponent,
        DeleteConfirmationModalComponent,
        RouterOutlet,
        CommonModule,
        TeamsComponent,
        NgSelectModule,
        NgOptionTemplateDirective,
        NgLabelTemplateDirective,
        FormsModule,
        SingleselectDropdownComponent,
        AddTeamsComponent,
        ReactiveFormsModule,
        RouterModule
    ],
    templateUrl: './user-management.component.html',
    styleUrl: './user-management.component.scss'
})
export class UserManagementComponent {
    @ViewChild('content') content!: TemplateRef<any>;
    commonList: IDropdownList[] = CCommonList;
    commonModel: string = '';
    private offcanvasService = inject(NgbOffcanvas);
    DTConfig!: IDTConfig;
    currentView: string = '';
    constActionButton: IActionButton = CActionButton;
    constActionButtonTypes: IActionButtonTypes = CActionButtonTypes;
    private searchSubject: Subject<string> = new Subject<string>();

    @ViewChild('dataTable') dataTable!: DataTableComponent;
    @ViewChild('deleteConfirmationModalComponent') deleteConfirmationModalComponent!: DeleteConfirmationModalComponent;
    @ViewChild('teamForm') teamForm !: AddTeamsComponent;

    selectedTab: 'usersList' | 'teams' = 'usersList';
    teamList: any[] = [];
    roleList!: IDropdownList;
    isDisabled: boolean = false;
    constructor(
        private popoverService: PopoverService,
        private httpService: HttpService,
        private alertService: AlertService,
        private dataExchangeService: DataExchangeService,
        private fb: FormBuilder,
        private route: ActivatedRoute,
        private loaderService: LoaderService
    ) {
        this.initializeForm();
    let searchSubscription = this.searchSubject.pipe(debounceTime(300)).subscribe({
      next: (searchKey: string = '') => {
        this.dataTable.onResetPaginationForSearch();
        this.getTeamTableData(searchKey);
      }
    });
    }
    offcanvasRef: NgbOffcanvasRef | undefined;
    openEnd(content?: TemplateRef<any>) {
        this.resetForm();
        this.initResetFormAction();
        this.offcanvasRef =  this.offcanvasService.open(content, { position: 'end', backdrop: 'static' });
    }

    initResetFormAction() {
        this.clickedByUserAction = CLICKED_ACTION_ITEM.ADD;
        this.selectedUserItem = {};
        this.userManagmentForm.enable();
    }

    ngOnInit() {
        this.getTableData()
        this.getAllTeams();
        this.getRoles();
    }
    sendData(event: any) {
        this.dataExchangeService.sendData(event);
    }
    onSelectedRow(selectedRow: ISelectedRow, tab: string) {
        this.currentView = selectedRow?.type;
        this.clickedByUserAction = selectedRow?.type;
        switch (selectedRow?.type) {
            case this.constActionButton.edit.type:
                this.selectedUserItem = selectedRow?.data;
                this.offcanvasRef = this.offcanvasService.open(this.content, { position: 'end', backdrop: 'static' });
                tab == 'user' ? this.formLoadRawValue() : null;
                break;
            case this.constActionButton.view.type:
                this.selectedUserItem = selectedRow?.data;
                this.offcanvasRef = this.offcanvasService.open(this.content, { position: 'end', backdrop: 'static' });
                this.formLoadRawValue();
                break;
            case this.constActionButton.delete.type: {
               if(tab == 'user') {
                 let customObject = {
                    value: (selectedRow?.data?.id || '') + ' | ' + (selectedRow?.data?.staffname || ''),
                };
                this.deleteConfirmationModalComponent.openConfirmationModal(selectedRow, customObject);
                } else {
                    let customObject = {
                        value: (selectedRow?.data?.id || '') + ' | ' + (selectedRow?.data?.team_name || ''),
                    };
                    this.deleteConfirmationModalComponent.openConfirmationModal(selectedRow, customObject);
                }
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
        let searchKey = event.target.value
        this.searchKey = searchKey;
        this.getTableData(this.searchKey);
    }

    searchTeam(event: any) {
    let searchKey = event.target.value
    this.searchSubject.next(searchKey)
    }

    getTableData(searchKey: string = '') {
        let _uri: string = queryString.stringifyUrl({ url: API_PATH.GET_ALL_USERS, query: { searchkey: searchKey } });

        this.DTConfig = {
            columns: [
                { title: 'Employee ID', data: 'empid', type: 'string', orderable: true },
                { title: 'Staff Name', data: 'staffname', type: 'string', orderable: true },
                { title: 'Manager', data: 'hiring_manager', type: 'string', orderable: true },
                { title: 'Contact No', data: 'contact_no', type: 'string', orderable: true },
                { title: 'Designation', data: 'designationid', type: 'string', orderable: true },
                // { title: CDTHeighlight.highlightRow.title, data: 'isOverdue', type: CDTHeighlight.highlightRow.key, orderable: false },
                {
                    title: 'Actions',
                    data: [this.constActionButton.edit.type, this.constActionButton.view.type, this.constActionButton.delete.type],
                    type: 'button',
                },
            ],
            uri: _uri,
            title: 'Users',
            exportAsExcel: true,
            activeStatusRecords: true
        };
    }

    getTeamTableData(searchKey: string = '') {
        let _uri: string = queryString.stringifyUrl({ url: API_PATH.GET_ALL_TEAMS, query: { searchkey: searchKey } });

        this.DTConfig = {
            columns: [
                { title: 'Team ID', data: 'id', type: 'number', orderable: false },
                { title: 'Team Name', data: 'team_name', type: 'string', orderable: false },
                // { title: 'Manager', data: 'hiring_manager', type: 'string', orderable: true },
                // { title: 'Contact No', data: 'contact_no', type: 'string', orderable: true },
                // { title: 'Designation', data: 'designationid', type: 'string', orderable: true },
                {
                    title: 'Actions',
                    data: [this.constActionButton.edit.type, this.constActionButton.delete.type],
                    type: 'button',
                },
            ],
            uri: _uri,
            title: 'Teams',
            exportAsExcel: true,
        };
    }

    deleteTableRow(inputObject: any) {
        const customerSubscription$ = this.httpService.delete(API.DELETE_USER + '/' + inputObject.id).subscribe({
            next: (response: any) => {
                this.alertService.showSuccess({ message: 'Team' + ' ' + DEFAULT_MESSAGE.GENERIC_DELETE_SUCCESS_MESSAGE });
                this.deleteConfirmationModalComponent.closeModal();
                this.dataTable.refreshTable();
            },
            error: (error: any) => {
                console.error(error);
                this.alertService.showError({ message: error?.error?.message || DEFAULT_MESSAGE.ERROR });
            },
        });
        this.subscriptions.push(customerSubscription$);
    }

    deleteTeamTableRow(inputObject: any) {
        this.loaderService.showLoader()
        this.httpService.delete(API_PATH.DELETE_TEAM + '/' + inputObject.id).pipe(finalize(() => 
        this.loaderService.hideLoader)).subscribe({
            next: (response: any) => {
                this.alertService.showSuccess({ message: 'Team' + ' ' + DEFAULT_MESSAGE.GENERIC_DELETE_SUCCESS_MESSAGE });
                this.deleteConfirmationModalComponent.closeModal();
                this.dataTable.refreshTable();
            },
            error: (error: any) => {
                console.error(error);
                this.alertService.showError({ message: error?.error?.message || DEFAULT_MESSAGE.ERROR });
            },
        });
    }
    getAllTeams() {
        this.httpService.get(API_PATH.GET_ALL_TEAMS).subscribe({
            next: (response: any) => {
                this.teamList = response?.data.map((team: any) => {
                    return {
                        ...team,
                        key: team.id,
                        label: team.team_name,
                    };
                }) || [];

            },
            error: (error: any) => {
                console.error(error);
                this.alertService.showError({ message: error?.error?.message || DEFAULT_MESSAGE.ERROR });
            },
        });
    }

    // User Managment CRUD -------------------------------
    userManagmentForm!: FormGroup;
    actionView = CLICKED_ACTION_ITEM.VIEW;
    actionEdit = CLICKED_ACTION_ITEM.EDIT;
    subscriptions: Subscription[] = [];

    selectedUserItem: any = {};
    clickedByUserAction = CLICKED_ACTION_ITEM.ADD; //Default

    initializeForm() {
        this.userManagmentForm = this.fb.group({
            userInfo: this.fb.group({
                user_id: [null],
                first_name: [null, [Validators.required]],
                last_name: [null, [Validators.required]],
                contact_no: [null, [Validators.required]],
                dob: [null],
                blood_group: [null],
                gender: [null],
                permanent_street_address: [null],
                permanent_city: [null],
                permanent_state: [null],
                permanent_pincode: [null],
                comm_street_address: [''],
                comm_city: [''],
                comm_state: [''],
                comm_pincode: [''],
                emerg_contactname: [null],
                emerg_relation: [null],
                emerg_contactno: [null],
                empid: [null],
                designationid: [null],
                department_id: [null],
                hiring_manager: [null],
                roleId: [null],
                status: [true],
                doj: [null],
                team_id: [null],
                email: [null, [Validators.required, Validators.email]],
            })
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
        this.userManagmentForm.reset();
        this.clearFormErrors();
    }

    // clears validation errors for all form controls in the form group.
    clearFormErrors() {
        Object.keys(this.userManagmentForm.controls).forEach((key) => {
            const control = this.userManagmentForm.get(key);
            if (control) {
                control.clearValidators();
                control.updateValueAndValidity();
            }
        });
    }


    onSubmit(event: Event) {
        event.preventDefault();
        if (this.userManagmentForm.invalid) {
            this.markFormGroupTouched(this.userManagmentForm);
            return;
        }
        const payload = this.getFormToPayload();
        if (this.selectedUserItem && this.clickedByUserAction === this.actionEdit) {
            this.userUpdate(payload); //Edit Form
        } else {
            this.userCreation(payload); // Create Form
        }
    }

    getFormToPayload() {
        const roleId = this.userManagmentForm?.get('userInfo')?.get('roleId')?.value;
        return {
            ...this.userManagmentForm?.get('userInfo')?.value,
            user_id: this.selectedUserItem?.id ?? 0,
            status: this.userManagmentForm?.get('userInfo')?.get('status')?.value ? 1 : 0,
            role_id: roleId.toString(),
            is_active: 1,
            organization_id: 1
            // role_id: null,
            // created_by: null,
            // user_password: null,
            // organization_id: null,
        };
    }

    userCreation(payload: any) {
        const customerSubscription$ = this.httpService
            .post(API.CREATE_USER, payload)
            .subscribe({
                next: (response) => {
                    this.alertService.showSuccess({ message: 'User' + ' ' + DEFAULT_MESSAGE.GENERIC_CREATE_SUCCESS_MESSAGE });
                    this.resetForm();
                    this.closeOffcanvas();
                    this.dataTable.refreshTable();
                },
                error: (error) => {
                    this.alertService.showError({ message: error?.error?.message || DEFAULT_MESSAGE.ERROR });
                },
            });
        this.subscriptions.push(customerSubscription$);
    }

    userUpdate(payload: any) {
        const customerSubscription$ = this.httpService
            .put(API.UPDATE_USER, payload)
            .subscribe({
                next: (response) => {
                    this.alertService.showSuccess({ message: 'User' + ' ' + DEFAULT_MESSAGE.GENERIC_UPDATE_SUCCESS_MESSAGE });
                    this.closeOffcanvas();
                    this.dataTable.refreshTable();
                },
                error: (error) => {
                    this.alertService.showError({ message: error?.error?.message || DEFAULT_MESSAGE.ERROR });
                },
            });
        this.subscriptions.push(customerSubscription$);
    }

    formLoadRawValue() {
        if (this.clickedByUserAction === CLICKED_ACTION_ITEM.VIEW) {
            this.userManagmentForm.disable();
            this.isDisabled = true;
        } else { 
            this.userManagmentForm.enable();
            this.isDisabled = false;
        }
        // Assign object values to form controls
        this.patchFormValues();
    }

    patchFormValues() {
        this.selectedUserItem.dob = this.selectedUserItem?.dob.split('T')[0];
        this.selectedUserItem.doj = this.selectedUserItem?.doj.split('T')[0];
        this.selectedUserItem.status = !!(this.selectedUserItem?.status);
        this.userManagmentForm.patchValue({
            userInfo: this.selectedUserItem
        });
    }

    closeOffcanvas() {
        if (this.offcanvasRef) this.offcanvasRef.dismiss('Cross click');
      }

    getRoles() {
        let uri: string = queryString.stringifyUrl({ url: API_PATH.GET_ALL_ROLE, query: { searchkey: '',
            role_id: 0, p_skip: 0, p_limit: 10
         } });
        
        this.httpService.get(uri).subscribe({
            next: (res:any) => {
                this.roleList = res?.data.map((role: any) => {
                    return {
                        key: role?.id,
                        label: role.role_name
                    };
                }) || [];
            },
            error: (error) => {
                console.error(error);
                this.alertService.showError({ message: error?.error?.message || DEFAULT_MESSAGE.ERROR });
            },
        })
    }

    createTeam() {
        if(this.teamForm) {
            this.teamForm?.createTeam();
        }
    }

    ngOnDestroy(): void {
        this.subscriptions.forEach((sb) => sb.unsubscribe());
    }
}
