package com.bookbridge.borrow;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

@Entity
public class Borrowing {

    private static final int LOAN_PERIOD_DAYS = 15;
    private static final int FINE_PER_DAY_RUPEES = 10;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long userId;
    private Long bookId;
    private LocalDate requestDate = LocalDate.now();
    private LocalDate issueDate;
    private LocalDate returnDate;
    private String status = "PENDING";

    public Borrowing() {}

    public Long getId() { return id; }
    public Long getUserId() { return userId; }
    public void setUserId(Long value) { userId = value; }
    public Long getBookId() { return bookId; }
    public void setBookId(Long value) { bookId = value; }
    public LocalDate getRequestDate() { return requestDate; }
    public void setRequestDate(LocalDate value) { requestDate = value; }
    public LocalDate getIssueDate() { return issueDate; }
    public void setIssueDate(LocalDate value) { issueDate = value; }
    public LocalDate getReturnDate() { return returnDate; }
    public void setReturnDate(LocalDate value) { returnDate = value; }
    public String getStatus() { return status; }
    public void setStatus(String value) { status = value; }

    @JsonProperty("dueDate")
    public LocalDate getDueDate() {
        return issueDate == null ? null : issueDate.plusDays(LOAN_PERIOD_DAYS);
    }

    @JsonProperty("overdueDays")
    public long getOverdueDays() {
        LocalDate dueDate = getDueDate();
        if (dueDate == null) return 0;
        LocalDate endDate = returnDate == null ? LocalDate.now() : returnDate;
        return Math.max(0, ChronoUnit.DAYS.between(dueDate, endDate));
    }

    @JsonProperty("fineAmount")
    public long getFineAmount() {
        return getOverdueDays() * FINE_PER_DAY_RUPEES;
    }

    @JsonProperty("isOverdue")
    public boolean isOverdue() {
        return "APPROVED".equals(status) && getOverdueDays() > 0;
    }

    @JsonProperty("finePerDay")
    public int getFinePerDay() {
        return FINE_PER_DAY_RUPEES;
    }
}
