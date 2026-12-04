export type StaffRole = 'staff' | 'manager';

export interface SuccessEnvelope<T> {
  success: true;
  message: string;
  data: T;
}

export interface ApiFieldError {
  field?: string;
  message: string;
}

export interface ErrorEnvelope {
  success: false;
  message: string;
  errors: ApiFieldError[];
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export type PaginatedData<T, K extends string> = {
  pagination: Pagination;
} & Record<K, T[]>;

export interface StaffAccount {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResult {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: string;
  staff: StaffAccount;
}

export interface StaffCreate {
  name: string;
  email: string;
  password: string;
  role?: StaffRole;
}

export interface StaffReplace {
  name: string;
  email: string;
  password?: string;
  role: StaffRole;
}

export interface StaffPatch {
  name?: string;
  email?: string;
  password?: string;
  role?: StaffRole;
}

export interface Category {
  id: string;
  name: string;
  description?: string;
}

export interface CategoryCreate {
  name: string;
  description?: string;
}

export interface CategoryPatch {
  name?: string;
  description?: string;
}

export interface MenuItemTags {
  tags?: string[];
  notes?: string;
}

export interface MenuItem {
  id: string;
  name: string;
  description?: string;
  price: number;
  category: string;
  photoUrl?: string;
  allergens: MenuItemTags;
  dietaryRequirements: MenuItemTags;
  availability: boolean;
}

export interface MenuItemCreate {
  name: string;
  description?: string;
  price: number;
  category: string;
  photoUrl?: string;
  allergens?: MenuItemTags;
  dietaryRequirements?: MenuItemTags;
  availability: boolean;
}

export interface MenuItemPatch {
  name?: string;
  description?: string | null;
  price?: number;
  category?: string;
  photoUrl?: string | null;
  allergens?: MenuItemTags;
  dietaryRequirements?: MenuItemTags;
  availability?: boolean;
}

export interface MenuSnapshot {
  version: string;
  categories: Category[];
  menuItems: MenuItem[];
}

export type TableStatus = 'Available' | 'Occupied' | 'Reserved' | 'Out of service';

export interface Table {
  id: string;
  tableNumber: number;
  section: string;
  capacity: number;
  status: TableStatus;
}

export interface TableCreate {
  tableNumber: number;
  section: string;
  capacity: number;
  status: TableStatus;
}

export interface TablePatch {
  tableNumber?: number;
  section?: string;
  capacity?: number;
  status?: TableStatus;
}

export interface OrderItemInput {
  menuItem: string;
  quantity: number;
  dietaryRequirements?: MenuItemTags;
  specialRequest?: string;
  note?: string;
}

export interface OrderItem extends OrderItemInput {
  unitPrice: number;
  subtotal: number;
}

export type OrderStatus = 'Placed' | 'Preparing' | 'Ready' | 'Completed' | 'Cancelled';

export interface Order {
  id: string;
  table: string;
  createdBy: string;
  status: OrderStatus;
  specialRequest?: string;
  notes?: string;
  completedAt?: string;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateOrder {
  table: string;
  specialRequest?: string;
  notes?: string;
  items: OrderItemInput[];
}

export interface OrderUpdate {
  table?: string;
  specialRequest?: string;
  notes?: string;
  items?: OrderItemInput[];
}

export interface OrderStatusUpdate {
  status: OrderStatus;
}

export interface OrderReport {
  inProgressCount: number;
  completedCount: number;
  matchingOrderCount: number;
  orders: Order[];
}

export interface HealthStatus {
  service: string;
  status: 'ok';
}
