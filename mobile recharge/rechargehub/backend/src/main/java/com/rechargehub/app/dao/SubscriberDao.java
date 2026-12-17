package com.rechargehub.app.dao;

import com.rechargehub.app.config.DatabaseConfig;
import com.rechargehub.app.model.Subscriber;
import org.springframework.stereotype.Repository;

import java.sql.*;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Repository
public class SubscriberDao {

    private final DatabaseConfig databaseConfig;

    public SubscriberDao(DatabaseConfig databaseConfig) {
        this.databaseConfig = databaseConfig;
    }

    public Subscriber insert(Subscriber subscriber) throws SQLException {
        String sql = "INSERT INTO subscribers (full_name, email, mobile_number, password, registration_date, status) " +
                     "VALUES (?, ?, ?, ?, NOW(), ?)";
        try (Connection conn = databaseConfig.getConnection()) {
            conn.setAutoCommit(false);
            try (PreparedStatement ps = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
                ps.setString(1, subscriber.getFullName());
                ps.setString(2, subscriber.getEmail());
                ps.setString(3, subscriber.getMobileNumber());
                ps.setString(4, subscriber.getPassword());
                ps.setString(5, subscriber.getStatus() != null ? subscriber.getStatus() : "ACTIVE");

                int rows = ps.executeUpdate();
                if (rows == 0) {
                    throw new SQLException("Creating subscriber failed, no rows affected.");
                }

                try (ResultSet keys = ps.getGeneratedKeys()) {
                    if (keys.next()) {
                        subscriber.setSubscriberId(keys.getInt(1));
                    } else {
                        throw new SQLException("Creating subscriber failed, no ID obtained.");
                    }
                }
                conn.commit();
                return findById(subscriber.getSubscriberId()).orElse(subscriber);
            } catch (SQLException ex) {
                conn.rollback();
                throw ex;
            } finally {
                conn.setAutoCommit(true);
            }
        }
    }

    public Optional<Subscriber> findById(int id) throws SQLException {
        String sql = "SELECT subscriber_id, full_name, email, mobile_number, password, registration_date, status " +
                     "FROM subscribers WHERE subscriber_id = ?";
        try (Connection conn = databaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return Optional.of(mapRow(rs));
                }
            }
        }
        return Optional.empty();
    }

    public Optional<Subscriber> findByEmail(String email) throws SQLException {
        String sql = "SELECT subscriber_id, full_name, email, mobile_number, password, registration_date, status " +
                     "FROM subscribers WHERE LOWER(email) = LOWER(?)";
        try (Connection conn = databaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, email);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return Optional.of(mapRow(rs));
                }
            }
        }
        return Optional.empty();
    }

    public Optional<Subscriber> findByMobileNumber(String mobileNumber) throws SQLException {
        String sql = "SELECT subscriber_id, full_name, email, mobile_number, password, registration_date, status " +
                     "FROM subscribers WHERE mobile_number = ?";
        try (Connection conn = databaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, mobileNumber);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return Optional.of(mapRow(rs));
                }
            }
        }
        return Optional.empty();
    }

    public List<Subscriber> findAll(String search) throws SQLException {
        List<Subscriber> results = new ArrayList<>();
        boolean hasSearch = search != null && !search.isBlank();
        String sql = hasSearch
                ? "SELECT subscriber_id, full_name, email, mobile_number, password, registration_date, status " +
                  "FROM subscribers WHERE full_name LIKE ? OR email LIKE ? OR mobile_number LIKE ? ORDER BY subscriber_id DESC"
                : "SELECT subscriber_id, full_name, email, mobile_number, password, registration_date, status " +
                  "FROM subscribers ORDER BY subscriber_id DESC";

        try (Connection conn = databaseConfig.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            if (hasSearch) {
                String pattern = "%" + search.trim() + "%";
                ps.setString(1, pattern);
                ps.setString(2, pattern);
                ps.setString(3, pattern);
            }
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    results.add(mapRow(rs));
                }
            }
        }
        return results;
    }

    public boolean update(int id, String fullName, String mobileNumber, String status) throws SQLException {
        String sql = "UPDATE subscribers SET full_name = ?, mobile_number = ?, status = ? WHERE subscriber_id = ?";
        try (Connection conn = databaseConfig.getConnection()) {
            conn.setAutoCommit(false);
            try (PreparedStatement ps = conn.prepareStatement(sql)) {
                ps.setString(1, fullName);
                ps.setString(2, mobileNumber);
                ps.setString(3, status);
                ps.setInt(4, id);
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

    public boolean updatePasswordByEmail(String email, String hashedPassword) throws SQLException {
        String sql = "UPDATE subscribers SET password = ? WHERE LOWER(email) = LOWER(?)";
        try (Connection conn = databaseConfig.getConnection()) {
            conn.setAutoCommit(false);
            try (PreparedStatement ps = conn.prepareStatement(sql)) {
                ps.setString(1, hashedPassword);
                ps.setString(2, email);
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

    public boolean deleteById(int id) throws SQLException {
        String sql = "DELETE FROM subscribers WHERE subscriber_id = ?";
        try (Connection conn = databaseConfig.getConnection()) {
            conn.setAutoCommit(false);
            try (PreparedStatement ps = conn.prepareStatement(sql)) {
                ps.setInt(1, id);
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

    private Subscriber mapRow(ResultSet rs) throws SQLException {
        Subscriber s = new Subscriber();
        s.setSubscriberId(rs.getInt("subscriber_id"));
        s.setFullName(rs.getString("full_name"));
        s.setEmail(rs.getString("email"));
        s.setMobileNumber(rs.getString("mobile_number"));
        s.setPassword(rs.getString("password"));
        Timestamp regTs = rs.getTimestamp("registration_date");
        s.setRegistrationDate(regTs != null ? regTs.toLocalDateTime().toString() : "");
        s.setStatus(rs.getString("status"));
        return s;
    }
}
