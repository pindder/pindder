export class CreateQuoteDto {
    tailor!: string;
    client!: string;
    design!: string;
    order!: string;
    amount!: number;
    satisfiedParties!: number;
    initiator!: string;
    note?: string;
    status?: string;
    estimatedProductionDays?: string;
    estimatedDeliveryDays?: string;
    dueDate?: string;
}