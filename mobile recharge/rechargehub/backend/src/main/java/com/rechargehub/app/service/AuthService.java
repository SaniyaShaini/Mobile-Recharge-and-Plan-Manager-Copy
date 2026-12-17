package com.rechargehub.app.service;

import com.rechargehub.app.config.TokenService;
import com.rechargehub.app.dao.AdminDao;
import com.rechargehub.app.dao.SubscriberDao;
import com.rechargehub.app.model.ApiException;
import com.rechargehub.app.model.Subscriber;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import java.sql.SQLException;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Pattern;

@Service
public class AuthService {

    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");
    private static final Pattern MOBILE_PATTERN = Pattern.compile("^[6-9]\\d{9}$");

    private final SubscriberDao subscriberDao;
    private final AdminDao adminDao;
    private final BCryptPasswordEncoder passwordEncoder;
    private final TokenService tokenService;

    @Value("${app.admin.passcode:}")
    private String configuredAdminPasscode;

    public AuthService(
            SubscriberDao subscriberDao,
            AdminDao adminDao,
            BCryptPasswordEncoder passwordEncoder,
            TokenService tokenService) {
        this.subscriberDao = subscriberDao;
        this.adminDao = adminDao;
        this.passwordEncoder = passwordEncoder;
        this.tokenService = tokenService;
    }

