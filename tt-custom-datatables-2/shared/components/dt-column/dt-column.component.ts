import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, SimpleChanges } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgbModule } from '@ng-bootstrap/ng-bootstrap';
import { LocalStoreService } from '../../services/localstore.service';
import { HttpService } from '../../services/http.service';
import { LoaderService } from '../../services/loader.service';
import { API_PATH } from '../../models/api.model';
import { finalize } from 'rxjs';
import { APPLICANT_COLUMNS } from '../../contants/applicant-column';
import { DEFAULT_MESSAGE } from '../../contants/api';
import { AlertService } from '../../services/alert.service';
import { UserService } from '../../services/user.service';

@Component({
  selector: 'app-dt-column',
  standalone: true,
  imports: [FormsModule, NgbModule, CommonModule, ReactiveFormsModule],
  templateUrl: './dt-column.component.html',
  styleUrl: './dt-column.component.scss'
})
export class DtColumnComponent {

  searchTerm: string = '';
  selectAll: boolean = false;
  private onChange: any = () => { };
  private onTouched: any = () => { };
  selectedValues: any[] = [];
  userData:any;

  @Output() outputEmitter = new EventEmitter();
  @Output() selectedData: any = new EventEmitter();
  @Input() width: any;
  @Input() columns:Array<{ title: string, data: any, selected?: boolean }> = [];
  
  items: Array<{ title: string, data: any, selected?: boolean }> = [];
  filteredItems: Array<{ title: string, data: any, selected?: boolean }> = [];

  constructor(
    private localStorageService: LocalStoreService,
    private httpService: HttpService,
    private loaderService: LoaderService,
    private alertService: AlertService,
    private userService: UserService,
  ) {
    this.userData = JSON.parse(JSON.stringify(this.userService.getUserDetails()));
   }

  ngOnInit() {
    this.items = APPLICANT_COLUMNS;
    this.filteredItems = APPLICANT_COLUMNS;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['columns']) {
      this.items.forEach((item) =>{
        if(this.columns.includes(item?.data)) {
          item.selected = true;
        }
      });
      if(this.items?.length == this.columns?.length) {
        this.selectAll = true;
      } else {
        this.selectAll = false;
      }    
    }
  }

  filterItems() {
    if (this.searchTerm) {
      this.filteredItems = this.items.filter(item => item.title.toLowerCase().includes(this.searchTerm.toLowerCase()));
    } else {
      this.filteredItems = [...this.items];
    }
  }

  onSelectionChange() {
    this.selectedValues = this.items.filter(item => item.selected).map(item => item.data);
    this.updateSelectAllState();
    this.onChange(this.selectedValues);
    this.onTouched();
    this.selectedData.emit(this.selectedValues);
  }

  private updateSelectAllState() {
    this.selectAll = this.items.length ? this.items.every(item => item.selected) : false;
  }

  toggleSelectAll() {
    this.items.forEach(item => item.selected = this.selectAll);
    this.filteredItems = [...this.items];
    this.onSelectionChange();
  }

  getSelectedItemsText(): string {
    const selectedItems = this.items.filter(item => item.selected);
    if (selectedItems.length == 1) {
      return selectedItems[0].title;
    } else {
      return selectedItems.map(item => item.title).join(', ');
    }
  }

  onSaveColumn() {
    const selectedDataToSave = this.items?.filter((item: any) => item?.selected)?.map((item:any) =>
      item?.data
    );
  const payload = {
    user_id: this.userData?.id,
    profile_name: "applicant_column",
    profile_value: selectedDataToSave.toString(),
  };
  this.loaderService.showLoader();
  this.httpService
    .post(API_PATH.SAVE_USER_COLUMN, payload)
    .pipe(
      finalize(() => {
        this.loaderService.hideLoader();
      })
    )
    .subscribe({
      next: (res: any) => {
        this.alertService.showSuccess({
          message:
            'Columns' + ' ' + DEFAULT_MESSAGE.GENERIC_UPDATE_SUCCESS_MESSAGE,
        });

        this.outputEmitter.emit();        
      },
      error: (error: any) => {
        console.log(error);
      },
    });
  }

}
