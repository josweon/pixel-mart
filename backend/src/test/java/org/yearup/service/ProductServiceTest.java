package org.yearup.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.yearup.models.Product;
import org.yearup.repository.ProductRepository;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProductServiceTest {
    @Mock
    private ProductRepository productRepository;

    @InjectMocks
    private ProductService productService;

    @Test
    void search_includesProductsNotFeatured() {
        Product product1 = new Product(1, "God of War", BigDecimal.valueOf(70.99), 2,
                "No pain No gain", "Gore", 67, false, null);
        Product product2Pass = new Product(2, "God of War2", BigDecimal.valueOf(70.99), 1,
                "No pain No gain", "Gore", 68, true, null);
        Product product3 = new Product(3, "God of War3", BigDecimal.valueOf(70.99), 2,
                "No pain No gain", "Gore", 69, false, null);

        List<Product> products = Arrays.asList(product1, product2Pass, product3);
        when(this.productRepository.findAll()).thenReturn(products);

        List<Product> result = this.productService.search(null, null, null, null);

        int expected = 3;
        int actual = result.size();

        assertEquals(expected, actual);
    }

    @Test
    void update_changesTheValueOfStock() {
        Product existing = new Product(1, "God of War", BigDecimal.valueOf(70.99), 2,
                "No pain No gain", "Gore", 67, false, null);
        Product changes = new Product(1, "God of War", BigDecimal.valueOf(70.99), 2,
                "No pain No gain", "Gore", 15, false, null);

        when(this.productRepository.findById(existing.getProductId())).thenReturn(Optional.of(existing));
        when(this.productRepository.save(any(Product.class))).thenReturn(changes);

        Product updated = this.productService.update(existing.getProductId(), changes);

        int expected = 15;
        int actual = updated.getStock();

        assertEquals(expected, actual);
    }
}
