import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SuccessSheet } from './success-sheet';

describe('SuccessSheet', () => {
  let component: SuccessSheet;
  let fixture: ComponentFixture<SuccessSheet>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SuccessSheet],
    }).compileComponents();

    fixture = TestBed.createComponent(SuccessSheet);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
