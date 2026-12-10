import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UploadStyle } from './upload-style';

describe('UploadStyle', () => {
  let component: UploadStyle;
  let fixture: ComponentFixture<UploadStyle>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UploadStyle],
    }).compileComponents();

    fixture = TestBed.createComponent(UploadStyle);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
