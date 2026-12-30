package org.yearup.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.yearup.models.*;
import org.yearup.repository.OrderLineItemRepository;
import org.yearup.repository.OrderRepository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final OrderLineItemRepository orderLineItemRepository;
    private final ShoppingCartService shoppingCartService;
    private final ProfileService profileService;

    @Autowired
    public OrderService(OrderRepository orderRepository,
                        OrderLineItemRepository orderLineItemRepository,
                        ShoppingCartService shoppingCartService,
                        ProfileService profileService) {
        this.orderRepository = orderRepository;
        this.orderLineItemRepository = orderLineItemRepository;
        this.shoppingCartService = shoppingCartService;
        this.profileService = profileService;
    }

    public List<Order> getAllUserOrders(int userId) {
        return this.orderRepository.findByUser_Id(userId);
    }

    @Transactional
    public Order createOrder(User user) {
        int userId = user.getId();

        ShoppingCart cart = getCartForCheckout(userId);
        Profile userProfile = getUserProfile(userId);

        Order order = buildOrder(user, userProfile, cart);
        this.orderRepository.save(order);

        cart.getItems().forEach((productId, cartItem) -> {
            cartItemToOrderLineItem(cartItem, order);
        });

        shoppingCartService.clearCart(userId);
        return order;
    }

    private Order buildOrder(User user, Profile userProfile, ShoppingCart cart) {
        Order order = new Order();
        order.setUser(user);
        order.setDate(LocalDate.now());
        order.setAddress(userProfile.getAddress());
        order.setCity(userProfile.getCity());
        order.setState(userProfile.getState());
        order.setZip(userProfile.getZip());

        if (cart.getTotal().compareTo(BigDecimal.valueOf(50)) < 0) {
            order.setShippingAmount(new BigDecimal("5.00"));
        } else {
            order.setShippingAmount(BigDecimal.ZERO);
        }
        return order;
    }

    private Profile getUserProfile(int userId) {
        Profile userProfile = this.profileService.getById(userId);

        if (userProfile == null
                || !StringUtils.hasText(userProfile.getAddress())
                || !StringUtils.hasText(userProfile.getCity())
                || !StringUtils.hasText(userProfile.getState())
                || !StringUtils.hasText(userProfile.getZip())) {
            throw new IllegalStateException("Complete your shipping address before checkout");
        }

        return userProfile;
    }

    private ShoppingCart getCartForCheckout(int userId) {
        ShoppingCart shoppingCart = this.shoppingCartService.getShoppingCartByUserId(userId);

        if (shoppingCart.getItems().isEmpty()) {
            throw new IllegalStateException("Cart cannot be empty");
        }

        return shoppingCart;
    }


    private void cartItemToOrderLineItem(ShoppingCartItem cartItem, Order order) {
        OrderLineItem orderLineItem = new OrderLineItem();
        orderLineItem.setOrder(order);
        orderLineItem.setProduct(cartItem.getProduct());
        orderLineItem.setSalesPrice(cartItem.getProduct().getPrice());
        orderLineItem.setQuantity(cartItem.getQuantity());
        orderLineItem.setDiscount(cartItem.getDiscountPercent());

        this.orderLineItemRepository.save(orderLineItem);
    }
}
