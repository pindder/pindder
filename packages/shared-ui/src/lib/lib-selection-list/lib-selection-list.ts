import { Component, EventEmitter, inject, Input, OnDestroy, OnInit, Output } from "@angular/core";
import { IonContent, IonIcon, IonItem, IonList, IonSearchbar, IonSpinner, ModalController, IonLabel, IonTitle, IonToolbar, IonButtons, IonButton, IonHeader } from '@ionic/angular';
import { DataTypes, IDesign, IProfile } from "@pindder/contracts";
import { Subject, Subscription } from "rxjs";

@Component({
    selector: 'lib-selection-list',
    imports: [
        IonHeader, IonButton, IonButtons, IonToolbar, IonTitle, IonLabel,
        IonSearchbar, IonContent, IonIcon, IonSpinner, IonList, IonItem
    ],
    templateUrl: './lib-selection-list.html',
    styleUrl: './lib-selection-list.css'
})
export class SelectionList implements OnInit, OnDestroy{
    @Input() client!: IProfile;
    @Input() design!: IDesign;
    @Input() searchType!: string;
    @Input() searchText!: string;
    @Input() searchResults!: any[];

    @Output() searchItems = new EventEmitter()

    private searchSubject = new Subject<string>();
    private searchSubscription!: Subscription;
    private modalCtrl = inject(ModalController);

    isLoading = false;

    dataTypes = DataTypes;

    ngOnInit(): void {
        return;
    }

    onSearchInput(event: any) {
        const value = event.target.value || '';
        this.searchText = value.trim();
        this.searchSubject.next(value.trim());
        this.searchItems.emit(this.searchText);
    }

    selectItem(item: any) {
        // Dismiss and pass item back to parent component
        this.modalCtrl.dismiss(item, 'selected');
    }

    dismiss() {
        this.modalCtrl.dismiss(null, 'cancel');
    }

    ngOnDestroy() {
        if (this.searchSubscription) {
            this.searchSubscription.unsubscribe();
        }
    }
}