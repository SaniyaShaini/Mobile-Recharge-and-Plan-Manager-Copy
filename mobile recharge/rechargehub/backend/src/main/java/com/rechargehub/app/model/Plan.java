package com.rechargehub.app.model;

import java.math.BigDecimal;

public class Plan {
    private int planId;
    private String planName;
    private BigDecimal price;
    private int validityDays;
    private String dataLimit;
    private String callingBenefits;
    private String smsBenefits;
    private String category;
    private String description;
    private String status;

    public Plan() {}

    public int getPlanId() { return planId; }
    public void setPlanId(int planId) { this.planId = planId; }

    public String getPlanName() { return planName; }
    public void setPlanName(String planName) { this.planName = planName; }

    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal price) { this.price = price; }

    public int getValidityDays() { return validityDays; }
    public void setValidityDays(int validityDays) { this.validityDays = validityDays; }

    public String getDataLimit() { return dataLimit; }
    public void setDataLimit(String dataLimit) { this.dataLimit = dataLimit; }

    public String getCallingBenefits() { return callingBenefits; }
    public void setCallingBenefits(String callingBenefits) { this.callingBenefits = callingBenefits; }

    public String getSmsBenefits() { return smsBenefits; }
    public void setSmsBenefits(String smsBenefits) { this.smsBenefits = smsBenefits; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
