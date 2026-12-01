import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { filter, map, Observable, Subject } from 'rxjs';
import { Tailor } from '../tailors/schemas/tailor.schema';
import { Model } from 'mongoose';

@Injectable()
export class StreamerService {
    private logger = new Logger(StreamerService.name);

    private balanceUpdate$ = new Subject<{ userId: string; newBalance: number }>();
    private balanceUpdateStream: any;
    private subscriptionUpdate$ = new Subject<{ userId: string; newSubscription: any }>();
    private subscriptionUpdateStream: any;
    private notificationUpdate$ = new Subject<{ userId: string; newNotification: any }>();
    private notificationUpdateStream: any;
    private brandUpdate$ = new Subject<{ userId: string; newBrandUpdate: any }>();
    private brandUpdateStream: any;
    private tailorUpdate$ = new Subject<{ userId: string; newTailorUpdate: any }>();
    private tailorUpdateStream: any;
    private customerUpdate$ = new Subject<{ userId: string; newCustomerUpdate: any }>();
    private customerUpdateStream: any;

    constructor(
        @InjectModel(Tailor.name) private readonly tailorModel: Model<Tailor>
    ) {}

    /** 
     * Similar streaming methods for 
     * notifications, 
     * brand updates, 
     * tailor updates, 
     * and customer updates 
     * can be implemented here, 
     * following the same pattern as streamUserBalance.
     */
    
    // 1. Start watching the database as soon as NestJS boots up
    onModuleInit() {
        // -----WATCHER 1: Tailor Collection-----------
        // fullDocument: 'updateLookup' ensures we get the latest document state after an update
        this.balanceUpdateStream = this.tailorModel.watch([], { fullDocument: 'updateLookup' });
        this.balanceUpdateStream.on('change', (change: any) => {
            // Check if the change is an update operation on a user document
            if (change.operationType === 'update') {
                const updatedFields = change.updateDescription?.updatedFields;
                
                // Verify if the balance field was specifically modified
                if (updatedFields && 'currentBalance' in updatedFields) {
                    const userId = change.documentKey._id.toString();
                    const newBalance = change.fullDocument.currentBalance;

                    // Push the update into our internal RxJS stream
                    this.balanceUpdate$.next({ userId, newBalance });
                }
            }
        });

        this.balanceUpdateStream.on('error', (error: any) => {
            this.logger.error('Balance_Update: MongoDB Change Stream error', error);
        });

        // Additional watchers for subscription, notifications, brand updates, tailor updates, and customer updates can be set up here in a similar manner.
        this.subscriptionUpdateStream = this.tailorModel.watch([], { fullDocument: 'updateLookup' });
        this.subscriptionUpdateStream.on('change', (change: any) => {
            if (change.operationType === 'update') {
                const updatedFields = change.updateDescription?.updatedFields;
                if (updatedFields && 'subscription' in updatedFields) {
                    const userId = change.documentKey._id.toString();
                    const newSubscription = change.fullDocument.subscription;
                    this.subscriptionUpdate$.next({ userId, newSubscription });
                }
            }
        });

        this.subscriptionUpdateStream.on('error', (error: any) => {
            this.logger.error('Subscription_Update: MongoDB Change Stream error', error);
        });

        this.notificationUpdateStream = this.tailorModel.watch([], { fullDocument: 'updateLookup' });
        this.notificationUpdateStream.on('change', (change: any) => {
            if (change.operationType === 'update') {
                const updatedFields = change.updateDescription?.updatedFields;
                if (updatedFields && 'notifications' in updatedFields) {
                    const userId = change.documentKey._id.toString();
                    const newNotification = change.fullDocument.notifications;
                    this.notificationUpdate$.next({ userId, newNotification });
                }
            }
        });

        this.notificationUpdateStream.on('error', (error: any) => {
            this.logger.error('Notification_Update: MongoDB Change Stream error', error);
        });

        this.brandUpdate$ = new Subject<{ userId: string; newBrandUpdate: any }>();
        this.brandUpdateStream = this.tailorModel.watch([], { fullDocument: 'updateLookup' });
        this.brandUpdateStream.on('change', (change: any) => {
            if (change.operationType === 'update') {
                const updatedFields = change.updateDescription?.updatedFields;
                if (updatedFields && 'brandUpdates' in updatedFields) {
                    const userId = change.documentKey._id.toString();
                    const newBrandUpdate = change.fullDocument.brandUpdates;
                    this.brandUpdate$.next({ userId, newBrandUpdate });
                }
            }
        });

        this.brandUpdateStream.on('error', (error: any) => {
            this.logger.error('Brand_Update: MongoDB Change Stream error', error);
        });

        this.tailorUpdate$ = new Subject<{ userId: string; newTailorUpdate: any }>();
        this.tailorUpdateStream = this.tailorModel.watch([], { fullDocument: 'updateLookup' });
        this.tailorUpdateStream.on('change', (change: any) => {
            if (change.operationType === 'update') {
                const updatedFields = change.updateDescription?.updatedFields;
                if (updatedFields && 'tailorUpdates' in updatedFields) {
                    const userId = change.documentKey._id.toString();
                    const newTailorUpdate = change.fullDocument.tailorUpdates;
                    this.tailorUpdate$.next({ userId, newTailorUpdate });
                }
            }
        });

        this.tailorUpdateStream.on('error', (error: any) => {
            this.logger.error('Tailor_Update: MongoDB Change Stream error', error);
        });

        this.customerUpdate$ = new Subject<{ userId: string; newCustomerUpdate: any }>();
        this.customerUpdateStream = this.tailorModel.watch([], { fullDocument: 'updateLookup' });
        this.customerUpdateStream.on('change', (change: any) => {
            if (change.operationType === 'update') {
                const updatedFields = change.updateDescription?.updatedFields;
                if (updatedFields && 'customerUpdates' in updatedFields) {
                    const userId = change.documentKey._id.toString();
                    const newCustomerUpdate = change.fullDocument.customerUpdates;
                    this.customerUpdate$.next({ userId, newCustomerUpdate });
                }
            }
        });

        this.customerUpdateStream.on('error', (error: any) => {
            this.logger.error('Customer_Update: MongoDB Change Stream error', error);
        });
        // Similar watchers for tailor updates and customer updates can be implemented here.
    }

