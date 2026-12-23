# Digital Banking System

A microservices-based digital banking application built with **Java, Spring Boot, Apache Kafka, Redis, MySQL, and Docker**. The project demonstrates backend engineering concepts such as distributed transactions, event-driven communication, service-to-service authentication, fraud detection, and payment gateway integration.

## Architecture

The application is divided into independently running Spring Boot microservices.

```mermaid

flowchart TD
    User[User] --> Frontend[React Frontend]
    Client[External API Consumer] --> Gateway[API Gateway]

    Frontend --> Gateway
    Frontend -. Authentication .-> Keycloak[Keycloak]

    Gateway -. JWT Validation .-> Keycloak

    Gateway --> Account[Account Service]
    Gateway --> Transaction[Transaction Service]
    Gateway --> Payment[Payment Service]

    Transaction --> Fraud[Fraud Detection Service]
    Transaction --> Account

    Payment --> Account

    Transaction <--> Kafka[(Apache Kafka)]
    Payment <--> Kafka
    Account <--> Kafka
    Fraud <--> Kafka
    Notification[Notification Service] <--> Kafka

    Account --> AccountDB[(Account Database)]
    Transaction --> TransactionDB[(Transaction Database)]
    Payment --> PaymentDB[(Payment Database)]
    Notification --> NotificationDB[(Notification Database)]

    Gateway --> Redis[(Redis)]
    Fraud --> Redis
    Transaction --> Redis

```

## Microservices

| Service | Port | Responsibility |
|---|---:|---|
| API Gateway | 8080 | Central entry point and request routing |
| Account Service | 8081 | Account creation and balance management |
| Fraud Detection Service | 8082 | Transaction risk checks |
| Payment Service | 8083 | Payment order creation and Razorpay webhook handling |
| Transaction Service | 8084 | Money transfers and transaction orchestration |
| Notification Service | 8085 | Email notifications through Kafka events |

## Key Features

- **Account Management:** Create and manage savings and current accounts.
- **Money Transfers:** Transfer funds between accounts through the transaction workflow.
- **Distributed Transaction Handling:** Saga-style debit and credit coordination.
- **Fraud Detection:** Identify suspicious transactions using configurable rules.
- **OTP Verification:** Verify sensitive transactions using time-limited OTPs.
- **Payment Integration:** Integrate Razorpay for payment processing.
- **Event-Driven Architecture:** Use Apache Kafka for asynchronous communication between services.
- **Idempotent Processing:** Prevent duplicate account credits when an event is delivered more than once.
- **Email Notifications:** Send transaction and payment notifications using Spring Mail.
- **API Gateway:** Centralized routing and Redis-based request rate limiting.
- **Security:** JWT-based authentication and OAuth2 client-credentials authentication for service-to-service communication using Keycloak.

## Technology Stack

| Category | Technologies |
|---|---|
| Language | Java 21 |
| Backend | Spring Boot, Spring Web |
| Microservices | Spring Cloud Gateway, OpenFeign |
| Security | Spring Security, OAuth2, JWT, Keycloak |
| Database | MySQL |
| Caching | Redis |
| Messaging | Apache Kafka |
| Payment Gateway | Razorpay |
| Email | Spring Boot Mail / Gmail SMTP |
| Containerization | Docker, Docker Compose |
| Build Tool | Maven |
| API Testing | Postman |
| Version Control | Git, GitHub |

## Project Structure

```text
banking-system/
│
├── .github/                    # Development tool configuration
│
├── account-service/            # Account management and balance operations
├── api-gateway/                # Central API gateway and request routing
├── fraud-detection-service/    # Transaction fraud detection
├── notification-service/       # Email notifications
├── payment-service/            # Razorpay payment integration
├── transaction-service/        # Money transfer orchestration
│
├── banking-frontend/           # React banking dashboard
├── keycloak/                   # Keycloak configuration and custom theme
│
├── docker-compose.yml          # Local infrastructure configuration
├── docker-compose.prod.yml     # Application deployment configuration
├── banking-schema.sql          # Database schema reference
│
├── .env.example                # Environment variable template
├── .gitignore
└── README.md
```

