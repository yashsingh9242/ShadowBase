
package com.shadowbase.settings;

import java.time.LocalDateTime;
import java.util.UUID;

import jakarta.persistence.*;

@Entity
@Table(name = "application_settings")
public class Settings {

    @Id
    private Long id = 1L;

    @Column(name = "editor_theme", nullable = false, length = 20)
    private String editorTheme = "DARK";

    @Column(name = "font_size", nullable = false)
    private Integer fontSize = 14;

    @Column(name = "tab_size", nullable = false)
    private Integer tabSize = 4;

    @Column(name = "word_wrap", nullable = false)
    private Boolean wordWrap = true;

    @Column(name = "auto_save", nullable = false)
    private Boolean autoSave = true;

    @Column(name = "default_connection_id")
    private UUID defaultConnectionId;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    @PreUpdate
    public void updateTimestamp() {
        updatedAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public String getEditorTheme() {
        return editorTheme;
    }

    public void setEditorTheme(String editorTheme) {
        this.editorTheme = editorTheme;
    }

    public Integer getFontSize() {
        return fontSize;
    }

    public void setFontSize(Integer fontSize) {
        this.fontSize = fontSize;
    }

    public Integer getTabSize() {
        return tabSize;
    }

    public void setTabSize(Integer tabSize) {
        this.tabSize = tabSize;
    }

    public Boolean getWordWrap() {
        return wordWrap;
    }

    public void setWordWrap(Boolean wordWrap) {
        this.wordWrap = wordWrap;
    }

    public Boolean getAutoSave() {
        return autoSave;
    }

    public void setAutoSave(Boolean autoSave) {
        this.autoSave = autoSave;
    }

    public UUID getDefaultConnectionId() {
        return defaultConnectionId;
    }

    public void setDefaultConnectionId(UUID defaultConnectionId) {
        this.defaultConnectionId = defaultConnectionId;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}
