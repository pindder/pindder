import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CartItemSelection } from './cart-item-selection';

describe('CartItemSelection', () => {
  let component: CartItemSelection;
  let fixture: ComponentFixture<CartItemSelection>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CartItemSelection],
    }).compileComponents();

    fixture = TestBed.createComponent(CartItemSelection);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
