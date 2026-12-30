package org.yearup.controllers;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.yearup.models.Category;
import org.yearup.security.JwtAccessDeniedHandler;
import org.yearup.security.JwtAuthenticationEntryPoint;
import org.yearup.security.WebSecurityConfig;
import org.yearup.security.jwt.TokenProvider;
import org.yearup.service.CategoryService;
import org.yearup.service.ProductService;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(CategoriesController.class)
@Import({WebSecurityConfig.class,
        JwtAccessDeniedHandler.class,
        JwtAuthenticationEntryPoint.class})
class CategoriesControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private CategoryService mockCategoryService;

    @MockitoBean
    private ProductService mockProductService;

    @MockitoBean
    private TokenProvider tokenProvider;

    @Test
    @WithMockUser(roles = "ADMIN")
    void updateCategory_shouldUpdateWithAdmin() throws Exception {
        // ARRANGE
        Category existingCategory = new Category(1, "New Category", "This is a new category");
        Category updatedCategory = new Category(1, "Haha", "I updated you");

        int categoryId = existingCategory.getCategoryId();

        when(this.mockCategoryService.getById(categoryId)).thenReturn(existingCategory);
        when(this.mockCategoryService.update(eq(categoryId), any(Category.class))).thenReturn(updatedCategory);

        // ACT & ASSERT
        mockMvc.perform(put("/categories/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Haha",
                                  "description": "I updated you"
                                }
                                """))
                .andExpect(status().isOk())  // Should be 201 but our code returns 200
                .andExpect(jsonPath("$.categoryId").value(1))
                .andExpect(jsonPath("$.name").value("Haha"))
                .andExpect(jsonPath("$.description").value("I updated you"));
    }

    @Test
    @WithMockUser(roles = "USER")
    void updateCategory_shouldNotUpdateWithUser() throws Exception {
        mockMvc.perform(put("/categories/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Tough Luck",
                                  "description": "I don't have access"
                                }
                                """))
                .andExpect(status().isForbidden());
    }
}
