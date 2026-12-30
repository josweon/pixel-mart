package org.yearup.controllers;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.yearup.models.ShoppingCart;
import org.yearup.models.User;
import org.yearup.service.ShoppingCartService;
import org.yearup.service.UserService;

import java.security.Principal;
import java.util.Map;
import java.util.NoSuchElementException;

@RestController
@RequestMapping("cart")
@CrossOrigin
@PreAuthorize("isAuthenticated()")
public class ShoppingCartController {
    private final ShoppingCartService shoppingCartService;
    private final UserService userService;

    @Autowired
    public ShoppingCartController(ShoppingCartService shoppingCartService,
                                  UserService userService)
    {
        this.shoppingCartService = shoppingCartService;
        this.userService = userService;
    }

    @GetMapping("")
    public ShoppingCart getCart(Principal principal)
    {
        String userName = principal.getName();
        User user = this.userService.getByUserName(userName);
        int userId = user.getId();

        return this.shoppingCartService.getShoppingCartByUserId(userId);
    }

    @PostMapping("products/{id}")
    public ResponseEntity<ShoppingCart> addToCart(Principal principal,
                                                  @PathVariable int id)
    {
        String userName = principal.getName();
        User user = this.userService.getByUserName(userName);
        int userId = user.getId();

        try {
            ShoppingCart productToCart = this.shoppingCartService.addToCart(userId, id);
            return ResponseEntity.status(HttpStatus.CREATED).body(productToCart);
        } catch (NoSuchElementException nsee) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, nsee.getMessage());
        }
    }

    @PutMapping("products/{id}")
    public ResponseEntity<ShoppingCart> updateProductInCart(Principal principal,
                                                            @RequestBody Map<String, Integer> body,
                                                            @PathVariable int id)
    {
        String userName = principal.getName();
        User user = this.userService.getByUserName(userName);
        int userId = user.getId();

        Integer quantity = body.get("quantity");

        if (quantity == null)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "quantity is required.");

        try {
            ShoppingCart shoppingCart = this.shoppingCartService.updateCartItem(userId, id, quantity);
            return ResponseEntity.status(HttpStatus.OK).body(shoppingCart);

        } catch (IllegalArgumentException iae) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, iae.getMessage());
        } catch (NoSuchElementException nsee) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, nsee.getMessage());
        }
    }

    @DeleteMapping("")
    public ResponseEntity<ShoppingCart> clearCart(Principal principal)
    {
        String userName = principal.getName();
        User user = this.userService.getByUserName(userName);
        int userId = user.getId();

        ShoppingCart shoppingCart = this.shoppingCartService.clearCart(userId);

        return ResponseEntity.status(HttpStatus.OK).body(shoppingCart);
    }
}
