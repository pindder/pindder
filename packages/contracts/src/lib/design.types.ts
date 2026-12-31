export interface IDesign {
    _id?: string;
    name: string;
    brand?: string;
    tailor?: any;
    client?: any;
    category?: string;
    owner?: string;
    amount: number | null;
    percentageDiscount: IDiscount[];
    appliedDiscount: IDiscount | null;
    offer: IOffer[];
    description: string | null;
    type: string;
    estimatedProductionDays?: number | null; 
    estimatedDeliveryDays?: number | null; 
    specifications: ISpecification[];
    selections: ISpecification[];
    selectedColors: IColors[];
    unit?: number;
    note?: string;
    colors: IColors[];
    images: string[];
    catalogDisplay: boolean;
    dueDate?: string;
    quantity?: number;
}

export class ISpecification {
    size!: string;
    description?: string;
    colors: IColors[] = [];
    selectedColors: IColors[] = [];
    amount!: number;
    quantity!: number;
    inStock?: number;
}

export interface IColors {
    _id: string;
    name: string;
    code: string;
    hex: string;
    slugName?: string;
    rgb?: string;
}

export interface IQuote {
    _id?: string;
    amount: string;
    tailor: string;
    client: string;
    initiator: string;
    design: string;
    satisfiedParties: number;
    order?: string;
    estimatedProductionDays?: number; 
    estimatedDeliveryDays?: number; 
    dueDate?: Date;
    note?: string;
    status?: string;
}

export interface IDiscount {
    percentage: number;
    description?: string;
    triggerCount: number;
    hide: boolean;
}

export interface IOffer {
    amount: number;
    status: IOfferStatus
}

export type IOfferStatus = 'declined' | 'approved' | 'pending';