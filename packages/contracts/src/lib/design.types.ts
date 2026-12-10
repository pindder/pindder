export interface IDesign {
    _id?: string;
    name: string;
    brand?: string;
    tailor?: string;
    client?: string;
    category: string;
    amount: number | null;
    description: string | null;
    type: string;
    estimatedProductionDays?: number | null; 
    estimatedDeliveryDays?: number | null; 
    specifications: ISpecification[];
    selections?: ISpecification[];
    unit?: number;
    note?: string;
    colors: any;
    images: any[];
    catalogDisplay: boolean;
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