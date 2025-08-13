import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DtColumnComponent } from './dt-column.component';

describe('DtColumnComponent', () => {
  let component: DtColumnComponent;
  let fixture: ComponentFixture<DtColumnComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DtColumnComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DtColumnComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
