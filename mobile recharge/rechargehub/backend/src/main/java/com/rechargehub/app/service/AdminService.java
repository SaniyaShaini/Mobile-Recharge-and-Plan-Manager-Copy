package com.rechargehub.app.service;

import com.rechargehub.app.dao.AdminDao;
import com.rechargehub.app.model.ApiException;
import com.rechargehub.app.model.DashboardStats;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.sql.SQLException;

@Service
public class AdminService {

    private final AdminDao adminDao;

    public AdminService(AdminDao adminDao) {
        this.adminDao = adminDao;
    }

    public DashboardStats getDashboardStats() {
        try {
            return adminDao.getDashboardStats();
        } catch (SQLException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to compute dashboard statistics.");
        }
    }
}
