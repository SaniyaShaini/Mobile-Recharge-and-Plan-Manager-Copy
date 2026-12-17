package com.rechargehub.app.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

@Configuration
public class DatabaseConfig {

    @Value("${db.host:localhost}")
    private String host;

    @Value("${db.port:3306}")
    private String port;

    @Value("${db.name:recharge_manager}")
    private String databaseName;

    @Value("${db.username:root}")
    private String username;

    @Value("${db.password:}")
    private String password;

    public String getJdbcUrl() {
        return String.format(
            "jdbc:mysql://%s:%s/%s?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC",
            host, port, databaseName
        );
    }

    public Connection getConnection() throws SQLException {
        try {
            Class.forName("com.mysql.cj.jdbc.Driver");
        } catch (ClassNotFoundException ex) {
            throw new SQLException("MySQL Connector/J driver not found on classpath.", ex);
        }
        return DriverManager.getConnection(getJdbcUrl(), username, password);
    }

    @Bean
    public BCryptPasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(10);
    }
}