    public Map<String, Object> registerSubscriber(String fullName, String email, String mobileNumber, String password, String confirmPassword) {
        String cleanName = fullName == null ? "" : fullName.trim();
        String cleanEmail = email == null ? "" : email.trim().toLowerCase();
        String cleanMobile = mobileNumber == null ? "" : mobileNumber.trim();

        if (cleanName.length() < 2) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Full name must be at least 2 characters.");
        }
        if (!EMAIL_PATTERN.matcher(cleanEmail).matches()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please enter a valid email address.");
        }
        if (!MOBILE_PATTERN.matcher(cleanMobile).matches()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please enter a valid 10-digit mobile number.");
        }
        if (password == null || password.length() < 6) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Password must be at least 6 characters long.");
        }
        if (!password.equals(confirmPassword)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Password and confirm password do not match.");
        }

        try {
            if (subscriberDao.findByEmail(cleanEmail).isPresent()) {
                throw new ApiException(HttpStatus.CONFLICT, "An account with this email address already exists.");
            }
            if (subscriberDao.findByMobileNumber(cleanMobile).isPresent()) {
                throw new ApiException(HttpStatus.CONFLICT, "This mobile number is already registered.");
            }

            Subscriber subscriber = new Subscriber();
            subscriber.setFullName(cleanName);
            subscriber.setEmail(cleanEmail);
            subscriber.setMobileNumber(cleanMobile);
            subscriber.setPassword(passwordEncoder.encode(password));
            subscriber.setStatus("ACTIVE");

            Subscriber saved = subscriberDao.insert(subscriber);
            String token = tokenService.createToken(saved.getSubscriberId(), "SUBSCRIBER", saved.getEmail());

            return Map.of(
                    "message", "Registration completed successfully.",
                    "token", token,
                    "role", "SUBSCRIBER",
                    "subscriber", saved
            );
        } catch (SQLException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Database error while registering subscriber.");
        }
    }

    public Map<String, Object> loginSubscriber(String email, String password) {
        String cleanEmail = email == null ? "" : email.trim().toLowerCase();
        if (!EMAIL_PATTERN.matcher(cleanEmail).matches() || password == null || password.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Valid email and password are required.");
        }

        try {
            Subscriber subscriber = subscriberDao.findByEmail(cleanEmail)
                    .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password."));

            if (!"ACTIVE".equalsIgnoreCase(subscriber.getStatus())) {
                throw new ApiException(HttpStatus.FORBIDDEN, "Your subscriber account is currently " + subscriber.getStatus().toLowerCase() + ".");
            }

            if (!passwordEncoder.matches(password, subscriber.getPassword())) {
                throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password.");
            }

            String token = tokenService.createToken(subscriber.getSubscriberId(), "SUBSCRIBER", subscriber.getEmail());
            return Map.of(
                    "message", "Login successful.",
                    "token", token,
                    "role", "SUBSCRIBER",
                    "subscriber", subscriber
            );
        } catch (SQLException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Database error during login.");
        }
    }

    public Map<String, Object> resetSubscriberPassword(String email, String mobileNumber, String newPassword) {
        String cleanEmail = email == null ? "" : email.trim().toLowerCase();
        String cleanMobile = mobileNumber == null ? "" : mobileNumber.trim();
        if (!EMAIL_PATTERN.matcher(cleanEmail).matches() || !MOBILE_PATTERN.matcher(cleanMobile).matches()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Valid registered email and 10-digit mobile number are required.");
        }
        if (newPassword == null || newPassword.length() < 6) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "New password must be at least 6 characters long.");
        }

        try {
            Subscriber subscriber = subscriberDao.findByEmail(cleanEmail)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "No subscriber found matching that email and mobile number."));

            if (!subscriber.getMobileNumber().equals(cleanMobile)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Mobile number does not match our records for this email.");
            }

            subscriberDao.updatePasswordByEmail(cleanEmail, passwordEncoder.encode(newPassword));
            return Map.of("message", "Password updated successfully. You can now log in with your new password.");
        } catch (SQLException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Database error while updating password.");
        }
    }

    public Map<String, Object> getCurrentSession(TokenService.TokenClaims claims) {
        if (claims == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Authentication required.");
        }
        if ("ADMIN".equals(claims.role())) {
            return Map.of(
                    "role", "ADMIN",
                    "email", claims.email()
            );
        }
        try {
            Subscriber subscriber = subscriberDao.findById(claims.userId())
                    .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Subscriber session no longer valid."));
            return Map.of(
                    "role", "SUBSCRIBER",
                    "subscriber", subscriber
            );
        } catch (SQLException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Database error retrieving session.");
        }
    }

    public Map<String, Object> getAdminStatus() {
        try {
            boolean configuredByEnv = configuredAdminPasscode != null && !configuredAdminPasscode.isBlank();
            boolean claimedInDb = adminDao.hasAdminCredential();
            return Map.of(
                    "requiresInitialSetup", !configuredByEnv && !claimedInDb
            );
        } catch (SQLException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Database error checking admin status.");
        }
    }

    public Map<String, Object> setupInitialAdmin(String email, String password) {
        if (configuredAdminPasscode != null && !configuredAdminPasscode.isBlank()) {
            throw new ApiException(HttpStatus.CONFLICT, "Administrator credentials are already configured via environment.");
        }
        String cleanEmail = email == null ? "" : email.trim().toLowerCase();
        if (!EMAIL_PATTERN.matcher(cleanEmail).matches()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please enter a valid administrator email.");
        }
        if (password == null || password.length() < 8) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Administrator password must be at least 8 characters.");
        }
        try {
            if (adminDao.hasAdminCredential()) {
                throw new ApiException(HttpStatus.CONFLICT, "Administrator account has already been claimed.");
            }
            adminDao.createInitialAdmin(cleanEmail, passwordEncoder.encode(password));
            String token = tokenService.createToken(0, "ADMIN", cleanEmail);
            return Map.of(
                    "message", "Administrator account created successfully.",
                    "token", token,
                    "role", "ADMIN",
                    "email", cleanEmail
            );
        } catch (SQLException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Database error saving administrator credentials.");
        }
    }

    public Map<String, Object> loginAdmin(String email, String password) {
        String cleanEmail = email == null ? "" : email.trim().toLowerCase();
        if (!EMAIL_PATTERN.matcher(cleanEmail).matches() || password == null || password.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Valid administrator email and password are required.");
        }
        if (configuredAdminPasscode != null && !configuredAdminPasscode.isBlank()) {
            if (!configuredAdminPasscode.equals(password)) {
                throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid administrator credentials.");
            }
            String token = tokenService.createToken(0, "ADMIN", cleanEmail);
            return Map.of("message", "Administrator login successful.", "token", token, "role", "ADMIN", "email", cleanEmail);
        }
        try {
            Optional<String> hashOpt = adminDao.findAdminHashByEmail(cleanEmail);
            if (hashOpt.isEmpty() || !passwordEncoder.matches(password, hashOpt.get())) {
                throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid administrator credentials.");
            }
            String token = tokenService.createToken(0, "ADMIN", cleanEmail);
            return Map.of("message", "Administrator login successful.", "token", token, "role", "ADMIN", "email", cleanEmail);
        } catch (SQLException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Database error verifying administrator.");
        }
    }
}
