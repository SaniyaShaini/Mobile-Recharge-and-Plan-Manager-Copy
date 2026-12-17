package com.rechargehub.app.controller;

import com.rechargehub.app.config.AuthInterceptor;
import com.rechargehub.app.config.TokenService;
import com.rechargehub.app.model.ApiException;
import com.rechargehub.app.model.Recharge;
import com.rechargehub.app.service.RechargeService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/recharge")
public class RechargeController {

    private final RechargeService rechargeService;

    public RechargeController(RechargeService rechargeService) {
        this.rechargeService = rechargeService;
    }

    @PostMapping
    public ResponseEntity<Recharge> createRecharge(
            HttpServletRequest request,
            @RequestBody Map<String, Object> body) {
        TokenService.TokenClaims claims = (TokenService.TokenClaims) request.getAttribute(AuthInterceptor.ATTR_CLAIMS);
        if (claims == null || !"SUBSCRIBER".equals(claims.role())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Please log in as a subscriber to complete a recharge.");
        }

        if (body.get("planId") == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "A recharge plan must be selected.");
        }

        int planId;
        try {
            planId = Integer.parseInt(String.valueOf(body.get("planId")));
        } catch (NumberFormatException ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid plan identifier.");
        }

        String mobileNumber = body.get("mobileNumber") != null ? String.valueOf(body.get("mobileNumber")) : "";
        String paymentMethod = body.get("paymentMethod") != null ? String.valueOf(body.get("paymentMethod")) : "";

        Recharge created = rechargeService.processRecharge(claims.userId(), planId, mobileNumber, paymentMethod);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/history/{subscriberId}")
    public ResponseEntity<List<Recharge>> getHistory(
            HttpServletRequest request,
            @PathVariable int subscriberId) {
        TokenService.TokenClaims claims = requireAuthenticated(request);
        if (!"ADMIN".equals(claims.role()) && claims.userId() != subscriberId) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You can only view your own recharge history.");
        }
        return ResponseEntity.ok(rechargeService.getHistoryBySubscriber(subscriberId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Recharge> getById(HttpServletRequest request, @PathVariable int id) {
        TokenService.TokenClaims claims = requireAuthenticated(request);
        Recharge recharge = rechargeService.getRechargeById(id);
        if (!"ADMIN".equals(claims.role()) && claims.userId() != recharge.getSubscriberId()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You do not have permission to view this transaction.");
        }
        return ResponseEntity.ok(recharge);
    }

    private TokenService.TokenClaims requireAuthenticated(HttpServletRequest request) {
        TokenService.TokenClaims claims = (TokenService.TokenClaims) request.getAttribute(AuthInterceptor.ATTR_CLAIMS);
        if (claims == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Authentication required.");
        }
        return claims;
    }
}
