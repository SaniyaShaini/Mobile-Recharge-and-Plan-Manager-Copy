# Mobile Recharge and Plan Manager (RechargeHub)

Full-stack college academic project built with **React + Vite (TypeScript)**, **Java 17 + Spring Boot + Pure JDBC**, and **MySQL 8.0**.

---

## Project Structure

```text
rechargehub/
├── database/
│   ├── schema.sql          # Creates recharge_manager DB and subscriber, plans, recharge tables
│   └── sample_data.sql     # Seeds 8 sample mobile recharge plans
├── backend/
│   ├── pom.xml             # Maven config (Spring Web, JDBC, BCrypt, MySQL Connector/J)
│   └── src/main/
│       ├── java/com/rechargehub/app/
│       │   ├── config/     # DatabaseConfig (JDBC), CorsConfig, TokenService, AuthInterceptor
│       │   ├── controller/ # Auth, Subscriber, Plan, Recharge, Admin REST controllers
│       │   ├── dao/        # Pure JDBC PreparedStatement & transaction DAOs
│       │   ├── model/      # Subscriber, Plan, Recharge, DashboardStats, ApiException
│       │   └── service/    # Validation, BCrypt hashing, and business rules
│       └── resources/
│           └── application.properties
└── frontend/
    ├── src/
    │   ├── components/
    │   ├── context/
    │   ├── pages/
    │   ├── services/
    │   ├── types/
    │   └── assets/
    ├── public/
    └── package.json
```

---

## Running the Project in Visual Studio Code

### 1. Execute SQL Scripts in MySQL Workbench
1. Open **MySQL Workbench** and connect to your local MySQL 8.0 server (`localhost:3306`).
2. Open `rechargehub/database/schema.sql` (`File -> Open SQL Script`) and click the lightning icon (**Execute**) to create the `recharge_manager` database and the `subscriber`, `plans`, `recharge`, and `admin_credentials` tables.
3. Open `rechargehub/database/sample_data.sql` and execute it to insert sample recharge plans into the `plans` table.
4. Verify by running:
   ```sql
   USE recharge_manager;
   SHOW TABLES;
   SELECT * FROM plans;
   ```

### 2. Configure MySQL Username and Password
The Java backend reads database credentials from environment variables (`MYSQL_USERNAME`, `MYSQL_PASSWORD`) in `backend/src/main/resources/application.properties`:
- Default host/port/database: `localhost:3306/recharge_manager`
- Default username: `root`
- Set your MySQL password in the terminal before starting the backend:

**Windows (PowerShell):**
```powershell
$env:MYSQL_USERNAME="root"
$env:MYSQL_PASSWORD="your_mysql_password"
```

**macOS / Linux (Bash/Zsh):**
```bash
export MYSQL_USERNAME="root"
export MYSQL_PASSWORD="your_mysql_password"
```

### 3. Start the Java Spring Boot JDBC Backend
1. Open a terminal in VS Code inside `rechargehub/backend`.
2. Ensure **Java 17+** and **Maven** are installed (`java -version`, `mvn -version`).
3. Run:
   ```bash
   mvn spring-boot:run
   ```
4. The backend REST API will start on `http://localhost:8080`.

### 4. Install Frontend Dependencies & Start React Frontend
1. Open a second terminal in VS Code inside `rechargehub/frontend`.
2. Install packages:
   ```bash
   npm install
   ```
3. (Optional) Copy `.env.example` to `.env` (`VITE_API_BASE_URL=http://localhost:8080/api`).
4. Start the Vite dev server:
   ```bash
   npm run dev
   ```
5. Open `http://localhost:5173` in your browser.

### 5. First-Time Administrator Setup
1. Visit `http://localhost:5173/admin/login`.
2. On first run (when `ADMIN_PASSCODE` is not set and `admin_credentials` is empty), enter your chosen administrator email and password (minimum 8 characters) to initialize the Admin Console.
3. All subsequent admin logins verify against the BCrypt hash stored in MySQL.

### 6. Testing REST APIs (cURL / Postman)
- List active plans:
  ```bash
  curl http://localhost:8080/api/plans
  ```
- Register a new subscriber:
  ```bash
  curl -X POST http://localhost:8080/api/auth/register \
    -H "Content-Type: application/json" \
    -d '{"fullName":"Rohan Verma","email":"rohan@campus.edu","mobileNumber":"9876543210","password":"password123","confirmPassword":"password123"}'
  ```

### 7. Verifying Inserted Records in MySQL Workbench
After registering a subscriber, adding/updating a plan in MySQL Workbench or the Admin Console, or completing a recharge:
```sql
USE recharge_manager;
SELECT subscriber_id, full_name, email, mobile_number, status, registration_date FROM subscribers;
SELECT plan_id, plan_name, price, validity_days, category, status FROM plans;
SELECT recharge_id, subscriber_id, plan_id, mobile_number, recharge_amount, payment_method, payment_status, recharge_status, expiry_date FROM recharges;
```
