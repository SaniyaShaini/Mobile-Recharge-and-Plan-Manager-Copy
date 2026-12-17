package com.rechargehub.app.service;

import com.rechargehub.app.dao.PlanDao;
import com.rechargehub.app.model.ApiException;
import com.rechargehub.app.model.Plan;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.sql.SQLException;
import java.util.List;
import java.util.Set;

@Service
public class PlanService {

    private static final Set<String> VALID_CATEGORIES = Set.of(
            "Popular Plans", "Unlimited Plans", "Data Plans", "Long Validity Plans"
    );

    private final PlanDao planDao;

    public PlanService(PlanDao planDao) {
        this.planDao = planDao;
    }

    public List<Plan> getPlans(String category, boolean activeOnly) {
        try {
            return planDao.findAll(category, activeOnly);
        } catch (SQLException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to load recharge plans.");
        }
    }

    public Plan getPlanById(int planId) {
        try {
            return planDao.findById(planId)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Recharge plan not found."));
        } catch (SQLException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to retrieve recharge plan.");
        }
    }

    public Plan createPlan(Plan input) {
        validatePlan(input);
        try {
            return planDao.insert(input);
        } catch (SQLException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to create recharge plan.");
        }
    }

    public Plan updatePlan(int planId, Plan input) {
        validatePlan(input);
        try {
            boolean updated = planDao.update(planId, input);
            if (!updated) {
                throw new ApiException(HttpStatus.NOT_FOUND, "Recharge plan not found.");
            }
            return getPlanById(planId);
        } catch (SQLException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to update recharge plan.");
        }
    }

    public void deletePlan(int planId) {
        try {
            boolean deleted = planDao.deleteById(planId);
            if (!deleted) {
                throw new ApiException(HttpStatus.NOT_FOUND, "Recharge plan not found.");
            }
        } catch (SQLException ex) {
            throw new ApiException(HttpStatus.CONFLICT, "Cannot delete plan because recharge transactions reference it. Mark it INACTIVE instead.");
        }
    }

    private void validatePlan(Plan plan) {
        if (plan.getPlanName() == null || plan.getPlanName().isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Plan name is required.");
        }
        if (plan.getPrice() == null || plan.getPrice().compareTo(BigDecimal.ZERO) <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Plan price must be greater than zero.");
        }
        if (plan.getValidityDays() <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Validity days must be greater than zero.");
        }
        if (plan.getDataLimit() == null || plan.getDataLimit().isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Data limit is required.");
        }
        if (plan.getCallingBenefits() == null || plan.getCallingBenefits().isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Calling benefits are required.");
        }
        if (plan.getSmsBenefits() == null || plan.getSmsBenefits().isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "SMS benefits are required.");
        }
        if (plan.getCategory() == null || !VALID_CATEGORIES.contains(plan.getCategory().trim())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Category must be Popular Plans, Unlimited Plans, Data Plans, or Long Validity Plans.");
        }
        if (plan.getDescription() == null || plan.getDescription().isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Plan description is required.");
        }
        String status = plan.getStatus() == null ? "ACTIVE" : plan.getStatus().trim().toUpperCase();
        if (!"ACTIVE".equals(status) && !"INACTIVE".equals(status)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Status must be ACTIVE or INACTIVE.");
        }
        plan.setStatus(status);
        plan.setPlanName(plan.getPlanName().trim());
        plan.setCategory(plan.getCategory().trim());
    }
}
