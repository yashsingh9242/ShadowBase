
# ShadowBase
## Zero-Downtime Schema Migration Sandbox

### Database & Kafka Infrastructure

This module provides the PostgreSQL database, Apache Kafka broker, and Debezium CDC integration for ShadowBase.

### Technology Stack
- PostgreSQL 16
- Apache Kafka 3.9.1
- Debezium PostgreSQL Connector 2.7.3.Final
- Docker Desktop
- Docker Compose

### Architecture

PostgreSQL → Debezium → Kafka

Database changes are captured using PostgreSQL logical replication and published to Kafka topics.

### Services and Ports

| Service | Host Port |
|---|---:|
| PostgreSQL | 5433 |
| Kafka | 9092 |
| Debezium REST API | 8083 |

### Database Configuration

- Database: shadowbase
- Username: shadowbase
- Password: Set `POSTGRES_PASSWORD` in your local `.env` file.

### Database Tables

**customers**
- id (Primary Key)
- name
- email
- created_at

**orders**
- id (Primary Key)
- customer_id (Foreign Key)
- amount
- status
- created_at

### Kafka Topics

- shadowbase.public.customers
- shadowbase.public.orders

### Setup

Create a `.env` file in the project root:

```env
POSTGRES_PASSWORD=your_local_password
```

Start all services:

```bash
docker compose up -d
```

Check container status:

```bash
docker compose ps
```

Check Debezium connector:

```bash
curl http://localhost:8083/connectors/shadowbase-postgres-connector/status
```

### CDC Verification

Insert a customer:

```bash
docker exec shadowbase-postgres psql -U shadowbase -d shadowbase -c "INSERT INTO customers (name,email) VALUES ('Alice','alice@example.com');"
```

Read customer events:

```bash
docker exec shadowbase-kafka /opt/kafka/bin/kafka-console-consumer.sh --bootstrap-server localhost:9092 --topic shadowbase.public.customers --from-beginning
```

### Stop Services

```bash
docker compose down
```

To remove containers and database volume (this deletes database data):

```bash
docker compose down -v
```

**Note:** Use local development credentials only. Never commit `.env` or production credentials.
