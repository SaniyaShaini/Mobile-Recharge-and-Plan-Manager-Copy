package com.rechargehub.app.service;

import com.rechargehub.app.dao.PlanDao;
import com.rechargehub.app.dao.RechargeDao;
import com.rechargehub.app.dao.SubscriberDao;
import com.rechargehub.app.model.ApiException;
import com.rechargehub.app.model.Plan;
import com.rechargehub.app.model.Recharge;
import com.rechargehub.app.model.Subscriber;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.sql.SQLException;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.regex.Pattern;

@Service
public class RechargeService {

    private static final Pattern MOBILE_PATTERN = Pattern.compile("^[6-9]\\d{9}$");
    private static final Set<String> VALID_PAYMENT_METHODS = Set.of(
            "UPI (Academic Demo)", "Debit Card (Simulated)", "Credit Card (Simulated)", "Net Banking (Simulated)", "Campus Wallet (Demo)"
    );

    private final RechargeDao rechargeDao;
    private final SubscriberDao subscriberDao;
    private final PlanDao planDao;

    public RechargeService(RechargeDao rechargeDao, SubscriberDao subscriberDao, PlanDao planDao) {
        this.rechargeDao = rechargeDao;
        this.subscriberDao = subscriberDao;
        this.planDao = planDao;
    }

    public Recharge processRecharge(int subscriberId, int planId, String mobileNumber, String paymentMethod) {
        String cleanMobile = mobileNumber == null ? "" : mobileNumber.trim();
        String cleanMethod = paymentMethod == null ? "" : paymentMethod.trim();

        if (!MOBILE_PATTERN.matcher(cleanMobile).matches()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please provide a valid 10-digit mobile number.");
        }
        if (!VALID_PAYMENT_METHODS.contains(cleanMethod)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please select a valid simulated payment method.");
        }

        try {
            Subscriber subscriber = subscriberDao.findById(subscriberId)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Subscriber account not found."));
            if (!"ACTIVE".equalsIgnoreCase(subscriber.getStatus())) {
                throw new ApiException(HttpStatus.FORBIDDEN, "Subscriber account must be ACTIVE to perform a recharge.");
            }

            Plan plan = planDao.findById(planId)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Selected recharge plan not found."));
            if (!"ACTIVE".equalsIgnoreCase(plan.getStatus())) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Selected recharge plan is no longer active.");
            }

            Recharge recharge = new Recharge();
            recharge.setSubscriberId(subscriberId);
            recharge.setPlanId(planId);
            recharge.setMobileNumber(cleanMobile);
            recharge.setRechargeAmount(plan.getPrice());
            recharge.setExpiryDate(LocalDate.now().plusDays(plan.getValidityDays()).toString());
            recharge.setPaymentMethod(cleanMethod);
            recharge.setPaymentStatus("PAID");
            recharge.setRechargeStatus("ACTIVE");

            return rechargeDao.insertWithTransaction(recharge);
        } catch (SQLException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to save recharge transaction.");
        }
    }

    public List<Recharge> getHistoryBySubscriber(int subscriberId) {
        try {
            return rechargeDao.findBySubscriberId(subscriberId);
        } catch (SQLException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to fetch recharge history.");
        }
    }

    public Recharge getRechargeById(int rechargeId) {
        try {
            return rechargeDao.findById(rechargeId)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Recharge transaction not found."));
        } catch (SQLException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to retrieve recharge transaction.");
        }
    }

    public List<Recharge> getAllRecharges(String search) {
        try {
            return rechargeDao.findAll(search);
        } catch (SQLException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to load recharge transactions.");
        }
    }
}
