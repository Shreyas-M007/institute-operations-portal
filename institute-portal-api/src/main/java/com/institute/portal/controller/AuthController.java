package com.institute.portal.controller;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.Optional;

import javax.crypto.Mac;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.institute.portal.entity.User;
import com.institute.portal.repository.UserRepository;

@CrossOrigin(origins = "*")
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private static final int ITERATIONS = 65_536;
    private static final int KEY_LENGTH = 256;
    private static final long TOKEN_TTL_SECONDS = 86_400; // 24 hours
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final Base64.Encoder B64 = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder B64_DEC = Base64.getUrlDecoder();

    private final UserRepository userRepository;
    // ponytail: uses AUTH_SECRET env var when set, else random per-process key (tokens reset on restart); configure AUTH_SECRET for persistent/multi-instance deploys.
    private final byte[] signingKey;

    public AuthController(UserRepository userRepository) {
        this.userRepository = userRepository;
        String envSecret = System.getenv("AUTH_SECRET");
        if (envSecret != null && !envSecret.isBlank()) {
            this.signingKey = envSecret.getBytes(StandardCharsets.UTF_8);
        } else {
            byte[] generated = new byte[32];
            RANDOM.nextBytes(generated);
            this.signingKey = generated;
        }
    }

    @Bean
    ApplicationRunner seedDefaultAdmin() {
        return args -> {
            if (userRepository.findByEmailIgnoreCase("admin@gmail.com").isEmpty()) {
                User admin = new User("Portal Admin", "admin@gmail.com", "Admin", hashPassword("admin123"));
                userRepository.save(admin);
            }
        };
    }

    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(@RequestBody Map<String, String> body) {
        String email = body.getOrDefault("email", "").trim().toLowerCase();
        String password = body.getOrDefault("password", "");
        if (email.isEmpty() || password.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Email and password are required."));
        }

        Optional<User> opt = userRepository.findByEmailIgnoreCase(email);
        if (opt.isEmpty() || !verifyPassword(password, opt.get().getPasswordHash())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Invalid email or password."));
        }

        User user = opt.get();
        return ResponseEntity.ok(Map.of(
                "token", createToken(user),
                "user", toUserMap(user)
        ));
    }

    @PostMapping("/register")
    public ResponseEntity<Map<String, Object>> register(@RequestBody Map<String, String> body) {
        String fullName = body.getOrDefault("fullName", "").trim();
        String email = body.getOrDefault("email", "").trim().toLowerCase();
        String password = body.getOrDefault("password", "");

        if (fullName.isEmpty() || email.isEmpty() || !email.contains("@")) {
            return ResponseEntity.badRequest().body(Map.of("message", "Valid name and email are required."));
        }
        if (password.length() < 6) {
            return ResponseEntity.badRequest().body(Map.of("message", "Password must be at least 6 characters."));
        }
        if (userRepository.findByEmailIgnoreCase(email).isPresent()) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", "An account with this email already exists."));
        }

        User user = userRepository.save(new User(fullName, email, "Staff", hashPassword(password)));
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "token", createToken(user),
                "user", toUserMap(user)
        ));
    }

    @GetMapping("/me")
    public ResponseEntity<Map<String, Object>> me(
            @RequestHeader(value = "Authorization", required = false) String authHeader
    ) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "Missing token."));
        }
        String email = verifyToken(authHeader.substring(7).trim());
        if (email == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "Invalid or expired token."));
        }
        return userRepository.findByEmailIgnoreCase(email)
                .map(u -> ResponseEntity.ok(toUserMap(u)))
                .orElseGet(() -> ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(Map.of("message", "Account not found.")));
    }

    private Map<String, Object> toUserMap(User u) {
        return Map.of(
                "userId", u.getUserId(),
                "fullName", u.getFullName(),
                "email", u.getEmail(),
                "role", u.getRole()
        );
    }

    private String hashPassword(String password) {
        try {
            byte[] salt = new byte[16];
            RANDOM.nextBytes(salt);
            PBEKeySpec spec = new PBEKeySpec(password.toCharArray(), salt, ITERATIONS, KEY_LENGTH);
            byte[] hash = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded();
            return B64.encodeToString(salt) + ":" + B64.encodeToString(hash);
        } catch (Exception e) {
            throw new IllegalStateException("Password hashing failed", e);
        }
    }

    private boolean verifyPassword(String password, String stored) {
        try {
            String[] parts = stored.split(":");
            if (parts.length != 2) return false;
            byte[] salt = B64_DEC.decode(parts[0]);
            byte[] expected = B64_DEC.decode(parts[1]);
            PBEKeySpec spec = new PBEKeySpec(password.toCharArray(), salt, ITERATIONS, KEY_LENGTH);
            byte[] actual = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded();
            return MessageDigest.isEqual(expected, actual);
        } catch (Exception e) {
            return false;
        }
    }

    private String createToken(User user) {
        long exp = Instant.now().getEpochSecond() + TOKEN_TTL_SECONDS;
        String payload = B64.encodeToString((user.getEmail() + "|" + exp).getBytes(StandardCharsets.UTF_8));
        String signature = sign(payload);
        return payload + "." + signature;
    }

    private String verifyToken(String token) {
        try {
            String[] parts = token.split("\\.");
            if (parts.length != 2) return null;
            byte[] expected = B64_DEC.decode(sign(parts[0]));
            byte[] actual = B64_DEC.decode(parts[1]);
            if (!MessageDigest.isEqual(expected, actual)) return null;
            String decoded = new String(B64_DEC.decode(parts[0]), StandardCharsets.UTF_8);
            String[] fields = decoded.split("\\|");
            if (fields.length != 2) return null;
            long exp = Long.parseLong(fields[1]);
            if (Instant.now().getEpochSecond() > exp) return null;
            return fields[0];
        } catch (Exception e) {
            return null;
        }
    }

    private String sign(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(signingKey, "HmacSHA256"));
            return B64.encodeToString(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException("Token signing failed", e);
        }
    }
}
