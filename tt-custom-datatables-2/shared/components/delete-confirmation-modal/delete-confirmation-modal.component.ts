import { Component, EventEmitter, Output, ViewChild } from '@angular/core';
import { IActionButton } from '../../interfaces/data-table.interface';
import { CActionButton } from '../../contants/data-table.constant';
import { NgbModal, NgbModalOptions, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';

@Component({
  selector: 'app-delete-confirmation-modal',
  standalone: true,
  imports: [],
  templateUrl: './delete-confirmation-modal.component.html',
  styleUrl: './delete-confirmation-modal.component.scss'
})
export class DeleteConfirmationModalComponent {
  selectedRow: any = {};
  selectedCustomObject: any = {};
  constActionButton: IActionButton = CActionButton;

  @ViewChild('deleteConfirmationModal') private deleteConfirmationModal!: NgbModal;
  @Output() deleteEmitter = new EventEmitter();
  private modalRef!: NgbModalRef;

  constructor(
    private ngbModal: NgbModal,
    // private sweetAlertService: SweetAlertService
  ) { }

  ngOnInit(): void {

  }

  openConfirmationModal(inputObject: any, customObject: any) {
    if (inputObject?.type === this.constActionButton.delete.type) {
      this.selectedRow = { ...inputObject?.data };
      this.selectedCustomObject = { ...customObject };

      const modalOptions: NgbModalOptions = {
        size: 'md',
        centered: true,
        backdrop: 'static',
        keyboard: false,
      };

      this.modalRef = this.ngbModal.open(this.deleteConfirmationModal, modalOptions);
      this.modalRef.result.then((result: any) => { if (result === 'yes') { } });
    } else {
      // this.sweetAlertService.showWarning('This modal is only used for delete confirmation!...');
    }
  }

  closeModal() {
    this.selectedRow = {};
    this.selectedCustomObject = {};
    if (this.modalRef) {
      this.modalRef.close('Close click');
    }
  }

  deleteRow() {
    this.deleteEmitter.emit(this.selectedRow);
  }

  afterDeleteCloseModal() {
    if (this.modalRef) {
      this.modalRef.close('Deleted');
    }
  }
}
