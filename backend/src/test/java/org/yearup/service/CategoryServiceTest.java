package org.yearup.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.yearup.models.Category;
import org.yearup.repository.CategoryRepository;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CategoryServiceTest {

    @Mock
    private CategoryRepository categoryRepository;

    @InjectMocks
    private CategoryService categoryService;

    @Test
    void create_generatesCategoryId() {
        Category testCategory = new Category("Electronics", "Explore the latest gadgets and electronic devices.");

        when(categoryRepository.save(testCategory)).thenAnswer(invocation -> {
            Category saved = invocation.getArgument(0);
            saved.setCategoryId(1);
            return saved;
        });

        Category result = this.categoryService.create(testCategory);

        assertEquals(1, result.getCategoryId());
    }

    @Test
    void update_changesTheFieldsThatUpdated() {
        Category existing = new Category(1, "Home & Kitchen", "Find everything you need to decorate and equip your home.");
        Category incomingUpdate = new Category(1, "Haha", "I changed you");

        when(this.categoryRepository.findById(existing.getCategoryId())).thenReturn(Optional.of(existing));
        when(this.categoryRepository.save(any(Category.class))).thenReturn(incomingUpdate);

        Category updated = this.categoryService.update(existing.getCategoryId(), incomingUpdate);

        assertEquals("Haha", updated.getName());
        assertEquals("I changed you", updated.getDescription());
    }
}
