package com.rechargehub.app.model;

import java.math.BigDecimal;

public class Recharge {
    private int rechargeId;
    private int subscriberId;
    private int planId;
    private String mobileNumber;
    private BigDecimal rechargeAmount;
    private String rechargeDate;
    private String expiryDate;
    private String paymentMethod;
    private String paymentStatus;
    private String rechargeStatus;
    private String planName;
    private String subscriberName;

    public Recharge() {}

    public int getRechargeId() { return rechargeId; }
    public void setRechargeId(int rechargeId) { this.rechargeId = rechargeId; }

    public int getSubscriberId() { return subscriberId; }
    public void setSubscriberId(int subscriberId) { this.subscriberId = subscriberId; }

    public int getPlanId() { return planId; }
    public void setPlanId(int planId) { this.planId = planId; }

    public String getMobileNumber() { return mobileNumber; }
    public void setMobileNumber(String mobileNumber) { this.mobileNumber = mobileNumber; }

    public BigDecimal getRechargeAmount() { return rechargeAmount; }
    public void setRechargeAmount(BigDecimal rechargeAmount) { this.rechargeAmount = rechargeAmount; }

    public String getRechargeDate() { return rechargeDate; }
    public void setRechargeDate(String rechargeDate) { this.rechargeDate = rechargeDate; }

    public String getExpiryDate() { return expiryDate; }
    public void setExpiryDate(String expiryDate) { this.expiryDate = expiryDate; }

    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }

    public String getPaymentStatus() { return paymentStatus; }
    public void setPaymentStatus(String paymentStatus) { this.paymentStatus = paymentStatus; }

    public String getRechargeStatus() { return rechargeStatus; }
    public void setRechargeStatus(String rechargeStatus) { this.rechargeStatus = rechargeStatus; }

    public String getPlanName() { return planName; }
    public void setPlanName(String planName) { this.planName = planName; }

    public String getSubscriberName() { return subscriberName; }
    public void setSubscriberName(String subscriberName) { this.subscriberName = subscriberName; }
}
