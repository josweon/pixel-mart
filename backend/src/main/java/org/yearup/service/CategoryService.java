package org.yearup.service;

import org.springframework.stereotype.Service;
import org.yearup.models.Category;
import org.yearup.repository.CategoryRepository;

import java.util.List;

@Service
public class CategoryService {
    private final CategoryRepository categoryRepository;

    public CategoryService(CategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
    }

    public List<Category> getAll() {
        return this.categoryRepository.findAll();
    }

    public Category getById(int categoryId) {
        return this.categoryRepository.findById(categoryId).orElse(null);
    }

    public Category create(Category category) {
        return this.categoryRepository.save(category);
    }

    public Category update(int categoryId, Category category) {
        Category existing = this.categoryRepository.findById(categoryId).orElseThrow();

        existing.setName(category.getName());
        existing.setDescription(category.getDescription());
        return this.categoryRepository.save(existing);
    }

    public void delete(int categoryId) {
        this.categoryRepository.deleteById(categoryId);
    }
}
