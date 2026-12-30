package org.yearup.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.yearup.models.*;
import org.yearup.repository.ShoppingCartRepository;

import java.util.List;
import java.util.NoSuchElementException;

@Service
public class ShoppingCartService {
    private final ShoppingCartRepository shoppingCartRepository;
    private final ProductService productService;

    public ShoppingCartService(ShoppingCartRepository shoppingCartRepository, ProductService productService) {
        this.shoppingCartRepository = shoppingCartRepository;
        this.productService = productService;
    }

    public ShoppingCart getShoppingCartByUserId(int userId) {
        List<CartItem> currentUserCart = this.shoppingCartRepository.findByUserId(userId);
        return this.fillShoppingCart(currentUserCart);
    }

    public ShoppingCart fillShoppingCart(List<CartItem> cartItems) {
        ShoppingCart userCart = new ShoppingCart();

        for (CartItem cartItem : cartItems) {
            int productId = cartItem.getProductId();
            Product product = this.productService.getById(productId);

            ShoppingCartItem shoppingCartItem = new ShoppingCartItem();
            shoppingCartItem.setProduct(product);
            shoppingCartItem.setQuantity(cartItem.getQuantity());

            userCart.add(shoppingCartItem);
        }
        return userCart;
    }

    public ShoppingCart addToCart(int userId, int productId) {
        CartItem cartItem = getCartItem(userId, productId);

        if (this.productService.getById(productId) == null) {
            throw new NoSuchElementException("Product not found: " + productId);
        }

        if (cartItem == null) {
            CartItem newCartItem = new CartItem();
            newCartItem.setProductId(productId);
            newCartItem.setUserId(userId);
            newCartItem.setQuantity(1);

            shoppingCartRepository.save(newCartItem);
        } else {
            cartItem.setQuantity(cartItem.getQuantity() + 1);
            shoppingCartRepository.save(cartItem);
        }

        return this.getShoppingCartByUserId(userId);
    }

    public CartItem getCartItem(int userId, int productId) {
        return this.shoppingCartRepository.findByUserIdAndProductId(userId, productId);
    }

    public ShoppingCart updateCartItem(int userId, int productId, int quantity) {
        CartItem cartItem = this.getCartItem(userId, productId);

        if (cartItem == null) {
            throw new NoSuchElementException("Product not in cart: " + productId);
        }

        if (quantity <= 0) {
            throw new IllegalArgumentException("Quantity cannot be less than one");
        }

        cartItem.setQuantity(quantity);
        this.shoppingCartRepository.save(cartItem);

        return this.getShoppingCartByUserId(userId);
    }

    @Transactional
    public ShoppingCart clearCart(int userId) {
        this.shoppingCartRepository.deleteByUserId(userId);
        return this.getShoppingCartByUserId(userId);
    }
}
