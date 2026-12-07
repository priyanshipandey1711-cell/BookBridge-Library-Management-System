package com.bookbridge.auth;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.*;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*")
public class AuthController {
    private final UserRepository repo;
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

    public AuthController(UserRepository repo) {
        this.repo = repo;
    }

    @PostMapping("/register")
    public Map<String, Object> register(@RequestBody User user) {
        if (user.getName() == null || user.getName().isBlank() || user.getEmail() == null ||
            user.getEmail().isBlank() || user.getPassword() == null || user.getPassword().length() < 6) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Name, valid email and password (at least 6 characters) are required");
        }
        String email = user.getEmail().trim().toLowerCase(Locale.ROOT);
        if (repo.findByEmail(email).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already registered");
        }
        user.setName(user.getName().trim());
        user.setEmail(email);
        user.setRole("STUDENT"); // Public registration always creates a STUDENT account.
        user.setPassword(encoder.encode(user.getPassword()));
        return safe(repo.save(user));
    }

    @PostMapping("/login")
    public Map<String, Object> login(@RequestBody Map<String, String> data) {
        String email = data.getOrDefault("email", "").trim().toLowerCase(Locale.ROOT);
        String raw = data.getOrDefault("password", "");
        User user = repo.findByEmail(email).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid credentials"));
        String stored = user.getPassword();
        boolean valid = stored != null && (stored.startsWith("$2a$") || stored.startsWith("$2b$") || stored.startsWith("$2y$"))
            ? encoder.matches(raw, stored)
            : stored != null && stored.equals(Integer.toString(raw.hashCode()));
        if (!valid) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid credentials");
        }
        if (!stored.startsWith("$2")) {
            user.setPassword(encoder.encode(raw));
            repo.save(user);
        }
        return safe(user);
    }

    @GetMapping("/users")
    public List<Map<String, Object>> users() {
        return repo.findAll().stream().map(this::safe).toList();
    }

    private Map<String, Object> safe(User user) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("id", user.getId());
        result.put("name", user.getName());
        result.put("email", user.getEmail());
        result.put("role", user.getRole());
        return result;
    }
}
