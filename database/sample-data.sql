USE bookbridge_books;

INSERT INTO books (title, author, category, quantity)
SELECT * FROM (
    SELECT 'Core Java Volume I — Fundamentals', 'Cay S. Horstmann', 'Programming', 5
    UNION ALL SELECT 'Clean Code', 'Robert C. Martin', 'Software Engineering', 4
    UNION ALL SELECT 'Database System Concepts', 'Abraham Silberschatz', 'Database', 4
    UNION ALL SELECT 'Spring Boot in Action', 'Craig Walls', 'Backend Development', 3
    UNION ALL SELECT 'Design Patterns', 'Erich Gamma et al.', 'Architecture', 3
    UNION ALL SELECT 'Introduction to Algorithms', 'Thomas H. Cormen', 'Computer Science', 2
) AS tmp
WHERE NOT EXISTS (SELECT 1 FROM books LIMIT 1);