    // 2. Clean up the connection gracefully when the app shuts down
    async onModuleDestroy() {
        if (this.balanceUpdateStream) {
        await this.balanceUpdateStream.close();
        }
    }

    streamUserBalance(userId: string): Observable<MessageEvent> {
        return this.balanceUpdate$.asObservable().pipe(
            filter((event) => event.userId === userId),
            map((event) => ({
                data: { newBalance: event.newBalance }
            } as MessageEvent))
        );
    }

    streamSubscription(userId: string): Observable<MessageEvent> {
        return this.subscriptionUpdate$.asObservable().pipe(
            filter((event) => event.userId === userId),
            map((event) => ({
                data: { newSubscription: event.newSubscription }
            } as MessageEvent))
        );
    }

    streamNotifications(userId: string): Observable<MessageEvent> {
        return this.notificationUpdate$.asObservable().pipe(
            filter((event) => event.userId === userId),
            map((event) => ({
                data: { newNotification: event.newNotification }
            } as MessageEvent))
        );
    }

    streamBrandUpdates(userId: string): Observable<MessageEvent> {
        return this.brandUpdate$.asObservable().pipe(
            filter((event) => event.userId === userId),
            map((event) => ({
                data: { newBrandUpdate: event.newBrandUpdate }
            } as MessageEvent))
        );
    }

    streamTailorUpdates(userId: string): Observable<MessageEvent> {
        return this.tailorUpdate$.asObservable().pipe(
            filter((event) => event.userId === userId),
            map((event) => ({
                data: { newTailorUpdate: event.newTailorUpdate }
            } as MessageEvent))
        );
    }

    streamCustomerUpdates(userId: string): Observable<MessageEvent> {
        return this.customerUpdate$.asObservable().pipe(
            filter((event) => event.userId === userId),
            map((event) => ({
                data: { newCustomerUpdate: event.newCustomerUpdate }
            } as MessageEvent))
        );
    }
}
