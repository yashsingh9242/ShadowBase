
CREATE TABLE database_connections (
    id UUID PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    database_type VARCHAR(20) NOT NULL,
    host VARCHAR(255) NOT NULL,
    port INTEGER NOT NULL,
    database_name VARCHAR(100) NOT NULL,
    username VARCHAR(100) NOT NULL,
    encrypted_password TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_database_type
        CHECK (database_type IN ('POSTGRESQL', 'MYSQL')),

    CONSTRAINT chk_database_port
        CHECK (port BETWEEN 1 AND 65535)
);

CREATE INDEX idx_database_connections_created_at
ON database_connections(created_at);
