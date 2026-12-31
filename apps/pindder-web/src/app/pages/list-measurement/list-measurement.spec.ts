import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ListMeasurement } from './list-measurement';

describe('ListMeasurement', () => {
  let component: ListMeasurement;
  let fixture: ComponentFixture<ListMeasurement>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListMeasurement],
    }).compileComponents();

    fixture = TestBed.createComponent(ListMeasurement);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
