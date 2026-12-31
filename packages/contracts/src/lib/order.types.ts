import { ITailor } from "./admin.interfaces";
import { IProfile } from "./auth.types";
import { IClient, IMeasurement } from "./client.types";
import { IColors, IDesign, IQuote, ISpecification } from "./design.types";
import { PaymentStatus } from "./enum.types";

export enum OrderStatus {
  PENDING = 'PENDING',
  ONGOING = 'ONGOING',
  COMPLETED = 'COMPLETED',
  OVERDUE = 'OVERDUE',
  CANCELLED = 'CANCELLED',
}

export interface IOrder {
  _id?: string;
  client: string | null;
  clientModel?: string;
  tailor?: string;
  orderId?: string;
  styles: IDesign[];
  dueDate: string | Date;
  measurements?: IMeasurement[];
  address?: string;
  deliveryMethod?: string;
  paymentMethod: string;
  paid?: boolean;
  status: OrderStatus;
  note?: string;
  totalAmount: number;
  totalItems: number;
  tailorRecord?: IProfile;
  clientRecord?: IProfile;
  createdAt?: string | Date;
  updatedAt?: string | Date;
  quote?: IQuote;
  quotes?: IQuote[];
}

export interface ITransaction {
  _id?: string;
  currency?: string;
  orderId?: string;
  plan_id?: number;
  amount?: number;
  callbackUrl: string; 
  tailor?: ITailor;
  client?: IClient;
  responsePayload?: any;
  startDate?: string;
  status?: PaymentStatus;
  createdAt?: string;
  authorization?: string;
}

export interface IOrderStyle {
  _id?: string;
  name: string;
  description: string | null;
  images: any[];
  type: string;
  dueDate?: string;
  amount: number | null;
  specifications: ISpecification[];
  selections: ISpecification[];
  colors: IColors[];
  selectedColors: IColors[];
  quantity: number;
  note?: string;
  totalAmount: number;
  totalItems: number;
  catalogDisplay: boolean;
}

export type IOrderType = 'Bespoke' | 'Ready to Wear' | 'Mixed';
export type OrderStatuses = 'Ongoing' | 'Completed' | 'Overdue' | 'Pending' | 'Cancelled';