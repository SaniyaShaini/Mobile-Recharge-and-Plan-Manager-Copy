package com.rechargehub.app.controller;

import com.rechargehub.app.config.AuthInterceptor;
import com.rechargehub.app.config.TokenService;
import com.rechargehub.app.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<Map<String, Object>> register(@RequestBody Map<String, String> body) {
        Map<String, Object> result = authService.registerSubscriber(
                body.get("fullName"),
                body.get("email"),
                body.get("mobileNumber"),
                body.get("password"),
                body.get("confirmPassword")
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(result);
    }

    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(@RequestBody Map<String, String> body) {
        return ResponseEntity.ok(authService.loginSubscriber(
                body.get("email"),
                body.get("password")
        ));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<Map<String, Object>> forgotPassword(@RequestBody Map<String, String> body) {
        return ResponseEntity.ok(authService.resetSubscriberPassword(
                body.get("email"),
                body.get("mobileNumber"),
                body.get("newPassword")
        ));
    }

    @GetMapping("/me")
    public ResponseEntity<Map<String, Object>> me(HttpServletRequest request) {
        TokenService.TokenClaims claims = (TokenService.TokenClaims) request.getAttribute(AuthInterceptor.ATTR_CLAIMS);
        return ResponseEntity.ok(authService.getCurrentSession(claims));
    }
}
