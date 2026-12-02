# Digital Banking System

A microservices-based digital banking application built with **Java, Spring Boot, Apache Kafka, Redis, MySQL, and Docker**. The project demonstrates backend engineering concepts such as distributed transactions, event-driven communication, service-to-service authentication, fraud detection, and payment gateway integration.

## Architecture

The application is divided into independently running Spring Boot microservices.

```mermaid
flowchart TD
    Client[Client / API Consumer] --> Gateway[API Gateway]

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

    Account --> MySQL[(MySQL)]
    Transaction --> MySQL
    Payment --> MySQL

    Fraud --> Redis[(Redis)]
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
├── account-service/
├── api-gateway/
├── fraud-detection-service/
├── notification-service/
├── payment-service/
├── transaction-service/
│
├── docker-compose.yml
├── .env.example
├── .gitignore
└── README.md
```

Each service is maintained as an independent Spring Boot application with its own Maven configuration.

## Getting Started

### Prerequisites

Install the following before running the project:

- Java 21
- Docker Desktop
- Git
- Postman
- Maven (or use the Maven Wrapper included in each service)

### 1. Clone the repository

```bash
git clone https://github.com/A-dev-prog/banking-system.git
cd banking-system
```

### 2. Configure environment variables

Create your local environment file from the example:

```powershell
Copy-Item .env.example .env
```

Update `.env` with your own local configuration and credentials.

**Important:** Never commit your `.env` file or expose API keys, passwords, database credentials, or other secrets.

### 3. Start infrastructure

From the project root, run:

```bash
docker compose up -d
```

This starts the infrastructure services configured in `docker-compose.yml`.

### 4. Run the microservices

Open a separate terminal for each service.

For example, to run Account Service:

```powershell
cd account-service
.\mvnw spring-boot:run
```

Repeat for the other services using their respective directories.

Ensure the required environment variables and infrastructure services are configured before starting the applications.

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

- React frontend with a responsive banking dashboard.
- Cloud deployment.
- CI/CD pipeline.
- Centralized logging and monitoring.
- Additional automated integration tests.

## Author

**Abhish Tarhekar**

- GitHub: [A-dev-prog](https://github.com/A-dev-prog)
- Project Repository: [Digital Banking System](https://github.com/A-dev-prog/banking-system)

---

*This project is developed for learning, portfolio demonstration, and understanding real-world backend microservices architecture. It is not intended for handling real customer funds.*