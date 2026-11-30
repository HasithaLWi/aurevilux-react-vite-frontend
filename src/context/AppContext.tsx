import React, { createContext, useContext, useState, useCallback, useMemo } from "react";
import { type Product } from "../data/data";
import { useLocalStorage } from "../hooks";

export interface CartItem {
  product: Product;
  quantity: number;
  selectedColor: string;
  selectedSize: string;
}

interface AppContextType {
  cart: CartItem[];
  wishlist: Product[];
  searchQuery: string;
  isCartOpen: boolean;
  isSearchOpen: boolean;
  setSearchQuery: (query: string) => void;
  setIsCartOpen: (open: boolean) => void;
  setIsSearchOpen: (open: boolean) => void;
  addToCart: (product: Product, quantity: number, color: string, size: string) => void;
  removeFromCart: (productId: string, color: string, size: string) => void;
  updateCartQuantity: (productId: string, color: string, size: string, quantity: number) => void;
  toggleWishlist: (product: Product) => void;
  isInWishlist: (productId: string) => boolean;
  clearCart: () => void;
  cartTotal: number;
  cartCount: number;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppContextProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cart, setCart] = useLocalStorage<CartItem[]>("aurevilux_cart", []);
  const [wishlist, setWishlist] = useLocalStorage<Product[]>("aurevilux_wishlist", []);
  const [searchQuery, setSearchQuery] = useState("");
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const addToCart = useCallback(
    (product: Product, quantity: number, color: string, size: string) => {
      // Stock guard — prevent adding out-of-stock items
      const stockCount = (product as any).stockCount ?? 999;
      const inStock = (product as any).inStock !== false;
      if (!inStock || stockCount <= 0) {
        return; // Out of stock — caller should show alert
      }

      // Variant size stock guard
      const sizeStockEntry = (product as any)?.sizeStock?.find((s: any) => s.size === size);
      const maxStock = sizeStockEntry ? sizeStockEntry.quantity : stockCount;
      if (maxStock <= 0) {
        return; // Size is sold out
      }

      const prodId = product.id || (product as any)._id;

      setCart((prevCart) => {
        const existingItemIndex = prevCart.findIndex(
          (item) =>
            (item.product.id || (item.product as any)._id) === prodId &&
            item.selectedColor === color &&
            item.selectedSize === size
        );

        if (existingItemIndex > -1) {
          const newCart = [...prevCart];
          const newQty = newCart[existingItemIndex].quantity + quantity;
          // Cap at available size stock
          newCart[existingItemIndex].quantity = Math.min(newQty, maxStock);
          return newCart;
        }

        return [...prevCart, { product, quantity: Math.min(quantity, maxStock), selectedColor: color, selectedSize: size }];
      });
    },
    [setCart]
  );

  const removeFromCart = useCallback(
    (productId: string, color: string, size: string) => {
      setCart((prevCart) =>
        prevCart.filter(
          (item) =>
            !(
              (item.product.id || (item.product as any)._id) === productId &&
              item.selectedColor === color &&
              item.selectedSize === size
            )
        )
      );
    },
    [setCart]
  );

  const updateCartQuantity = useCallback(
    (productId: string, color: string, size: string, quantity: number) => {
      if (quantity <= 0) {
        removeFromCart(productId, color, size);
        return;
      }

      setCart((prevCart) =>
        prevCart.map((item) => {
          if (
            (item.product.id || (item.product as any)._id) === productId &&
            item.selectedColor === color &&
            item.selectedSize === size
          ) {
            const sizeStockEntry = (item.product as any)?.sizeStock?.find((s: any) => s.size === size);
            const maxStock = sizeStockEntry ? sizeStockEntry.quantity : ((item.product as any).stockCount ?? 999);
            return { ...item, quantity: Math.min(quantity, maxStock) };
          }
          return item;
        })
      );
    },
    [removeFromCart, setCart]
  );

  const toggleWishlist = useCallback(
    (product: Product) => {
      const prodId = product.id || (product as any)._id;
      setWishlist((prevWishlist) => {
        const exists = prevWishlist.some((item) => (item.id || (item as any)._id) === prodId);
        if (exists) {
          return prevWishlist.filter((item) => (item.id || (item as any)._id) !== prodId);
        } else {
          return [...prevWishlist, product];
        }
      });
    },
    [setWishlist]
  );

  const isInWishlist = useCallback(
    (productId: string) => {
      return (wishlist || []).some((item) => (item.id || (item as any)._id) === productId);
    },
    [wishlist]
  );

  const clearCart = useCallback(() => {
    setCart([]);
  }, [setCart]);

  const cartTotal = useMemo(
    () => (cart || []).reduce((total, item) => total + item.product.price * item.quantity, 0),
    [cart]
  );

  const cartCount = useMemo(
    () => (cart || []).reduce((count, item) => count + item.quantity, 0),
    [cart]
  );

  const contextValue = useMemo(
    () => ({
      cart: cart || [],
      wishlist: wishlist || [],
      searchQuery,
      isCartOpen,
      isSearchOpen,
      setSearchQuery,
      setIsCartOpen,
      setIsSearchOpen,
      addToCart,
      removeFromCart,
      updateCartQuantity,
      toggleWishlist,
      isInWishlist,
      clearCart,
      cartTotal,
      cartCount,
    }),
    [
      cart,
      wishlist,
      searchQuery,
      isCartOpen,
      isSearchOpen,
      addToCart,
      removeFromCart,
      updateCartQuantity,
      toggleWishlist,
      isInWishlist,
      clearCart,
      cartTotal,
      cartCount,
    ]
  );

  return (
    <AppContext.Provider value={contextValue}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error("useApp must be used within an AppContextProvider");
  }
  return context;
};
