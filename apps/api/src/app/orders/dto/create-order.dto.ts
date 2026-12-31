// import { IOrderStyle } from "@pindder/contracts";
import { CreateQuoteDto } from "./create-quote.dto";

export class CreateOrderDto {
    client!: string;
    tailor!: string;
    styles!: any[];
    styleList?: any;
    deliveryDate!: string[];
    deliveryMethod!: string;
    measurement?: string;
    sizes!: string[];
    quantity!: number;
    status?: string;
    totalAmount!: number;
    totalItems!: number;
    note?: string;
    address?: string;
    quote?: CreateQuoteDto
}
