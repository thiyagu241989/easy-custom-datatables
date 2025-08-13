import { CommonModule } from "@angular/common";
import {
  Component,
  EventEmitter,
  Input,
  Output,
  SimpleChanges,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { NgSelectModule } from "@ng-select/ng-select";
import {
  IDataTableConfig,
  IDataTableSort,
  IDatatableStatusFiltersData,
} from "@interfaces/data-table.interface";
import { HttpClientModule } from "@angular/common/http";
import {
  Subject,
  Subscription,
  debounceTime,
  distinctUntilChanged,
  lastValueFrom,
  switchMap,
} from "rxjs";
import qs from "query-string";
import { HttpService } from "@services/http.service";
import { OrganizationService } from "@services/organization.service";
import { PERMISSIONS_ACTION_SUFFIX_KEYS } from "@constant/permissions";
import { UserService } from "@services/user.service";

@Component({
  selector: "app-data-table",
  standalone: true,
  imports: [NgSelectModule, FormsModule, CommonModule, HttpClientModule],
  providers: [OrganizationService],
  templateUrl: "./data-table.component.html",
  styleUrl: "./data-table.component.scss",
})
export class DataTableComponent {
  // Table config
  @Input() config!: IDataTableConfig;
  @Input() apiUrl!: string;
  filterItems: IDatatableStatusFiltersData[] = [];
  statusFilteredItem: any;
  @Output() onAction = new EventEmitter<any>();

  // Calendar dat range
  ranges: any = {
    Today: [],
    Yesterday: [],
    "Last 7 days": [],
    "Last 30 days": [],
    "This month": [],
    "Last month": [],
  };

  /// Table
  items: any[] = [];
  totalItems = 0;
  itemsPerPage = 10; // Example: number of items to display per page
  currentPage = 1;
  showItems: any[] = [];
  showLoader: boolean = false;
  sortColumn: IDataTableSort = {
    column: "",
    type: "desc",
  };
  searchInput: string = "";
  searchResults$!: Subscription;
  dateRange = {
    formDate: "",
    toDate: "",
  };

  private searchTerms = new Subject<string>();
  PAGE_COURSE = "courses";
  examLinkBtnEnabled = false;

  ADD_STOP = "add_stop";
  isAddStopBtnEnabled = false;

  UPLOAD_IMAGES='upload_images'
  isUploadImagesBtnEnabled=false;


  @Output() noData = new EventEmitter<boolean>();
  // permission:
  public PERMISSIONS_ACTION_SUFFIX_KEYS = PERMISSIONS_ACTION_SUFFIX_KEYS;
  activeAddAction = false;
  activeViewAction = false;
  activeEditAction = false;
  activeUpdateAction = false;
  activeDeleteAction = false;
  activeListAction = false;

  constructor(
    private http: HttpService,
    private organizationService: OrganizationService,
    private  userService: UserService
  ) {}

  ngOnInit(): void {
    this.tableInit();

    this.searchResults$ = this.searchTerms
      .pipe(
        debounceTime(300), // Debounce for 300ms
        distinctUntilChanged() // Ignore if the search term hasn't changed
      )
      .subscribe((term: string) => this.onSearch(term));
  }

  // Load data to table
  async tableInit() {
    if (this.config) {
      if (this.config.isServerSideRendering) {
        if (this.config.apiUrl) {
          this.loadData();
        }
      } else {
        if (this.config.data) {
          this.items = this.config.data;
          this.totalItems = this.items.length;
          this.showItems = this.items;
          this.slicedData();
        }
      }

      if (this.config.filters?.statusFilter) {
        if (this.config.filters?.statusFilter.data) {
          this.filterItems = this.config.filters?.statusFilter.data;
        }
      }
      if (this.config.title == this.PAGE_COURSE) this.examLinkBtnEnabled = true;
      if (this.config.title == this.ADD_STOP) this.isAddStopBtnEnabled = true;
      if(this.config.permissionKey){
       this.activeAddAction = this.userService.checkUserPermission(this.config.permissionKey, PERMISSIONS_ACTION_SUFFIX_KEYS.ADD)
       this.activeViewAction = this.userService.checkUserPermission(this.config.permissionKey, PERMISSIONS_ACTION_SUFFIX_KEYS.VIEW)
       this.activeEditAction = this.userService.checkUserPermission(this.config.permissionKey, PERMISSIONS_ACTION_SUFFIX_KEYS.EDIT)
       this.activeUpdateAction = this.userService.checkUserPermission(this.config.permissionKey, PERMISSIONS_ACTION_SUFFIX_KEYS.UPDATE)
       this.activeDeleteAction = this.userService.checkUserPermission(this.config.permissionKey, PERMISSIONS_ACTION_SUFFIX_KEYS.DELETE)
       this.activeListAction = this.userService.checkUserPermission(this.config.permissionKey, PERMISSIONS_ACTION_SUFFIX_KEYS.LIST)
      }
      if (this.config.title == this.UPLOAD_IMAGES) this.isUploadImagesBtnEnabled = true;
    }
  }

  async fetchTableData(
    apiUrl: string
  ): Promise<{ data: any[]; count: number }> {
    try {
      const response: any = await lastValueFrom(this.http.get(apiUrl));
      if (this.config.dataProperty) {
        const data = response[this.config.dataProperty];
        const count = this.config.dataCountProperty
          ? response[this.config.dataCountProperty]
          : data.length;
        return { data, count };
      }
      return response;
    } catch (error) {
      return { data: [], count: 0 };
    }
  }

  async loadData(queryParams: any = {}) {
    let query: any = {
      limit: this.itemsPerPage,
      skip: (this.currentPage - 1) * this.itemsPerPage,
      order: this.sortColumn.column,
      sortType: this.sortColumn.type,
      q: this.searchInput,
      formDate: this.dateRange.formDate,
      toDate: this.dateRange.toDate,
      status: this.statusFilteredItem,
      ...queryParams,
    };
    // const orgId = 1;
    // if (orgId) query.orgId = orgId;
    const uri = qs.stringifyUrl(
      {
        url: queryParams.apiUrl || (this.config.apiUrl || '' ),
        query,
      },
      {
        skipEmptyString: true,
        skipNull: true,
      }
    );
    this.showLoader = true;
    const { data, count } = await this.fetchTableData(uri);
    this.showLoader = false;
    this.items = [...data];

    this.totalItems = count;
    this.showItems = this.items;
    this.showItems = this.showItems.map((elm) => ({ ...elm, checked: false }));

    this.noData.emit(this.totalItems === 0);
  }

  // Status filter
  onStausFilterChange(filters: IDatatableStatusFiltersData[]) {
    this.statusFilteredItem = filters
      .map((filter: IDatatableStatusFiltersData) => filter.key)
      .join(",");
    this.loadData();
  }

  // Search logic
  onSearchChanged(term: string) {
    this.searchTerms.next(term);
  }
  onSearch(term: string) {
    this.searchInput = term;
    if (this.config.isServerSideRendering) {
      this.loadData();
    } else {
      this.slicedData();
    }
  }

  // Sorting logic
  onColumnSort(column: string) {
    this.sortColumn.type =
      this.sortColumn.column === column && this.sortColumn.type === "asc"
        ? "desc"
        : "asc";
    this.sortColumn.column = column;
    this.loadData();
  }

  // Date Range filter select
  datesUpdatedRange(filteredDate: any) {
    this.dateRange.formDate = `${filteredDate.startDate.date()}-${filteredDate.startDate.month()}-${filteredDate.startDate.year()}`;
    this.dateRange.toDate = `${filteredDate.endDate.date()}-${filteredDate.endDate.month()}-${filteredDate.endDate.year()}`;
    this.loadData();
  }

  // Pagination logic
  get totalPages(): number {
    return Math.ceil(this.totalItems / this.itemsPerPage);
  }
  get pagesToShow(): number[] {
    const totalPagesToShow = 5; // Change this number according to your requirement
    const pages: number[] = [];
    if (this.showItems.length < this.itemsPerPage) return [1];
    if (this.currentPage <= totalPagesToShow) {
      // Show first five page numbers
      for (let i = 1; i <= Math.min(totalPagesToShow, this.totalPages); i++) {
        pages.push(i);
      }
      if (this.totalPages > totalPagesToShow) {
        pages.push(-1); // Representing right ellipsis
        pages.push(this.totalPages);
      }
    } else if (this.currentPage >= this.totalPages - totalPagesToShow + 1) {
      // Show last five page numbers
      pages.push(1);
      pages.push(-1); // Representing left ellipsis
      for (
        let i = this.totalPages - totalPagesToShow + 1;
        i <= this.totalPages;
        i++
      ) {
        pages.push(i);
      }
    } else {
      // Show ... on both sides of the current page
      pages.push(1);
      pages.push(-1); // Representing left ellipsis
      for (let i = this.currentPage - 1; i <= this.currentPage + 1; i++) {
        pages.push(i);
      }
      pages.push(-1); // Representing right ellipsis
      pages.push(this.totalPages);
    }

    // Adjust the pagination if a page number is clicked
    if (this.currentPage > 1 && this.currentPage < this.totalPages) {
      const previousPage = this.currentPage - 1;
      const nextPage = this.currentPage + 1;

      if (pages.indexOf(previousPage) === -1) {
        pages.splice(1, 0, previousPage);
      }

      if (pages.indexOf(nextPage) === -1) {
        pages.splice(pages.length - 1, 0, nextPage);
      }
    } else if (this.currentPage === 1) {
      // Show next page if current page is the first page
      const nextPage = this.currentPage + 1;
      if (pages.indexOf(nextPage) === -1) {
        pages.splice(pages.length - 1, 0, nextPage);
      }
    } else if (this.currentPage === this.totalPages) {
      // Show previous page if current page is the last page
      const previousPage = this.currentPage - 1;
      if (pages.indexOf(previousPage) === -1) {
        pages.splice(1, 0, previousPage);
      }
    }
    return pages;
  }

  onPageChangeToOneStep(move: "prev" | "next") {
    if (move === "next" && this.currentPage < this.totalPages)
      this.currentPage++;
    if (move === "prev" && this.currentPage > 1) this.currentPage--;
    if (this.config.isServerSideRendering) {
      this.loadData();
    } else {
      this.slicedData();
    }
  }

  onPageChangeToFullStep(move: "first" | "last") {
    if (move === "first") this.currentPage = 1;
    if (move === "last") this.currentPage = this.totalPages;
    if (this.config.isServerSideRendering) {
      this.loadData();
    } else {
      this.slicedData();
    }
  }

  onPageChange(pageNumber: number): void {
    this.currentPage = pageNumber;
    if (this.config.isServerSideRendering) {
      this.loadData();
    } else {
      this.slicedData();
    }
  }

  // Local data
  slicedData() {
    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    const lastIndex = startIndex + this.itemsPerPage;

    let filterData = this.items;
    // search filter
    filterData = filterData.filter((data) =>
      JSON.stringify(data).toLowerCase().includes(this.searchInput)
    );

    this.totalItems = filterData.length;
    this.showItems = filterData.slice(startIndex, lastIndex);
  }

  // checkBox Logic
  checkedDataRows: any[] = [];
  @Output() checkedDataRowList: EventEmitter<any[]> = new EventEmitter<any[]>();
  onChangeCheckBoxValue(event: boolean, data: any) {
    const updatedData = { ...data, checked: event };
    this.checkedDataRows = this.checkedDataRows.filter(
      ({ id }) => id !== updatedData.id
    );
    if (event) this.checkedDataRows.push(updatedData);

    this.checkedDataRowList.emit(this.checkedDataRows);
  }

  onChangeCheckAll(event: Event): void {
    const isChecked = (event.target as HTMLInputElement).checked;
    this.showItems = this.showItems.map((elm) => ({
      ...elm,
      checked: isChecked,
    }));
    this.checkedDataRows = isChecked ? [...this.showItems] : [];
    this.checkedDataRowList.emit(this.checkedDataRows);
  }

  onToggleChange(item: any) {
    // Toggle the status
    item.status = item.status === "Active" ? "Inactive" : "Active";
  }

  // Action click
  onActionClick(data: any, type: string) {
    this.onAction.emit({ data, type });
  }
}
