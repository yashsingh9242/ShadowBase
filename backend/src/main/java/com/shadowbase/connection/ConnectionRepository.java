package com.shadowbase.connection;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ConnectionRepository
        extends JpaRepository<DatabaseConnection, UUID> {

    boolean existsByName(String name);
    //boolean deleteMapping()
}
