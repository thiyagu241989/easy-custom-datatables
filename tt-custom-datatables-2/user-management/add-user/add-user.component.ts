import { Component, Input } from '@angular/core';
import { NgbAccordionModule } from '@ng-bootstrap/ng-bootstrap';
import { SingleselectDropdownComponent } from '../../../../shared/components/singleselect-dropdown/singleselect-dropdown.component';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormGroup, FormGroupDirective, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink, RouterModule } from '@angular/router';
import { IDropdownList } from '../../../../shared/interfaces/common.interface';

@Component({
  selector: 'app-add-user',
  standalone: true,
  imports: [NgbAccordionModule, SingleselectDropdownComponent,RouterLink, FormsModule, ReactiveFormsModule, CommonModule, RouterModule],
  templateUrl: './add-user.component.html',
  styleUrl: './add-user.component.scss'
})
export class AddUserComponent {

  @Input() roleList: any=[];
  @Input() isDisabled: boolean = false;
  genderList = [
    { label: 'Male', key: 'Male' },
    { label: 'Female', key: 'Female' },
    { label: 'Others', key: 'Others'}
  ];
  bloodGroupList = [
    { label: 'A (+ve)', key: 'A (+ve)' },
    { label: 'A (-ve)', key: 'A (-ve)' },
    { label: 'B (+ve)', key: 'B (+ve)' },
    { label: 'B (-ve)', key: 'B (-ve)' },
    { label: 'O (+ve)', key: 'O (+ve)' },
    { label: 'O (-ve)', key: 'O (-ve)' },
    { label: 'AB (+ve)', key: 'AB (+ve)' },
    { label: 'AB (-ve)', key: 'AB (-ve)' }
  ];
  teamsList = [
    { label: 'SSS', key: 'SSS' },
    { label: 'BD', key: 'BD' },
    { label: 'BPO', key: 'BPO' }
  ];
  selectedGender(genderObj: any) {
  }
  selectedBloodroup(bloodGroupObj: any) { }
  selectedTeams(teamsObj: any) { }

  selectedRole(role:any) {}


  @Input() formGroupName: any;
  form!: FormGroup;
  
  constructor(private rootFormGroup: FormGroupDirective){}

  ngOnInit(): void {
    this.form = this.rootFormGroup.control.get(this.formGroupName) as FormGroup;
  }

  get userFormControl(): { [key: string]: AbstractControl } {
    return this.form.controls;
  }
}
