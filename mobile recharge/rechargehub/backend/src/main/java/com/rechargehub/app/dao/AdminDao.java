package com.rechargehub.app.dao;

import com.rechargehub.app.config.DatabaseConfig;
import com.rechargehub.app.model.DashboardStats;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Optional;

@Repository
public class AdminDao {

    private final DatabaseConfig databaseConfig;

    public AdminDao(DatabaseConfig databaseConfig) {
        this.databaseConfig = databaseConfig;
    }

    public DashboardStats getDashboardStats() throws SQLException {
        String sql =
                "SELECT " +
                "  (SELECT COUNT(*) FROM subscribers) AS total_subscribers, " +
                "  (SELECT COUNT(*) FROM plans) AS total_plans, " +
                "  (SELECT COUNT(*) FROM recharges) AS total_recharges, " +
                "  (SELECT COALESCE(SUM(recharge_amount), 0.00) FROM recharges WHERE payment_status = 'PAID') AS total_amount";

        try (Connection conn = databaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            if (rs.next()) {
                return new DashboardStats(
                        rs.getLong("total_subscribers"),
                        rs.getLong("total_plans"),
                        rs.getLong("total_recharges"),
                        rs.getBigDecimal("total_amount") != null ? rs.getBigDecimal("total_amount") : BigDecimal.ZERO
                );
            }
        }
        return new DashboardStats(0, 0, 0, BigDecimal.ZERO);
    }

    public boolean hasAdminCredential() throws SQLException {
        String sql = "SELECT COUNT(*) FROM admin_credentials";
        try (Connection conn = databaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            if (rs.next()) {
                return rs.getInt(1) > 0;
            }
        }
        return false;
    }

    public Optional<String> findAdminHashByEmail(String email) throws SQLException {
        String sql = "SELECT password_hash FROM admin_credentials WHERE LOWER(admin_email) = LOWER(?)";
        try (Connection conn = databaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, email);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return Optional.of(rs.getString("password_hash"));
                }
            }
        }
        return Optional.empty();
    }

    public void createInitialAdmin(String email, String passwordHash) throws SQLException {
        String sql = "INSERT INTO admin_credentials (admin_email, password_hash) VALUES (?, ?)";
        try (Connection conn = databaseConfig.getConnection()) {
            conn.setAutoCommit(false);
            try (PreparedStatement ps = conn.prepareStatement(sql)) {
                ps.setString(1, email);
                ps.setString(2, passwordHash);
                ps.executeUpdate();
                conn.commit();
            } catch (SQLException ex) {
                conn.rollback();
                throw ex;
            } finally {
                conn.setAutoCommit(true);
            }
        }
    }
}
