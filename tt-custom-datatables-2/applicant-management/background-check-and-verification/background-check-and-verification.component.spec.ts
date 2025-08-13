import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BackgroundCheckAndVerificationComponent } from './background-check-and-verification.component';

describe('BackgroundCheckAndVerificationComponent', () => {
  let component: BackgroundCheckAndVerificationComponent;
  let fixture: ComponentFixture<BackgroundCheckAndVerificationComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BackgroundCheckAndVerificationComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BackgroundCheckAndVerificationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
