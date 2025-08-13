import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NewInterviewScheduleComponent } from './new-interview-schedule.component';

describe('NewInterviewScheduleComponent', () => {
  let component: NewInterviewScheduleComponent;
  let fixture: ComponentFixture<NewInterviewScheduleComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NewInterviewScheduleComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NewInterviewScheduleComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
