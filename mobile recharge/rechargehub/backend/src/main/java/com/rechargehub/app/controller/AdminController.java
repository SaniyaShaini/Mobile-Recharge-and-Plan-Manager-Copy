package com.rechargehub.app.controller;

import com.rechargehub.app.config.AuthInterceptor;
import com.rechargehub.app.config.TokenService;
import com.rechargehub.app.model.ApiException;
import com.rechargehub.app.model.DashboardStats;
import com.rechargehub.app.model.Recharge;
import com.rechargehub.app.model.Subscriber;
import com.rechargehub.app.service.AdminService;
import com.rechargehub.app.service.AuthService;
import com.rechargehub.app.service.RechargeService;
import com.rechargehub.app.service.SubscriberService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;
    private final AuthService authService;
    private final SubscriberService subscriberService;
    private final RechargeService rechargeService;

    public AdminController(
            AdminService adminService,
            AuthService authService,
            SubscriberService subscriberService,
            RechargeService rechargeService) {
        this.adminService = adminService;
        this.authService = authService;
        this.subscriberService = subscriberService;
        this.rechargeService = rechargeService;
    }

    @GetMapping("/status")
    public ResponseEntity<Map<String, Object>> status() {
        return ResponseEntity.ok(authService.getAdminStatus());
    }

    @PostMapping("/setup")
    public ResponseEntity<Map<String, Object>> setup(@RequestBody Map<String, String> body) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(authService.setupInitialAdmin(body.get("email"), body.get("password")));
    }

    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(@RequestBody Map<String, String> body) {
        return ResponseEntity.ok(authService.loginAdmin(body.get("email"), body.get("password")));
    }

    @GetMapping("/dashboard")
    public ResponseEntity<DashboardStats> dashboard(HttpServletRequest request) {
        requireAdmin(request);
        return ResponseEntity.ok(adminService.getDashboardStats());
    }

    @GetMapping("/subscribers")
    public ResponseEntity<List<Subscriber>> subscribers(
            HttpServletRequest request,
            @RequestParam(required = false) String search) {
        requireAdmin(request);
        return ResponseEntity.ok(subscriberService.getAllSubscribers(search));
    }

    @GetMapping("/recharges")
    public ResponseEntity<List<Recharge>> recharges(
            HttpServletRequest request,
            @RequestParam(required = false) String search) {
        requireAdmin(request);
        return ResponseEntity.ok(rechargeService.getAllRecharges(search));
    }

    private void requireAdmin(HttpServletRequest request) {
        TokenService.TokenClaims claims = (TokenService.TokenClaims) request.getAttribute(AuthInterceptor.ATTR_CLAIMS);
        if (claims == null || !"ADMIN".equals(claims.role())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Administrator access required.");
        }
    }
}
