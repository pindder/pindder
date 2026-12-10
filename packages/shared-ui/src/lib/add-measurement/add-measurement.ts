import { ChangeDetectorRef, Component, EventEmitter, inject, Input, OnInit, Output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormArray, Validators, ReactiveFormsModule } from '@angular/forms';
import { IonItem, IonInput, IonButton, IonIcon, 
  ToastController, 
  IonList,
  ViewWillEnter
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { trashOutline, addOutline } from 'ionicons/icons';
import { IMeasurement } from '@pindder/contracts';
import { closeOutline } from 'ionicons/icons';
import { AppButton } from '../app-button/app-button';

addIcons({
  'trash-outline': trashOutline,
  'add-outline': addOutline,
  'close-outline': closeOutline
});

@Component({
  selector: 'lib-add-measurement',
  imports: [
    IonList,
    CommonModule, ReactiveFormsModule,
    IonItem, IonInput,
    IonButton, IonIcon,
    AppButton,
  ],
  templateUrl: './add-measurement.html',
  styleUrl: './add-measurement.css',
})
export class AddMeasurement implements OnInit, ViewWillEnter{
  @Output() saveMeasurement = new EventEmitter<any>();

  @Input() parent!: string; 
  @Input() client_id!: string;
  @Input() client_gender!: string;
  @Input() measurement_list!: IMeasurement[]; 

  private fb = inject(FormBuilder);
  
  private cdr = inject(ChangeDetectorRef);
  private toastCtrl = inject(ToastController)

  measurementList: IMeasurement[] = [];
  measurement!: IMeasurement;
  editingMeasurement = false;

  form!: FormGroup;
  isLoading = signal<boolean>(true);
  name = signal<string>('');
  description = signal<string>('');

  constructor() {
    addIcons({ trashOutline, addOutline });
  }

  ionViewWillEnter(): void {
    if(this.measurement_list.length > 0) this.measurementList = this.measurement_list;
    
  }

  ngOnInit() {
    if(this.measurement_list.length > 0) {
        this.measurementList = this.measurement_list;
        this.editMeasurement(this.measurementList[0]);
        // console.log(this.measurementList);
    } else{
        this.initForm();
    }
  }

  initForm() {
    this.form = this.fb.group({
      name: [this.name(), [Validators.required]],
      description: [this.description()],
      owner: [this.client_id ?? null],
      measurements: this.fb.array([])
    });
  }

  editMeasurement(measure: IMeasurement) {
    this.editingMeasurement = true;
    this.measurement = measure;

    // console.log(measure);
    this.name.set(measure.name);
    if(measure.description) this.description.set(measure.description);
    
    this.initForm();

    // Server returns measurements as a map/object: { Chest: "42 in", Waist: "32 in" }
    const dataMap = measure.measurements || {};
    const entries = Object.entries(dataMap);

    if (entries.length > 0) {
      // Pre-populate FormArray with server values
      entries.forEach(([key, value]) => {
        this.addMeasurement(key, String(value));
      });
    }

    this.cdr.markForCheck();
  }

  get measurements(): FormArray {
    return this.form.get('measurements') as FormArray;
  }

  async presentToast(
    msg: string,
    color: 'danger' | 'light' | 'dark' | 'success' | 'primary' | 'secondary', 
    position: 'top' | 'middle' | 'bottom'
  ) {
    const toast = await this.toastCtrl.create({
      message: msg,
      duration: 5000,
      position: position,
      color: color,
      animated: true,
    });

    await toast.present();
  }

  createMeasurementGroup(key = '', value = ''): FormGroup {
    return this.fb.group({
      key: [key, Validators.required],
      value: [value, Validators.required]
    });
  }

  addMeasurement(key = '', value = '') {
    this.measurements.push(this.createMeasurementGroup(key, value));
    // console.log(this.measurements);
  }

//   createMeasurement(formattedPayload: any) {
//     this.clientService.createMeasurement(formattedPayload).subscribe({
//         next: (res: IResponse<any>) => {
//           this.measurementList.push(res.data);
//           this.presentToast(res.msg, 'primary', 'top');
//           this.dismissModal();
//           this.cdr.markForCheck();
//         },
//         error: (error: HttpErrorResponse) => {
//           console.log(error);
//           this.presentToast(error.error.msg, 'danger', 'top');
//         }
//       });
//   }

//   updateMeasurement(formattedPayload: any) {
//     this.clientService.updateClientMeasurement(this.measurement._id!, formattedPayload).subscribe({
//       next: (res: IResponse<any>) => {
//         const measurementIndex = this.measurementList.indexOf(this.measurement);
//         this.measurementList[measurementIndex] = res.data;

//         this.presentToast(res.msg, 'primary', 'top');
//         this.dismissModal();
//       },
//       error: (error: HttpErrorResponse) => {
//         this.presentToast(error.message, 'danger', 'top');
//       }
//     });
//   }

  removeMeasurement(index: number) {
    this.measurements.removeAt(index);
  }

  submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const formValue = this.form.value;

    // Get the complete form object values
    const name = this.form.get('name')?.value;
    const description = this.form.get('description')?.value;

    // Convert array format [{key: 'Chest', value: '40'}] into a Map object { Chest: '40' }
    const formattedPayload = {
      name: name,
      description: description,
      owner: formValue.client ?? this.client_id,
      measurements: formValue.measurements.reduce((acc: Record<string, string>, item: { key: string; value: string }) => {
        if (item.key) acc[item.key] = item.value;
        return acc;
      }, {})
    };

    // console.log('Sending Payload:', formattedPayload);

    if(this.editingMeasurement) {
        //this.updateMeasurement(formattedPayload);
        this.saveMeasurement.emit(formattedPayload)
    } else { 
        this.saveMeasurement.emit(formattedPayload)
        //this.createMeasurement(formattedPayload);
    }
  }
}
