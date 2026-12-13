
CREATE TABLE application_settings (
    id BIGINT PRIMARY KEY,
    editor_theme VARCHAR(20) NOT NULL DEFAULT 'DARK',
    font_size INTEGER NOT NULL DEFAULT 14,
    tab_size INTEGER NOT NULL DEFAULT 4,
    word_wrap BOOLEAN NOT NULL DEFAULT TRUE,
    auto_save BOOLEAN NOT NULL DEFAULT TRUE,
    default_connection_id UUID,

    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_editor_theme
        CHECK (editor_theme IN ('DARK', 'LIGHT')),

    CONSTRAINT chk_font_size
        CHECK (font_size BETWEEN 10 AND 30),

    CONSTRAINT chk_tab_size
        CHECK (tab_size IN (2, 4, 8)),

    CONSTRAINT fk_settings_connection
        FOREIGN KEY (default_connection_id)
        REFERENCES database_connections(id)
        ON DELETE SET NULL
);

INSERT INTO application_settings (
    id,
    editor_theme,
    font_size,
    tab_size,
    word_wrap,
    auto_save
)
VALUES (1, 'DARK', 14, 4, TRUE, TRUE);
