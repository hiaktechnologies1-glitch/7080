export type MenuCategory =
  | 'Rice & Grains'
  | 'Swallow & Soup'
  | 'Bakery & Pastries'
  | 'Proteins & Sides'
  | 'Drinks & Smoothies'
  | 'Combos';

export interface MenuModifier {
  id: string;
  name: string;
  price: number; // in NGN (₦)
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number; // in NGN (₦)
  category: MenuCategory;
  imageUrl?: string;
  isAvailableToday: boolean;
  stockRemaining: number | null; // null = unlimited for the day
  preparationTimeMins?: number;
  modifiers?: MenuModifier[];
  tags?: string[]; // e.g., ['spicy', 'popular', 'vegetarian']
  createdAt?: string;
  updatedAt?: string;
}

export interface CartItem {
  menuItem: MenuItem;
  quantity: number;
  selectedModifiers: MenuModifier[];
  note?: string;
  lineTotal: number;
}
