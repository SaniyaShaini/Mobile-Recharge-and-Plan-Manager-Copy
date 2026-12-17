package com.rechargehub.app.dao;

import com.rechargehub.app.config.DatabaseConfig;
import com.rechargehub.app.model.Plan;
import org.springframework.stereotype.Repository;

import java.sql.*;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Repository
public class PlanDao {

    private final DatabaseConfig databaseConfig;

    public PlanDao(DatabaseConfig databaseConfig) {
        this.databaseConfig = databaseConfig;
    }

    public List<Plan> findAll(String category, boolean activeOnly) throws SQLException {
        List<Plan> plans = new ArrayList<>();
        StringBuilder sql = new StringBuilder(
            "SELECT plan_id, plan_name, price, validity_days, data_limit, calling_benefits, " +
            "sms_benefits, category, description, status FROM plans WHERE 1=1"
        );
        List<Object> params = new ArrayList<>();

        if (activeOnly) {
            sql.append(" AND status = 'ACTIVE'");
        }
        if (category != null && !category.isBlank() && !"ALL".equalsIgnoreCase(category)) {
            sql.append(" AND category = ?");
            params.add(category.trim());
        }
        sql.append(" ORDER BY price ASC, plan_id ASC");

        try (Connection conn = databaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql.toString())) {
            for (int i = 0; i < params.size(); i++) {
                ps.setObject(i + 1, params.get(i));
            }
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    plans.add(mapRow(rs));
                }
            }
        }
        return plans;
    }

    public Optional<Plan> findById(int planId) throws SQLException {
        String sql = "SELECT plan_id, plan_name, price, validity_days, data_limit, calling_benefits, " +
                     "sms_benefits, category, description, status FROM plans WHERE plan_id = ?";
        try (Connection conn = databaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, planId);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return Optional.of(mapRow(rs));
                }
            }
        }
        return Optional.empty();
    }

    public Plan insert(Plan plan) throws SQLException {
        String sql = "INSERT INTO plans (plan_name, price, validity_days, data_limit, calling_benefits, " +
                     "sms_benefits, category, description, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)";
        try (Connection conn = databaseConfig.getConnection()) {
            conn.setAutoCommit(false);
            try (PreparedStatement ps = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
                ps.setString(1, plan.getPlanName());
                ps.setBigDecimal(2, plan.getPrice());
                ps.setInt(3, plan.getValidityDays());
                ps.setString(4, plan.getDataLimit());
                ps.setString(5, plan.getCallingBenefits());
                ps.setString(6, plan.getSmsBenefits());
                ps.setString(7, plan.getCategory());
                ps.setString(8, plan.getDescription());
                ps.setString(9, plan.getStatus() != null ? plan.getStatus() : "ACTIVE");

                ps.executeUpdate();
                try (ResultSet keys = ps.getGeneratedKeys()) {
                    if (keys.next()) {
                        plan.setPlanId(keys.getInt(1));
                    } else {
                        throw new SQLException("Creating plan failed, no ID obtained.");
                    }
                }
                conn.commit();
                return findById(plan.getPlanId()).orElse(plan);
            } catch (SQLException ex) {
                conn.rollback();
                throw ex;
            } finally {
                conn.setAutoCommit(true);
            }
        }
    }

    public boolean update(int planId, Plan plan) throws SQLException {
        String sql = "UPDATE plans SET plan_name = ?, price = ?, validity_days = ?, data_limit = ?, " +
                     "calling_benefits = ?, sms_benefits = ?, category = ?, description = ?, status = ? " +
                     "WHERE plan_id = ?";
        try (Connection conn = databaseConfig.getConnection()) {
            conn.setAutoCommit(false);
            try (PreparedStatement ps = conn.prepareStatement(sql)) {
                ps.setString(1, plan.getPlanName());
                ps.setBigDecimal(2, plan.getPrice());
                ps.setInt(3, plan.getValidityDays());
                ps.setString(4, plan.getDataLimit());
                ps.setString(5, plan.getCallingBenefits());
                ps.setString(6, plan.getSmsBenefits());
                ps.setString(7, plan.getCategory());
                ps.setString(8, plan.getDescription());
                ps.setString(9, plan.getStatus() != null ? plan.getStatus() : "ACTIVE");
                ps.setInt(10, planId);

                int updated = ps.executeUpdate();
                conn.commit();
                return updated > 0;
            } catch (SQLException ex) {
                conn.rollback();
                throw ex;
            } finally {
                conn.setAutoCommit(true);
            }
        }
    }

    public boolean deleteById(int planId) throws SQLException {
        String sql = "DELETE FROM plans WHERE plan_id = ?";
        try (Connection conn = databaseConfig.getConnection()) {
            conn.setAutoCommit(false);
            try (PreparedStatement ps = conn.prepareStatement(sql)) {
                ps.setInt(1, planId);
                int deleted = ps.executeUpdate();
                conn.commit();
                return deleted > 0;
            } catch (SQLException ex) {
                conn.rollback();
                throw ex;
            } finally {
                conn.setAutoCommit(true);
            }
        }
    }

    private Plan mapRow(ResultSet rs) throws SQLException {
        Plan plan = new Plan();
        plan.setPlanId(rs.getInt("plan_id"));
        plan.setPlanName(rs.getString("plan_name"));
        plan.setPrice(rs.getBigDecimal("price"));
        plan.setValidityDays(rs.getInt("validity_days"));
        plan.setDataLimit(rs.getString("data_limit"));
        plan.setCallingBenefits(rs.getString("calling_benefits"));
        plan.setSmsBenefits(rs.getString("sms_benefits"));
        plan.setCategory(rs.getString("category"));
        plan.setDescription(rs.getString("description"));
        plan.setStatus(rs.getString("status"));
        return plan;
    }
}
