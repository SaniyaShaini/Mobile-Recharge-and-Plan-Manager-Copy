package com.rechargehub.app.controller;

import com.rechargehub.app.config.AuthInterceptor;
import com.rechargehub.app.config.TokenService;
import com.rechargehub.app.model.ApiException;
import com.rechargehub.app.model.Plan;
import com.rechargehub.app.service.PlanService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/plans")
public class PlanController {

    private final PlanService planService;

    public PlanController(PlanService planService) {
        this.planService = planService;
    }

    @GetMapping
    public ResponseEntity<List<Plan>> getPlans(
            HttpServletRequest request,
            @RequestParam(required = false) String category,
            @RequestParam(defaultValue = "false") boolean includeInactive) {
        TokenService.TokenClaims claims = (TokenService.TokenClaims) request.getAttribute(AuthInterceptor.ATTR_CLAIMS);
        boolean isAdmin = claims != null && "ADMIN".equals(claims.role());
        boolean activeOnly = !(includeInactive && isAdmin);
        return ResponseEntity.ok(planService.getPlans(category, activeOnly));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Plan> getPlanById(@PathVariable int id) {
        return ResponseEntity.ok(planService.getPlanById(id));
    }

    @PostMapping
    public ResponseEntity<Plan> createPlan(HttpServletRequest request, @RequestBody Plan plan) {
        requireAdmin(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(planService.createPlan(plan));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Plan> updatePlan(
            HttpServletRequest request,
            @PathVariable int id,
            @RequestBody Plan plan) {
        requireAdmin(request);
        return ResponseEntity.ok(planService.updatePlan(id, plan));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> deletePlan(HttpServletRequest request, @PathVariable int id) {
        requireAdmin(request);
        planService.deletePlan(id);
        return ResponseEntity.ok(Map.of("message", "Recharge plan deleted successfully."));
    }

    private void requireAdmin(HttpServletRequest request) {
        TokenService.TokenClaims claims = (TokenService.TokenClaims) request.getAttribute(AuthInterceptor.ATTR_CLAIMS);
        if (claims == null || !"ADMIN".equals(claims.role())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Administrator access required.");
        }
    }
}
