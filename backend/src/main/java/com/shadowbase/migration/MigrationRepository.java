
package com.shadowbase.migration;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface MigrationRepository
        extends JpaRepository<Migration, UUID> {

    List<Migration> findAllByOrderByCreatedAtDesc();

    List<Migration> findByConnectionIdOrderByCreatedAtDesc(
            UUID connectionId
    );

    boolean existsByConnectionIdAndVersion(
            UUID connectionId,
            String version
    );
}
