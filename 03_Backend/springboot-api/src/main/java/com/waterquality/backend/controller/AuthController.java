package com.waterquality.backend.controller;

import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;
import com.waterquality.backend.dto.GoogleAuthDto;
import com.waterquality.backend.dto.UserLoginDto;
import com.waterquality.backend.dto.UserRegistrationDto;
import com.waterquality.backend.entity.User;
import com.waterquality.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = {"http://localhost:5173", "http://localhost:5174", "http://localhost:5180", "http://localhost:5200", "http://127.0.0.1:5200"}, allowCredentials = "true")
public class AuthController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private BCryptPasswordEncoder passwordEncoder;

    @Value("${google.client-id}")
    private String googleClientId;

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody UserRegistrationDto registrationDto) {
        String cleanEmail = registrationDto.getEmail() != null ? registrationDto.getEmail().trim().toLowerCase() : "";
        String cleanUsername = registrationDto.getUsername() != null ? registrationDto.getUsername().trim() : "";

        if (cleanEmail.isEmpty() || cleanUsername.isEmpty() || registrationDto.getPassword() == null || registrationDto.getPassword().length() < 6) {
            return ResponseEntity.badRequest().body(Map.of("message", "Valid name, email, and password (min 6 chars) are required."));
        }
        if (userRepository.existsByEmail(cleanEmail)) {
            return ResponseEntity.badRequest().body(Map.of("message", "Email is already registered."));
        }
        if (userRepository.existsByUsername(cleanUsername)) {
            return ResponseEntity.badRequest().body(Map.of("message", "Username is already taken."));
        }

        User user = new User();
        user.setUsername(cleanUsername);
        user.setEmail(cleanEmail);
        user.setPassword(passwordEncoder.encode(registrationDto.getPassword()));
        user.setAuthProvider(User.AuthProvider.LOCAL);

        userRepository.save(user);

        return ResponseEntity.ok(Map.of(
                "message", "User registered successfully!",
                "username", user.getUsername(),
                "email", user.getEmail()
        ));
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody UserLoginDto loginDto) {
        String identifier = loginDto.getEmail() != null ? loginDto.getEmail().trim() : "";
        User user = userRepository.findByEmail(identifier.toLowerCase())
                .orElseGet(() -> userRepository.findByUsername(identifier).orElse(null));

        if (user != null && passwordEncoder.matches(loginDto.getPassword(), user.getPassword())) {
            Map<String, Object> response = new HashMap<>();
            response.put("message", "Login successful!");
            response.put("username", user.getUsername());
            response.put("email", user.getEmail());
            response.put("authProvider", user.getAuthProvider().name());
            if (user.getProfilePicture() != null) {
                response.put("profilePicture", user.getProfilePicture());
            }
            return ResponseEntity.ok(response);
        }

        return ResponseEntity.status(401).body(Map.of("message", "Invalid email/username or password."));
    }

    @PutMapping("/profile")
    public ResponseEntity<?> updateProfile(@RequestBody Map<String, String> body) {
        String email = body.getOrDefault("email", "").trim().toLowerCase();
        String newUsername = body.getOrDefault("username", "").trim();

        if (email.isEmpty() || newUsername.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Email and new username are required."));
        }

        User user = userRepository.findByEmail(email).orElse(null);
        if (user == null) {
            return ResponseEntity.status(404).body(Map.of("message", "Account not found for email: " + email));
        }

        User existingByName = userRepository.findByUsername(newUsername).orElse(null);
        if (existingByName != null && !existingByName.getId().equals(user.getId())) {
            return ResponseEntity.badRequest().body(Map.of("message", "Username is already taken."));
        }

        user.setUsername(newUsername);
        userRepository.save(user);

        return ResponseEntity.ok(Map.of(
                "message", "Username updated successfully.",
                "username", user.getUsername(),
                "email", user.getEmail()
        ));
    }

    @PutMapping("/password")
    public ResponseEntity<?> updatePassword(@RequestBody Map<String, String> body) {
        String email = body.getOrDefault("email", "").trim().toLowerCase();
        String currentPassword = body.getOrDefault("currentPassword", "");
        String newPassword = body.getOrDefault("newPassword", "");

        if (email.isEmpty() || currentPassword.isEmpty() || newPassword.length() < 6) {
            return ResponseEntity.badRequest().body(Map.of("message", "Current password and a new password (min 6 chars) are required."));
        }

        User user = userRepository.findByEmail(email).orElse(null);
        if (user == null) {
            return ResponseEntity.status(404).body(Map.of("message", "Account not found for email: " + email));
        }

        if (!passwordEncoder.matches(currentPassword, user.getPassword())) {
            return ResponseEntity.status(401).body(Map.of("message", "Current password is incorrect."));
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);

        return ResponseEntity.ok(Map.of("message", "Password updated successfully."));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(@RequestBody Map<String, String> body) {
        String email = body.getOrDefault("email", "").trim().toLowerCase();
        String verificationValue = body.getOrDefault("verificationValue", "").trim();
        String newPassword = body.getOrDefault("newPassword", "");

        if (email.isEmpty() || verificationValue.isEmpty() || newPassword.length() < 6) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Account email verification and a new password (min 6 chars) are required."));
        }

        User user = userRepository.findByEmail(email).orElse(null);
        if (user == null) {
            return ResponseEntity.status(404).body(Map.of("message", "Account not found for email: " + email));
        }

        boolean matchesEmail = user.getEmail() != null && user.getEmail().equalsIgnoreCase(verificationValue);
        boolean matchesUsername = user.getUsername() != null && user.getUsername().equalsIgnoreCase(verificationValue);
        if (!matchesEmail && !matchesUsername) {
            return ResponseEntity.status(401).body(Map.of(
                    "message", "Identity verification failed. Enter your registered email or username."));
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);

        return ResponseEntity.ok(Map.of("message", "Password reset successfully."));
    }

    @PostMapping("/google")
    public ResponseEntity<?> googleAuth(@RequestBody GoogleAuthDto googleAuthDto) {
        try {
            // Build a verifier that checks the token's signature, audience, and issuer
            GoogleIdTokenVerifier verifier = new GoogleIdTokenVerifier.Builder(
                    new NetHttpTransport(), GsonFactory.getDefaultInstance())
                    .setAudience(Collections.singletonList(googleClientId))
                    .build();

            // Verify and decode the ID token
            GoogleIdToken idToken = verifier.verify(googleAuthDto.getIdToken());
            if (idToken == null) {
                return ResponseEntity.status(401)
                        .body(Map.of("message", "Invalid Google ID token."));
            }

            // Extract user profile from the verified token payload
            GoogleIdToken.Payload payload = idToken.getPayload();
            String googleId = payload.getSubject();
            String email = payload.getEmail();
            String name = (String) payload.get("name");
            String pictureUrl = (String) payload.get("picture");

            // 1. Check if user already exists by Google ID
            User user = userRepository.findByGoogleId(googleId).orElse(null);

            if (user == null) {
                // 2. Check if a local account exists with the same email — link it
                user = userRepository.findByEmail(email).orElse(null);

                if (user != null) {
                    // Link existing local account with Google
                    user.setGoogleId(googleId);
                    user.setProfilePicture(pictureUrl);
                    if (user.getAuthProvider() == User.AuthProvider.LOCAL) {
                        user.setAuthProvider(User.AuthProvider.GOOGLE);
                    }
                    userRepository.save(user);
                } else {
                    // 3. Create a brand new Google user
                    user = new User();
                    user.setEmail(email);
                    user.setUsername(name != null ? name : email.split("@")[0]);
                    user.setGoogleId(googleId);
                    user.setProfilePicture(pictureUrl);
                    user.setAuthProvider(User.AuthProvider.GOOGLE);
                    // Set a random placeholder password (DB column may still have NOT NULL constraint)
                    user.setPassword(passwordEncoder.encode(java.util.UUID.randomUUID().toString()));
                    userRepository.save(user);
                }
            } else {
                // Update profile picture on each login (it may change)
                user.setProfilePicture(pictureUrl);
                userRepository.save(user);
            }

            // Build success response
            Map<String, Object> response = new HashMap<>();
            response.put("message", "Google authentication successful!");
            response.put("username", user.getUsername());
            response.put("email", user.getEmail());
            response.put("profilePicture", user.getProfilePicture());
            response.put("authProvider", user.getAuthProvider().name());

            return ResponseEntity.ok(response);

        } catch (Exception e) {
            return ResponseEntity.status(500)
                    .body(Map.of("message", "Google authentication failed: " + e.getMessage()));
        }
    }
}
