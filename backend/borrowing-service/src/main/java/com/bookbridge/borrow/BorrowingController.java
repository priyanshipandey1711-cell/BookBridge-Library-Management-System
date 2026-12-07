package com.bookbridge.borrow;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.server.ResponseStatusException;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/borrowings")
@CrossOrigin(origins = "*")
public class BorrowingController {
    private final BorrowingRepository repo;
    private final RestTemplate rest;
    private final String bookServiceUrl;

    public BorrowingController(BorrowingRepository repo, RestTemplate rest,
            @org.springframework.beans.factory.annotation.Value("${book.service.url:http://localhost:8082}") String bookServiceUrl) {
        this.repo = repo;
        this.rest = rest;
        this.bookServiceUrl = bookServiceUrl;
    }

    @PostMapping
    public Borrowing request(@RequestBody Borrowing borrowing) {
        if (borrowing.getUserId() == null || borrowing.getUserId() <= 0 || borrowing.getBookId() == null || borrowing.getBookId() <= 0)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Valid userId and bookId are required");

        Map<?, ?> bookData;
        try {
            bookData = rest.getForObject(bookServiceUrl + "/api/books/" + borrowing.getBookId(), Map.class);
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Book does not exist or Book Service is unavailable");
        }

        if (bookData != null && bookData.get("quantity") instanceof Number qty && qty.intValue() < 1) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "No copies currently available for this book");
        }

        boolean alreadyActive = repo.findByUserId(borrowing.getUserId()).stream()
                .anyMatch(b -> b.getBookId().equals(borrowing.getBookId())
                        && ("PENDING".equals(b.getStatus()) || "APPROVED".equals(b.getStatus())));
        if (alreadyActive) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You already have an active or pending request for this book");
        }

        borrowing.setStatus("PENDING");
        borrowing.setRequestDate(LocalDate.now());
        borrowing.setIssueDate(null);
        borrowing.setReturnDate(null);
        return repo.save(borrowing);
    }

    @GetMapping
    public List<Borrowing> all(@RequestParam(required = false) Long userId) {
        List<Borrowing> list = userId == null ? repo.findAll() : repo.findByUserId(userId);
        return list.stream()
                .sorted(Comparator.comparing(Borrowing::getId, Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();
    }

    @PutMapping("/{id}/approve")
    public Borrowing approve(@PathVariable Long id) {
        Borrowing b = one(id);
        requireStatus(b, "PENDING");
        try {
            rest.put(bookServiceUrl + "/api/books/" + b.getBookId() + "/decrease", null);
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "No copies available or Book Service is unavailable");
        }
        b.setIssueDate(LocalDate.now());
        b.setStatus("APPROVED");
        return repo.save(b);
    }

    @PutMapping("/{id}/reject")
    public Borrowing reject(@PathVariable Long id) {
        Borrowing b = one(id);
        requireStatus(b, "PENDING");
        b.setStatus("REJECTED");
        return repo.save(b);
    }

    @PutMapping("/{id}/return")
    public Borrowing returned(@PathVariable Long id) {
        Borrowing b = one(id);
        requireStatus(b, "APPROVED");
        try {
            rest.put(bookServiceUrl + "/api/books/" + b.getBookId() + "/increase", null);
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Could not update book inventory");
        }
        b.setReturnDate(LocalDate.now());
        b.setStatus("RETURNED");
        return repo.save(b);
    }

    private Borrowing one(Long id) {
        return repo.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Borrowing not found"));
    }

    private void requireStatus(Borrowing b, String expected) {
        if (!expected.equals(b.getStatus()))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only " + expected + " requests can be processed");
    }
}
