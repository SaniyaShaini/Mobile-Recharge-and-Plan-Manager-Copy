package com.rechargehub.app.controller;

import com.rechargehub.app.config.AuthInterceptor;
import com.rechargehub.app.config.TokenService;
import com.rechargehub.app.model.ApiException;
import com.rechargehub.app.model.Subscriber;
import com.rechargehub.app.service.SubscriberService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/subscribers")
public class SubscriberController {

    private final SubscriberService subscriberService;

    public SubscriberController(SubscriberService subscriberService) {
        this.subscriberService = subscriberService;
    }

    @GetMapping
    public ResponseEntity<List<Subscriber>> list(
            HttpServletRequest request,
            @RequestParam(required = false) String search) {
        requireAdmin(request);
        return ResponseEntity.ok(subscriberService.getAllSubscribers(search));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Subscriber> getById(HttpServletRequest request, @PathVariable int id) {
        requireOwnerOrAdmin(request, id);
        return ResponseEntity.ok(subscriberService.getSubscriberById(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Subscriber> update(
            HttpServletRequest request,
            @PathVariable int id,
            @RequestBody Map<String, String> body) {
        TokenService.TokenClaims claims = requireOwnerOrAdmin(request, id);
        Subscriber existing = subscriberService.getSubscriberById(id);
        String nextStatus = "ADMIN".equals(claims.role())
                ? body.getOrDefault("status", existing.getStatus())
                : existing.getStatus();

        Subscriber updated = subscriberService.updateSubscriber(
                id,
                body.getOrDefault("fullName", existing.getFullName()),
                body.getOrDefault("mobileNumber", existing.getMobileNumber()),
                nextStatus
        );
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> delete(HttpServletRequest request, @PathVariable int id) {
        requireAdmin(request);
        subscriberService.deleteSubscriber(id);
        return ResponseEntity.ok(Map.of("message", "Subscriber deleted successfully."));
    }

    private TokenService.TokenClaims requireAdmin(HttpServletRequest request) {
        TokenService.TokenClaims claims = (TokenService.TokenClaims) request.getAttribute(AuthInterceptor.ATTR_CLAIMS);
        if (claims == null || !"ADMIN".equals(claims.role())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Administrator access required.");
        }
        return claims;
    }

    private TokenService.TokenClaims requireOwnerOrAdmin(HttpServletRequest request, int subscriberId) {
        TokenService.TokenClaims claims = (TokenService.TokenClaims) request.getAttribute(AuthInterceptor.ATTR_CLAIMS);
        if (claims == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Authentication required.");
        }
        if (!"ADMIN".equals(claims.role()) && claims.userId() != subscriberId) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You do not have permission to access this subscriber record.");
        }
        return claims;
    }
}
