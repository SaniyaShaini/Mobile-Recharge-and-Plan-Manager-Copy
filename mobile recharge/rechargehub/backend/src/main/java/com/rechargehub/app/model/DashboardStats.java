package com.rechargehub.app.model;

import java.math.BigDecimal;

public class DashboardStats {
    private long totalSubscribers;
    private long totalPlans;
    private long totalRecharges;
    private BigDecimal totalRechargeAmount;

    public DashboardStats() {}

    public DashboardStats(long totalSubscribers, long totalPlans, long totalRecharges, BigDecimal totalRechargeAmount) {
        this.totalSubscribers = totalSubscribers;
        this.totalPlans = totalPlans;
        this.totalRecharges = totalRecharges;
        this.totalRechargeAmount = totalRechargeAmount;
    }

    public long getTotalSubscribers() { return totalSubscribers; }
    public void setTotalSubscribers(long totalSubscribers) { this.totalSubscribers = totalSubscribers; }

    public long getTotalPlans() { return totalPlans; }
    public void setTotalPlans(long totalPlans) { this.totalPlans = totalPlans; }

    public long getTotalRecharges() { return totalRecharges; }
    public void setTotalRecharges(long totalRecharges) { this.totalRecharges = totalRecharges; }

    public BigDecimal getTotalRechargeAmount() { return totalRechargeAmount; }
    public void setTotalRechargeAmount(BigDecimal totalRechargeAmount) { this.totalRechargeAmount = totalRechargeAmount; }
}
