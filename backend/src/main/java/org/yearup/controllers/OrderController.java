package org.yearup.controllers;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.yearup.models.Order;
import org.yearup.models.User;
import org.yearup.service.OrderService;
import org.yearup.service.UserService;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("orders")
@CrossOrigin
@PreAuthorize("isAuthenticated()")
public class OrderController {

    private final OrderService orderService;
    private final UserService userService;

    @Autowired
    public OrderController(OrderService orderService,
                           UserService userService)
    {
        this.orderService = orderService;
        this.userService = userService;
    }

    @GetMapping("")
    public List<Order> getAllUserOrders(Principal principal)
    {
        String userName = principal.getName();
        User user = this.userService.getByUserName(userName);
        int userId = user.getId();

        return this.orderService.getAllUserOrders(userId);
    }

    @PostMapping("")
    public ResponseEntity<Order> createUserOrder(Principal principal)
    {
        String userName = principal.getName();
        User user = this.userService.getByUserName(userName);

        try {
            Order newOrder = this.orderService.createOrder(user);
            return ResponseEntity.status(HttpStatus.CREATED).body(newOrder);

        } catch (IllegalStateException iae) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, iae.getMessage());
        }
    }
}