Each service is maintained as an independent Spring Boot application with its own Maven configuration.


## Getting Started

### Prerequisites

Install the following:

- Git
- Docker Desktop (with the Linux container engine enabled)
- MySQL 8
- Postman (optional, for API testing)

### 1. Clone the repository

```powershell
git clone https://github.com/A-dev-prog/banking-system.git
cd banking-system
```

### 2. Configure environment variables

Create your local environment file:

```powershell
Copy-Item .env.example .env
```

Update `.env` with your configuration:

- MySQL connection URLs, username, and password.
- Keycloak administrator credentials and URLs.
- Razorpay API keys and webhook secret.
- OAuth2 client secrets for internal service communication.
- SMTP credentials for email notifications.

**Database configuration:** MySQL is external to the Docker Compose files. Create the required databases before starting the application. Configure the database URLs to use a hostname and port reachable from Docker containers (for example, `host.docker.internal` when MySQL runs on the Windows host).

**Security:** Never commit `.env` or expose API keys, passwords, database credentials, or other secrets.

### 3. Start infrastructure services

Run from the project root:

```powershell
docker compose up -d
```

This starts:

- Apache Kafka and Zookeeper
- Redis
- Keycloak

MySQL must be running separately.

### 4. Build backend Docker images

Build the six backend service images from the project root:

```powershell
docker build -t banking-account-service:latest ./account-service
docker build -t banking-fraud-service:latest ./fraud-detection-service
docker build -t banking-transaction-service:latest ./transaction-service
docker build -t banking-payment-service:latest ./payment-service
docker build -t banking-notification-service:latest ./notification-service
docker build -t banking-api-gateway:latest ./api-gateway
```

### 5. Start the application

Once infrastructure, MySQL, environment variables, and backend images are ready, run:

```powershell
docker compose -f docker-compose.prod.yml up -d --build
```

This starts the backend microservices and builds and starts the React frontend.

### 6. Access the application

| Component | URL |
|---|---|
| React Frontend | http://localhost:3000 |
| API Gateway | http://localhost:8080 |
| Keycloak | http://localhost:8180 |

Configure the required Keycloak realm, frontend client, and service clients before using authenticated application features.

### 7. Verify running containers

```powershell
docker compose ps
docker compose -f docker-compose.prod.yml ps
```

To view application logs:

```powershell
docker compose -f docker-compose.prod.yml logs -f
```

**Note:** The production Compose configuration uses prebuilt backend images and an external MySQL database. The infrastructure and application Compose files are started separately.


## Example Workflows

### Money Transfer

1. Client sends a transfer request through API Gateway.
2. Transaction Service validates the request and coordinates the transfer.
3. Fraud Detection Service evaluates transaction risk.
4. OTP verification is performed when required.
5. Account Service processes debit and credit operations.
6. Kafka publishes transaction events.
7. Notification Service consumes events and sends email notifications.

### Payment Processing

1. Client requests a payment order.
2. Payment Service creates a Razorpay order.
3. Customer completes the payment through Razorpay Checkout.
4. Razorpay sends a webhook to Payment Service.
5. Payment Service verifies the webhook signature.
6. A payment event is published through Kafka.
7. Account Service processes the credit.
8. Notification Service sends a payment confirmation email.

## Security Considerations

- JWT validation through Spring Security Resource Server.
- Keycloak-based OAuth2 service-to-service authentication.
- Razorpay webhook signature verification.
- Environment-based configuration for sensitive credentials.
- Redis-based API Gateway rate limiting.
- Idempotent handling of account credit events.

## Future Improvements

- Cloud deployment with managed infrastructure.
- CI/CD pipeline for automated testing and deployment.
- Centralized logging, monitoring, and distributed tracing.
- Expanded automated integration and end-to-end test coverage.
- Improved observability and operational health dashboards.

## Author

**Abhish Tarhekar**

- GitHub: [A-dev-prog](https://github.com/A-dev-prog)
- Project Repository: [Digital Banking System](https://github.com/A-dev-prog/banking-system)

---

*This project is developed for learning, portfolio demonstration, and understanding real-world backend microservices architecture. It is not intended for handling real customer funds.*