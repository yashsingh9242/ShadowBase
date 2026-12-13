
CREATE TABLE migrations (
    id UUID PRIMARY KEY,

    connection_id UUID NOT NULL,

    name VARCHAR(150) NOT NULL,
    migration_version VARCHAR(50) NOT NULL,
    description VARCHAR(500),

    sql_script TEXT NOT NULL,

    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',

    execution_logs TEXT,
    error_message TEXT,

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    executed_at TIMESTAMP,
    execution_time_ms BIGINT,

    CONSTRAINT fk_migration_connection
        FOREIGN KEY (connection_id)
        REFERENCES database_connections(id)
        ON DELETE CASCADE,

    CONSTRAINT uq_migration_connection_version
        UNIQUE (connection_id, migration_version),

    CONSTRAINT chk_migration_status
        CHECK (status IN ('DRAFT', 'RUNNING', 'SUCCESS', 'FAILED'))
);

CREATE INDEX idx_migrations_connection_id
ON migrations(connection_id);

CREATE INDEX idx_migrations_created_at
ON migrations(created_at);
