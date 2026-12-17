package com.rechargehub.app.service;

import com.rechargehub.app.dao.SubscriberDao;
import com.rechargehub.app.model.ApiException;
import com.rechargehub.app.model.Subscriber;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.sql.SQLException;
import java.util.List;
import java.util.Set;
import java.util.regex.Pattern;

@Service
public class SubscriberService {

    private static final Pattern MOBILE_PATTERN = Pattern.compile("^[6-9]\\d{9}$");
    private static final Set<String> VALID_STATUSES = Set.of("ACTIVE", "INACTIVE", "SUSPENDED");

    private final SubscriberDao subscriberDao;

    public SubscriberService(SubscriberDao subscriberDao) {
        this.subscriberDao = subscriberDao;
    }

    public List<Subscriber> getAllSubscribers(String search) {
        try {
            return subscriberDao.findAll(search);
        } catch (SQLException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to load subscribers from database.");
        }
    }

    public Subscriber getSubscriberById(int id) {
        try {
            return subscriberDao.findById(id)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Subscriber not found."));
        } catch (SQLException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to retrieve subscriber.");
        }
    }

    public Subscriber updateSubscriber(int id, String fullName, String mobileNumber, String status) {
        String cleanName = fullName == null ? "" : fullName.trim();
        String cleanMobile = mobileNumber == null ? "" : mobileNumber.trim();
        String cleanStatus = status == null ? "ACTIVE" : status.trim().toUpperCase();

        if (cleanName.length() < 2) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Full name must be at least 2 characters.");
        }
        if (!MOBILE_PATTERN.matcher(cleanMobile).matches()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Mobile number must be a valid 10-digit number.");
        }
        if (!VALID_STATUSES.contains(cleanStatus)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Status must be ACTIVE, INACTIVE, or SUSPENDED.");
        }

        try {
            Subscriber existing = subscriberDao.findById(id)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Subscriber not found."));

            if (!existing.getMobileNumber().equals(cleanMobile) && subscriberDao.findByMobileNumber(cleanMobile).isPresent()) {
                throw new ApiException(HttpStatus.CONFLICT, "Mobile number is already assigned to another subscriber.");
            }

            subscriberDao.update(id, cleanName, cleanMobile, cleanStatus);
            return getSubscriberById(id);
        } catch (SQLException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to update subscriber.");
        }
    }

    public void deleteSubscriber(int id) {
        try {
            boolean deleted = subscriberDao.deleteById(id);
            if (!deleted) {
                throw new ApiException(HttpStatus.NOT_FOUND, "Subscriber not found.");
            }
        } catch (SQLException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to delete subscriber.");
        }
    }
}
