package com.bookbridge.books;

import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.util.*;

@RestController
@RequestMapping("/api/books")
@CrossOrigin(origins = "*")
public class BookController {
    private final BookRepository repo;

    public BookController(BookRepository r) {
        this.repo = r;
    }

    @GetMapping
    public List<Book> all(@RequestParam(required = false) String search,
                          @RequestParam(required = false) String category) {
        List<Book> results = (search == null || search.isBlank())
                ? repo.findAll()
                : repo.findByTitleContainingIgnoreCaseOrAuthorContainingIgnoreCase(search.trim(), search.trim());
        if (category != null && !category.isBlank() && !"ALL".equalsIgnoreCase(category.trim())) {
            String cat = category.trim().toLowerCase(Locale.ROOT);
            results = results.stream()
                    .filter(b -> b.getCategory() != null && b.getCategory().trim().toLowerCase(Locale.ROOT).equals(cat))
                    .toList();
        }
        return results;
    }

    @GetMapping("/{id}")
    public Book one(@PathVariable Long id) {
        return repo.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Book not found"));
    }

    @PostMapping
    public Book add(@RequestBody Book b) {
        if (b.getTitle() == null || b.getTitle().isBlank() || b.getAuthor() == null || b.getAuthor().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Title and author are required");
        }
        if (b.getQuantity() < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Quantity cannot be negative");
        }
        b.setTitle(b.getTitle().trim());
        b.setAuthor(b.getAuthor().trim());
        b.setCategory(b.getCategory() == null || b.getCategory().isBlank() ? "General" : b.getCategory().trim());
        return repo.save(b);
    }

    @PutMapping("/{id}")
    public Book update(@PathVariable Long id, @RequestBody Book b) {
        Book x = one(id);
        if (b.getQuantity() < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Quantity cannot be negative");
        }
        if (b.getTitle() != null && !b.getTitle().isBlank()) x.setTitle(b.getTitle().trim());
        if (b.getAuthor() != null && !b.getAuthor().isBlank()) x.setAuthor(b.getAuthor().trim());
        if (b.getCategory() != null && !b.getCategory().isBlank()) x.setCategory(b.getCategory().trim());
        x.setQuantity(b.getQuantity());
        return repo.save(x);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        repo.delete(one(id));
    }

    @PutMapping("/{id}/decrease")
    public Book decrease(@PathVariable Long id) {
        Book b = one(id);
        if (b.getQuantity() < 1) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "No copies available");
        }
        b.setQuantity(b.getQuantity() - 1);
        return repo.save(b);
    }

    @PutMapping("/{id}/increase")
    public Book increase(@PathVariable Long id) {
        Book b = one(id);
        b.setQuantity(b.getQuantity() + 1);
        return repo.save(b);
    }
}
