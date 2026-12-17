package com.rechargehub.app.dao;

import com.rechargehub.app.config.DatabaseConfig;
import com.rechargehub.app.model.Recharge;
import org.springframework.stereotype.Repository;

import java.sql.*;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Repository
public class RechargeDao {

    private final DatabaseConfig databaseConfig;

    public RechargeDao(DatabaseConfig databaseConfig) {
        this.databaseConfig = databaseConfig;
    }

    public Recharge insertWithTransaction(Recharge recharge) throws SQLException {
        String markPreviousExpiredSql =
                "UPDATE recharges SET recharge_status = 'COMPLETED' " +
                "WHERE subscriber_id = ? AND mobile_number = ? AND recharge_status = 'ACTIVE'";

        String insertSql =
                "INSERT INTO recharges (subscriber_id, plan_id, mobile_number, recharge_amount, " +
                "recharge_date, expiry_date, payment_method, payment_status, recharge_status) " +
                "VALUES (?, ?, ?, ?, NOW(), ?, ?, ?, ?)";

        try (Connection conn = databaseConfig.getConnection()) {
            conn.setAutoCommit(false);
            try {
                try (PreparedStatement expirePs = conn.prepareStatement(markPreviousExpiredSql)) {
                    expirePs.setInt(1, recharge.getSubscriberId());
                    expirePs.setString(2, recharge.getMobileNumber());
                    expirePs.executeUpdate();
                }

                try (PreparedStatement insertPs = conn.prepareStatement(insertSql, Statement.RETURN_GENERATED_KEYS)) {
                    insertPs.setInt(1, recharge.getSubscriberId());
                    insertPs.setInt(2, recharge.getPlanId());
                    insertPs.setString(3, recharge.getMobileNumber());
                    insertPs.setBigDecimal(4, recharge.getRechargeAmount());
                    insertPs.setDate(5, Date.valueOf(recharge.getExpiryDate()));
                    insertPs.setString(6, recharge.getPaymentMethod());
                    insertPs.setString(7, recharge.getPaymentStatus());
                    insertPs.setString(8, recharge.getRechargeStatus());
                    insertPs.executeUpdate();

                    try (ResultSet keys = insertPs.getGeneratedKeys()) {
                        if (keys.next()) {
                            recharge.setRechargeId(keys.getInt(1));
                        } else {
                            throw new SQLException("Failed to create recharge record, no ID returned.");
                        }
                    }
                }

                conn.commit();
                return findById(recharge.getRechargeId()).orElse(recharge);
            } catch (SQLException ex) {
                conn.rollback();
                throw ex;
            } finally {
                conn.setAutoCommit(true);
            }
        }
    }

    public Optional<Recharge> findById(int rechargeId) throws SQLException {
        String sql =
                "SELECT r.recharge_id, r.subscriber_id, r.plan_id, r.mobile_number, r.recharge_amount, " +
                "r.recharge_date, r.expiry_date, r.payment_method, r.payment_status, r.recharge_status, " +
                "p.plan_name, s.full_name AS subscriber_name " +
                "FROM recharges r " +
                "INNER JOIN plans p ON r.plan_id = p.plan_id " +
                "INNER JOIN subscribers s ON r.subscriber_id = s.subscriber_id " +
                "WHERE r.recharge_id = ?";

        try (Connection conn = databaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, rechargeId);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return Optional.of(mapRow(rs));
                }
            }
        }
        return Optional.empty();
    }

    public List<Recharge> findBySubscriberId(int subscriberId) throws SQLException {
        List<Recharge> list = new ArrayList<>();
        String sql =
                "SELECT r.recharge_id, r.subscriber_id, r.plan_id, r.mobile_number, r.recharge_amount, " +
                "r.recharge_date, r.expiry_date, r.payment_method, r.payment_status, r.recharge_status, " +
                "p.plan_name, s.full_name AS subscriber_name " +
                "FROM recharges r " +
                "INNER JOIN plans p ON r.plan_id = p.plan_id " +
                "INNER JOIN subscribers s ON r.subscriber_id = s.subscriber_id " +
                "WHERE r.subscriber_id = ? " +
                "ORDER BY r.recharge_date DESC, r.recharge_id DESC";

        try (Connection conn = databaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, subscriberId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    list.add(mapRow(rs));
                }
            }
        }
        return list;
    }

    public List<Recharge> findAll(String search) throws SQLException {
        List<Recharge> list = new ArrayList<>();
        boolean hasSearch = search != null && !search.isBlank();
        String sql =
                "SELECT r.recharge_id, r.subscriber_id, r.plan_id, r.mobile_number, r.recharge_amount, " +
                "r.recharge_date, r.expiry_date, r.payment_method, r.payment_status, r.recharge_status, " +
                "p.plan_name, s.full_name AS subscriber_name " +
                "FROM recharges r " +
                "INNER JOIN plans p ON r.plan_id = p.plan_id " +
                "INNER JOIN subscribers s ON r.subscriber_id = s.subscriber_id " +
                (hasSearch
                    ? "WHERE r.mobile_number LIKE ? OR p.plan_name LIKE ? OR s.full_name LIKE ? OR CAST(r.recharge_id AS CHAR) LIKE ? "
                    : "") +
                "ORDER BY r.recharge_date DESC, r.recharge_id DESC";

        try (Connection conn = databaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            if (hasSearch) {
                String pattern = "%" + search.trim() + "%";
                ps.setString(1, pattern);
                ps.setString(2, pattern);
                ps.setString(3, pattern);
                ps.setString(4, pattern);
            }
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    list.add(mapRow(rs));
                }
            }
        }
        return list;
    }

    private Recharge mapRow(ResultSet rs) throws SQLException {
        Recharge r = new Recharge();
        r.setRechargeId(rs.getInt("recharge_id"));
        r.setSubscriberId(rs.getInt("subscriber_id"));
        r.setPlanId(rs.getInt("plan_id"));
        r.setMobileNumber(rs.getString("mobile_number"));
        r.setRechargeAmount(rs.getBigDecimal("recharge_amount"));
        Timestamp ts = rs.getTimestamp("recharge_date");
        r.setRechargeDate(ts != null ? ts.toLocalDateTime().toString() : "");
        Date exp = rs.getDate("expiry_date");
        r.setExpiryDate(exp != null ? exp.toLocalDate().toString() : "");
        r.setPaymentMethod(rs.getString("payment_method"));
        r.setPaymentStatus(rs.getString("payment_status"));
        r.setRechargeStatus(rs.getString("recharge_status"));
        r.setPlanName(rs.getString("plan_name"));
        r.setSubscriberName(rs.getString("subscriber_name"));
        return r;
    }
}
