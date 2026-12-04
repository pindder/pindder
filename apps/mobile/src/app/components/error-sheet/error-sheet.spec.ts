import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ErrorSheet } from './error-sheet';

describe('ErrorSheet', () => {
  let component: ErrorSheet;
  let fixture: ComponentFixture<ErrorSheet>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ErrorSheet],
    }).compileComponents();

    fixture = TestBed.createComponent(ErrorSheet);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
